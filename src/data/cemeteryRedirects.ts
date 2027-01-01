// Old cemetery addresses that still appear in search results, each pointed at the
// page for the same cemetery today. Only add a pair when both are the same place:
// an old address with no successor is left out and answers "page not found".
export const CEMETERY_REDIRECTS: Record<string, string> = {
  "rest-haven-cemetery-rockwall": "rest-haven-memorial-park",
  "rest-haven-memorial-park-rowlett": "rest-haven-memorial-park",
  "earthman-resthaven-cemetery": "earthman-resthaven-funeral-home-cemetery",
  "earthman-resthaven-park": "earthman-resthaven-funeral-home-cemetery",
  "resthaven-memorial-park-midland": "resthaven-memorial-park",
  "austin-memorial-park-cemetery": "austin-memorial-park",
  "rose-hill-memorial-park": "rose-hill-memorial-park-fort-worth",
  "evergreen-cemetery-east": "evergreen-east-cemetery",
  "sunset-memorial-gardens-odessa": "sunset-memorial-gardens",
  "greenwood-memorial-park-fort-worth": "greenwood-memorial-park",
  "greenwood-memorial-park-cemetery": "greenwood-memorial-park",
  "davis-greenlawn-funeral-chapels-cemeteries": "davis-greenlawn-funeral-chapels-and-cemeteries",
  "dfw-national-cemetery": "dallas-fort-worth-national-cemetery",
  "hillcrest-memorial-park": "sparkman-hillcrest-memorial-park",
  "sparkman-hillcrest": "sparkman-hillcrest-memorial-park",
  "magnolia-cemetery-beaumont": "magnolia-cemetery",
  "oakwood-cemetery-waco": "oakwood-cemetery",
  "oakwood-cemetery-in-austin": "oakwood-cemetery-austin",
  "memorial-park-cemetery-killeen": "killeen-memorial-park",
  "memorial-park-cemetery-amarillo": "memorial-park-cemetery",
  "memorial-park-cemetery-tyler": "tyler-memorial-park",
  "greenwood-cemetery": "greenwood-cemetery-dallas",
  "forest-lawn-cemetery-houston": "forest-lawn-cemetery",
  "forest-park-lawndale-cemetery": "forest-park-lawndale",
  "forest-park-westheimer-cemetery": "forest-park-westheimer",
  "forest-park-east-cemetery": "forest-park-east",
  "rose-hill-cemetery-corpus-christi": "rose-hill-cemetery",
  "galveston-memorial-park": "galveston-memorial-park-cemetery",
  "cook-walden-forest-oaks-funeral-home-cemetery": "forest-oaks-memorial-park",
  "cook-walden-capital-parks": "cook-walden-capital-parks-funeral-home-cemetery",
  "restland-memorial-park-garland": "restland-memorial-park",
  "san-fernando-cemeteries": "san-fernando-cemetery-no-2",
  "mission-north": "mission-burial-park-north",
  "broadway-cemetery-historic-district-galveston-texas": "broadway-cemetery-historic-district",
  "moore-memorial-gardens-arli": "moore-memorial-gardens",
};

// Retired map addresses. The map pages are switched off (MAP_PAGES_LIVE), so while
// they are, a visitor looking for a map lands on that cemetery's page instead.
export const MAP_REDIRECTS: Record<string, string> = {
  "crestview-memorial-park-wichita-falls-map": "crestview-memorial-park",
  "forest-park-east-webster-map": "forest-park-east",
  "brookside-memorial-park-houston-map": "brookside-memorial-park",
  "forest-park-lawndale-houston-map": "forest-park-lawndale",
  "forest-lawn-memorial-park-beaumont-map": "forest-lawn-beaumont",
  "cook-walden-forest-oaks-austin-map": "forest-oaks-memorial-park",
  "calvary-hill-cemetery-dallas-map": "calvary-hill-cemetery",
  "austin-memorial-park-austin-map": "austin-memorial-park",
  "cook-walden-capital-parks-pflugerville-map": "cook-walden-capital-parks-funeral-home-cemetery",
};

// Burial here is by eligibility only: these cemeteries have no private resale.
export type EligibilityProgramme = { authority: string; line: string; url: string; label: string };
const VA: EligibilityProgramme = {
  authority: "U.S. Department of Veterans Affairs",
  line: "Check VA eligibility and scheduling before making arrangements.",
  url: "https://www.va.gov/burials-memorials/eligibility/",
  label: "VA burial eligibility",
};
const STATE_VETERANS: EligibilityProgramme = {
  authority: "Texas Veterans Land Board",
  line: "Check eligibility and scheduling with the Texas Veterans Land Board before making arrangements.",
  url: "https://www.glo.texas.gov/veterans/veterans-cemeteries/cemetery-locations",
  label: "Texas State Veterans Cemeteries",
};
const STATE_CEMETERY: EligibilityProgramme = {
  authority: "Texas State Cemetery",
  line: "Check eligibility with the Texas State Cemetery before making arrangements.",
  url: "https://cemetery.texas.gov/burial-eligibility",
  label: "Texas State Cemetery burial eligibility",
};
export const ELIGIBILITY_ONLY: Record<string, EligibilityProgramme> = {
  "dallas-fort-worth-national-cemetery": VA,
  "houston-national-cemetery": VA,
  "fort-sam-houston-national-cemetery": VA,
  "fort-bliss-national-cemetery": VA,
  "rio-grande-valley-state-veterans-cemetery": STATE_VETERANS,
  "central-texas-state-veterans-cemetery": STATE_VETERANS,
  "texas-state-cemetery": STATE_CEMETERY,
};
