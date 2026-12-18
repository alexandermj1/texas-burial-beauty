// Cemetery photographs and section plans the website already publishes, reused by the staff phone app.
import { SPARKMAN_HERO, SPARKMAN_STRIP, SPARKMAN_PHOTOS } from "@/data/sparkmanPhotos";
import { RESTLAND_HERO, RESTLAND_STRIP, RESTLAND_PHOTOS } from "@/data/restlandDossierPhotos";
import { RESTHAVEN_HERO, RESTHAVEN_STRIP, RESTHAVEN_PHOTOS } from "@/data/resthavenPhotos";
import { LAUREL_LAND_HERO, LAUREL_LAND_STRIP, LAUREL_LAND_PHOTOS } from "@/data/laurelLandPhotos";
import { BLUEBONNET_HERO, BLUEBONNET_STRIP, BLUEBONNET_PHOTOS } from "@/data/bluebonnetPhotos";
import sparkmanPond from "@/assets/sparkman/sparkman-pond-autumn.jpg.asset.json";
import sparkmanEvening from "@/assets/sparkman/sparkman-evening-lawn.jpg.asset.json";
import sparkmanChapelEntrance from "@/assets/sparkman/sparkman-chapel-entrance.jpg.asset.json";
import sparkmanAngel from "@/assets/sparkman/sparkman-angel-statue.jpg.asset.json";
import restlandGazebo from "@/assets/restland/restland-gazebo-pond.png.asset.json";
import mistyLawn from "@/assets/field-owner/misty-lawn-and-spire.jpg.asset.json";
import valleyLawn from "@/assets/field-owner/lawn-with-valley-view.jpg.asset.json";
import hillsLawn from "@/assets/field-owner/lawn-below-the-hills.jpg.asset.json";
import { CEMETERY_PLAN_MAPS } from "@/components/cemetery/cemeteryPlanMaps";
import { cemeteryMapFor } from "@/lib/fieldMaps.server";

type Shot = { src: string; alt?: string; caption?: string };
const set = (name: string, hero: Shot, strip: Shot, rest: Shot[]) =>
  [{ ...hero, caption: `The grounds at ${name}` }, strip, ...rest].map(p => ({ url: p.src, caption: p.caption || p.alt || name }));

// Photographs taken for the phone app only; the website's own galleries are left as they are.
const SPARKMAN_FIELD = [
  { url: sparkmanPond.url, caption: "The pond and lawn at Sparkman-Hillcrest in autumn" },
  { url: sparkmanEvening.url, caption: "Evening over the lawn sections at Sparkman-Hillcrest" },
  { url: sparkmanAngel.url, caption: "The granite angel in the gardens at Sparkman-Hillcrest" },
  { url: sparkmanChapelEntrance.url, caption: "The covered entrance to the funeral home at Sparkman-Hillcrest" },
];

// The owner's own lawn photographs (18 Dec 2026), which he chose to lead these cemeteries in the phone app. They were taken at
// other grounds, so their captions describe the scene and never name the cemetery they stand in for.
const MISTY = { url: mistyLawn.url, caption: "Morning light across the lawns" };
const VALLEY = { url: valleyLawn.url, caption: "Flat markers on an open lawn under the trees" };
const HILLS = { url: hillsLawn.url, caption: "Lawn sections with shade trees" };
const OWNER_LEADS: { match: RegExp; photo: { url: string; caption: string } }[] = [
  { match: /forest park westheimer/i, photo: VALLEY },
  { match: /forest park lawndale/i, photo: HILLS },
  { match: /^sunset memorial park/i, photo: VALLEY },
];
const leadWith = (caption: RegExp, photos: { url: string; caption: string }[]) => {
  const lead = photos.find(p => caption.test(p.caption));
  return lead ? [lead, ...photos.filter(p => p !== lead)] : photos;
};

