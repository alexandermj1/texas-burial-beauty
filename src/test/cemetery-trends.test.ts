import { describe, expect, it } from "vitest";
import { buildCemeteryTrends, movers, trendValue } from "@/lib/cemeteryTrends";

const rows = [
  { cemetery: "Rose Hills", sale_date: "2025-02-10", sale_amount: 10000, profit: 4000 },
  { cemetery: "Rose Hills", sale_date: "2025-11-10", sale_amount: 10000, profit: 5000 },
  { cemetery: "Rose Hills", sale_date: "2026-03-01", sale_amount: 8000, profit: 6000 },
  { cemetery: "Valhalla", sale_date: "2025-01-05", sale_amount: 5000, profit: 3000 },
  { cemetery: "Valhalla", sale_date: "2026-01-05", sale_amount: 5000, profit: 1000 },
  { cemetery: "Oakdale", sale_date: "2026-04-05", sale_amount: 9000, profit: 2500 },
  { cemetery: null, sale_date: "2026-04-05", sale_amount: 9000, profit: 9000 },
];
const keyOf = (r: (typeof rows)[number]) => r.cemetery;

describe("cemetery trends", () => {
  it("compares an unfinished year with the same months of earlier years", () => {
    const t = buildCemeteryTrends(rows, keyOf, new Date(2026, 5, 15)); // June 2026
    const rose = t.cemeteries.find((c) => c.key === "Rose Hills")!;
    expect(t.throughMonth).toBe(5);
    expect(trendValue(rose, 2025, "profit")).toBe(4000); // November 2025 sale left out
    expect(trendValue(rose, 2026, "profit")).toBe(6000);
  });

  it("counts full years once the newest year is over", () => {
    const t = buildCemeteryTrends(rows, keyOf, new Date(2027, 1, 1));
    const rose = t.cemeteries.find((c) => c.key === "Rose Hills")!;
    expect(trendValue(rose, 2025, "profit")).toBe(9000);
    expect(trendValue(rose, 2025, "avgProfit")).toBe(4500);
  });

  it("ranks the biggest gainer first and the biggest faller last", () => {
    const t = buildCemeteryTrends(rows, keyOf, new Date(2026, 5, 15));
    const m = movers(t, "profit", 2025, 2026);
    expect(m.map((x) => x.key)).toEqual(["Oakdale", "Rose Hills", "Valhalla"]);
    expect(m[0]!.change).toBe(2500);
    expect(m[2]!.change).toBe(-2000);
  });
});
