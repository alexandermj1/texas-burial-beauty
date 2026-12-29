import { describe, expect, it } from "vitest";
import { buildSheetRow } from "../lib/priceSheet";
import { buildPartnerSheet } from "../lib/partnerPriceSheet";
import { renderPartnerSheet } from "../lib/partnerPriceSheetHtml";
import { sheetMapLink } from "../lib/sheetMapLink";
import { linkRect } from "../lib/priceSheetPdf";

const seller = { id: "a", name: "Jane Seller", customer_kind: "seller", cemetery: "Restland", quote_response: "accepted", plot_count: 2, accepted_quote_amount: 4500, transfer_fee_amount: 350, cemetery_retail: 10000, lawn: "Garden of Devotion", section: "Lot 175, Spaces 3 & 4", space_numbers: "3 & 4", property_type: "Burial Plot(s)" };
const directory = [{ name: "Restland Memorial Park", city: "Dallas", region: "Dallas–Fort Worth", transfer_fee: 350 }, { name: "Woodlawn Garden of Memories", city: "Houston", region: "Greater Houston", transfer_fee: 350 }];
const listing = (changes: Record<string, unknown> = {}) => buildPartnerSheet([buildSheetRow({ ...seller, ...changes } as any, [], directory)], new Map([["a", "DFW-14"]])).listings[0]!;
const assets = { base: "https://example.test", logo: "/l.png", cover: "/c.jpg", back: "/b.jpg" };

describe("map links on the price sheet", () => {
  it("links a plot to its cemetery map with its own section highlighted", () => {
    const l = listing();
    expect(l.mapExact).toBe(true);
    expect(l.mapUrl).toMatch(/^https:\/\/texascemeterybrokers\.com\/plot-map\/restland-memorial-park-dallas\/s\d+\/[0-9a-f]{12}$/);
  });
  it("falls back to the plain cemetery map when the section cannot be placed", () => {
    const l = listing({ lawn: "", section: "Lot 12" });
    expect(l.mapExact).toBe(false);
    expect(l.mapUrl).toMatch(/^https:\/\/texascemeterybrokers\.com\/__l5e\/assets-v1\/[0-9a-f-]+\/restland-memorial-park-dallas-map\.pdf$/);
  });
  it("shows no link for a cemetery we hold no map for", () => {
    expect(sheetMapLink({ cemetery: "Woodlawn Garden of Memories", city: "Houston", lawn: "Garden of Devotion", section: "" })).toBeNull();
    expect(listing({ cemetery: "Woodlawn Garden of Memories" }).mapUrl).toBeNull();
  });
  it("prints the link in a Map column", () => {
    const html = renderPartnerSheet(buildPartnerSheet([buildSheetRow(seller as any, [], directory)], new Map([["a", "DFW-14"]])), assets);
    expect(html).toContain('<div class="r">Map</div>');
    expect(html).toMatch(/<a class="exact" href="https:\/\/texascemeterybrokers\.com\/plot-map\/restland-memorial-park-dallas\//);
  });
  it("places a link on the PDF page where it sits on the drawn page", () => {
    // A 1056 x 816 page drawn at (10, 20); a link 100px in and 200px down, 48 x 16.
    expect(linkRect({ left: 110, top: 220, width: 48, height: 16 }, { left: 10, top: 20, width: 1056, height: 816 })).toEqual([75, 450, 111, 462]);
  });
});
