// Cemetery-by-cemetery trends across years for the admin Performance tab.
// Pure so the like-for-like comparison and the gainers/fallers order can be tested.

export type TrendMetric = "profit" | "revenue" | "sales" | "avgProfit";

export interface TrendRow {
  sale_date: string; // YYYY-MM-DD
  sale_amount: number | null;
  profit: number | null;
}

interface YearFigures {
  profit: number;
  revenue: number;
  count: number;
}

export interface CemeteryTrend {
  key: string;
  byYear: Record<number, YearFigures>;
}

export interface TrendTable {
  years: number[];
  /** Last month counted in every year (0 = January), so years are compared at the same point. */
  throughMonth: number;
  cemeteries: CemeteryTrend[];
}

export const trendValue = (t: CemeteryTrend, year: number, metric: TrendMetric) => {
  const f = t.byYear[year];
  if (!f) return 0;
  return metric === "profit" ? f.profit : metric === "revenue" ? f.revenue : metric === "sales" ? f.count : f.count ? f.profit / f.count : 0;
};

/**
 * Totals per cemetery per year. When the newest year is still running, every
 * year only counts January up to the present month, so an unfinished year is
 * never judged against a full one.
 */
export function buildCemeteryTrends<R extends TrendRow>(rows: R[], keyOf: (r: R) => string | null, today: Date = new Date()): TrendTable {
  const years = Array.from(new Set(rows.map((r) => Number(r.sale_date.slice(0, 4))).filter(Number.isFinite))).sort((a, b) => a - b);
  const newest = years[years.length - 1];
  const throughMonth = newest === today.getFullYear() ? today.getMonth() : 11;
  const map = new Map<string, CemeteryTrend>();
  for (const r of rows) {
    const key = keyOf(r);
    const year = Number(r.sale_date.slice(0, 4));
    const month = Number(r.sale_date.slice(5, 7)) - 1;
    if (!key || !Number.isFinite(year) || month > throughMonth) continue;
    if (!map.has(key)) map.set(key, { key, byYear: {} });
    const f = (map.get(key)!.byYear[year] ??= { profit: 0, revenue: 0, count: 0 });
    f.profit += r.profit ?? 0;
    f.revenue += r.sale_amount ?? 0;
    f.count += 1;
  }
  return { years, throughMonth, cemeteries: Array.from(map.values()) };
}

export interface Mover {
  key: string;
  from: number;
  to: number;
  change: number;
  salesFrom: number;
  salesTo: number;
}

/** Change from one year to another for every cemetery, biggest gain first. */
export function movers(table: TrendTable, metric: TrendMetric, fromYear: number, toYear: number): Mover[] {
  return table.cemeteries
    .map((t) => {
      const from = trendValue(t, fromYear, metric);
      const to = trendValue(t, toYear, metric);
      return { key: t.key, from, to, change: to - from, salesFrom: t.byYear[fromYear]?.count ?? 0, salesTo: t.byYear[toYear]?.count ?? 0 };
    })
    .filter((m) => m.salesFrom > 0 || m.salesTo > 0)
    .sort((a, b) => b.change - a.change);
}
