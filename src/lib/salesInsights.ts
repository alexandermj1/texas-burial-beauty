// Averages, rankings and distributions for the admin Performance tab.
// Pure so every figure on a card or chart can be tested.

export interface InsightRow {
  sale_date: string; // YYYY-MM-DD
  sale_amount: number | null;
  profit: number | null;
}

export type Measure = "profit" | "avgProfit" | "avgSale" | "margin" | "sales";

export interface GroupSummary {
  key: string;
  label: string;
  count: number;
  revenue: number;
  profit: number;
  /** Revenue divided by number of sales. */
  avgSale: number;
  /** Profit divided by number of sales. */
  avgProfit: number;
  /** Profit as a share of revenue (0–1), null when there is no revenue. */
  margin: number | null;
  lastSale: string;
  /** Most frequent counterpart: an agent's top cemetery, a cemetery's top seller. */
  top: string | null;
  /** Share of all profit in the rows given (0–1). */
  share: number;
}

export function summarize<R extends InsightRow>(
  rows: R[],
  keyOf: (r: R) => string | null,
  counterpartOf?: (r: R) => string | null,
  labelOf: (key: string) => string = (k) => k
): GroupSummary[] {
  const map = new Map<string, { count: number; revenue: number; profit: number; lastSale: string; others: Map<string, number> }>();
  let allProfit = 0;
  for (const r of rows) {
    const key = keyOf(r);
    if (!key) continue;
    const cur = map.get(key) ?? { count: 0, revenue: 0, profit: 0, lastSale: r.sale_date, others: new Map() };
    cur.count += 1;
    cur.revenue += r.sale_amount ?? 0;
    cur.profit += r.profit ?? 0;
    allProfit += r.profit ?? 0;
    if (r.sale_date > cur.lastSale) cur.lastSale = r.sale_date;
    const other = counterpartOf?.(r);
    if (other) cur.others.set(other, (cur.others.get(other) ?? 0) + 1);
    map.set(key, cur);
  }
  return Array.from(map.entries())
    .map(([key, g]) => ({
      key,
      label: labelOf(key),
      count: g.count,
      revenue: g.revenue,
      profit: g.profit,
      avgSale: g.revenue / g.count,
      avgProfit: g.profit / g.count,
      margin: g.revenue > 0 ? g.profit / g.revenue : null,
      lastSale: g.lastSale,
      top: Array.from(g.others.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      share: allProfit > 0 ? g.profit / allProfit : 0,
    }))
    .sort((a, b) => b.profit - a.profit);
}

export const measureValue = (g: Pick<GroupSummary, "profit" | "avgProfit" | "avgSale" | "margin" | "count">, m: Measure): number =>
  m === "profit" ? g.profit : m === "avgProfit" ? g.avgProfit : m === "avgSale" ? g.avgSale : m === "margin" ? g.margin ?? 0 : g.count;

/** The figure across all rows together: per-sale averages are pooled, not averaged again. */
export function pooled(rows: InsightRow[], m: Measure): number {
  const count = rows.length;
  const revenue = rows.reduce((s, r) => s + (r.sale_amount ?? 0), 0);
  const profit = rows.reduce((s, r) => s + (r.profit ?? 0), 0);
  if (m === "profit") return profit;
  if (m === "sales") return count;
  if (m === "avgProfit") return count ? profit / count : 0;
  if (m === "avgSale") return count ? revenue / count : 0;
  return revenue > 0 ? profit / revenue : 0;
}

export const median = (values: number[]): number => {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
};

const BUCKETS: { label: string; min: number; max: number }[] = [
  { label: "Loss", min: -Infinity, max: 0 },
  { label: "Under $1k", min: 0, max: 1000 },
  { label: "$1k–2.5k", min: 1000, max: 2500 },
  { label: "$2.5k–5k", min: 2500, max: 5000 },
  { label: "$5k–10k", min: 5000, max: 10000 },
  { label: "$10k–20k", min: 10000, max: 20000 },
  { label: "$20k+", min: 20000, max: Infinity },
];

/** How many sales fall into each band of profit per sale. */
export function profitHistogram(rows: InsightRow[]): { label: string; count: number }[] {
  const out = BUCKETS.map((b) => ({ label: b.label, count: 0 }));
  for (const r of rows) {
    if (r.profit == null) continue;
    const i = BUCKETS.findIndex((b) => r.profit! >= b.min && r.profit! < b.max);
    if (i >= 0) out[i]!.count += 1;
  }
  return out;
}

/**
 * The typical figure for each calendar month across every year on record.
 * The month in progress and later months are left out so a half-finished
 * month cannot drag the average down.
 */
export function seasonality(rows: InsightRow[], m: Measure, today: Date = new Date()): (number | null)[] {
  const cutoff = today.getFullYear() * 12 + today.getMonth();
  const months = Array.from({ length: 12 }, () => new Map<number, { count: number; revenue: number; profit: number }>());
  for (const r of rows) {
    const year = Number(r.sale_date.slice(0, 4));
    const month = Number(r.sale_date.slice(5, 7)) - 1;
    if (!Number.isFinite(year) || month < 0 || month > 11 || year * 12 + month >= cutoff) continue;
    const cur = months[month]!.get(year) ?? { count: 0, revenue: 0, profit: 0 };
    cur.count += 1;
    cur.revenue += r.sale_amount ?? 0;
    cur.profit += r.profit ?? 0;
    months[month]!.set(year, cur);
  }
  return months.map((byYear) => {
    const years = Array.from(byYear.values());
    if (years.length === 0) return null;
    const count = years.reduce((s, y) => s + y.count, 0);
    const revenue = years.reduce((s, y) => s + y.revenue, 0);
    const profit = years.reduce((s, y) => s + y.profit, 0);
    if (m === "profit") return profit / years.length;
    if (m === "sales") return count / years.length;
    if (m === "avgProfit") return profit / count;
    if (m === "avgSale") return revenue / count;
    return revenue > 0 ? profit / revenue : null;
  });
}
