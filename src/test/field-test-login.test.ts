import { describe, expect, it } from "vitest";
import { testLoginOpen } from "@/lib/fieldTestLogin.server";

const PREVIEW = "https://project--a66048b0-ac11-4461-b2c5-4a2d314accf3-dev.lovable.app";
const req = (env?: string, origin = PREVIEW) =>
  new Request(origin + "/api/public/field/test-login", { method: "POST", headers: env ? { "App-Env": env } : {} });
const before = new Date("2026-12-20T12:00:00Z");

describe("phone test sign-in", () => {
  it("opens for the preview phone app on preview addresses", () => {
    expect(testLoginOpen(req("preview"), before)).toBe(true);
    expect(testLoginOpen(req("preview", "http://localhost:8080"), before)).toBe(true);
    expect(testLoginOpen(req("preview", "https://id-preview--a66048b0-ac11-4461-b2c5-4a2d314accf3.lovable.app"), before)).toBe(true);
  });
  it("never opens on the published site or custom domain", () => {
    for (const o of [
      "https://texascemeterybrokers.com",
      "https://www.texascemeterybrokers.com",
      "https://texas-burial-beauty.lovable.app",
      "https://project--a66048b0-ac11-4461-b2c5-4a2d314accf3.lovable.app",
      "https://project--a66048b0-ac11-4461-b2c5-4a2d314accf3-dev.lovable.app.evil.com",
    ]) expect(testLoginOpen(req("preview", o), before)).toBe(false);
  });
  it("never opens for a store or device build", () => {
    expect(testLoginOpen(req("store"), before)).toBe(false);
    expect(testLoginOpen(req(), before)).toBe(false);
  });
  it("switches itself off after the end of January 2027", () => {
    expect(testLoginOpen(req("preview"), new Date("2027-02-02T00:00:00Z"))).toBe(false);
  });
});
