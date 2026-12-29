import { createFileRoute } from "@tanstack/react-router";
import { assignRefs, buildPartnerSheet, partnerSheetForRegion, REGIONS } from "@/lib/partnerPriceSheet";
import { renderPartnerSheet } from "@/lib/partnerPriceSheetHtml";
import { loadPriceSheetWith } from "@/lib/priceSheetLoader";
import sheetLogo from "@/assets/price-sheet/logo.png.asset.json";
import sheetCover from "@/assets/price-sheet/cover.jpg.asset.json";
import sheetBack from "@/assets/price-sheet/back.jpg.asset.json";

// The private web version of the mortuary price sheet (/price-sheet/<key>, optionally ?area=DFW).
// It opens only with a key saved in price_sheet_links that has not been switched off; any other address answers
// "Not found", exactly like a page that does not exist. It is built from the live records on every visit, tells
// search engines not to list it, and carries only what the printed mortuary sheet carries (no seller names,
// lot or space numbers, or commissions).
const PRIVATE = { "X-Robots-Tag": "noindex, nofollow, noarchive", "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
const refuse = (status: number, text: string) => new Response(text, { status, headers: { ...PRIVATE, "Content-Type": "text/plain; charset=utf-8" } });

export const Route = createFileRoute("/price-sheet/$key")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const key = String(params.key ?? "");
        if (!/^[0-9a-f]{32}$/.test(key)) return refuse(404, "Not found");
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const db = supabaseAdmin as any;
          const { data: link, error } = await db.from("price_sheet_links").select("id").eq("token", key).is("revoked_at", null).maybeSingle();
          if (error) throw new Error(error.message);
          if (!link) return refuse(404, "Not found");

          const wanted = (new URL(request.url).searchParams.get("area") || "").toUpperCase();
          const region = REGIONS.find(r => r.code === wanted)?.code ?? null;
          let all: ReturnType<typeof buildPartnerSheet> | null = null;
          // A property new to the sheet gets its permanent reference code first, exactly as the price sheet screen does.
          for (let attempt = 0; attempt < 3 && !all; attempt++) {
            const { rows, refs } = await loadPriceSheetWith(db);
            const built = buildPartnerSheet(rows, refs);
            if (!built.needRefs.length) all = built;
            else await db.from("price_sheet_refs").insert(assignRefs(built.needRefs, refs));
          }
          if (!all) throw new Error("reference codes could not be saved");
          const sheet = partnerSheetForRegion(all, region);
          if (!sheet.listings.length) return refuse(404, "There are no properties on the price sheet for that area right now.");
          const html = renderPartnerSheet(sheet, { base: "", logo: sheetLogo.url, cover: sheetCover.url, back: sheetBack.url }, { web: true });
          return new Response(html, { headers: { ...PRIVATE, "Content-Type": "text/html; charset=utf-8" } });
        } catch (e) {
          console.error("price-sheet link failed", String((e as Error).message).slice(0, 300));
          return refuse(502, "The price sheet could not be prepared. Please try again in a moment.");
        }
      },
    },
  },
});
