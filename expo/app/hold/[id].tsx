import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Action, Chip, Label, Serif } from "@/components/app/parts";
import { gardenName } from "@/components/app/PlotCard";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { ApiError, placeFieldHold, releaseFieldHold } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { money, untilLabel } from "@/lib/format";
import { useStore } from "@/lib/store";

/** Hold and showing are one step: the plot is kept under your name for up to three days. */
export default function Hold() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { listing, setHold, sheet } = useStore();
  const l = listing(id);
  const [days, setDays] = useState(3);
  const [buyer, setBuyer] = useState(l?.hold?.buyer ?? "");
  const [showing, setShowing] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  if (!l) return <View className="flex-1 bg-background p-margin"><Text className="text-[17px] text-foreground">That plot is no longer on today's sheet.</Text></View>;
  const until = new Date(Date.now() + days * 86_400_000).toISOString();

  const confirm = async () => {
    setBusy(true); setProblem("");
    try {
      const held = await placeFieldHold({ listingId: l.id, days, ...(buyer.trim() ? { buyerName: buyer.trim() } : {}), ...(showing.trim() ? { showing: `${l.ref} ${gardenName(l)}, ${l.cemetery} — ${showing.trim()}` } : {}) });
      setHold(l.id, { until: held.until, by: sheet?.me.name ?? "You", buyer: buyer.trim(), mine: true });
      success();
      router.back();
      toast.show({ message: `${l.ref} is held until ${untilLabel(held.until)}`, action: { label: "Undo", onPress: () => { setHold(l.id, null); releaseFieldHold({ listingId: l.id }).catch(() => undefined); } } });
    } catch (e) {
      setProblem(e instanceof ApiError && e.status === 409 ? "Someone else is already holding this plot." : "The hold did not go through. Check your signal and try again.");
    } finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 28, paddingBottom: insets.bottom + 20, gap: 12 }}>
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
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
