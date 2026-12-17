import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useTabEdges } from "@/lib/screen";
import { useCallback, useEffect, useRef } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";

import { AgreementOutline } from "@/components/app/AgreementOutline";
import { CemeteryCard } from "@/components/app/CemeteryCard";
import { Composer, COMPOSER_HEIGHT } from "@/components/app/Composer";
import { Icon } from "@/components/app/Icon";
import { Chip, Label, Serif, Skeleton } from "@/components/app/parts";
import { gardenName, kindName, PlotCard } from "@/components/app/PlotCard";
import { useAssistant } from "@/lib/assistant";
import { andList, statusLabel, untilLabel } from "@/lib/format";
import { READABLE_WIDTH } from "@/lib/layout";
import { type Block, type ChatMessage, useStore } from "@/lib/store";
import { hairline, useThemeColors } from "@/lib/theme";
import { goBack } from "@/lib/nav";

/** The conversation with the assistant. As the Ask tab it has no back button and sits above the tab bar. */
export function ChatScreen({ tab }: { tab?: boolean }) {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const edges = useTabEdges();
  const { q, n } = useLocalSearchParams<{ q?: string; n?: string }>();
  const { chat, busy, send, clear } = useAssistant();
  const asked = useRef<string | null>(null);
  const list = useRef<FlatList<ChatMessage>>(null);
  // A question typed on the desk arrives here and is asked once.
  useEffect(() => { const key = `${n ?? ""}|${q ?? ""}`; if (q && asked.current !== key) { asked.current = key; void send(q); } }, [q, n, send]);
  // The newest message is always in view: when a question is sent, while the answer is being written, when it lands
  // (and again once its cards and pictures have taken their place), and when the tab is opened on a conversation.
  const follow = useRef(true);
  const toEnd = useCallback((animated: boolean) => { if (follow.current) list.current?.scrollToEnd({ animated }); }, []);
  useEffect(() => {
    follow.current = true;
    toEnd(true);
    const timers = [120, 450, 1000].map(ms => setTimeout(() => toEnd(true), ms));
    return () => timers.forEach(clearTimeout);
  }, [chat.length, busy, toEnd]);
  useFocusEffect(useCallback(() => { follow.current = true; const t = setTimeout(() => toEnd(false), 60); return () => clearTimeout(t); }, [toEnd]));
  const last = chat[chat.length - 1];
  const suggestions = !busy && last?.role === "assistant" ? last.suggestions ?? [] : [];

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <View className="flex-row items-center px-stack" style={{ paddingTop: insets.top + 4, paddingBottom: 8, borderBottomWidth: hairline, borderBottomColor: c.border }}>
        {tab ? <View className="h-[44px] w-[44px] items-center justify-center"><Image source={require("../../assets/hibiscus.png")} style={{ width: 24, height: 24 }} contentFit="contain" /></View>
          : <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => goBack()} className="h-[44px] w-[44px] items-center justify-center active:opacity-60"><Icon sf="chevron.left" md="chevron_left" size={20} /></Pressable>}
        <View className="flex-1 items-center"><Text className="text-[16px] font-semibold text-foreground">TCB Assistant</Text><Label>Answers from today's sheet</Label></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Start a new conversation" onPress={clear} className="h-[44px] w-[44px] items-center justify-center active:opacity-60"><Icon sf="square.and.pencil" md="edit_square" size={19} /></Pressable>
      </View>

      <FlatList ref={list} data={chat} keyExtractor={m => m.id} keyboardShouldPersistTaps="handled" style={{ flex: 1 }}
        onContentSizeChange={() => toEnd(false)} onScrollBeginDrag={() => { follow.current = false; }} renderItem={({ item }) => <Bubble message={item} onRetry={send} previous={chat} />}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 16, gap: 16 }}
        ListEmptyComponent={<View className="gap-item px-margin pt-pause"><Serif size={28}>What does the family need?</Serif>
          <Text className="text-[16px] leading-[23px] text-muted-foreground">Ask for a cemetery, a kind of plot or a price, or tell me to hold a plot or start an agreement.</Text>
          <View className="mt-stack gap-stack">{STARTERS.map(s => <Pressable key={s} accessibilityRole="button" onPress={() => void send(s)} className="min-h-[52px] flex-row items-center gap-item rounded-control bg-card px-inset active:opacity-70" style={{ borderWidth: hairline, borderColor: c.border }}>
            <Text className="flex-1 text-[16px] text-foreground">{s}</Text><Icon sf="arrow.up.right" md="north_east" size={13} color={c.mutedForeground} /></Pressable>)}</View></View>}
        ListFooterComponent={busy ? <View className="gap-stack px-margin"><Skeleton className="h-[18px] w-[70%]" /><Skeleton className="h-[18px] w-[45%]" /><Skeleton className="mt-stack h-[150px] w-[260px] rounded-card" /></View> : undefined} />

      <View className="gap-stack px-margin pt-stack" style={{ paddingBottom: tab ? edges.pinned + 8 : insets.bottom + 8 }}>
        {suggestions.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -20 }}>
            <View className="w-[12px]" />{suggestions.map(s => <Chip key={s} label={s} onPress={() => void send(s)} />)}<View className="w-[12px]" />
          </ScrollView>
        ) : null}
        <View style={{ minHeight: COMPOSER_HEIGHT }}><Composer placeholder={chat.length ? "Reply or ask again" : "Ask about any plot"} onSend={t => void send(t)} busy={busy} /></View>
      </View>
    </KeyboardAvoidingView>
  );
}

