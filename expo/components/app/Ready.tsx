import { Text, View } from "react-native";

import type { Listing } from "@/lib/store";
import { brand, useAppColorScheme, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

type Status = Pick<Listing, "availability" | "hold" | "underAgreement">;

/** What the mark means, in words: used as the label in full and read out for the small mark. */
export const readyLabel = (l: Status) => (l.underAgreement ? "Sale pending" : l.hold ? (l.hold.mine ? "Your hold" : "On hold") : l.availability === "Ready now" ? "Ready now" : `Paperwork ${l.availability}`);

/**
 * How soon a plot can transfer. In lists it is only a small mark (a green tick when ready now, an amber clock while paperwork
 * is coming, a lock when held), so a page of plots stays quiet; the plot's own page spells it out with `full`.
 */
export function Ready({ listing, night, full, size = 22 }: { listing: Status; night?: boolean; full?: boolean; size?: number }) {
  const c = useThemeColors();
  const dark = useAppColorScheme() === "dark" || !!night;
  const held = listing.underAgreement || !!listing.hold;
  const ready = !held && listing.availability === "Ready now";
  const amber = dark ? brand.amberOnNight : brand.amber;
  const fill = held ? (night ? brand.nightInk : c.foreground) : ready ? (night ? brand.sageOnNight : c.primary) : "transparent";
  const ink = held ? (night ? brand.night : c.background) : ready ? (night ? brand.night : c.primaryForeground) : amber;
  const label = readyLabel(listing);

  if (!full) {
    return (
      <View accessible accessibilityLabel={label} className="items-center justify-center rounded-full" style={{ width: size, height: size, backgroundColor: held || ready ? fill : night ? brand.scrim : c.card, borderWidth: held || ready ? 0 : 1.5, borderColor: amber }}>
        {held ? <Icon sf="lock.fill" md="lock" size={size * 0.52} color={ink} /> : ready ? <Icon sf="checkmark" md="check" size={size * 0.6} color={ink} /> : <Icon sf="clock" md="schedule" size={size * 0.6} color={amber} />}
      </View>
    );
  }
  return (
    <View className="flex-row items-center gap-[5px] self-start rounded-full px-[9px] py-[4px]" style={{ backgroundColor: held || ready ? fill : night ? brand.scrim : "transparent", borderWidth: held || ready ? 0 : 1, borderColor: amber }}>
      {held ? <Icon sf="lock.fill" md="lock" size={11} color={ink} /> : ready ? <Icon sf="checkmark.circle.fill" md="check_circle" size={12} color={ink} /> : <Icon sf="clock" md="schedule" size={12} color={amber} />}
      <Text className="text-[13px] font-semibold" style={{ color: ink }}>{label}</Text>
    </View>
  );
}
