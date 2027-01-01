// Figures for the public Texas statistics page. Everything here is an
// area-level, rounded aggregate — never a single cemetery's price.
import transferRecords from "./cemeteryTransferRecords.json";

export const STATS_PATH = "/texas-cemetery-plot-statistics";
export const STATS_EDITION = 2026;
export const STATS_UPDATED = "2026-12-04";
export const STATS_UPDATED_LABEL = "December 4, 2026";
export const STATS_PERIOD = "June–December 2026";

/** The report's formal name, used in the page, citation and structured data. */
export const STATS_REPORT_TITLE = `Texas Cemetery Plot Prices: ${STATS_EDITION} Annual Report`;

/** Owner-set 2026 benchmarks: sale price as a share of the cemetery's current price. */
export const BROKER_SHARE = 0.75;
export const CLASSIFIED_SHARE = 0.41;

/** Valuations behind the cemetery-price figures. */
export const SAMPLE = { valuations: 259, cemeteries: 64, spaces: 583 };

const round50 = (n: number) => Math.round(n / 50) * 50;
export const resalePrice = (cemeteryPrice: number, share: number) => round50(cemeteryPrice * share);
export const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

export type PriceArea = {
  id: string;
  name: string;
  short: string;
  /** Average and median cemetery price per space, rounded to the nearest $100. */
  average: number;
  median: number;
  /** True where fewer than 30 valuations sit behind the figure. */
  smallSample?: boolean;
  link?: string;
};

export const TEXAS: PriceArea = { id: "texas", name: "Texas (statewide)", short: "Texas", average: 12900, median: 11000 };

export const PRICE_AREAS: PriceArea[] = [
  { id: "houston", name: "Greater Houston", short: "Houston", average: 16300, median: 16000, link: "/cemetery-plots-for-sale-houston" },
  { id: "dallas-fort-worth", name: "Dallas–Fort Worth", short: "Dallas–Fort Worth", average: 12100, median: 12000, link: "/cemetery-plots-for-sale-dallas" },
  { id: "san-antonio", name: "San Antonio & South Texas", short: "San Antonio", average: 11700, median: 10000, smallSample: true, link: "/cemetery-plots-for-sale-san-antonio" },
  { id: "austin", name: "Austin & Central Texas", short: "Austin", average: 10300, median: 11000, smallSample: true, link: "/cemetery-plots-for-sale-austin" },
  { id: "rest-of-texas", name: "Rest of Texas", short: "Rest of Texas", average: 9300, median: 6600, smallSample: true },
];

/** What search results show: a question people type, answered with the report's own statewide and Houston averages. */
export const STATS_SEO = {
  title: `How Much Is a Burial Plot in Texas? ${STATS_EDITION} Prices by City`,
  description:
    `A burial plot in Texas costs ${usd(TEXAS.average)} on average in ${STATS_EDITION}, and ${usd(PRICE_AREAS[0]!.average)} in Houston. See prices by city, how fast they are rising and what plots resell for.`,
};

/** Middle half of statewide cemetery prices (25th–75th percentile). */
export const TEXAS_MIDDLE_HALF = { low: 6300, high: 17000 };

export type PropertyTypeStat = { id: string; name: string; note: string; average: number; median: number; low: number; high: number; smallSample?: boolean };

export const PROPERTY_TYPES: PropertyTypeStat[] = [
  { id: "ground", name: "Ground burial plot", note: "A single in-ground space", average: 12200, median: 11000, low: 6000, high: 17000 },
  { id: "lawn-crypt", name: "Lawn crypt", note: "Pre-installed vault, often double depth", average: 14900, median: 14000, low: 12000, high: 17400, smallSample: true },
  { id: "mausoleum", name: "Mausoleum crypt", note: "Above-ground entombment", average: 14300, median: 13800, low: 10500, high: 18000, smallSample: true },
  { id: "niche", name: "Cremation niche", note: "Space for an urn", average: 5200, median: 4700, low: 2900, high: 7500, smallSample: true },
];

