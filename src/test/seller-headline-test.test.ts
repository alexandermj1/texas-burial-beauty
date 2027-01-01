import { afterEach, describe, expect, it } from "vitest";
import { sellerHeadlines, sellerHeadlineTest } from "@/components/seller/headlineTest";

afterEach(() => localStorage.clear());

describe("sell page headline test", () => {
  it("keeps the approved original as version A, the one the server sends", () => {
    const a = sellerHeadlines.A;
    expect(`${a.first} ${a.before}${a.accent}${a.after}`).toBe("Sell your plot the right way.");
  });

  it("keeps every wording to two short lines so the masthead layout holds", () => {
    for (const h of Object.values(sellerHeadlines)) {
      expect(h.first.length).toBeLessThanOrEqual(15);
      expect(`${h.before}${h.accent}${h.after}`.length).toBeLessThanOrEqual(15);
      expect(h.accent).not.toBe("");
    }
  });

  it("carries the owner's two new wordings and no longer offers the safe way", () => {
    const text = Object.values(sellerHeadlines).map((h) => `${h.first} ${h.before}${h.accent}${h.after}`);
    expect(text).toContain("Sell with us today.");
    expect(text).toContain("Get the most for your plot.");
    expect(text.join(" ")).not.toContain("safe");
    expect(Object.keys(sellerHeadlines)).toEqual(["A", "B", "D", "E", "F"]);
  });

  it("previews a named wording without counting the visit", () => {
    expect(sellerHeadlineTest("E")).toEqual({ version: "E", measured: false });
  });

  it("gives a browser the same wording on every visit", () => {
    const first = sellerHeadlineTest(null).version;
    expect(localStorage.getItem("tcb:seller-headline:v2")).toBe(first);
    for (let i = 0; i < 5; i++) expect(sellerHeadlineTest(null).version).toBe(first);
  });
});
