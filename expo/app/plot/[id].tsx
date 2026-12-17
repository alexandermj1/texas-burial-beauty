import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/app/Icon";
import { Action, Label, Serif, Tag } from "@/components/app/parts";
import { Plaque } from "@/components/app/Plaque";
import { gardenName, kindName, spacesLine } from "@/components/app/PlotCard";
import { SpacePicker } from "@/components/app/SpacePicker";
import { tick } from "@/lib/haptics";
import { money, timeLeft, untilLabel } from "@/lib/format";
import { READABLE_WIDTH } from "@/lib/layout";
import { totalFor, useSpaceChoice } from "@/lib/spaces";
import { type Listing, useStore } from "@/lib/store";
import { brand, hairline, useThemeColors } from "@/lib/theme";

/** One plot, with every other plot at the same cemetery a swipe away. */
export default function Plot() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width: screen } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { listing, sheet, saved, toggleSaved, loading } = useStore();
  const opened = listing(id);
  const [currentId, setCurrentId] = useState(id);
  const list = useRef<FlatList<Listing>>(null);
  const cemeteryId = opened?.cemeteryId;
  const siblings = useMemo(() => (sheet?.listings ?? []).filter(l => l.cemeteryId === cemeteryId), [sheet, cemeteryId]);
  // The page it opens on is fixed when the screen opens; after that the list keeps its own place.
  const start = useRef(-1);
  if (start.current < 0 && siblings.length) start.current = Math.max(0, siblings.findIndex(l => l.id === id));
  const index = Math.max(0, siblings.findIndex(l => l.id === currentId));
  const current = siblings[index] ?? opened;
  const go = useCallback((to: number) => { if (to >= 0 && to < siblings.length) { tick(); list.current?.scrollToIndex({ index: to, animated: true }); } }, [siblings.length]);

  if (!opened || !current) return (
    <View className="flex-1 items-center justify-center gap-item bg-background p-margin">
      <Text className="text-center text-[17px] text-foreground">{loading ? "Opening the sheet…" : "That plot is no longer on today's sheet. It may have sold or been withdrawn."}</Text>
      <Action label="Back" onPress={() => router.back()} />
    </View>
  );
  const isSaved = saved.includes(current.id);
  const round = "h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70";

  return (
    <View className="flex-1 bg-background">
      <FlatList ref={list} horizontal pagingEnabled data={siblings} keyExtractor={l => l.id} showsHorizontalScrollIndicator={false} initialScrollIndex={start.current} initialNumToRender={1} windowSize={3} maxToRenderPerBatch={2}
        getItemLayout={(_, i) => ({ length: screen, offset: screen * i, index: i })} scrollEventThrottle={32}
        onScroll={e => { const at = siblings[Math.round(e.nativeEvent.contentOffset.x / screen)]; if (at && at.id !== currentId) setCurrentId(at.id); }}
        renderItem={({ item }) => <PlotPage listing={item} width={screen} />} />

      <View pointerEvents="box-none" className="absolute inset-x-0 flex-row items-center justify-between px-inset" style={{ top: insets.top + 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} className={`${round} bg-card`} style={{ boxShadow: brand.shadow }}><Icon sf="chevron.left" md="chevron_left" size={20} /></Pressable>
        {siblings.length > 1 ? (
          <View className="flex-row items-center rounded-full bg-card" style={{ boxShadow: brand.shadow }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous plot at this cemetery" disabled={index === 0} onPress={() => go(index - 1)} className={round} style={{ opacity: index === 0 ? 0.3 : 1 }}><Icon sf="chevron.left" md="chevron_left" size={15} /></Pressable>
            <Text className="min-w-[64px] text-center text-[14px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>{index + 1} of {siblings.length}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Next plot at this cemetery" disabled={index === siblings.length - 1} onPress={() => go(index + 1)} className={round} style={{ opacity: index === siblings.length - 1 ? 0.3 : 1 }}><Icon sf="chevron.right" md="chevron_right" size={15} /></Pressable>
          </View>
        ) : null}
        <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? "Remove from saved" : "Save this plot"} onPress={() => { tick(); toggleSaved(current.id); }} className={`${round} bg-card`} style={{ boxShadow: brand.shadow }}>
          <Icon sf={isSaved ? "bookmark.fill" : "bookmark"} md="bookmark" size={19} color={isSaved ? c.primary : c.foreground} /></Pressable>
      </View>
    </View>
  );
}

