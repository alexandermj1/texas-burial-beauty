// Builds the public "current listings" from the same records, cemetery directory and buyer pricing as the
// price sheet, so a price on a cemetery page is the price a buyer is quoted. Server only.
import { buildSheetRow, sheetEligible, type SheetRecord, type SheetCemetery, type SheetRow } from "@/lib/priceSheet";
import { gardenAndSection, leftOffReason, printName, propertyLabel, regionCode } from "@/lib/partnerPriceSheet";
import { bayCemeteries } from "@/data/cemeteries";
import { CEMETERY_REDIRECTS, ELIGIBILITY_ONLY } from "@/data/cemeteryRedirects";
import { slugify } from "@/lib/cemeterySlug";
import { hasListingPhotos } from "@/data/cemeteryListingPhotos";
import { ALL_TEXAS, CITY_REGION, CITY_SHOWCASE, isFeaturedTier, pickListings, publiclyListed, type PublicListing, type PublicListings } from "@/lib/publicListings";

const KNOWN_SLUGS = new Set(bayCemeteries.map(c => slugify(c.name)));
const slugFor = (name: string): string | null => {
  const raw = slugify(name), slug = CEMETERY_REDIRECTS[raw] ?? raw;
  return KNOWN_SLUGS.has(slug) && !ELIGIBILITY_ONLY[slug] ? slug : null;
};

/** One sanitized listing from a price-sheet row, or null when the price sheet itself would leave it off. */
export function publicListingFrom(row: SheetRow, record: SheetRecord, ref: string | null): PublicListing | null {
  if (!row.active || leftOffReason(row) || !publiclyListed(record)) return null;
  const each = row.buyerPerSpace!, spaces = row.plots!;
  const g = gardenAndSection(row.lawn, row.section);
  const below = row.retail && each < row.retail ? Math.floor((1 - each / row.retail) * 20) * 5 : 0;
  return {
    key: ref ?? "", ref, cemetery: printName(row.directoryName!), slug: slugFor(row.directoryName!), city: row.directoryCity || row.city || "",
    region: regionCode(row.metro)!, garden: g.garden, section: g.section, property: propertyLabel(row.propertyType, spaces), spaces,
    perSpace: Math.round(each), allSpaces: spaces > 1 && row.buyerTotal != null ? Math.round(row.buyerTotal) : null,
    belowPercent: below >= 10 ? below : null, featured: isFeaturedTier(record["listing_tier"]),
  };
}

export function buildPublicListings(records: SheetRecord[], directory: SheetCemetery[], refs: Map<string, string>, now = Date.now()): PublicListing[] {
  const out: PublicListing[] = [];
  for (const s of records.filter(sheetEligible).sort((a, b) => a.id.localeCompare(b.id))) {
    // Paperwork progress is not shown publicly, so documents and contracts are not read.
    const listing = publicListingFrom(buildSheetRow(s, [], directory, now, []), s, refs.get(s.id) ?? null);
    if (listing) out.push({ ...listing, key: listing.ref ?? `L${out.length + 1}` });
  }
  return out;
}

const texasDay = (now: number) => new Date(now).toLocaleDateString("en-US", { timeZone: "America/Chicago", month: "long", day: "numeric", year: "numeric" });

export function selectFor(all: PublicListing[], where: { slug?: string | undefined; city?: string | undefined }, now = Date.now()): PublicListings {
  if (!where.slug && where.city === ALL_TEXAS) {
    // Statewide pages: one from each cemetery we have photographed first, then the other cemeteries.
    const photographed = pickListings(all.filter(l => hasListingPhotos(l.slug)), 6, "cemetery");
    const rest = pickListings(all.filter(l => !photographed.includes(l)), 6 - photographed.length, "cemetery");
    const listings = [...photographed, ...rest];
    return { listings, more: all.length - listings.length, checked: texasDay(now) };
  }
  const pool = where.slug ? all.filter(l => l.slug === where.slug) : where.city && CITY_REGION[where.city] ? all.filter(l => l.region === CITY_REGION[where.city!]) : [];
  const showcase = !where.slug && where.city ? CITY_SHOWCASE[where.city] : undefined;
  let listings: PublicListing[];
  if (where.slug) listings = pickListings(pool, 6, "garden");
  else if (!showcase) listings = pickListings(pool, 6, "cemetery");
  else {
    // The lead cemetery opens the set, then the rest is spread across the other cemeteries we have photographed;
    // cemeteries without photographs fill in only when those cannot make up the number.
    const lead = pickListings(pool.filter(l => l.slug === showcase.lead), showcase.leadCount, "garden");
    const others = pool.filter(l => !lead.includes(l));
    const photographed = pickListings(others.filter(l => hasListingPhotos(l.slug)), showcase.limit - lead.length, "cemetery");
    const rest = pickListings(others.filter(l => !photographed.includes(l)), showcase.limit - lead.length - photographed.length, "cemetery");
    listings = [...lead, ...photographed, ...rest];
  }
  return { listings, more: pool.length - listings.length, checked: texasDay(now) };
}

export async function loadPublicListings(): Promise<PublicListing[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabaseAdmin as any;
  const page = async <T,>(query: (start: number, end: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> => {
    const rows: T[] = [];
    for (let start = 0; ; start += 1000) {
      const { data, error } = await query(start, start + 999);
      if (error) throw new Error(error.message);
      const got = (data || []) as T[];
      rows.push(...got);
      if (got.length < 1000) return rows;
    }
  };
  const [records, directory, refs] = await Promise.all([
    page<SheetRecord>((start, end) => db.from("contact_submissions")
      .select("id,name,email,source,customer_kind,cemetery,cemetery_city,lawn,section,property_type,plot_count,spaces,quote_amount,accepted_quote_amount,transfer_fee_amount,cemetery_retail,buyer_fees,quote_response,sold_at,closed_at,reserved_until,listing_live_at,la_signed_at,contracts_completed_at,documents_requested_at,documents_completed_at,listing_tier,listing_paid_at")
      .is("deleted_at", null).is("archived_at", null).is("sold_at", null).is("closed_at", null).not("listing_paid_at", "is", null)
      .order("id").range(start, end)),
    page<SheetCemetery>((start, end) => db.from("texas_cemeteries").select("name,city,region,transfer_fee").is("deleted_at", null).order("id").range(start, end)),
    page<{ submission_id: string; ref: string }>((start, end) => db.from("price_sheet_refs").select("submission_id,ref").order("submission_id").range(start, end)),
  ]);
  return buildPublicListings(records, directory, new Map(refs.map(r => [r.submission_id, r.ref])));
}
