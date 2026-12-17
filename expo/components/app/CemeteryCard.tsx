import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { money } from "@/lib/format";
import type { Cemetery } from "@/lib/store";
import { hairline, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { Label, Serif } from "./parts";
import { PlaceMap } from "./PlaceMap";
import { Plaque } from "./Plaque";

/** A cemetery in an answer: its grounds when we have photographs, its address, and what we have there. */
export function CemeteryCard({ cemetery, width, map }: { cemetery: Cemetery; width: number; map?: boolean }) {
  const c = useThemeColors();
  const picture = map ? cemetery.mapUrl : cemetery.photos[0]?.url;
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/cemetery/[id]", params: { id: cemetery.id } })}
      className="overflow-hidden rounded-card bg-card active:opacity-80" style={{ width, borderWidth: hairline, borderColor: c.border }}>
      {map && !picture && cemetery.latitude != null && cemetery.longitude != null ? <PlaceMap latitude={cemetery.latitude} longitude={cemetery.longitude} height={Math.round(width * 0.7)} label={`Street map showing ${cemetery.name}`} />
        : picture ? <Image source={{ uri: picture }} style={{ width: "100%", height: Math.round(width * (map ? 0.7 : 0.42)) }} contentFit={map ? "contain" : "cover"} transition={150} /> : <Plaque name={cemetery.name} city={cemetery.city} height={Math.round(width * 0.42)} />}
      <View className="gap-inline p-inset">
        {picture || map ? <Serif size={20}>{cemetery.name}</Serif> : null}
        <Label>{cemetery.address || cemetery.city}</Label>
        <View className="mt-stack flex-row items-center gap-stack">
          <Icon sf="list.bullet" md="list" size={15} color={c.primary} />
          <Text className="flex-1 text-[15px] text-foreground">
            {cemetery.listingCount ? `${cemetery.listingCount} on the sheet, from ${money(cemetery.fromPrice)}` : "Nothing on the sheet today"}
          </Text>
          <Icon sf="chevron.right" md="chevron_right" size={14} color={c.mutedForeground} />
        </View>
      </View>
    </Pressable>
  );
}
