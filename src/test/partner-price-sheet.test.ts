import { describe, expect, it } from "vitest";
import { buildSheetRow } from "../lib/priceSheet";
import { partnerSheetForRegion, printName, assignRefs, availabilityOf, buildPartnerSheet, gardenAndSection, leftOffReason, propertyLabel, rowChecks } from "../lib/partnerPriceSheet";
import { layoutPartnerSheet, renderPartnerSheet } from "../lib/partnerPriceSheetHtml";

const seller = { id: "a", name: "Jane Seller", customer_kind: "seller", cemetery: "Restland", quote_response: "accepted", plot_count: 2, accepted_quote_amount: 4500, transfer_fee_amount: 350, cemetery_retail: 10000, lawn: "Garden of Faith", section: "Garden of Faith · Lot 12, Spaces 3 & 4", space_numbers: "3 & 4", property_type: "Burial Plot(s)" };
const directory = [{ name: "Restland Memorial Park", city: "Dallas", region: "Dallas–Fort Worth", transfer_fee: 350 }];
const row = (changes: Record<string, unknown> = {}, docs: any[] = []) => buildSheetRow({ ...seller, ...changes } as any, docs, directory);
const assets = { base: "https://example.test", logo: "/l.png", cover: "/c.jpg", back: "/b.jpg" };

describe("mortuary price sheet", () => {
  it("prints the internal sheet's buyer prices, transfer fee included", () => {
    const r = row();
    const sheet = buildPartnerSheet([r], new Map([["a", "DFW-14"]]));
    expect(sheet.listings).toHaveLength(1);
    expect(sheet.listings[0]).toMatchObject({ ref: "DFW-14", perSpace: r.buyerPerSpace, allSpaces: 14095, retailPerSpace: 10000, property: "2 burial plots" });
    expect(sheet.cemeteries[0]).toMatchObject({ name: "Restland Memorial Park", city: "Dallas", region: "DFW", transferFee: 350 });
  });
  it("shows no all-spaces price for a single space", () => {
    expect(buildPartnerSheet([row({ plot_count: 1 })], new Map([["a", "DFW-01"]])).listings[0]!.allSpaces).toBeNull();
  });
  it("never prints lot, space, tier or crypt numbers, or the seller's name", () => {
    expect(gardenAndSection("Garden of Faith", "Garden of Faith · Lot 12, Spaces 3 & 4")).toEqual({ garden: "Garden of Faith", section: "" });
    expect(gardenAndSection(null, "Chapel Mausoleum, Patio A, Tier C")).toEqual({ garden: "Chapel Mausoleum", section: "Patio A" });
    expect(gardenAndSection(null, "Lot 657, Spaces 1, 2")).toEqual({ garden: "", section: "" });
    expect(gardenAndSection(null, "Pioneer gardens · Lot/Space Lot 6A SP-1").garden).toBe("Pioneer gardens");
    expect(gardenAndSection("Court of Inspiration", "Tier E")).toEqual({ garden: "Court of Inspiration", section: "" });
    expect(gardenAndSection(null, "Spaces 7 & 8 of Lot 677, Block 14").garden).toBe("Block 14");
    const html = renderPartnerSheet(buildPartnerSheet([row()], new Map([["a", "DFW-14"]])), assets);
    expect(html).not.toContain("Jane Seller");
    expect(html).not.toMatch(/Lot 12|Spaces 3/);
    expect(html).toContain("DFW-14");
  });
  it("keeps garden names and section codes", () => {
    expect(gardenAndSection("Pecan Grove", "49")).toEqual({ garden: "Pecan Grove", section: "Section 49" });
    expect(gardenAndSection(null, "51")).toEqual({ garden: "Section 51", section: "" });
    expect(gardenAndSection(null, "Temple Section 23")).toEqual({ garden: "Temple", section: "Section 23" });
    expect(gardenAndSection(null, "Tranquility Garden Crypts · Lot/Space Section 412-D").garden).toBe("Tranquility Garden Crypts");
    expect(gardenAndSection(null, "Whispering Waters Garden Niches").garden).toBe("Whispering Waters Garden Niches");
    expect(gardenAndSection("Garden of Gethsemani", "55/Garden of Gethsemani · Lot/Space N 1/2 of Lot #1100")).toEqual({ garden: "Garden of Gethsemani", section: "Section 55" });
    expect(gardenAndSection(null, "FREEDOM").garden).toBe("Freedom");
  });
  it("prints the park name without funeral-home suffixes", () => {
    expect(printName("Cook-Walden Capital Parks Funeral Home & Cemetery")).toBe("Cook-Walden Capital Parks");
    expect(printName("Resthaven Funeral Home & Memorial Park")).toBe("Resthaven Memorial Park");
    expect(printName("Restland Memorial Park")).toBe("Restland Memorial Park");
  });
  it("names the property type and count", () => {
    expect(propertyLabel("Crypt / Mausoleum", 1)).toBe("1 mausoleum crypt");
    expect(propertyLabel("Double Depth Lawn Crypt", 1)).toBe("1 double-depth lawn crypt");
    expect(propertyLabel("Niche(s)", 2)).toBe("2 cremation niches");
    expect(propertyLabel(null, 4)).toBe("4 burial plots");
  });
  it("maps paperwork to availability: complete now, returning a week, not started two weeks", () => {
    expect(availabilityOf("complete")).toBe("Ready now");
    expect(availabilityOf("pending")).toBe("7+ days");
    expect(availabilityOf("review")).toBe("7+ days");
    expect(availabilityOf("not_requested")).toBe("14+ days");
    expect(buildPartnerSheet([row({ documents_completed_at: "2026-12-01" })], new Map([["a", "DFW-01"]])).listings[0]!.availability).toBe("Ready now");
  });
  it("leaves off sold, reserved, unpriced and unmatched records with a reason", () => {
    expect(buildPartnerSheet([row({ sold_at: "2026-12-01" })], new Map()).listings).toHaveLength(0);
    expect(buildPartnerSheet([row({ sold_at: "2026-12-01" })], new Map()).leftOff).toHaveLength(0);
    expect(leftOffReason(row({ reserved_until: new Date(Date.now() + 86_400_000).toISOString() }))).toMatch(/Reserved/);
    expect(leftOffReason(row({ accepted_quote_amount: null }))).toMatch(/price/);
    expect(leftOffReason(row({ cemetery: "Nowhere Cemetery" }))).toMatch(/directory/);
    expect(leftOffReason(buildSheetRow({ ...seller, transfer_fee_amount: null } as any, [], [{ ...directory[0]!, transfer_fee: null }]))).toMatch(/Transfer fee/);
    expect(leftOffReason(row({ name: "Alexander James (AI TEST)" }))).toMatch(/test record/);
    expect(leftOffReason(row({ email: "owner+aitest2@gmail.com" }))).toMatch(/test record/);
    expect(leftOffReason(row())).toBeNull();
  });
  it("flags figures that disagree instead of printing them silently", () => {
    expect(rowChecks(row())).toEqual([]);
    expect(rowChecks(row({ cemetery_retail: null }))[0]).toMatch(/retail/);
    expect(rowChecks({ ...row(), buyerTotal: 99999 })[0]).toMatch(/higher than buying each space separately/);
    expect(rowChecks({ ...row(), buyerPerSpace: 6000 }).join(" ")).toMatch(/below 70%/);
  });
  it("gives new properties the next free code and never reuses a printed one", () => {
    const saved = new Map([["x", "DFW-03"], ["y", "HOU-44"]]);
    expect(assignRefs([{ id: "x", region: "DFW" }, { id: "n1", region: "DFW" }, { id: "n2", region: "DFW" }, { id: "n3", region: "HOU" }, { id: "n4", region: "OTX" }], saved)).toEqual([
      { submission_id: "n1", ref: "DFW-60" }, { submission_id: "n2", ref: "DFW-61" }, { submission_id: "n3", ref: "HOU-45" }, { submission_id: "n4", ref: "OTX-01" },
    ]);
    const sheet = buildPartnerSheet([row()], new Map());
    expect(sheet.listings).toHaveLength(0);
    expect(sheet.needRefs).toEqual([{ id: "a", region: "DFW" }]);
  });
  it("lays every listing out once across cover, guide, listing and back pages", () => {
    const rows = Array.from({ length: 40 }, (_, i) => ({ ...row(), id: `r${i}` }));
    const sheet = buildPartnerSheet(rows, new Map(rows.map((r, i) => [r.id, `DFW-${String(i + 1).padStart(2, "0")}`])));
    const layout = layoutPartnerSheet(sheet);
    const printed = layout.pages.flatMap(p => p.blocks).filter(b => b.t === "row");
    expect(printed).toHaveLength(40);
    expect(layout.total).toBe(layout.pages.length + 3);
    expect(layout.pages.length).toBeGreaterThan(1);
  });
});

