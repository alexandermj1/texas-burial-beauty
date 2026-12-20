import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The sitemap lists each map PDF by its CDN address, which changes whenever a PDF is
// re-uploaded. This fails when the two drift apart.
describe("cemetery map PDFs", () => {
  it("lists every current map PDF in the sitemap, and no stale ones", () => {
    const dir = "src/assets/cemetery-maps/pdf";
    const current = readdirSync(dir)
      .map((f) => (JSON.parse(readFileSync(`${dir}/${f}`, "utf8")) as { url: string }).url)
      .sort();
    const listed = [...readFileSync("public/sitemap.xml", "utf8").matchAll(/<loc>https:\/\/texascemeterybrokers\.com(\/[^<]+\.pdf)<\/loc>/g)]
      .map((m) => m[1])
      .sort();
    expect(current.length).toBe(39);
    expect(listed).toEqual(current);
  });
});
