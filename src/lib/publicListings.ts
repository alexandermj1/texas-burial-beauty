// What the public "current listings" blocks may show about a property we hold: the cemetery, the garden or
// section it is in, what it is, how many spaces, and the buyer's price. Never a seller, a lot or space number,
// what the seller receives, our commission or the cemetery's own price in dollars.
export type PublicListing = {
  /** Stable key for the page only; not the record's id. */
  key: string;
  /** Our price-sheet reference (e.g. DFW-14) when the property already has one. */
  ref: string | null;
  cemetery: string;
  /** The cemetery's page address part, or null when the site has no page for it. */
  slug: string | null;
  city: string;
  /** DFW, HOU, AUS, SAT, ETX, WTX or OTX. */
  region: string;
  garden: string;
  section: string;
  /** "2 burial plots", "1 cremation niche" ... */
  property: string;
  spaces: number;
  /** Buyer's price for one space, cemetery transfer fee included. */
  perSpace: number;
  /** Buyer's price for every space together; null for a single space. */
  allSpaces: number | null;
  /** How far under the cemetery's own price, rounded down to 5%; null when unknown or under 10%. */
  belowPercent: number | null;
  featured: boolean;
};

export type PublicListings = {
  listings: PublicListing[];
  /** How many more we hold in the same place, beyond the few shown. */
  more: number;
  /** The day the prices were read, in Texas: "January 1, 2027". */
  checked: string;
};

export const NO_LISTINGS: PublicListings = { listings: [], more: 0, checked: "" };

/** The scope statewide pages ask for: listings from every region, mixed. */
export const ALL_TEXAS = "texas";
export const BY_OWNER_PATH = "/cemetery-plots-for-sale-by-owner-texas";

/** City page address part -> price-sheet region. */
export const CITY_REGION: Record<string, string> = { dallas: "DFW", houston: "HOU", austin: "AUS", "san-antonio": "SAT" };

/**
 * City pages that show a larger set led by one cemetery: how many cards, which cemetery leads and how many of
 * its listings open the set. Every card on such a page carries one of our own photographs when enough exist.
 */
export const CITY_SHOWCASE: Record<string, { limit: number; lead: string; leadCount: number }> = {
  dallas: { limit: 9, lead: "sparkman-hillcrest-memorial-park", leadCount: 3 },
};

const FEATURED_TIERS = new Set(["featured", "custom_plus", "set_your_price", "set_your_own_price"]);
/** The homepage's rule: a paid Featured listing, or a paid Starter/Pro listing with a signed agreement. */
export const publiclyListed = (s: { listing_paid_at?: string | null; listing_tier?: string | null; la_signed_at?: string | null }) =>
  !!s.listing_paid_at && (FEATURED_TIERS.has(String(s.listing_tier)) || (["starter", "pro"].includes(String(s.listing_tier)) && !!s.la_signed_at));
export const isFeaturedTier = (tier: string | null | undefined) => FEATURED_TIERS.has(String(tier));

/**
 * A few listings for one page: Featured first, then one from each garden (or, across a city, each cemetery)
 * before any second one, so the handful shown covers as much ground as possible. The order never changes
 * between visits unless the listings themselves do.
 */
export function pickListings(all: PublicListing[], limit: number, spreadBy: "garden" | "cemetery"): PublicListing[] {
  const ordered = [...all].sort((a, b) => Number(b.featured) - Number(a.featured) || a.perSpace - b.perSpace || a.key.localeCompare(b.key));
  const group = (l: PublicListing) => (spreadBy === "garden" ? `${l.garden}|${l.property.replace(/^\d+\s+/, "")}` : l.slug ?? l.cemetery).toLowerCase();
  const picked: PublicListing[] = [];
  const seen = new Map<string, number>();
  for (let round = 0; picked.length < limit && round < limit; round++) {
    for (const l of ordered) {
      if (picked.length >= limit) break;
      if (picked.includes(l) || (seen.get(group(l)) || 0) !== round) continue;
      picked.push(l); seen.set(group(l), round + 1);
    }
  }
  return picked;
}

/** In-text links from a cemetery's page up to its city guide, the price guide and the selling guide. */
export function guideLinks(region: string): { to: string; label: string }[] {
  const hub = /Dallas|Fort Worth/.test(region) ? { to: "/cemetery-plots-for-sale-dallas", label: "Cemetery plots for sale in Dallas–Fort Worth" }
    : /Houston/.test(region) ? { to: "/cemetery-plots-for-sale-houston", label: "Cemetery plots for sale in Houston" }
    : /Austin|Central Texas/.test(region) ? { to: "/cemetery-plots-for-sale-austin", label: "Cemetery plots for sale in Austin" }
    : /San Antonio|South Texas/.test(region) ? { to: "/cemetery-plots-for-sale-san-antonio", label: "Cemetery plots for sale in San Antonio" }
    : { to: "/cemetery-plots-for-sale-texas", label: "Cemetery plots for sale in Texas" };
  return [hub, { to: BY_OWNER_PATH, label: "Cemetery plots for sale by owner in Texas" }, { to: "/cemetery-plot-cost-texas", label: "Texas cemetery plot prices" }, { to: "/sell-cemetery-plot-texas", label: "How to sell a cemetery plot in Texas" }];
}
