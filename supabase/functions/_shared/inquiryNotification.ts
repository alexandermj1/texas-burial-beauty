// Builds the "new inquiry" email the owners get when a form is filled in.
// Pure: no network, so the website tests can check what it shows.
import { escHtml } from "./safeOutput.ts";
import { buyerCemeteryNames } from "./cemeteryMatching.ts";

// deno-lint-ignore no-explicit-any
export type Inquiry = any;
export type InquiryKind = "BUYER" | "SELLER" | "GENERAL INQUIRY";
export interface InquiryContext {
  /** Earlier inquiries from the same email address, newest first. */
  earlier?: { created_at?: string | null; source?: string | null; cemetery?: string | null; customer_kind?: string | null }[];
}

const BUYER_SOURCES = ["buy_property_wizard", "buy_inquiry", "cemetery_page_buyer", "preneed_guide_form"];

export function inquiryKind(s: Inquiry): InquiryKind {
  const kindRaw = String(s.customer_kind || "").toLowerCase();
  const src = String(s.source || "").toLowerCase();
  if (kindRaw === "buyer" || BUYER_SOURCES.includes(s.source) || /buy|wizard/.test(src)) return "BUYER";
  if (kindRaw === "seller" || /sell|quote|valuation/.test(src) || s.inquiry_channel === "bayer_sell_a_plot" || s.deed_owner_names) return "SELLER";
  return "GENERAL INQUIRY";
}

const FORM_NAMES: Record<string, string> = {
  seller_quote: "Seller quote form",
  buy_property_wizard: "Buyer form (step-by-step)",
  buy_inquiry: "Buyer form on the contact page",
  cemetery_page_buyer: "Buyer form on a cemetery page",
  preneed_guide_form: "Preneed guide form",
  contact: "Contact form",
};
const CHANNEL_NAMES: Record<string, string> = {
  email_inbound: "Email sent to us (no form)",
  bayer_sell_a_plot: "Bayer “Sell a Plot” form",
  texas_contact: "Contact form",
  texas_buy_contact: "Buyer form on the contact page",
  texas_cemetery_page: "Buyer form on a cemetery page",
  texas_preneed_guide: "Preneed guide form",
  texas_buy_wizard: "Buyer form on the buy page",
};
const words = (v: string) => v.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** Plain-English name of the form or page the inquiry came from. */
export function formName(s: Inquiry): string {
  const ch = String(s.inquiry_channel ?? "");
  const src = String(s.source ?? "");
  if (ch === "email_inbound" || ch === "bayer_sell_a_plot") return CHANNEL_NAMES[ch]!;
  const base = FORM_NAMES[src] ?? CHANNEL_NAMES[ch] ?? (src ? words(src) : "Website form");
  // Regional and guide pages tag the channel, e.g. texas_austin_metro.
  const place = ch && !CHANNEL_NAMES[ch] ? ` — ${words(ch.replace(/^texas_/, ""))} page` : "";
  return base + place;
}

const has = (v: unknown) => v !== null && v !== undefined && String(v).trim() !== "";

