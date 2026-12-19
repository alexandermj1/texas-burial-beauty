import { describe, expect, it } from "vitest";
import { cemeteryGardens, gardenNames } from "@/data/cemeteryGardens";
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
});
