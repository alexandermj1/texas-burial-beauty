import { router } from "expo-router";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";

import { Icon } from "@/components/app/Icon";
import { Action, Failed, Label, Serif, Skeleton, Tag } from "@/components/app/parts";
import { gardenName, PlotRow } from "@/components/app/PlotCard";
import { useToast } from "@/components/ui/Toast";
import { placeFieldHold, releaseFieldHold } from "@/lib/api.gen";
import { money, statusLabel, untilLabel } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useTabEdges } from "@/lib/screen";
import { type Listing, useStore } from "@/lib/store";
import { hairline, serif, useThemeColors } from "@/lib/theme";

export default function Deals() {
  const c = useThemeColors();
  const edges = useTabEdges();
  const toast = useToast();
  const { sheet, deals, loading, failed, refresh, saved, setHold } = useStore();
  const holds = sheet?.listings.filter(l => l.hold?.mine) ?? [];
  const kept = sheet?.listings.filter(l => saved.includes(l.id)) ?? [];
  const agreements = deals?.agreements ?? [];

  const release = (l: Listing) => {
    const was = l.hold;
    setHold(l.id, null);
    releaseFieldHold({ listingId: l.id }).catch(() => { setHold(l.id, was); toast.show({ message: "The hold could not be released. Try again." }); });
    toast.show({ message: `${l.ref} is back on the sheet`, action: { label: "Undo", onPress: () => { if (was) { setHold(l.id, was); placeFieldHold({ listingId: l.id, days: 3, ...(was.buyer ? { buyerName: was.buyer } : {}) }).then(r => setHold(l.id, { ...was, until: r.until })).catch(() => setHold(l.id, null)); } } } });
  };

  return (
    <ScrollView className="bg-background" contentInsetAdjustmentBehavior="automatic" refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refresh()} tintColor={c.primary} />}
      contentContainerStyle={[readable, { paddingTop: edges.top + 16, paddingBottom: edges.bottom + 32 }]}>
      <View className="px-margin">
        <Text className="text-foreground" style={{ fontFamily: serif, fontSize: 34, lineHeight: 40 }}>Deals</Text>
        <Label className="mt-inline">What you are holding, drafting and keeping an eye on.</Label>
      </View>
      {loading && !sheet ? <View className="mt-group gap-item px-margin">{[0, 1, 2].map(i => <Skeleton key={i} className="h-[72px]" />)}</View>
        : failed && !sheet ? <Failed what="Your deals did not load." onRetry={() => void refresh()} /> : (
        <>
          <Heading title="On hold" count={holds.length} />
          {holds.length ? holds.map(l => (
            <View key={l.id} className="mx-margin mb-stack gap-item rounded-card bg-card p-inset" style={{ borderWidth: hairline, borderColor: c.border }}>
              <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: "/plot/[id]", params: { id: l.id } })} className="flex-row items-center gap-item active:opacity-70">
                <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-primary"><Icon sf="lock" md="lock" size={18} color={c.primaryForeground} /></View>
                <View className="flex-1"><Serif size={19}>{gardenName(l)}</Serif><Label>{l.cemetery} · {l.ref} · {money(l.perSpace)}{l.hold?.buyer ? ` · for ${l.hold.buyer}` : ""}</Label></View>
              </Pressable>
              <Text className="text-[15px] text-foreground">Held until {l.hold ? untilLabel(l.hold.until) : ""}</Text>
              <View className="flex-row gap-stack">
                <Action className="flex-1" kind="primary" sf="doc.text" md="description" label="Agreement" onPress={() => router.push({ pathname: "/agreement/[id]", params: { id: l.id } })} />
                <Action className="flex-1" label="Release" onPress={() => release(l)} />
              </View>
            </View>
          )) : <Nothing text="Nothing on hold. A hold keeps a plot for up to three days while a family decides." action="Find a plot to hold" onPress={() => router.push({ pathname: "/browse", params: { intent: "hold" } })} />}

          <Heading title="Purchase agreements" count={agreements.length} />
          {agreements.length ? agreements.map(a => (
            <Pressable key={a.id} accessibilityRole="button" onPress={() => router.push({ pathname: "/agreement/[id]", params: { id: a.listingId, agreement: a.id } })}
              className="mx-margin mb-stack flex-row items-center gap-item rounded-card bg-card p-inset active:opacity-70" style={{ borderWidth: hairline, borderColor: c.border }}>
              <Icon sf="doc.text" md="description" size={22} color={c.primary} />
              <View className="flex-1 gap-[2px]"><Text className="text-[17px] font-semibold text-foreground">{a.buyerName || "Buyer to be named"}</Text><Label>{a.cemetery}{a.ref ? ` · ${a.ref}` : ""} · {money(a.total)}</Label></View>
              <Tag label={statusLabel[a.status] ?? "In progress"} tone={a.status === "draft" ? "plain" : "good"} />
            </Pressable>
          )) : <Nothing text="No agreements yet. Draft one from any plot; nothing reaches the buyer until you send it." action="Start an agreement" onPress={() => router.push({ pathname: "/browse", params: { intent: "agreement" } })} />}

          <Heading title="Saved plots" count={kept.length} />
          {kept.length ? kept.map(l => <PlotRow key={l.id} listing={l} />) : <Nothing text="Save a plot from its page to keep it here while you work with a family." />}
        </>
      )}
    </ScrollView>
  );
}

function Heading({ title, count }: { title: string; count: number }) {
  return <View className="flex-row items-baseline justify-between px-margin pb-item pt-group"><Text className="text-[20px] font-bold text-foreground">{title}</Text>{count ? <Label>{count}</Label> : null}</View>;
}
function Nothing({ text, action, onPress }: { text: string; action?: string; onPress?: () => void }) {
  return <View className="gap-item px-margin"><Text className="text-[15px] leading-[21px] text-muted-foreground">{text}</Text>{action && onPress ? <Action label={action} onPress={onPress} className="self-start" /> : null}</View>;
}
