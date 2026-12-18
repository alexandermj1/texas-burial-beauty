import { Image } from "expo-image";
import { View } from "react-native";

import { KIND_NAMES, kindOf } from "@/lib/kinds";
import type { Listing } from "@/lib/store";

import { Ready } from "./Ready";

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

/** A plot's picture on a quiet tile, with its ready / paperwork / held mark on the corner: what leads a plot wherever it is listed. */
export function KindTile({ listing, size = 52 }: { listing: Listing; size?: number }) {
  return (
    <View>
      <View className="items-center justify-center bg-secondary" style={{ width: size, height: size, borderRadius: Math.round(size * 0.27) }}><KindIcon listing={listing} size={Math.round(size * 0.78)} /></View>
      <View className="absolute rounded-full bg-background" style={{ right: -5, bottom: -5, padding: 2 }}><Ready listing={listing} size={20} /></View>
    </View>
  );
}
