// Owner-approved restoration of the original written comparisons in place.
// No automatic date-based reset; changes require explicit approval.
export const CLASSIFIED_CRITICISM_ENABLED = true;

// Films retain their independent switch so each content type can be toggled.
export const SELLER_FILMS_ENABLED = true;

export function sellerFilmsEnabled(enabled = SELLER_FILMS_ENABLED) {
  return enabled;
}

export function classifiedContentEnabled(enabled = CLASSIFIED_CRITICISM_ENABLED) {
  return enabled;
}