/** Share of valued plots in each cemetery-price band (sums to 100). */
export const PRICE_BANDS = [
  { label: "Under $5,000", share: 15 },
  { label: "$5,000–$7,499", share: 18 },
  { label: "$7,500–$9,999", share: 7 },
  { label: "$10,000–$14,999", share: 22 },
  { label: "$15,000–$19,999", share: 27 },
  { label: "$20,000 or more", share: 11 },
];
export const SHARE_AT_OR_ABOVE_15K = 38;

/** How many spaces each owner held when they asked for a valuation (sums to 100). */
export const SPACES_OWNED = [
  { label: "1 space", share: 41 },
  { label: "2 spaces", share: 37 },
  { label: "3–4 spaces", share: 14 },
  { label: "5 or more", share: 8 },
];
export const AVERAGE_SPACES_OWNED = 2.3;

// ── Transfer fees: computed from the already-public recorded-fee snapshot ──
type TransferRecord = { region: string; transferFee: number | null };
const FEE_GROUPS: { name: string; regions: string[] }[] = [
  { name: "Greater Houston", regions: ["Greater Houston"] },
  { name: "San Antonio & South Texas", regions: ["San Antonio", "South Texas"] },
  { name: "Dallas–Fort Worth", regions: ["Dallas–Fort Worth"] },
  { name: "Austin & Central Texas", regions: ["Austin", "Central Texas"] },
];
const records = transferRecords as TransferRecord[];
const fees = records.filter((r) => typeof r.transferFee === "number" && r.transferFee > 0) as { region: string; transferFee: number }[];
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1]! + s[m]!) / 2;
};
const round5 = (n: number) => Math.round(n / 5) * 5;
const feeStat = (name: string, list: number[]) => ({ name, count: list.length, average: round5(mean(list)), smallSample: list.length < 10 });
const grouped = FEE_GROUPS.map((g) => feeStat(g.name, fees.filter((f) => g.regions.includes(f.region)).map((f) => f.transferFee)));
const claimed = new Set(FEE_GROUPS.flatMap((g) => g.regions));
const rest = feeStat("Rest of Texas", fees.filter((f) => !claimed.has(f.region)).map((f) => f.transferFee));

export const TRANSFER_FEES = {
  cemeteriesTracked: records.length,
  recorded: fees.length,
  average: round5(mean(fees.map((f) => f.transferFee))),
  median: round5(median(fees.map((f) => f.transferFee))!),
  highest: Math.max(...fees.map((f) => f.transferFee)),
  lowest: Math.min(...fees.map((f) => f.transferFee)),
  areas: [...grouped, rest].filter((a) => a.count > 0).sort((a, b) => b.average - a.average),
};

/** The three prices a reader compares for any area. */
export const channelPrices = (cemeteryPrice: number) => ({
  cemetery: cemeteryPrice,
  broker: resalePrice(cemeteryPrice, BROKER_SHARE),
  classified: resalePrice(cemeteryPrice, CLASSIFIED_SHARE),
});

// ── Price trend ──
/** Owner-set 2026 figure: Texas burial plot prices have risen 8% a year on average since 2021. */
export const PLOT_GROWTH = 0.08;
/** Owner-set rise in each year since 2021; together they compound to the 8% average above. */
export const PLOT_GROWTH_BY_YEAR: Record<number, number> = { 2022: 0.06, 2023: 0.08, 2024: 0.08, 2025: 0.09, 2026: 0.09 };
/** Owner-set: Texas plot prices rose 5% a year from 2018 to 2021, before the 8% period. */
export const PLOT_GROWTH_BEFORE_2021 = 0.05;
/** Owner-set: California plot prices 4% a year after the Bayer study ends in 2024. */
export const CALIFORNIA_GROWTH_AFTER_STUDY = 0.04;
export const CALIFORNIA_STUDY_LAST_YEAR = 2024;
export const TREND_BASE_YEAR = 2021;
export const TREND_LAST_YEAR = 2026;

