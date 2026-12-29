// The map link printed beside a plot on the price sheets: the private link to its section highlighted when the
// record settles on one section, otherwise the cemetery's plain map, otherwise nothing (we hold no map for it).
import { mapSlugFor, plotMapFor } from "../../supabase/functions/_shared/plotMaps";

const SITE = "https://texascemeterybrokers.com";
const pdfs = import.meta.glob<{ url: string }>("../assets/cemetery-maps/pdf/*.pdf.asset.json", { eager: true, import: "default" });

export type SheetMapLink = { url: string; exact: boolean; section: string | null };
type Plot = { cemetery?: string | null | undefined; city?: string | null | undefined; lawn?: string | null | undefined; section?: string | null | undefined };

export function sheetMapLink(plot: Plot): SheetMapLink | null {
  const exact = plotMapFor(plot);
  if (exact) return { url: exact.pdfUrl, exact: true, section: exact.sectionName };
  const slug = mapSlugFor(plot.cemetery, plot.city);
  const plain = slug ? pdfs[`../assets/cemetery-maps/pdf/${slug}-map.pdf.asset.json`]?.url : undefined;
  return plain ? { url: plain.startsWith("http") ? plain : SITE + plain, exact: false, section: null } : null;
}
