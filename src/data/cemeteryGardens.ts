/**
 * Gardens, sections and buildings at each flagship cemetery. Names only — never lots,
 * spaces, prices or owners, and never whether anything is for sale there today.
 *
 * `cemeteryGardens` — areas where we have valued or quoted property for an owner
 * (shown as "Highly likely"). Add a name once we have quoted there.
 * `moreGardens` — other areas named on the cemetery's own plan or in public resale
 * listings (shown as "Likely"). Infant sections, congregation-only sections and
 * unconfirmed spellings are left out on purpose.
 */
export interface CemeteryGardens {
  gardens?: string[];
  sections?: string[];
  mausoleums?: string[];
  veterans?: string[];
}

export const cemeteryGardens: Record<string, CemeteryGardens> = {
  "restland-memorial-park": {
    gardens: [
      "Garden of the Cross", "Garden of Memories", "Garden of Faith", "Garden of the Gospel", "Garden of Ascension",
      "Garden of the Holy Trinity", "Garden of the Last Supper", "Garden of Wisdom", "Garden of Compassion",
      "Garden of Devotion", "Garden of Rest", "Garden of the Good Shepherd", "Garden of Freedom", "Garden of Mt. Vernon",
      "Fountain View", "Valley View", "Entrance Garden", "Mission Garden", "Floral Hill", "Rock Garden",
      "Wildwood Gardens", "Highland Gardens", "Evergreen Garden", "Whispering Waters",
    ],
    veterans: ["Veterans I", "Veterans II"],
    mausoleums: [
      "Chapel Garden II Mausoleum", "Restland Abbey Mausoleum", "Holy Family Mausoleum",
      "Chapel Gardens Columbarium", "Whispering Waters garden niches",
    ],
  },
  "sparkman-hillcrest-memorial-park": {
    gardens: [
      "Mausoleum Garden", "Garden of the Cross", "Garden of Roses", "Garden of Devotion", "Garden of Prayer",
      "Providence Monument Garden", "Fountain of Life", "Meadow of Reflection", "Lakeside Garden",
    ],
    mausoleums: ["Hillcrest Mausoleum", "Solarium Columbarium", "North St. Matthew Library Columbarium"],
  },
  "bluebonnet-hills-memorial-park": {
    gardens: [
      "Garden of Rainbow", "Garden of Devotion", "Garden of Faith", "Garden of Remembrance", "Garden of Memories",
      "Columns of Bluebonnet Hills",
    ],
    mausoleums: ["Court of Fidelity lawn crypts", "Court of Prayer lawn crypts", "Court of Compassion"],
  },
  "laurel-land-memorial-park-fort-worth": {
    gardens: ["Garden of Rest", "Garden of Peace", "Garden of Gethsemane"],
    sections: ["Section 3", "Section 17", "Section 42"],
    veterans: ["Veterans Section II (Court of Liberty)"],
  },
  "rest-haven-memorial-park": {
    gardens: ["Garden of Devotion", "Garden of Vienna"],
    mausoleums: ["Memorial Garden Mausoleum II"],
  },
  "cook-walden-capital-parks-funeral-home-cemetery": {
    gardens: ["Lone Star Garden", "Garden of Gethsemane", "Garden of Ascension", "Garden of the Apostles", "Masonic Garden", "Capital Memorial Gardens"],
    sections: ["Section C", "Section D", "Section J", "Section P"],
  },
  "forest-park-lawndale": {
    gardens: [
      "Garden of Gethsemani", "Garden of Prayer (Section 32-A)", "Oak Hill (Section 22)", "Shadow Lawn (Section 26)",
      "Park View (Section 29)", "Arbor View (Section 19)", "Sunnyside (Section 31)", "Mimosa (Section 11)",
    ],
    sections: ["Section 34", "Section 55", "Section 202"],
  },
  "forest-park-westheimer": {
    gardens: ["Calvary", "Christian Garden 3", "Garden of Peace"],
    sections: ["Section 400", "Section 405", "Section 409", "Section 411", "Section 412-D", "Section 412-E", "Section 500"],
    mausoleums: ["Tranquility Garden crypts"],
  },
  "brookside-memorial-park": {
    gardens: ["Garden of Peace", "Garden of Ascension", "The Easter Garden", "Garden of Faith", "Garden of the Courts", "Crestlawn", "Pecan Grove", "Masters Lawn"],
    sections: ["Section 28"],
  },
  "memorial-oaks-cemetery": {
    sections: ["Section 2-A (Masonic)", "Section 4", "Section 8", "Section 15A", "Section 15E", "Section 16", "Section 212", "Section 214", "Section 501"],
  },
  "mount-olivet-cemetery": { gardens: ["Everlasting Love", "Chapel Garden"] },
  "grove-hill-memorial-park": {
    gardens: ["Highland Garden", "Memory Land", "Resthaven", "Masonic Section"],
    sections: ["Section 61", "Section 168"],
  },
  "moore-memorial-gardens": {
    gardens: ["Garden of the Last Supper", "Garden of Prophets", "Atonement and Restoration", "Lakeside Estates", "Court of Hope"],
  },
  "forest-park-east": {
    sections: ["Section 213", "Section 214", "Section 215"],
    mausoleums: ["Lakeview Mausoleum"],
  },
  "woodlawn-garden-of-memories": { gardens: ["Garden of Lotus"], sections: ["Block 14"] },
  "greenlawn-memorial-park": { gardens: ["Pioneer Gardens"] },
};

