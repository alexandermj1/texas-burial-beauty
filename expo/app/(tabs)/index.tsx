import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";

import { Composer, COMPOSER_HEIGHT } from "@/components/app/Composer";
import { Icon } from "@/components/app/Icon";
import { Failed, Label, Skeleton } from "@/components/app/parts";
import { dayPart, untilLabel } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useTabEdges } from "@/lib/screen";
import { useStore } from "@/lib/store";
import { brand, hairline, serif, serifItalic, useAppColorScheme, useThemeColors } from "@/lib/theme";

type Shortcut = { label: string; sf: SFSymbol; md: AndroidSymbol; go: () => void };
const ask = (q: string) => router.push({ pathname: "/chat", params: { q } });
const browse = (intent?: string) => router.push({ pathname: "/browse", params: intent ? { intent } : {} });

const shortcuts: Shortcut[] = [
  { label: "Price sheet", sf: "list.bullet", md: "list", go: () => browse() },
  { label: "Near me", sf: "location", md: "near_me", go: () => ask("What do we have near me?") },
  { label: "Book a showing", sf: "calendar", md: "calendar_month", go: () => browse("showing") },
  { label: "Agreement", sf: "doc.text", md: "description", go: () => browse("agreement") },
  { label: "Hold a plot", sf: "lock", md: "lock", go: () => browse("hold") },
  { label: "Ask the office", sf: "building.2", md: "apartment", go: () => router.push("/office") },
];

export default function AskDesk() {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark";
  const edges = useTabEdges();
  const { sheet, loading, failed, refresh, chat, deals } = useStore();
  const first = sheet?.me.name.split(/\s+/)[0] ?? "";
  const stocked = sheet?.cemeteries.filter(x => x.listingCount > 0) ?? [];
  const top = stocked[0], second = stocked[1];
  const single = sheet?.listings.find(l => l.spaces === 1 && l.availability === "Ready now");
  const myHold = sheet?.listings.find(l => l.hold?.mine);
  const draft = deals?.agreements.find(a => a.status === "draft");
  const lastQuestion = [...chat].reverse().find(m => m.role === "user");
  const examples = sheet ? [
    top && second ? `Two plots at ${top.name} or ${second.name}` : null,
    single ? `Single plots at ${single.cemetery} ready now` : null,
    top ? `What does the cemetery charge at ${top.name}?` : null,
    single ? `Book a transfer for ${single.ref} with the office` : null,
  ].filter((x): x is string => !!x) : [];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled"
        contentContainerStyle={[readable, { paddingTop: edges.top + 16, paddingHorizontal: 20, paddingBottom: edges.pinned + COMPOSER_HEIGHT + 32 }]}>
        <View className="flex-row items-center gap-stack">
          <Image source={require("../../assets/hibiscus.png")} style={{ width: 26, height: 26 }} contentFit="contain" />
          <Text className="flex-1 text-[13px] font-semibold tracking-[1.5px] text-muted-foreground">AGENT DESK</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Your account" onPress={() => router.push("/office")} className="h-[44px] w-[44px] items-center justify-center rounded-full bg-secondary active:opacity-70">
            <Text className="text-[15px] font-semibold text-foreground">{first.slice(0, 1).toUpperCase() || "·"}</Text>
          </Pressable>
        </View>

        <Text className="mt-group text-foreground" style={{ fontFamily: serif, fontSize: 38, lineHeight: 44 }}>Good {dayPart()},</Text>
        <Text style={{ fontFamily: serifItalic, fontSize: 38, lineHeight: 46, color: dark ? brand.hibiscusDark : brand.hibiscus }}>{first || "there"}.</Text>

        {loading && !sheet ? <Skeleton className="mt-item h-[44px]" /> : failed && !sheet ? <Failed what="Today's sheet did not load." onRetry={() => void refresh()} /> : sheet ? (
          <Text className="mt-item text-[17px] leading-[24px] text-muted-foreground">
            Today's sheet has {sheet.listings.length} listings at {stocked.length} cemeteries, {sheet.listings.filter(l => l.availability === "Ready now").length} ready now. Ask for any of them.
          </Text>
        ) : null}

        <View className="mt-group flex-row flex-wrap gap-item">
          {shortcuts.map(s => (
            <Pressable key={s.label} accessibilityRole="button" onPress={s.go} className="min-h-[92px] justify-between rounded-card bg-card p-inset active:opacity-70"
              style={{ width: "31%", flexGrow: 1, borderWidth: hairline, borderColor: c.border }}>
              <View className="h-[32px] w-[32px] items-center justify-center rounded-full bg-primary/15"><Icon sf={s.sf} md={s.md} size={17} color={c.primary} /></View>
              <Text className="mt-stack text-[15px] font-semibold leading-[19px] text-foreground">{s.label}</Text>
            </Pressable>
          ))}
        </View>

        {lastQuestion || myHold || draft ? (
          <View className="mt-group">
            <Label className="font-semibold tracking-[1.5px]">PICK UP WHERE YOU LEFT OFF</Label>
            {myHold?.hold ? <Resume sf="lock" md="lock" title={`On hold · ${myHold.garden || myHold.cemetery}`} detail={`${myHold.ref} · until ${untilLabel(myHold.hold.until)}`} onPress={() => router.push({ pathname: "/plot/[id]", params: { id: myHold.id } })} /> : null}
            {draft ? <Resume sf="doc.text" md="description" title={`Agreement drafted · ${draft.buyerName}`} detail={`${draft.cemetery} · not sent yet`} onPress={() => router.push({ pathname: "/agreement/[id]", params: { id: draft.listingId, agreement: draft.id } })} /> : null}
            {lastQuestion ? <Resume sf="bubble.left" md="chat" title={lastQuestion.text} detail="Your last conversation" onPress={() => router.push("/chat")} /> : null}
          </View>
        ) : null}

        {examples.length ? (
          <View className="mt-group">
            <Label className="font-semibold tracking-[1.5px]">TRY ASKING</Label>
            {examples.map((q, i) => (
              <Pressable key={q} accessibilityRole="button" onPress={() => ask(q)} className="min-h-[52px] flex-row items-center gap-item py-item active:opacity-60"
                style={i ? { borderTopWidth: hairline, borderTopColor: c.border } : undefined}>
                <Text className="flex-1 text-[17px] leading-[22px] text-foreground">{q}</Text>
                <Icon sf="chevron.right" md="chevron_right" size={14} color={c.mutedForeground} />
              </Pressable>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <LinearGradient pointerEvents="box-none" colors={[dark ? "rgba(23,19,16,0)" : "rgba(250,247,241,0)", c.background]} locations={[0, 0.45]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 36, paddingBottom: edges.pinned + 8 }}>
        <View style={readable}><Composer placeholder="Ask about any plot" onSend={ask} /></View>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
}

function Resume({ sf, md, title, detail, onPress }: { sf: SFSymbol; md: AndroidSymbol; title: string; detail: string; onPress: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="mt-stack min-h-[60px] flex-row items-center gap-item rounded-control bg-secondary px-inset py-item active:opacity-70">
      <Icon sf={sf} md={md} size={18} color={c.foreground} />
      <View className="flex-1"><Text numberOfLines={1} className="text-[16px] font-semibold text-foreground">{title}</Text><Text numberOfLines={1} className="text-[13px] text-muted-foreground">{detail}</Text></View>
      <Icon sf="chevron.right" md="chevron_right" size={14} color={c.mutedForeground} />
    </Pressable>
  );
}
