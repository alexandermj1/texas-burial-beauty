import type { ComponentType } from "react";
import { ActivityIndicator, TurboModuleRegistry, View } from "react-native";

// The page viewer is a native part: an app shell built before it was added does not have it yet, so it is loaded only when present.
const WebView: ComponentType<any> | null = TurboModuleRegistry?.get?.("RNCWebViewModule") ? require("react-native-webview").WebView : null;

export const signFrameAvailable = !!WebView;

/** The buyer's signing page, shown inside the app. */
export function SignFrame({ url }: { url: string }) {
  if (!WebView) return null;
  return <WebView source={{ uri: url }} style={{ flex: 1 }} startInLoadingState renderLoading={() => <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}><ActivityIndicator /></View>}
    keyboardDisplayRequiresUserAction={false} automaticallyAdjustContentInsets={false} setSupportMultipleWindows={false} />;
}
