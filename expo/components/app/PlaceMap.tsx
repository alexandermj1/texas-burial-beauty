import { Image } from "expo-image";
import { Text, View } from "react-native";

import { useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

/** A saved street map centred on a cemetery, with a pin, for cemeteries we hold no section map for. */
export function PlaceMap({ uri, height, label }: { uri: string; height: number; label: string }) {
  const c = useThemeColors();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} className="items-center justify-center overflow-hidden bg-muted" style={{ height, width: "100%" }}>
      {/* The picture is centred on the cemetery, so the pin sits in the middle whatever the crop. */}
      <Image source={{ uri }} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }} contentFit="cover" transition={150} />
      <View pointerEvents="none" style={{ marginTop: -30 }}><Icon sf="mappin.circle.fill" md="location_on" size={36} color={c.destructive} /></View>
      <View pointerEvents="none" className="absolute bottom-0 right-0 bg-background px-[6px] py-[2px]" style={{ opacity: 0.85 }}><Text className="text-[10px] text-foreground">© OpenStreetMap contributors</Text></View>
    </View>
  );
}
