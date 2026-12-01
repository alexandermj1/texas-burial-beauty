import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { OWN_STORIES, checkerAdvice, recurringListingCost } from "@/data/scamGuide";

const published = ["src/data/scamGuide.ts", "src/pages/GuideCemeteryPlotScams.tsx"].map((f) => readFileSync(f, "utf8")).join("\n");

describe("cemetery plot scam guide", () => {
  it("adds up a repeating listing fee over the time a plot is listed", () => {
    expect(recurringListingCost(25, "month", 36)).toBe(900);
    expect(recurringListingCost(120, "year", 36)).toBe(360);
    expect(recurringListingCost(0, "month", 36)).toBe(0);
  });

  it("names The Cemetery Exchange and Grave Solutions without linking to them, and names no other listing company", () => {
    const all = published + readFileSync("src/components/ScamEvidence.tsx", "utf8") + readFileSync("src/components/ScamGuideHomeSection.tsx", "utf8");
    expect(all).toContain("Grave Solutions");
    expect(all).not.toMatch(/gravesolutions\.com/i);
    expect(all).not.toMatch(/href=\{SOURCES\.cemeteryExchange\}/);
    expect(all).not.toMatch(/href="https?:\/\/(www\.)?thecemeteryexchange/i);
    for (const name of [/plot\s*brokers/i, /gravesales/i, /plotshopper/i, /final\s*arrangements/i]) expect(all).not.toMatch(name);
  });

  it("tells a reader to stop once two warning signs are ticked", () => {
    expect(checkerAdvice(0).level).toBe("none");
    expect(checkerAdvice(1).level).toBe("pause");
    expect(checkerAdvice(2).level).toBe("stop");
  });

  it("labels every story we wrote ourselves as an example, never as a real person's words", () => {
    const written = OWN_STORIES.filter((story) => !story.real);
    expect(published).toContain("{!story.real && <span");
    expect(published).toContain("Illustrative example");
    for (const story of written) expect(story.who).not.toMatch(/[A-Z][a-z]+ [A-Z]\./);
  });

  it("opens the homepage compartment for a shared guide link and keeps the full guide out of the closed homepage", () => {
    const home = readFileSync("src/components/ScamGuideHomeSection.tsx", "utf8");
    expect(home).toContain('const GUIDE_ANCHORS = ["scam-guide"');
    expect(home).toContain("GUIDE_ANCHORS.includes(decodeURIComponent(hash.slice(1)))) setOpen(true)");
    expect(home).toMatch(/\{open && \([\s\S]*<ScamGuideBody embedded \/>/);
    expect(home).toContain("useState(false)");
  });
});