const STARTERS = ["How do I sell a plot?", "Single plots at Sparkman-Hillcrest ready now", "What do we have near me?", "Show my holds and agreements"];

function Bubble({ message, onRetry, previous }: { message: ChatMessage; onRetry: (text: string) => void; previous: ChatMessage[] }) {
  if (message.role === "user") {
    return <View className="items-end px-margin"><View className="max-w-[86%] rounded-[20px] rounded-br-[6px] bg-primary px-inset py-item"><Text className="text-[17px] leading-[23px] text-primary-foreground">{message.text}</Text></View></View>;
  }
  const question = [...previous.slice(0, previous.indexOf(message))].reverse().find(m => m.role === "user");
  return (
    <View className="gap-item">
      <View className="flex-row gap-stack px-margin">
        <Image source={require("../../assets/hibiscus.png")} style={{ width: 22, height: 22, marginTop: 1 }} contentFit="contain" />
        <Text className="flex-1 text-[17px] leading-[24px] text-foreground">{message.text}</Text>
      </View>
      {message.failed && question ? <View className="px-margin"><Chip label="Send again" onPress={() => onRetry(question.text)} /></View> : null}
      {(message.blocks ?? []).map((b, i) => <BlockView key={i} block={b} />)}
    </View>
  );
}

function BlockView({ block }: { block: Block }) {
  const c = useThemeColors();
  const { width: screen } = useWindowDimensions();
  const { listing, cemetery } = useStore();
  const width = Math.min(Math.min(screen, READABLE_WIDTH) - 96, 300);
  if (block.kind === "plots") {
    const plots = (block.listingIds ?? []).map(listing).filter(x => !!x);
    if (!plots.length) return null;
    return (
      <View className="gap-stack">
        {block.note ? <Label className="px-margin font-semibold tracking-[1.5px]">{block.note.toUpperCase()}</Label> : null}
        <FlatList horizontal data={plots} keyExtractor={l => l.id} showsHorizontalScrollIndicator={false} snapToInterval={width + 12} decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: 20, gap: 12, alignItems: "flex-start" }} renderItem={({ item }) => <PlotCard listing={item} width={plots.length === 1 ? Math.min(screen, READABLE_WIDTH) - 40 : width} />} />
      </View>
    );
  }
  if (block.kind === "cemeteries" || block.kind === "map") {
    const found = (block.cemeteryIds ?? []).map(cemetery).filter(x => !!x);
    if (!found.length) return null;
    return <FlatList horizontal data={found} keyExtractor={x => x.id} showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12, alignItems: "flex-start" }}
      renderItem={({ item }) => <CemeteryCard cemetery={item} map={block.kind === "map"} width={found.length === 1 ? Math.min(screen, READABLE_WIDTH) - 40 : width} />} />;
  }
  const card = "mx-margin flex-row items-center gap-item rounded-card bg-card p-inset";
  const edge = { borderWidth: hairline, borderColor: c.border };
  if (block.kind === "hold" || block.kind === "released") {
    const l = listing(block.listingId);
    if (!l) return null;
    const held = block.kind === "hold";
    return (
      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/plot/[id]", params: { id: l.id } })} className={`${card} active:opacity-80`} style={edge}>
        <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-primary"><Icon sf={held ? "lock" : "lock.open"} md={held ? "lock" : "lock_open"} size={18} color={c.primaryForeground} /></View>
        <View className="flex-1"><Text className="text-[16px] font-semibold text-foreground">{held ? "On hold" : "Hold released"} · {l.ref}</Text>
          <Label>{held && block.note ? `${gardenName(l)}, under your name until ${untilLabel(block.note)}. The office sheet shows it as reserved.` : `${gardenName(l)} is back on the sheet.`}</Label></View>
      </Pressable>
    );
  }
  if (block.kind === "agreement" && block.agreement) {
    const a = block.agreement;
    return <AgreementOutline title={a.garden || a.cemetery} cemetery={`${a.cemetery}${a.ref ? ` · ${a.ref}` : ""}`} buyer={`${a.buyerName}${a.buyerEmail ? `\n${a.buyerEmail}` : ""}`} property={a.description || `${a.spaces} ${a.spaces === 1 ? "space" : "spaces"}`}
      transferFee={a.transferFee} total={a.total} status={statusLabel[a.status] ?? "In progress"} drafted missing={a.status === "draft" ? "Nothing has gone to the buyer. Open it to email them or sign on this phone." : undefined}
      onPress={() => router.push({ pathname: "/agreement/[id]", params: { id: a.listingId, agreement: a.id } })} />;
  }
  if (block.kind === "outline") {
    const l = listing(block.listingId);
    if (!l) return null;
    const count = block.spaces ?? l.spaces, names = block.spaceLabels ?? [];
    const picked = names.map(x => l.spaceLabels.indexOf(x)).filter(i => i >= 0);
    const unnamed = l.spaces > 1 && l.spaceLabels.length > 0 && count < l.spaces && !names.length;
    const need = [unnamed ? `which ${count} of spaces ${l.spaceLabels.join(", ")}` : "", block.buyerName ? "" : "the buyer's full legal name", block.buyerEmail ? "" : "their email"].filter(Boolean);
    return <AgreementOutline title={gardenName(l)} cemetery={`${l.cemetery} · ${l.ref}`} buyer={[block.buyerName, block.buyerEmail].filter(Boolean).join("\n")}
      property={`${kindName(l)} · ${names.length ? `Space${names.length > 1 ? "s" : ""} ${andList(names)}${names.length < l.spaces ? ` only, of ${l.spaces}` : ""}` : unnamed ? `${count} of ${l.spaces} spaces, to be chosen` : `${count} ${count === 1 ? "space" : "spaces"}`}`}
      transferFee={l.transferFee} total={l.totals[count - 1] ?? l.perSpace * count} status="Outline" drafted={false} missing={need.length ? `Still needed: ${andList(need)}.` : undefined}
      onPress={() => router.push({ pathname: "/agreement/[id]", params: { id: l.id, spaces: String(count), ...(picked.length ? { picked: picked.join(",") } : {}), ...(block.buyerName ? { name: block.buyerName } : {}), ...(block.buyerEmail ? { email: block.buyerEmail } : {}) } })} />;
  }
  if (block.kind === "guide" && block.steps?.length) {
    const l = listing(block.listingId);
    const go = () => {
      if (block.target === "agreement" && l) router.push({ pathname: "/agreement/[id]", params: { id: l.id } });
      else if (block.target === "deals") router.navigate("/deals");
      else if (block.target === "office") router.navigate("/office");
      else router.navigate({ pathname: "/browse", params: block.target === "agreement" ? { intent: "agreement" } : block.target === "browse" && /hold/i.test(block.action ?? "") ? { intent: "hold" } : {} });
    };
    return (
      <View className="mx-margin overflow-hidden rounded-card bg-card" style={edge}>
        <View className="bg-secondary px-inset py-stack"><Text className="text-[12px] font-semibold tracking-[1.4px] text-foreground">{(block.text ?? "How to").toUpperCase()}</Text></View>
        <View className="gap-item p-inset">
          {block.steps.map((step, i) => (
            <View key={i} className="flex-row gap-item">
              <View className="h-[24px] w-[24px] items-center justify-center rounded-full bg-primary"><Text className="text-[13px] font-bold text-primary-foreground">{i + 1}</Text></View>
              <Text className="flex-1 text-[16px] leading-[22px] text-foreground">{step}</Text>
            </View>
          ))}
          {block.action ? <Pressable accessibilityRole="button" onPress={go} className="mt-inline min-h-[48px] flex-row items-center justify-center gap-stack rounded-control bg-primary px-inset active:opacity-80">
            <Text className="text-[16px] font-semibold text-primary-foreground">{block.action}</Text><Icon sf="arrow.right" md="arrow_forward" size={15} color={c.primaryForeground} /></Pressable> : null}
          {block.url ? <>
            <Pressable accessibilityRole="link" onPress={() => void WebBrowser.openBrowserAsync(block.url!)} className="min-h-[48px] flex-row items-center justify-center gap-stack rounded-control bg-secondary px-inset active:opacity-70">
              <Icon sf="link" md="link" size={15} color={c.foreground} /><Text numberOfLines={1} className="text-[16px] font-semibold text-foreground">{block.urlLabel || "Open the page"}</Text></Pressable>
            <Text selectable className="text-center text-[14px] text-muted-foreground">{block.url.replace(/^https?:\/\//, "")}</Text>
          </> : null}
        </View>
      </View>
    );
  }
  if (block.kind === "office" && block.request) {
    return (
      <View className={card} style={edge}>
        <Icon sf="paperplane" md="send" size={20} color={c.primary} />
        <View className="flex-1"><Text className="text-[16px] font-semibold text-foreground">Sent to the office</Text><Label>{block.request.title}</Label></View>
      </View>
    );
  }
  return null;
}
