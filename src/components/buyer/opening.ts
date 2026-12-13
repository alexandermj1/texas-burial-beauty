import { supabase } from "@/integrations/supabase/client";

export type Opening = { version: "classic" | "3d"; visitor?: string };
const key = "tcb:buyer-opening:v1";
export function assignOpening(page: boolean, preview: string | null): Opening {
  if (!page || typeof window === "undefined") return { version: "classic" };
  if (preview === "3d" || preview === "classic") return { version: preview };
  let visitor = crypto.randomUUID() as string;
  try {
    const previous = localStorage.getItem(key);
    if (
      previous &&
      /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
        previous,
      )
    )
      visitor = previous;
    else localStorage.setItem(key, visitor);
  } catch {
    /* Private browsing: keep this assignment for the current visit. */
  }
  // The first random bit of a v4 UUID splits visitors evenly.
  const version = parseInt(visitor[0], 16) < 8 ? "classic" : "3d";
  const live = [
    "texascemeterybrokers.com",
    "www.texascemeterybrokers.com",
    "texas-burial-beauty.lovable.app",
  ].includes(location.hostname);
  return { version, visitor: live ? visitor : undefined };
}

export async function measure(
  { visitor, version }: Opening,
  milestone: "view" | "answer" | "complete",
) {
  if (!visitor) return;
  try {
    const { error } = await supabase.rpc("record_buyer_opening", {
      p_visitor: visitor,
      p_version: version,
      p_milestone: milestone,
    });
    if (error) console.warn("Buyer measurement unavailable", error.code);
  } catch {
    /* Measurement must never interrupt an enquiry. */
  }
}
