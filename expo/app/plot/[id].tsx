import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CallButtons } from "@/components/app/CallButtons";
import { Icon } from "@/components/app/Icon";
import { Action } from "@/components/app/parts";
import { PlaceMap } from "@/components/app/PlaceMap";
import { Plaque } from "@/components/app/Plaque";
import { hasSectionMap, SectionMapCard } from "@/components/app/SectionMapCard";
import { KindIcon } from "@/components/app/KindIcon";
import { gardenName, kindName, spacesLine } from "@/components/app/PlotCard";
import { Ready } from "@/components/app/Ready";
import { SpacePicker } from "@/components/app/SpacePicker";
import { askAssistant } from "@/lib/assistant";
import { tick } from "@/lib/haptics";
import { money, timeLeft, untilLabel } from "@/lib/format";
import { READABLE_WIDTH } from "@/lib/layout";
import { type SpaceChoice, totalFor, useSpaceChoice } from "@/lib/spaces";
import { type Listing, useStore } from "@/lib/store";
import { brand, hairline, serif } from "@/lib/theme";
import { goBack } from "@/lib/nav";

const ink = { color: brand.nightInk }, soft = { color: brand.nightMuted };
const BAR = 88;

/** The one screen for a plot: the grounds, exactly where it lies, the price and what to do next. Every other plot at the cemetery is a swipe away. */
export default function Plot() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // A screen handed a different plot starts afresh on it, never left on the one it showed before.
  return <PlotScreen key={id} id={id} />;
}

