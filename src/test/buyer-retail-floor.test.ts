import { describe, it, expect } from "vitest";
import { buyerQuotePricing, roundTo95, BUYER_PRICING_VERSION } from "../../supabase/functions/_shared/buyerQuotePricing";
import { buyerQuoteTextError, inventoryOfferKey } from "../../supabase/functions/buyer-agent/quoteValidation";

const input = { acceptedAmount: 4500, transferFee: 350, retailPerSpace: 10000, plotCount: 1 };
describe("new buyer retail minimum, rounded to end in 95", () => {
  it("rounds to the nearest price ending in 95", () => {
    expect(roundTo95(3400)).toBe(3395);
    expect(roundTo95(3460)).toBe(3495);
    expect(roundTo95(3500)).toBe(3495);
    expect(roundTo95(3544)).toBe(3495);
    expect(roundTo95(3545)).toBe(3595);
  });
  it("brings a below-retail single space to 70% of retail, then to the next 95 at or above it", () => {
    const p = buyerQuotePricing(input);
    expect(p.buyerPriceTotal).toBe(7095);
    expect(p.buyerPriceTotal).toBeGreaterThanOrEqual(0.7 * 10000);
    expect(p.adjustmentFee).toBe(1517);
    expect(p.buyerFees).toContainEqual({ id: "retail_floor_adjustment", label: "Brokerage adjustment fee", amount: 1517 });
    expect(p.netTotal).toBe(4500);
    expect(p.buyerPremiumTotal).toBe(728);
  });
  it("prices three spaces with transfer once, never above three bought separately", () => {
    const p = buyerQuotePricing({ ...input, plotCount: 3 });
    expect(p.buyerPriceTotal).toBe(21095);
    expect(p.buyerPriceTotal).toBeLessThanOrEqual(3 * buyerQuotePricing(input).buyerPriceTotal);
    expect(p.transferFee).toBe(350);
    expect(p.netTotal).toBe(13500);
  });
  it("rounds a higher price up to 95 through the adjustment fee", () => {
    const p = buyerQuotePricing({ ...input, acceptedAmount: 7000 });
    expect(p.buyerPriceTotal).toBe(8495);
    expect(p.adjustmentFee).toBe(42);
  });
  it("takes a round-down off our buyer commission, never off the seller", () => {
    const p = buyerQuotePricing({ acceptedAmount: 2600, transferFee: 0, retailPerSpace: 3000, plotCount: 1 });
    expect(p.buyerPriceTotal).toBe(2995);
    expect(p.netTotal).toBe(2600);
    expect(p.adjustmentFee).toBe(5);
    const down = buyerQuotePricing({ acceptedAmount: 3050, transferFee: 0, retailPerSpace: 4000, plotCount: 1 });
    expect(down.buyerPriceTotal).toBe(3495);
    expect(down.netTotal).toBe(3050);
    expect(down.buyerPremiumTotal).toBe(445);
    expect(down.adjustmentFee).toBe(0);
  });
  it("includes existing fees before calculating the additional fee", () => {
    const p = buyerQuotePricing({ ...input, buyerFees: [{ id: "notary", label: "Notary", amount: 150 }] });
    expect(p.buyerPriceTotal).toBe(7095);
    expect(p.adjustmentFee).toBe(1367);
  });
  it("never invents a total when the transfer fee or sale price is missing", () => {
    for (const p of [buyerQuotePricing({ ...input, transferFee: null }), buyerQuotePricing({ ...input, acceptedAmount: null })]) { expect(p.adjustmentFee).toBe(0); expect(p.rounding).toBe(0); }
    const noRetail = buyerQuotePricing({ ...input, retailPerSpace: null });
    expect(noRetail.minimumBuyerTotal).toBeNull();
    expect(noRetail.buyerPriceTotal).toBe(5595);
  });
});

describe("buyer quote send guard", () => {
  const offer = { pricing_version: BUYER_PRICING_VERSION, our_total: "$28,000", retail_total: "$40,000", partial_offer: { our_total: "$21,000", retail_total: "$30,000" } };
  it("accepts current exact full-group and three-space totals", () => expect(buyerQuoteTextError("Four spaces $28,000; three spaces $21,000", [offer])).toBeNull());
  it("blocks a discounted below-floor three-space price", () => expect(buyerQuoteTextError("Four spaces $28,000; three spaces $20,900", [offer])).not.toBeNull());
  it("blocks a stale pre-update price snapshot", () => expect(buyerQuoteTextError("Four spaces $28,000; three spaces $21,000", [{ ...offer, pricing_version: undefined }])).not.toBeNull());
  it("blocks an email that names the brokerage adjustment fee", () => expect(buyerQuoteTextError("Four spaces $28,000; three spaces $21,000, including Brokerage adjustment fee $101", [{ ...offer, add_on_fees: ["Brokerage adjustment fee $101"] }])).toMatch(/transfer fee/));
  it("requires the total for the requested subset", () => expect(buyerQuoteTextError("Four spaces $28,000", [offer])).not.toBeNull());
});

describe("saved buyer inventory comparison", () => {
  const live = { listing_id: "listing-1", spaces: 6, our_total: "$84,000", retail_total: "$120,000", transfer_fee: "$995", readiness: "available", partial_offer: { spaces: 4, our_total: "$56,000", retail_total: "$80,000", add_on_fees: ["Brokerage adjustment fee $4,256"] }, add_on_fees: ["Brokerage adjustment fee $6,956"], pricing_version: BUYER_PRICING_VERSION };
  it("accepts the same partial offer after JSONB reorders its saved fields", () => {
    const saved = { ...live, partial_offer: { add_on_fees: ["Brokerage adjustment fee $4,256"], our_total: "$56,000", retail_total: "$80,000", spaces: 4 } };
    expect(inventoryOfferKey(saved)).toBe(inventoryOfferKey(live));
  });
  it("still rejects a real change to the partial-offer price", () => {
    const changed = { ...live, partial_offer: { ...live.partial_offer, our_total: "$55,000" } };
    expect(inventoryOfferKey(changed)).not.toBe(inventoryOfferKey(live));
  });
});