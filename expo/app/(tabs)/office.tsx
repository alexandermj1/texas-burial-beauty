import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from "react-native";

import { CallButtons } from "@/components/app/CallButtons";
import { Icon } from "@/components/app/Icon";
import { NO_RING } from "@/lib/focusRing";
import { Action, Chip, Label, StatusShade } from "@/components/app/parts";
import { useToast } from "@/components/ui/Toast";
import { askFieldOffice } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useTabEdges } from "@/lib/screen";
import { useStore } from "@/lib/store";
import { signOut } from "@/lib/supabase-auth";
import { hairline, serif, useThemeColors } from "@/lib/theme";

const KINDS = ["Book a transfer", "Arrange a showing", "Check a file", "Call a family", "Something else"];

export default function Office() {
  const c = useThemeColors();
  const edges = useTabEdges();
  const toast = useToast();
  const { sheet, deals, addRequest } = useStore();
  const [kind, setKind] = useState(KINDS[0]!);
  const [detail, setDetail] = useState("");
  const [busy, setBusy] = useState(false);
  const requests = deals?.requests ?? [];

  const send = async () => {
    if (detail.trim().length < 3) { toast.show({ message: "Say which plot or family it is for." }); return; }
    setBusy(true);
    try {
      const firstLine = detail.trim().split("\n")[0]!.slice(0, 120);
      addRequest(await askFieldOffice({ title: `${kind}: ${firstLine}`, detail: detail.trim() }));
      setDetail(""); toast.show({ message: "Sent. It is on the office task list." });
    } catch { toast.show({ message: "That did not reach the office. Your note is still here; try again." }); }
    finally { setBusy(false); }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { paddingTop: edges.top + 16, paddingHorizontal: 20, paddingBottom: edges.bottom + 32 }]}>
        <Text className="text-foreground" style={{ fontFamily: serif, fontSize: 34, lineHeight: 40 }}>Office</Text>
        <Label className="mt-inline">Ring for anything urgent. Requests that can wait go onto the office task list.</Label>

        <View className="mt-margin"><CallButtons full /></View>
        <Text className="pb-stack pt-group text-[20px] font-bold text-foreground">Send a request</Text>

        <View className="flex-row flex-wrap gap-stack">{KINDS.map(k => <Chip key={k} label={k} selected={kind === k} onPress={() => setKind(k)} />)}</View>
        <TextInput value={detail} onChangeText={setDetail} multiline placeholder="Which plot or family, and what you need. For example: DFW-56 for Maria Delgado, family wants to transfer next week." placeholderTextColor={c.mutedForeground}
          accessibilityLabel="Your request" textAlignVertical="top" className="mt-item min-h-[120px] rounded-control bg-card p-inset text-[17px] leading-[23px] text-foreground" selectionColor={c.primary} style={{ borderWidth: hairline, borderColor: c.border, ...NO_RING }} />
        <Action kind="primary" sf="paperplane" md="send" label="Send to the office" busy={busy} onPress={() => void send()} className="mt-item" />

        <Text className="pb-item pt-group text-[20px] font-bold text-foreground">Your requests</Text>
        {requests.length ? requests.map((r, i) => (
          <View key={r.id} className="flex-row items-start gap-item py-item" style={i ? { borderTopWidth: hairline, borderTopColor: c.border } : undefined}>
            <View className="pt-[2px]"><Icon sf={r.done ? "checkmark.circle.fill" : "clock"} md={r.done ? "check_circle" : "schedule"} size={20} color={r.done ? c.primary : c.mutedForeground} /></View>
            <View className="flex-1 gap-[2px]"><Text className="text-[17px] leading-[22px] text-foreground">{r.title}</Text>
              <Label>{r.done ? "Done by the office" : "With the office"} · {new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</Label></View>
          </View>
        )) : <Text className="text-[15px] leading-[21px] text-muted-foreground">Nothing sent yet. When the office finishes a request it shows here as done.</Text>}

        <View className="mt-pause gap-stack">
          {sheet ? <Label>Signed in as {sheet.me.name} · {sheet.me.email}</Label> : null}
          <Action sf="rectangle.portrait.and.arrow.right" md="logout" label="Sign out" onPress={() => void signOut()} className="self-start" />
        </View>
      </ScrollView>
      <StatusShade />
    </KeyboardAvoidingView>
  );
}