/** Splits the form's packed text into its "Label: value" answers and the person's own words. */
export function splitAnswers(text: string | null | undefined): { answers: [string, string][]; own: string } {
  const answers: [string, string][] = [];
  const own: string[] = [];
  let free = false;
  for (const line of String(text ?? "").split(/\r?\n/)) {
    if (!free) {
      if (/^\s*(message from (the )?(buyer|seller|customer)|message|notes?|comments?)\s*:\s*$/i.test(line)) { free = true; continue; }
      const m = line.match(/^\s*([A-Z][A-Za-z /&'-]{1,34}):\s+(\S.*)$/);
      if (m) { answers.push([m[1]!.trim(), m[2]!.trim()]); continue; }
      if (!line.trim()) continue;
      free = true;
    }
    own.push(line);
  }
  return { answers, own: own.join("\n").trim() };
}

function fmtDT(v: unknown): string {
  if (!v) return "";
  const d = new Date(String(v));
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" }) + " Texas time";
}
const fmtSize = (n: unknown) => {
  const b = Number(n);
  if (!Number.isFinite(b) || b <= 0) return "";
  return b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
};

/** "2 min 14 sec" from the seconds the website form recorded; empty when it was not timed. */
/** The website page a form was sent from, as an address staff can read and open. */
export function fmtFormPage(v: unknown): string {
  const path = String(v ?? "").trim().split(/[?#\s]/)[0] ?? "";
  if (!path.startsWith("/") || path.startsWith("//")) return "";
  return "texascemeterybrokers.com" + (path === "/" ? " (home page)" : path.slice(0, 300));
}

export function fmtFormTime(v: unknown): string {
  const n = Number(v);
  if (v === null || v === undefined || v === "" || !Number.isFinite(n) || n < 0) return "";
  const s = Math.round(n);
  if (s < 60) return `${s} sec`;
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  if (h) return `${h} hr${m ? ` ${m} min` : ""}`;
  return `${m} min${r ? ` ${r} sec` : ""}`;
}

type Row = [string, string];
const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Everything the email shows, as plain data (the HTML is built from this). */
export function inquirySections(s: Inquiry, ctx: InquiryContext = {}) {
  const kind = inquiryKind(s);
  const region: "Bayer" | "Texas" = s.inquiry_channel === "bayer_sell_a_plot" ? "Bayer" : "Texas";
  const cemeteries = buyerCemeteryNames(s);

  const packed = splitAnswers(has(s.details) ? s.details : s.message);
  // A second free-text field that says something different is shown too.
  const second = has(s.details) && has(s.message) && norm(String(s.message)) !== norm(String(s.details))
    ? splitAnswers(s.message) : { answers: [] as [string, string][], own: "" };

  const contact: Row[] = [];
  const push = (rows: Row[], label: string, v: unknown) => { if (has(v)) rows.push([label, String(v).trim()]); };
  push(contact, "Name", s.name);
  push(contact, "Email", s.email);
  push(contact, "Phone", s.phone);
  push(contact, "Preferred contact", s.preferred_contact);
  push(contact, "Came in through", formName(s));
  push(contact, "Page the form was on", fmtFormPage(s.form_page));
  push(contact, "Received", fmtDT(s.created_at));
  push(contact, "Time to fill in the form", fmtFormTime(s.form_seconds));

  const asked: Row[] = [];
  if (cemeteries.length > 1) push(asked, "Cemeteries chosen", cemeteries.map((c, i) => `${i + 1}. ${c}`).join("\n"));
  else push(asked, "Cemetery", cemeteries[0]);
  if (has(s.cemetery_original) && norm(String(s.cemetery_original)) !== norm(String(s.cemetery ?? ""))) push(asked, "Cemetery as they typed it", s.cemetery_original);
  push(asked, "Cemetery city", s.cemetery_city);
  push(asked, "Area", s.region);
  push(asked, "Property type", s.property_type);
  push(asked, kind === "BUYER" ? "Spaces wanted" : "Spaces", s.plot_count ?? s.spaces);
  push(asked, "Section / garden", s.section);
  push(asked, "Lawn", s.lawn);
  push(asked, "Space numbers", s.space_numbers);
  push(asked, "Plot description", s.plot_description);
  push(asked, "Budget", s.budget);
  push(asked, "Timeline", s.timeline);
  // Answers the form packed into its text and that have no column of their own.
  const shown = new Set(asked.map(([, v]) => norm(v)));
  const labels = new Set(asked.map(([k]) => norm(k)));
  const SAME: Record<string, string> = { "plots wanted": "spaces wanted", "spaces wanted": "spaces wanted", region: "area", cemeteries: "cemeteries chosen", section: "section garden" };
  for (const [k, v] of [...packed.answers, ...second.answers]) {
    const label = SAME[norm(k)] ?? norm(k);
    if (labels.has(label) || shown.has(norm(v))) continue;
    if (norm(k) === "cemeteries" && cemeteries.length) continue;
    labels.add(label); shown.add(norm(v));
    asked.push([k, v]);
  }

  const ownership: Row[] = [];
  push(ownership, "Names on the deed", s.deed_owner_names);
  push(ownership, "Deed owners are", s.deed_owners_status);
  push(ownership, "Their relationship to the owner", s.relationship_to_owner);
  push(ownership, "Ownership type", s.ownership_type);
  push(ownership, "When and how it was bought", s.purchase_info);
  push(ownership, "Prepaid / endowment", s.prepaid_endowment_info);

  const files = (Array.isArray(s.seller_attachments) ? s.seller_attachments : [])
    .filter((f: any) => f && has(f.name))
    .map((f: any) => [String(f.name), fmtSize(f.size)] as Row);

  const own = [packed.own, second.own].filter(Boolean).join("\n\n");

  const earlier = (ctx.earlier ?? []).slice(0, 5).map((e) => {
    const k = inquiryKind(e as Inquiry);
    const what = k === "BUYER" ? "Buyer" : k === "SELLER" ? "Seller" : "General";
    return [fmtDT(e.created_at).replace(" Texas time", ""), [what, e.cemetery].filter(has).join(" — ")] as Row;
  });

  const summary = [
    cemeteries.length > 1 ? `${cemeteries[0]} +${cemeteries.length - 1} more` : cemeteries[0],
    s.property_type,
    has(s.plot_count ?? s.spaces) ? `${s.plot_count ?? s.spaces} space${String(s.plot_count ?? s.spaces) === "1" ? "" : "s"}` : asked.find(([k]) => /plots wanted|spaces wanted/i.test(k))?.[1]?.replace(/^(\d+)$/, "$1 wanted"),
    s.budget,
    s.timeline,
    kind === "SELLER" && files.length ? `${files.length} file${files.length === 1 ? "" : "s"} uploaded` : null,
  ].filter(has).join(" · ");

  return { kind, region, cemeteries, summary, contact, asked, ownership, files, own, earlier, earlierTotal: ctx.earlier?.length ?? 0 };
}

export function inquirySubject(s: Inquiry): string {
  const { kind, region, cemeteries } = inquirySections(s);
  const who = s.name || s.email || "New lead";
  return `${kind} — Customer inquiry — ${region}: ${who}${cemeteries[0] ? ` — ${cemeteries[0]}` : ""}`;
}

export function inquiryHtml(s: Inquiry, ctx: InquiryContext = {}): string {
  const v = inquirySections(s, ctx);
  const kindColor = v.kind === "BUYER" ? "#2f5d8a" : v.kind === "SELLER" ? "#a0522d" : "#666666";
  const regionColor = v.region === "Bayer" ? "#8b5e3c" : "#6b8e5a";
  const adminUrl = `https://www.texascemeterybrokers.com/admin?submission=${encodeURIComponent(s.id ?? "")}`;
  const cell = (k: string, val: string) =>
    `<tr><td style="padding:7px 10px;background:#f0ede4;font-weight:600;width:190px;vertical-align:top;border-bottom:1px solid #e3dfd3;">${escHtml(k)}</td><td style="padding:7px 10px;vertical-align:top;white-space:pre-wrap;border-bottom:1px solid #e3dfd3;">${val}</td></tr>`;
  const table = (title: string, rows: Row[], render: (r: Row) => string = ([, val]) => escHtml(val)) => rows.length ? `
  <h2 style="font-size:15px;color:#3d4a2e;margin:22px 0 8px 0;">${escHtml(title)}</h2>
  <table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;width:100%;font-size:14px;border:1px solid #ddd;">${rows.map((r) => cell(r[0], render(r))).join("")}</table>` : "";
  const contactCell = ([k, val]: Row) =>
    k === "Email" ? `<a href="mailto:${escHtml(val)}" style="color:#2f5d8a;">${escHtml(val)}</a>`
    : k === "Phone" ? `<a href="tel:${escHtml(val.replace(/[^\d+]/g, ""))}" style="color:#2f5d8a;">${escHtml(val)}</a>`
    : escHtml(val);
  const askedTitle = v.kind === "BUYER" ? "What they are looking for" : v.kind === "SELLER" ? "The property they want to sell" : "What they asked about";
  const ownBlock = v.own ? `
  <h2 style="font-size:15px;color:#3d4a2e;margin:22px 0 8px 0;">In their own words</h2>
  <div style="border-left:4px solid ${kindColor};background:#faf8f2;padding:12px 14px;font-size:14px;line-height:1.5;white-space:pre-wrap;">${escHtml(v.own)}</div>` : "";
  const more = v.earlierTotal > v.earlier.length ? `<p style="font-size:12px;color:#888;margin:6px 0 0 0;">and ${v.earlierTotal - v.earlier.length} more</p>` : "";
  const missing = [
    !s.phone ? "no phone number" : "",
    !s.email ? "no email address" : "",
    v.kind === "SELLER" && !v.files.length ? "no deed or files uploaded" : "",
    v.kind !== "GENERAL INQUIRY" && !v.cemeteries.length ? "no cemetery named" : "",
  ].filter(Boolean);
  return `
<div style="font-family:Arial,sans-serif;max-width:680px;margin:0 auto;color:#222;">
  <p style="margin:0 0 10px 0;"><span style="display:inline-block;background:${kindColor};color:#fff;font-weight:700;letter-spacing:0.08em;font-size:18px;padding:8px 16px;border-radius:8px;">${v.kind}</span>
  <span style="display:inline-block;background:${regionColor};color:#fff;font-weight:600;letter-spacing:0.06em;font-size:12px;padding:4px 10px;border-radius:999px;text-transform:uppercase;margin-left:6px;">${v.region}</span></p>
  <h1 style="border-bottom:2px solid ${regionColor};padding-bottom:8px;color:#3d4a2e;margin:0 0 6px 0;font-size:24px;">${escHtml(s.name || s.email || "New inquiry")}</h1>
  ${v.summary ? `<p style="margin:6px 0 0 0;font-size:15px;color:#333;">${escHtml(v.summary)}</p>` : ""}
  <p style="margin:16px 0 4px 0;"><a href="${adminUrl}" style="display:inline-block;background:${regionColor};color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:10px 18px;border-radius:8px;">Open in admin panel →</a></p>
  ${table("Contact", v.contact, contactCell)}
  ${table(askedTitle, v.asked)}
  ${ownBlock}
  ${table("Ownership", v.ownership)}
  ${table(`Files they uploaded (${v.files.length})`, v.files, ([, size]) => escHtml(size || "attached"))}
  ${table("Has contacted us before", v.earlier)}${more}
  ${missing.length ? `<p style="margin:18px 0 0 0;font-size:13px;color:#8a5a00;">Not given: ${escHtml(missing.join(", "))}.</p>` : ""}
  <p style="margin-top:24px;font-size:12px;color:#888;">You're receiving this because you're listed as an owner of Texas Cemetery Brokers.</p>
</div>`;
}
