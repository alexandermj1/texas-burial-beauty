import { useEffect, useRef, useState } from "react";
import { Pressable } from "react-native";

import { useToast } from "@/components/ui/Toast";
import { NO_RING } from "@/lib/focusRing";
import { Speech, useSpeechRecognitionEvent } from "@/lib/speech";
import { useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

/**
 * Speak instead of typing. `onText` receives the words so far while the agent talks and `onDone` the final wording.
 * Only the field whose microphone was tapped listens, so two fields on screen never both fill in.
 */
export function useDictation(onText: (text: string) => void, onDone?: (text: string) => void) {
  const toast = useToast();
  const mine = useRef(false);
  const last = useRef("");
  const [listening, setListening] = useState(false);
  const finish = () => { if (!mine.current) return; mine.current = false; setListening(false); const said = last.current.trim(); last.current = ""; if (said) onDone?.(said); };

  useSpeechRecognitionEvent("result", e => { if (!mine.current) return; const said = e.results[0]?.transcript ?? ""; last.current = said; onText(said); });
  useSpeechRecognitionEvent("end", finish);
  useSpeechRecognitionEvent("error", e => {
    if (!mine.current) return;
    if (e.error !== "no-speech" && e.error !== "aborted") toast.show({ message: e.error === "not-allowed" ? "Allow the microphone in Settings to use voice." : "Voice did not catch that. Try again." });
    finish();
  });
  useEffect(() => () => { if (mine.current) Speech?.ExpoSpeechRecognitionModule.abort(); }, []);

  const toggle = async () => {
    const module = Speech?.ExpoSpeechRecognitionModule;
    if (!module || !module.isRecognitionAvailable()) { toast.show({ message: Speech ? "Voice is not available on this device or browser." : "Voice arrives with the next update of the app." }); return; }
    if (mine.current) { module.stop(); return; }
    const allowed = await module.requestPermissionsAsync();
    if (!allowed.granted) { toast.show({ message: "Allow the microphone in Settings to use voice." }); return; }
    mine.current = true; last.current = ""; setListening(true);
    module.start({ lang: "en-US", interimResults: true, continuous: false, contextualStrings: ["Sparkman-Hillcrest", "Restland", "Laurel Land", "Forest Park", "mausoleum", "niche", "lawn crypt"] });
  };
  return { listening, toggle: () => void toggle() };
}

/** The microphone on a field: filled and coloured while it listens. */
export function MicButton({ listening, onPress, label = "Search by voice" }: { listening: boolean; onPress: () => void; label?: string }) {
  const c = useThemeColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={listening ? "Stop listening" : label} accessibilityState={{ selected: listening }} onPress={onPress}
      className={`h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-60 ${listening ? "bg-primary" : ""}`}>
      <Icon sf={listening ? "mic.fill" : "mic"} md="mic" size={20} color={listening ? c.primaryForeground : c.mutedForeground} />
    </Pressable>
  );
}

export { NO_RING };
