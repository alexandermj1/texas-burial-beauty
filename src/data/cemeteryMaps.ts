// Cemeteries in the section map finder (/cemetery-maps): names, addresses, the
// official map each drawing was redrawn from, and every section name for search.
// The drawings, thumbnails and PDFs are CDN assets under src/assets/cemetery-maps.
import raw from "./cemeteryMaps.json";
import heroAsset from "@/assets/cemetery-maps/hero.jpg.asset.json";

type RawMap = {
  slug: string;
  name: string;
  city: string;
  credit: string;
  address: string;
  sections: number;
  places: number;
  official: string;
  items: [string, string, number][];
};

export type MapSection = { id: string; name: string; section: boolean; key: string; tight: string };

export type CemeteryMap = Omit<RawMap, "items"> & {
  items: MapSection[];
  key: string;
  thumb: string;
  pdf: string;
  mapUrl: string;
};

type Pointer = { url: string };
const thumbs = import.meta.glob<Pointer>("../assets/cemetery-maps/thumbs/*.jpg.asset.json", { eager: true, import: "default" });
const pdfs = import.meta.glob<Pointer>("../assets/cemetery-maps/pdf/*.pdf.asset.json", { eager: true, import: "default" });
const drawings = import.meta.glob<Pointer>("../assets/cemetery-maps/maps/*.json.asset.json", { eager: true, import: "default" });

const urlOf = (files: Record<string, Pointer>, folder: string, slug: string, ext: string): string =>
  files[`../assets/cemetery-maps/${folder}/${slug}.${ext}.asset.json`]?.url ?? "";

/** Lower-case letters and digits only, so "St." finds "Saint" and "&" finds "and". */
export const normMapText = (s: string): string =>
  s
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\bsaint\b/g, "st")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** True when the typed words are found in the name, with or without spaces. */
export const mapTextHit = (key: string, tight: string | null, typed: string): boolean =>
  !typed ||
  key.includes(typed) ||
  typed.split(" ").every((w) => key.includes(w)) ||
  (tight !== null && tight.includes(typed.replace(/ /g, "")));

export const CEMETERY_MAPS: CemeteryMap[] = (raw as unknown as RawMap[]).map((c) => ({
  ...c,
  key: normMapText(`${c.name} ${c.city}`),
  thumb: urlOf(thumbs, "thumbs", c.slug, "jpg"),
  pdf: urlOf(pdfs, "pdf", c.slug, "pdf"),
  mapUrl: urlOf(drawings, "maps", c.slug, "json"),
  items: c.items.map(([id, name, isSection]) => {
    const key = normMapText(name);
    return { id, name, section: isSection === 1, key, tight: key.replace(/ /g, "") };
  }),
}));

export const cemeteryMapBySlug = (slug: string): CemeteryMap | undefined => CEMETERY_MAPS.find((c) => c.slug === slug);

export const MAP_COUNT = CEMETERY_MAPS.length;
export const MAP_SECTION_COUNT = CEMETERY_MAPS.reduce((n, c) => n + c.sections, 0);
export const MAP_HERO = heroAsset.url;
export const MAPS_PATH = "/cemetery-maps";

export const cemeteryMapMeta = (slug: string) => {
  const c = cemeteryMapBySlug(slug);
  if (!c) return null;
  return {
    path: `${MAPS_PATH}/${c.slug}`,
    title: `${c.name} Section Map, ${c.city} TX`,
    preserveTitle: true,
    description: `Section map of ${c.name} in ${c.city}, Texas. Find any of its ${c.sections} sections by name, open the map as a PDF or see the official map.`,
    pdf: c.pdf,
    name: c.name,
  };
};
