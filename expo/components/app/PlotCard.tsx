import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { money } from "@/lib/format";
import type { Listing } from "@/lib/store";
import { useStore } from "@/lib/store";
import { brand, hairline, useThemeColors } from "@/lib/theme";

import { Action, Label, Serif, Tag } from "./parts";
import { Icon } from "./Icon";

export const gardenName = (l: Listing) => l.garden || l.section || "Section on request";
export const plotLine = (l: Listing) => `${l.property.replace(/^\d+\s+/, "").replace(/^./, c => c.toUpperCase()).replace(/s$/, "")} · ${l.spaces} ${l.spaces === 1 ? "space" : "spaces"} · ${l.ref}`;

/** A plot as it appears in an answer or a shelf: the grounds, the garden's name, the price, and the two things to do. */
export function PlotCard({ listing, width }: { listing: Listing; width: number }) {
  const c = useThemeColors();
  const { saved } = useStore();
  const open = () => router.push({ pathname: "/plot/[id]", params: { id: listing.id } });
  return (
    <View className="overflow-hidden rounded-card bg-card" style={{ width, borderWidth: hairline, borderColor: c.border }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${gardenName(listing)}, ${listing.cemetery}, ${money(listing.perSpace)} per space`} onPress={open} className="active:opacity-80">
        {listing.photo ? (
          <View>
            <Image source={{ uri: listing.photo }} style={{ width: "100%", height: Math.round(width * 0.42) }} contentFit="cover" transition={150} />
            <View className="absolute bottom-stack left-stack rounded-full px-stack py-[3px]" style={{ backgroundColor: brand.scrim }}>
              <Text className="text-[11px] font-medium" style={{ color: brand.nightInk }}>{listing.cemetery} · grounds</Text>
            </View>
          </View>
        ) : (
          <View className="flex-row items-center gap-stack bg-secondary px-inset py-item">
            <Icon sf="leaf" md="park" size={15} color={c.mutedForeground} />
            <Text numberOfLines={1} className="flex-1 text-[13px] text-muted-foreground">{listing.cemetery}, {listing.city}</Text>
          </View>
        )}
        <View className="gap-inline px-inset pt-item">
          <View className="flex-row items-start gap-stack">
            <View className="flex-1"><Serif size={21}>{gardenName(listing)}</Serif></View>
            {saved.includes(listing.id) ? <Icon sf="bookmark.fill" md="bookmark" size={16} color={c.primary} /> : null}
          </View>
          <Label>{plotLine(listing)}</Label>
          <View className="mt-inline flex-row flex-wrap items-center gap-stack">
            <Text className="text-[20px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>{money(listing.perSpace)}</Text>
            {listing.spaces > 1 ? <Label>each</Label> : null}
            {listing.hold ? <Tag label="On hold" tone="held" /> : listing.savingsPercent ? <Tag label={`${listing.savingsPercent}% below cemetery`} tone="good" /> : null}
          </View>
        </View>
      </Pressable>
      <View className="flex-row gap-stack p-inset pt-item">
        <Action className="flex-1" kind="primary" sf="lock" md="lock" label={listing.hold?.mine ? "Held" : "Hold"} disabled={!!listing.hold && !listing.hold.mine}
          onPress={() => router.push({ pathname: "/hold/[id]", params: { id: listing.id } })} />
        <Action className="flex-1" label="Details" onPress={open} />
      </View>
    </View>
  );
}

/** The same plot as one line of the sheet. */
export function PlotRow({ listing, showCemetery = true, onPress }: { listing: Listing; showCemetery?: boolean; onPress?: () => void }) {
  const c = useThemeColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress ?? (() => router.push({ pathname: "/plot/[id]", params: { id: listing.id } }))} className="min-h-[72px] flex-row items-center gap-item px-margin py-item active:bg-secondary">
      {listing.photo
        ? <Image source={{ uri: listing.photo }} style={{ width: 56, height: 56, borderRadius: 12 }} contentFit="cover" />
        : <View className="h-[56px] w-[56px] items-center justify-center rounded-control bg-secondary"><Icon sf="leaf" md="park" size={20} color={c.mutedForeground} /></View>}
      <View className="flex-1 gap-[2px]">
        <Serif size={18}>{gardenName(listing)}</Serif>
        <Label>{showCemetery ? `${listing.cemetery} · ` : ""}{listing.property} · {listing.ref}</Label>
        <Text className="text-[13px]" style={{ color: listing.hold ? c.foreground : listing.availability === "Ready now" ? c.primary : c.mutedForeground }}>
          {listing.hold ? `On hold · ${listing.hold.by}` : listing.availability}
        </Text>
      </View>
      <View className="items-end">
        <Text className="text-[17px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>{money(listing.perSpace)}</Text>
        <Label>{listing.spaces > 1 ? "each" : "total"}</Label>
      </View>
    </Pressable>
  );
}
