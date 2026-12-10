// Temporary editorial switch: turn on to restore every original passage and
// film in place. No automatic date-based reset; restoration must be approved.
export const CLASSIFIED_CRITICISM_ENABLED = false;

export function classifiedContentEnabled(enabled = CLASSIFIED_CRITICISM_ENABLED) {
  return enabled;
}