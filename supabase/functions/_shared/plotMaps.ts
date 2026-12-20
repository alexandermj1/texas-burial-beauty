// Places a plot on our own drawing of its cemetery: which map, which section, the ready-made picture of that
// section highlighted, and the private link to the same picture as a PDF. No drawing work happens here: every
// picture was made in advance (scripts/plot-map-pictures.py) and is listed in plotMapData.
import { gardenAndSection } from "./gardenAndSection.ts";
import { matchMapSection } from "./mapSectionMatch.ts";
import { PLOT_MAP_DATA } from "./plotMapData.ts";

const SITE = "https://texascemeterybrokers.com";

// Cemetery directory names matched to a drawing and, where several Texas cemeteries share a name, by city.
// "alone" marks a name no other cemetery in our Texas directory carries, so a record with no town still finds it.
export const MAP_LOOKUP: { name: RegExp; city?: RegExp; slug: string; alone?: boolean }[] = [
  { name: /bluebonnet hills/i, slug: "bluebonnet-hills-memorial-park-colleyville" },
  { name: /broadway cemetery/i, city: /galveston/i, slug: "broadway-cemetery-historic-district-galveston", alone: true },
  { name: /austin memorial park/i, slug: "austin-memorial-park-austin" },
  { name: /brookside memorial/i, city: /houston/i, slug: "brookside-memorial-park-houston", alone: true },
  { name: /calvary hill/i, city: /dallas/i, slug: "calvary-hill-cemetery-dallas", alone: true },
  { name: /capital parks/i, slug: "cook-walden-capital-parks-pflugerville" },
  { name: /forest oaks/i, city: /^$|austin/i, slug: "cook-walden-forest-oaks-austin" },
  { name: /crestview memorial/i, city: /wichita falls/i, slug: "crestview-memorial-park-wichita-falls", alone: true },
  { name: /dallas.fort worth national/i, slug: "dallas-fort-worth-national-cemetery" },
  { name: /forest lawn/i, city: /beaumont/i, slug: "forest-lawn-memorial-park-beaumont" },
  { name: /forest park east/i, city: /webster|league city/i, slug: "forest-park-east-webster", alone: true },
  { name: /forest park lawndale/i, slug: "forest-park-lawndale-houston" },
  { name: /forest park.*woodlands/i, slug: "forest-park-the-woodlands" },
  { name: /glenwood cemetery/i, city: /houston/i, slug: "glenwood-cemetery-houston", alone: true },
  { name: /grove hill/i, city: /dallas/i, slug: "grove-hill-memorial-park-dallas", alone: true },
  { name: /killeen memorial park/i, slug: "killeen-memorial-park-killeen" },
  { name: /grand view memorial/i, city: /pasadena/i, slug: "grand-view-memorial-park-pasadena", alone: true },
  { name: /^greenlawn memorial park/i, city: /groves/i, slug: "greenlawn-memorial-park-groves", alone: true },
  { name: /laurel land.*rose hill/i, slug: "laurel-land-rose-hill-fort-worth" },
  { name: /laurel land memorial park/i, city: /dallas/i, slug: "laurel-land-memorial-park-dallas" },
  { name: /laurel oaks/i, slug: "laurel-oaks-memorial-park-mesquite" },
  { name: /lawnhaven/i, slug: "lawnhaven-memorial-gardens-san-angelo" },
  { name: /memorial oaks/i, city: /houston/i, slug: "memorial-oaks-cemetery-houston", alone: true },
  { name: /^memorial park cemetery$/i, city: /amarillo/i, slug: "memorial-park-cemetery-amarillo", alone: true },
  { name: /memory gardens/i, city: /amarillo/i, slug: "memory-gardens-amarillo" },
  { name: /memory gardens funeral home/i, city: /corpus christi/i, slug: "memory-gardens-corpus-christi" },
  { name: /memory park/i, city: /longview/i, slug: "memory-park-cemetery-longview", alone: true },
  { name: /moore memorial/i, slug: "moore-memorial-gardens-arlington" },
  { name: /^oakwood cemetery austin$/i, slug: "oakwood-cemetery-austin" },
  { name: /parkdale/i, city: /arlington/i, slug: "parkdale-cemetery-arlington", alone: true },
  { name: /^rest lawn memorial park/i, city: /la feria/i, slug: "rest-lawn-memorial-park-la-feria", alone: true },
  { name: /^restland memorial park/i, city: /dallas/i, slug: "restland-memorial-park-dallas", alone: true },
  { name: /^restlawn memorial park/i, city: /sulphur springs/i, slug: "restlawn-memorial-park-sulphur-springs" },
  { name: /ridgeview memorial park/i, city: /allen/i, slug: "ridgeview-memorial-park-allen", alone: true },
  { name: /sacred heart/i, city: /rowlett/i, slug: "sacred-heart-cemetery-rowlett", alone: true },
  { name: /south park/i, city: /pearland/i, slug: "south-park-cemetery-pearland", alone: true },
  { name: /sparkman/i, city: /dallas/i, slug: "sparkman-hillcrest-memorial-park-dallas", alone: true },
  { name: /sunset memorial park/i, city: /san antonio/i, slug: "sunset-memorial-park-san-antonio", alone: true },
  { name: /tyler memorial/i, slug: "tyler-memorial-park-tyler" },
];

