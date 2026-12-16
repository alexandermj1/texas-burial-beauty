import { quoteFigures, type BuyerFee } from "./quoteFigures.ts";

export const MIN_BUYER_RETAIL_SHARE = 0.70;
export const RETAIL_ADJUSTMENT_LABEL = "Brokerage adjustment fee";
export const BUYER_PRICING_VERSION = "retail-floor-95-v2";
const cents = (n: number) => Math.round(n * 100) / 100;

/** Nearest whole-dollar price ending in 95 (3,400 -> 3,395; 3,460 -> 3,495). */
export const roundTo95 = (n: number) => Math.max(95, Math.round((n - 95) / 100) * 100 + 95);

type Input = {
  quoteAmount?: number | null; acceptedAmount?: number | null;
  transferFee?: number | null; plotCount?: number | null;
  buyerFees?: BuyerFee[] | null; retailPerSpace?: number | null;
};

/** New buyer offers only: preserve seller terms and existing fees; every buyer total ends in 95. */
export function buyerQuotePricing(input: Input) {
  const base = quoteFigures(input);
  const retail = Number(input.retailPerSpace);
  const retailKnown = Number.isFinite(retail) && retail > 0;
  const feeKnown = input.transferFee != null && Number.isFinite(Number(input.transferFee)) && Number(input.transferFee) >= 0;
  const countKnown = Number.isInteger(Number(input.plotCount)) && Number(input.plotCount) > 0;
  const minimumBuyerTotal = retailKnown && countKnown ? Math.ceil((retail * base.plotCount * MIN_BUYER_RETAIL_SHARE - 1e-8) * 100) / 100 : null;
  const floorFee = base.hasQuote && feeKnown && minimumBuyerTotal !== null ? cents(Math.max(0, minimumBuyerTotal - base.buyerPriceTotal)) : 0;
  const beforeRounding = cents(base.buyerPriceTotal + floorFee);

  // Owner rule (15 Dec 2026): the price a buyer sees ends in 95, to the nearest such figure.
  // Several spaces together never cost more than the same spaces bought one at a time.
  let total = beforeRounding;
  if (base.hasQuote && feeKnown) {
    total = roundTo95(beforeRounding);
    if (base.plotCount > 1) {
      const each = buyerQuotePricing({ ...input, plotCount: 1 }).buyerPriceTotal;
      while (total > each * base.plotCount && total - 100 >= 95) total -= 100;
    }
    // Owner rule (16 Dec 2026): never under 70% of cemetery retail — take the next 95 at or above it.
    while (minimumBuyerTotal !== null && total < minimumBuyerTotal) total += 100;
  }
  const rounding = cents(total - beforeRounding);
  // Rounding up joins the adjustment fee; rounding down comes off that fee first, then off our buyer commission.
  const adjustmentFee = cents(Math.max(0, floorFee + rounding));
  const offCommission = cents(Math.min(0, floorFee + rounding));
  const buyerFees = adjustmentFee > 0 ? [...base.buyerFees, { id: "retail_floor_adjustment", label: RETAIL_ADJUSTMENT_LABEL, amount: adjustmentFee }] : base.buyerFees;
  return {
    ...base, buyerFees, buyerFeesTotal: cents(base.buyerFeesTotal + adjustmentFee),
    buyerPremiumTotal: cents(base.buyerPremiumTotal + offCommission),
    buyerPriceTotal: total,
    adjustmentFee, rounding, minimumBuyerTotal, retailKnown, pricingVersion: BUYER_PRICING_VERSION,
  };
}
