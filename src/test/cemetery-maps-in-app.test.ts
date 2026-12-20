import { describe, expect, it } from "vitest";
import { CEMETERY_MAPS } from "@/data/cemeteryMaps";
import { FIELD_MAP_SLUGS, sectionMapFor } from "@/lib/fieldMaps.server";

// The owner's rule: every plot in the phone app shows its cemetery's map with its section lit.
// That only happens when each drawing on the website is also tied to its cemetery in the phone app's list.
describe("section maps in the phone app", () => {
  it("ties every website drawing to a cemetery in the phone app", () => {
    const wired = new Set(FIELD_MAP_SLUGS.map((s) => `${s}-map`));
    expect(CEMETERY_MAPS.map((c) => c.slug).filter((s) => !wired.has(s))).toEqual([]);
  });

  it("has a drawing, thumbnail and PDF for every cemetery listed", () => {
    expect(CEMETERY_MAPS.filter((c) => !c.mapUrl || !c.thumb || !c.pdf).map((c) => c.slug)).toEqual([]);
  });

  it("finds the right drawing from the directory's own names", () => {
    const slugOf = (name: string, city: string) => sectionMapFor(name, city)?.url.split("/").pop();
    expect(slugOf("Restland Memorial Park", "Dallas")).toBe("restland-memorial-park-dallas-map.json");
    expect(slugOf("Sparkman-Hillcrest Memorial Park", "Dallas")).toBe("sparkman-hillcrest-memorial-park-dallas-map.json");
    expect(slugOf("Laurel Land Memorial Park Dallas", "Dallas")).toBe("laurel-land-memorial-park-dallas-map.json");
    expect(slugOf("Memory Gardens Cemetery of Amarillo", "Amarillo")).toBe("memory-gardens-amarillo-map.json");
    expect(slugOf("Rest Lawn Memorial Park", "La Feria")).toBe("rest-lawn-memorial-park-la-feria-map.json");
  });

  it("never borrows a namesake's map", () => {
    expect(sectionMapFor("Restland Funeral Home & Cemetery (Plano)", "Plano")).toBeNull();
    expect(sectionMapFor("Memory Gardens Cemetery", "Corpus Christi")).toBeNull();
    expect(sectionMapFor("Laurel Land Memorial Park Fort Worth", "Fort Worth")).toBeNull();
    expect(sectionMapFor("Restlawn Cemetery", "El Paso")).toBeNull();
    expect(sectionMapFor("Killeen City Cemetery", "Killeen")).toBeNull();
  });
});
