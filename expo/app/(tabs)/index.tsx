import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from "react-native";
import Animated, { type AnimatedStyle, Extrapolation, interpolate, useAnimatedRef, useAnimatedStyle, useReducedMotion, useScrollOffset } from "react-native-reanimated";

import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AgreementCard } from "@/components/app/AgreementCard";
import { CallButtons } from "@/components/app/CallButtons";
import { HoldCard } from "@/components/app/HoldCard";
import { Icon } from "@/components/app/Icon";
import { Failed, Label, Skeleton, StatusShade } from "@/components/app/parts";
import { askAssistant } from "@/lib/assistant";
import { dayPart, money } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { READABLE_WIDTH, readable } from "@/lib/layout";
import { useTabEdges } from "@/lib/screen";
import { type Cemetery, useStore } from "@/lib/store";
import { brand, hairline, serif, serifItalic, useAppColorScheme, useThemeColors } from "@/lib/theme";

type Shortcut = { label: string; art: number; go: () => void };
const ask = (q: string) => askAssistant(q);
const browse = (intent?: string) => router.push({ pathname: "/browse", params: intent ? { intent } : {} });
const openCemetery = (id: string) => router.push({ pathname: "/cemetery/[id]", params: { id } });

// The cemetery families ask for most comes first; the rest follow by how much we have at each.
const LEAD_CEMETERY = /restland/i;
const short = (name: string) => name.replace(/ (Memorial Park|Cemetery|Memorial Gardens|Funeral Home.*)$/i, "");

const allPlots = () => router.navigate({ pathname: "/browse", params: { at: "all", n: String(Date.now()) } });
// Drawn for us in the same hand as the headstone, crypt and niche pictures on the plots.
const shortcuts: Shortcut[] = [
  { label: "Price sheet", art: require("../../assets/shortcuts/sheet.png"), go: allPlots },
  { label: "How to sell", art: require("../../assets/shortcuts/sell.png"), go: () => ask("How do I sell a plot?") },
  { label: "Hold a plot", art: require("../../assets/shortcuts/hold.png"), go: () => browse("hold") },
  { label: "Agreement", art: require("../../assets/shortcuts/agreement.png"), go: () => browse("agreement") },
  { label: "My work", art: require("../../assets/shortcuts/work.png"), go: () => router.navigate("/deals") },
  { label: "Near me", art: require("../../assets/shortcuts/near.png"), go: () => ask("What do we have near me?") },
];

