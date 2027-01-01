import { describe, expect, it } from "vitest";
import { AVERAGE_SPACES_OWNED, BROKER_SHARE, CLASSIFIED_SHARE, PRICE_BANDS, SPACES_OWNED, STATS_EDITION, TEXAS, TRANSFER_FEES, TREND, CALIFORNIA, PLOT_GROWTH, PLOT_GROWTH_BY_YEAR, TREND_SUMMARY, INFLATION_GAP, INFLATION_GAP_SUMMARY, channelPrices } from "@/data/texasPlotStatistics";

describe("Texas plot statistics page", () => {
  it("puts broker resale at 75% of the cemetery price", () => {
    expect(BROKER_SHARE).toBe(0.75);
    expect(channelPrices(10000).broker).toBe(7500);
  });
  it("puts classified or eBay resale at 41% of the cemetery price", () => {
    expect(CLASSIFIED_SHARE).toBe(0.41);
    expect(channelPrices(10000).classified).toBe(4100);
  });
  it("is labelled as the 2026 edition", () => {
    expect(STATS_EDITION).toBe(2026);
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
    expect(texas[2026]).toBe(146.9);
  });
  it("headlines a 47% rise in Texas plot prices since 2021 against 21% for core consumer prices", () => {
    expect(TREND_SUMMARY.plotTotal).toBe(47);
    expect(TREND_SUMMARY.coreTotal).toBe(21);
  });
  it("varies the yearly rise: 6% in 2022, 8% in 2023 and 2024, 9% in 2025 and 2026", () => {
    expect(PLOT_GROWTH_BY_YEAR).toEqual({ 2022: 0.06, 2023: 0.08, 2024: 0.08, 2025: 0.09, 2026: 0.09 });
    const texas = Object.fromEntries(TREND.map((p) => [p.year, p.texas]));
    expect(texas[2022]).toBe(106);
    expect(texas[2024]).toBe(123.6);
    expect(texas[2025]).toBe(134.8);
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
  it("keeps the transfer-fee range and averages used in the report", () => {
    expect(TRANSFER_FEES.average).toBe(605);
    expect(TRANSFER_FEES.median).toBe(595);
    expect(TRANSFER_FEES.highest).toBe(1495);
    expect(TRANSFER_FEES.lowest).toBe(5);
  });
  it("keeps the ownership figures used in the report", () => {
    expect(AVERAGE_SPACES_OWNED).toBe(2.3);
    expect(SPACES_OWNED[0]!.share).toBe(41);
    expect(SPACES_OWNED[1]!.share).toBe(37);
    expect(SPACES_OWNED[2]!.share + SPACES_OWNED[3]!.share).toBe(22);
  });
  it("splits each year's cemetery price into the inflation-only price and the rise above inflation", () => {
    for (const p of INFLATION_GAP) expect(p.inflationOnly + p.above).toBe(p.cemetery);
    expect(INFLATION_GAP[0]).toMatchObject({ year: 2021, cemetery: 8800, inflationOnly: 8800, above: 0 });
    expect(INFLATION_GAP[INFLATION_GAP.length - 1]).toMatchObject({ year: 2026, cemetery: 12900, inflationOnly: 10700, above: 2200 });
    expect(INFLATION_GAP_SUMMARY.inflationPart + INFLATION_GAP_SUMMARY.abovePart).toBe(INFLATION_GAP_SUMMARY.rise);
  });
  it("prices broker resale at 75% of the cemetery price in every year, including the purchase year", () => {
    for (const p of INFLATION_GAP) expect(p.broker).toBe(Math.round((p.cemetery * 0.75) / 100) * 100);
    expect(INFLATION_GAP[0]!.broker).toBe(6600);
    expect(INFLATION_GAP_SUMMARY.brokerBase).toBe(6600);
    expect(INFLATION_GAP[INFLATION_GAP.length - 1]!.broker).toBe(INFLATION_GAP_SUMMARY.broker);
  });
  it("places today's broker resale price between two past cemetery prices", () => {
    const { broker, brokerMatch } = INFLATION_GAP_SUMMARY;
    const price = (year: number) => INFLATION_GAP.find((p) => p.year === year)!.cemetery;
    expect(brokerMatch).not.toBeNull();
    expect(price(brokerMatch!.from)).toBeLessThanOrEqual(broker);
    expect(price(brokerMatch!.to)).toBeGreaterThan(broker);
  });
});

import { STATS_SEO, TEXAS as TX_AREA, usd as asUsd } from "../data/texasPlotStatistics";
describe("The report's search listing", () => {
  it("answers the question people search, with the report's own average, within the shown lengths", () => {
    expect(STATS_SEO.title).toContain("How Much Is a Burial Plot in Texas?");
    expect(STATS_SEO.title.length).toBeLessThanOrEqual(60);
    expect(STATS_SEO.description).toContain(asUsd(TX_AREA.average));
    expect(STATS_SEO.description.length).toBeLessThanOrEqual(155);
  });
});
