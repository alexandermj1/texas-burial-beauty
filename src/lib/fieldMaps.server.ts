// Published grounds and section maps for the staff phone app, matched to the cemetery directory by name and, where
// several Texas cemeteries share a name, by city. Only maps verified for that exact site are listed.
import { cemeteryMapBySlug } from "@/data/cemeteryMaps";

const files = import.meta.glob<{ url: string }>("../assets/maps/*.jpg.asset.json", { eager: true, import: "default" });
const url = (slug: string) => files[`../assets/maps/${slug}.jpg.asset.json`]?.url;

const MAPS: { name: RegExp; city?: RegExp; slug: string }[] = [
  { name: /bluebonnet hills/i, slug: "bluebonnet-hills-memorial-park-colleyville" },
  { name: /broadway cemetery/i, city: /galveston/i, slug: "broadway-cemetery-historic-district-galveston" },
  { name: /austin memorial park/i, slug: "austin-memorial-park-austin" },
  { name: /brookside memorial/i, city: /houston/i, slug: "brookside-memorial-park-houston" },
  { name: /calvary hill/i, city: /dallas/i, slug: "calvary-hill-cemetery-dallas" },
  { name: /capital parks/i, slug: "cook-walden-capital-parks-pflugerville" },
  { name: /forest oaks/i, city: /^$|austin/i, slug: "cook-walden-forest-oaks-austin" },
  { name: /crestview memorial/i, city: /wichita falls/i, slug: "crestview-memorial-park-wichita-falls" },
  { name: /dallas.fort worth national/i, slug: "dallas-fort-worth-national-cemetery" },
  { name: /forest lawn/i, city: /beaumont/i, slug: "forest-lawn-memorial-park-beaumont" },
  { name: /forest park east/i, city: /webster|league city/i, slug: "forest-park-east-webster" },
  { name: /forest park lawndale/i, slug: "forest-park-lawndale-houston" },
  { name: /forest park.*woodlands/i, slug: "forest-park-the-woodlands" },
  { name: /glenwood cemetery/i, city: /houston/i, slug: "glenwood-cemetery-houston" },
  { name: /grove hill/i, city: /dallas/i, slug: "grove-hill-memorial-park-dallas" },
  { name: /killeen memorial park/i, slug: "killeen-memorial-park-killeen" },
  { name: /grand view memorial/i, city: /pasadena/i, slug: "grand-view-memorial-park-pasadena" },
  { name: /^greenlawn memorial park/i, city: /groves/i, slug: "greenlawn-memorial-park-groves" },
  { name: /laurel land.*rose hill/i, slug: "laurel-land-rose-hill-fort-worth" },
  { name: /laurel land memorial park/i, city: /dallas/i, slug: "laurel-land-memorial-park-dallas" },
  { name: /laurel oaks/i, slug: "laurel-oaks-memorial-park-mesquite" },
  { name: /lawnhaven/i, slug: "lawnhaven-memorial-gardens-san-angelo" },
  { name: /memorial oaks/i, city: /houston/i, slug: "memorial-oaks-cemetery-houston" },
  { name: /^memorial park cemetery$/i, city: /amarillo/i, slug: "memorial-park-cemetery-amarillo" },
  { name: /memory gardens/i, city: /amarillo/i, slug: "memory-gardens-amarillo" },
  { name: /memory gardens funeral home/i, city: /corpus christi/i, slug: "memory-gardens-corpus-christi" },
  { name: /memory park/i, city: /longview/i, slug: "memory-park-cemetery-longview" },
  { name: /moore memorial/i, slug: "moore-memorial-gardens-arlington" },
  { name: /^oakwood cemetery austin$/i, slug: "oakwood-cemetery-austin" },
  { name: /parkdale/i, city: /arlington/i, slug: "parkdale-cemetery-arlington" },
  { name: /^rest lawn memorial park/i, city: /la feria/i, slug: "rest-lawn-memorial-park-la-feria" },
  { name: /^restland memorial park/i, city: /dallas/i, slug: "restland-memorial-park-dallas" },
  { name: /^restlawn memorial park/i, city: /sulphur springs/i, slug: "restlawn-memorial-park-sulphur-springs" },
  { name: /ridgeview memorial park/i, city: /allen/i, slug: "ridgeview-memorial-park-allen" },
  { name: /sacred heart/i, city: /rowlett/i, slug: "sacred-heart-cemetery-rowlett" },
  { name: /south park/i, city: /pearland/i, slug: "south-park-cemetery-pearland" },
  { name: /sparkman/i, city: /dallas/i, slug: "sparkman-hillcrest-memorial-park-dallas" },
  { name: /sunset memorial park/i, city: /san antonio/i, slug: "sunset-memorial-park-san-antonio" },
  { name: /tyler memorial/i, slug: "tyler-memorial-park-tyler" },
];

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
