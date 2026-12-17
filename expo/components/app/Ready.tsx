import { Text, View } from "react-native";

import type { Listing } from "@/lib/store";
import { brand, useAppColorScheme, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

/** How soon a plot can transfer, readable at a glance: a filled green mark when it is ready now, an outlined amber clock when paperwork is still coming. */
export function Ready({ listing, night, compact }: { listing: Pick<Listing, "availability" | "hold" | "underAgreement">; night?: boolean; compact?: boolean }) {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark" || !!night;
  const size = compact ? "text-[12px]" : "text-[13px]";
  if (listing.underAgreement || listing.hold) {
    const label = listing.underAgreement ? "Sale pending" : listing.hold?.mine ? "Your hold" : "On hold";
    return (
      <View className="flex-row items-center gap-[5px] self-start rounded-full px-[9px] py-[4px]" style={{ backgroundColor: night ? brand.nightInk : c.foreground }}>
        <Icon sf="lock.fill" md="lock" size={11} color={night ? brand.night : c.background} />
        <Text className={`${size} font-semibold`} style={{ color: night ? brand.night : c.background }}>{label}</Text>
      </View>
    );
  }
  if (listing.availability === "Ready now") {
    return (
      <View className="flex-row items-center gap-[5px] self-start rounded-full px-[9px] py-[4px]" style={{ backgroundColor: night ? brand.sageOnNight : c.primary }}>
        <Icon sf="checkmark.circle.fill" md="check_circle" size={12} color={night ? brand.night : c.primaryForeground} />
        <Text className={`${size} font-semibold`} style={{ color: night ? brand.night : c.primaryForeground }}>Ready now</Text>
      </View>
    );
  }
  const amber = dark ? brand.amberOnNight : brand.amber;
  return (
    <View className="flex-row items-center gap-[5px] self-start rounded-full px-[9px] py-[3px]" style={{ borderWidth: 1, borderColor: amber, backgroundColor: night ? brand.scrim : "transparent" }}>
      <Icon sf="clock" md="schedule" size={12} color={amber} />
      <Text className={`${size} font-semibold`} style={{ color: amber }}>Paperwork {listing.availability}</Text>
    </View>
  );
}
