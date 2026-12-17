import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AgreementProgress } from "@/components/app/AgreementCard";
import { CallButtons } from "@/components/app/CallButtons";
import { Icon } from "@/components/app/Icon";
import { Action, Label, Serif, Tag } from "@/components/app/parts";
import { gardenName, kindName } from "@/components/app/PlotCard";
import { SpacePicker } from "@/components/app/SpacePicker";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { ApiError, cancelFieldAgreement, draftFieldAgreement, issueFieldAgreement } from "@/lib/api.gen";
import { success } from "@/lib/haptics";
import { askAssistant } from "@/lib/assistant";
import { money, serverMessage, statusLabel } from "@/lib/format";
import { readable } from "@/lib/layout";
import { totalFor, useSpaceChoice } from "@/lib/spaces";
import { type Agreement, useStore } from "@/lib/store";
import { hairline, useThemeColors } from "@/lib/theme";
import { goBack } from "@/lib/nav";

const STEPS = [["draft", "Drafted"], ["sent", "With buyer"], ["buyer_signed", "Signed"], ["countersigned", "With office"]] as const;
const reached = (status: string) => ({ draft: 0, sent: 1, viewed: 1, buyer_signed: 2, countersigned: 3, paid: 3 }[status] ?? 0);

/** The standard purchase agreement for one plot: fill in the buyer, check the figures, then send it or sign here. */
export default function AgreementScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const params = useLocalSearchParams<{ id: string; agreement?: string; spaces?: string; picked?: string; name?: string; email?: string }>();
  const { listing, deals, addAgreement, removeAgreement, loading } = useStore();
  const l = listing(params.id);
  const [made, setMade] = useState<Agreement | null>(null);
  // The office's copy wins once it arrives, so a signature made a moment ago shows here without reopening.
  // A plot has one agreement at a time: opened to write a new one while yours is still in play, the screen shows that one.
  const inPlay = params.agreement || made ? undefined : deals?.agreements.find(a => a.mine && a.listingId === params.id && ["draft", "sent", "viewed"].includes(a.status));
  const agreement = deals?.agreements.find(a => a.id === (made?.id ?? params.agreement)) ?? made ?? inPlay ?? null;
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [name, setName] = useState(params.name ?? "");
  const [email, setEmail] = useState(params.email ?? "");
  const [which, setWhich] = useState("");
  const [phone, setPhone] = useState("");
  const choice = useSpaceChoice(l, { spaces: params.spaces, picked: params.picked });
  const spaces = choice.n;
  // A part of a listing whose spaces the record does not number: the agent writes which ones, as on the deed.
  const mustSayWhich = !!l && !choice.named && spaces < l.spaces;
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  const [confirmEmail, setConfirmEmail] = useState(false);

  const total = l ? totalFor(l, spaces) ?? 0 : 0;
  const draft = async () => {
    if (!l) return;
    if (spaces < 1) { setProblem("Choose which spaces the buyer is taking."); return; }
    const typed = which.split(/,|&|\band\b/i).map(x => x.trim()).filter(Boolean);
    if (mustSayWhich && typed.length !== spaces) { setProblem(`Write which ${spaces === 1 ? "space" : `${spaces} spaces`} the buyer is taking, as numbered on the deed.`); return; }
    if (name.trim().length < 2) { setProblem("Enter the buyer's full legal name."); return; }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setProblem("Enter the buyer's email; their copy and signing link go there."); return; }
    setBusy("draft"); setProblem("");
    try {
      const a = await draftFieldAgreement({ listingId: l.id, buyerName: name.trim(), buyerEmail: email.trim(), spaces, ...(choice.named && spaces < l.spaces ? { spaceLabels: choice.labels } : mustSayWhich ? { spaceLabels: typed } : {}), ...(phone.trim() ? { buyerPhone: phone.trim() } : {}) });
      setMade(a); addAgreement(a); success();
    } catch (e) {
      setProblem(e instanceof ApiError && e.status === 409 ? serverMessage(e) || "There is already an agreement for this plot. Cancel it under Deals before writing a new one." : "The agreement could not be drafted. Check your signal and try again.");
    } finally { setBusy(""); }
  };
  const issue = async (emailIt: boolean) => {
    if (!agreement) return;
    setBusy(emailIt ? "email" : "sign"); setProblem(""); setConfirmEmail(false);
    try {
      const a = agreement.signUrl && !emailIt ? agreement : await issueFieldAgreement({ id: agreement.id, email: emailIt });
      setMade(a); addAgreement(a);
      if (emailIt) { success(); toast.show({ message: `Emailed to ${a.buyerEmail}` }); }
      else if (a.signUrl) router.push({ pathname: "/sign/[id]", params: { id: a.id } });
    } catch (e) { setProblem(e instanceof ApiError && e.status === 409 && serverMessage(e) ? serverMessage(e) : emailIt ? "The email did not send. Nothing went to the buyer; try again." : "The signing page could not be opened. Try again."); }
    finally { setBusy(""); }
  };

  const cancel = async () => {
    if (!agreement) return;
    setBusy("cancel"); setProblem("");
    try {
      await cancelFieldAgreement({ id: agreement.id });
      removeAgreement(agreement.id); success();
      goBack();
      toast.show({ message: `Agreement cancelled${agreement.ref ? `. ${agreement.ref} can be written up again` : ""}` });
    } catch (e) { setProblem(e instanceof ApiError && serverMessage(e) ? serverMessage(e) : "The agreement could not be cancelled. Check your signal and try again."); }
    finally { setBusy(""); setConfirmCancel(false); }
  };

  const header = (title: string) => (
    <View className="flex-row items-center px-stack" style={{ paddingTop: Platform.OS === "ios" ? 12 : insets.top + 4, paddingBottom: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => goBack()} className="h-[44px] w-[44px] items-center justify-center active:opacity-60"><Icon sf="xmark" md="close" size={18} /></Pressable>
      <Text className="flex-1 text-center text-[16px] font-semibold text-foreground">{title}</Text><View className="w-[44px]" />
    </View>
  );
  const row = (k: string, v: string, strong?: boolean) => <View className="flex-row justify-between py-[6px]"><Text className={`text-[16px] ${strong ? "font-bold text-foreground" : "text-muted-foreground"}`}>{k}</Text><Text className={`text-[16px] text-foreground ${strong ? "font-bold" : ""}`} style={{ fontVariant: ["tabular-nums"] }}>{v}</Text></View>;

  if (agreement) {
    const step = reached(agreement.status);
    const open = ["draft", "sent", "viewed"].includes(agreement.status);
    // Another buyer has signed for this plot: this agreement can no longer go out or be signed.
    const taken = !!listing(agreement.listingId)?.underAgreement;
    return (
      <View className="flex-1 bg-background">
        {header(`Agreement${agreement.ref ? ` · ${agreement.ref}` : ""}`)}
        <ScrollView contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 32, gap: 12 }]}>
          <View className="rounded-card bg-card p-inset" style={{ borderWidth: hairline, borderColor: c.border }}>
            <View className="flex-row items-start gap-item">
              <Icon sf="doc.text" md="description" size={30} color={c.primary} />
              <View className="flex-1 gap-[2px]"><Serif size={22}>Purchase agreement</Serif><Label>{agreement.garden ? `${agreement.garden} · ` : ""}{agreement.cemetery}</Label><Label>Buyer: {agreement.buyerName} · {agreement.buyerEmail}</Label><AgreementProgress agreement={agreement} /></View>
            </View>
            {agreement.description ? <View className="mt-item pt-item" style={{ borderTopWidth: hairline, borderTopColor: c.border }}><Label>Property, as the agreement words it</Label><Text className="mt-inline text-[16px] leading-[22px] text-foreground">{agreement.description}</Text></View> : null}
            <View className="mt-item pt-stack" style={{ borderTopWidth: hairline, borderTopColor: c.border }}>
              {row(`Property · ${agreement.spaces} ${agreement.spaces === 1 ? "space" : "spaces"}`, money(agreement.property))}
              {row("Transfer fee, once", money(agreement.transferFee))}
              {row("Buyer total", money(agreement.total), true)}
            </View>
          </View>
          <View className="flex-row justify-between px-stack py-stack">
            {STEPS.map(([key, label], i) => (
              <View key={key} className="items-center gap-inline">
                <View className={`h-[24px] w-[24px] items-center justify-center rounded-full ${i <= step ? "bg-primary" : ""}`} style={i <= step ? undefined : { borderWidth: 1.5, borderColor: c.border }}>
                  {i <= step ? <Icon sf="checkmark" md="check" size={13} color={c.primaryForeground} /> : null}</View>
                <Text className={`text-[12px] ${i <= step ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{label}</Text>
              </View>
            ))}
          </View>
          {open && taken ? <Label>Another buyer has already signed for this plot, so this agreement can no longer be sent or signed. Call the office if that is a surprise.</Label> : open ? <>
            <Label>{agreement.status === "draft" ? "Check the figures. Nothing has gone to the buyer yet." : agreement.emailedAt ? "The buyer has it by email. They can sign from there, or here on this phone." : "Not emailed yet. Have the buyer sign here on this phone, or email it to them."}</Label>
            <Action kind="primary" sf="signature" md="draw" label="Sign on this phone" busy={busy === "sign"} onPress={() => void issue(false)} />
            <Label>Hand them the phone. It opens here in the app: the same agreement and fields as the emailed link. They fill in their details, read it and sign with a finger, and it is recorded with the office at once.</Label>
            {confirmEmail ? (
              <View className="gap-stack rounded-control bg-secondary p-inset">
                <Text className="text-[16px] leading-[22px] text-foreground">Email the agreement and signing link to {agreement.buyerEmail}?</Text>
                <View className="flex-row gap-stack"><Action className="flex-1" kind="primary" label="Send it" busy={busy === "email"} onPress={() => void issue(true)} /><Action className="flex-1 bg-card" label="Not yet" onPress={() => setConfirmEmail(false)} /></View>
              </View>
            ) : <Action sf="envelope" md="mail" label={agreement.emailedAt ? "Email it again" : "Email to buyer"} busy={busy === "email"} onPress={() => setConfirmEmail(true)} />}
          </> : (
            <><Tag label={statusLabel[agreement.status] ?? "In progress"} tone="good" />
              <Label>{agreement.status === "buyer_signed" ? "The buyer has signed. The office countersigns and sends the executed copy with the payment link." : "The office has the signed agreement; payment and transfer are handled from there."}</Label>
              {agreement.signUrl ? <Action sf="doc.text" md="description" label="Open the signed agreement" onPress={() => router.push({ pathname: "/sign/[id]", params: { id: agreement.id } })} /> : null}</>
          )}
          {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
          {open ? (confirmCancel ? (
            <View className="gap-stack rounded-control bg-secondary p-inset">
              <Text className="text-[16px] leading-[22px] text-foreground">Cancel this agreement with {agreement.buyerName || "the buyer"}? {agreement.status === "draft" ? "" : "Their signing link stops working. "}The plot can then be written up for someone else.</Text>
              <View className="flex-row gap-stack"><Action className="flex-1 bg-card" label="Cancel it" busy={busy === "cancel"} onPress={() => void cancel()} /><Action className="flex-1" kind="primary" label="Keep it" onPress={() => setConfirmCancel(false)} /></View>
            </View>
          ) : <><Action sf="xmark.circle" md="cancel" label="Cancel this agreement" onPress={() => setConfirmCancel(true)} />
            <Label>A plot has one agreement at a time. To write a new one for it, cancel this one first.</Label></>) : null}
          <Label className="mt-stack">A question about this agreement?</Label>
          <CallButtons />
          <Action kind="plain" label="Ask the office to book the transfer" onPress={() => askAssistant(`Ask the office to book the transfer for ${agreement.ref || agreement.cemetery}, buyer ${agreement.buyerName}`)} />
        </ScrollView>
      </View>
    );
  }

  if (!l) return <View className="flex-1 bg-background">{header("Purchase agreement")}<View className="gap-item p-margin"><Text className="text-[17px] leading-[24px] text-foreground">{loading ? "Opening the sheet…" : "That plot is no longer on today's sheet. It may have sold or been withdrawn."}</Text><Action label="Back" onPress={goBack} className="self-start" /></View></View>;
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      {header("Purchase agreement")}
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { padding: 20, paddingBottom: insets.bottom + 32, gap: 12 }]}>
        <Serif size={26}>{gardenName(l)}</Serif>
        <Label>{l.cemetery} · {l.ref} · {l.property}</Label>
        <Label>The agreement names the exact spaces chosen below and the buyer total for them.</Label>
        <Text className="mt-stack text-[15px] font-semibold text-foreground">Buyer's full legal name</Text>
        <Input value={name} onChangeText={setName} placeholder="As it should appear on the deed" autoCapitalize="words" textContentType="name" autoComplete="name" className="bg-card" />
        <Text className="text-[15px] font-semibold text-foreground">Email for their copy</Text>
        <Input value={email} onChangeText={setEmail} placeholder="name@email.com" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" className="bg-card" />
        <Text className="text-[15px] font-semibold text-foreground">Phone</Text>
        <Input value={phone} onChangeText={setPhone} placeholder="Optional" keyboardType="phone-pad" textContentType="telephoneNumber" autoComplete="tel" className="bg-card" />
        {l.spaces > 1 ? <View className="mt-stack rounded-card bg-card p-inset" style={{ borderWidth: hairline, borderColor: c.border }}><SpacePicker listing={l} choice={choice} /></View> : null}
        {mustSayWhich ? <><Text className="text-[15px] font-semibold text-foreground">Which {spaces === 1 ? "space" : `${spaces} spaces`}</Text>
          <Input value={which} onChangeText={setWhich} placeholder="As numbered on the deed: 3F, 3G" autoCapitalize="characters" autoCorrect={false} className="bg-card" /></> : null}
        <View className="mt-stack rounded-card bg-card p-inset" style={{ borderWidth: hairline, borderColor: c.border }}>
          {row(`${kindName(l)} · ${mustSayWhich && which.trim() ? `Spaces ${which.trim()}` : choice.phrase}`, spaces ? money(total - l.transferFee) : "—")}
          {row("Transfer fee, once", money(l.transferFee))}
          {row("Buyer total", spaces ? money(total) : "—", true)}
        </View>
        {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
        <Action kind="primary" label="Draft the agreement" busy={busy === "draft"} onPress={() => void draft()} className="mt-stack" />
        <Label>Drafted on the standard agreement. Nothing is sent until you choose to email it or sign here.</Label>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
