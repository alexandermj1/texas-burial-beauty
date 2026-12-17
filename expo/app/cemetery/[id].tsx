import { Image } from "expo-image";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { router, useLocalSearchParams } from "expo-router";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/app/Icon";
import { Action, Label, Serif } from "@/components/app/parts";
import { Photos } from "@/components/app/Photos";
import { PlaceMap } from "@/components/app/PlaceMap";
import { PlotRow } from "@/components/app/PlotCard";
import { money } from "@/lib/format";
import { readable } from "@/lib/layout";
import { askAssistant } from "@/lib/assistant";
import { useStore } from "@/lib/store";
import { brand, hairline, useThemeColors } from "@/lib/theme";
import { goBack } from "@/lib/nav";

export default function CemeteryScreen() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { cemetery, sheet, wanted, setWanted } = useStore();
  const cem = cemetery(id);
  if (!cem) return <View className="flex-1 items-center justify-center gap-item bg-background p-margin"><Text className="text-[17px] text-foreground">That cemetery is not in the directory.</Text><Action label="Back" onPress={() => goBack()} /></View>;
  const plots = sheet?.listings.filter(l => l.cemeteryId === cem.id) ?? [];
  const chosen = wanted.includes(cem.id);
  const place = encodeURIComponent(cem.address || `${cem.name}, ${cem.city}, TX`);
  const directions = Platform.OS === "ios" ? `http://maps.apple.com/?daddr=${place}` : `https://www.google.com/maps/dir/?api=1&destination=${place}`;

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerStyle={[readable, { paddingBottom: insets.bottom + 32 }]}>
        {cem.photos.length ? <Photos photos={cem.photos} height={280} name={cem.name} /> : <View style={{ height: insets.top + 60 }} />}
        <View className="gap-inline px-margin pt-margin">
          <Serif size={30}>{cem.name}</Serif>
          <Text className="text-[17px] leading-[23px] text-muted-foreground">{cem.address || cem.city}</Text>
          <Label>{cem.regionName}</Label>
        </View>
        <View className="mt-margin flex-row gap-stack px-margin">
          <Action className="flex-1" kind="primary" sf="location" md="near_me" label="Directions" onPress={() => void Linking.openURL(directions)} />
        </View>
        {cem.mapUrl ? (
          <View className="mt-margin px-margin">
            <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Open the ${cem.name} section map full size`} onPress={() => void WebBrowser.openBrowserAsync(cem.mapUrl!)}
              className="overflow-hidden rounded-card bg-card active:opacity-80" style={{ borderWidth: hairline, borderColor: c.border }}>
              <Image source={{ uri: cem.mapUrl }} style={{ width: "100%", aspectRatio: 1.35 }} contentFit="contain" />
            </Pressable>
            <Label className="mt-stack">Section map. Tap to open it full size.</Label>
          </View>
        ) : cem.latitude != null && cem.longitude != null ? (
          <View className="mt-margin px-margin">
            <Pressable accessibilityRole="imagebutton" accessibilityLabel={`Open directions to ${cem.name}`} onPress={() => void Linking.openURL(directions)}
              className="overflow-hidden rounded-card active:opacity-80" style={{ borderWidth: hairline, borderColor: c.border }}>
              <PlaceMap latitude={cem.latitude} longitude={cem.longitude} height={220} label={`Street map showing ${cem.name}`} />
            </Pressable>
            <Label className="mt-stack">Where it is. We have no section map for this cemetery yet.</Label>
          </View>
        ) : null}
        <View className="mx-margin mt-margin flex-row" style={{ borderTopWidth: hairline, borderBottomWidth: hairline, borderColor: c.border }}>
          <View className="flex-1 py-item"><Label>Transfer fee</Label><Text className="text-[17px] font-semibold text-foreground">{cem.transferFee == null ? "Not on file" : money(cem.transferFee)}</Text></View>
          <View className="flex-1 py-item"><Label>On the sheet</Label><Text className="text-[17px] font-semibold text-foreground">{plots.length ? `${plots.length} from ${money(cem.fromPrice)}` : "Nothing today"}</Text></View>
        </View>
        {cem.phone ? <Label className="mx-margin mt-item">Cemetery office {cem.phone}</Label> : null}


        <View className="flex-row items-baseline justify-between px-margin pb-stack pt-group"><Text className="text-[20px] font-bold text-foreground">What we have here</Text></View>
        {plots.length ? plots.map((l, i) => <View key={l.id} style={i ? { borderTopWidth: hairline, borderTopColor: c.border, marginLeft: 88 } : undefined}><View style={i ? { marginLeft: -88 } : undefined}><PlotRow listing={l} showCemetery={false} /></View></View>)
          : <View className="gap-item px-margin"><Text className="text-[15px] leading-[21px] text-muted-foreground">Nothing at {cem.name} on today's sheet. The assistant can find the closest cemeteries that do have plots.</Text>
              <Action className="self-start" sf="bubble.left" md="chat" label="Find the closest alternatives" onPress={() => askAssistant(`We have nothing at ${cem.name} in ${cem.city}. What is closest?`)} /></View>}
        <View className="mt-margin px-margin">
          <Action sf={chosen ? "checkmark" : "plus"} md={chosen ? "check" : "add"} label={chosen ? "On the customer's list" : "Add to the customer's list"} onPress={() => setWanted(chosen ? wanted.filter(x => x !== cem.id) : [...wanted, cem.id])} />
        </View>
      </ScrollView>
      <View pointerEvents="box-none" className="absolute inset-x-0 px-inset" style={{ top: insets.top + 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => goBack()} className="h-[44px] w-[44px] items-center justify-center rounded-full bg-card active:opacity-70" style={{ boxShadow: brand.shadow }}><Icon sf="chevron.left" md="chevron_left" size={20} /></Pressable>
      </View>
    </View>
  );
}
