// Sends an instant email notification to the owners whenever a new
// customer inquiry / contact_submission is created.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { inquiryHtml, inquirySubject } from "../_shared/inquiryNotification.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";
const FROM_EMAIL = "texascemeterybrokers@gmail.com";
const TO_EMAILS = [
  "alexandermaclarenjames@gmail.com",
  "simonjamesphd@gmail.com",
  "emmamaclaren@gmail.com",
];

function b64url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function encodeSubject(s: string): string {
  if (/^[\x20-\x7E]*$/.test(s)) return s;
  const b = btoa(unescape(encodeURIComponent(s)));
  return `=?UTF-8?B?${b}?=`;
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const GOOGLE_MAIL_API_KEY = Deno.env.get("GOOGLE_MAIL_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");
    if (!GOOGLE_MAIL_API_KEY) throw new Error("GOOGLE_MAIL_API_KEY missing");

    const body = await req.json().catch(() => ({}));
    const submissionId: string | undefined = body?.submission_id;
    let s: any = body?.submission;

    if (!s && submissionId) {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );
      const { data, error } = await supabase
        .from("contact_submissions")
        .select("*")
        .eq("id", submissionId)
        .maybeSingle();
      if (error) throw new Error(`Lookup failed: ${error.message}`);
      s = data;
    }

    if (!s) throw new Error("No submission provided");

    // Start an approval-only Buyer AI draft immediately; the owner email must not wait on AI.
    if (!body?.resend && s.id && (s.customer_kind === "buyer" || ["buy_property_wizard", "buy_inquiry", "cemetery_page_buyer", "preneed_guide_form"].includes(s.source))) {
      const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const task = fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/buyer-agent`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, apikey: key },
        body: JSON.stringify({ action: "auto", submission_id: s.id }),
      }).then(async (r) => { if (!r.ok) console.error("buyer draft failed", r.status, await r.text()); }).catch((e) => console.error("buyer draft failed", e));
      (globalThis as any).EdgeRuntime?.waitUntil?.(task);
    }

    // What the email shows lives in _shared/inquiryNotification (tested from the website).
    // Earlier inquiries from the same address give the owners context at a glance.
    let earlier: any[] = [];
    if (s.email && s.id) {
      try {
        const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
        const { data } = await db.from("contact_submissions")
          .select("created_at, source, cemetery, customer_kind")
          .ilike("email", String(s.email).trim().replace(/[\\%_]/g, "\\$&"))
          .neq("id", s.id).is("deleted_at", null)
          .order("created_at", { ascending: false }).limit(20);
        earlier = data ?? [];
      } catch (e) { console.warn("earlier inquiries lookup failed", e); }
    }
    const subject = encodeSubject(inquirySubject(s));
    const html = inquiryHtml(s, { earlier });

    // The empty line between the headers and the message is required: without it the
    // email arrives with a subject and no content.
    const headers = [
      `From: Texas Cemetery Brokers <${FROM_EMAIL}>`,
      `To: ${TO_EMAILS.join(", ")}`,
      `Subject: ${subject}`,
      s.email ? `Reply-To: ${String(s.email).replace(/[\r\n]+/g, " ").trim()}` : "",
      `MIME-Version: 1.0`,
      `Content-Type: text/html; charset="UTF-8"`,
      `Content-Transfer-Encoding: base64`,
    ].filter(Boolean);
    const content = btoa(unescape(encodeURIComponent(html))).match(/.{1,76}/g)?.join("\r\n") ?? "";
    const mime = [...headers, "", content].join("\r\n");

    const raw = b64url(mime);

    const sendRes = await fetch(`${GATEWAY_URL}/users/me/messages/send`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "X-Connection-Api-Key": GOOGLE_MAIL_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw }),
    });
    const sendJson = await sendRes.json();
    if (!sendRes.ok) {
      console.error("Gmail send failed", sendRes.status, sendJson);
      throw new Error(`Gmail send failed [${sendRes.status}]: ${JSON.stringify(sendJson)}`);
    }

    return new Response(
      JSON.stringify({ ok: true, sent_to: TO_EMAILS, gmail_message_id: sendJson.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    console.error(err);
    return new Response(JSON.stringify({ ok: false, error: err?.message ?? String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
