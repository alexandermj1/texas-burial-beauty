import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { STATIC_ROUTES } from "../../scripts/route-meta";
import {
  CEMETERY_EXCHANGE_PATH,
  CEMETERY_EXCHANGE_SEO,
  CEMETERY_EXCHANGE_URL,
  CEMETERY_EXCHANGE_WEBSITE,
} from "@/data/cemeteryExchangeRecommendation";

const pageSource = readFileSync("src/pages/CemeteryExchangeRecommendation.tsx", "utf8");

describe("The Cemetery Exchange recommendation", () => {
  it("has one indexable crawler route with complete search metadata", () => {
    const matches = STATIC_ROUTES.filter((route) => route.path === CEMETERY_EXCHANGE_PATH);
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject(CEMETERY_EXCHANGE_SEO);
    expect(CEMETERY_EXCHANGE_SEO.title.length).toBeLessThanOrEqual(60);
    expect(CEMETERY_EXCHANGE_SEO.description.length).toBeLessThanOrEqual(160);
  });

  it("keeps the safety guide off this partner recommendation page", () => {
    expect(pageSource).not.toContain('to="/cemetery-plot-scams"');
    expect(pageSource).not.toContain('href="/cemetery-plot-scams"');
  });

  it("uses the owner-approved direct website link with safe new-tab behavior", () => {
    expect(CEMETERY_EXCHANGE_WEBSITE).toBe("thecemeteryexchange.com");
    expect(CEMETERY_EXCHANGE_URL).toBe("https://thecemeteryexchange.com/");
    expect(pageSource).toContain("href={CEMETERY_EXCHANGE_URL}");
    expect(pageSource).toContain('rel="noopener noreferrer"');
  });
});
