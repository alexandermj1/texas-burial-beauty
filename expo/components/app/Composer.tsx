import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { brand, hairline, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";
import { MicButton, NO_RING, useDictation } from "./Voice";

export const COMPOSER_HEIGHT = 56;

/** The line you type to the assistant on, pinned above the keyboard. */
export function Composer({ placeholder, onSend, busy }: { placeholder: string; onSend: (text: string) => void; busy?: boolean }) {
  const c = useThemeColors();
  const [text, setText] = useState("");
  const voice = useDictation(setText);
  const send = () => { const t = text.trim(); if (!t || busy) return; setText(""); onSend(t); };
  return (
    <View className="flex-row items-center gap-stack rounded-full bg-card pl-inset pr-[6px]" style={{ minHeight: COMPOSER_HEIGHT, borderWidth: hairline, borderColor: c.border, boxShadow: brand.shadow }}>
      <TextInput value={text} onChangeText={setText} onSubmitEditing={send} placeholder={voice.listening ? "Listening…" : placeholder} selectionColor={c.primary} cursorColor={c.primary} style={NO_RING} placeholderTextColor={c.mutedForeground} returnKeyType="send" submitBehavior="submit"
        accessibilityLabel={placeholder} className="min-h-[44px] flex-1 text-[17px] text-foreground" />
      {text.trim() && !voice.listening ? null : <MicButton label="Speak your question" listening={voice.listening} onPress={voice.toggle} />}
      <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={send} disabled={!text.trim() || busy}
        className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80" style={{ opacity: text.trim() && !busy ? 1 : 0.35 }}>
        <Icon sf="arrow.up" md="arrow_upward" size={20} color={c.primaryForeground} />
      </Pressable>
    </View>
  );
}
