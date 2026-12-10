import { describe, expect, it } from "vitest";
import { classifiedContentEnabled } from "@/config/classifiedContent";

describe("temporary classified criticism release switch", () => {
  it("keeps the criticism off by default", () => {
    expect(classifiedContentEnabled()).toBe(false);
  });
  it("allows restoring the preserved content with the same switch", () => {
    expect(classifiedContentEnabled(true)).toBe(true);
    expect(classifiedContentEnabled(false)).toBe(false);
  });
});
