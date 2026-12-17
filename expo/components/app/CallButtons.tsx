import * as Linking from "expo-linking";
import { Pressable, Text, View } from "react-native";

import { phoneLabel } from "@/lib/format";
import { useStore } from "@/lib/store";
import { brand, hairline, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

// Used until the sheet has loaded; the sheet carries the current numbers.
const FALLBACK = [{ label: "Questions", name: "Simon", phone: "+13108040986" }, { label: "Office", name: "The office", phone: "+12142304740" }];

/** Ring Simon with a question, or the office line. `full` shows the numbers; otherwise two compact buttons side by side. */
export function CallButtons({ full, night }: { full?: boolean; night?: boolean }) {
  const c = useThemeColors();
  const { sheet } = useStore();
  const people = sheet?.contacts.length ? sheet.contacts : FALLBACK;
  const ink = night ? brand.nightInk : c.foreground, soft = night ? brand.nightMuted : c.mutedForeground;
  return (
    <View className={full ? "gap-stack" : "flex-row gap-stack"}>
      {people.map((p, i) => (
        <Pressable key={p.phone} accessibilityRole="button" accessibilityLabel={`Call ${p.name} on ${phoneLabel(p.phone)}`} onPress={() => void Linking.openURL(`tel:${p.phone}`)}
          className={`min-h-[52px] flex-row items-center gap-item rounded-control px-inset active:opacity-70 ${full ? "" : "flex-1"}`}
          style={{ backgroundColor: night ? brand.nightCard : i === 0 && full ? c.primary : c.card, borderWidth: night || (i === 0 && full) ? 0 : hairline, borderColor: c.border }}>
          <Icon sf="phone.fill" md="call" size={17} color={i === 0 && full && !night ? c.primaryForeground : night ? brand.sageOnNight : c.primary} />
          <View className="flex-1">
            <Text numberOfLines={1} className="text-[16px] font-semibold" style={{ color: i === 0 && full && !night ? c.primaryForeground : ink }}>Call {p.name === "The office" ? "the office" : p.name}</Text>
            {full ? <Text className="text-[13px]" style={{ color: i === 0 && !night ? c.primaryForeground : soft, opacity: i === 0 && !night ? 0.85 : 1 }}>{i === 0 ? "For any question · " : ""}{phoneLabel(p.phone)}</Text> : null}
          </View>
        </Pressable>
      ))}
    </View>
  );
}
