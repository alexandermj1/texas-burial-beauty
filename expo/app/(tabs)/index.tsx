import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { AgreementCard } from "@/components/app/AgreementCard";
import { CallButtons } from "@/components/app/CallButtons";
import { Composer, COMPOSER_HEIGHT } from "@/components/app/Composer";
import { HoldCard } from "@/components/app/HoldCard";
import { Icon } from "@/components/app/Icon";
import { Action, Failed, Label, Skeleton, StatusShade } from "@/components/app/parts";
import { Plaque } from "@/components/app/Plaque";
import { askAssistant } from "@/lib/assistant";
import { dayPart } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { READABLE_WIDTH, readable } from "@/lib/layout";
import { useTabEdges } from "@/lib/screen";
import { type Cemetery, useStore } from "@/lib/store";
import { brand, hairline, serif, serifItalic, useAppColorScheme, useThemeColors } from "@/lib/theme";

type Shortcut = { label: string; sf: SFSymbol; md: AndroidSymbol; go: () => void };
const ask = (q: string) => askAssistant(q);
const browse = (intent?: string) => router.push({ pathname: "/browse", params: intent ? { intent } : {} });
const openCemetery = (id: string) => router.push({ pathname: "/cemetery/[id]", params: { id } });

// The cemetery families ask for most comes first; the rest follow by how much we have at each.
const LEAD_CEMETERY = /sparkman/i;
const short = (name: string) => name.replace(/ (Memorial Park|Cemetery|Memorial Gardens|Funeral Home.*)$/i, "");

const shortcuts: Shortcut[] = [
  { label: "Price sheet", sf: "list.bullet", md: "list", go: () => browse() },
  { label: "How to sell", sf: "questionmark.circle", md: "help", go: () => ask("How do I sell a plot?") },
  { label: "Hold a plot", sf: "lock", md: "lock", go: () => browse("hold") },
  { label: "Agreement", sf: "doc.text", md: "description", go: () => browse("agreement") },
  { label: "My work", sf: "tray.full", md: "inbox", go: () => router.navigate("/deals") },
  { label: "Near me", sf: "location", md: "near_me", go: () => ask("What do we have near me?") },
];

export default function AskDesk() {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const edges = useTabEdges();
  const { width: screen } = useWindowDimensions();
  const column = Math.min(screen, READABLE_WIDTH) - 40;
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
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={[readable, { paddingTop: edges.top + 12, paddingBottom: edges.pinned + COMPOSER_HEIGHT + 40 }]}>
        <View className="px-margin">
          <View className="flex-row items-center gap-stack">
            <Image source={require("../../assets/hibiscus.png")} style={{ width: 28, height: 28 }} contentFit="contain" />
            <Text className="flex-1 text-[12px] font-semibold tracking-[1.8px] text-muted-foreground">TEXAS CEMETERY BROKERS</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Your account and the office" onPress={() => router.navigate("/office")} className="h-[44px] w-[44px] items-center justify-center rounded-full bg-card active:opacity-70" style={{ borderWidth: hairline, borderColor: c.border }}>
              <Text className="text-[15px] font-semibold text-foreground">{first.slice(0, 1).toUpperCase() || "·"}</Text>
            </Pressable>
          </View>
          <Text className="mt-margin text-foreground" style={{ fontFamily: serif, fontSize: 34, lineHeight: 38 }}>Good {dayPart()},{" "}
            <Text style={{ fontFamily: serifItalic, color: dark ? brand.hibiscusDark : brand.hibiscus }}>{first || "there"}.</Text>
          </Text>
        </View>

        {loading && !sheet ? <View className="mt-margin gap-item px-margin"><Skeleton className="h-[260px] rounded-[24px]" /><Skeleton className="h-[48px]" /></View>
          : failed && !sheet ? <Failed what="Today's sheet did not load." onRetry={() => void refresh()} /> : null}

        {stocked.length ? <Cemeteries cemeteries={stocked.slice(0, 12)} column={column} /> : null}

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
              <Pressable key={s.label} accessibilityRole="button" onPress={s.go} className="min-h-[56px] flex-row items-center gap-stack rounded-control bg-card px-item active:opacity-70"
                style={{ width: (column - 8) / 2, borderWidth: hairline, borderColor: c.border }}>
                <View className="h-[32px] w-[32px] items-center justify-center rounded-full bg-primary/15"><Icon sf={s.sf} md={s.md} size={16} color={c.primary} /></View>
                <Text numberOfLines={1} className="flex-1 text-[15px] font-semibold text-foreground">{s.label}</Text>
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
      </ScrollView>
      <StatusShade />

      <LinearGradient pointerEvents="box-none" colors={[dark ? "rgba(23,19,16,0)" : "rgba(250,247,241,0)", c.background]} locations={[0, 0.45]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 36, paddingBottom: edges.pinned + 8 }}>
        <View style={readable}><Composer placeholder="Ask about any plot or cemetery" onSend={ask} /></View>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

