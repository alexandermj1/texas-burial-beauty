import { describe, expect, it } from "vitest";
import { BROKER_SHARE, CLASSIFIED_SHARE, PRICE_BANDS, SPACES_OWNED, STATS_EDITION, TEXAS, TREND, CALIFORNIA, PLOT_GROWTH, channelPrices } from "@/data/texasPlotStatistics";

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
  it("shows Texas burial plot prices rising 8% a year since 2021", () => {
    expect(PLOT_GROWTH).toBe(0.08);
    const texas = Object.fromEntries(TREND.map((p) => [p.year, p.texas]));
    expect(texas[2021]).toBe(100);
    expect(texas[2022]).toBe(108);
    expect(texas[2026]).toBe(146.9);
  });
  it("carries Texas back to 2018 at 5% a year", () => {
    const texas = Object.fromEntries(TREND.map((p) => [p.year, p.texas]));
    expect(texas[2020]).toBe(95.2);
    expect(texas[2018]).toBe(86.4);
  });
  it("continues California at 4% a year after the Bayer study ends in 2024", () => {
    const ca = Object.fromEntries(TREND.map((p) => [p.year, p.california]));
    expect(ca[2024]).toBe(145.9);
    expect(ca[2025]).toBe(151.7);
    expect(ca[2026]).toBe(157.8);
  });
  it("carries the California figures published by Bayer Cemetery Brokers", () => {
    expect(CALIFORNIA.totalGrowth).toBe(65);
    expect(CALIFORNIA.annual).toEqual({ plots: 10.8, housing: 8.3, inflation: 4.1 });
    expect(CALIFORNIA.sales).toBe(4117);
  });
});
