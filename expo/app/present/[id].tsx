import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/app/Icon";
import { gardenName } from "@/components/app/PlotCard";
import { tick } from "@/lib/haptics";
import { countWord, money } from "@/lib/format";
import { READABLE_WIDTH } from "@/lib/layout";
import { useStore } from "@/lib/store";
import { brand, serif } from "@/lib/theme";

/** The screen you turn towards the family: the grounds, the garden's name and one price. Nothing internal is on it. */
export default function Present() {
  const insets = useSafeAreaInsets();
  const { height, width: screen } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { listing, cemetery } = useStore();
  const l = listing(id);
  const [spaces, setSpaces] = useState(0);
  if (!l) return <View style={{ flex: 1, backgroundColor: brand.night }} />;
  const cem = cemetery(l.cemeteryId);
  const photo = cem?.photos[0];
  const n = spaces || l.spaces;
  const total = l.totals[n - 1] ?? l.perSpace * n;
  const each = Math.round(total / n);
  const less = l.retailPerSpace && l.retailPerSpace > each ? l.retailPerSpace - each : null;
  const kind = l.property.replace(/^\d+\s+/, "");
  const ink = { color: brand.nightInk }, soft = { color: brand.nightMuted };
  const heroHeight = photo ? Math.round(height * 0.46) : insets.top + 76;
  const pill = { backgroundColor: brand.scrim };

  return (
    <View style={{ flex: 1, backgroundColor: brand.night }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ width: "100%", maxWidth: READABLE_WIDTH, alignSelf: "center", paddingBottom: insets.bottom + 108 }}>
        <View style={{ height: heroHeight }}>
          {photo ? <><Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" />
            <LinearGradient colors={["rgba(23,19,16,0)", brand.night]} locations={[0.45, 1]} style={StyleSheet.absoluteFill} /></> : null}
        </View>
        <View className="px-margin" style={{ marginTop: photo ? -64 : 0 }}>
          {photo ? <Text className="text-[13px]" style={soft}>Photograph: {photo.caption}</Text> : null}
          <Text className="mt-stack" style={[ink, { fontFamily: serif, fontSize: Math.min(52, Math.round(Math.min(screen, READABLE_WIDTH) / 7.5)), lineHeight: Math.min(58, Math.round(Math.min(screen, READABLE_WIDTH) / 6.7)) }]}>{gardenName(l)}</Text>
          <Text className="mt-item text-[17px] leading-[24px]" style={soft}>{l.cemetery}, {l.city}{"\n"}{countWord(l.spaces).replace(/^./, x => x.toUpperCase())} {l.spaces === 1 ? kind.replace(/s$/, "") : kind}, privately owned</Text>

          <View className="mt-group flex-row items-end justify-between">
            <View><Text className="text-[14px]" style={soft}>Your price{n > 1 ? ", each" : ""}</Text>
              <Text style={[ink, { fontSize: 46, lineHeight: 52, fontWeight: "700", letterSpacing: -1, fontVariant: ["tabular-nums"] }]}>{money(each)}</Text></View>
            {l.retailPerSpace && less ? <View className="items-end pb-[6px]"><Text className="text-[14px]" style={soft}>From the cemetery</Text>
              <Text className="text-[20px] font-semibold" style={[soft, { textDecorationLine: "line-through", fontVariant: ["tabular-nums"] }]}>{money(l.retailPerSpace)}</Text></View> : null}
          </View>

          {l.spaces > 1 ? (
            <View className="mt-margin flex-row items-center justify-between">
              <View><Text className="text-[14px]" style={soft}>Spaces</Text><Text className="text-[18px] font-semibold" style={ink}>{money(total)} for {countWord(n)}</Text></View>
              <View className="flex-row gap-stack">{l.totals.slice(0, 6).map((_, i) => (
                <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${i + 1} spaces`} accessibilityState={{ selected: n === i + 1 }} onPress={() => { tick(); setSpaces(i + 1); }}
                  className="h-[46px] w-[46px] items-center justify-center rounded-control" style={{ backgroundColor: n === i + 1 ? brand.nightInk : brand.nightCard }}>
                  <Text className="text-[17px] font-semibold" style={{ color: n === i + 1 ? brand.night : brand.nightInk }}>{i + 1}</Text>
                </Pressable>
              ))}</View>
            </View>
          ) : null}
          <Text className="mt-margin text-[15px] leading-[22px]" style={{ color: brand.sageOnNight }}>
            {less ? `${money(less)} less per space than the cemetery's own price. ` : ""}Transfer fee of {money(l.transferFee)} included.
          </Text>
        </View>
      </ScrollView>

      <View pointerEvents="box-none" className="absolute inset-x-0 flex-row items-center justify-between px-inset" style={{ top: insets.top + 8 }}>
        <View className="min-h-[40px] flex-row items-center gap-stack rounded-full px-item" style={pill}>
          <Image source={require("../../assets/hibiscus.png")} style={{ width: 18, height: 18 }} contentFit="contain" /><Text className="text-[14px] font-semibold" style={ink}>Texas Cemetery Brokers</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to the agent view" onPress={() => router.back()} className="min-h-[44px] flex-row items-center gap-inline rounded-full px-inset active:opacity-70" style={pill}>
          <Icon sf="lock" md="lock" size={14} color={brand.nightInk} /><Text className="text-[14px] font-semibold" style={ink}>Agent</Text>
        </Pressable>
      </View>

      <View className="absolute inset-x-0 bottom-0 px-margin pt-item" style={{ paddingBottom: insets.bottom + 16, backgroundColor: brand.night }}>
        <View className="flex-row gap-stack" style={{ width: "100%", maxWidth: READABLE_WIDTH - 40, alignSelf: "center" }}>
          <Pressable accessibilityRole="button" onPress={() => router.replace({ pathname: "/agreement/[id]", params: { id: l.id, spaces: String(n) } })} className="min-h-[56px] flex-1 items-center justify-center rounded-[18px] active:opacity-80" style={{ backgroundColor: brand.nightInk }}>
            <Text className="text-[17px] font-semibold" style={{ color: brand.night }}>Continue to agreement</Text>
          </Pressable>
          {cem ? <Pressable accessibilityRole="button" accessibilityLabel="Cemetery and map" onPress={() => router.push({ pathname: "/cemetery/[id]", params: { id: cem.id } })} className="h-[56px] w-[56px] items-center justify-center rounded-[18px] active:opacity-80" style={{ backgroundColor: brand.nightCard }}>
            <Icon sf="map" md="map" size={22} color={brand.nightInk} /></Pressable> : null}
        </View>
      </View>
    </View>
  );
}
