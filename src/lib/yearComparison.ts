// Year-over-year sales comparison for the admin Performance tab.
// Pure so the month bucketing and running totals can be tested.

export type YearMetric = "profit" | "revenue" | "sales" | "avgProfit" | "avgSale";

export interface YearComparisonRow {
  sale_date: string; // YYYY-MM-DD
  sale_amount: number | null;
  profit: number | null;
}

export interface YearSeries {
  year: number;
  /** 12 entries, January first. null = month has not happened yet. */
  monthly: (number | null)[];
  /** Running total through each month. null = month has not happened yet. */
  cumulative: (number | null)[];
  total: number;
}

const valueOf = (r: YearComparisonRow, metric: YearMetric) =>
  metric === "profit" || metric === "avgProfit" ? r.profit ?? 0 : metric === "revenue" || metric === "avgSale" ? r.sale_amount ?? 0 : 1;

/** Per-sale averages: each month is that month's average, the running line is the average so far that year. */
export const isAverageMetric = (metric: YearMetric) => metric === "avgProfit" || metric === "avgSale";

/**
 * Buckets sales by calendar year and month. Months after `today` are left
 * empty so the current year's line stops at the present month instead of
 * running flat to December.
 */
export function buildYearSeries(rows: YearComparisonRow[], metric: YearMetric, today: Date = new Date()): YearSeries[] {
  const average = isAverageMetric(metric);
  const byYear = new Map<number, number[]>();
  const counts = new Map<number, number[]>();
  for (const r of rows) {
    const year = Number(r.sale_date.slice(0, 4));
    const month = Number(r.sale_date.slice(5, 7)) - 1;
    if (!Number.isFinite(year) || month < 0 || month > 11) continue;
    if (!byYear.has(year)) {
      byYear.set(year, Array(12).fill(0));
      counts.set(year, Array(12).fill(0));
    }
    byYear.get(year)![month]! += valueOf(r, metric);
    counts.get(year)![month]! += 1;
  }
  const nowYear = today.getFullYear();
  const nowMonth = today.getMonth();
  return Array.from(byYear.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([year, months]) => {
      let running = 0;
      let runningCount = 0;
      const n = counts.get(year)!;
      const monthly: (number | null)[] = [];
      const cumulative: (number | null)[] = [];
      months.forEach((v, m) => {
        const future = year > nowYear || (year === nowYear && m > nowMonth);
        if (future) {
          monthly.push(null);
          cumulative.push(null);
          return;
        }
        running += v;
        runningCount += n[m]!;
        monthly.push(average ? (n[m] ? v / n[m] : 0) : v);
        cumulative.push(average ? (runningCount ? running / runningCount : 0) : running);
      });
      return { year, monthly, cumulative, total: average ? (runningCount ? running / runningCount : 0) : running };
    });
}

/** Running total a year had reached by the end of the given month (0 = January). */
export const totalThroughMonth = (s: YearSeries, month: number) => {
  for (let m = Math.min(month, 11); m >= 0; m--) if (s.cumulative[m] != null) return s.cumulative[m] as number;
  return 0;
};
