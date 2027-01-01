// A copy of every email a buyer sends us goes to the owners (Simon, 23 Dec 2026;
// Alexander added 1 Jan 2027), and so does a notice whenever Buyer AI did not reply.
// These go only to OWNER_COPY_TO as separate emails: the buyer is never a recipient.
// Pure helpers; sync-inbox sends the copies and buyer-agent sends the notices.
import { escHtml } from "./safeOutput.ts";

export const OWNER_COPY_TO = ["simonjamesphd@gmail.com", "alexandermaclarenjames@gmail.com"];
export const BUYER_FORWARD_TO = OWNER_COPY_TO.join(", ");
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


// ===== "Buyer AI did not reply" notices =====
/** Drafts last touched before this are not reported. */
export const BUYER_ALERT_FROM = "2026-12-20T00:00:00.000Z";
const STUCK_MS = 30 * 60 * 1000;
const PENDING = "Automatic pre-send check pending.";
// Stopped before sending for a reason that is safe to try once more on the next sweep.
const RETRY_ONCE = ["Inventory changed. Draft again before approving.", "Pricing policy changed.", "The email contains an unverified price.", "The email is missing a verified total"];
// Deliberate stops: the buyer was already written to, or replies are switched off for them.
const ON_PURPOSE = /already emailed this address|replies are off|closed or paused|Buyer email missing/i;

export interface AlertDraft { status?: string | null; error?: string | null; reason?: string | null; updated_at?: string | null }

/** Why the owners should hear about this draft, or null when Buyer AI replied, is still working, or stopped on purpose. */
export function buyerAlertReason(d: AlertDraft, nowMs: number): string | null {
  const error = String(d.error ?? "").trim(), reason = String(d.reason ?? "").trim();
  const stale = nowMs - Date.parse(String(d.updated_at ?? "")) > STUCK_MS;
  switch (d.status) {
    case "failed": return `The AI could not write a reply. ${error}`.trim();
    case "send_failed": return `The reply could not be sent, or may not have gone. Check the buyer's emails before writing again. ${error}`.trim();
    case "held": return /^Already contacted/i.test(reason) ? null : `The AI held its reply back for a person to check. ${reason}`.trim();
    case "processing": case "sending": return stale ? "The AI started on a reply more than 30 minutes ago and never finished it." : null;
    case "proposed":
      if (!error || ON_PURPOSE.test(error)) return null;
      if (error === PENDING) return stale ? "The AI wrote a reply more than 30 minutes ago but it has not been sent." : null;
      if (RETRY_ONCE.some((p) => error.startsWith(p))) return null;
      return `The AI wrote a reply but its final check stopped it from being sent. ${error}`;
    default: return null;
  }
}

export const buyerAlertSubject = (buyer: ForwardBuyer): string =>
  `AI DID NOT REPLY — ${(buyer.name || "Buyer").replace(/[\r\n]+/g, " ").slice(0, 80)}${buyer.cemetery ? ` (${buyer.cemetery.replace(/[\r\n]+/g, " ").slice(0, 60)})` : ""}`;

export function buyerAlertText(why: string, buyer: ForwardBuyer & { email?: string | null }): string {
  return `The AI did not reply to this buyer. They have had no email from us.\n\nBuyer: ${buyer.name || "(no name)"} <${buyer.email || ""}>\nPhone: ${buyer.phone || "-"}\nCemetery: ${buyer.cemetery || "-"}\n\nWhat happened: ${why}\n\nOpen the buyer: https://www.texascemeterybrokers.com/admin?submission=${encodeURIComponent(buyer.id)}\n\nThis notice went only to the owners. The buyer has not been told anything.`;
}

export function buyerAlertHtml(why: string, buyer: ForwardBuyer & { email?: string | null }): string {
  const adminUrl = `https://www.texascemeterybrokers.com/admin?submission=${encodeURIComponent(buyer.id)}`;
  const line = (k: string, v: string) => v ? `<div><strong>${k}:</strong> ${v}</div>` : "";
  return `
<div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;color:#222;">
  <p style="margin:0 0 10px 0;"><span style="display:inline-block;background:#a8432f;color:#fff;font-weight:700;letter-spacing:0.08em;font-size:14px;padding:6px 12px;border-radius:8px;">AI DID NOT REPLY</span></p>
  <p style="font-size:15px;line-height:1.5;margin:0 0 12px 0;">This buyer has had no email from us. Someone needs to reply to them.</p>
  <div style="font-size:14px;line-height:1.6;background:#f0ede4;padding:12px 14px;border-radius:8px;">
    ${line("Buyer", `${escHtml(buyer.name || "")} &lt;${escHtml(buyer.email || "")}&gt;`)}
    ${line("Phone", escHtml(buyer.phone || ""))}
    ${line("Cemetery", escHtml(buyer.cemetery || ""))}
  </div>
  <div style="margin:16px 0;border-left:4px solid #a8432f;padding:4px 14px;font-size:14px;line-height:1.55;white-space:pre-wrap;"><strong>What happened:</strong> ${escHtml(why)}</div>
  <p style="margin:14px 0;"><a href="${adminUrl}" style="display:inline-block;background:#6b8e5a;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 18px;border-radius:8px;">Open the buyer in the admin panel →</a></p>
  <p style="font-size:12px;color:#888;">This notice went only to the owners. The buyer has not been told anything.</p>
</div>`;
}
