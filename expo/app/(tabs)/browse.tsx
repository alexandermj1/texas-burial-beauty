import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, SectionList, Text, TextInput, View } from "react-native";

import { Icon } from "@/components/app/Icon";
import { Action, Chip, Failed, Label, Serif, Skeleton } from "@/components/app/parts";
import { PlotRow } from "@/components/app/PlotCard";
import { money } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useTabEdges } from "@/lib/screen";
import { Plaque } from "@/components/app/Plaque";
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
      ) : sheet ? <Label>Prices as of {sheet.pricesAsOf}. Transfer fee included once in every price.</Label> : null}
      <View className="min-h-[48px] flex-row items-center gap-stack rounded-control bg-input px-inset">
        <Icon sf="magnifyingglass" md="search" size={18} color={c.mutedForeground} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Cemetery, garden, city or code" placeholderTextColor={c.mutedForeground} autoCorrect={false} returnKeyType="search" accessibilityLabel="Search the sheet" className="min-h-[44px] flex-1 text-[17px] text-foreground" />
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
      {view === "cemeteries" && sheet ? <Label>Tap the cemeteries the customer asked for, then see what we have at them.</Label> : null}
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
        ItemSeparatorComponent={() => <View style={[readable, { paddingLeft: view === "plots" ? 88 : 96, paddingRight: 20 }]}><View style={{ height: hairline, backgroundColor: c.border }} /></View>}
        renderItem={({ item }) => <View style={readable}>{item.listing
          ? <PlotRow listing={item.listing} showCemetery={false} onPress={() => open(item.listing!)} />
          : item.cemetery ? <CemeteryRow cemetery={item.cemetery} chosen={wanted.includes(item.cemetery.id)} onToggle={() => toggle(item.cemetery!.id)} /> : null}</View>}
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

function CemeteryRow({ cemetery, chosen, onToggle }: { cemetery: Cemetery; chosen: boolean; onToggle: () => void }) {
  const c = useThemeColors();
  const photo = cemetery.photos[0]?.url;
  return (
    <View className="min-h-[80px] flex-row items-center gap-item px-margin py-item">
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: chosen }} accessibilityLabel={`${cemetery.name}, ${cemetery.listingCount} plots`} onPress={onToggle} className="flex-1 flex-row items-center gap-item active:opacity-70">
        {photo ? <Image source={{ uri: photo }} style={{ width: 64, height: 64, borderRadius: 14 }} contentFit="cover" />
          : <Plaque name={cemetery.name} height={64} width={64} />}
        <View className="flex-1 gap-[2px]">
          <Serif size={19}>{cemetery.name}</Serif>
          <Label>{cemetery.city} · {cemetery.listingCount} {cemetery.listingCount === 1 ? "plot" : "plots"} from {money(cemetery.fromPrice)}</Label>
        </View>
        <View className={`h-[28px] w-[28px] items-center justify-center rounded-full ${chosen ? "bg-primary" : ""}`} style={chosen ? undefined : { borderWidth: 1.5, borderColor: c.border }}>
          {chosen ? <Icon sf="checkmark" md="check" size={15} color={c.primaryForeground} /> : null}
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`About ${cemetery.name}`} onPress={() => router.push({ pathname: "/cemetery/[id]", params: { id: cemetery.id } })} className="h-[44px] w-[36px] items-center justify-center active:opacity-60">
        <Icon sf="chevron.right" md="chevron_right" size={15} color={c.mutedForeground} />
      </Pressable>
    </View>
  );
}
