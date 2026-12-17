import { describe, expect, it } from "vitest";
import { openAgreementFor } from "@/lib/fieldDeals";
import { mentionedRefs } from "@/lib/fieldSpaces";

const now = Date.parse("2026-12-17T12:00:00Z");
const daysAgo = (n: number) => new Date(now - n * 86_400_000).toISOString();

describe("one purchase agreement at a time for a plot", () => {
  it("an unsigned agreement in play blocks a new one", () => {
    expect(openAgreementFor([{ id: "a", status: "draft", created_at: daysAgo(1) }], now)?.id).toBe("a");
    expect(openAgreementFor([{ id: "b", status: "viewed", created_at: daysAgo(3), sent_at: daysAgo(2) }], now)?.id).toBe("b");
  });
  it("a cancelled or long-abandoned agreement does not", () => {
    expect(openAgreementFor([{ id: "a", status: "void", created_at: daysAgo(1) }], now)).toBeUndefined();
    expect(openAgreementFor([{ id: "a", status: "draft", created_at: daysAgo(20) }], now)).toBeUndefined();
    expect(openAgreementFor([], now)).toBeUndefined();
  });
});

describe("plot codes an answer names lead the cards", () => {
  const refs = ["DFW-5", "DFW-56", "DFW-59", "HOU-12"];
  it("finds the codes in the order they are mentioned", () => {
    expect(mentionedRefs("The cheapest in Dallas is DFW-59 at $9,595; HOU-12 is close.", refs)).toEqual(["DFW-59", "HOU-12"]);
  });
  it("does not mistake DFW-56 for DFW-5, and reads a code typed loosely", () => {
    expect(mentionedRefs("Try dfw 56.", refs)).toEqual(["DFW-56"]);
    expect(mentionedRefs("Nothing matches.", refs)).toEqual([]);
  });
});

import { plotsAnswerNames } from "@/lib/fieldSpaces";

describe("the cards an answer talks about come first", () => {
  const plots = [
    { id: "a", ref: "DFW-30", garden: "Garden of Peace", prices: [3295, 6095] },
    { id: "b", ref: "DFW-51", garden: "Veterans Section", prices: [7895, 14095] },
    { id: "c", ref: "DFW-36", garden: "Veterans Section", prices: [8595, 15000] },
  ];
  it("a code in the answer decides", () => {
    expect(plotsAnswerNames("DFW-36 is the best fit, in the Veterans Section.", plots)).toEqual(["c"]);
  });
  it("without a code, the garden and price in the answer pick the card", () => {
    expect(plotsAnswerNames("The most affordable are in the Veterans Section for $14,095 total.", plots)).toEqual(["b"]);
  });
  it("an answer that names nothing leaves the cards as they are", () => {
    expect(plotsAnswerNames("Here is what I found.", plots)).toEqual([]);
  });
});
