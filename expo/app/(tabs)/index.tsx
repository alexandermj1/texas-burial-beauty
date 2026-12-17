import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { AgreementOutline } from "@/components/app/AgreementOutline";
import { Composer, COMPOSER_HEIGHT } from "@/components/app/Composer";
import { HoldCard } from "@/components/app/HoldCard";
import { Icon } from "@/components/app/Icon";
import { Failed, Label, Skeleton } from "@/components/app/parts";
import { Plaque } from "@/components/app/Plaque";
import { dayPart, money, statusLabel } from "@/lib/format";
import { READABLE_WIDTH, readable } from "@/lib/layout";
import { useTabEdges } from "@/lib/screen";
import { type Cemetery, useStore } from "@/lib/store";
import { brand, hairline, serif, serifItalic, useAppColorScheme, useThemeColors } from "@/lib/theme";

type Shortcut = { label: string; sf: SFSymbol; md: AndroidSymbol; go: () => void };
const ask = (q: string) => router.push({ pathname: "/chat", params: { q } });
const browse = (intent?: string) => router.push({ pathname: "/browse", params: intent ? { intent } : {} });
const openCemetery = (id: string) => router.push({ pathname: "/cemetery/[id]", params: { id } });

// The cemetery families ask for most leads the desk. Owner's choice for now; it falls back to whichever has the most plots.
const LEAD_CEMETERY = /sparkman/i;

const shortcuts: Shortcut[] = [
  { label: "Price sheet", sf: "list.bullet", md: "list", go: () => browse() },
  { label: "Near me", sf: "location", md: "near_me", go: () => ask("What do we have near me?") },
  { label: "Hold a plot", sf: "lock", md: "lock", go: () => browse("hold") },
  { label: "Agreement", sf: "doc.text", md: "description", go: () => browse("agreement") },
  { label: "My work", sf: "tray.full", md: "inbox", go: () => router.push("/deals") },
  { label: "Ask the office", sf: "building.2", md: "apartment", go: () => router.push("/office") },
];

