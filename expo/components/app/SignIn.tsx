import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, { Easing, FadeIn, FadeInDown, LinearTransition, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";

import { Input } from "@/components/ui/Input";
import { lovable, NativeSignInError } from "@/integrations/lovable";
import { ApiError, fieldTestLogin, getFieldSheet } from "@/lib/api.gen";
import { readable } from "@/lib/layout";
import { useReduceMotion } from "@/lib/motion";
import { signIn, signOut, signInWithTestSession } from "@/lib/supabase-auth";

// The test button exists only in the unpublished preview; store and device builds never show it.
const TEST_LOGIN = process.env.EXPO_PUBLIC_LOVABLE_BUILD_KIND === "preview";
import { brand, serif, serifItalic, useAppColorScheme, useThemeColors } from "@/lib/theme";

// Google's own mark and light button colours, as its branding rules require.
const GOOGLE_G = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`;
const googleLook = { light: { fill: "#FFFFFF", border: "#747775", ink: "#1F1F1F" }, dark: { fill: "#131314", border: "#8E918F", ink: "#E3E3E3" } } as const;
// The same paper or night as the screen, from clear to solid, so the photograph melts into the page.
const fades = { light: ["rgba(250,247,241,0)", "rgba(250,247,241,0.86)", "#faf7f1"], dark: ["rgba(23,19,16,0)", "rgba(23,19,16,0.86)", "#171310"] } as const;

// A message that has to outlive this screen being swapped out and back in.
let carried = "";

/** The door to the app: the photograph from the sell page, the firm's mark and name, and one tap with Google. */
export function SignIn() {
  const insets = useSafeAreaInsets();
  const still = useReduceMotion();
  const c = useThemeColors();
  const scheme = useAppColorScheme();
  const google = googleLook[scheme];
  const { height } = useWindowDimensions();
  const photoHeight = Math.round(height * 0.6);
  const [byEmail, setByEmail] = useState(false);
  const [who, setWho] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"" | "google" | "email" | "test">("");
  const [problem, setProblem] = useState(carried);

  // The photograph drifts very slowly, like standing there.
  const drift = useSharedValue(1);
  useEffect(() => {
    if (!still) drift.value = withRepeat(withTiming(1.06, { duration: 26000, easing: Easing.inOut(Easing.quad) }), -1, true);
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

  const asTester = async () => {
    setBusy("test"); setProblem(""); carried = "";
    try { const s = await fieldTestLogin(); await signInWithTestSession(s.accessToken, s.refreshToken); await admit(); }
    catch { setProblem("Test sign-in isn't available here."); }
    finally { setBusy(""); }
  };

  const rise = (order: number) => (still ? undefined : FadeInDown.delay(180 + order * 90).duration(700).easing(Easing.out(Easing.cubic)));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBar style="light" />
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: photoHeight, overflow: "hidden" }} pointerEvents="none">
        <Animated.View style={[StyleSheet.absoluteFill, photo]} entering={still ? undefined : FadeIn.duration(900)}>
          <Image source={require("../../assets/signin-grounds.jpg")} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        </Animated.View>
        <LinearGradient colors={fades[scheme]} locations={[0, 0.72, 1]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: Math.round(photoHeight * 0.5) }} />
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={[readable, { flexGrow: 1, justifyContent: "flex-end", paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingHorizontal: 24 }]}>
        <Animated.View entering={rise(0)} layout={LinearTransition.duration(320)}>
          <Image source={require("../../assets/hibiscus.png")} style={{ width: 56, height: 56 }} contentFit="contain" accessibilityLabel="Texas Cemetery Brokers" />
          <Text accessibilityRole="header" style={{ fontFamily: serif, fontSize: 40, lineHeight: 44, color: c.foreground, marginTop: 12 }}>Texas Cemetery</Text>
          <Text style={{ fontFamily: serifItalic, fontSize: 40, lineHeight: 46, color: scheme === "dark" ? brand.hibiscusDark : brand.hibiscus }}>Brokers.</Text>
        </Animated.View>

        <Animated.View entering={rise(1)} layout={LinearTransition.duration(320)} style={{ marginTop: 32, gap: 12 }}>
          {byEmail ? (
            <Animated.View entering={still ? undefined : FadeIn.duration(320)} style={{ gap: 10 }}>
              <Input value={who} onChangeText={setWho} autoFocus autoCapitalize="none" autoCorrect={false} keyboardType="email-address" textContentType="username" autoComplete="email"
                accessibilityLabel="Email" placeholder="Email" returnKeyType="next"
                className="min-h-[52px] rounded-[16px] bg-card text-[17px]" style={{ borderWidth: 1, borderColor: c.border }} />
              <Input value={password} onChangeText={setPassword} secureTextEntry textContentType="password" autoComplete="current-password" onSubmitEditing={withEmail}
                accessibilityLabel="Password" placeholder="Password" returnKeyType="go"
                className="min-h-[52px] rounded-[16px] bg-card text-[17px]" style={{ borderWidth: 1, borderColor: c.border }} />
              <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!busy }} disabled={!!busy} onPress={withEmail}
                className="min-h-[52px] items-center justify-center rounded-[16px] bg-primary active:opacity-80">
                {busy === "email" ? <ActivityIndicator color={c.primaryForeground} /> : <Text className="text-[17px] font-semibold text-primary-foreground">Sign in</Text>}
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

          {TEST_LOGIN && !byEmail ? (
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!busy }} disabled={!!busy} onPress={asTester}
              className="min-h-[52px] items-center justify-center rounded-[16px] bg-primary active:opacity-80">
              {busy === "test" ? <ActivityIndicator color={c.primaryForeground} /> : <Text className="text-[16px] font-semibold text-primary-foreground">Test sign-in</Text>}
            </Pressable>
          ) : null}

          {problem ? <Text accessibilityLiveRegion="polite" className="text-center text-[15px] text-destructive">{problem}</Text> : null}

          <Pressable accessibilityRole="button" onPress={() => { setByEmail(v => !v); setProblem(""); }} className="min-h-[44px] items-center justify-center active:opacity-60">
            <Text className="text-[15px] font-medium text-muted-foreground">{byEmail ? "Back" : "Use email instead"}</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