export const moreGardens: Record<string, CemeteryGardens> = {
  "restland-memorial-park": {
    gardens: [
      "Garden of Peace", "Garden of Love", "Garden of Inspiration", "Garden of Honor", "Garden of the Woodland",
      "Woodland Estates", "Creekside Estates", "Creekview Estates", "Brookview Estates", "Oaklawn Estates",
      "Roselawn Estates", "Abbey Estates", "Whispering Trace", "Whispering Waters II", "The Arbors at Wildwood",
      "Wildwood Hill", "Rose Garden", "Monument Garden", "Mission Valley", "Gateway", "Gateway North", "Parkview",
      "Crestview", "Acacia Lawn", "Rosemont", "Four Seasons", "Ten Commandments", "Psalms", "Gethsemane", "Serenity",
      "Reflections", "Eternity", "Meadow", "Colonial", "Pioneer", "Cypress", "Sunset", "Masonic", "Court of Faith",
      "Court of Hope", "Court of Remembrance", "Court of Meditation", "Tower Section", "Rose Section", "Chapel Section",
      "Companion A", "Companion B", "Companion D",
    ],
    sections: [
      "Section C", "Section E", "Section F", "Section H", "Section I", "Section J", "Section K", "Section O",
      "Section Q", "Section R", "Section T", "Section X", "Section Y",
    ],
    veterans: ["Veterans III", "Veterans IV", "Field of Honor", "Court of Veterans"],
    mausoleums: [
      "Whispering Waters Mausoleum", "Countryview Columbarium", "Faith Urn Garden", "Wildwood Hill Cremation Garden",
      "Urn Garden",
    ],
  },
  "sparkman-hillcrest-memorial-park": {
    gardens: [
      "Garden of Trees", "Hillcrest Monument Garden", "Monument Garden", "Garden of Hope", "Garden of Peace",
      "Garden of Eternity", "Masonic Garden II", "Companion Garden II", "Acacia", "Pioneer Garden",
    ],
  },
  "bluebonnet-hills-memorial-park": {
    gardens: [
      "Garden of Wisdom", "Garden of Peace", "Garden of Hope", "Garden of Meditation", "Garden of Serenity",
      "Tranquility Gardens", "Lakeside Courtyard", "Court of Devotion",
    ],
  },
  "laurel-land-memorial-park-fort-worth": {
    gardens: ["Garden of Hope", "Praying Hands", "Rock of Ages", "Court of Reflections (Section 44)"],
    sections: ["Section 12", "Section 26", "Section 32", "Section 38", "Section 40"],
  },
  "rest-haven-memorial-park": { gardens: ["Garden of the Resurrection"] },
  "cook-walden-capital-parks-funeral-home-cemetery": {
    gardens: [
      "Garden of Prayer (Section G)", "Old Rugged Cross (Section K)", "Last Supper (Section E)",
      "Everlasting Life (Section O)", "Garden of Remembrance", "Texas Liberty Garden", "Fountain of Memories",
      "Fountain of Life", "Sermon on the Mount", "Risen Christ", "Good Shepherd", "Our Lady of Guadalupe",
      "Founders Haven", "Water's Edge", "Serenity", "Tranquility", "Roses",
    ],
    sections: ["Section B", "Section F", "Section H", "Section M", "Section W", "Section Y"],
    veterans: ["Valor (Section V)", "Veterans 1", "Veterans 2", "Veterans 3", "Veterans 4"],
    mausoleums: [
      "Texas Heritage Mausoleum", "Mound Square Mausoleum", "Memorial Hill Mausoleum", "Field of Honor Mausoleum",
      "Hill Country Cremation Garden",
    ],
  },
  "forest-park-lawndale": {
    gardens: [
      "Garden of Peace (Section 32-B)", "Garden of Love (Section 35)", "Tree Lawn (Section 33)",
      "Temple Gardens (Section 28)", "Lakeview Gardens (Section 27)", "Masonic (Section 24)",
      "Garden Terrace (Section 25)", "Lake O'Woods (Section 30)", "Scenic View (Section 38)",
      "Park Lawn (Section 34-A)", "Green Lawn (Section 37)", "Garden of the Saints (Section 58)",
      "Bethany Terrace (Section 57)", "Pine Lawn (Section 52)", "Catacombs (Section 54)",
      "Catacombs Terrace (Section 56)", "Calvary (Section 50)", "Calvary Terrace (Section 51)",
      "Lakeview (Section 53)", "Whispering Pines (Section 12)", "Pine Terrace (Section 13)", "Acacia (Section 14)",
      "Lakewood (Section 16)", "Chapel View (Section 21)", "Lone View (Section 23)", "Garden of Remembrance",
      "Tranquility Gardens", "Centennial Garden", "Terrace Woodland", "Sunset Hedge Estate",
    ],
    sections: ["Section 17", "Section 18", "Section 39", "Section 40", "Section 52-B", "Section 60"],
    veterans: ["Field of Honor (Section 10)"],
    mausoleums: ["Oakview Mausoleum", "Abbey Mausoleum", "Brown Mausoleum", "Colonnade Mausoleum"],
  },
  "forest-park-westheimer": {
    gardens: ["Gethsemane Terrace", "Garden of Eternal Peace", "Memory Lawn (Section 503)", "Stations of the Cross"],
    sections: ["Section 410", "Section 502"],
    mausoleums: ["Memorial Mission Mausoleum"],
  },
  "brookside-memorial-park": {
    gardens: [
      "Garden of Atonement (Section 36)", "Garden of Reflection (Section 50)", "Garden of Hope (Section 45)",
      "Resurrection Garden", "Resurrection Cross Estates", "Pine Slope (Section 47)", "Pine Forest (Section 48)",
      "Pine Terrace (Section 18)", "Pine Ridge (Section 20)", "Pine Lawn (Section 21)", "Woodlawn (Section 46)",
      "Monument Garden (Section 52)", "Chapel Terrace (Section 22)", "Devotion (Section 27)", "Psalms (Section 29)",
      "Prayer (Section 30)", "St. Mark (Section 31)", "St. Matthew (Section 32)", "St. Luke (Section 33)",
      "St. John (Section 34)", "Last Supper (Section 35)", "Love (Section 37)", "Words (Section 38)",
      "Consecration (Section 17)", "Sunset Slope (Section 15)", "Eventide (Section 14)", "Eternal Rest (Section 13)",
      "Twilight (Section 12)", "Evergreen Terrace (Section 11)", "Masonic Terrace (Section 10)",
      "Rose Lawn (Section 9)", "Haven of Peace (Section 8)", "Rock of Ages (Section 7)", "Oak Terrace (Section 6)",
      "Memory (Section 5)", "Sunrise Slope (Section 4)", "Eternal Life (Section 3)", "Sacred Ground (Section 2)",
      "Portal of Peace (Section 1)", "Azalea Terrace (Section 19)", "Acacia (Section 23)", "Lakeview (Section 25)",
      "Vale of Memory", "Sunset Grove", "Nature's Garden", "Esplanade", "Tranquility Terrace", "Rosary Lawn",
      "Garden of the Trinity", "Garden of Our Lady", "Sacred Heart", "Garden of Our Saints",
    ],
    mausoleums: ["Court Mausoleum"],
  },
  "memorial-oaks-cemetery": {
    gardens: ["Executive Estates", "Botanical Garden", "Whispering Waters"],
    sections: [
      "Section 2", "Section 3", "Section 3-A", "Section 6", "Section 7", "Section 8-A", "Section 9", "Section 10",
      "Section 11", "Section 12", "Section 14", "Section 17-A", "Section 18", "Section 19", "Section 20",
      "Section 215", "Section 215-B", "Section 216", "Section 217", "Section 218", "Section 219", "Section 220",
      "Section 301", "Section 302", "Section 303", "Section 304", "Section 306", "Section 308", "Section 309",
      "Section 310", "Section 311", "Section 400", "Section 401", "Section 402", "Section 500",
    ],
    mausoleums: ["Mausoleum Complex"],
  },
  "mount-olivet-cemetery": {
    gardens: ["Masonic Lawn Garden", "Garden of Ascension", "Fountain Garden"],
    sections: ["Section 25", "Section 29"],
  },
  "grove-hill-memorial-park": { gardens: ["Garden of Faith", "Garden of the Cross", "Magnolia", "Ascension"] },
  "moore-memorial-gardens": {
    gardens: ["Garden of the Good Shepherd", "Old Rugged Cross", "Garden of Gethsemane", "Masonic"],
    sections: ["Section 6"],
  },
  "forest-park-east": {
    gardens: [
      "Live Oaks (Section 216)", "Oak Lawn (Section 204)", "Garden of Ruth (Section 203)", "Creekside (Section 212)",
      "Garden of Memories (Section 226)", "Acacia Lawn (Section 202)", "Garden of Remembrance (Section 211)",
      "Lakeview (Section 205)", "Lakeside (Section 206)", "Whispering Winds (Section 223)", "Resthaven (Section 222)",
      "Tranquility View (Section 210)", "Garden of Peace (Section 224)", "Garden of Prayer", "Garden of Reflection",
      "Garden of Serenity", "Garden of Tranquility", "Garden of Valor", "Masonic Gardens", "Heritage Vista Estates",
      "Friendship",
    ],
    veterans: ["Field of Honor (Section 201)"],
    mausoleums: ["Chapelview Mausoleum", "Lakeside Garden Mausoleum", "Courtyard Cremation"],
  },
  "woodlawn-garden-of-memories": { sections: ["Block 54", "Section 2"] },
};

export type GardenKind = "gardens" | "sections" | "veterans" | "mausoleums";
export type GardenTier = "high" | "likely";
export interface GardenEntry {
  name: string;
  kind: GardenKind;
  tier: GardenTier;
}

const KINDS: GardenKind[] = ["gardens", "sections", "veterans", "mausoleums"];
const entries = (g: CemeteryGardens | undefined, tier: GardenTier): GardenEntry[] =>
  g ? KINDS.flatMap((kind) => (g[kind] ?? []).map((name) => ({ name, kind, tier }))) : [];

/** Every area on a cemetery's page: the ones we have quoted in first, then the rest. */
export const gardenDirectory = (slug: string): GardenEntry[] => [
  ...entries(cemeteryGardens[slug], "high"),
  ...entries(moreGardens[slug], "likely"),
];

/** Letters and digits only, so "32A", "32-a" and "Section 32-A" all find the same area. */
export const gardenSearchKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Every recorded name at a cemetery, in display order. */
export const gardenNames = (slug: string): string[] => gardenDirectory(slug).map((e) => e.name);
