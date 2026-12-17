import { Image } from "expo-image";
import { useState } from "react";
import { Text, View } from "react-native";

import { useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

// Street tiles are drawn at half size so they stay sharp on a phone screen.
const ZOOM = 16, TILE = 128;

/** A street map centred on a place, with a pin, for cemeteries we hold no section map for. */
export function PlaceMap({ latitude, longitude, height, label }: { latitude: number; longitude: number; height: number; label: string }) {
  const c = useThemeColors();
  const [width, setWidth] = useState(0);
  const n = 2 ** ZOOM;
  const x = ((longitude + 180) / 360) * n;
  const rad = (latitude * Math.PI) / 180;
  const y = ((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * n;
  const tiles: { key: string; left: number; top: number; uri: string }[] = [];
  if (width) {
    const spanX = Math.ceil(width / 2 / TILE) + 1, spanY = Math.ceil(height / 2 / TILE) + 1;
    for (let tx = Math.floor(x) - spanX; tx <= Math.floor(x) + spanX; tx++) for (let ty = Math.floor(y) - spanY; ty <= Math.floor(y) + spanY; ty++) {
      if (ty < 0 || ty >= n) continue;
      const left = width / 2 + (tx - x) * TILE, top = height / 2 + (ty - y) * TILE;
      if (left > width || top > height || left + TILE < 0 || top + TILE < 0) continue;
      tiles.push({ key: `${tx}/${ty}`, left, top, uri: `https://tile.openstreetmap.org/${ZOOM}/${((tx % n) + n) % n}/${ty}.png` });
    }
  }
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} onLayout={e => setWidth(e.nativeEvent.layout.width)} className="overflow-hidden bg-muted" style={{ height, width: "100%" }}>
      {tiles.map(t => <Image key={t.key} source={{ uri: t.uri }} style={{ position: "absolute", left: t.left, top: t.top, width: TILE, height: TILE }} />)}
      {width ? <View pointerEvents="none" style={{ position: "absolute", left: width / 2 - 18, top: height / 2 - 34 }}><Icon sf="mappin.circle.fill" md="location_on" size={36} color={c.destructive} /></View> : null}
      <View pointerEvents="none" className="absolute bottom-0 right-0 bg-background px-[6px] py-[2px]" style={{ opacity: 0.85 }}><Text className="text-[10px] text-foreground">© OpenStreetMap contributors</Text></View>
    </View>
  );
}

