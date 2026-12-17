import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/app/Icon";
import { Action, Label, Serif, Tag } from "@/components/app/parts";
import { Photos } from "@/components/app/Photos";
import { gardenName } from "@/components/app/PlotCard";
import { tick } from "@/lib/haptics";
import { money, untilLabel } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useStore } from "@/lib/store";
import { brand, hairline, useThemeColors } from "@/lib/theme";

export default function Plot() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { listing, cemetery, saved, toggleSaved, loading } = useStore();
  const l = listing(id);
  const [spaces, setSpaces] = useState(0);
  if (!l) return (
    <View className="flex-1 items-center justify-center gap-item bg-background p-margin">
      <Text className="text-center text-[17px] text-foreground">{loading ? "Opening the sheet…" : "That plot is no longer on today's sheet. It may have sold or been withdrawn."}</Text>
      <Action label="Back" onPress={() => router.back()} />
    </View>
  );
  const cem = cemetery(l.cemeteryId);
  const n = spaces || l.spaces;
  const total = l.totals[n - 1] ?? l.perSpace * n;
  const retailTotal = l.retailPerSpace ? l.retailPerSpace * n : null;
  const saves = retailTotal && retailTotal > total ? retailTotal - total : null;
  const isSaved = saved.includes(l.id);
  const heldByOther = !!l.hold && !l.hold.mine;
  const round = "h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70";

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerStyle={[readable, { paddingBottom: insets.bottom + 32 }]}>
        {cem?.photos.length ? <Photos photos={cem.photos} height={300} name={cem.name} /> : <View style={{ height: insets.top + 60 }} />}
        <View className="gap-inline px-margin pt-margin">
          <View className="flex-row flex-wrap gap-stack">
            <Tag label={l.ref} />
            <Tag label={l.availability === "Ready now" ? "Paperwork complete" : `Paperwork ${l.availability}`} tone={l.availability === "Ready now" ? "good" : "plain"} />
            {l.hold ? <Tag label={l.hold.mine ? "Your hold" : "On hold"} tone="held" /> : null}
          </View>
          <View className="mt-stack"><Serif size={32}>{gardenName(l)}</Serif></View>
          <Text className="text-[17px] leading-[23px] text-muted-foreground">{l.cemetery}{"\n"}{cem?.address || l.city}</Text>
        </View>

        <View className="mx-margin mt-margin rounded-card bg-card p-inset" style={{ borderWidth: hairline, borderColor: c.border, boxShadow: brand.shadow }}>
          <View className="flex-row items-end justify-between">
            <View><Label>Buyer price{n > 1 ? ` · ${n} spaces` : ""}</Label>
              <Text className="text-[34px] font-bold text-foreground" style={{ lineHeight: 40, fontVariant: ["tabular-nums"], letterSpacing: -0.5 }}>{money(total)}</Text>
              <Label>includes {money(l.transferFee)} transfer fee, once</Label></View>
            {retailTotal ? <View className="items-end"><Label>The cemetery charges</Label>
              <Text className="text-[20px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>{money(retailTotal)}</Text>
              {saves ? <Text className="text-[13px] font-semibold text-primary">Buyer saves {money(saves)}</Text> : null}</View> : null}
          </View>
          {l.spaces > 1 ? (
            <View className="mt-inset flex-row items-center gap-stack">
              <Label className="mr-stack">Spaces</Label>
              {l.totals.map((_, i) => (
                <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${i + 1} spaces`} accessibilityState={{ selected: n === i + 1 }} onPress={() => { tick(); setSpaces(i + 1); }}
                  className={`h-[44px] w-[44px] items-center justify-center rounded-control ${n === i + 1 ? "bg-primary" : "bg-secondary"}`}>
                  <Text className={`text-[16px] font-semibold ${n === i + 1 ? "text-primary-foreground" : "text-foreground"}`}>{i + 1}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <View className="mx-margin mt-margin flex-row" style={{ borderTopWidth: hairline, borderBottomWidth: hairline, borderColor: c.border }}>
          {[["Type", l.property.replace(/^\d+\s+/, "").replace(/^./, x => x.toUpperCase()).replace(/s$/, "")], ["Spaces", String(l.spaces)], ["Section", l.section || "On request"]].map(([k, v]) => (
            <View key={k} className="flex-1 py-item"><Label>{k}</Label><Text className="text-[16px] font-semibold text-foreground">{v}</Text></View>
          ))}
        </View>

        {l.hold ? <Text className="mx-margin mt-item text-[15px] leading-[21px] text-foreground">{l.hold.mine ? "You are" : `${l.hold.by} is`} holding this{l.hold.buyer ? ` for ${l.hold.buyer}` : ""} until {untilLabel(l.hold.until)}.</Text> : null}

        {cem ? (
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/cemetery/[id]", params: { id: cem.id } })} className="mx-margin mt-item min-h-[64px] flex-row items-center gap-item py-stack active:opacity-70">
            {cem.mapUrl ? <Image source={{ uri: cem.mapUrl }} style={{ width: 56, height: 44, borderRadius: 8 }} contentFit="cover" /> : <View className="h-[44px] w-[56px] items-center justify-center rounded-[8px] bg-secondary"><Icon sf="map" md="map" size={20} color={c.mutedForeground} /></View>}
            <View className="flex-1"><Text className="text-[17px] font-semibold text-foreground">{cem.mapUrl ? "Cemetery map" : "About the cemetery"}</Text>
              <Label>{cem.mapUrl ? "Section plan, address and transfer fee" : "Address, phone and transfer fee"}</Label></View>
            <Icon sf="chevron.right" md="chevron_right" size={14} color={c.mutedForeground} />
          </Pressable>
        ) : null}

        <View className="mt-margin gap-stack px-margin">
          <View className="flex-row gap-stack">
            <Action className="flex-1" kind="primary" sf="lock" md="lock" label={l.hold?.mine ? "Extend hold" : "Hold"} disabled={heldByOther} onPress={() => router.push({ pathname: "/hold/[id]", params: { id: l.id } })} />
            <Action className="flex-1" sf="eye" md="visibility" label="Show buyer" onPress={() => router.push({ pathname: "/present/[id]", params: { id: l.id } })} />
          </View>
          <View className="flex-row gap-stack">
            <Action className="flex-1" sf="calendar" md="calendar_month" label="Book showing" disabled={heldByOther} onPress={() => router.push({ pathname: "/hold/[id]", params: { id: l.id, showing: "1" } })} />
            <Action className="flex-1" sf="doc.text" md="description" label="Agreement" onPress={() => router.push({ pathname: "/agreement/[id]", params: { id: l.id, spaces: String(n) } })} />
          </View>
          <Action sf="bubble.left" md="chat" kind="plain" label="Ask the assistant about this plot" onPress={() => router.push({ pathname: "/chat", params: { q: `Tell me about ${l.ref} at ${l.cemetery} and anything similar nearby` } })} />
        </View>
      </ScrollView>

      <View pointerEvents="box-none" className="absolute inset-x-0 flex-row justify-between px-inset" style={{ top: insets.top + 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} className={`${round} bg-card`} style={{ boxShadow: brand.shadow }}><Icon sf="chevron.left" md="chevron_left" size={20} /></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? "Remove from saved" : "Save this plot"} onPress={() => { tick(); toggleSaved(l.id); }} className={`${round} bg-card`} style={{ boxShadow: brand.shadow }}>
          <Icon sf={isSaved ? "bookmark.fill" : "bookmark"} md="bookmark" size={19} color={isSaved ? c.primary : c.foreground} /></Pressable>
      </View>
    </View>
  );
}
