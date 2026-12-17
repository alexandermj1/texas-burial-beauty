import { expect, it, vi, afterEach } from "vitest";
import { assignOpening } from "@/components/buyer/opening";
import { initialChoice, properties } from "@/components/buyer/properties";
it("opens every shared 3D buyer selector on one single-depth burial plot", () => {
  expect(properties[initialChoice.index]!.type).toBe("plot");
  expect(initialChoice.variant).toBe("single");
  expect(initialChoice.count).toBe(1);
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});
it("splits UUIDs 50/50 and keeps returning buyers on the same opening", () => {
  const uuid = vi.spyOn(crypto, "randomUUID");
  const versions = Array.from("0123456789abcdef", (digit) => {
    localStorage.clear();
    uuid.mockReturnValue(`${digit}0000000-0000-4000-8000-000000000000`);
    const first = assignOpening(true, null);
    uuid.mockReturnValue("00000000-0000-4000-8000-000000000000");
    expect(assignOpening(true, null)).toEqual(first);
    return first.version;
  });
  expect(versions.filter((v) => v === "3d")).toHaveLength(8);
  expect(versions.filter((v) => v === "classic")).toHaveLength(8);
});
it("does not enroll articles or forced previews", () => {
  expect(assignOpening(false, "3d")).toEqual({ version: "classic" });
  expect(assignOpening(true, "3d")).toEqual({ version: "3d" });
  expect(localStorage.length).toBe(0);
});
