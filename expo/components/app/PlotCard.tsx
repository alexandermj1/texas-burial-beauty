import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { money, priceBeforeFee } from "@/lib/format";
import type { Listing } from "@/lib/store";
import { useStore } from "@/lib/store";
import { brand, hairline, serif, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { KindTile, PlaceTile } from "./KindIcon";
import { Action, Label } from "./parts";
import { Plaque } from "./Plaque";
import { readyLabel } from "./Ready";

export const gardenName = (l: Listing) => l.garden || l.section || "Section on request";
export const kindName = (l: Listing) => l.property.replace(/^\d+\s+/, "").replace(/^./, c => c.toUpperCase()).replace(/s$/, "");
/** "Burial plot" for one space, "2 burial plots" for several: what it is, in the words the sheet uses. */
export const kindLine = (l: Listing) => (l.spaces > 1 ? l.property : kindName(l));
export const beforeFee = (l: Listing) => priceBeforeFee(l.perSpace, l.transferFee);
/** "Spaces 1, 2, 3 and 4" when the record names them. */
export const spacesLine = (l: Listing) => (l.spaceLabels.length ? `Space${l.spaceLabels.length > 1 ? "s" : ""} ${l.spaceLabels.join(", ")}` : `${l.spaces} ${l.spaces === 1 ? "space" : "spaces"}`);

/** A plot as it appears in an answer or a shelf: the grounds (or the cemetery's lane sign), what it is and the garden's name, both prices, and the two things to do. */
export function PlotCard({ listing, width }: { listing: Listing; width: number }) {
  const c = useThemeColors();
  const { saved } = useStore();
  const open = () => router.push({ pathname: "/plot/[id]", params: { id: listing.id } });
  const top = Math.round(width * 0.34);
  const several = listing.spaces > 1;
  return (
    <View className="overflow-hidden rounded-card bg-card" style={{ width, borderWidth: hairline, borderColor: c.border, boxShadow: brand.softShadow }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${gardenName(listing)}, ${kindLine(listing)}, ${listing.cemetery}. ${money(beforeFee(listing))}${several ? " for one space" : ""}, ${money(listing.perSpace)} with the transfer fee. ${readyLabel(listing)}`} onPress={open} className="active:opacity-80">
        <View>
          {listing.photo ? <Image source={{ uri: listing.photo }} style={{ width: "100%", height: top }} contentFit="cover" transition={150} /> : <Plaque name={listing.cemetery} city={listing.city} height={top} />}
          {listing.photo ? (
            <View className="absolute bottom-stack left-stack rounded-full px-stack py-[3px]" style={{ backgroundColor: brand.scrim }}>
              <Text numberOfLines={1} className="text-[11px] font-medium" style={{ color: brand.nightInk }}>{listing.cemetery}</Text>
            </View>
          ) : null}
          {saved.includes(listing.id) ? <View className="absolute right-stack top-stack h-[28px] w-[28px] items-center justify-center rounded-full" style={{ backgroundColor: brand.scrim }}><Icon sf="bookmark.fill" md="bookmark" size={14} color={brand.nightInk} /></View> : null}
        </View>
        <View className="gap-item px-inset pt-inset">
          <View className="flex-row items-center gap-item">
            <KindTile listing={listing} />
            <View className="flex-1 gap-[2px]">
              <Text numberOfLines={1} className="text-[12px] font-semibold uppercase text-primary" style={{ letterSpacing: 0.8 }}>{kindLine(listing)}</Text>
              <Text numberOfLines={2} className="text-foreground" style={{ fontFamily: serif, fontSize: 20, lineHeight: 24 }}>{gardenName(listing)}</Text>
            </View>
          </View>
          <View>
            <View className="flex-row flex-wrap items-baseline gap-stack">
              <Text className="text-[24px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"], letterSpacing: -0.3 }}>{money(beforeFee(listing))}</Text>
              {several ? <Label>for one space</Label> : null}
              {listing.savingsPercent ? <Text className="text-[13px] font-semibold text-primary">{listing.savingsPercent}% below the cemetery</Text> : null}
            </View>
            <Text className="mt-[2px] text-[14px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}><Text className="font-semibold text-foreground">{money(listing.perSpace)}</Text> with the {money(listing.transferFee)} transfer fee</Text>
            {several && listing.allSpaces ? <Label className="mt-[2px]">All {listing.spaces} together {money(listing.allSpaces)}, fee included</Label> : null}
          </View>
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

/** The same plot as one line of the sheet: the cemetery's photograph when the list runs across cemeteries, the kind picture inside one cemetery, the garden's name in full, and one price with the transfer fee already in it (the plot's own page breaks it out). */
export function PlotRow({ listing, showCemetery = true, lead = showCemetery ? "cemetery" : "kind", onPress }: { listing: Listing; showCemetery?: boolean; lead?: "cemetery" | "kind"; onPress?: () => void }) {
  const { cemetery } = useStore();
  const several = listing.spaces > 1;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${gardenName(listing)}, ${kindLine(listing)}${showCemetery ? `, ${listing.cemetery}` : ""}. ${money(listing.perSpace)}${several ? " for one space" : ""}, transfer fee included. ${readyLabel(listing)}`} onPress={onPress ?? (() => router.push({ pathname: "/plot/[id]", params: { id: listing.id } }))} className="min-h-[76px] flex-row items-center gap-item px-margin py-item active:bg-secondary">
      {lead === "kind" ? <KindTile listing={listing} /> : <PlaceTile listing={listing} photo={cemetery(listing.cemeteryId)?.photos[0]?.url ?? listing.photo} />}
      <View className="flex-1 gap-[2px]">
        <Text numberOfLines={1} className="text-[12px] font-semibold uppercase text-primary" style={{ letterSpacing: 0.8 }}>{kindLine(listing)}</Text>
        <Text numberOfLines={2} className="text-foreground" style={{ fontFamily: serif, fontSize: 18, lineHeight: 22 }}>{gardenName(listing)}</Text>
        {showCemetery ? <Label>{listing.cemetery}</Label> : null}
        {listing.hold && !listing.hold.mine ? <Label>Held by {listing.hold.by}</Label> : null}
      </View>
      <View className="items-end gap-[2px]">
        <Text className="text-[19px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"], letterSpacing: -0.2 }}>{money(listing.perSpace)}</Text>
        {several ? <Label>for one space</Label> : null}
      </View>
    </Pressable>
  );
}
