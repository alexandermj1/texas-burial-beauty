import { router } from "expo-router";
import { useCallback, useState } from "react";

import { askFieldAssistant } from "@/lib/api.gen";
import { type ChatMessage, useStore } from "@/lib/store";

const uid = () => `${Date.now().toString(36)}-${Math.round(Math.random() * 1e6).toString(36)}`;

/** The phone's place, only when the question is about what is nearby; asked for the first time such a question is sent. */
async function placeFor(text: string): Promise<{ latitude: number; longitude: number } | null> {
  if (!/near (me|here|by)|nearby|closest to me|around here/i.test(text)) return null;
  try {
    const Location = await import("expo-location");
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) return null;
    const at = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { latitude: at.coords.latitude, longitude: at.coords.longitude };
  } catch { return null; }
}

/** The conversation with the assistant. What it does (a hold, an agreement, a note to the office) lands in the app at once. */
export function useAssistant() {
  const { chat, setChat, setHold, addAgreement, addRequest, refresh, sheet } = useStore();
  const [busy, setBusy] = useState(false);

  const send = useCallback(async (text: string) => {
    const question: ChatMessage = { id: uid(), role: "user", text };
    const history = [...chat.filter(m => !m.failed), question];
    setChat(current => [...current.filter(m => !m.failed), question]);
    setBusy(true);
    try {
      const place = await placeFor(text);
      const reply = await askFieldAssistant({ messages: history.slice(-8).map(m => ({ role: m.role, text: m.text.slice(0, 1200) })), ...(place ?? {}) });
      const words = reply.blocks.filter(b => b.kind === "text").map(b => b.text ?? "").join("\n").trim();
      for (const b of reply.blocks) {
        if (b.kind === "hold" && b.listingId && b.note) setHold(b.listingId, { until: b.note, by: sheet?.me.name ?? "You", buyer: "", mine: true });
        if (b.kind === "released" && b.listingId) setHold(b.listingId, null);
        if (b.kind === "agreement" && b.agreement) addAgreement(b.agreement);
        if (b.kind === "office" && b.request) addRequest(b.request);
      }
      setChat(current => [...current, { id: uid(), role: "assistant", text: words, blocks: reply.blocks.filter(b => b.kind !== "text"), suggestions: reply.suggestions }]);
      if (reply.blocks.some(b => ["hold", "released", "agreement"].includes(b.kind))) void refresh();
    } catch {
      setChat(current => [...current, { id: uid(), role: "assistant", text: "That did not reach the office. Check your signal and send it again.", failed: true }]);
    } finally { setBusy(false); }
  }, [chat, setChat, setHold, addAgreement, addRequest, refresh, sheet]);

  return { chat, busy, send, clear: () => setChat(() => []) };
}

/** Open the Ask tab, optionally putting a question to the assistant straight away. */
export const askAssistant = (q?: string) => router.navigate({ pathname: "/ask", params: q ? { q, n: String(Date.now()) } : {} });
