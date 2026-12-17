import { type AndroidSymbol, type SFSymbol, SymbolView } from "expo-symbols";
import type { ColorValue } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** One system symbol, drawn on iPhone, Android and Quick view alike. */
export function Icon({ sf, md, size = 20, color }: { sf: SFSymbol; md: AndroidSymbol; size?: number; color?: ColorValue }) {
  const c = useThemeColors();
  return <SymbolView {...symbolProps(sf, { android: md })} size={size} tintColor={color ?? c.foreground} />;
}
