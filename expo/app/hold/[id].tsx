import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/app/Icon";
import { Action, Chip, Label, Serif } from "@/components/app/parts";
import { readable } from "@/lib/layout";
import { gardenName } from "@/components/app/PlotCard";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { ApiError, placeFieldHold, releaseFieldHold } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { money, untilLabel } from "@/lib/format";
import { useStore } from "@/lib/store";
import { goBack } from "@/lib/nav";

/** Hold and showing are one step: the plot is kept under your name for up to three days. */
export default function Hold() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { listing, setHold, sheet, loading } = useStore();
  const l = listing(id);
  const [days, setDays] = useState(3);
  const [buyer, setBuyer] = useState(l?.hold?.buyer ?? "");
  const [showing, setShowing] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  // As a sheet on iPhone it sits below the status bar already; everywhere else it is a full screen and clears the camera itself.
  const header = (
    <View className="flex-row items-center px-stack" style={{ paddingTop: Platform.OS === "ios" ? 12 : insets.top + 4 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={goBack} className="h-[44px] w-[44px] items-center justify-center active:opacity-60"><Icon sf="xmark" md="close" size={18} /></Pressable>
      <Text className="flex-1 text-center text-[16px] font-semibold text-foreground">{l?.ref ?? "Hold"}</Text><View className="w-[44px]" />
    </View>
  );
  if (!l) return <View className="flex-1 bg-background">{header}<View className="gap-item p-margin"><Text className="text-[17px] leading-[24px] text-foreground">{loading ? "Opening the sheet…" : "That plot is no longer on today's sheet. It may have sold or been withdrawn."}</Text><Action label="Back" onPress={goBack} className="self-start" /></View></View>;
  const until = new Date(Date.now() + days * 86_400_000).toISOString();

  const confirm = async () => {
    setBusy(true); setProblem("");
    try {
      const held = await placeFieldHold({ listingId: l.id, days, ...(buyer.trim() ? { buyerName: buyer.trim() } : {}), ...(showing.trim() ? { showing: `${l.ref} ${gardenName(l)}, ${l.cemetery} — ${showing.trim()}` } : {}) });
      setHold(l.id, { until: held.until, by: sheet?.me.name ?? "You", buyer: buyer.trim(), mine: true });
      success();
      goBack();
      toast.show({ message: `${l.ref} is held until ${untilLabel(held.until)}`, action: { label: "Undo", onPress: () => { setHold(l.id, null); releaseFieldHold({ listingId: l.id }).catch(() => undefined); } } });
    } catch (e) {
      setProblem(e instanceof ApiError && e.status === 409 ? "Someone else is already holding this plot." : "The hold did not go through. Check your signal and try again.");
    } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      {header}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { padding: 20, paddingTop: 8, paddingBottom: insets.bottom + 20, gap: 12 }]}>
        <Serif size={26}>{l.hold?.mine ? "Change your hold" : "Hold and showing"}</Serif>
        <Label>{gardenName(l)} · {l.cemetery} · {l.ref} · {money(l.perSpace)}{l.spaces > 1 ? ` for one, ${money(l.allSpaces)} for all ${l.spaces}` : ""}</Label>
        <Text className="mt-stack text-[15px] font-semibold text-foreground">How long</Text>
        <View className="flex-row gap-stack">{[1, 2, 3].map(d => <Chip key={d} label={d === 1 ? "1 day" : `${d} days`} selected={days === d} onPress={() => setDays(d)} />)}</View>
        <Label>Held under your name until {untilLabel(until)}. The office sheet shows it as reserved and it comes off the mortuary sheet.</Label>
        <Text className="mt-stack text-[15px] font-semibold text-foreground">For</Text>
        <Input value={buyer} onChangeText={setBuyer} placeholder="Family or buyer name (optional)" autoCapitalize="words" textContentType="name" className="bg-card" />
        <Text className="mt-stack text-[15px] font-semibold text-foreground">Showing</Text>
        <Input value={showing} onChangeText={setShowing} placeholder="When and who meets them (optional)" className="bg-card" />
        <Label>A hold is how a showing is booked. Add a time and the office is told with the hold.</Label>
        {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
        <Action kind="primary" sf="lock" md="lock" label={`${showing.trim() ? "Hold and book showing" : "Hold"} · ${days === 1 ? "1 day" : `${days} days`}`} busy={busy} onPress={() => void confirm()} className="mt-stack" />
        {l.hold?.mine ? <Action label="Release this hold" onPress={() => { const was = l.hold; setHold(l.id, null); releaseFieldHold({ listingId: l.id }).catch(() => { setHold(l.id, was); toast.show({ message: "The hold could not be released. Try again." }); }); goBack(); toast.show({ message: `${l.ref} is back on the sheet` }); }} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
