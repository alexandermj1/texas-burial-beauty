import { Image } from "expo-image";

import { KIND_NAMES, kindOf } from "@/lib/kinds";
import type { Listing } from "@/lib/store";

const ART = {
  plot: require("@/assets/kinds/plot.png"),
  "lawn-crypt": require("@/assets/kinds/lawn-crypt.png"),
  mausoleum: require("@/assets/kinds/mausoleum.png"),
  niche: require("@/assets/kinds/niche.png"),
} as const;

/** The buyer form's picture for what a listing is (headstone, lawn crypt, mausoleum, niche wall), so the kind reads at a glance. */
export function KindIcon({ listing, size = 30 }: { listing: Pick<Listing, "property" | "propertyType">; size?: number }) {
  const kind = kindOf(listing.property, listing.propertyType);
  return <Image source={ART[kind]} accessibilityLabel={KIND_NAMES[kind]} style={{ width: size, height: size }} contentFit="contain" />;
}
