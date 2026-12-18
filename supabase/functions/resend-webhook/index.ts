// Receives Resend webhook events (email.bounced, email.complained, email.opened,
// email.clicked, email.delivered) and updates marketing_sends + marketing_contacts.
// Paste this function's public URL into Resend → Webhooks after deploy.
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const b64 = (bytes: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(bytes)));

/**
 * Checks the provider's signature (Svix scheme) when RESEND_WEBHOOK_SECRET is
 * set. Returns false for a missing, stale or wrong signature.
 */
export async function signedByProvider(req: Request, raw: string, secret: string): Promise<boolean> {
  const id = req.headers.get("svix-id"), stamp = req.headers.get("svix-timestamp"), sent = req.headers.get("svix-signature");
  if (!id || !stamp || !sent) return false;
  if (Math.abs(Date.now() / 1000 - Number(stamp)) > 300) return false;
  const keyBytes = Uint8Array.from(atob(secret.replace(/^whsec_/, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const expected = b64(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${stamp}.${raw}`)));
  return sent.split(" ").some((part) => part.split(",")[1] === expected);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE);
  try {
    const raw = await req.text();
    const secret = Deno.env.get("RESEND_WEBHOOK_SECRET");
    if (secret && !(await signedByProvider(req, raw, secret))) return new Response("Not authorised", { status: 401 });
    const payload = JSON.parse(raw);
    const type: string = payload?.type || "";
    const data = payload?.data || {};
    const emailId: string | undefined = data?.email_id || data?.id;
    const ts = new Date().toISOString();

    const patch: Record<string, unknown> = {};
    let contactPatch: Record<string, unknown> = {};
    let campaignField: string | null = null;
    if (type === "email.opened") { patch.opened_at = ts; campaignField = "total_opened"; }
    else if (type === "email.clicked") { patch.clicked_at = ts; campaignField = "total_clicked"; }
    else if (type === "email.bounced") {
      patch.bounced_at = ts; patch.status = "bounced"; campaignField = "total_bounced";
      contactPatch.bounced_at = ts;
    } else if (type === "email.complained") {
      patch.complained_at = ts; patch.status = "complained"; campaignField = "total_unsubscribed";
      contactPatch.complained_at = ts; contactPatch.unsubscribed_at = ts;
    } else if (type === "email.delivered") {
      // no-op, already recorded as sent
      return new Response("ok");
    } else {
      return new Response("ignored");
    }

    let campaignId: string | null = null;
    if (emailId) {
      const { data: send } = await admin
        .from("marketing_sends")
        .select("id,campaign_id,contact_id")
        .eq("resend_email_id", emailId)
        .maybeSingle();
      if (send) {
        campaignId = send.campaign_id;
        await admin.from("marketing_sends").update(patch).eq("id", send.id);
        if (send.contact_id && Object.keys(contactPatch).length) {
          await admin.from("marketing_contacts").update(contactPatch).eq("id", send.contact_id);
        }
      }
    }
    // An event counts only when it names a message we actually sent (its
    // provider id is long and private). Events are never matched by an email
    // address or campaign label supplied in the request.
    if (campaignId && campaignField) {
      // Increment the aggregate counter atomically-ish.
      const { data: camp } = await admin
        .from("marketing_campaigns")
        .select(campaignField)
        .eq("id", campaignId)
        .maybeSingle();
      if (camp) {
        const current = Number((camp as any)[campaignField] ?? 0);
        await admin
          .from("marketing_campaigns")
          .update({ [campaignField]: current + 1 })
          .eq("id", campaignId);
      }
    }
    return new Response("ok", { headers: corsHeaders });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as any)?.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
