import plot from "@/assets/property-plot.webp.asset.json";
import lawn from "@/assets/property-lawn.webp.asset.json";
import crypt from "@/assets/property-crypt.webp.asset.json";
import niche from "@/assets/property-niche.webp.asset.json";
import urn from "@/assets/property-urn.webp.asset.json";
import memorial from "@/assets/property-memorial.webp.asset.json";
import estate from "@/assets/property-estate.webp.asset.json";
import family from "@/assets/property-private.webp.asset.json";

const depth = { single: "Single depth", double: "Double depth" };
const urns = { single: "One urn", double: "Two urns" };
const standard = { standard: "" };
export const layouts: Record<string, string> = {
  together: "Together",
  "two-rows": "Two rows",
  separate: "Separate",
};
export const properties: {
  type: string;
  name: string;
  plural: string;
  image: { url: string };
  description: string;
  options: Record<string, string>;
}[] = [
  {
    type: "private",
    name: "Private mausoleum",
    plural: "buildings",
    image: family,
    description:
      "A freestanding building with burial chambers for one family. Count the whole building as one property.",
    options: standard,
  },
  {
    type: "plot",
    name: "Burial plot",
    plural: "plots",
    image: plot,
    description:
      "An in-ground space for a casket. Double depth allows two burials in the same plot, one above the other.",
    options: depth,
  },
  {
    type: "lawn",
    name: "Lawn crypt",
    plural: "lawn crypts",
    image: lawn,
    description:
      "A chamber beneath the grass for one casket or two at different depths.",
    options: depth,
  },
  {
    type: "crypt",
    name: "Mausoleum crypt",
    plural: "crypts",
    image: crypt,
    description:
      "An above-ground chamber in a shared mausoleum. Tandem crypts hold two caskets end to end.",
    options: {
      single: "Single",
      tandem: "Tandem",
      "side-by-side": "Side by side",
    },
  },
  {
    type: "niche",
    name: "Cremation niche",
    plural: "niches",
    image: niche,
    description: "A compartment in a columbarium wall for one or two urns.",
    options: urns,
  },
  {
    type: "urn",
    name: "Urn burial plot",
    plural: "plots",
    image: urn,
    description:
      "A smaller plot for burying cremated remains. The urns are shown above ground for clarity.",
    options: urns,
  },
  {
    type: "memorial",
    name: "Cremation memorial",
    plural: "memorials",
    image: memorial,
    description:
      "A place to remember someone after cremation. Some memorials can also hold ashes.",
    options: {
      bench: "Bench",
      pedestal: "Pedestal",
      boulder: "Boulder",
      garden: "Scattering garden",
    },
  },
  {
    type: "estate",
    name: "Family estate",
    plural: "estates",
    image: estate,
    description:
      "Several burial spaces in a private family area. Count the whole estate as one property.",
    options: standard,
  },
];
export type Choice = {
  index: number;
  variant: string;
  layout: string;
  count: number;
};
export const initialChoice: Choice = {
  index: 0,
  variant: Object.keys(properties[0].options)[0],
  count: 1,
  layout: "together",
};

export function describeChoice(choice: Choice) {
  const property = properties[choice.index];
  return [
    property.options[choice.variant],
    choice.count > 1 && layouts[choice.layout],
  ]
    .filter(Boolean)
    .join(" · ");
}
