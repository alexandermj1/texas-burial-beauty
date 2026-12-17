import { describe, expect, it } from "vitest";
import { median, pooled, profitHistogram, seasonality, summarize } from "@/lib/salesInsights";
import { salesCemeteryName } from "@/data/salesCemeteries";

const rows = [
  { sale_date: "2025-03-01", agent: "Joe", cemetery: "FL CV", sale_amount: 10000, profit: 4000 },
  { sale_date: "2025-03-20", agent: "Joe", cemetery: "Fl CV", sale_amount: 6000, profit: 2000 },
  { sale_date: "2026-03-05", agent: "Ana", cemetery: "F CV", sale_amount: 4000, profit: 600 },
  { sale_date: "2026-04-01", agent: "Ana", cemetery: "Westmisnter", sale_amount: null, profit: -500 },
];

describe("sales insights", () => {
  it("works out average profit per sale and margin for each agent", () => {
    const [joe, ana] = summarize(rows, (r) => r.agent, (r) => salesCemeteryName(r.cemetery));
    expect(joe).toMatchObject({ key: "Joe", count: 2, profit: 6000, avgProfit: 3000, avgSale: 8000, margin: 0.375, top: "Forest Lawn Covina Hills" });
    expect(ana!.avgProfit).toBe(50);
    expect(ana!.lastSale).toBe("2026-04-01");
  });

  it("merges sheet spellings of the same cemetery", () => {
    const groups = summarize(rows, (r) => salesCemeteryName(r.cemetery));
    expect(groups.map((g) => g.key)).toEqual(["Forest Lawn Covina Hills", "Westminster"]);
    expect(groups[0]!.count).toBe(3);
    expect(salesCemeteryName("  ")).toBeNull();
    expect(salesCemeteryName("DVMP")).toBe("DVMP");
  });

  it("pools per-sale averages across all sales", () => {
    expect(pooled(rows, "avgProfit")).toBe(6100 / 4);
    expect(pooled(rows, "margin")).toBe(6100 / 20000);
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 2])).toBe(3);
  });

  it("bands sales by profit and averages each calendar month over finished months only", () => {
    const bands = Object.fromEntries(profitHistogram(rows).map((b) => [b.label, b.count]));
    expect(bands).toMatchObject({ Loss: 1, "Under $1k": 1, "$1k–2.5k": 1, "$2.5k–5k": 1 });
    const typical = seasonality(rows, "profit", new Date(2026, 3, 10));
    expect(typical[2]).toBe((6000 + 600) / 2); // March 2025 and March 2026
    expect(typical[3]).toBeNull(); // April 2026 is still in progress
  });
});
