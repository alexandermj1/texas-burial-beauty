// Temporary editorial switch: turn on to restore every original passage and
// film in place. No automatic date-based reset; restoration must be approved.
export const CLASSIFIED_CRITICISM_ENABLED = false;

// Films restored separately at the owner's request; written comparisons stay off.
export const SELLER_FILMS_ENABLED = true;

export function sellerFilmsEnabled(enabled = SELLER_FILMS_ENABLED) {
  return enabled;
}

export function classifiedContentEnabled(enabled = CLASSIFIED_CRITICISM_ENABLED) {
  return enabled;
}