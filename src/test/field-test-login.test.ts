import { describe, expect, it } from "vitest";
import { testLoginOpen } from "@/lib/fieldTestLogin.server";

const req = (env?: string) => new Request("https://x/api/public/field/test-login", { method: "POST", headers: env ? { "App-Env": env } : {} });
const before = new Date("2026-12-20T12:00:00Z");

describe("phone test sign-in", () => {
  it("opens only on the development server for the preview app", () => {
    expect(testLoginOpen(req("preview"), before, true)).toBe(true);
  });
  it("never opens on a published or built site", () => {
    expect(testLoginOpen(req("preview"), before, false)).toBe(false);
  });
  it("never opens for a store or device build", () => {
    expect(testLoginOpen(req("store"), before, true)).toBe(false);
    expect(testLoginOpen(req(), before, true)).toBe(false);
  });
  it("switches itself off after the end of January 2027", () => {
    expect(testLoginOpen(req("preview"), new Date("2027-02-02T00:00:00Z"), true)).toBe(false);
  });
});
