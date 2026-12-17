import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { agreementProgress, money } from "@/lib/format";
import type { Agreement } from "@/lib/store";
import { brand, hairline, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { Label, Serif } from "./parts";
import { Plaque } from "./Plaque";

export const openAgreement = (a: Agreement) => router.push({ pathname: "/agreement/[id]", params: { id: a.listingId, agreement: a.id } });
const done = (a: Agreement) => ["buyer_signed", "countersigned", "paid"].includes(a.status);

/** One line of progress for an agreement: an envelope once it is emailed, a pen once signed, a tick once paid. */
export function AgreementProgress({ agreement: a }: { agreement: Agreement }) {
  const c = useThemeColors();
  const good = done(a) || !!a.emailedAt;
  const [sf, md] = a.status === "paid" ? (["checkmark.seal.fill", "verified"] as const) : done(a) ? (["signature", "draw"] as const) : a.emailedAt ? (["envelope.fill", "mail"] as const) : (["doc.text", "description"] as const);
  return (
    <View className="flex-row items-center gap-inline">
      <Icon sf={sf} md={md} size={13} color={good ? c.primary : c.mutedForeground} />
      <Text className="flex-1 text-[13px] font-medium" style={{ color: good ? c.primary : c.mutedForeground }}>{agreementProgress(a)}</Text>
    </View>
  );
}

/** A purchase agreement tucked under the plot it is for (inside a hold card). */
export function AgreementLine({ agreement: a }: { agreement: Agreement }) {
  const c = useThemeColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Purchase agreement for ${a.buyerName || "a buyer to be named"}. ${agreementProgress(a)}`} onPress={() => openAgreement(a)}
      className="min-h-[56px] flex-row items-center gap-item rounded-control bg-secondary px-item py-stack active:opacity-70">
      <Icon sf="doc.text.fill" md="description" size={18} color={c.foreground} />
      <View className="flex-1 gap-[1px]">
        <Text numberOfLines={1} className="text-[15px] font-semibold text-foreground">Agreement · {a.buyerName || "buyer to be named"}</Text>
        <AgreementProgress agreement={a} />
      </View>
      <Text className="text-[15px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>{money(a.total)}</Text>
      <Icon sf="chevron.right" md="chevron_right" size={13} color={c.mutedForeground} />
    </Pressable>
  );
}

/** A purchase agreement on its own: which plot it is for first, then the buyer, how far it has got and the total. */
export function AgreementCard({ agreement: a, showAgent }: { agreement: Agreement; showAgent?: boolean }) {
  const c = useThemeColors();
  const plot = [a.garden, a.cemetery].filter(Boolean).join(" · ");
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Purchase agreement, ${plot}, ${a.buyerName}. ${agreementProgress(a)}`} onPress={() => openAgreement(a)}
      className="overflow-hidden rounded-card bg-card active:opacity-80" style={{ borderWidth: hairline, borderColor: c.border, boxShadow: brand.softShadow }}>
      <View className="flex-row items-center gap-item p-item">
        {a.photo ? <Image source={{ uri: a.photo }} style={{ width: 68, height: 68, borderRadius: 14 }} contentFit="cover" /> : <Plaque name={a.cemetery} height={68} width={68} />}
        <View className="flex-1 gap-[2px]">
          <Text numberOfLines={1} className="text-[12px] font-semibold tracking-[1.2px] text-muted-foreground">{a.status === "paid" ? "SOLD" : "AGREEMENT"}{a.ref ? ` · ${a.ref}` : ""}</Text>
          <Serif size={20}>{a.garden || a.cemetery}</Serif>
          <Label>{a.garden ? `${a.cemetery} · ` : ""}{a.buyerName || "Buyer to be named"}</Label>
        </View>
        <View className="items-end gap-[2px]">
          <Text className="text-[17px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>{money(a.total)}</Text>
          <Icon sf="chevron.right" md="chevron_right" size={13} color={c.mutedForeground} />
        </View>
      </View>
      <View className="gap-inline px-item pb-item">
        {a.description ? <Text numberOfLines={2} className="text-[14px] leading-[19px] text-foreground">{a.description}</Text> : null}
        <AgreementProgress agreement={a} />
        {showAgent && a.agent ? <Label>Written up by {a.agent}</Label> : null}
      </View>
    </Pressable>
  );
}