const SETS: { match: RegExp; photos: { url: string; caption: string }[]; map?: string | undefined }[] = [
  { match: /sparkman/i, photos: (([h, ...rest]) => [h!, ...SPARKMAN_FIELD, ...rest])(set("Sparkman-Hillcrest", SPARKMAN_HERO, SPARKMAN_STRIP, SPARKMAN_PHOTOS)), map: CEMETERY_PLAN_MAPS["sparkman-hillcrest-memorial-park"]?.src },
  // The owner's chosen lead photograph for Restland, for the phone app only.
  { match: /restland/i, photos: [MISTY, { url: restlandGazebo.url, caption: "The stone gazebo over the pond at Restland" }, ...set("Restland", RESTLAND_HERO, RESTLAND_STRIP, RESTLAND_PHOTOS)] },
  { match: /rest\s*haven/i, photos: set("Rest Haven", RESTHAVEN_HERO, RESTHAVEN_STRIP, RESTHAVEN_PHOTOS), map: CEMETERY_PLAN_MAPS["rest-haven-memorial-park"]?.src },
  { match: /laurel\s*land/i, photos: set("Laurel Land", LAUREL_LAND_HERO, LAUREL_LAND_STRIP, LAUREL_LAND_PHOTOS) },
  // The lake photograph is mostly sky on a tall phone screen, so the pergola walk leads in the phone app.
  { match: /bluebonnet\s*hills/i, photos: leadWith(/pergola/i, set("Bluebonnet Hills", BLUEBONNET_HERO, BLUEBONNET_STRIP, BLUEBONNET_PHOTOS)), map: CEMETERY_PLAN_MAPS["bluebonnet-hills-memorial-park"]?.src },
];

// One reference photograph per cemetery, named by its website slug. These are third-party images cleared for the staff
// phone app only: never import this folder from a public page.
const reference = import.meta.glob<{ url: string }>("../assets/field-cemeteries/*.jpg.asset.json", { eager: true, import: "default" });
const slugOf = (name: string) => name.toLowerCase().replace(/[\u2013\u2014]/g, "-").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
// Directory entries that are the same grounds as another entry share its photograph.
const SAME_GROUNDS: Record<string, string> = { "cook-walden-forest-oaks": "forest-oaks-memorial-park" };
// Freely licensed photographs must carry their author and licence wherever a caption is shown.
const CREDITS: Record<string, string> = {
  "oakwood-cemetery-austin": "Photo: Larry D. Moore, CC BY 4.0, via Wikimedia Commons",
  "woodlawn-garden-of-memories": "Photo: TXAggie, CC BY-SA 3.0, via Wikimedia Commons",
  "parkdale-cemetery": "Photo: Michael Barera, CC BY-SA 4.0, via Wikimedia Commons",
};
const referencePhoto = (name: string) => {
  const slug = SAME_GROUNDS[slugOf(name)] ?? slugOf(name);
  const url = reference[`../assets/field-cemeteries/${slug}.jpg.asset.json`]?.url;
  return url ? { url, caption: CREDITS[slug] ? `${name}. ${CREDITS[slug]}` : name } : undefined;
};

// A saved street map of each cemetery's location, named by its directory id, for cemeteries with no section map.
// Drawn once from OpenStreetMap data (credit "© OpenStreetMap contributors" wherever one is shown), so the app never loads live map tiles.
const streetMaps = import.meta.glob<{ url: string }>("../assets/field-street-maps/*.jpg.asset.json", { eager: true, import: "default" });
export function streetMapFor(cemeteryId: string, origin: string): string | null {
  const url = streetMaps[`../assets/field-street-maps/${cemeteryId}.jpg.asset.json`]?.url;
  return url ? (url.startsWith("http") ? url : origin + url) : null;
}

/** Photographs and plan for a cemetery, as absolute links a phone can load; empty when we have none. */
export function cemeteryMedia(name: string, origin: string, city?: string | null) {
  const found = SETS.find(s => s.match.test(name));
  const abs = (url: string) => (url.startsWith("http") ? url : origin + url);
  // A map verified for this exact site wins over the set's own plan (Laurel Land – Rose Hill is not Laurel Land Dallas).
  const map = cemeteryMapFor(name, city) ?? found?.map;
  // A cemetery with photographs of our own keeps them; the reference photograph only fills an empty place.
  const spare = found ? undefined : referencePhoto(name);
  const lead = OWNER_LEADS.find(l => l.match.test(name))?.photo;
  const photos = [...(lead ? [lead] : []), ...(found?.photos ?? (spare ? [spare] : []))];
  return { photos: photos.map(p => ({ url: abs(p.url), caption: p.caption })), mapUrl: map ? abs(map) : null };
}
