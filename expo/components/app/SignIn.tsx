import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { Easing, FadeIn, FadeInDown, LinearTransition, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";

import { Input } from "@/components/ui/Input";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { ApiError, getFieldSheet } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useReduceMotion } from "@/lib/motion";
import { signIn, signOut } from "@/lib/supabase-auth";
import { brand, serif, serifItalic } from "@/lib/theme";

// Google's own mark and light button colours, as its branding rules require.
const GOOGLE_G = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`;
const google = { fill: "#FFFFFF", border: "#747775", ink: "#1F1F1F" } as const;
const veil = ["rgba(23,19,16,0.28)", "rgba(23,19,16,0)", "rgba(23,19,16,0.8)", "rgba(23,19,16,0.97)"] as const;
const field = { fill: "rgba(244,238,228,0.12)", line: "rgba(244,238,228,0.22)", warn: "#ffb4a8" } as const;

// A message that has to outlive this screen being swapped out and back in.
let carried = "";

/** The door to the app: the grounds, the firm's name, and one tap with the team's Google account. */
export function SignIn() {
  const insets = useSafeAreaInsets();
  const still = useReduceMotion();
  const [byEmail, setByEmail] = useState(false);
  const [who, setWho] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"" | "google" | "email">("");
  const [problem, setProblem] = useState(carried);

  // The photograph drifts very slowly, like standing there.
  const drift = useSharedValue(1);
  useEffect(() => {
    if (!still) drift.value = withRepeat(withTiming(1.09, { duration: 26000, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [drift, still]);
  const photo = useAnimatedStyle(() => ({ transform: [{ scale: drift.value }] }));

  /** Only the team may stay signed in; anyone else is shown out with the reason. */
  const admit = async () => {
    try { await getFieldSheet(); carried = ""; }
    catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        carried = "That account isn't on the team. Use your office account.";
        setProblem(carried);
        await signOut();
      }
    }
  };

  const withGoogle = async () => {
    setBusy("google"); setProblem(""); carried = "";
    const result = await lovable.auth.signInWithOAuth("google");
    if (result.error) {
      if (!(result.error instanceof NativeSignInError && result.error.code === "cancelled")) setProblem("Google sign-in didn't finish. Try again.");
    } else if (!result.redirected) await admit();
    setBusy("");
  };

  const withEmail = async () => {
    if (!who.trim() || !password) { setProblem("Enter your email and password."); return; }
    setBusy("email"); setProblem(""); carried = "";
    try { await signIn(who.trim().toLowerCase(), password); await admit(); }
    catch { setProblem("That email and password didn't match."); }
    finally { setBusy(""); }
  };

  const rise = (order: number) => (still ? undefined : FadeInDown.delay(180 + order * 90).duration(700).easing(Easing.out(Easing.cubic)));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: brand.night }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBar style="light" />
      <Animated.View style={[StyleSheet.absoluteFill, photo]} entering={still ? undefined : FadeIn.duration(900)}>
        <Image source={require("../../assets/signin-grounds.jpg")} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" accessible={false} />
      </Animated.View>
      <LinearGradient colors={veil} locations={[0, 0.3, 0.64, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />

      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={[readable, { flexGrow: 1, justifyContent: "flex-end", paddingTop: insets.top + 24, paddingBottom: insets.bottom + 28, paddingHorizontal: 24 }]}>
        <Animated.View entering={rise(0)} layout={LinearTransition.duration(320)}>
          <Image source={require("../../assets/hibiscus.png")} style={{ width: 46, height: 46 }} contentFit="contain" accessibilityLabel="Texas Cemetery Brokers" />
          <Text accessibilityRole="header" style={{ fontFamily: serif, fontSize: 42, lineHeight: 46, color: brand.nightInk, marginTop: 14 }}>Texas Cemetery</Text>
          <Text style={{ fontFamily: serifItalic, fontSize: 42, lineHeight: 48, color: brand.hibiscusDark }}>Brokers.</Text>
        </Animated.View>

        <Animated.View entering={rise(1)} layout={LinearTransition.duration(320)} style={{ marginTop: 36, gap: 12 }}>
          {byEmail ? (
            <Animated.View entering={still ? undefined : FadeIn.duration(320)} style={{ gap: 10 }}>
              <Input value={who} onChangeText={setWho} autoFocus autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" autoComplete="email"
                accessibilityLabel="Email" placeholder="Email" placeholderTextColor={brand.nightMuted} returnKeyType="next"
                className="min-h-[52px] rounded-[16px] text-[17px]" style={{ backgroundColor: field.fill, borderWidth: 1, borderColor: field.line, color: brand.nightInk }} />
              <Input value={password} onChangeText={setPassword} secureTextEntry textContentType="password" autoComplete="current-password" onSubmitEditing={withEmail}
                accessibilityLabel="Password" placeholder="Password" placeholderTextColor={brand.nightMuted} returnKeyType="go"
                className="min-h-[52px] rounded-[16px] text-[17px]" style={{ backgroundColor: field.fill, borderWidth: 1, borderColor: field.line, color: brand.nightInk }} />
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!busy }} disabled={!!busy} onPress={withEmail}
                className="min-h-[52px] items-center justify-center rounded-[16px] active:opacity-80" style={{ backgroundColor: brand.sageOnNight }}>
                {busy === "email" ? <ActivityIndicator color={brand.night} /> : <Text className="text-[17px] font-semibold" style={{ color: brand.night }}>Sign in</Text>}
              </Pressable>
            </Animated.View>
          ) : (
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!busy }} disabled={!!busy} onPress={withGoogle}
              className="min-h-[52px] flex-row items-center justify-center rounded-[16px] active:opacity-80"
              style={{ backgroundColor: google.fill, borderWidth: 1, borderColor: google.border, paddingHorizontal: 16, gap: 12 }}>
              {busy === "google" ? <ActivityIndicator color={google.ink} /> : <SvgXml xml={GOOGLE_G} width={18} height={18} accessible={false} />}
              <Text className="text-[16px] font-medium" style={{ color: google.ink }}>Sign in with Google</Text>
            </Pressable>
          )}

          {problem ? <Text accessibilityLiveRegion="polite" className="text-center text-[15px]" style={{ color: field.warn }}>{problem}</Text> : null}

          <Pressable accessibilityRole="button" onPress={() => { setByEmail(v => !v); setProblem(""); }} className="min-h-[44px] items-center justify-center active:opacity-60">
            <Text className="text-[15px] font-medium" style={{ color: brand.nightMuted }}>{byEmail ? "Back" : "Use email instead"}</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