describe("mortuary price sheet: one area, black and white, whole dollars", () => {
  const houston = buildSheetRow({ ...seller, id: "h", cemetery: "Forest Park" } as any, [], [{ name: "Forest Park", city: "Houston", region: "Greater Houston", transfer_fee: 350 }]);
  const sheet = buildPartnerSheet([row(), houston], new Map([["a", "DFW-14"], ["h", "HOU-02"]]));
  it("shows only the chosen area", () => {
    const dallas = partnerSheetForRegion(sheet, "DFW");
    expect(dallas.listings.map(l => l.ref)).toEqual(["DFW-14"]);
    const html = renderPartnerSheet(dallas, assets);
    expect(html).toContain("DFW-14");
    expect(html).not.toContain("HOU-02");
    expect(partnerSheetForRegion(sheet, null).listings).toHaveLength(2);
  });
  it("prints prices ending in 95 with no cents", () => {
    const html = renderPartnerSheet(sheet, assets);
    expect(sheet.listings.every(l => l.perSpace % 100 === 95 && (l.allSpaces == null || l.allSpaces % 100 === 95))).toBe(true);
    expect(html).toContain("$7,095");
    expect(html).not.toMatch(/\$[\d,]+\.\d\d/);
  });
  it("marks the black-and-white edition only when asked", () => {
    expect(renderPartnerSheet(sheet, assets, { blackAndWhite: true })).toContain('<body class="bw">');
    expect(renderPartnerSheet(sheet, assets)).not.toContain('class="bw"');
    // The private web link tells search engines not to list it; the printed sheet is unchanged.
    expect(renderPartnerSheet(sheet, assets, { web: true })).toContain('<meta name="robots" content="noindex, nofollow, noarchive">');
    expect(renderPartnerSheet(sheet, assets)).not.toContain('noindex');
  });
});
