import { type ComponentType, useMemo, useRef } from "react";
import { TurboModuleRegistry, View } from "react-native";

import { MAP_PAPER, readMapMessage, type SectionMapData, sectionMapPage } from "@/lib/sectionMap";

// The page viewer is a native part: an app shell built before it was added does not have it, so it is loaded only when present.
const WebView: ComponentType<any> | null = TurboModuleRegistry?.get?.("RNCWebViewModule") ? require("react-native-webview").WebView : null;

export const sectionMapAvailable = !!WebView;
export type SectionMapHandle = { whole: () => void };

/** One cemetery's drawn section map, with a section lit. `live` lets it be moved, pinched and tapped. */
export function SectionMapView({ data, selected, live, onPick, handle }: { data: SectionMapData; selected?: string | null; live?: boolean; onPick?: (id: string | null, name?: string) => void; handle?: { current: SectionMapHandle | null } }) {
  const web = useRef<any>(null);
  // The page is built once per map: after that the map keeps its own place and selection.
  const html = useMemo(() => sectionMapPage(data, { selected: selected ?? null, live: !!live, paper: MAP_PAPER }), [data, selected, live]);
  if (handle) handle.current = { whole: () => web.current?.injectJavaScript("window.__whole&&window.__whole();true;") };
  if (!WebView) return null;
  return (
    <View pointerEvents={live ? "auto" : "none"} style={{ flex: 1, backgroundColor: MAP_PAPER }}>
      <WebView ref={web} source={{ html }} originWhitelist={["*"]} style={{ flex: 1, backgroundColor: MAP_PAPER }} scrollEnabled={false} bounces={false} overScrollMode="never"
        showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} automaticallyAdjustContentInsets={false} setSupportMultipleWindows={false} textZoom={100}
        onMessage={(e: { nativeEvent: { data: string } }) => { const m = readMapMessage(e.nativeEvent.data); if (m) onPick?.(m.pick, m.name); }} />
    </View>
  );
}
