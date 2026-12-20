// The app's working memory: today's sheet from the office, plus what this phone keeps so nothing in progress is lost
// (saved plots, the cemeteries a customer asked for, and the conversation with the assistant).
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { type AskFieldAssistantOutput, type GetFieldDealsOutput, type GetFieldSheetOutput, getFieldDeals, getFieldSheet } from "@/lib/api.gen";

export type Sheet = GetFieldSheetOutput;
export type Listing = Sheet["listings"][number];
export type Cemetery = Sheet["cemeteries"][number];
export type Deals = GetFieldDealsOutput;
export type Agreement = Deals["agreements"][number];
export type OfficeRequest = Deals["requests"][number];
export type Block = AskFieldAssistantOutput["blocks"][number];
export type ChatMessage = { id: string; role: "user" | "assistant"; text: string; blocks?: Block[]; suggestions?: string[]; failed?: boolean };

type Kept = { saved: string[]; wanted: string[]; chat: ChatMessage[] };
const KEY = "tcb-field/v1";
/** How many messages of the conversation the phone keeps. */
export const CHAT_KEEPS = 30;
const empty: Kept = { saved: [], wanted: [], chat: [] };

type Store = {
  sheet: Sheet | null; deals: Deals | null; loading: boolean; failed: boolean;
  refresh: () => Promise<void>;
  listing: (id: string | undefined) => Listing | undefined;
  cemetery: (id: string | undefined) => Cemetery | undefined;
  setHold: (id: string, hold: Listing["hold"]) => void;
  addAgreement: (a: Agreement) => void; removeAgreement: (id: string) => void; addRequest: (r: OfficeRequest) => void;
  saved: string[]; toggleSaved: (id: string) => void;
  wanted: string[]; setWanted: (ids: string[]) => void;
  chat: ChatMessage[]; setChat: (update: (current: ChatMessage[]) => ChatMessage[]) => void;
};
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [deals, setDeals] = useState<Deals | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [kept, setKept] = useState<Kept>(empty);
  const restored = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(raw => { if (raw) setKept({ ...empty, ...(JSON.parse(raw) as Partial<Kept>) }); }).catch(() => undefined).finally(() => { restored.current = true; });
  }, []);
  const keep = useCallback((update: (k: Kept) => Kept) => setKept(current => {
    const next = update(current);
    if (restored.current) AsyncStorage.setItem(KEY, JSON.stringify({ ...next, chat: next.chat.slice(-CHAT_KEEPS) })).catch(() => undefined);
    return next;
  }), []);

  const refresh = useCallback(async () => {
    try {
      const [s, d] = await Promise.all([getFieldSheet(), getFieldDeals()]);
      // A backend one step behind this build may not send the newest fields yet; give them their empty value rather than fail.
      setSheet({ ...s, contacts: s.contacts ?? [], me: { ...s.me, admin: s.me.admin ?? false }, listings: s.listings.map(l => ({ ...l, spaceLabels: l.spaceLabels ?? [], location: l.location ?? "", underAgreement: l.underAgreement ?? false, mapSection: l.mapSection ?? null })), cemeteries: s.cemeteries.map(c => ({ ...c, sectionMap: c.sectionMap ?? null })) });
      setDeals({ ...d, agreements: d.agreements.map(a => ({ ...a, description: a.description ?? "", sentAt: a.sentAt ?? null, emailedAt: a.emailedAt ?? null, signedAt: a.signedAt ?? null, paidAt: a.paidAt ?? null, agent: a.agent ?? "", mine: a.mine ?? true, photo: a.photo ?? null })) });
      setFailed(false);
    } catch { setFailed(true); } finally { setLoading(false); }
  }, []);
  useEffect(() => {
    void refresh();
    // The office sheet changes during the day: read it again every minute and whenever the app comes forward.
    const timer = setInterval(() => void refresh(), 60_000);
    const sub = AppState.addEventListener("change", state => { if (state === "active") void refresh(); });
    return () => { clearInterval(timer); sub.remove(); };
  }, [refresh]);

  const value = useMemo<Store>(() => ({
    sheet, deals, loading, failed, refresh,
    listing: id => sheet?.listings.find(l => l.id === id),
    cemetery: id => sheet?.cemeteries.find(c => c.id === id),
    setHold: (id, hold) => setSheet(s => s && { ...s, listings: s.listings.map(l => (l.id === id ? { ...l, hold } : l)) }),
    addAgreement: a => setDeals(d => ({ requests: d?.requests ?? [], agreements: [a, ...(d?.agreements ?? []).filter(x => x.id !== a.id)] })),
    removeAgreement: id => setDeals(d => d && { ...d, agreements: d.agreements.filter(x => x.id !== id) }),
    addRequest: r => setDeals(d => ({ agreements: d?.agreements ?? [], requests: [r, ...(d?.requests ?? [])] })),
    saved: kept.saved, toggleSaved: id => keep(k => ({ ...k, saved: k.saved.includes(id) ? k.saved.filter(x => x !== id) : [id, ...k.saved] })),
    wanted: kept.wanted, setWanted: ids => keep(k => ({ ...k, wanted: ids })),
    // A conversation does not run on for ever: the phone keeps the latest part and lets the oldest messages go.
    chat: kept.chat, setChat: update => keep(k => ({ ...k, chat: update(k.chat).slice(-CHAT_KEEPS) })),
  }), [sheet, deals, loading, failed, refresh, kept, keep]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const store = useContext(Ctx);
  if (!store) throw new Error("useStore needs StoreProvider");
  return store;
}
