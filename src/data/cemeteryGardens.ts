/**
 * Gardens, sections and buildings at each flagship cemetery where we have valued or
 * quoted property for an owner. Names only — never lots, spaces, prices or owners.
 * A snapshot taken from our quote records; add a name once we have quoted there.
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
    gardens: ["Garden of Gethsemani", "Oak Hill (Section 22)", "Shadow Lawn (Section 26)", "Park View (Section 29)", "Mimosa"],
    sections: ["Section 19", "Section 31", "Section 32-A", "Section 34", "Section 55", "Section 202"],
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

/** Every recorded name at a cemetery, in display order. */
export const gardenNames = (slug: string): string[] => {
  const g = cemeteryGardens[slug];
  return g ? [...(g.gardens ?? []), ...(g.sections ?? []), ...(g.veterans ?? []), ...(g.mausoleums ?? [])] : [];
};
