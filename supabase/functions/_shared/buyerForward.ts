// A copy of every email a buyer sends us goes to Simon (owner, 23 Dec 2026).
// Pure helpers; sync-inbox does the sending.
import { escHtml } from "./safeOutput.ts";

export const BUYER_FORWARD_TO = "simonjamesphd@gmail.com";
/** Only mail received from this moment on is forwarded; older buyer mail is not re-sent. */
export const BUYER_FORWARD_FROM = "2026-12-23T17:45:00.000Z";
export const BUYER_SOURCES = ["buy_property_wizard", "buy_inquiry", "cemetery_page_buyer", "preneed_guide_form"];

/** Same test Buyer AI uses for "this record is a buyer". */
export const isBuyerRecord = (s: { customer_kind?: string | null; source?: string | null } | null | undefined): boolean =>
  !!s && (s.customer_kind === "buyer" || (!["seller", "partner"].includes(String(s.customer_kind ?? "")) && BUYER_SOURCES.includes(String(s.source ?? ""))));

export interface ForwardEmail { from_email?: string | null; from_name?: string | null; subject?: string | null; body_text?: string | null; snippet?: string | null; received_at?: string | null }
export interface ForwardBuyer { id: string; name?: string | null; cemetery?: string | null; phone?: string | null }

export function buyerForwardSubject(em: ForwardEmail, buyer: ForwardBuyer): string {
  const who = buyer.name || em.from_name || em.from_email || "Buyer";
  return `BUYER EMAIL — ${who}: ${(em.subject || "(no subject)").replace(/[\r\n]+/g, " ").slice(0, 150)}`;
}

export function buyerForwardHtml(em: ForwardEmail, buyer: ForwardBuyer): string {
  const adminUrl = `https://www.texascemeterybrokers.com/admin?submission=${encodeURIComponent(buyer.id)}`;
  const when = em.received_at
    ? new Date(em.received_at).toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" }) + " Texas time"
    : "";
  const body = (em.body_text || em.snippet || "").trim() || "(This email had no text — it may be only an attachment. Open the buyer's page to see it.)";
  const line = (k: string, v: string) => v ? `<div><strong>${k}:</strong> ${v}</div>` : "";
  return `
<div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;color:#222;">
  <p style="margin:0 0 10px 0;"><span style="display:inline-block;background:#2f5d8a;color:#fff;font-weight:700;letter-spacing:0.08em;font-size:14px;padding:6px 12px;border-radius:8px;">BUYER EMAIL</span></p>
  <div style="font-size:14px;line-height:1.6;background:#f0ede4;padding:12px 14px;border-radius:8px;">
    ${line("From", `${escHtml(buyer.name || em.from_name || "")} &lt;${escHtml(em.from_email || "")}&gt;`)}
    ${line("Phone", escHtml(buyer.phone || ""))}
    ${line("Cemetery", escHtml(buyer.cemetery || ""))}
    ${line("Subject", escHtml(em.subject || "(no subject)"))}
    ${line("Received", escHtml(when))}
  </div>
  <div style="margin:16px 0;border-left:4px solid #2f5d8a;padding:4px 14px;font-size:14px;line-height:1.55;white-space:pre-wrap;">${escHtml(body)}</div>
  <p style="margin:14px 0;"><a href="${adminUrl}" style="display:inline-block;background:#6b8e5a;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 18px;border-radius:8px;">Open the buyer in the admin panel →</a></p>
  <p style="font-size:12px;color:#888;">Automatic copy of a buyer's email to info@texascemeterybrokers.com. Attachments are saved on the buyer's page. Reply from the admin panel so the conversation stays on their record.</p>
</div>`;
}
