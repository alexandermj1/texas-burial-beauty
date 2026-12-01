import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isScamAlertVisit, SCAM_ALERT_LINK, EXAMPLE_MONTHLY_FEE, OWN_FEE_DISCLOSURE, prepareScamReport, recurringListingCost } from "@/data/scamGuide";

const FILES = ["src/data/scamGuide.ts", "src/pages/GuideCemeteryPlotScams.tsx", "src/components/ScamGuideHomeSection.tsx", "src/components/scam-guide/ScamGuideIntro.tsx", "src/components/scam-guide/ScamShareForm.tsx"];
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

  it("saves a visitor's account only when they wrote something, and never publishes without consent", () => {
    expect(prepareScamReport({ role: "selling", company: "", story: "   ", email: "", consent: true })).toBeNull();
    expect(prepareScamReport({ role: "buying", company: " ", story: " A stranger sent me a check for too much. ", email: "", consent: false })).toEqual({
      role: "buying", company: null, story: "A stranger sent me a check for too much.", email: null, consent_publish: false,
    });
  });

  it("moves the warning under the map only for visitors arriving by the shared alert link", () => {
    const url = new URL(SCAM_ALERT_LINK, "https://texascemeterybrokers.com");
    expect(url.pathname).toBe("/");
    expect(url.hash).toBe("#scam-guide");
    expect(isScamAlertVisit(url.search)).toBe(true);
    expect(isScamAlertVisit("")).toBe(false);
    expect(isScamAlertVisit("?view=other")).toBe(false);
  });
});
