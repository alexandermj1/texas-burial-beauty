// Published grounds and section maps for the staff phone app, matched to the cemetery directory by name and, where
// several Texas cemeteries share a name, by city. Only maps verified for that exact site are listed.
import { cemeteryMapBySlug } from "@/data/cemeteryMaps";
import { MAP_LOOKUP } from "../../supabase/functions/_shared/plotMaps";

const files = import.meta.glob<{ url: string }>("../assets/maps/*.jpg.asset.json", { eager: true, import: "default" });
const url = (slug: string) => files[`../assets/maps/${slug}.jpg.asset.json`]?.url;

const MAPS = MAP_LOOKUP;

/** The slugs above, so a test can prove every drawing on the website is also wired to the phone app. */
export const FIELD_MAP_SLUGS = MAPS.map(m => m.slug);

/** The map for one cemetery, or nothing when we hold none verified for that site. */
export function cemeteryMapFor(name: string, city: string | null | undefined): string | undefined {
  const found = MAPS.find(m => m.name.test(name) && (!m.city || m.city.test(city || "")));
  return found ? url(found.slug) : undefined;
}

/** Our own drawing of that cemetery's sections (the website's section map), where one exists: its file and section names. */
export function sectionMapFor(name: string, city: string | null | undefined) {
  const found = MAPS.find(m => m.name.test(name) && (!m.city || m.city.test(city || "")));
  const drawn = found ? cemeteryMapBySlug(`${found.slug}-map`) : undefined;
  return drawn?.mapUrl ? { url: drawn.mapUrl, sections: drawn.items.map(i => ({ id: i.id, name: i.name })) } : null;
}