/** The drawing for a cemetery, e.g. "restland-memorial-park-dallas", or null when we hold none for that exact site. */
export function mapSlugFor(name: string | null | undefined, city: string | null | undefined): string | null {
  const n = String(name || "").trim();
  if (!n) return null;
  const town = String(city || "").trim();
  // Records often carry the town in the name ("Laurel Land Memorial Park Dallas") and leave the city blank.
  return MAP_LOOKUP.find(m => m.name.test(n) && (!m.city || m.city.test(town) || (!town && (m.alone === true || m.city.test(n)))))?.slug ?? null;
}

export type PlotMap = {
  slug: string;
  cemetery: string;
  address: string;
  sectionId: string;
  sectionName: string;
  /** The map with this section highlighted, as a picture an email can show. */
  imageUrl: string;
  /** The same map as a one-page PDF, at an address only someone given the link can open. */
  pdfUrl: string;
};

const pictureUrl = (slug: string, id: string, asset: string) => `${SITE}/__l5e/assets-v1/${asset}/${slug}-${id}.png`;
const linkKey = (asset: string) => asset.replace(/-/g, "").slice(0, 12);

function build(slug: string, id: string): PlotMap | null {
  const map = PLOT_MAP_DATA[slug];
  const item = map?.items.find(i => i[0] === id);
  if (!map || !item || !item[2]) return null;
  return { slug, cemetery: map.name, address: map.address, sectionId: id, sectionName: item[1], imageUrl: pictureUrl(slug, id, item[2]), pdfUrl: `${SITE}/plot-map/${slug}/${id}/${linkKey(item[2])}` };
}

/** Where a plot is on its cemetery's map, or null when we hold no map or the record does not settle on one section. */
export function plotMapFor(plot: { cemetery?: string | null | undefined; city?: string | null | undefined; lawn?: string | null | undefined; section?: string | null | undefined }): PlotMap | null {
  const slug = mapSlugFor(plot.cemetery, plot.city);
  const map = slug ? PLOT_MAP_DATA[slug] : undefined;
  if (!slug || !map) return null;
  const g = gardenAndSection(plot.lawn, plot.section);
  const found = matchMapSection(g.garden, g.section, map.items.map(i => ({ id: i[0], name: i[1] })));
  return found ? build(slug, found.id) : null;
}

/** The map a private link points at; null unless the link's key is the one we issued for that section. */
export function plotMapFromLink(slug: string, id: string, key: string): PlotMap | null {
  const item = PLOT_MAP_DATA[slug]?.items.find(i => i[0] === id);
  return item && item[2] && key.length === 12 && linkKey(item[2]) === key ? build(slug, id) : null;
}

/** Every private map link written in a text, so a caller can check each one is a link we issued. */
export const plotMapLinks = (text: string): string[] => [...String(text || "").matchAll(/https?:\/\/[^\s<>"')]*\/plot-map\/[^\s<>"')]*/g)].map(m => m[0].replace(/[.,;:!?]+$/, ""));

/** In an email's HTML, turns a line ending in a private map link into one tidy link: "See it on the map: https://…" becomes a link reading "See it on the map (PDF)". Takes text that is already HTML-escaped. */
export const linkPlotMapsHtml = (escaped: string): string => escaped.split("\n").map(line => {
  const m = line.match(/^(.*?)[\s:–-]*(https:\/\/[^\s<>"')]*\/plot-map\/[a-z0-9-]+\/s\d+\/[0-9a-f]{12})[.,;]?\s*$/);
  if (!m) return line;
  const label = m[1]!.trim() || "See where it is on the cemetery map";
  return `<a href="${m[2]}" style="color:#7c3a2e;">${label} (PDF)</a>`;
}).join("\n");
