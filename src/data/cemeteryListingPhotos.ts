// Our own photographs of a cemetery's grounds, for the pictures on its current listings.
// Only cemeteries we photographed ourselves appear here; every other listing uses our botanical artwork.
import { SPARKMAN_HERO, SPARKMAN_PHOTOS } from "@/data/sparkmanPhotos";
import { RESTLAND_HERO, RESTLAND_STRIP, RESTLAND_PHOTOS } from "@/data/restlandDossierPhotos";
import { RESTHAVEN_HERO, RESTHAVEN_PHOTOS } from "@/data/resthavenPhotos";
import { LAUREL_LAND_HERO, LAUREL_LAND_PHOTOS } from "@/data/laurelLandPhotos";
import { BLUEBONNET_HERO, BLUEBONNET_PHOTOS } from "@/data/bluebonnetPhotos";

export type ListingPhoto = { src: string; alt: string };
// Entrance signs, buildings, interiors and glass say little about a burial space, so they are used last.
const PLAIN = /sign|chapel|glass|funeral home|building|office|interior|statue|temple|shalom|entrance|flags?\b/i;
// `general` are the pictures any listing there may carry; the rest appear only on a listing in the garden they name.
const order = (photos: ListingPhoto[]) => ({ all: photos, general: photos.filter(p => !PLAIN.test(p.alt)) });

const PHOTOS: Record<string, { all: ListingPhoto[]; general: ListingPhoto[] }> = {
  "sparkman-hillcrest-memorial-park": order([SPARKMAN_HERO, ...SPARKMAN_PHOTOS]),
  "restland-memorial-park": order([RESTLAND_HERO, RESTLAND_STRIP, ...RESTLAND_PHOTOS]),
  "rest-haven-memorial-park": order([RESTHAVEN_HERO, ...RESTHAVEN_PHOTOS]),
  "laurel-land-memorial-park-fort-worth": order([LAUREL_LAND_HERO, ...LAUREL_LAND_PHOTOS]),
  "bluebonnet-hills-memorial-park": order([BLUEBONNET_HERO, ...BLUEBONNET_PHOTOS]),
};

const FILLER = new Set(["garden", "gardens", "section", "the", "and", "lawn", "memorial", "park", "block", "estates", "estate"]);
const words = (v: string) => v.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3 && !FILLER.has(w));

/** True when we have our own photographs of the cemetery's grounds. */
export const hasListingPhotos = (slug: string | null) => !!(slug && PHOTOS[slug]?.general.length);

/**
 * The picture for a listing: one that names the listing's own garden when we have it, otherwise the next of the
 * cemetery's photographs so neighbouring cards differ. Nothing for a cemetery we have not photographed.
 * `taken` holds the pictures already on the page, so no two cards share one while unused pictures remain.
 */
export function listingPhoto(slug: string | null, garden: string, position: number, taken?: ReadonlySet<string>): ListingPhoto | undefined {
  const photos = slug ? PHOTOS[slug] : undefined;
  if (!photos?.general.length) return undefined;
  const free = (p: ListingPhoto) => !taken?.has(p.src);
  const wanted = words(garden);
  const named = wanted.length ? photos.all.find(p => free(p) && wanted.every(w => p.alt.toLowerCase().includes(w))) : undefined;
  const turn = photos.general.map((_, i) => photos.general[(position + i) % photos.general.length]!);
  return named ?? turn.find(free) ?? turn[0];
}
