import { useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/app/Icon";
import { Action } from "@/components/app/parts";
import { hasSectionMap } from "@/components/app/SectionMapCard";
import { type SectionMapHandle, SectionMapView } from "@/components/app/SectionMapView";
import { goBack } from "@/lib/nav";
import { MAP_PAPER, useSectionMap } from "@/lib/sectionMap";
import { useStore } from "@/lib/store";
import { brand, useThemeColors } from "@/lib/theme";

/** A cemetery's section map, full screen: move it, pinch it, tap a section for its name. Opens on a plot's section when given one. */
export default function MapScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { id, section } = useLocalSearchParams<{ id: string; section?: string }>();
  const { cemetery, loading } = useStore();
  const cem = cemetery(id);
  const drawn = hasSectionMap(cem) ? cem.sectionMap.url : null;
  const { data, failed, retry } = useSectionMap(drawn);
  const [picked, setPicked] = useState<{ id: string; name: string } | null | undefined>(undefined);
  const map = useRef<SectionMapHandle | null>(null);
  const opened = section ? data?.items.find(i => i.id === section) : undefined;
  // Until something is tapped, the section the screen opened on is the one named.
  const shown = picked === undefined ? (opened ? { id: opened.id, name: opened.name } : null) : picked;
  const round = "h-[44px] w-[44px] items-center justify-center rounded-full bg-card active:opacity-70";

  return (
    <View className="flex-1" style={{ backgroundColor: MAP_PAPER }}>
      <StatusBar style="dark" />
      {data ? <SectionMapView data={data} selected={opened?.id ?? null} live handle={map} onPick={(pick, name) => setPicked(pick ? { id: pick, name: name || "" } : null)} />
        : <View className="flex-1 items-center justify-center gap-item bg-background p-margin">
            <Text className="text-center text-[17px] leading-[24px] text-foreground">{failed ? "The map could not be loaded. Check the connection and try again." : !cem && !loading ? "That cemetery is not in the directory." : cem && !drawn ? `We hold no section map for ${cem.name} yet.` : "Opening the map…"}</Text>
            {failed ? <Action kind="primary" label="Try again" onPress={retry} /> : null}
          </View>}

      <View pointerEvents="box-none" className="absolute inset-x-0 flex-row items-center justify-between px-inset" style={{ top: insets.top + 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => goBack()} className={round} style={{ boxShadow: brand.shadow }}><Icon sf="chevron.left" md="chevron_left" size={20} /></Pressable>
        {data ? <Pressable accessibilityRole="button" accessibilityLabel="Show the whole map" onPress={() => map.current?.whole()} className={round} style={{ boxShadow: brand.shadow }}><Icon sf="arrow.down.right.and.arrow.up.left" md="zoom_out_map" size={18} /></Pressable> : null}
      </View>

      {data && cem ? (
        <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0 px-inset" style={{ paddingBottom: insets.bottom + 12 }}>
          <View accessibilityLiveRegion="polite" className="rounded-card bg-card px-inset py-item" style={{ boxShadow: brand.shadow, width: "100%", maxWidth: 520, alignSelf: "center" }}>
            <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{cem.name}</Text>
            {shown ? <View className="mt-[2px] flex-row items-center gap-stack"><View className="h-[10px] w-[10px] rounded-full" style={{ backgroundColor: "#E4572E" }} /><Text className="flex-1 text-[20px] font-bold leading-[26px] text-foreground">{shown.name}</Text></View>
              : <Text className="mt-[2px] text-[16px] leading-[22px]" style={{ color: c.foreground }}>Tap a section to see its name. Pinch to zoom in.</Text>}
          </View>
        </View>
      ) : null}
    </View>
  );
}
