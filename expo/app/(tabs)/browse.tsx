import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, SectionList, StyleSheet, Text, TextInput, View } from "react-native";

import { Icon } from "@/components/app/Icon";
import { Action, Chip, Failed, Label, Serif, Skeleton } from "@/components/app/parts";
import { PlotRow } from "@/components/app/PlotCard";
import { MicButton, NO_RING, useDictation } from "@/components/app/Voice";
import { KindArt } from "@/components/app/KindIcon";
import { money } from "@/lib/format";
import { type Kind, KIND_NAMES, kindOf } from "@/lib/kinds";
import { readable } from "@/lib/layout";
import { useTabEdges } from "@/lib/screen";
import { type Cemetery, type Listing, useStore } from "@/lib/store";
import { brand, hairline, serif, useAppColorScheme, useThemeColors } from "@/lib/theme";

const AREAS = [{ code: "", label: "All Texas" }, { code: "DFW", label: "Dallas–Fort Worth" }, { code: "HOU", label: "Houston" }, { code: "AUS", label: "Austin" }, { code: "SAT", label: "San Antonio" }];
const INTENT: Record<string, string> = { hold: "Choose the plot to put on hold.", showing: "Choose the plot to show; it is held for the showing.", agreement: "Choose the plot for the purchase agreement." };
type Row = { key: string; cemetery?: Cemetery; listing?: Listing };

