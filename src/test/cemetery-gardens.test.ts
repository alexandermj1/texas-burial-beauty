import { describe, expect, it } from "vitest";
import { cemeteryGardens, gardenDirectory, gardenNames, gardenSearchKey, moreGardens } from "@/data/cemeteryGardens";
import { flagshipBySlug } from "@/data/flagshipCemeteries";

describe("public garden lists", () => {
  it("name areas only, never lots, spaces, tiers or prices", () => {
    for (const slug of Object.keys(cemeteryGardens)) {
      expect(flagshipBySlug(slug), slug).toBeTruthy();
      const names = gardenNames(slug);
      expect(names.length).toBeGreaterThan(0);
      expect(new Set(names).size).toBe(names.length);
      for (const n of names) expect(n).not.toMatch(/\blots?\b|\bspaces?\b|\btier\b|\$|\d{4,}/i);
    }
  });

  it("rate every area we have quoted in as highly likely and the rest as likely", () => {
    for (const slug of Object.keys(moreGardens)) expect(cemeteryGardens[slug], slug).toBeTruthy();
    const dir = gardenDirectory("forest-park-lawndale");
    expect(dir.find((e) => e.name === "Garden of Prayer (Section 32-A)")?.tier).toBe("high");
    expect(dir.find((e) => e.name === "Garden of Peace (Section 32-B)")?.tier).toBe("likely");
    expect(dir.every((e) => e.tier === "high" || e.tier === "likely")).toBe(true);
  });

  it("leave out infant sections", () => {
    for (const slug of Object.keys(cemeteryGardens))
      for (const n of gardenNames(slug)) expect(n, slug).not.toMatch(/baby|lullaby|innocents|angel/i);
  });

  it("find a section however its number is typed", () => {
    expect(gardenSearchKey("Garden of Prayer (Section 32-A)")).toContain(gardenSearchKey("32a"));
    expect(gardenSearchKey("Section 8-A")).toContain(gardenSearchKey("8-A"));
  });
});
