import { Image } from "expo-image";
import { View } from "react-native";

import { type Kind, KIND_NAMES, kindOf } from "@/lib/kinds";
import type { Listing } from "@/lib/store";

import { Plaque } from "./Plaque";
import { Ready } from "./Ready";

const ART = {
  plot: require("@/assets/kinds/plot.png"),
  "lawn-crypt": require("@/assets/kinds/lawn-crypt.png"),
  mausoleum: require("@/assets/kinds/mausoleum.png"),
  niche: require("@/assets/kinds/niche.png"),
} as const;

/** The buyer form's picture for what a listing is (headstone, lawn crypt, mausoleum, niche wall), so the kind reads at a glance. */
export function KindArt({ kind, size = 30 }: { kind: Kind; size?: number }) {
  return <Image source={ART[kind]} accessibilityLabel={KIND_NAMES[kind]} style={{ width: size, height: size }} contentFit="contain" />;
}
export function KindIcon({ listing, size = 30 }: { listing: Pick<Listing, "property" | "propertyType">; size?: number }) {
  return <KindArt kind={kindOf(listing.property, listing.propertyType)} size={size} />;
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

/** The cemetery's own photograph leading a plot, for lists that run across several cemeteries; inside one cemetery the kind picture leads instead. */
export function PlaceTile({ listing, photo, size = 52 }: { listing: Listing; photo?: string | null | undefined; size?: number }) {
  return (
    <View>
      {photo ? <Image source={{ uri: photo }} accessibilityLabel={listing.cemetery} style={{ width: size, height: size, borderRadius: Math.round(size * 0.27) }} contentFit="cover" transition={120} />
        : <Plaque name={listing.cemetery} height={size} width={size} />}
      <View className="absolute rounded-full bg-background" style={{ right: -5, bottom: -5, padding: 2 }}><Ready listing={listing} size={20} /></View>
    </View>
  );
}
