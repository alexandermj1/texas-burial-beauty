import { describe, expect, it } from "vitest";
import { cemeteryMedia } from "@/lib/fieldPhotos.server";

describe("cemetery photographs in the staff phone app", () => {
  it("a cemetery with our own photographs keeps them", () => {
    const { photos } = cemeteryMedia("Sparkman-Hillcrest Memorial Park", "https://x.test", "Dallas");
    expect(photos.length).toBeGreaterThan(1);
    expect(photos.some(p => p.url.includes("field-cemeteries") || /sparkman-hillcrest-memorial-park\.jpg$/.test(p.url))).toBe(false);
  });
  it("a cemetery without one gets its reference photograph", () => {
    const { photos } = cemeteryMedia("Greenwood Cemetery Dallas", "https://x.test", "Dallas");
    expect(photos).toHaveLength(1);
    expect(photos[0]!.url).toMatch(/^https:\/\/x\.test\/.*greenwood-cemetery-dallas\.jpg$/);
  });
  it("the owner's own photographs are used for both Forest Park cemeteries", () => {
    for (const n of ["Forest Park Lawndale", "Forest Park Westheimer"]) expect(cemeteryMedia(n, "", "Houston").photos).toHaveLength(1);
  });
  it("a freely licensed photograph names its author and licence", () => {
    expect(cemeteryMedia("Oakwood Cemetery Austin", "", "Austin").photos[0]!.caption).toContain("Larry D. Moore, CC BY 4.0");
  });
  it("a cemetery we have nothing for stays empty", () => {
    expect(cemeteryMedia("No Such Cemetery", "https://x.test", "Nowhere").photos).toEqual([]);
  });
});

import { streetMapFor } from "@/lib/fieldPhotos.server";
describe("saved street maps", () => {
  it("Laurel Land Dallas has a saved street map; an unknown cemetery has none", () => {
    expect(streetMapFor("77ec1378-2615-4ddc-a9b5-0e4ca7112ceb", "https://x.test")).toMatch(/^https:\/\/x\.test\/.+\.jpg$/);
    expect(streetMapFor("no-such-id", "https://x.test")).toBeNull();
  });
});
