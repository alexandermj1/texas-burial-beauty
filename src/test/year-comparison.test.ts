import { describe, expect, it } from "vitest";
import { buildYearSeries, totalThroughMonth } from "@/lib/yearComparison";

const rows = [
  { sale_date: "2025-01-10", sale_amount: 1000, profit: 400 },
  { sale_date: "2025-01-31", sale_amount: 500, profit: 100 },
  { sale_date: "2025-03-02", sale_amount: 2000, profit: 900 },
  { sale_date: "2025-12-30", sale_amount: 300, profit: 50 },
  { sale_date: "2026-02-01", sale_amount: 4000, profit: 1500 },
  { sale_date: "2026-06-15", sale_amount: 1000, profit: null },
];

describe("year comparison", () => {
  it("accumulates profit month by month through December", () => {
    const [y2025] = buildYearSeries(rows, "profit", new Date(2026, 5, 20));
    expect(y2025!.year).toBe(2025);
    expect(y2025!.monthly.slice(0, 3)).toEqual([500, 0, 900]);
    expect(y2025!.cumulative.slice(0, 3)).toEqual([500, 500, 1400]);
    expect(y2025!.cumulative[11]).toBe(1450);
    expect(y2025!.total).toBe(1450);
  });

  it("stops the current year's line at the present month", () => {
    const series = buildYearSeries(rows, "revenue", new Date(2026, 5, 20));
    const y2026 = series[1];
    expect(y2026!.cumulative[5]).toBe(5000);
    expect(y2026!.cumulative[6]).toBeNull();
    expect(y2026!.monthly[11]).toBeNull();
  });

  it("counts sales and compares years at the same point", () => {
    const [y2025, y2026] = buildYearSeries(rows, "sales", new Date(2026, 5, 20));
    expect(totalThroughMonth(y2025!, 5)).toBe(3);
    expect(totalThroughMonth(y2026!, 5)).toBe(2);
    expect(totalThroughMonth(y2026!, 11)).toBe(2);
  });
});

describe("year comparison averages", () => {
  it("shows average profit per sale for the month and for the year so far", () => {
    const [y2025] = buildYearSeries(rows, "avgProfit", new Date(2026, 5, 20));
    expect(y2025!.monthly[0]).toBe(250); // (400 + 100) / 2 sales
    expect(y2025!.cumulative[2]).toBeCloseTo(1400 / 3);
    expect(y2025!.total).toBe(1450 / 4);
  });
});
