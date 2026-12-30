// Our own photographs of a cemetery's grounds, for small pictures beside its name on public forms.
// Only photographs we took ourselves belong here: the staff phone app's reference pictures are not cleared for public pages.
import { SPARKMAN_HERO } from "@/data/sparkmanPhotos";
import { RESTLAND_HERO } from "@/data/restlandDossierPhotos";
import { RESTHAVEN_HERO } from "@/data/resthavenPhotos";
import { LAUREL_LAND_HERO, LAUREL_LAND_PHOTOS } from "@/data/laurelLandPhotos";
import { BLUEBONNET_HERO } from "@/data/bluebonnetPhotos";

const THUMBS: Record<string, string> = {
  "sparkman-hillcrest memorial park": SPARKMAN_HERO.src,
  "restland memorial park": RESTLAND_HERO.src,
  "rest haven memorial park": RESTHAVEN_HERO.src,
  "laurel land memorial park dallas": LAUREL_LAND_HERO.src,
  // A different picture from the Dallas park, so the two cards are easy to tell apart.
  "laurel land memorial park fort worth": LAUREL_LAND_PHOTOS[0]!.src,
  "bluebonnet hills memorial park": BLUEBONNET_HERO.src,
};

/** The picture for exactly this cemetery, or nothing: a similar name never borrows another cemetery's photograph. */
export const cemeteryThumb = (name: string): string | undefined => THUMBS[name.trim().toLowerCase()];
