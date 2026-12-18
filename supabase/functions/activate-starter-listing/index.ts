import { escHtml } from "../_shared/safeOutput.ts";
// Public endpoint hit when a seller clicks the "Select Starter" button in
// their quote email. Flips the pending free transaction to paid, marks the
// submission as an accepted Starter listing, and sends a branded confirmation
// email + admin notification. No auth required — validated by the opaque
// payment_transactions row UUID passed in the URL.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { z } from "https://esm.sh/zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const BodySchema = z.object({ transactionId: z.string().uuid() });

/** Kick the next automated step (listing agreement / family tree). */
async function runAutopilot(submissionId: string, step: string): Promise<Record<string, any>> {
  try {
    const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/autopilot`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        apikey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      },
      body: JSON.stringify({ submission_id: submissionId, step }),
    });
    const text = await res.text();
    console.log("autopilot", step, res.status);
    try { return JSON.parse(text); } catch { return {}; }
  } catch (e) {
    console.error("autopilot call failed", step, e);
    return {};
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }
  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: "Invalid transactionId" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { transactionId } = parsed.data;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: tx } = await supabase
      .from("payment_transactions")
      .select("*")
      .eq("id", transactionId)
      .maybeSingle();

    if (!tx) {
      return new Response(JSON.stringify({ error: "Selection link not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (tx.kind !== "listing_fee" || (tx.metadata as any)?.listing_tier !== "starter") {
      return new Response(JSON.stringify({ error: "This link is not a Starter selection" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const alreadyActive = tx.status === "paid";
    let auto: Record<string, any> = {};
    const nowIso = new Date().toISOString();

    // Look up cemetery/name for the confirmation UI + emails.
    const { data: submission } = await supabase
      .from("contact_submissions")
      .select("id, name, email, cemetery, quote_amount, quote_sent_at, quote_response, accepted_quote_amount, ownership_answers")
      .eq("id", tx.submission_id)
      .maybeSingle();

    // Guard: only sellers who were actually sent a quote/listing-options
    // email can activate a Starter. Prevents URL prefetch, link scanners,
    // and accidental opens from marking a submission as paid.
    if (!submission?.quote_sent_at && tx.status !== "paid") {
      return new Response(JSON.stringify({ error: "This selection link isn't active yet — please wait for your quote email before selecting a listing option." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }


    if (!alreadyActive) {
      // Flip pending → paid.
      await supabase.from("payment_transactions").update({
        status: "paid",
        paid_at: nowIso,
      }).eq("id", transactionId);

      // Record the customer's free listing choice. Choosing a listing tier is
      // also an acceptance of the quoted price.
      // Fee-waived sellers are told to click Starter; we record it as Pro.
      const asPro = !!(submission as any)?.ownership_answers?.autopilot?.freeListingAsPro;
      const starterPatch: Record<string, unknown> = {
        listing_tier: asPro ? "pro" : "starter",
        listing_option: asPro ? "pro" : "starter",
        listing_paid_at: nowIso,
        payment_received_at: nowIso,
      };
      if ((submission as any)?.quote_response !== "accepted") {
        const perSpace = Number((submission as any)?.quote_amount ?? 0) || 0;
        starterPatch.quote_response = "accepted";
        starterPatch.quote_responded_at = nowIso;
        starterPatch.acceptance_channel = "listing_selection";
        starterPatch.accepted_quote_amount =
          (submission as any)?.accepted_quote_amount ?? (perSpace > 0 ? perSpace : null);
      }
      await supabase.from("contact_submissions").update(starterPatch as any).eq("id", tx.submission_id);

      // Confirmation email to the seller.
      const firstName = (tx.recipient_name || submission?.name || "").split(" ")[0] || "there";
      const cemLabel = submission?.cemetery || "your cemetery";
      const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f7f3ee;font-family:Georgia,serif;color:#1f2937;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f3ee;padding:32px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid #ead9c9;border-radius:14px;max-width:640px;">
<tr><td style="padding:28px 32px;border-bottom:1px solid #f1e6da;text-align:center;">
<div style="font-size:22px;letter-spacing:.18em;color:#7c3a2e;font-weight:600;">TEXAS CEMETERY BROKERS</div>
<div style="font-size:11px;letter-spacing:.28em;color:#a08a76;margin-top:6px;text-transform:uppercase;">Serving all of Texas</div>
</td></tr>
<tr><td style="padding:32px 40px;font-size:15px;line-height:1.7;">
<p>Dear ${escHtml(firstName)},</p>
<p>Thank you for selecting our <strong>${asPro ? "Pro listing" : "Starter listing"}</strong> for your property at ${escHtml(cemLabel)}. Your listing is now active — there is no upfront cost for this tier.</p>
<p>Our next step is to send you the Exclusive Sales Agreement to sign, which formally lists your property with us. You will receive that in a separate email shortly.</p>
<p>If you have additional documentation (deed, photos, cemetery letters), simply reply and attach them.</p>
<p>Warm regards,<br><strong>Alexander James</strong><br>Cemetery Salesperson<br>Texas Cemetery Brokers</p>
</td></tr></table></td></tr></table></body></html>`;
      try {
        if (tx.recipient_email) {
          await supabase.functions.invoke("gmail-action", {
            body: {
              action: "send",
              to: tx.recipient_email,
              subject: `Your ${asPro ? "Pro" : "Starter"} listing is active — Texas Cemetery Brokers`,
              htmlBody: html,
              body: html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(),
            },
          });
        }
      } catch (e) { console.error("Starter confirmation email failed", e); }

      // Admin notification.
      try {
        const { data: admins } = await supabase.from("user_roles").select("user_id").in("role", ["admin", "staff"]);
        if (admins?.length) {
          const recipients = [...new Set(admins.map((a: any) => a.user_id))];
          await supabase.from("user_notifications").insert(recipients.map((uid: string) => ({
            user_id: uid,
            title: "Starter listing selected",
            body: `${tx.recipient_name || tx.recipient_email || "Seller"} clicked to activate a free Starter listing.`,
            link_url: `/admin?tab=submissions&submission=${tx.submission_id}`,
            source_type: "listing_tier",
            source_id: tx.submission_id,
          })));
        }
      } catch (e) { console.error("Starter admin notify failed", e); }

      // Accepted quote -> prepare the listing agreement straight away.
      auto = await runAutopilot(tx.submission_id, "listing_agreement");
    } else {
      // Returning to an already-activated link: hand back the same signing page.
      auto = await runAutopilot(tx.submission_id, "listing_agreement");
    }

    return new Response(JSON.stringify({
      ok: true,
      alreadyActive,
      signUrl: (auto?.sign_url as string) ?? null,
      recipientName: tx.recipient_name,
      recipientEmail: tx.recipient_email,
      cemetery: submission?.cemetery ?? null,
    }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e: any) {
    console.error("activate-starter-listing error:", e);
    return new Response(JSON.stringify({ error: String(e?.message ?? e) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