export default function Browse() {
  const c = useThemeColors();
  const edges = useTabEdges();
  const dark = useAppColorScheme() === "dark";
  const { intent, at, n } = useLocalSearchParams<{ intent?: string; at?: string; n?: string }>();
  const { sheet, loading, failed, refresh, wanted, setWanted, saved } = useStore();
  const [view, setView] = useState<"cemeteries" | "plots">("cemeteries");
  const [area, setArea] = useState("");
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  // Spoken searches drop the full stop the phone adds, so "Restland." still finds Restland.
  const voice = useDictation(said => setQuery(said.replace(/[.?!]+$/, "")));
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState<"" | "one" | "more">("");
  const [onlySaved, setOnlySaved] = useState(false);

  // Opened from a cemetery on the home screen: straight to the plots there.
  useEffect(() => { if (at) { setWanted(at === "all" ? [] : [at]); setView("plots"); setArea(""); setQuery(""); setReady(false); setSize(""); setOnlySaved(false); } }, [at, n]); // eslint-disable-line react-hooks/exhaustive-deps
  const q = query.trim().toLowerCase();
  const stocked = useMemo(() => (sheet?.cemeteries ?? []).filter(x => x.listingCount > 0 && (!area || x.regionCode === area) && (!q || `${x.name} ${x.city}`.toLowerCase().includes(q))), [sheet, area, q]);
  const chosen = (sheet?.cemeteries ?? []).filter(x => wanted.includes(x.id));
  const plots = useMemo(() => (sheet?.listings ?? []).filter(l =>
    (wanted.length ? wanted.includes(l.cemeteryId) : !area || l.regionCode === area) &&
    (!q || `${l.cemetery} ${l.city} ${l.garden} ${l.section} ${l.property} ${l.ref}`.toLowerCase().includes(q)) &&
    (!ready || l.availability === "Ready now") && (!size || (size === "one" ? l.spaces === 1 : l.spaces > 1)) && (!onlySaved || saved.includes(l.id))), [sheet, wanted, area, q, ready, size, onlySaved, saved]);

  const sections = useMemo(() => {
    if (view === "cemeteries") return [{ title: "", data: stocked.map<Row>(x => ({ key: x.id, cemetery: x })) }];
    const groups = new Map<string, Row[]>();
    for (const l of plots) groups.set(l.cemetery, [...(groups.get(l.cemetery) ?? []), { key: l.id, listing: l }]);
    return [...groups].map(([title, data]) => ({ title, data }));
  }, [view, stocked, plots]);

  // What kinds of property each cemetery has on the sheet, so its card can show them at a glance.
  const kindsAt = useMemo(() => {
    const at = new Map<string, Kind[]>();
    for (const l of sheet?.listings ?? []) { const k = kindOf(l.property, l.propertyType), had = at.get(l.cemeteryId) ?? []; if (!had.includes(k)) at.set(l.cemeteryId, [...had, k]); }
    return at;
  }, [sheet]);
  const toggle = (id: string) => setWanted(wanted.includes(id) ? wanted.filter(x => x !== id) : [...wanted, id]);
  const open = (l: Listing) => intent === "hold" || intent === "showing" ? router.push({ pathname: "/hold/[id]", params: { id: l.id } })
    : intent === "agreement" ? router.push({ pathname: "/agreement/[id]", params: { id: l.id } }) : router.push({ pathname: "/plot/[id]", params: { id: l.id } });
  const wantedCount = (sheet?.listings ?? []).filter(l => wanted.includes(l.cemeteryId)).length;

  const header = (
    <View style={readable} className="gap-item px-margin pb-item">
      <Text className="text-foreground" style={{ fontFamily: serif, fontSize: 34, lineHeight: 40 }}>Browse</Text>
      {intent && INTENT[intent] ? (
        <View className="flex-row items-center gap-stack rounded-control bg-primary/15 px-inset py-item">
          <Text className="flex-1 text-[15px] font-medium text-primary">{INTENT[intent]}</Text>
          <Text accessibilityRole="button" onPress={() => router.setParams({ intent: "" })} className="py-stack text-[15px] font-semibold text-primary">Cancel</Text>
        </View>
      ) : null}
      <View className="min-h-[50px] flex-row items-center gap-stack rounded-full bg-card pl-inset pr-[3px]" style={{ borderWidth: focused || voice.listening ? 1.5 : hairline, borderColor: focused || voice.listening ? c.primary : c.border, boxShadow: brand.softShadow }}>
        <Icon sf="magnifyingglass" md="search" size={18} color={focused ? c.primary : c.mutedForeground} />
        <TextInput value={query} onChangeText={setQuery} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} placeholder={voice.listening ? "Listening…" : "Cemetery, garden, city or code"} placeholderTextColor={c.mutedForeground}
          autoCorrect={false} autoComplete="off" spellCheck={false} autoCapitalize="none" returnKeyType="search" selectionColor={c.primary} cursorColor={c.primary} accessibilityLabel="Search the sheet" className="min-h-[44px] flex-1 text-[17px] text-foreground" style={NO_RING} />
        {query ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear the search" onPress={() => setQuery("")} className="h-[44px] w-[36px] items-center justify-center active:opacity-60">
            <Icon sf="xmark.circle.fill" md="cancel" size={18} color={c.mutedForeground} />
          </Pressable>
        ) : null}
        <MicButton listening={voice.listening} onPress={voice.toggle} />
      </View>
      <View className="flex-row rounded-control bg-secondary p-[3px]">
        {(["cemeteries", "plots"] as const).map(v => (
          <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: view === v }} onPress={() => setView(v)} className={`min-h-[44px] flex-1 items-center justify-center rounded-[9px] ${view === v ? "bg-card" : ""}`}>
            <Text className={`text-[15px] font-semibold ${view === v ? "text-foreground" : "text-muted-foreground"}`}>{v === "cemeteries" ? "By cemetery" : `All plots${sheet ? ` · ${plots.length}` : ""}`}</Text>
          </Pressable>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }} style={{ marginHorizontal: -20 }}>
        {view === "plots" && chosen.length ? chosen.map(x => <Chip key={x.id} selected label={x.name} sf="xmark" md="close" onPress={() => toggle(x.id)} />) : null}
        {view === "plots" ? <>
          <Chip label="Ready now" selected={ready} onPress={() => setReady(!ready)} />
          <Chip label="Single" selected={size === "one"} onPress={() => setSize(size === "one" ? "" : "one")} />
          <Chip label="Two or more" selected={size === "more"} onPress={() => setSize(size === "more" ? "" : "more")} />
          <Chip label="Saved" selected={onlySaved} onPress={() => setOnlySaved(!onlySaved)} />
        </> : null}
        {!(view === "plots" && chosen.length) ? AREAS.map(a => <Chip key={a.code} label={a.label} selected={area === a.code} onPress={() => setArea(a.code)} />) : null}
      </ScrollView>
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      {/* The list starts below the clock and camera, so a cemetery name pinned to the top of it is never hidden behind them. */}
      <View style={{ height: edges.top }} />
      <SectionList style={{ flex: 1 }} sections={sections} keyExtractor={r => r.key} stickySectionHeadersEnabled keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: edges.bottom + (wanted.length && view === "cemeteries" ? 96 : 24) }}
        ListHeaderComponent={header}
        renderSectionHeader={({ section }) => section.title ? <View className="bg-background px-margin pb-stack pt-inset"><View style={readable}><Serif size={20}>{section.title}</Serif></View></View> : null}
        ItemSeparatorComponent={() => view === "plots" ? <View style={[readable, { paddingLeft: 84, paddingRight: 20 }]}><View style={{ height: hairline, backgroundColor: c.border }} /></View> : <View style={{ height: 14 }} />}
        renderItem={({ item }) => <View style={readable}>{item.listing
          ? <PlotRow listing={item.listing} showCemetery={false} lead={wanted.length === 1 ? "kind" : "cemetery"} onPress={() => open(item.listing!)} />
          : item.cemetery ? <CemeteryRow cemetery={item.cemetery} kinds={kindsAt.get(item.cemetery.id) ?? []} /> : null}</View>}
        ListEmptyComponent={loading && !sheet ? <View className="gap-item px-margin">{[0, 1, 2, 3, 4].map(i => <Skeleton key={i} className="h-[64px]" />)}</View>
          : failed && !sheet ? <Failed what="Today's sheet did not load." onRetry={() => void refresh()} />
          : <View className="items-center gap-item px-margin py-pause"><Text className="text-center text-[17px] text-foreground">Nothing on today's sheet matches that.</Text>
              <Action label="Clear the filters" onPress={() => { setQuery(""); setReady(false); setSize(""); setOnlySaved(false); setWanted([]); setArea(""); }} /></View>} />
      {wanted.length && view === "cemeteries" ? (
        <LinearGradient pointerEvents="box-none" colors={[dark ? "rgba(23,19,16,0)" : "rgba(250,247,241,0)", c.background]} locations={[0, 0.5]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 32, paddingBottom: edges.pinned + 8 }}>
          <View style={[readable, { boxShadow: brand.shadow, borderRadius: 12 }]}>
            <Action kind="primary" label={`Show ${wantedCount} ${wantedCount === 1 ? "plot" : "plots"} at ${wanted.length} ${wanted.length === 1 ? "cemetery" : "cemeteries"}`} onPress={() => setView("plots")} />
          </View>
        </LinearGradient>
      ) : null}
    </KeyboardAvoidingView>
  );
}

