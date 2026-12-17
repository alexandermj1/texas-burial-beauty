import { describe, expect, it } from "vitest";
import { classifiedContentEnabled, sellerFilmsEnabled } from "@/config/classifiedContent";

describe("temporary classified criticism release switch", () => {
  it("keeps seller films enabled independently of written comparisons", () => {
    expect(sellerFilmsEnabled()).toBe(true);
    expect(classifiedContentEnabled(false)).toBe(false);
    expect(sellerFilmsEnabled(false)).toBe(false);
  });
  it("restores the original written comparisons by default", () => {
    expect(classifiedContentEnabled()).toBe(true);
  });
  it("allows restoring the preserved content with the same switch", () => {
    expect(classifiedContentEnabled(true)).toBe(true);
    expect(classifiedContentEnabled(false)).toBe(false);
  });
});
