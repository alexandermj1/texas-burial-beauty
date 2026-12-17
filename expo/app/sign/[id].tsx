import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect } from "react";
import { KeyboardAvoidingView, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/app/Icon";
import { Action, Label } from "@/components/app/parts";
import { SignFrame, signFrameAvailable } from "@/components/app/SignFrame";
import { useStore } from "@/lib/store";
import { hairline, useThemeColors } from "@/lib/theme";
import { goBack } from "@/lib/nav";

/** The buyer signs here, in the app: the same agreement and the same fields the emailed link opens, recorded with the office the moment they sign. */
export default function Sign() {
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { deals, refresh } = useStore();
  const agreement = deals?.agreements.find(a => a.id === id);
  const url = agreement?.signUrl;
  // The office record changes the moment the buyer signs; keep this phone's copy in step while the page is open.
  useEffect(() => { const timer = setInterval(() => void refresh(), 20_000); return () => { clearInterval(timer); void refresh(); }; }, [refresh]);
  const signed = !!agreement && ["buyer_signed", "countersigned", "paid"].includes(agreement.status);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} className="bg-background">
      <View className="flex-row items-center px-stack" style={{ paddingTop: insets.top + 4, paddingBottom: 8, borderBottomWidth: hairline, borderBottomColor: c.border }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close and go back to the agreement" onPress={() => goBack()} className="h-[44px] w-[44px] items-center justify-center active:opacity-60"><Icon sf="xmark" md="close" size={18} /></Pressable>
        <View className="flex-1 items-center"><Text numberOfLines={1} className="text-[16px] font-semibold text-foreground">{signed ? "Signed" : "Buyer signs here"}</Text>
          <Label>{agreement ? `${agreement.buyerName}${agreement.ref ? ` · ${agreement.ref}` : ""}` : "Purchase agreement"}</Label></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Done" onPress={() => goBack()} className="min-h-[44px] min-w-[44px] items-center justify-center px-stack active:opacity-60"><Text className="text-[16px] font-semibold text-primary">Done</Text></Pressable>
      </View>
      {url && signFrameAvailable ? <SignFrame url={url} /> : (
        <View className="flex-1 items-center justify-center gap-item p-margin">
          <Text className="text-center text-[17px] leading-[24px] text-foreground">{url ? "This copy of the app opens the signing page in a sheet over the app. It is the same agreement." : "The signing page is not ready. Go back and tap Sign on this phone again."}</Text>
          {url ? <Action kind="primary" sf="signature" md="draw" label="Open the signing page" onPress={() => void WebBrowser.openBrowserAsync(url).then(() => refresh())} /> : <Action label="Back" onPress={() => goBack()} />}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