function PlotScreen({ id }: { id: string }) {
  const insets = useSafeAreaInsets();
  const { width: screen, height: windowHeight } = useWindowDimensions();
  // Each page scrolls on its own, so it needs the exact height of the screen it sits in.
  // The pages are as wide as the space the list really has, which is not always the window: it is measured before the list is drawn.
  const [box, setBox] = useState({ w: 0, h: 0 });
  const frame = box.h, page = box.w || screen;
  const { listing, sheet, saved, toggleSaved, loading, deals } = useStore();
  const opened = listing(id);
  const [currentId, setCurrentId] = useState(id);
  // What is chosen on each page, so the buttons under the pages act on the spaces picked on the page in view.
  const [picks, setPicks] = useState<Record<string, { spaces: string; picked: string }>>({});
  const list = useRef<FlatList<Listing>>(null);
  const cemeteryId = opened?.cemeteryId;
  const siblings = useMemo(() => (sheet?.listings ?? []).filter(l => l.cemeteryId === cemeteryId), [sheet, cemeteryId]);
  // The page it opens on is fixed when the screen opens; after that the list keeps its own place.
  const start = useRef(-1);
  if (start.current < 0 && siblings.length) start.current = Math.max(0, siblings.findIndex(l => l.id === id));
  const index = Math.max(0, siblings.findIndex(l => l.id === currentId));
  // Until the list has really arrived on the plot that was tapped, where it happens to sit is not believed: it is sent there again.
  const landed = useRef(false), nudges = useRef(0);
  const ready = box.w > 0 && siblings.length > 0;
  useEffect(() => {
    if (!ready) return;
    if (start.current <= 0) { landed.current = true; return; }
    const timers = [150, 500].map(ms => setTimeout(() => { if (!landed.current) list.current?.scrollToIndex({ index: start.current, animated: false }); }, ms));
    return () => timers.forEach(clearTimeout);
  }, [ready, page]);
  const onScrolled = (x: number) => {
    const at = Math.round(x / page);
    if (!landed.current) {
      if (at === start.current || nudges.current >= 6) landed.current = true;
      else { nudges.current += 1; list.current?.scrollToIndex({ index: start.current, animated: false }); return; }
    }
    const plot = siblings[at];
    if (plot && plot.id !== currentId) setCurrentId(plot.id);
  };
  const measure = (w: number, h: number) => setBox(b => {
    if (b.w === w && b.h === h) return b;
    // A new width redraws the list: it reopens on the plot in view.
    if (b.w && b.w !== w) { start.current = index; landed.current = index === 0; nudges.current = 0; }
    return { w, h };
  });
  const current = siblings[index] ?? opened;
  const go = useCallback((to: number) => { if (to >= 0 && to < siblings.length) { landed.current = true; tick(); list.current?.scrollToIndex({ index: to, animated: true }); } }, [siblings.length]);
  const onChoice = useCallback((plot: string, params: { spaces: string; picked: string }) => setPicks(p => (p[plot]?.spaces === params.spaces && p[plot]?.picked === params.picked ? p : { ...p, [plot]: params })), []);

  if (!opened || !current) return (
    <View className="flex-1 items-center justify-center gap-item p-margin" style={{ backgroundColor: brand.night }}>
      <Text className="text-center text-[17px]" style={ink}>{loading ? "Opening the sheet…" : "That plot is no longer on today's sheet. It may have sold or been withdrawn."}</Text>
      <Action label="Back" onPress={() => goBack()} />
    </View>
  );
  const isSaved = saved.includes(current.id);
  const round = "h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70";
  const pill = { backgroundColor: brand.scrim };
  const taken = (!!current.hold && !current.hold.mine) || current.underAgreement;
  const chosen = picks[current.id];
  const none = chosen?.spaces === "0";
  // A plot has one agreement at a time: when yours is already in play, the button opens it rather than starting another.
  const mine = deals?.agreements.find(a => a.mine && a.listingId === current.id && a.status !== "paid" && a.status !== "void");

  return (
    <View className="flex-1" style={{ backgroundColor: brand.night }} onLayout={e => measure(e.nativeEvent.layout.width, Math.round(e.nativeEvent.layout.height))}>
      <StatusBar style="light" />
      {box.w > 0 ? <FlatList key={page} ref={list} style={{ flex: 1 }} horizontal pagingEnabled data={siblings} keyExtractor={l => l.id} showsHorizontalScrollIndicator={false} initialScrollIndex={start.current} initialNumToRender={1} windowSize={3} maxToRenderPerBatch={2}
        getItemLayout={(_, i) => ({ length: page, offset: page * i, index: i })} scrollEventThrottle={32}
        onScrollBeginDrag={() => { landed.current = true; }}
        onScrollToIndexFailed={() => undefined}
        onScroll={e => onScrolled(e.nativeEvent.contentOffset.x)}
        renderItem={({ item }) => <PlotPage listing={item} width={page} height={frame || windowHeight} onChoice={onChoice} />} /> : null}

      <LinearGradient pointerEvents="none" colors={[brand.night, "rgba(23,19,16,0)"]} locations={[0.25, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top + 84, opacity: 0.9 }} />
      <View pointerEvents="box-none" className="absolute inset-x-0 flex-row items-center justify-between px-inset" style={{ top: insets.top + 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => goBack()} className={round} style={pill}><Icon sf="chevron.left" md="chevron_left" size={20} color={brand.nightInk} /></Pressable>
        {siblings.length > 1 ? (
          <View className="flex-row items-center rounded-full" style={pill}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous plot at this cemetery" disabled={index === 0} onPress={() => go(index - 1)} className={round} style={{ opacity: index === 0 ? 0.3 : 1 }}><Icon sf="chevron.left" md="chevron_left" size={15} color={brand.nightInk} /></Pressable>
            <Text className="min-w-[64px] text-center text-[14px] font-semibold" style={[ink, { fontVariant: ["tabular-nums"] }]}>{index + 1} of {siblings.length}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Next plot at this cemetery" disabled={index === siblings.length - 1} onPress={() => go(index + 1)} className={round} style={{ opacity: index === siblings.length - 1 ? 0.3 : 1 }}><Icon sf="chevron.right" md="chevron_right" size={15} color={brand.nightInk} /></Pressable>
          </View>
        ) : null}
        <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? "Remove from saved" : "Save this plot"} onPress={() => { tick(); toggleSaved(current.id); }} className={round} style={pill}>
          <Icon sf={isSaved ? "bookmark.fill" : "bookmark"} md="bookmark" size={19} color={isSaved ? brand.sageOnNight : brand.nightInk} /></Pressable>
      </View>

      <View className="absolute inset-x-0 bottom-0 px-margin pt-item" style={{ paddingBottom: insets.bottom + 16, backgroundColor: brand.night, borderTopWidth: hairline, borderTopColor: brand.nightLine }}>
        <View className="flex-row gap-stack" style={{ width: "100%", maxWidth: READABLE_WIDTH - 40, alignSelf: "center" }}>
          <Pressable accessibilityRole="button" accessibilityLabel={current.hold?.mine ? "Change your hold" : "Hold this plot or book a showing"} disabled={taken} onPress={() => router.push({ pathname: "/hold/[id]", params: { id: current.id } })}
            className="min-h-[56px] flex-1 flex-row items-center justify-center gap-stack rounded-[18px] active:opacity-80" style={{ backgroundColor: brand.nightCard, opacity: taken ? 0.4 : 1 }}>
            <Icon sf={current.hold ? "lock.fill" : "lock"} md="lock" size={17} color={brand.nightInk} /><Text className="text-[16px] font-semibold" style={ink}>{current.underAgreement ? "Sale pending" : current.hold?.mine ? "Change hold" : current.hold ? "On hold" : "Hold · showing"}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={mine ? "Open your purchase agreement for this plot" : "Start the purchase agreement"} disabled={!mine && (taken || none)} onPress={() => router.push({ pathname: "/agreement/[id]", params: mine ? { id: current.id, agreement: mine.id } : { id: current.id, ...(chosen ?? {}) } })}
            className="min-h-[56px] flex-1 flex-row items-center justify-center gap-stack rounded-[18px] active:opacity-80" style={{ backgroundColor: brand.nightInk, opacity: !mine && (taken || none) ? 0.4 : 1 }}>
            <Icon sf={mine ? "doc.text.fill" : "doc.text"} md="description" size={17} color={brand.night} /><Text numberOfLines={1} className="text-[16px] font-semibold" style={{ color: brand.night }}>{mine ? "Open agreement" : "Agreement"}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return <View className="flex-1 py-item pr-stack"><Text className="text-[12px]" style={soft}>{label}</Text><Text className="mt-[2px] text-[15px] font-semibold leading-[20px]" style={ink}>{value}</Text></View>;
}

function PlotPage({ listing: l, width, height, onChoice }: { listing: Listing; width: number; height: number; onChoice: (plot: string, params: SpaceChoice["params"]) => void }) {
  const insets = useSafeAreaInsets();
  const { cemetery } = useStore();
  const choice = useSpaceChoice(l);
  const cem = cemetery(l.cemeteryId);
  const n = choice.n;
  const reported = useRef("");
  const key = `${choice.params.spaces}|${choice.params.picked}`;
  if (reported.current !== key) { reported.current = key; queueMicrotask(() => onChoice(l.id, choice.params)); }
  const total = totalFor(l, n);
  const retailTotal = l.retailPerSpace && n ? l.retailPerSpace * n : null;
  const saves = retailTotal && total && retailTotal > total ? retailTotal - total : null;
  const photo = cem?.photos[0];
  const column = Math.min(width, READABLE_WIDTH);
  const hero = photo ? Math.round(Math.min(height * 0.4, column * 0.95)) : insets.top + 150;
  const line = { borderTopWidth: hairline, borderTopColor: brand.nightLine };
  const card = { backgroundColor: brand.nightCard };

  return (
    <ScrollView style={{ width, height }} nestedScrollEnabled showsVerticalScrollIndicator={false} contentContainerStyle={{ width: column, alignSelf: "center", paddingBottom: insets.bottom + BAR + 28 }}>
      <View style={{ height: hero }}>
        {photo ? <><Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={photo.caption} transition={150} />
          <LinearGradient colors={["rgba(23,19,16,0.35)", "rgba(23,19,16,0)", brand.night]} locations={[0, 0.3, 1]} style={StyleSheet.absoluteFill} /></>
          : <View style={{ paddingTop: insets.top + 60 }}><Plaque name={l.cemetery} city={l.city} height={90} /></View>}
      </View>

      <View className="px-margin" style={{ marginTop: photo ? -56 : 12 }}>
        <View className="flex-row flex-wrap items-center gap-stack">
          <View accessible accessibilityLabel={kindName(l)} className="flex-row items-center gap-[6px] rounded-full py-[3px] pl-[4px] pr-[11px]" style={card}>
            <View className="h-[26px] w-[26px] items-center justify-center rounded-full" style={{ backgroundColor: brand.nightInk }}><KindIcon listing={l} size={20} /></View>
            <Text className="text-[13px] font-semibold" style={ink}>{kindName(l)}</Text>
          </View>
          {l.hold || l.underAgreement ? <Ready listing={l} night full /> : null}
          <Ready listing={{ availability: l.availability, hold: null, underAgreement: false }} night full />
        </View>
        <Text className="mt-item" style={[ink, { fontFamily: serif, fontSize: Math.min(44, Math.round(column / 8.6)), lineHeight: Math.min(50, Math.round(column / 7.6)) }]}>{gardenName(l)}</Text>
        <Text className="mt-stack text-[16px] leading-[22px]" style={soft}>{l.cemetery}{"\n"}{cem?.address || l.city}</Text>
      </View>

      <View className="mx-margin mt-margin rounded-card p-inset" style={card}>
        <View className="flex-row items-center gap-inline"><Icon sf="mappin.and.ellipse" md="location_on" size={13} color={brand.sageOnNight} /><Text className="text-[12px] font-semibold tracking-[1.3px]" style={{ color: brand.sageOnNight }}>EXACT LOCATION</Text></View>
        <Text selectable className="mt-stack text-[18px] font-semibold leading-[25px]" style={ink}>{l.location || [l.garden, l.section].filter(Boolean).join(" · ") || "Not on the record yet. Call the office before quoting it."}</Text>
        <View className="mt-item flex-row" style={line}>
          <Fact label="Reference" value={l.ref} />
          <Fact label="On the record" value={spacesLine(l)} />
          <Fact label="Paperwork" value={l.availability === "Ready now" ? "Complete" : l.availability} />
        </View>
      </View>

      <View className="mx-margin mt-margin">
        <View className="flex-row items-end justify-between gap-item">
          <View className="flex-1"><Text className="text-[14px]" style={soft}>{l.spaces > 1 && n ? `Buyer price · ${choice.phrase.toLowerCase()}` : "Buyer price"}</Text>
            <Text style={[ink, { fontSize: 44, lineHeight: 50, fontWeight: "700", letterSpacing: -1, fontVariant: ["tabular-nums"] }]}>{n ? money(total) : "—"}</Text></View>
          {retailTotal ? <View className="items-end pb-[6px]"><Text className="text-[13px]" style={soft}>From the cemetery</Text>
            <Text className="text-[19px] font-semibold" style={[soft, { textDecorationLine: "line-through", fontVariant: ["tabular-nums"] }]}>{money(retailTotal)}</Text></View> : null}
        </View>
        <Text className="mt-inline text-[14px] leading-[20px]" style={{ color: brand.sageOnNight }}>{saves ? `${money(saves)} below the cemetery's own price.` : "The cemetery's transfer fee is included once."}</Text>
        {n && total != null && l.transferFee ? (
          <View className="mt-item" style={line}>
            <View className="flex-row items-center justify-between py-[10px]"><Text className="text-[15px]" style={soft}>{n > 1 ? `${n} spaces` : "The space"}</Text><Text className="text-[16px] font-semibold" style={[ink, { fontVariant: ["tabular-nums"] }]}>{money(total - l.transferFee)}</Text></View>
            <View className="flex-row items-center justify-between py-[10px]" style={line}><Text className="text-[15px]" style={soft}>Cemetery transfer fee, once</Text><Text className="text-[16px] font-semibold" style={[ink, { fontVariant: ["tabular-nums"] }]}>{money(l.transferFee)}</Text></View>
          </View>
        ) : null}
        {l.spaces > 1 && l.allSpaces ? <Text className="mt-inline text-[14px]" style={soft}>{money(l.perSpace)} for one space · {money(l.allSpaces)} for all {l.spaces} together</Text> : null}
        {l.spaces > 1 ? <View className="mt-margin pt-margin" style={line}><SpacePicker listing={l} choice={choice} night /></View> : null}
      </View>

      {l.hold || l.underAgreement ? (
        <View className="mx-margin mt-margin flex-row items-center gap-item rounded-control p-item" style={card}>
          <Icon sf="lock.fill" md="lock" size={16} color={brand.nightInk} />
          <Text className="flex-1 text-[15px] leading-[21px]" style={ink}>{l.underAgreement ? "A buyer has signed for this plot and payment is awaited. It cannot be held or sold again."
            : `${l.hold!.mine ? "You are" : `${l.hold!.by} is`} holding this${l.hold!.buyer ? ` for ${l.hold!.buyer}` : ""}. ${timeLeft(l.hold!.until)} left, until ${untilLabel(l.hold!.until)}.`}</Text>
        </View>
      ) : null}

      {hasSectionMap(cem) ? (
        <View className="mx-margin mt-margin">
          <Text className="pb-stack text-[12px] font-semibold tracking-[1.3px]" style={soft}>WHERE IT IS IN THE GROUNDS</Text>
          <SectionMapCard cemetery={cem} section={l.mapSection} night />
        </View>
      ) : cem?.mapUrl ? (
        <View className="mx-margin mt-margin">
          <Text className="pb-stack text-[12px] font-semibold tracking-[1.3px]" style={soft}>CEMETERY MAP</Text>
          <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Open the ${l.cemetery} map and photographs`} onPress={() => router.push({ pathname: "/cemetery/[id]", params: { id: cem.id } })} className="overflow-hidden rounded-card active:opacity-85" style={{ backgroundColor: brand.nightInk }}>
            <Image source={{ uri: cem.mapUrl }} style={{ width: "100%", aspectRatio: 1.4 }} contentFit="contain" transition={150} />
          </Pressable>
        </View>
      ) : cem?.streetMapUrl ? (
        <View className="mx-margin mt-margin">
          <Text className="pb-stack text-[12px] font-semibold tracking-[1.3px]" style={soft}>WHERE THE CEMETERY IS</Text>
          <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Open ${l.cemetery}, its address and directions`} onPress={() => router.push({ pathname: "/cemetery/[id]", params: { id: cem.id } })} className="overflow-hidden rounded-card active:opacity-85">
            <PlaceMap uri={cem.streetMapUrl} height={200} label={`Street map showing ${l.cemetery}`} />
          </Pressable>
        </View>
      ) : null}

      <View className="mx-margin mt-margin" style={line}>
        {cem ? <Row sf="building.columns" md="account_balance" title="Full map, photographs and directions" detail={cem.name} onPress={() => router.push({ pathname: "/cemetery/[id]", params: { id: cem.id } })} /> : null}
        <Row sf="bubble.left" md="chat" title="Ask the assistant about this plot" detail="Similar plots nearby, what the cemetery charges, anything else" onPress={() => askAssistant(`Tell me about ${l.ref} at ${l.cemetery} and anything similar nearby`)} />
      </View>
      <View className="mx-margin mt-item"><CallButtons night /></View>
    </ScrollView>
  );
}

function Row({ sf, md, title, detail, onPress }: { sf: Parameters<typeof Icon>[0]["sf"]; md: Parameters<typeof Icon>[0]["md"]; title: string; detail: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="min-h-[64px] flex-row items-center gap-item py-item active:opacity-70" style={{ borderBottomWidth: hairline, borderBottomColor: brand.nightLine }}>
      <Icon sf={sf} md={md} size={20} color={brand.sageOnNight} />
      <View className="flex-1"><Text className="text-[16px] font-semibold" style={ink}>{title}</Text><Text numberOfLines={1} className="text-[13px]" style={soft}>{detail}</Text></View>
      <Icon sf="chevron.right" md="chevron_right" size={14} color={brand.nightMuted} />
    </Pressable>
  );
}