/** A cemetery as its own grounds: the photograph edge to edge with its name on it, how many plots we have and from what price, and the kinds of property there. */
function CemeteryRow({ cemetery, kinds }: { cemetery: Cemetery; kinds: Kind[] }) {
  const photo = cemetery.photos[0]?.url;
  const count = `${cemetery.listingCount} ${cemetery.listingCount === 1 ? "plot" : "plots"}`;
  return (
    <View className="px-margin">
      <Pressable accessibilityRole="button" accessibilityLabel={`${cemetery.name}, ${cemetery.city}. ${count} from ${money(cemetery.fromPrice)}. ${kinds.map(k => KIND_NAMES[k]).join(", ")}`} onPress={() => router.push({ pathname: "/cemetery/[id]", params: { id: cemetery.id } })}
        className="overflow-hidden rounded-card active:opacity-85" style={{ height: 196, backgroundColor: brand.night, boxShadow: brand.softShadow }}>
        {photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
          : <LinearGradient colors={brand.plaque} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill}><View pointerEvents="none" style={{ position: "absolute", top: 8, left: 8, right: 8, bottom: 8, borderWidth: 1, borderColor: brand.plaqueLine, borderRadius: 14 }} /></LinearGradient>}
        <LinearGradient pointerEvents="none" colors={["rgba(23,19,16,0)", "rgba(23,19,16,0.78)"]} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
        <View className="absolute right-item top-item rounded-full px-[11px] py-[5px]" style={{ backgroundColor: brand.scrim }}>
          <Text className="text-[13px] font-semibold" style={{ color: brand.nightInk, fontVariant: ["tabular-nums"] }}>from {money(cemetery.fromPrice)}</Text>
        </View>
        <View className="absolute inset-x-0 bottom-0 flex-row items-end gap-item p-inset">
          <View className="flex-1 gap-[2px]">
            <Text numberOfLines={2} style={{ fontFamily: serif, fontSize: 24, lineHeight: 28, color: brand.nightInk }}>{cemetery.name}</Text>
            <Text numberOfLines={1} className="text-[14px]" style={{ color: brand.nightInk, opacity: 0.86 }}>{cemetery.city} · {count}</Text>
          </View>
          {kinds.length ? (
            <View className="flex-row items-center gap-[6px] rounded-full px-[8px] py-[5px]" style={{ backgroundColor: brand.nightInk }}>
              {kinds.map(k => <KindArt key={k} kind={k} size={24} />)}
            </View>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}
