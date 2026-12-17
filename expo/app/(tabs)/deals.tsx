import { router } from "expo-router";
import { RefreshControl, ScrollView, Text, View } from "react-native";

import { AgreementCard } from "@/components/app/AgreementCard";
import { CallButtons } from "@/components/app/CallButtons";
import { HoldCard } from "@/components/app/HoldCard";
import { Action, Failed, Label, Skeleton, StatusShade } from "@/components/app/parts";
import { PlotRow } from "@/components/app/PlotCard";
import { useToast } from "@/components/ui/Toast";
import { placeFieldHold, releaseFieldHold } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useTabEdges } from "@/lib/screen";
import { type Listing, useStore } from "@/lib/store";
import { serif, useThemeColors } from "@/lib/theme";

/** Your work in hand: each plot you are holding with its agreement beneath it, agreements out for signature, and what you have sold. */
export default function Deals() {
  const c = useThemeColors();
  const edges = useTabEdges();
  const toast = useToast();
  const { sheet, deals, loading, failed, refresh, saved, setHold } = useStore();
  const holds = sheet?.listings.filter(l => l.hold?.mine) ?? [];
  const kept = sheet?.listings.filter(l => saved.includes(l.id)) ?? [];
  const all = deals?.agreements ?? [];
  const mine = all.filter(a => a.mine);
  const open = mine.filter(a => a.status !== "paid");
  // An agreement for a plot you are holding sits inside that hold; these are the ones without a hold.
  const loose = open.filter(a => !holds.some(l => l.id === a.listingId));
  const sold = mine.filter(a => a.status === "paid");
  const team = all.filter(a => !a.mine);

  const release = (l: Listing) => {
    const was = l.hold;
    setHold(l.id, null);
    releaseFieldHold({ listingId: l.id }).catch(() => { setHold(l.id, was); toast.show({ message: "The hold could not be released. Try again." }); });
    toast.show({ message: `${l.ref} is back on the sheet`, action: { label: "Undo", onPress: () => { if (was) { setHold(l.id, was); placeFieldHold({ listingId: l.id, days: 3, ...(was.buyer ? { buyerName: was.buyer } : {}) }).then(r => setHold(l.id, { ...was, until: r.until })).catch(() => setHold(l.id, null)); } } } });
  };

  return (
    <View className="flex-1 bg-background">
    <ScrollView contentInsetAdjustmentBehavior="automatic" refreshControl={<RefreshControl refreshing={false} onRefresh={() => void refresh()} tintColor={c.primary} />}
      contentContainerStyle={[readable, { paddingTop: edges.top + 16, paddingBottom: edges.bottom + 32 }]}>
      <View className="px-margin">
        <Text className="text-foreground" style={{ fontFamily: serif, fontSize: 34, lineHeight: 40 }}>Deals</Text>
        <Label className="mt-inline">Only your own holds, agreements and sales show here.</Label>
      </View>
      {loading && !sheet ? <View className="mt-group gap-item px-margin">{[0, 1, 2].map(i => <Skeleton key={i} className="h-[120px] rounded-card" />)}</View>
        : failed && !sheet ? <Failed what="Your deals did not load." onRetry={() => void refresh()} /> : (
        <>
          <Heading title="On hold" count={holds.length} />
          {holds.length ? holds.map(l => {
            const papers = open.filter(a => a.listingId === l.id);
            return (
              <View key={l.id} className="mx-margin mb-item">
                <HoldCard listing={l} agreements={papers}>
                  <View className="mt-inline flex-row gap-stack">
                    {/* One agreement at a time for a plot: once there is one it is opened from its line above. */}
                    {papers.length ? null : <Action className="flex-1" kind="primary" sf="doc.text" md="description" label="Agreement" onPress={() => router.push({ pathname: "/agreement/[id]", params: { id: l.id } })} />}
                    <Action className="flex-1" label="Release hold" onPress={() => release(l)} />
                  </View>
                </HoldCard>
              </View>
            );
          }) : <Nothing text="Nothing on hold. A hold keeps a plot for up to three days while a family decides." action="Find a plot to hold" onPress={() => router.navigate({ pathname: "/browse", params: { intent: "hold" } })} />}

          {loose.length || !holds.length ? <Heading title="Agreements in progress" count={loose.length} /> : null}
          {loose.length ? <View className="gap-item px-margin">{loose.map(a => <AgreementCard key={a.id} agreement={a} />)}</View>
            : !holds.length ? <Nothing text="No agreements in progress. Draft one from any plot; nothing reaches the buyer until you send it." action="Start an agreement" onPress={() => router.navigate({ pathname: "/browse", params: { intent: "agreement" } })} /> : null}

          {sold.length ? <><Heading title="Sold" count={sold.length} /><View className="gap-item px-margin">{sold.map(a => <AgreementCard key={a.id} agreement={a} />)}</View></> : null}

          {team.length ? <><Heading title="The rest of the team" count={team.length} /><Label className="-mt-stack px-margin pb-item">Only your account sees these.</Label>
            <View className="gap-item px-margin">{team.map(a => <AgreementCard key={a.id} agreement={a} showAgent />)}</View></> : null}

          <Heading title="Saved plots" count={kept.length} />
          {kept.length ? kept.map(l => <PlotRow key={l.id} listing={l} />) : <Nothing text="Save a plot from its page to keep it here while you work with a family." />}

          <View className="mt-group gap-item px-margin"><Text className="text-[20px] font-bold text-foreground">Need a hand?</Text><CallButtons /></View>
        </>
      )}
    </ScrollView>
    <StatusShade />
    </View>
  );
}

function Heading({ title, count }: { title: string; count: number }) {
  return <View className="flex-row items-baseline justify-between px-margin pb-item pt-group"><Text className="text-[20px] font-bold text-foreground">{title}</Text>{count ? <Label>{count}</Label> : null}</View>;
}
function Nothing({ text, action, onPress }: { text: string; action?: string; onPress?: () => void }) {
  return <View className="gap-item px-margin"><Text className="text-[15px] leading-[21px] text-muted-foreground">{text}</Text>{action && onPress ? <Action label={action} onPress={onPress} className="self-start" /> : null}</View>;
}
