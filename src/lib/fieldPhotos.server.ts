// Cemetery photographs and section plans the website already publishes, reused by the staff phone app.
import { SPARKMAN_HERO, SPARKMAN_STRIP, SPARKMAN_PHOTOS } from "@/data/sparkmanPhotos";
import { RESTLAND_HERO, RESTLAND_STRIP, RESTLAND_PHOTOS } from "@/data/restlandDossierPhotos";
import { RESTHAVEN_HERO, RESTHAVEN_STRIP, RESTHAVEN_PHOTOS } from "@/data/resthavenPhotos";
import { LAUREL_LAND_HERO, LAUREL_LAND_STRIP, LAUREL_LAND_PHOTOS } from "@/data/laurelLandPhotos";
import { BLUEBONNET_HERO, BLUEBONNET_STRIP, BLUEBONNET_PHOTOS } from "@/data/bluebonnetPhotos";
import { CEMETERY_PLAN_MAPS } from "@/components/cemetery/cemeteryPlanMaps";

type Shot = { src: string; alt?: string; caption?: string };
const set = (name: string, hero: Shot, strip: Shot, rest: Shot[]) =>
  [{ ...hero, caption: `The grounds at ${name}` }, strip, ...rest].map(p => ({ url: p.src, caption: p.caption || p.alt || name }));

const SETS: { match: RegExp; photos: { url: string; caption: string }[]; map?: string | undefined }[] = [
  { match: /sparkman/i, photos: set("Sparkman-Hillcrest", SPARKMAN_HERO, SPARKMAN_STRIP, SPARKMAN_PHOTOS), map: CEMETERY_PLAN_MAPS["sparkman-hillcrest-memorial-park"]?.src },
  { match: /restland/i, photos: set("Restland", RESTLAND_HERO, RESTLAND_STRIP, RESTLAND_PHOTOS) },
  { match: /rest\s*haven/i, photos: set("Rest Haven", RESTHAVEN_HERO, RESTHAVEN_STRIP, RESTHAVEN_PHOTOS), map: CEMETERY_PLAN_MAPS["rest-haven-memorial-park"]?.src },
  { match: /laurel\s*land/i, photos: set("Laurel Land", LAUREL_LAND_HERO, LAUREL_LAND_STRIP, LAUREL_LAND_PHOTOS) },
  { match: /bluebonnet\s*hills/i, photos: set("Bluebonnet Hills", BLUEBONNET_HERO, BLUEBONNET_STRIP, BLUEBONNET_PHOTOS), map: CEMETERY_PLAN_MAPS["bluebonnet-hills-memorial-park"]?.src },
];

/** Photographs and plan for a cemetery, as absolute links a phone can load; empty when we have none. */
export function cemeteryMedia(name: string, origin: string) {
  const found = SETS.find(s => s.match.test(name));
  const abs = (url: string) => (url.startsWith("http") ? url : origin + url);
  return { photos: (found?.photos ?? []).map(p => ({ url: abs(p.url), caption: p.caption })), mapUrl: found?.map ? abs(found.map) : null };
}
