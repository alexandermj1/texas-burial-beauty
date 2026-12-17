import { Image } from "expo-image";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { timeLeft, untilLabel } from "@/lib/format";
import type { Agreement, Listing } from "@/lib/store";
import { brand, hairline, useThemeColors } from "@/lib/theme";

import { AgreementLine } from "./AgreementCard";
import { Icon } from "./Icon";
import { Label, Serif } from "./parts";
import { Plaque } from "./Plaque";
import { gardenName } from "./PlotCard";

const THREE_DAYS = 3 * 86_400_000;

/** A plot you are holding: what it is, who it is for, how long is left, and any purchase agreement already started for it. */
export function HoldCard({ listing, agreements = [], children }: { listing: Listing; agreements?: Agreement[]; children?: ReactNode }) {
  const c = useThemeColors();
  const hold = listing.hold;
  if (!hold) return null;
  const left = Math.max(0, Math.min(1, (new Date(hold.until).getTime() - Date.now()) / THREE_DAYS));
  return (
    <View className="overflow-hidden rounded-card bg-card" style={{ borderWidth: hairline, borderColor: c.border, boxShadow: brand.softShadow }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Your hold on ${gardenName(listing)}, ${timeLeft(hold.until)} left`} onPress={() => router.push({ pathname: "/plot/[id]", params: { id: listing.id } })} className="flex-row items-center gap-item p-item active:opacity-70">
        {listing.photo ? <Image source={{ uri: listing.photo }} style={{ width: 68, height: 68, borderRadius: 14 }} contentFit="cover" /> : <Plaque name={listing.cemetery} height={68} width={68} />}
        <View className="flex-1 gap-[2px]">
          <View className="flex-row items-center gap-inline"><Icon sf="lock.fill" md="lock" size={11} color={c.primary} /><Text className="text-[12px] font-semibold tracking-[1.2px] text-primary">ON HOLD · {listing.ref}</Text></View>
          <Serif size={20}>{gardenName(listing)}</Serif>
          <Label>{listing.cemetery}{hold.buyer ? ` · for ${hold.buyer}` : ""}</Label>
        </View>
        <Icon sf="chevron.right" md="chevron_right" size={14} color={c.mutedForeground} />
      </Pressable>
      <View className="gap-stack px-item pb-item">
        <View className="h-[6px] overflow-hidden rounded-full bg-secondary"><View className="h-[6px] rounded-full bg-primary" style={{ width: `${Math.max(4, Math.round(left * 100))}%` }} /></View>
        <View className="flex-row justify-between"><Text className="text-[14px] font-semibold text-foreground">{timeLeft(hold.until)} left</Text><Label>until {untilLabel(hold.until)}</Label></View>
        {agreements.map(a => <AgreementLine key={a.id} agreement={a} />)}
        {children}
      </View>
    </View>
  );
}
