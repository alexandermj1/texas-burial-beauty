import { NativeTabs } from "expo-router/native-tabs";
import { Platform } from "react-native";

import { usePlatformTabsOptions } from "@/components/native";
import { accent, accentTint, tabs } from "@/lib/tabs";

export default function TabsLayout() {
  const options = usePlatformTabsOptions();
  return (
    <NativeTabs {...options} tintColor={accent} indicatorColor={accentTint} labelVisibilityMode="labeled">
      {tabs.map(tab => (
        // Home runs its photograph under the status bar, so on iOS it places its own content instead of the bar doing it.
        <NativeTabs.Trigger key={tab.name} name={tab.name} disableAutomaticContentInsets={Platform.OS === "ios" && tab.name === "index"}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