export default function AskDesk() {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const edges = useTabEdges();
  // This tab turns off the tab bar's own top spacing so the photograph reaches the very top of the screen.
  const { top } = useSafeAreaInsets();
  const { width: screen, height: windowTall } = useWindowDimensions();
  const page = Math.min(screen, READABLE_WIDTH), column = page - 40;
  // The cemetery fills the whole first view; the desk waits beneath and rises over the photograph as you scroll.
  const [measured, setMeasured] = useState(0);
  const hero = Math.round(measured || windowTall);
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const y = useScrollOffset(scroller);
  const still = useReducedMotion();
  const docked = hero - top;
  // The photograph trails the scroll and dims; pulled down, it grows instead of showing a gap.
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: y.value < 0 ? y.value / 2 : still ? 0 : y.value * 0.38 }, { scale: interpolate(y.value, [-hero, 0], [2, 1], Extrapolation.CLAMP) }] }));
  const fade = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, hero * 0.45], [1, 0], Extrapolation.CLAMP) }));
  const dim = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, docked], [0, 0.6], Extrapolation.CLAMP) }));
  const sheetTop = useAnimatedStyle(() => { const r = interpolate(y.value, [docked - 90, docked], [28, 0], Extrapolation.CLAMP); return { borderTopLeftRadius: r, borderTopRightRadius: r }; });
  const shade = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [docked - 60, docked], [0, 0.96], Extrapolation.CLAMP) }));
  const { sheet, loading, failed, refresh, chat, deals } = useStore();
  const first = sheet?.me.name.split(/\s+/)[0] ?? "";
  const stocked = [...(sheet?.cemeteries.filter(x => x.listingCount > 0) ?? [])].sort((a, b) => Number(LEAD_CEMETERY.test(b.name)) - Number(LEAD_CEMETERY.test(a.name)) || b.listingCount - a.listingCount);
  const holds = sheet?.listings.filter(l => l.hold?.mine) ?? [];
  const mine = deals?.agreements.filter(a => a.mine && a.status !== "paid") ?? [];
  // An agreement for a plot you are holding shows inside that hold; the rest stand on their own.
  const loose = mine.filter(a => !holds.some(l => l.id === a.listingId));
  const lastQuestion = [...chat].reverse().find(m => m.role === "user");
  const lead = stocked[0];
  const examples = lead ? [`Single plots at ${short(lead.name)} ready now`, "Which plots are cheapest in Dallas?", `What does the cemetery charge at ${short(lead.name)}?`] : [];

  return (
    <View style={{ flex: 1 }} className="bg-background" onLayout={e => setMeasured(e.nativeEvent.layout.height)}>
      <Animated.ScrollView ref={scroller} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} scrollEventThrottle={16}
        snapToOffsets={stocked.length ? [0, docked] : undefined} snapToEnd={false} contentContainerStyle={readable}>
        {stocked.length ? <Cemeteries cemeteries={stocked.slice(0, 12)} width={page} height={hero} top={top} bottom={edges.pinned} first={first} lift={lift} fade={fade} dim={dim} />
          : (
            <View className="px-margin" style={{ paddingTop: top + 12 }}>
              <Text className="text-foreground" style={{ fontFamily: serif, fontSize: 34, lineHeight: 40 }}>Good {dayPart()},{" "}
                <Text style={{ fontFamily: serifItalic, color: dark ? brand.hibiscusDark : brand.hibiscus }}>{first || "there"}.</Text>
              </Text>
              {loading && !sheet ? <View className="mt-margin gap-item"><Skeleton className="h-[260px] rounded-[24px]" /><Skeleton className="h-[48px]" /></View>
                : failed && !sheet ? <Failed what="Today's sheet did not load." onRetry={() => void refresh()} /> : null}
            </View>
          )}

        <Animated.View style={[{ zIndex: 1, backgroundColor: c.background, paddingBottom: edges.pinned + 28 }, stocked.length ? { minHeight: docked } : null, stocked.length ? sheetTop : null]}>
        {holds.length || loose.length ? (
          <View className="mt-group gap-item px-margin">
            <Heading title="In progress" action="See all" onPress={() => router.navigate("/deals")} />
            {holds.slice(0, 3).map(l => <HoldCard key={l.id} listing={l} agreements={mine.filter(a => a.listingId === l.id)} />)}
            {loose.slice(0, 2).map(a => <AgreementCard key={a.id} agreement={a} />)}
          </View>
        ) : null}

        <View className="mt-group px-margin">
          <Heading title="Shortcuts" />
          <View className="mt-item flex-row flex-wrap gap-stack">
            {shortcuts.map(s => (
              <Pressable key={s.label} accessibilityRole="button" accessibilityLabel={s.label} onPress={s.go} className="min-h-[112px] items-center justify-center gap-stack rounded-card bg-card px-stack py-item active:opacity-70"
                style={{ width: (column - 16) / 3, borderWidth: hairline, borderColor: c.border }}>
                <Image source={s.art} style={{ width: 58, height: 58 }} contentFit="contain" />
                <Text numberOfLines={1} className="text-[14px] font-semibold text-foreground">{s.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {lastQuestion || examples.length ? (
          <View className="mt-group px-margin">
            <Heading title="Ask the assistant" />
            <View className="mt-item rounded-card bg-card px-inset" style={{ borderWidth: hairline, borderColor: c.border }}>
              {lastQuestion ? (
                <Pressable accessibilityRole="button" onPress={() => askAssistant()} className="min-h-[56px] flex-row items-center gap-item py-item active:opacity-60">
                  <Icon sf="arrow.uturn.left" md="reply" size={16} color={c.primary} />
                  <View className="flex-1"><Text numberOfLines={1} className="text-[16px] font-semibold text-foreground">{lastQuestion.text}</Text><Label>Continue your last conversation</Label></View>
                </Pressable>
              ) : null}
              {examples.map((q, i) => (
                <Pressable key={q} accessibilityRole="button" onPress={() => ask(q)} className="min-h-[52px] flex-row items-center gap-item py-item active:opacity-60"
                  style={i || lastQuestion ? { borderTopWidth: hairline, borderTopColor: c.border } : undefined}>
                  <Text className="flex-1 text-[16px] leading-[21px] text-foreground">{q}</Text>
                  <Icon sf="arrow.up.right" md="north_east" size={13} color={c.mutedForeground} />
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View className="mt-group px-margin">
          <Heading title="Need a hand?" />
          <View className="mt-item"><CallButtons /></View>
        </View>
        </Animated.View>
      </Animated.ScrollView>
      {!stocked.length ? <StatusShade /> : top ? <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, left: 0, right: 0, height: top, backgroundColor: c.background }, shade]} /> : null}
    </View>
  );
}

/**
 * The cemeteries we have plots at, one to a page: a swipe turns the whole page to the next cemetery and settles there,
 * never half on one and half on the next. Each page carries its own name, count and way in, so they travel with the photograph.
 */
type Moving = AnimatedStyle<ViewStyle>;
function Cemeteries({ cemeteries, width, height, top, bottom, first, lift, fade, dim }: { cemeteries: Cemetery[]; width: number; height: number; top: number; bottom: number; first: string; lift: Moving; fade: Moving; dim: Moving }) {
  const [at, setAt] = useState(0);
  const several = cemeteries.length > 1;
  return (
    <Animated.View style={[{ height }, lift]}>
      <FlatList horizontal pagingEnabled data={cemeteries} keyExtractor={x => x.id} showsHorizontalScrollIndicator={false} bounces={false} decelerationRate="fast" disableIntervalMomentum scrollEventThrottle={32}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })} initialNumToRender={2} windowSize={3}
        onScroll={e => { const i = Math.max(0, Math.min(cemeteries.length - 1, Math.round(e.nativeEvent.contentOffset.x / width))); if (i !== at) { setAt(i); tick(); } }}
        renderItem={({ item }) => {
          const photo = item.photos[0];
          const plots = `${item.listingCount} ${item.listingCount === 1 ? "plot" : "plots"}`;
          return (
            <View style={{ width, height }}>
              <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${item.city}. ${plots}. Open the cemetery`} onPress={() => openCemetery(item.id)} style={StyleSheet.absoluteFill}>
                {photo ? <Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : <LinearGradient colors={brand.plaque} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
                <LinearGradient colors={HERO_TOP} style={{ position: "absolute", left: 0, right: 0, top: 0, height: top + 110 }} />
                <LinearGradient colors={HERO_FADE} locations={[0, 0.45, 1]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: Math.round(height * 0.72) }} />
              </Pressable>
              <Animated.View pointerEvents="box-none" style={[EDGE, { bottom: 0 }, fade]}><View pointerEvents="box-none" className="px-margin" style={{ paddingBottom: bottom + (several ? 40 : 24) }}>
                <View pointerEvents="none">
                  <View className="flex-row items-center gap-[6px]">
                    <Icon sf="mappin.and.ellipse" md="location_on" size={14} color={brand.nightInk} />
                    <Text numberOfLines={1} className="flex-1 text-[12px] font-semibold uppercase" style={{ color: brand.nightInk, letterSpacing: 1.8 }}>{item.city}, TX</Text>
                  </View>
                  <Text numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} className="mt-stack" style={{ fontFamily: serif, fontSize: 42, lineHeight: 48, letterSpacing: -0.5, color: brand.nightInk }}>{short(item.name)}</Text>
                  <View className="mt-item flex-row items-baseline justify-between gap-item pt-item" style={{ borderTopWidth: hairline, borderTopColor: brand.nightMuted }}>
                    <Text className="text-[16px]" style={{ color: brand.nightInk }}>{plots}</Text>
                    {item.fromPrice != null ? <Text className="text-[16px]" style={{ color: brand.nightInk, fontVariant: ["tabular-nums"] }}>From <Text className="font-bold">{money(item.fromPrice)}</Text> a space</Text> : null}
                  </View>
                </View>
                <View className="mt-inset">
                  <Pressable accessibilityRole="button" accessibilityLabel={`See the plots at ${short(item.name)}`} onPress={() => router.navigate({ pathname: "/browse", params: { at: item.id, n: String(Date.now()) } })}
                    className="min-h-[52px] flex-row items-center justify-center gap-stack rounded-full px-[56px] active:opacity-80" style={{ backgroundColor: brand.nightInk }}>
                    <Icon sf="arrow.right" md="arrow_forward" size={16} color={brand.night} />
                    <Text className="text-[17px] font-semibold" style={{ color: brand.night }}>See the plots</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Map and directions for ${short(item.name)}`} onPress={() => openCemetery(item.id)}
                    className="absolute right-[4px] top-[4px] h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70" style={{ backgroundColor: brand.night }}>
                    <Icon sf="map" md="map" size={19} color={brand.nightInk} />
                  </Pressable>
                </View>
              </View></Animated.View>
            </View>
          );
        }} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: brand.night }, dim]} />
      <Animated.View pointerEvents="box-none" style={[EDGE, { top: top + 8 }, fade]}><View pointerEvents="box-none" className="flex-row items-center gap-stack px-margin">
        <Image source={require("../../assets/hibiscus.png")} style={{ width: 30, height: 30 }} contentFit="contain" />
        <Text numberOfLines={1} className="flex-1" style={{ fontFamily: serif, fontSize: 20, lineHeight: 26, color: brand.nightInk }}>Good {dayPart()}, <Text style={{ fontFamily: serifItalic }}>{first || "there"}</Text></Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Your account and the office" onPress={() => router.navigate("/office")} className="h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70" style={{ backgroundColor: brand.scrim, borderWidth: hairline, borderColor: brand.nightMuted }}>
          <Text className="text-[15px] font-semibold" style={{ color: brand.nightInk }}>{first.slice(0, 1).toUpperCase() || "·"}</Text>
        </Pressable>
      </View></Animated.View>
      {several ? (
        <Animated.View pointerEvents="none" style={[EDGE, { bottom: bottom + 16 }, fade]}><View accessible accessibilityLabel={`Cemetery ${at + 1} of ${cemeteries.length}`} className="flex-row items-center justify-center gap-[6px]">
          {cemeteries.map((x, i) => <View key={x.id} className="rounded-full" style={{ width: i === at ? 18 : 6, height: 6, backgroundColor: i === at ? brand.nightInk : brand.nightMuted, opacity: i === at ? 1 : 0.6 }} />)}
        </View></Animated.View>
      ) : null}
    </Animated.View>
  );
}

// Moving views take plain styles: class names do not reach a Reanimated view, so a plain view inside carries those.
const EDGE = { position: "absolute", left: 0, right: 0 } as const;
const HERO_TOP = ["rgba(23,19,16,0.55)", "rgba(23,19,16,0)"] as const;
const HERO_FADE = ["rgba(23,19,16,0)", "rgba(23,19,16,0.62)", "rgba(23,19,16,0.94)"] as const;

function Heading({ title, action, onPress }: { title: string; action?: string | undefined; onPress?: () => void }) {
  return (
    <View className="min-h-[28px] flex-row items-center justify-between">
      <Text className="text-[20px] font-bold text-foreground" style={{ letterSpacing: -0.2 }}>{title}</Text>
      {action && onPress ? <Text accessibilityRole="button" onPress={onPress} className="py-inline text-[15px] font-semibold text-primary">{action}</Text> : null}
    </View>
  );
}
