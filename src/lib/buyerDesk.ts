// The office's window onto the phone app's price sheet and assistant: the same plots, prices and answers,
// read as the signed-in team member through the routes the phone app calls.
import { useCallback, useEffect, useState } from "react";
import type { z } from "zod/v4";
import { supabase } from "@/integrations/supabase/client";
import type { FieldAnswer, FieldBlock, FieldCemetery, FieldListing, FieldSheet } from "@/lib/api-schemas/field";
import { type Kind, KIND_NAMES, kindOf } from "../../expo/lib/kinds";

export type Plot = z.infer<typeof FieldListing>;
export type DeskCemetery = z.infer<typeof FieldCemetery>;
export type Sheet = z.infer<typeof FieldSheet>;
export type DeskBlock = z.infer<typeof FieldBlock>;
export type DeskAnswer = z.infer<typeof FieldAnswer>;
export type DeskMessage = { id: string; role: "user" | "assistant"; text: string; blocks?: DeskBlock[]; suggestions?: string[]; failed?: boolean };

async function call<T>(path: string, body?: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sign in again to load the price sheet.");
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, "API-Version": "1", ...(body ? { "Content-Type": "application/json" } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) throw new Error(res.status === 403 ? "Your account cannot see the price sheet." : "The price sheet could not be loaded.");
  return (await res.json()) as T;
}

// One copy of the sheet for every card on the page, re-read at most every five minutes.
const FRESH_MS = 5 * 60 * 1000;
let held: { at: number; promise: Promise<Sheet> } | null = null;
const listeners = new Set<() => void>();
export function loadSheet(force = false): Promise<Sheet> {
  if (!force && held && Date.now() - held.at < FRESH_MS) return held.promise;
  const promise = call<Sheet>("/api/public/field/sheet");
  held = { at: Date.now(), promise };
  promise.catch(() => { if (held?.promise === promise) held = null; });
  if (force) promise.then(() => listeners.forEach(l => l()), () => undefined);
  return promise;
}

export function useSheet() {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const read = useCallback((force = false) => {
    setFailed(null);
    loadSheet(force).then(setSheet, (e: unknown) => setFailed(e instanceof Error ? e.message : "The price sheet could not be loaded."));
  }, []);
  useEffect(() => {
    read();
    const again = () => read();
    listeners.add(again);
    return () => { listeners.delete(again); };
  }, [read]);
  return { sheet, failed, reload: () => read(true) };
}

export const askDesk = (messages: DeskMessage[]) =>
  call<DeskAnswer>("/api/public/field/assistant", { messages: messages.filter(m => !m.failed).slice(-8).map(m => ({ role: m.role, text: m.text.slice(0, 1200) })) });

const PICKS_EVENT = "buyer-ai:changed";
export const announceBuyerAiChange = () => { if (typeof window !== "undefined") window.dispatchEvent(new Event(PICKS_EVENT)); };

/** The plots the Buyer AI put in its reply to this buyer (drafted or sent); empty when it held off or has not drafted. */
export function useBuyerAiPicks(submissionId: string): string[] {
  const [picks, setPicks] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    const read = async () => {
      const { data } = await supabase.from("buyer_ai_drafts").select("status,inventory_snapshot").eq("submission_id", submissionId).is("deleted_at", null).maybeSingle();
      if (!live) return;
      const offered = data && ["proposed", "sending", "sent", "send_failed"].includes(data.status);
      const rows = offered && Array.isArray(data.inventory_snapshot) ? (data.inventory_snapshot as { listing_id?: unknown }[]) : [];
      setPicks(rows.map(r => r?.listing_id).filter((x): x is string => typeof x === "string"));
    };
    setPicks([]);
    void read();
    window.addEventListener(PICKS_EVENT, read);
    return () => { live = false; window.removeEventListener(PICKS_EVENT, read); };
  }, [submissionId]);
  return picks;
}

export const money = (value: number | null | undefined) => (value == null ? "—" : `$${Math.round(value).toLocaleString("en-US")}`);
export const gardenName = (l: Plot) => l.garden || l.section || "Section on request";
export const kindLine = (l: Plot) => (l.spaces > 1 ? l.property : l.property.replace(/^\d+\s+/, "").replace(/^./, c => c.toUpperCase()).replace(/s$/, ""));
export const plotKind = (l: Plot): Kind => kindOf(l.property, l.propertyType);
export const kindLabel = (k: Kind) => KIND_NAMES[k];
export const readyLabel = (l: Plot) => (l.underAgreement ? "Sale pending" : l.hold ? `On hold${l.hold.by ? ` · ${l.hold.by}` : ""}` : l.availability === "Ready now" ? "Ready now" : `Paperwork ${l.availability}`);
export const readyState = (l: Plot): "held" | "ready" | "waiting" => (l.underAgreement || l.hold ? "held" : l.availability === "Ready now" ? "ready" : "waiting");

/** One line for a buyer email: the garden, what it is and the price with the transfer fee in it. No lot or space numbers. */
export function emailLine(l: Plot) {
  const several = l.spaces > 1 && l.allSpaces;
  return `${gardenName(l)} (${kindLine(l).toLowerCase()}): ${money(l.perSpace)}${several ? ` for one space, or ${money(l.allSpaces)} for all ${l.spaces} together` : ""}, including the ${money(l.transferFee)} cemetery transfer fee.`;
}

/** Plain-text search over what staff type: cemetery, city, garden, kind or sheet code. */
export function plotMatches(l: Plot, query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = `${l.cemetery} ${l.city} ${l.garden} ${l.section} ${l.property} ${l.propertyType} ${l.ref} ${l.location} ${l.availability}`.toLowerCase();
  return words.every(w => hay.includes(w));
}
