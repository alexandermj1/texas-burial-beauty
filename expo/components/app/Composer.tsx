import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { hairline, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

export const COMPOSER_HEIGHT = 56;

/** The line you type to the assistant on, pinned above the keyboard. */
export function Composer({ placeholder, onSend, busy }: { placeholder: string; onSend: (text: string) => void; busy?: boolean }) {
  const c = useThemeColors();
  const [text, setText] = useState("");
  const send = () => { const t = text.trim(); if (!t || busy) return; setText(""); onSend(t); };
  return (
    <View className="flex-row items-center gap-stack rounded-full bg-card pl-inset pr-[6px]" style={{ minHeight: COMPOSER_HEIGHT, borderWidth: hairline, borderColor: c.border, boxShadow: "0 6px 18px rgba(34,30,26,0.08)" }}>
      <TextInput value={text} onChangeText={setText} onSubmitEditing={send} placeholder={placeholder} placeholderTextColor={c.mutedForeground} returnKeyType="send" submitBehavior="submit"
        accessibilityLabel={placeholder} className="min-h-[44px] flex-1 text-[17px] text-foreground" />
      <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={send} disabled={!text.trim() || busy}
        className="h-[44px] w-[44px] items-center justify-center rounded-full bg-primary active:opacity-80" style={{ opacity: text.trim() && !busy ? 1 : 0.35 }}>
        <Icon sf="arrow.up" md="arrow_upward" size={20} color={c.primaryForeground} />
      </Pressable>
    </View>
  );
}
