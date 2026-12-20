import { createFileRoute } from "@tanstack/react-router";
import { plotMapFromLink } from "../../supabase/functions/_shared/plotMaps";

// The private map link in our emails (/plot-map/<cemetery>/<section>/<key>): one page showing a cemetery's map
// with the plot's section highlighted. It wraps a picture drawn in advance, so answering takes no drawing work.
// A link opens only with the key we issued for that section, and the page carries no buyer, seller or price details.
const plain = (s: string) => s.replace(/[^\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D]/g, "");
const refuse = (status: number, text: string) => new Response(text, { status, headers: { "X-Robots-Tag": "noindex, nofollow" } });

export const Route = createFileRoute("/plot-map/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const m = String(params._splat ?? "").match(/^([a-z0-9-]{3,80})\/(s\d{1,6})\/([0-9a-f]{12})$/);
        const map = m ? plotMapFromLink(m[1]!, m[2]!, m[3]!) : null;
        if (!map) return refuse(404, "Not found");
        try {
          const picture = await fetch(map.imageUrl);
          if (!picture.ok) throw new Error(`map picture ${picture.status}`);
          const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
          const pdf = await PDFDocument.create();
          const image = await pdf.embedPng(new Uint8Array(await picture.arrayBuffer()));
          const wide = image.width / image.height > 1.15;
          const page = pdf.addPage(wide ? [792, 612] : [612, 792]);
          const { width, height } = page.getSize();
          const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
          const regular = await pdf.embedFont(StandardFonts.Helvetica);
          const ink = rgb(0.13, 0.19, 0.12), soft = rgb(0.32, 0.36, 0.3), mark = rgb(0.89, 0.34, 0.18);
          const left = 40, right = width - 40;
          const title = plain(map.cemetery), section = plain(map.sectionName), address = plain(map.address);
          pdf.setTitle(`${title}: where ${section} is`);
          pdf.setAuthor("Texas Cemetery Brokers");
          pdf.setCreator("Texas Cemetery Brokers");
          pdf.setProducer("Texas Cemetery Brokers");
          page.drawText(title, { x: left, y: height - 52, size: 18, font: bold, color: ink });
          page.drawText(address, { x: right - regular.widthOfTextAtSize(address, 9), y: height - 50, size: 9, font: regular, color: soft });
          page.drawLine({ start: { x: left, y: height - 62 }, end: { x: right, y: height - 62 }, thickness: 1, color: ink });
          page.drawRectangle({ x: left, y: height - 86, width: 10, height: 10, color: mark });
          page.drawText(section, { x: left + 17, y: height - 85, size: 11, font: bold, color: ink });
          page.drawText("is highlighted in orange on the map below.", { x: left + 21 + bold.widthOfTextAtSize(section, 11), y: height - 85, size: 11, font: regular, color: soft });
          const top = height - 100, bottom = 78;
          const scale = Math.min((right - left) / image.width, (top - bottom) / image.height);
          const w = image.width * scale, h = image.height * scale;
          page.drawImage(image, { x: left + (right - left - w) / 2, y: top - h, width: w, height: h });
          const notes = [
            "Drawn by Texas Cemetery Brokers from the cemetery's published map. It is not to scale and is not the cemetery's official map,",
            "so please confirm the exact location with the cemetery office. The map and section names belong to their owner.",
            "Texas Cemetery Brokers  |  (214) 230-4740  |  info@texascemeterybrokers.com  |  texascemeterybrokers.com",
          ];
          notes.forEach((line, i) => page.drawText(line, { x: left, y: 58 - i * 12, size: 8, font: i === 2 ? bold : regular, color: soft }));
          const bytes = await pdf.save();
          return new Response(bytes as BodyInit, {
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": `inline; filename="${map.slug}-${map.sectionId}.pdf"`,
              "Cache-Control": "private, max-age=3600",
              "X-Robots-Tag": "noindex, nofollow",
            },
          });
        } catch (e) {
          console.error("plot-map failed", String((e as Error).message).slice(0, 300));
          return refuse(502, "The map could not be prepared. Please try again.");
        }
      },
    },
  },
});
