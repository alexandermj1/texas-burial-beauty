import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { mapAspect, MAP_PAPER, useSectionMap } from "@/lib/sectionMap";
import type { Cemetery } from "@/lib/store";
import { brand, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { SectionMapView, sectionMapAvailable } from "./SectionMapView";

/** True when the app can draw this cemetery's own section map. */
export const hasSectionMap = (cemetery: Cemetery | undefined): cemetery is Cemetery & { sectionMap: { url: string } } => sectionMapAvailable && !!cemetery?.sectionMap?.url;

/** A cemetery's drawn section map on a card, with one section lit when a plot is given. A tap opens it full screen. */
export function SectionMapCard({ cemetery, section, night }: { cemetery: Cemetery & { sectionMap: { url: string } }; section?: string | null | undefined; night?: boolean }) {
  const c = useThemeColors();
  const { data, failed, retry } = useSectionMap(cemetery.sectionMap.url);
  const lit = section ? data?.items.find(i => i.id === section) : undefined;
  const soft = night ? brand.nightMuted : c.mutedForeground, strong = night ? brand.nightInk : c.foreground, accent = night ? brand.sageOnNight : c.primary;
  const open = () => router.push({ pathname: "/map/[id]", params: lit ? { id: cemetery.id, section: lit.id } : { id: cemetery.id } });

  if (failed) return (
    <View className="items-start gap-stack rounded-card p-inset" style={{ backgroundColor: night ? brand.nightCard : c.card }}>
      <Text className="text-[15px] leading-[21px]" style={{ color: strong }}>The map of {cemetery.name} could not be loaded.</Text>
      <Pressable accessibilityRole="button" onPress={retry} className="min-h-[44px] justify-center active:opacity-70"><Text className="text-[15px] font-semibold" style={{ color: accent }}>Try again</Text></Pressable>
    </View>
  );
  return (
    <View>
      <Pressable accessibilityRole="imagebutton" accessibilityLabel={lit ? `Map of ${cemetery.name} with ${lit.name} highlighted. Opens full screen.` : `Map of ${cemetery.name}. Opens full screen.`} onPress={open} disabled={!data}
        className="overflow-hidden rounded-card active:opacity-85" style={{ width: "100%", aspectRatio: mapAspect(data), backgroundColor: data ? MAP_PAPER : night ? brand.nightCard : c.muted }}>
        {data ? <SectionMapView data={data} selected={lit?.id ?? null} /> : null}
        {data ? <View pointerEvents="none" className="absolute bottom-[10px] right-[10px] flex-row items-center gap-[6px] rounded-full px-[11px] py-[6px]" style={{ backgroundColor: brand.scrim }}>
          <Icon sf="arrow.up.left.and.arrow.down.right" md="open_in_full" size={12} color={brand.nightInk} /><Text className="text-[12px] font-semibold" style={{ color: brand.nightInk }}>Open map</Text></View> : null}
      </Pressable>
      {data ? (
        <View className="mt-stack flex-row items-center gap-stack">
          {lit ? <View className="h-[10px] w-[10px] rounded-full" style={{ backgroundColor: MAP_MARK }} /> : null}
          <Text className="flex-1 text-[14px] leading-[20px]" style={{ color: soft }}>{lit ? <><Text className="font-semibold" style={{ color: strong }}>{lit.name}</Text> is highlighted on the map.</>
            : section === undefined ? "Tap to move around the map and see each section's name." : "The record does not say which section this is, so none is marked."}</Text>
        </View>
      ) : null}
    </View>
  );
}

// The orange the drawings mark a chosen section with.
const MAP_MARK = "#E4572E";
