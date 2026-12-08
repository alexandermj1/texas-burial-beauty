export type HomeHeroVariant = "classic" | "panel";

export const HOME_HERO_VARIANT_KEY = "tcb-home-hero-last-variant";

export function nextHomeHeroVariant(previous: string | null): HomeHeroVariant {
  return previous === "classic" ? "panel" : "classic";
}

export function selectHomeHeroVariant(storage: Pick<Storage, "getItem" | "setItem">): HomeHeroVariant {
  try {
    const next = nextHomeHeroVariant(storage.getItem(HOME_HERO_VARIANT_KEY));
    storage.setItem(HOME_HERO_VARIANT_KEY, next);
    return next;
  } catch {
    return "classic";
  }
}