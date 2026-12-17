import { Pressable, Text, View } from "react-native";

import { money } from "@/lib/format";
import { brand, hairline, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { Label, Serif, Tag } from "./parts";

type Props = { title: string; cemetery: string; buyer: string; property: string; transferFee: number; total: number | null; status: string; drafted: boolean; missing?: string | undefined; onPress: () => void };

/** A purchase agreement as a sheet of paper in the conversation: who, what exactly, how much, and what is still missing. Tap to open it. */
export function AgreementOutline({ title, cemetery, buyer, property, transferFee, total, status, drafted, missing, onPress }: Props) {
  const c = useThemeColors();
  const line = (k: string, v: string, pending?: boolean) => (
    <View className="flex-row gap-item py-[7px]" style={{ borderTopWidth: hairline, borderTopColor: c.border }}>
      <Text className="w-[76px] text-[13px] text-muted-foreground">{k}</Text>
      <Text className={`flex-1 text-[15px] leading-[20px] ${pending ? "text-muted-foreground" : "text-foreground"}`}>{v}</Text>
    </View>
  );
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Purchase agreement, ${title}. Open it`} onPress={onPress} className="mx-margin overflow-hidden rounded-card bg-card active:opacity-80" style={{ borderWidth: hairline, borderColor: c.border, boxShadow: brand.softShadow }}>
      <View className="flex-row items-center gap-stack bg-secondary px-inset py-stack">
        <Icon sf="doc.text" md="description" size={15} color={c.foreground} />
        <Text className="flex-1 text-[12px] font-semibold tracking-[1.4px] text-foreground">PURCHASE AGREEMENT</Text>
        <Tag label={status} tone={drafted ? "good" : "plain"} />
      </View>
      <View className="px-inset pb-inset pt-item">
        <Serif size={21}>{title}</Serif>
        <Label className="mb-stack">{cemetery}</Label>
        {line("Buyer", buyer || "To be added", !buyer)}
        {line("Property", property)}
        {line("Transfer", `${money(transferFee)} cemetery fee, included once`)}
        <View className="flex-row items-end justify-between pt-item" style={{ borderTopWidth: hairline, borderTopColor: c.border }}>
          <View><Label>Buyer total</Label><Text className="text-[24px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"], letterSpacing: -0.4 }}>{money(total)}</Text></View>
          <View className="min-h-[44px] flex-row items-center gap-inline rounded-full bg-primary px-inset"><Text className="text-[15px] font-semibold text-primary-foreground">{drafted ? "Open" : "Finish it"}</Text><Icon sf="chevron.right" md="chevron_right" size={12} color={c.primaryForeground} /></View>
        </View>
        {missing ? <Label className="mt-stack">{missing}</Label> : null}
      </View>
    </Pressable>
  );
}
