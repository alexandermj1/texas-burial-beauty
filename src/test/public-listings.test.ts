import { describe, expect, it } from "vitest";
import { buildPublicListings, selectFor } from "@/lib/publicListings.server";
import { pickListings, type PublicListing } from "@/lib/publicListings";
import { buildSheetRow } from "@/lib/priceSheet";
import { listingPhoto } from "@/data/cemeteryListingPhotos";

const directory = [{ name: "Restland Memorial Park", city: "Dallas", region: "Dallas–Fort Worth", transfer_fee: 495 }];
const record = (over: Record<string, unknown> = {}) => ({
  id: "00000000-0000-0000-0000-000000000001", name: "Jane Seller", email: "jane@example.com", customer_kind: "seller", source: "sell_form",
  cemetery: "Restland Memorial Park", cemetery_city: "Dallas", lawn: "Garden of Memories, Lot 214", section: "Section 12, Space 3",
  property_type: "Burial Plot(s)", plot_count: 2, quote_amount: 3000, accepted_quote_amount: 3000, transfer_fee_amount: 495, cemetery_retail: 6995,
  buyer_fees: [], quote_response: "accepted", la_signed_at: "2026-12-01T00:00:00Z", listing_tier: "pro", listing_paid_at: "2026-12-02T00:00:00Z", ...over,
});
const refs = new Map([["00000000-0000-0000-0000-000000000001", "DFW-14"]]);

describe("public current listings", () => {
  it("shows the price sheet's buyer price, with the garden but never the seller, lot or space", () => {
    const s = record();
    const [listing] = buildPublicListings([s], directory, refs);
    const row = buildSheetRow(s, [], directory);
    expect(listing).toBeDefined();
    expect(listing!.perSpace).toBe(row.buyerPerSpace);
    expect(listing!.allSpaces).toBe(row.buyerTotal);
    expect(String(listing!.perSpace)).toMatch(/95$/);
    expect(listing!.garden).toBe("Garden of Memories");
    expect(listing!.slug).toBe("restland-memorial-park");
    const text = JSON.stringify(listing);
    for (const secret of ["Jane", "jane@", "214", "Space 3", "3000", "6995", "00000000-0000"]) expect(text).not.toContain(secret);
  });

  it("leaves off anything that is not a paid, agreed, unsold, unreserved listing", () => {
    const off = [
      record({ listing_paid_at: null }),
      record({ listing_tier: "pro", la_signed_at: null }),
      record({ sold_at: "2026-12-20T00:00:00Z" }),
      record({ reserved_until: "2999-01-01T00:00:00Z" }),
      record({ name: "Test Seller" }),
      record({ accepted_quote_amount: null, quote_amount: null }),
      record({ cemetery: "A cemetery nobody has heard of" }),
    ];
    for (const s of off) expect(buildPublicListings([s], directory, refs)).toEqual([]);
  });

  it("puts Featured first and spreads a few cards across gardens", () => {
    const l = (key: string, garden: string, perSpace: number, featured = false): PublicListing => ({ key, ref: key, cemetery: "Restland Memorial Park", slug: "restland-memorial-park", city: "Dallas", region: "DFW", garden, section: "", property: "1 burial plot", spaces: 1, perSpace, allSpaces: null, belowPercent: null, featured });
    const all = [l("a", "Faith", 3095), l("b", "Faith", 3195), l("c", "Faith", 3295), l("d", "Cross", 5095), l("e", "Rest", 9095, true)];
    expect(pickListings(all, 3, "garden").map(x => x.key)).toEqual(["e", "a", "d"]);
    const chosen = selectFor(all, { slug: "restland-memorial-park" });
    expect(chosen.listings).toHaveLength(5);
    expect(selectFor(all, { city: "dallas" }).listings.length).toBeGreaterThan(0);
    expect(selectFor(all, { city: "houston" }).listings).toEqual([]);
  });

  it("leads the Dallas page with Sparkman-Hillcrest and fills its nine cards from photographed cemeteries", () => {
    const l = (key: string, cemetery: string, slug: string | null, perSpace: number, featured = false): PublicListing => ({ key, ref: key, cemetery, slug, city: "Dallas", region: "DFW", garden: `Garden ${key}`, section: "", property: "1 burial plot", spaces: 1, perSpace, allSpaces: null, belowPercent: null, featured });
    const all = [
      ...Array.from({ length: 8 }, (_, i) => l(`r${i}`, "Restland Memorial Park", "restland-memorial-park", 3000 + i, i === 0)),
      ...Array.from({ length: 4 }, (_, i) => l(`s${i}`, "Sparkman-Hillcrest Memorial Park", "sparkman-hillcrest-memorial-park", 9000 + i)),
      ...Array.from({ length: 3 }, (_, i) => l(`b${i}`, "Bluebonnet Hills Memorial Park", "bluebonnet-hills-memorial-park", 5000 + i)),
      ...Array.from({ length: 5 }, (_, i) => l(`c${i}`, "Calvary Hill Cemetery", "calvary-hill-cemetery", 1000 + i, true)),
    ];
    const chosen = selectFor(all, { city: "dallas" });
    expect(chosen.listings).toHaveLength(9);
    expect(chosen.listings.slice(0, 3).map(x => x.key)).toEqual(["s0", "s1", "s2"]);
    expect(chosen.listings.every(x => x.slug !== "calvary-hill-cemetery")).toBe(true);
    expect(chosen.more).toBe(all.length - 9);
    const taken = new Set<string>();
    for (const x of chosen.listings) { const photo = listingPhoto(x.slug, x.garden, 0, taken); expect(photo).toBeDefined(); expect(taken.has(photo!.src)).toBe(false); taken.add(photo!.src); }
    // Too few photographed listings: the others make up the number rather than leaving the page short.
    expect(selectFor(all.filter(x => !x.key.startsWith("r")), { city: "dallas" }).listings).toHaveLength(9);
  });

  it("uses a photograph of the listing's own garden when we have one, and none for a cemetery we have not photographed", () => {
    expect(listingPhoto("bluebonnet-hills-memorial-park", "Garden of the Good Shepherd", 3)?.alt).toContain("Good Shepherd");
    expect(listingPhoto("restland-memorial-park", "Unknown Garden", 0)).toBeDefined();
    expect(listingPhoto("forest-park-westheimer", "Section 12", 0)).toBeUndefined();
    expect(listingPhoto(null, "Anything", 0)).toBeUndefined();
  });
});

describe("statewide listings", () => {
  const make = (key: string, slug: string, region: string): PublicListing => ({
    key, ref: key, cemetery: slug, slug, city: "", region, garden: "Garden", section: "", property: "1 burial plot", spaces: 1,
    perSpace: 5000, allSpaces: null, belowPercent: null, featured: false,
  });
  it("mixes every region, six at a time, photographed cemeteries first", () => {
    const all = [
      ...Array.from({ length: 5 }, (_, i) => make(`h${i}`, `houston-cemetery-${i}`, "HOU")),
      make("d1", "sparkman-hillcrest-memorial-park", "DFW"), make("d2", "restland-memorial-park", "DFW"), make("a1", "austin-cemetery", "AUS"),
    ];
    const chosen = selectFor(all, { city: "texas" });
    expect(chosen.listings).toHaveLength(6);
    expect(chosen.listings.slice(0, 2).map(l => l.key).sort()).toEqual(["d1", "d2"]);
    expect(new Set(chosen.listings.map(l => l.region)).size).toBeGreaterThan(1);
    expect(chosen.more).toBe(2);
  });
});