function PlotPage({ listing: l, width }: { listing: Listing; width: number }) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { cemetery } = useStore();
  const choice = useSpaceChoice(l);
  const cem = cemetery(l.cemeteryId);
  const n = choice.n;
  const total = totalFor(l, n);
  const retailTotal = l.retailPerSpace && n ? l.retailPerSpace * n : null;
  const saves = retailTotal && total && retailTotal > total ? retailTotal - total : null;
  const heldByOther = !!l.hold && !l.hold.mine;
  const photo = cem?.photos[0];
  const column = Math.min(width, READABLE_WIDTH);
  const hero = Math.round(column * 0.72);

  return (
    <ScrollView style={{ width }} showsVerticalScrollIndicator={false} contentContainerStyle={{ width: column, alignSelf: "center", paddingBottom: insets.bottom + 32 }}>
      <View>
        {photo ? <Image source={{ uri: photo.url }} style={{ width: column, height: hero }} contentFit="cover" accessibilityLabel={photo.caption} transition={150} /> : <View style={{ paddingTop: insets.top }} className="bg-primary"><Plaque name={l.cemetery} city={l.city} height={Math.round(hero * 0.62)} /></View>}
        {photo ? <View pointerEvents="none" className="absolute bottom-item left-margin rounded-full px-item py-[5px]" style={{ backgroundColor: brand.scrim }}><Text className="text-[12px] font-medium" style={{ color: brand.nightInk }}>The grounds at {l.cemetery.replace(/ Memorial Park$/i, "")}</Text></View> : null}
      </View>
      <View className="gap-inline px-margin pt-margin">
        <View className="flex-row flex-wrap gap-stack">
          <Tag label={l.ref} />
          <Tag label={l.availability === "Ready now" ? "Paperwork complete" : `Paperwork ${l.availability}`} tone={l.availability === "Ready now" ? "good" : "plain"} />
          {l.hold ? <Tag label={l.hold.mine ? "Your hold" : "On hold"} tone="held" /> : null}
        </View>
        <View className="mt-stack"><Serif size={32}>{gardenName(l)}</Serif></View>
        <Text className="text-[16px] leading-[22px] text-muted-foreground">{l.cemetery}{"\n"}{cem?.address || l.city}</Text>
      </View>

      <View className="mx-margin mt-margin gap-inset rounded-card bg-card p-inset" style={{ borderWidth: hairline, borderColor: c.border, boxShadow: brand.softShadow }}>
        <View className="flex-row items-end justify-between gap-item">
          <View className="flex-1"><Label>{n > 1 || l.spaces > 1 ? `Buyer price · ${choice.phrase}` : "Buyer price"}</Label>
            <Text className="text-[36px] font-bold text-foreground" style={{ lineHeight: 42, fontVariant: ["tabular-nums"], letterSpacing: -0.8 }}>{money(total)}</Text>
            <Label>{money(l.transferFee)} transfer fee included once</Label></View>
          {retailTotal ? <View className="items-end"><Label>From the cemetery</Label>
            <Text className="text-[19px] font-semibold text-muted-foreground" style={{ fontVariant: ["tabular-nums"], textDecorationLine: "line-through" }}>{money(retailTotal)}</Text>
            {saves ? <Text className="text-[13px] font-semibold text-primary">Saves {money(saves)}</Text> : null}</View> : null}
        </View>
        {l.spaces > 1 ? <View className="pt-inset" style={{ borderTopWidth: hairline, borderTopColor: c.border }}><SpacePicker listing={l} choice={choice} /></View> : null}
      </View>

      <View className="mx-margin mt-margin flex-row" style={{ borderTopWidth: hairline, borderBottomWidth: hairline, borderColor: c.border }}>
        {[["Type", kindName(l)], ["On the record", spacesLine(l)], ["Section", l.section || "On request"]].map(([k, v]) => (
          <View key={k} className="flex-1 py-item pr-stack"><Label>{k}</Label><Text className="text-[15px] font-semibold leading-[20px] text-foreground">{v}</Text></View>
        ))}
      </View>

      {l.hold ? (
        <View className="mx-margin mt-item flex-row items-center gap-item rounded-control bg-secondary p-item">
          <Icon sf="lock.fill" md="lock" size={16} color={c.foreground} />
          <Text className="flex-1 text-[15px] leading-[21px] text-foreground">{l.hold.mine ? "You are" : `${l.hold.by} is`} holding this{l.hold.buyer ? ` for ${l.hold.buyer}` : ""}. {timeLeft(l.hold.until)} left, until {untilLabel(l.hold.until)}.</Text>
        </View>
      ) : null}

      <View className="mt-margin gap-stack px-margin">
        <View className="flex-row gap-stack">
          <Action className="flex-1" kind="primary" label={l.hold?.mine ? "Change hold" : "Hold · showing"} disabled={heldByOther} onPress={() => router.push({ pathname: "/hold/[id]", params: { id: l.id } })} />
          <Action className="flex-1" sf="doc.text" md="description" label="Agreement" disabled={n < 1} onPress={() => router.push({ pathname: "/agreement/[id]", params: { id: l.id, ...choice.params } })} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Show the family" disabled={n < 1} onPress={() => router.push({ pathname: "/present/[id]", params: { id: l.id, ...choice.params } })}
          className="min-h-[64px] flex-row items-center gap-item rounded-control px-inset active:opacity-85" style={{ backgroundColor: brand.night, opacity: n < 1 ? 0.4 : 1 }}>
          <Icon sf="eye" md="visibility" size={20} color={brand.nightInk} />
          <View className="flex-1"><Text className="text-[16px] font-semibold" style={{ color: brand.nightInk }}>Show the family</Text><Text className="text-[13px]" style={{ color: brand.nightMuted }}>A clean screen to turn towards them, then hold it or sign</Text></View>
          <Icon sf="chevron.right" md="chevron_right" size={14} color={brand.nightMuted} />
        </Pressable>
      </View>

      {cem ? (
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/cemetery/[id]", params: { id: cem.id } })} className="mx-margin mt-item min-h-[64px] flex-row items-center gap-item py-stack active:opacity-70">
          {cem.mapUrl ? <Image source={{ uri: cem.mapUrl }} style={{ width: 56, height: 44, borderRadius: 8 }} contentFit="cover" /> : <View className="h-[44px] w-[56px] items-center justify-center rounded-[8px] bg-secondary"><Icon sf="map" md="map" size={20} color={c.mutedForeground} /></View>}
          <View className="flex-1"><Text className="text-[16px] font-semibold text-foreground">{cem.mapUrl ? "Cemetery map and photographs" : "About the cemetery"}</Text>
            <Label>{cem.mapUrl ? "Section plan, address, directions and transfer fee" : "Address, directions, phone and transfer fee"}</Label></View>
          <Icon sf="chevron.right" md="chevron_right" size={14} color={c.mutedForeground} />
        </Pressable>
      ) : null}
      <View className="px-margin"><Action sf="bubble.left" md="chat" kind="plain" label="Ask the assistant about this plot" onPress={() => router.push({ pathname: "/chat", params: { q: `Tell me about ${l.ref} at ${l.cemetery} and anything similar nearby` } })} /></View>
    </ScrollView>
  );
}
