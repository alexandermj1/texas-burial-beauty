import { BUYER_PRICING_VERSION } from "../_shared/buyerQuotePricing.ts";

type Offer = { pricing_version?: string | undefined; our_total?: string | null | undefined; retail_total?: string | null | undefined; our_price_per_space?: string | null | undefined; retail_per_space?: string | null | undefined; transfer_fee?: string | null | undefined; add_on_fees?: string[] | undefined; partial_offer?: { our_total: string; retail_total?: string; add_on_fees?: string[] } | null | undefined };
type InventoryOffer = Offer & { listing_id?: string; spaces?: number; readiness?: string; partial_offer?: (NonNullable<Offer["partial_offer"]> & { spaces?: number }) | null };
const amounts = (text: string) => [...text.matchAll(/\$\s*(\d[\d,]*(?:\.\d{1,2})?)/g)].map(m => Math.round(Number(m[1]!.replace(/,/g, "")) * 100));

/** JSONB reorders object keys, so compare every partial-offer field explicitly. */
export function inventoryOfferKey(x: InventoryOffer): string {
  return JSON.stringify([
    x.listing_id, x.spaces, x.our_total, x.retail_total, x.transfer_fee, x.readiness,
    x.partial_offer?.spaces ?? null, x.partial_offer?.our_total ?? null,
    x.partial_offer?.retail_total ?? null, x.partial_offer?.add_on_fees ?? null,
    x.add_on_fees, x.pricing_version,
  ]);
}

/** Reject stale/altered quoted figures before either automatic or approved sending. */
export function buyerQuoteTextError(text: string, offers: Offer[]): string | null {
  if (offers.some(o => o.pricing_version !== BUYER_PRICING_VERSION)) return "Pricing policy changed. Draft again with the current retail minimum before sending.";
  // Owner rule (16 Dec 2026): emails quote the price and the transfer fee only.
  if (/adjustment fee|brokerage adjustment|add-?on fees?/i.test(text)) return "The email names a fee other than the transfer fee. Buyer emails quote only the price and the transfer fee; draft again before sending.";
  const supplied = offers.flatMap(o => [o.our_total, o.retail_total, o.our_price_per_space, o.retail_per_space, o.transfer_fee, ...(o.add_on_fees || []), o.partial_offer?.our_total, o.partial_offer?.retail_total, ...(o.partial_offer?.add_on_fees || [])]).filter((v): v is string => !!v);
  const allowed = new Set(supplied.flatMap(amounts));
  const quoted = new Set(amounts(text));
  if ([...quoted].some(n => !allowed.has(n))) return "The email contains an unverified price. Use the current supplied buyer totals; no rounding down or additional discounts.";
  for (const o of offers) {
    const required = [o.our_total, o.partial_offer?.our_total].filter((v): v is string => !!v).flatMap(amounts);
    if (required.some(n => !quoted.has(n))) return "The email is missing a verified total for the offered number of spaces. Draft again before sending.";
  }
  return null;
}