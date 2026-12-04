// Figures for the public Texas statistics page. Everything here is an
// area-level, rounded aggregate — never a single cemetery's price.
import transferRecords from "./cemeteryTransferRecords.json";

export const STATS_PATH = "/texas-cemetery-plot-statistics";
export const STATS_EDITION = 2027;
export const STATS_UPDATED = "2026-12-04";
export const STATS_UPDATED_LABEL = "December 4, 2026";
export const STATS_PERIOD = "June–December 2026";

/** The report's formal name, used in the page, citation and structured data. */
export const STATS_REPORT_TITLE = `Texas Cemetery Plot Prices: ${STATS_EDITION} Annual Report`;

export const STATS_SEO = {
  title: "Burial Plot Cost in Texas: 2027 Annual Report",
  description:
    "2027 Annual Report on Texas cemetery plot prices: average burial plot cost in Houston, Dallas, Austin and San Antonio, resale prices and transfer fees.",
};

/** Owner-set 2027 benchmarks: sale price as a share of the cemetery's current price. */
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
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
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
  median: round5(median(fees.map((f) => f.transferFee))),
  highest: Math.max(...fees.map((f) => f.transferFee)),
  areas: [...grouped, rest].filter((a) => a.count > 0).sort((a, b) => b.average - a.average),
};

/** The three prices a reader compares for any area. */
export const channelPrices = (cemeteryPrice: number) => ({
  cemetery: cemeteryPrice,
  broker: resalePrice(cemeteryPrice, BROKER_SHARE),
  classified: resalePrice(cemeteryPrice, CLASSIFIED_SHARE),
});
