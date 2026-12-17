import { Pressable, Text, View } from "react-native";

import { tick } from "@/lib/haptics";
import type { SpaceChoice } from "@/lib/spaces";
import type { Listing } from "@/lib/store";
import { brand, useThemeColors } from "@/lib/theme";

/** Choose the exact spaces of a listing (3F, 3G), or how many when the record does not name them. */
export function SpacePicker({ listing, choice, night }: { listing: Listing; choice: SpaceChoice; night?: boolean }) {
  const c = useThemeColors();
  if (listing.spaces < 2) return null;
  const on = night ? brand.nightInk : c.primary, onInk = night ? brand.night : c.primaryForeground;
  const off = night ? brand.nightCard : c.secondary, offInk = night ? brand.nightInk : c.foreground, soft = night ? brand.nightMuted : c.mutedForeground;
  const items = choice.named ? listing.spaceLabels : listing.totals.map((_, i) => String(i + 1));
  const whole = choice.n === listing.spaces;
  return (
    <View className="gap-stack">
      <View className="min-h-[24px] flex-row items-center justify-between">
        <Text className="text-[13px] font-semibold tracking-[1.2px]" style={{ color: soft }}>{choice.named ? "WHICH SPACES" : "HOW MANY SPACES"}</Text>
        {choice.named && !whole ? <Text accessibilityRole="button" onPress={() => { tick(); choice.all(); }} className="py-inline text-[14px] font-semibold" style={{ color: night ? brand.sageOnNight : c.primary }}>All {listing.spaces}</Text> : null}
      </View>
      <View className="flex-row flex-wrap gap-stack">
        {items.map((label, i) => {
          const selected = choice.named ? choice.picked.includes(i) : choice.n === i + 1;
          return (
            <Pressable key={label} accessibilityRole={choice.named ? "checkbox" : "button"} accessibilityState={choice.named ? { checked: selected } : { selected }} aria-checked={choice.named ? selected : undefined}
              accessibilityLabel={choice.named ? `Space ${label}` : `${label} ${i ? "spaces" : "space"}`}
              onPress={() => { tick(); if (choice.named) choice.toggle(i); else choice.setCount(i + 1); }}
              className="min-h-[46px] min-w-[46px] items-center justify-center rounded-control px-item active:opacity-80" style={{ backgroundColor: selected ? on : off }}>
              <Text className="text-[16px] font-semibold" style={{ color: selected ? onInk : offInk, fontVariant: ["tabular-nums"] }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text className="text-[13px] leading-[18px]" style={{ color: soft }}>
        {choice.n === 0 ? "Tap the spaces the buyer is taking." : choice.named ? `${choice.phrase}${whole ? ", the whole listing" : ` of ${listing.spaces}`}. The agreement names exactly these.` : whole ? "The whole listing." : "The record does not number these spaces; say which on the agreement."}
      </Text>
    </View>
  );
}
