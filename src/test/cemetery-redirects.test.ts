import { describe, expect, it } from "vitest";
import { bayCemeteries } from "@/data/cemeteries";
import { FLAGSHIP_CEMETERIES } from "@/data/flagshipCemeteries";
import { CEMETERY_REDIRECTS, ELIGIBILITY_ONLY, MAP_REDIRECTS } from "@/data/cemeteryRedirects";
import { cemeteryRouteMeta, cemeterySlug } from "@/lib/cemeteryRouteMeta";
import { cemeteryPath } from "@/lib/cemeterySlug";
import { seoDescription } from "@/lib/routeHead";
import { CITY_PAGES } from "@/pages/city-page-data";

const live = new Set([...bayCemeteries.map((c) => cemeterySlug(c.name)), ...FLAGSHIP_CEMETERIES.map((f) => f.slug)]);

describe("old cemetery addresses", () => {
  it("send each retired address to a cemetery page that exists, in one hop", () => {
    for (const to of [...Object.values(CEMETERY_REDIRECTS), ...Object.values(MAP_REDIRECTS)]) {
      expect(live.has(to), to).toBe(true);
      expect(CEMETERY_REDIRECTS[to], to).toBeUndefined();
    }
  });
  it("link every featured city cemetery straight to its own page", () => {
    for (const city of CITY_PAGES) for (const c of city.cemeteries) {
      expect(live.has(c.slug) && !CEMETERY_REDIRECTS[c.slug], `${city.slug}: ${c.slug}`).toBe(true);
    }
  });
  it("resolve an old cemetery name to today's page", () => {
    expect(cemeteryPath("Earthman Resthaven Cemetery")).toBe("/cemeteries/earthman-resthaven-funeral-home-cemetery");
  });
});

describe("cemetery page titles and descriptions", () => {
  it("are never cut off with three dots and fit a search result", () => {
    for (const slug of live) {
      const meta = cemeteryRouteMeta(slug);
      if (!meta) continue;
      expect(meta.title.endsWith("..."), meta.title).toBe(false);
      if (!CEMETERY_REDIRECTS[slug] && meta.title.includes("|")) expect(meta.title.length, meta.title).toBeLessThanOrEqual(60);
      const d = seoDescription(meta.description);
      expect(d.length).toBeLessThanOrEqual(160);
      expect(d.endsWith("..."), d).toBe(false);
    }
  });
  it("describe eligibility-only cemeteries without a resale pitch", () => {
    for (const slug of Object.keys(ELIGIBILITY_ONLY)) {
      const meta = cemeteryRouteMeta(slug);
      expect(meta?.title).toMatch(/Eligibility/);
      expect(meta?.description).not.toMatch(/resale through|for sale/i);
    }
  });
});