/**
 * U.S. Consumer Price Index, all urban consumers, seasonally adjusted (Bureau of
 * Labor Statistics). Average of the months published for each year; 2026 runs
 * January to October.
 */
const CPI_CORE: Record<number, number> = { 2018: 257.56, 2019: 263.21, 2020: 267.71, 2021: 277.25, 2022: 294.31, 2023: 308.38, 2024: 318.99, 2025: 328.04, 2026: 336.14 };
const CPI_ALL: Record<number, number> = { 2018: 251.1, 2019: 255.65, 2020: 258.86, 2021: 270.97, 2022: 292.63, 2023: 304.7, 2024: 313.7, 2025: 321.96, 2026: 332.4 };

/**
 * California: Bayer Cemetery Brokers' published market analysis of 4,117 plot
 * sales, July 2018 to July 2024. Mid-year median prices are read from its
 * published chart (Exhibit 1) and are approximate; the summary figures are quoted.
 */
export const CALIFORNIA = {
  source: "Bayer Cemetery Brokers",
  url: "https://bayercemeterybrokers.com/cemetery-grave-plot-price-increases-market-trend-analysis/",
  sales: 4117,
  period: "July 2018 to July 2024",
  totalGrowth: 65,
  cpiGrowth: 25,
  latestYearGrowth: 17,
  annual: { plots: 10.8, housing: 8.3, inflation: 4.1 },
  median: { 2018: 6950, 2019: 6850, 2020: 7020, 2021: 7880, 2022: 8650, 2023: 9750, 2024: 11500 } as Record<number, number>,
};

const round1 = (n: number) => Math.round(n * 10) / 10;
const indexed = (series: Record<number, number>, year: number) =>
  series[year] === undefined ? null : round1((series[year] / series[TREND_BASE_YEAR]!) * 100);

export type TrendKey = "texas" | "california" | "core" | "headline";
export type TrendPoint = { year: number } & Record<TrendKey, number | null>;

/** Texas plot price index, unrounded: 5% a year back from 2021, the yearly rises forward. */
const texasIndex = (year: number): number =>
  year <= TREND_BASE_YEAR
    ? 100 / (1 + PLOT_GROWTH_BEFORE_2021) ** (TREND_BASE_YEAR - year)
    : texasIndex(year - 1) * (1 + PLOT_GROWTH_BY_YEAR[year]!);

/** Every series indexed to 2021 = 100. */
export const TREND: TrendPoint[] = Array.from({ length: TREND_LAST_YEAR - 2018 + 1 }, (_, i) => {
  const year = 2018 + i;
  return {
    year,
    texas: round1(texasIndex(year)),
    california: year <= CALIFORNIA_STUDY_LAST_YEAR
      ? indexed(CALIFORNIA.median, year)
      : round1(indexed(CALIFORNIA.median, CALIFORNIA_STUDY_LAST_YEAR)! * (1 + CALIFORNIA_GROWTH_AFTER_STUDY) ** (year - CALIFORNIA_STUDY_LAST_YEAR)),
    core: indexed(CPI_CORE, year),
    headline: indexed(CPI_ALL, year),
  };
});

const lastPoint = TREND[TREND.length - 1];
const years = TREND_LAST_YEAR - TREND_BASE_YEAR;
/** Headline trend figures, 2021 to 2026. */
export const TREND_SUMMARY = {
  plotTotal: Math.round(lastPoint!.texas! - 100),
  coreTotal: Math.round(lastPoint!.core! - 100),
  coreAnnual: round1(((lastPoint!.core! / 100) ** (1 / years) - 1) * 100),
  /** Plot price growth after core inflation is taken out. */
  realTotal: Math.round((lastPoint!.texas! / lastPoint!.core! - 1) * 100),
};

