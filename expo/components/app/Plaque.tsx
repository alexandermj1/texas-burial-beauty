import { LinearGradient } from "expo-linear-gradient";
import { Text, View } from "react-native";

import { brand, serif } from "@/lib/theme";

const initials = (name: string) => name.replace(/\b(the|of|and|memorial|park|cemetery|gardens?|funeral|home)\b/gi, " ").split(/[\s-]+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join("") || name.slice(0, 1).toUpperCase();

/** Where we have no photograph of a cemetery yet: its name cast on a green lane sign, never a stock picture of somewhere else. */
export function Plaque({ name, city, height, width }: { name: string; city?: string; height: number; width?: number }) {
  const small = height <= 72;
  return (
    <LinearGradient colors={brand.plaque} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height, width: width ?? "100%", borderRadius: small ? 14 : 0, justifyContent: small ? "center" : "flex-end", alignItems: small ? "center" : "stretch", padding: small ? 0 : height < 120 ? 14 : 16 }}>
      <View pointerEvents="none" style={{ position: "absolute", top: small ? 4 : 8, left: small ? 4 : 8, right: small ? 4 : 8, bottom: small ? 4 : 8, borderWidth: 1, borderColor: brand.plaqueLine, borderRadius: small ? 10 : 8 }} />
      {small ? <Text style={{ fontFamily: serif, fontSize: Math.round(height * 0.36), color: brand.plaqueInk }}>{initials(name)}</Text> : (
        <>
          <Text numberOfLines={height < 120 ? 3 : 2} style={{ fontFamily: serif, fontSize: height < 120 ? 15 : 22, lineHeight: height < 120 ? 18 : 26, color: brand.plaqueInk }}>{name}</Text>
          {city && height >= 120 ? <Text numberOfLines={1} className="mt-[2px] text-[13px]" style={{ color: brand.plaqueSoft }}>{city}, Texas</Text> : null}
        </>
      )}
    </LinearGradient>
  );
}