export default function AskDesk() {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const edges = useTabEdges();
  const { width: screen } = useWindowDimensions();
  const column = Math.min(screen, READABLE_WIDTH) - 40;
  const { sheet, loading, failed, refresh, chat, deals } = useStore();
  const first = sheet?.me.name.split(/\s+/)[0] ?? "";
  const stocked = sheet?.cemeteries.filter(x => x.listingCount > 0) ?? [];
  const lead = stocked.find(x => LEAD_CEMETERY.test(x.name)) ?? stocked[0];
  const others = stocked.filter(x => x.id !== lead?.id).slice(0, 8);
  const holds = sheet?.listings.filter(l => l.hold?.mine) ?? [];
  const draft = deals?.agreements.find(a => a.status === "draft");
  const lastQuestion = [...chat].reverse().find(m => m.role === "user");
  const ready = sheet?.listings.filter(l => l.availability === "Ready now").length ?? 0;
  const single = sheet?.listings.find(l => l.cemeteryId === lead?.id && l.spaces === 1);
  const short = (name: string) => name.replace(/ (Memorial Park|Cemetery|Memorial Gardens)$/i, "");
  const examples = lead ? [
    `Single plots at ${short(lead.name)} ready now`,
    others[0] ? `Two side by side at ${short(lead.name)} or ${short(others[0].name)}` : null,
    `What does the cemetery charge at ${short(lead.name)}?`,
    single ? `Start a purchase agreement for ${single.ref}` : null,
  ].filter((x): x is string => !!x) : [];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={[readable, { paddingTop: edges.top + 12, paddingBottom: edges.pinned + COMPOSER_HEIGHT + 40 }]}>
        <View className="px-margin">
          <View className="flex-row items-center gap-stack">
            <Image source={require("../../assets/hibiscus.png")} style={{ width: 28, height: 28 }} contentFit="contain" />
            <Text className="flex-1 text-[12px] font-semibold tracking-[1.8px] text-muted-foreground">TEXAS CEMETERY BROKERS</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Your account and the office" onPress={() => router.push("/office")} className="h-[44px] w-[44px] items-center justify-center rounded-full bg-card active:opacity-70" style={{ borderWidth: hairline, borderColor: c.border }}>
              <Text className="text-[15px] font-semibold text-foreground">{first.slice(0, 1).toUpperCase() || "·"}</Text>
            </Pressable>
          </View>
          <Text className="mt-margin text-foreground" style={{ fontFamily: serif, fontSize: 34, lineHeight: 38 }}>Good {dayPart()},{" "}
            <Text style={{ fontFamily: serifItalic, color: dark ? brand.hibiscusDark : brand.hibiscus }}>{first || "there"}.</Text>
          </Text>
          {sheet ? <Label className="mt-inline text-[15px]">{sheet.listings.length} listings at {stocked.length} cemeteries today · {ready} ready now</Label> : null}
        </View>

        {loading && !sheet ? <View className="mt-margin gap-item px-margin"><Skeleton className="h-[240px] rounded-card" /><Skeleton className="h-[92px] rounded-card" /></View>
          : failed && !sheet ? <Failed what="Today's sheet did not load." onRetry={() => void refresh()} /> : null}

        {lead ? <Lead cemetery={lead} width={column} /> : null}

        {others.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-item" contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
            {others.map(x => (
              <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`${x.name}, ${x.listingCount} listings`} onPress={() => openCemetery(x.id)} className="w-[132px] active:opacity-80">
                <View className="overflow-hidden rounded-[16px]">{x.photos[0] ? <Image source={{ uri: x.photos[0].url }} style={{ width: 132, height: 96 }} contentFit="cover" transition={150} /> : <Plaque name={x.name} height={96} width={132} />}</View>
                <Text numberOfLines={1} className="mt-stack text-[14px] font-semibold text-foreground">{x.name.replace(/ (Memorial Park|Cemetery|Memorial Gardens|Funeral Home.*)$/i, "")}</Text>
                <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{x.listingCount} · from {money(x.fromPrice)}</Text>
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" onPress={() => browse()} className="h-[96px] w-[96px] items-center justify-center gap-inline rounded-[16px] bg-secondary active:opacity-70">
              <Icon sf="arrow.right" md="arrow_forward" size={18} color={c.foreground} /><Text className="text-[13px] font-semibold text-foreground">All {stocked.length}</Text>
            </Pressable>
          </ScrollView>
        ) : null}

        {holds.length || draft ? (
          <View className="mt-group gap-item px-margin">
            <Heading title="In progress" action={holds.length + (deals?.agreements.length ?? 0) > 1 ? "See all" : undefined} onPress={() => router.push("/deals")} />
            {holds.slice(0, 2).map(l => <HoldCard key={l.id} listing={l} />)}
          </View>
        ) : null}
        {draft ? (
          <View className="mt-item">
            <AgreementOutline title={draft.garden || draft.cemetery} cemetery={`${draft.cemetery}${draft.ref ? ` · ${draft.ref}` : ""}`} buyer={draft.buyerName} property={draft.description || `${draft.spaces} ${draft.spaces === 1 ? "space" : "spaces"}`}
              transferFee={draft.transferFee} total={draft.total} status={statusLabel[draft.status] ?? "In progress"} drafted missing="Not sent yet. Open it to email the buyer or sign on this phone."
              onPress={() => router.push({ pathname: "/agreement/[id]", params: { id: draft.listingId, agreement: draft.id } })} />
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
                <Pressable accessibilityRole="button" onPress={() => router.push("/chat")} className="min-h-[56px] flex-row items-center gap-item py-item active:opacity-60">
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
      </ScrollView>

      <LinearGradient pointerEvents="box-none" colors={[dark ? "rgba(23,19,16,0)" : "rgba(250,247,241,0)", c.background]} locations={[0, 0.45]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 36, paddingBottom: edges.pinned + 8 }}>
        <View style={readable}><Composer placeholder="Ask about any plot or cemetery" onSend={ask} /></View>
      </LinearGradient>
    </KeyboardAvoidingView>
  );

}

function Lead({ cemetery, width }: { cemetery: Cemetery; width: number }) {
  const { sheet } = useStore();
    const photo = cemetery.photos[0];
    const here = sheet?.listings.filter(l => l.cemeteryId === cemetery.id) ?? [];
    const readyHere = here.filter(l => l.availability === "Ready now").length;
    const cheapest = here[0];
    return (
      <View className="mt-margin px-margin">
        <Pressable accessibilityRole="button" accessibilityLabel={`${cemetery.name}, ${cemetery.listingCount} listings from ${money(cemetery.fromPrice)}`} onPress={() => openCemetery(cemetery.id)}
          className="overflow-hidden rounded-[24px] active:opacity-90" style={{ height: Math.round(width * 0.78), boxShadow: brand.shadow }}>
          {photo ? <Image source={{ uri: photo.url }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : <View style={StyleSheet.absoluteFill}><Plaque name={cemetery.name} city={cemetery.city} height={Math.round(width * 0.78)} /></View>}
          {photo ? <LinearGradient colors={brand.photoFade} locations={[0.3, 1]} style={StyleSheet.absoluteFill} /> : null}
          <View className="absolute left-inset top-inset rounded-full px-item py-[5px]" style={{ backgroundColor: brand.scrim }}>
            <Text className="text-[11px] font-semibold tracking-[1.2px]" style={{ color: brand.nightInk }}>MOST ASKED FOR</Text>
          </View>
          {photo ? (
            <View className="absolute inset-x-0 bottom-0 p-inset">
              <Text style={{ fontFamily: serif, fontSize: 30, lineHeight: 34, color: brand.nightInk }}>{cemetery.name.replace(/ Memorial Park$/i, "")}</Text>
              <Text className="mt-[2px] text-[14px]" style={{ color: brand.nightMuted }}>{cemetery.address || `${cemetery.city}, Texas`}</Text>
            </View>
          ) : null}
        </Pressable>
        <View className="mt-item flex-row gap-stack">
          <Stat value={String(cemetery.listingCount)} label={cemetery.listingCount === 1 ? "listing" : "listings"} onPress={() => openCemetery(cemetery.id)} />
          <Stat value={String(readyHere)} label="ready now" onPress={() => ask(`What is ready now at ${cemetery.name}?`)} />
          <Stat value={money(cemetery.fromPrice)} label="from, per space" onPress={() => (cheapest ? router.push({ pathname: "/plot/[id]", params: { id: cheapest.id } }) : openCemetery(cemetery.id))} />
        </View>
      </View>
    );
  }

function Stat({ value, label, onPress }: { value: string; label: string; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${value} ${label}`} onPress={onPress} className="min-h-[64px] flex-1 justify-center rounded-control bg-card px-item py-stack active:opacity-70" style={{ borderWidth: hairline, borderColor: c.border }}>
      <Text numberOfLines={1} className="text-[20px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"], letterSpacing: -0.3 }}>{value}</Text>
      <Text numberOfLines={1} className="text-[12px] text-muted-foreground">{label}</Text>
    </Pressable>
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
