// Turns the mortuary price sheet into a real PDF file in the browser, so it can be attached to an email.
// Each page is a picture of the sheet exactly as shown on screen; the links on it (maps, phone, email) stay clickable.
import { supabase } from "@/integrations/supabase/client";
import { assignRefs, buildPartnerSheet, partnerSheetForRegion, REGIONS } from "@/lib/partnerPriceSheet";
import { renderPartnerSheet, type SheetAssets } from "@/lib/partnerPriceSheetHtml";
import { loadPriceSheet } from "@/lib/priceSheetData";

const PAGE_W = 792, PAGE_H = 612; // 11 x 8.5 in, in points

export type SheetLink = { url: string; x: number; y: number; w: number; h: number };

/** Where a link sits on the PDF page (points, measured from the bottom-left), from where it sits on the drawn page. */
export function linkRect(link: { left: number; top: number; width: number; height: number }, page: { left: number; top: number; width: number; height: number }): [number, number, number, number] {
  const sx = PAGE_W / page.width, sy = PAGE_H / page.height;
  const x1 = (link.left - page.left) * sx, top = (link.top - page.top) * sy;
  return [x1, PAGE_H - top - link.height * sy, x1 + link.width * sx, PAGE_H - top].map(n => Math.round(n * 100) / 100) as [number, number, number, number];
}

export async function sheetHtmlToPdf(html: string, title: string): Promise<Uint8Array> {
  const [{ default: html2canvas }, { PDFDocument, PDFName, PDFString }] = await Promise.all([import("html2canvas-pro"), import("pdf-lib")]);
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true"); frame.tabIndex = -1;
  frame.style.cssText = "position:fixed;left:-20000px;top:0;width:1100px;height:860px;border:0;opacity:0;pointer-events:none";
  try {
    await new Promise<void>((resolve, reject) => {
      frame.onload = () => resolve(); frame.onerror = () => reject(new Error("The price sheet could not be drawn."));
      frame.srcdoc = html; document.body.appendChild(frame);
    });
    const doc = frame.contentDocument;
    if (!doc) throw new Error("The price sheet could not be drawn.");
    // Styles, fonts and photos must all be in before a page is copied, or the file would go out half-drawn.
    await Promise.all([...doc.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')].map(l => l.sheet ? null : new Promise(r => { l.onload = l.onerror = r; })));
    await doc.fonts?.ready;
    await Promise.all([...doc.images].map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));
    if ([...doc.images].some(img => !img.naturalWidth)) throw new Error("A picture on the price sheet did not load. Try again.");
    await new Promise(r => setTimeout(r, 120)); // lets the sheet's own fit-to-page step finish
    const pages = [...doc.querySelectorAll<HTMLElement>(".page")];
    if (!pages.length) throw new Error("The price sheet has no pages.");
    const pdf = await PDFDocument.create();
    pdf.setTitle(title); pdf.setAuthor("Texas Cemetery Brokers"); pdf.setCreationDate(new Date());
    for (const el of pages) {
      const canvas = await html2canvas(el, { scale: 2, backgroundColor: "#ffffff", useCORS: true, logging: false, windowWidth: 1100, windowHeight: 860 });
      const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, "image/jpeg", 0.86));
      if (!blob) throw new Error("A page of the price sheet could not be drawn.");
      const page = pdf.addPage([PAGE_W, PAGE_H]);
      page.drawImage(await pdf.embedJpg(await blob.arrayBuffer()), { x: 0, y: 0, width: PAGE_W, height: PAGE_H });
      const box = el.getBoundingClientRect();
      const links = [...el.querySelectorAll<HTMLAnchorElement>("a[href]")].map(a => pdf.context.register(pdf.context.obj({
        Type: "Annot", Subtype: "Link", Rect: linkRect(a.getBoundingClientRect(), box), Border: [0, 0, 0],
        A: { Type: "Action", S: "URI", URI: PDFString.of(a.href) },
      })));
      if (links.length) page.node.set(PDFName.of("Annots"), pdf.context.obj(links));
    }
    return await pdf.save();
  } finally { frame.remove(); }
}

const base64 = (bytes: Uint8Array) => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };

/** The current mortuary price sheet as an email attachment: all of Texas, or one area by its code (e.g. "DFW"). */
export async function priceSheetAttachment(region: string | null, assets: SheetAssets) {
  let all: ReturnType<typeof buildPartnerSheet> | null = null;
  // A property new to the sheet gets its permanent reference code first, exactly as the price sheet screen does.
  for (let attempt = 0; attempt < 3 && !all; attempt++) {
    const { rows, refs } = await loadPriceSheet();
    const built = buildPartnerSheet(rows, refs);
    if (!built.needRefs.length) all = built;
    else await supabase.from("price_sheet_refs").insert(assignRefs(built.needRefs, refs));
  }
  if (!all) throw new Error("Reference codes could not be saved for every property. Try again.");
  const sheet = partnerSheetForRegion(all, region);
  if (!sheet.listings.length) throw new Error("There are no properties on the price sheet for that area right now.");
  const area = region ? REGIONS.find(r => r.code === region)?.name ?? region : "Texas";
  const bytes = await sheetHtmlToPdf(renderPartnerSheet(sheet, assets), `Texas Cemetery Brokers — Property Price Sheet · ${area} · ${sheet.edition}`);
  const name = `Texas Cemetery Brokers Price Sheet - ${area} - ${sheet.edition}.pdf`.replace(/–/g, "-").replace(/[^\w .&-]+/g, "");
  return { name, mime: "application/pdf", size: bytes.length, base64: base64(bytes), properties: sheet.listings.length };
}
