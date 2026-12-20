import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLOT_MAP_DATA } from "../../supabase/functions/_shared/plotMapData";
import { linkPlotMapsHtml, mapSlugFor, plotMapFor, plotMapFromLink, plotMapLinks } from "../../supabase/functions/_shared/plotMaps";

type RawMap = { slug: string; name: string; items: [string, string, number][] };
const website = JSON.parse(readFileSync("src/data/cemeteryMaps.json", "utf8")) as RawMap[];

// The owner's rule: a document request and a buyer reply show the plot's section highlighted on the cemetery map
// whenever we hold the map and the record settles on one section, and never a guess.
describe("plot maps in emails", () => {
  it("has a ready-made picture for every section of every map on the website", () => {
    expect(Object.keys(PLOT_MAP_DATA).sort()).toEqual(website.map((c) => c.slug.replace(/-map$/, "")).sort());
    for (const c of website) {
      const made = PLOT_MAP_DATA[c.slug.replace(/-map$/, "")]!;
      expect(made.items.map((i) => [i[0], i[1]])).toEqual(c.items.map((i) => [i[0], i[1]]));
      expect(made.items.filter((i) => !/^[0-9a-f-]{36}$/.test(i[2])).map((i) => `${c.slug} ${i[1]}`)).toEqual([]);
    }
  });

  it("places a plot from the words on its record", () => {
    const where = plotMapFor({ cemetery: "Restland Memorial Park", city: "Dallas", lawn: "Garden of Devotion", section: "Lot 175, Spaces 1 & 2" });
    expect(where?.sectionName).toBe("Devotion");
    expect(where?.imageUrl).toMatch(/^https:\/\/texascemeterybrokers\.com\/__l5e\/assets-v1\/[0-9a-f-]{36}\/restland-memorial-park-dallas-s\d+\.png$/);
    expect(where?.pdfUrl).toMatch(/^https:\/\/texascemeterybrokers\.com\/plot-map\/restland-memorial-park-dallas\/s\d+\/[0-9a-f]{12}$/);
  });

  it("shows no map rather than a guess", () => {
    expect(plotMapFor({ cemetery: "Restland Memorial Park", city: "Dallas", lawn: "Veterans Section", section: "" })).toBeNull();
    expect(plotMapFor({ cemetery: "Restland Memorial Park", city: "Dallas", lawn: "", section: "" })).toBeNull();
    expect(plotMapFor({ cemetery: "Woodlawn Garden of Memories", city: "Houston", lawn: "Garden of Devotion", section: "" })).toBeNull();
    expect(plotMapFor({ cemetery: "Restland Funeral Home & Cemetery (Plano)", city: "Plano", lawn: "Garden of Devotion", section: "" })).toBeNull();
  });

  it("reads the town from the name when the record has no city, and never borrows a namesake's map", () => {
    expect(mapSlugFor("Laurel Land Memorial Park Dallas", null)).toBe("laurel-land-memorial-park-dallas");
    expect(mapSlugFor("Laurel Land Memorial Park Fort Worth", null)).toBeNull();
    expect(mapSlugFor("Memory Gardens Cemetery", "Corpus Christi")).toBeNull();
    expect(mapSlugFor("Restland Memorial Park", null)).toBe("restland-memorial-park-dallas");
    expect(mapSlugFor("Memory Gardens", null)).toBeNull();
    expect(mapSlugFor("Ridgeview Memorial Park", "McKinney")).toBeNull();
  });

  it("opens a private link only with the key issued for that section", () => {
    const where = plotMapFor({ cemetery: "Sparkman-Hillcrest Memorial Park", city: "Dallas", lawn: "Garden of Devotion", section: "Section H" })!;
    const [slug, id, key] = where.pdfUrl.split("/plot-map/")[1]!.split("/") as [string, string, string];
    expect(plotMapFromLink(slug, id, key)?.sectionName).toBe("Garden of Devotion");
    expect(plotMapFromLink(slug, id, "000000000000")).toBeNull();
    expect(plotMapFromLink(slug, "s1", key)).toBeNull();
    expect(plotMapFromLink("no-such-cemetery", id, key)).toBeNull();
  });

  it("finds the links in a reply and turns a map line into one tidy link", () => {
    const link = "https://texascemeterybrokers.com/plot-map/restland-memorial-park-dallas/s1011/0123456789ab";
    expect(plotMapLinks(`Two spaces in Devotion.\nSee where it is on the cemetery map: ${link}.`)).toEqual([link]);
    expect(linkPlotMapsHtml(`One space, $7,095\nSee where it is on the cemetery map: ${link}`)).toBe(`One space, $7,095\n<a href="${link}" style="color:#7c3a2e;">See where it is on the cemetery map (PDF)</a>`);
    expect(linkPlotMapsHtml("No link here")).toBe("No link here");
  });
});
