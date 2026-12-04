import { describe, expect, it } from "vitest";
import { BROKER_SHARE, CLASSIFIED_SHARE, PRICE_BANDS, SPACES_OWNED, STATS_EDITION, TEXAS, channelPrices } from "@/data/texasPlotStatistics";

describe("Texas plot statistics page", () => {
  it("puts broker resale at 75% of the cemetery price", () => {
    expect(BROKER_SHARE).toBe(0.75);
    expect(channelPrices(10000).broker).toBe(7500);
  });
  it("puts classified or eBay resale at 41% of the cemetery price", () => {
    expect(CLASSIFIED_SHARE).toBe(0.41);
    expect(channelPrices(10000).classified).toBe(4100);
  });
  it("is labelled as the 2027 edition", () => {
    expect(STATS_EDITION).toBe(2027);
  });
  it("derives the statewide resale figures from the statewide cemetery price", () => {
    expect(channelPrices(TEXAS.average)).toEqual({ cemetery: 12900, broker: 9700, classified: 5300 });
  });
  it("keeps every share chart adding up to 100%", () => {
    expect(PRICE_BANDS.reduce((a, b) => a + b.share, 0)).toBe(100);
    expect(SPACES_OWNED.reduce((a, b) => a + b.share, 0)).toBe(100);
  });
});