/** The cemeteries we have plots at, one photograph each, to swipe through. The buttons beneath act on the one in view. */
function Cemeteries({ cemeteries, column }: { cemeteries: Cemetery[]; column: number }) {
  const c = useThemeColors();
  const [at, setAt] = useState(0);
  const several = cemeteries.length > 1;
  // The next cemetery shows at the edge, so it is plain there is more to swipe to.
  const width = several ? column - 28 : column, gap = 12, height = Math.round(Math.min(width * 0.86, 330));
  const current = cemeteries[Math.min(at, cemeteries.length - 1)]!;
  return (
    <View className="mt-margin">
      <FlatList horizontal data={cemeteries} keyExtractor={x => x.id} showsHorizontalScrollIndicator={false} snapToInterval={width + gap} decelerationRate="fast" scrollEventThrottle={32}
        contentContainerStyle={{ paddingHorizontal: 20, gap }} getItemLayout={(_, i) => ({ length: width + gap, offset: (width + gap) * i, index: i })}
        onScroll={e => { const i = Math.max(0, Math.min(cemeteries.length - 1, Math.round(e.nativeEvent.contentOffset.x / (width + gap)))); if (i !== at) { setAt(i); tick(); } }}
        renderItem={({ item }) => {
          const photo = item.photos[0];
          return (
            <Pressable accessibilityRole="button" accessibilityLabel={`${item.name}, ${item.city}. ${item.listingCount} ${item.listingCount === 1 ? "plot" : "plots"}`} onPress={() => openCemetery(item.id)}
              className="overflow-hidden rounded-[24px] active:opacity-90" style={{ width, height, boxShadow: brand.softShadow }}>
              {photo ? <Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : <View style={StyleSheet.absoluteFill}><Plaque name={item.name} city={item.city} height={height} /></View>}
              {photo ? <LinearGradient colors={brand.photoFade} locations={[0.35, 1]} style={StyleSheet.absoluteFill} /> : null}
              <View className="absolute right-inset top-inset rounded-full px-item py-[5px]" style={{ backgroundColor: brand.scrim }}>
                <Text className="text-[13px] font-semibold" style={{ color: brand.nightInk }}>{item.listingCount} {item.listingCount === 1 ? "plot" : "plots"}</Text>
              </View>
              {photo ? (
                <View className="absolute inset-x-0 bottom-0 p-inset">
                  <Text numberOfLines={2} style={{ fontFamily: serif, fontSize: 28, lineHeight: 32, color: brand.nightInk }}>{short(item.name)}</Text>
                  <Text numberOfLines={1} className="mt-[2px] text-[14px]" style={{ color: brand.nightMuted }}>{item.city}, Texas</Text>
                </View>
              ) : null}
            </Pressable>
          );
        }} />
      {several ? (
        <View accessible accessibilityLabel={`Cemetery ${at + 1} of ${cemeteries.length}`} className="mt-item flex-row items-center justify-center gap-[6px]">
          {cemeteries.map((x, i) => <View key={x.id} className="rounded-full" style={{ width: i === at ? 18 : 6, height: 6, backgroundColor: i === at ? c.primary : c.border }} />)}
        </View>
      ) : null}
      <View className="mt-item gap-stack px-margin">
        <Action kind="primary" label={`See the plots at ${short(current.name)}`} onPress={() => router.navigate({ pathname: "/browse", params: { at: current.id, n: String(Date.now()) } })} />
        <Action sf="list.bullet" md="list" label="See all plots" onPress={() => router.navigate({ pathname: "/browse", params: { at: "all", n: String(Date.now()) } })} />
      </View>
    </View>
  );
}

function Heading({ title, action, onPress }: { title: string; action?: string | undefined; onPress?: () => void }) {
  return (
    <View className="min-h-[28px] flex-row items-center justify-between">
      <Text className="text-[20px] font-bold text-foreground" style={{ letterSpacing: -0.2 }}>{title}</Text>
      {action && onPress ? <Text accessibilityRole="button" onPress={onPress} className="py-inline text-[15px] font-semibold text-primary">{action}</Text> : null}
    </View>
  );
}
