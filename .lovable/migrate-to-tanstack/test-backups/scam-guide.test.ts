import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isScamAlertVisit, showScamGuideUnderMap, SCAM_ALERT_LINK, EXAMPLE_MONTHLY_FEE, OWN_FEE_DISCLOSURE, recurringListingCost } from "@/data/scamGuide";

const FILES = ["src/data/scamGuide.ts", "src/pages/GuideCemeteryPlotScams.tsx", "src/components/ScamGuideHomeSection.tsx", "src/components/scam-guide/ScamGuideIntro.tsx"];
const published = FILES.map((f) => readFileSync(f, "utf8")).join("\n");

describe("cemetery property scam warning", () => {
  it("adds up the $15 a month subscription example to $180, $540 and $900", () => {
    expect(EXAMPLE_MONTHLY_FEE).toBe(15);
    expect(recurringListingCost(15, "month", 12)).toBe(180);
    expect(recurringListingCost(15, "month", 36)).toBe(540);
    expect(recurringListingCost(15, "month", 60)).toBe(900);
    expect(recurringListingCost(120, "year", 36)).toBe(360);
    expect(recurringListingCost(0, "month", 36)).toBe(0);
  });

  it("credits The Cemetery Exchange in words without linking to it, and names no other listing company", () => {
    expect(published).toContain("The Cemetery Exchange");
    expect(published).not.toMatch(/https?:\/\/(www\.)?thecemeteryexchange/i);
    expect(published).not.toMatch(/href=[^>]*TCE_PAGE/);
    for (const name of [/grave\s*solutions/i, /plot\s*brokers/i, /gravesales/i, /plotshopper/i, /final\s*arrangements/i]) expect(published).not.toMatch(name);
  });

  it("says we charge a listing fee as well as a commission wherever it describes how we are paid", () => {
    expect(OWN_FEE_DISCLOSURE).toMatch(/one-time listing fee/);
    expect(OWN_FEE_DISCLOSURE).toMatch(/commission/);
    expect(published).not.toMatch(/We are paid a commission when a sale closes/);
  });

  it("recognizes visitors arriving by the shared alert link", () => {
    const url = new URL(SCAM_ALERT_LINK, "https://texascemeterybrokers.com");
    expect(url.pathname).toBe("/");
    expect(url.hash).toBe("#scam-guide");
    expect(isScamAlertVisit(url.search)).toBe(true);
    expect(isScamAlertVisit("")).toBe(false);
    expect(isScamAlertVisit("?view=other")).toBe(false);
  });

  it("places the warning under the map for ordinary visitors on December 1, 2026 only", () => {
    expect(showScamGuideUnderMap("", new Date("2026-12-01T18:09:00Z"))).toBe(true);
    expect(showScamGuideUnderMap("", new Date("2026-12-01T23:59:59Z"))).toBe(true);
    expect(showScamGuideUnderMap("", new Date("2026-12-02T00:00:00Z"))).toBe(false);
    expect(showScamGuideUnderMap("", new Date("2026-11-30T23:59:59Z"))).toBe(false);
  });

  it("keeps shared-link placement under the map after today's promotion expires", () => {
    expect(showScamGuideUnderMap("?view=scam-alert", new Date("2026-12-02T12:00:00Z"))).toBe(true);
  });
});
