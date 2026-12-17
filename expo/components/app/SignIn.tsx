import { Image } from "expo-image";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Input } from "@/components/ui/Input";
import { readable } from "@/lib/layout";
import { signIn } from "@/lib/supabase-auth";
import { brand, serif, serifItalic } from "@/lib/theme";

import { Action, Label } from "./parts";

/** The team signs in with the same account they use for the office screens. */
export function SignIn() {
  const insets = useSafeAreaInsets();
  const [who, setWho] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const submit = async () => {
    if (!who.trim() || !password) { setProblem("Enter your email and password."); return; }
    setBusy(true); setProblem("");
    try { await signIn(who.trim().toLowerCase(), password); }
    catch { setProblem("That email and password did not match a team account."); }
    finally { setBusy(false); }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} className="bg-background">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[readable, { flexGrow: 1, justifyContent: "center", paddingTop: insets.top + 32, paddingBottom: insets.bottom + 32, paddingHorizontal: 20 }]}>
        <Image source={require("../../assets/hibiscus.png")} style={{ width: 56, height: 56 }} contentFit="contain" accessibilityLabel="Texas Cemetery Brokers" />
        <Text className="mt-inset text-foreground" style={{ fontFamily: serif, fontSize: 34, lineHeight: 40 }}>Texas Cemetery</Text>
        <Text style={{ fontFamily: serifItalic, fontSize: 34, lineHeight: 40, color: brand.hibiscus }}>Brokers.</Text>
        <Text className="mt-item text-[17px] leading-[24px] text-muted-foreground">The team's price sheet, holds and purchase agreements. Sign in with your office account.</Text>
        <View className="mt-group gap-item">
          <View className="gap-inline"><Label>Email</Label>
            <Input value={who} onChangeText={setWho} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" autoComplete="email" placeholder="you@texascemeterybrokers.com" className="bg-card" /></View>
          <View className="gap-inline"><Label>Password</Label>
            <Input value={password} onChangeText={setPassword} secureTextEntry textContentType="password" autoComplete="current-password" onSubmitEditing={submit} placeholder="Password" className="bg-card" /></View>
          {problem ? <Text className="text-[15px] text-destructive">{problem}</Text> : null}
          <Action kind="primary" label="Sign in" busy={busy} onPress={submit} className="mt-stack" />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
