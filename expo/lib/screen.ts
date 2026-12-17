import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";

/** Padding for a tab screen: the native iOS bar insets scroll views itself, Android and Quick view do not. */
export function useTabEdges() {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return {
    top: Platform.OS === "ios" ? 0 : insets.top,
    bottom: Platform.OS === "web" ? clearance : 0,
    // Space a control pinned to the bottom of a tab needs to sit above the tab bar.
    pinned: Platform.OS === "web" ? clearance : Platform.OS === "ios" ? insets.bottom + 62 : 12,
  };
}
