import type { AndroidSymbol, SFSymbol } from "expo-symbols";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { cn } from "@/lib/utils";
import { serif, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

/** Garden and cemetery names, and the figures of a plot, are set in the firm's serif. */
export function Serif({ children, className, size = 22 }: { children: ReactNode; className?: string; size?: number }) {
  return <Text className={cn("text-foreground", className)} style={{ fontFamily: serif, fontSize: size, lineHeight: Math.round(size * 1.2) }}>{children}</Text>;
}

export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <Text className={cn("text-[13px] text-muted-foreground", className)}>{children}</Text>;
}

type ActionProps = { label: string; onPress: () => void; sf?: SFSymbol; md?: AndroidSymbol; kind?: "primary" | "quiet" | "plain"; busy?: boolean; disabled?: boolean; className?: string };

/** The app's button: filled green for the one main action, a quiet paper tone for the rest. */
export function Action({ label, onPress, sf, md, kind = "quiet", busy, disabled, className }: ActionProps) {
  const c = useThemeColors();
  const ink = kind === "primary" ? c.primaryForeground : kind === "plain" ? c.primary : c.foreground;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled || !!busy }} disabled={disabled || busy} onPress={onPress}
      className={cn("min-h-[48px] flex-row items-center justify-center gap-stack rounded-control px-inset", kind === "primary" ? "bg-primary active:opacity-80" : kind === "quiet" ? "bg-secondary active:opacity-70" : "active:opacity-60", disabled && "opacity-40", className)}>
      {busy ? <ActivityIndicator color={ink} /> : sf && md ? <Icon sf={sf} md={md} size={18} color={ink} /> : null}
      <Text numberOfLines={1} className="text-[16px] font-semibold" style={{ color: ink }}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, sf, md }: { label: string; selected?: boolean; onPress: () => void; sf?: SFSymbol; md?: AndroidSymbol }) {
  const c = useThemeColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!selected }} onPress={onPress}
      className={cn("min-h-[44px] flex-row items-center gap-inline rounded-full px-inset active:opacity-70", selected ? "bg-primary" : "bg-card")}
      style={selected ? undefined : { borderWidth: 1, borderColor: c.border }}>
      {sf && md ? <Icon sf={sf} md={md} size={16} color={selected ? c.primaryForeground : c.foreground} /> : null}
      <Text className={cn("text-[15px] font-medium", selected ? "text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}

/** A small state mark: paperwork complete, on hold, the plot's code. */
export function Tag({ label, tone = "plain" }: { label: string; tone?: "plain" | "good" | "held" }) {
  return (
    <View className={cn("rounded-[7px] px-stack py-[3px]", tone === "good" ? "bg-primary/15" : tone === "held" ? "bg-foreground" : "bg-secondary")}>
      <Text className={cn("text-[12px] font-semibold", tone === "good" ? "text-primary" : tone === "held" ? "text-background" : "text-foreground")}>{label}</Text>
    </View>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <View className={cn("rounded-control bg-muted", className)} />;
}

export function Failed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <View className="items-center gap-item px-margin py-pause">
      <Text className="text-center text-[17px] text-foreground">{what}</Text>
      <Action label="Try again" onPress={onRetry} />
    </View>
  );
}

/** A strip of the page's own colour behind the clock and camera, so a scrolling page never runs its words underneath them. */
export function StatusShade() {
  const insets = useSafeAreaInsets();
  const c = useThemeColors();
  if (!insets.top) return null;
  return <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top, backgroundColor: c.background, opacity: 0.96 }} />;
}