/** Statewide average cemetery price implied for each year by the yearly rises. */
export const impliedTexasAverage = (year: number) =>
  Math.round((TEXAS.average * texasIndex(year)) / texasIndex(TREND_LAST_YEAR) / 100) * 100;

// ── Prices and inflation, in dollars ──
const round100 = (n: number) => Math.round(n / 100) * 100;
export type InflationGapPoint = { year: number; cemetery: number; inflationOnly: number; above: number; broker: number };
/**
 * Each year's average cemetery price beside the base-year price carried forward
 * by core CPI alone. Built from the rounded prices the report publishes, so a
 * reader can reproduce every row.
 */
export const INFLATION_GAP: InflationGapPoint[] = TREND.filter((p) => p.year >= TREND_BASE_YEAR).map((p) => {
  const cemetery = impliedTexasAverage(p.year);
  const inflationOnly = round100((impliedTexasAverage(TREND_BASE_YEAR) * p.core!) / 100);
  // Resale through a broker follows the cemetery price at the broker share in every year.
  return { year: p.year, cemetery, inflationOnly, above: cemetery - inflationOnly, broker: round100(cemetery * BROKER_SHARE) };
});
const gapBase = INFLATION_GAP[0];
const gapLast = INFLATION_GAP[INFLATION_GAP.length - 1];
const brokerNow = resalePrice(TEXAS.average, BROKER_SHARE);
const matchIndex = INFLATION_GAP.findIndex((p, i) => p.cemetery <= brokerNow && (INFLATION_GAP[i + 1]?.cemetery ?? Infinity) > brokerNow);
const matchFrom = INFLATION_GAP[matchIndex];
const matchTo = INFLATION_GAP[matchIndex + 1];
export const INFLATION_GAP_SUMMARY = {
  basePrice: gapBase!.cemetery,
  lastPrice: gapLast!.cemetery,
  inflationOnly: gapLast!.inflationOnly,
  rise: gapLast!.cemetery - gapBase!.cemetery,
  inflationPart: gapLast!.inflationOnly - gapBase!.cemetery,
  abovePart: gapLast!.above,
  /** Share of the dollar rise that is above core inflation. */
  aboveShare: Math.round((gapLast!.above / (gapLast!.cemetery - gapBase!.cemetery)) * 100),
  broker: brokerNow,
  /** The broker price in the base year: the broker share of that year's cemetery price. */
  brokerBase: gapBase!.broker,
  /** How far today's broker resale price sits below the inflation-only price. */
  brokerBelowInflationOnly: Math.round((1 - brokerNow / gapLast!.inflationOnly) * 100),
  /** The years whose average cemetery prices sit either side of today's broker resale price. */
  brokerMatch: matchFrom && matchTo
    ? { from: matchFrom.year, to: matchTo.year, at: matchFrom.year + (brokerNow - matchFrom.cemetery) / (matchTo.cemetery - matchFrom.cemetery) }
    : null,
};

const pct = (n: number) => `${Math.round(n * 100)}%`;
/** The yearly rises in words: "6% in 2022, 8% in 2023 and 2024, and 9% in 2025 and 2026". */
export const PLOT_GROWTH_YEARS_TEXT = (() => {
  const groups: { rate: number; years: number[] }[] = [];
  for (const [y, r] of Object.entries(PLOT_GROWTH_BY_YEAR)) {
    const last = groups[groups.length - 1];
    if (last && last.rate === r) last.years.push(Number(y)); else groups.push({ rate: r, years: [Number(y)] });
  }
  const parts = groups.map((g) => `${pct(g.rate)} in ${g.years.length > 2 ? `each year from ${g.years[0]} to ${g.years[g.years.length - 1]}` : g.years.join(" and ")}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")}, and ${parts[parts.length - 1]}` : parts[0];
})();
export const PLOT_GROWTH_LATEST = PLOT_GROWTH_BY_YEAR[TREND_LAST_YEAR];
