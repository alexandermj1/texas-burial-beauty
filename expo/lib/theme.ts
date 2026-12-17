import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#faf7f1",
    foreground: "#221e1a",
    card: "#ffffff",
    cardForeground: "#221e1a",
    primary: "#4a7c59",
    primaryForeground: "#ffffff",
    secondary: "#efeae0",
    secondaryForeground: "#221e1a",
    muted: "#efeae0",
    mutedForeground: "#6a635a",
    destructive: "#b3261e",
    destructiveForeground: "#ffffff",
    border: "#e6dfd3",
    input: "#f1ece3",
  },
  dark: {
    background: "#171310",
    foreground: "#f4eee4",
    card: "#231e19",
    cardForeground: "#f4eee4",
    primary: "#8fbc9b",
    primaryForeground: "#12201a",
    secondary: "#2c2620",
    secondaryForeground: "#f4eee4",
    muted: "#2c2620",
    mutedForeground: "#a89f92",
    destructive: "#ff6b5e",
    destructiveForeground: "#1a0503",
    border: "#3a332b",
    input: "#2c2620",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

// Idea: the firm's price sheet, alive in the hand — ivory paper, garden names in the firm's serif, live-oak green to act.
// Hibiscus terracotta is the brand's flower: the mark and one italic word, never a control.
export const brand = { hibiscus: "#b5533c", hibiscusDark: "#e08a72", night: "#171310", nightInk: "#f4eee4", nightMuted: "#b8ae9f", nightCard: "#2a241e", sageOnNight: "#9cc4a6", amberOnNight: "#e3b574", amber: "#96621a", nightLine: "rgba(244,238,228,0.14)", scrim: "rgba(23,19,16,0.62)", shadow: "0 8px 22px rgba(34,30,26,0.16)", softShadow: "0 2px 10px rgba(34,30,26,0.07)",
  // The cast lane sign that stands in where we have no photograph of the grounds.
  plaque: ["#4d7f5c", "#2c4d39"] as [string, string], plaqueInk: "#f6f1e7", plaqueSoft: "rgba(246,241,231,0.72)", plaqueLine: "rgba(246,241,231,0.28)",
  photoFade: ["rgba(23,19,16,0)", "rgba(23,19,16,0.78)"] as [string, string] } as const;
export const serif = "DMSerifDisplay_400Regular";
export const serifItalic = "DMSerifDisplay_400Regular_Italic";
