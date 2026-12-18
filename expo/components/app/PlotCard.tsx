import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { money } from "@/lib/format";
import type { Listing } from "@/lib/store";
import { useStore } from "@/lib/store";
import { brand, hairline, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { KindIcon } from "./KindIcon";
import { Action, Label, Serif } from "./parts";
import { Plaque } from "./Plaque";
import { Ready, readyLabel } from "./Ready";

export const gardenName = (l: Listing) => l.garden || l.section || "Section on request";
export const kindName = (l: Listing) => l.property.replace(/^\d+\s+/, "").replace(/^./, c => c.toUpperCase()).replace(/s$/, "");
export const plotLine = (l: Listing) => `${kindName(l)} · ${l.spaces} ${l.spaces === 1 ? "space" : "spaces"} · ${l.ref}`;
/** "Spaces 1, 2, 3 and 4" when the record names them. */
export const spacesLine = (l: Listing) => (l.spaceLabels.length ? `Space${l.spaceLabels.length > 1 ? "s" : ""} ${l.spaceLabels.join(", ")}` : `${l.spaces} ${l.spaces === 1 ? "space" : "spaces"}`);

/** A plot as it appears in an answer or a shelf: the grounds (or the cemetery's lane sign), the garden's name, the price, and the two things to do. */
export function PlotCard({ listing, width }: { listing: Listing; width: number }) {
  const c = useThemeColors();
  const { saved } = useStore();
  const open = () => router.push({ pathname: "/plot/[id]", params: { id: listing.id } });
  const top = Math.round(width * 0.44);
  return (
    <View className="overflow-hidden rounded-card bg-card" style={{ width, borderWidth: hairline, borderColor: c.border, boxShadow: brand.softShadow }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${gardenName(listing)}, ${listing.cemetery}, ${money(listing.perSpace)} for one space. ${readyLabel(listing)}`} onPress={open} className="active:opacity-80">
        <View>
          {listing.photo ? <Image source={{ uri: listing.photo }} style={{ width: "100%", height: top }} contentFit="cover" transition={150} /> : <Plaque name={listing.cemetery} city={listing.city} height={top} />}
          {listing.photo ? (
            <View className="absolute bottom-stack left-stack rounded-full px-stack py-[3px]" style={{ backgroundColor: brand.scrim }}>
              <Text numberOfLines={1} className="text-[11px] font-medium" style={{ color: brand.nightInk }}>{listing.cemetery}</Text>
            </View>
          ) : null}
          <View className="absolute right-stack top-stack rounded-full" style={{ padding: 2, backgroundColor: c.card }}><Ready listing={listing} size={24} /></View>
        </View>
        <View className="gap-inline px-inset pt-item">
          <View className="flex-row items-start gap-stack">
            <View className="flex-1"><Serif size={21}>{gardenName(listing)}</Serif></View>
            {saved.includes(listing.id) ? <Icon sf="bookmark.fill" md="bookmark" size={16} color={c.primary} /> : null}
          </View>
          <View className="flex-row items-center gap-stack"><KindIcon listing={listing} size={34} /><View className="flex-1"><Label>{plotLine(listing)}</Label></View></View>
          <View className="mt-inline flex-row flex-wrap items-baseline gap-stack">
            <Text className="text-[22px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"], letterSpacing: -0.3 }}>{money(listing.perSpace)}</Text>
            {listing.spaces > 1 ? <Label>for one space</Label> : null}
            {listing.savingsPercent ? <Text className="text-[13px] font-semibold text-primary">{listing.savingsPercent}% below the cemetery</Text> : null}
          </View>
          {listing.spaces > 1 && listing.allSpaces ? <Label>All {listing.spaces} together {money(listing.allSpaces)}</Label> : null}
        </View>
      </Pressable>
      <View className="flex-row gap-stack p-inset pt-item">
        <Action className="flex-1" kind="primary" sf="lock" md="lock" label={listing.hold?.mine ? "Held" : "Hold"} disabled={(!!listing.hold && !listing.hold.mine) || listing.underAgreement}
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
    <Pressable accessibilityRole="button" accessibilityLabel={`${gardenName(listing)}, ${listing.property}, ${listing.ref}, ${money(listing.perSpace)}. ${readyLabel(listing)}`} onPress={onPress ?? (() => router.push({ pathname: "/plot/[id]", params: { id: listing.id } }))} className="min-h-[72px] flex-row items-center gap-item px-margin py-item active:bg-secondary">
      <View>
        {listing.photo
          ? <Image source={{ uri: listing.photo }} style={{ width: 56, height: 56, borderRadius: 14 }} contentFit="cover" />
          : <Plaque name={listing.cemetery} height={56} width={56} />}
        {/* Ready, waiting on paperwork or held: one small mark on the corner of the picture. The plot's page says it in words. */}
        <View className="absolute rounded-full bg-background" style={{ right: -5, bottom: -5, padding: 2 }}><Ready listing={listing} size={20} /></View>
      </View>
      <View className="flex-1 gap-[2px]">
        <Serif size={18}>{gardenName(listing)}</Serif>
        <View className="flex-row items-center gap-[6px]"><KindIcon listing={listing} size={26} /><View className="flex-1"><Label>{showCemetery ? `${listing.cemetery} · ` : ""}{listing.property} · {listing.ref}</Label></View></View>
        {listing.hold && !listing.hold.mine ? <Label>Held by {listing.hold.by}</Label> : null}
      </View>
      <View className="items-end">
        <Text className="text-[17px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>{money(listing.perSpace)}</Text>
        <Label>{listing.spaces > 1 ? "for one" : "total"}</Label>
      </View>
    </Pressable>
  );
}
