import { emailMatchClause, filterEmail } from "../_shared/safeOutput.ts";
import { scheduledCaller, staffCaller } from "../_shared/callerAccess.ts";
import { aiFetch, labelRun } from "../_shared/aiRunLabel.ts";
import { generateResponse } from "npm:@lovable.dev/ai-gateway@0.1.11";
import { recoverBuyerCredits, retryableBuyerCreditDraft } from "./creditRecovery.ts";
import { automaticSendError, retryableAutomaticSendDraft, resumableAutomaticSendDraft, AUTOMATIC_SEND_PENDING } from "./sendRecovery.ts";
// Buyer AI: prepares one approval-only reply for a buyer inquiry using real seller inventory.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { createLovableAiGatewayRunIdFetch } from "./run-id.ts";
import { normalizeBuyerFees } from "./quoteFigures.ts";
import { buyerQuotePricing, BUYER_PRICING_VERSION } from "../_shared/buyerQuotePricing.ts";
import { buyerQuoteTextError, inventoryOfferKey } from "./quoteValidation.ts";
import { automaticReplyTiming, BUYER_REPLY_MIN_DELAY_MS } from "./replyTiming.ts";
import { buyerReplyAllowed } from "./autoReplyPreference.ts";
import { buyerDocumentReadiness, countBuyerDocuments } from "./documentReadiness.ts";
import { requestedSpaces } from "./requestedSpaces.ts";
import { resolveBuyerCemetery, buyerCemeteryNames, pinBuyerCemetery } from "./cemeteryMatching.ts";
import { BUYER_ALERT_FROM, OWNER_COPY_TO, buyerAlertHtml, buyerAlertReason, buyerAlertSubject, buyerAlertText } from "../_shared/buyerForward.ts";
import { plotMapFor, plotMapLinks, linkPlotMapsHtml } from "../_shared/plotMaps.ts";
import { category, openToOtherCemeteries, missingOwnOptions, offersNoOwnStock, OFFER_OWN_STOCK_FEEDBACK } from "./inventoryPolicy.ts";

const MODEL = "openai/gpt-6-astra";
const GATEWAY = "https://ai.gateway.lovable.dev/v1/responses";
const HIDDEN = new Set(["e07b4a4c-56d1-4b2f-bc27-7989314d008f", "fcb3b678-3ac9-4207-83fe-86fb7952ae41"]);
const BUYER_SOURCES = new Set(["buy_property_wizard", "buy_inquiry", "cemetery_page_buyer", "preneed_guide_form", "buyer"]);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("auto"), submission_id: z.string().uuid() }),
  z.object({ action: z.literal("run"), submission_id: z.string().uuid() }),
  z.object({ action: z.literal("preview_matches"), submission_id: z.string().uuid() }),
  z.object({ action: z.literal("set_auto_reply"), submission_id: z.string().uuid(), enabled: z.boolean() }),
  z.object({ action: z.literal("example"), submission_id: z.string().uuid() }),
  z.object({ action: z.literal("resume") }),
  z.object({ action: z.literal("sweep") }),
  z.object({ action: z.literal("exclude"), draft_id: z.string().uuid(), listing_id: z.string().uuid() }),
  z.object({ action: z.literal("approve"), draft_id: z.string().uuid(), subject: z.string().min(1).max(200), body: z.string().min(1).max(8000) }),
  z.object({ action: z.literal("reject"), draft_id: z.string().uuid(), reason: z.string().max(500).nullable() }),
]);
// Owner rule (16 Dec 2026): buyer emails quote the price and the transfer fee only, so the writer never sees how a total is built up.
const withoutFeeBreakdown = ({ seller_name, add_on_fees, partial_offer, ...o }: any) => ({ ...o, partial_offer: partial_offer ? { spaces: partial_offer.spaces, our_total: partial_offer.our_total, retail_total: partial_offer.retail_total } : null });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const canon = (s: unknown) => String(s ?? "").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/memorial\s+park|funeral\s+home|cemetery|mortuary|mausoleum|memorial|gardens?|[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const money = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const isBuyer = (s: any) => s.customer_kind === "buyer" || (!["seller", "partner"].includes(s.customer_kind) && BUYER_SOURCES.has(s.source));
// Broad, competitor-safe garden name: no lot, block, row, grave or space identifiers.
const lawn = (s: any) => {
  // Keep the garden/section name (e.g. "Masters Lawn", "Section 28"); drop lot, space, row and grave detail.
  let raw = String(s.lawn || s.section || "").split("·")[0];
  raw = raw.replace(/\([^)]*\)/g, " ").replace(/\b(lot|block|row|grave|space|spaces|sp|plot|crypt|niche)\b[\s\S]*$/i, "").replace(/[,;:/-]+\s*$/g, "").replace(/\s+/g, " ").trim();
  const c = canon(s.cemetery).replace(/\s/g, ""), r = canon(raw).replace(/\s/g, "");
  if (raw.length < 3 || !r || r === c || c.includes(r) || r.includes(c) || /^(tbd|unknown|n\/?a|section|sec)$/i.test(raw) || /cemetery|memorial park|funeral|mortuary/i.test(raw)) return null;
  return raw;
};
const isPreneed = (b: any) => /pre.?need|future|planning|not urgent|year|ahead/i.test(`${b.timeline ?? ""} ${b.message ?? ""}`);

async function staff(db: any, req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data } = await db.auth.getUser(token);
  if (!data.user || HIDDEN.has(data.user.id)) return null;
  const { data: role } = await db.from("user_roles").select("role").eq("user_id", data.user.id).in("role", ["admin", "staff"]).limit(1).maybeSingle();
  return role ? { id: data.user.id, name: data.user.email ?? "Staff" } : null;
}

async function cemeteryDirectory(db: any) {
  const rows: any[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.from("texas_cemeteries").select("name,city,region,county,latitude,longitude,transfer_fee").is("deleted_at", null).order("id").range(offset, offset + 999);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if ((data ?? []).length < 1000) return rows;
  }
}

async function inventory(db: any, buyer: any, exclude: string[] = [], directory?: any[]) {
  if (!directory) {
    directory = await cemeteryDirectory(db);
  }
  const resolved = resolveBuyerCemetery(buyer.cemetery, directory, buyer.cemetery_city || areaOf(buyer));
  if (canon(buyer.cemetery) && !resolved) throw new Error("Cemetery name is unrecognised or ambiguous. Staff must confirm it before a no-inventory reply can be drafted.");
  const wantCem = canon(resolved?.name), kind = (category(buyer.property_type) !== "any" ? category(buyer.property_type) : category(buyer.message));
  if (!wantCem) return { kind, items: [] as any[] };
  const data: any[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data: page, error: inventoryError } = await db.from("contact_submissions").select("id,name,created_at,cemetery,cemetery_city,property_type,section,lawn,plot_count,spaces,quote_amount,accepted_quote_amount,transfer_fee_amount,buyer_fees,cemetery_retail,la_signed_at,quote_response,ownership_answers,documents_requested_at,documents_completed_at,reserved_until,customer_kind,source")
      .is("deleted_at", null).is("archived_at", null).is("closed_at", null).is("sold_at", null)
      .or("la_signed_at.not.is.null,quote_response.eq.accepted").order("id").range(offset, offset + 999);
    if (inventoryError) throw new Error(inventoryError.message);
    data.push(...(page ?? []));
    if ((page ?? []).length < 1000) break;
  }
  // Same transfer fee the buyer workspace uses: the cemetery directory's fee first, the record's own fee as fallback.
  const dirFee = resolved?.transfer_fee ?? null;
  const rows = (data ?? []).filter((s: any) => !exclude.includes(s.id) && !isBuyer(s) && resolveBuyerCemetery(s.cemetery, directory ?? [], s.cemetery_city)?.name === resolved!.name && (!s.reserved_until || new Date(s.reserved_until) < new Date()) && (kind === "any" || category(s.property_type) === kind));
  if (!rows.length) return { kind, items: [] };
  const ids = rows.map((r: any) => r.id);
  const { data: docs, error: docsError } = await db.from("submission_documents").select("submission_id,status,doc_code,document_type").in("submission_id", ids).is("deleted_at", null);
  if (docsError) throw new Error(docsError.message);
  // How many spaces the buyer asked for (form field, then message).
  const want = requestedSpaces(buyer.spaces, buyer.message);
  let items = rows.map((s: any) => {
    const count = Math.max(1, Number(s.plot_count) || Number(s.spaces) || 1);
    const fee = dirFee ?? s.transfer_fee_amount;
    const base = { quoteAmount: s.quote_amount, acceptedAmount: s.accepted_quote_amount, transferFee: fee, buyerFees: normalizeBuyerFees(s.buyer_fees), retailPerSpace: s.cemetery_retail };
    const figures = buyerQuotePricing({ ...base, plotCount: count });
    // Buyers can take part of a group: price exactly the number of spaces they asked for.
    const part = want >= 1 && want < count && fee != null ? buyerQuotePricing({ ...base, plotCount: want }) : null;
    const ourTotal = figures.hasQuote && fee != null ? figures.buyerPriceTotal : null;
    const retail = Number(s.cemetery_retail) > 0 ? Number(s.cemetery_retail) * count : null;
    const own = (docs ?? []).filter((d: any) => d.submission_id === s.id);
    const documentReadiness = buyerDocumentReadiness(s, countBuyerDocuments(own));
    const readiness = documentReadiness.complete ? "available now"
      : documentReadiness.almostComplete ? "available in about 2 weeks"
      : isPreneed(buyer) && s.la_signed_at ? "available within about a month, if that meets your timeframe" : "available";
    const rt = retail;
    const ot = ourTotal;
    return { listing_id: s.id, map_link: plotMapFor({ cemetery: s.cemetery, city: s.cemetery_city, lawn: s.lawn, section: s.section })?.pdfUrl ?? null, seller_name: s.name ?? null, garden: lawn(s), spaces: count, retail_per_space: rt != null ? money(rt / count) : null, our_price_per_space: ot != null ? money(Math.ceil(ot / count * 100) / 100) : null, type: category(s.property_type), readiness, listed_at: String(s.la_signed_at ?? s.created_at ?? "").slice(0, 10), agreement_signed: !!s.la_signed_at, savings_percent: rt && ot ? Math.floor((1 - ot / rt) * 100) : null, retail_total: rt != null ? money(rt) : null, our_total: ot != null ? money(ot) : null, transfer_fee: fee != null && Number(fee) > 0 ? money(Number(fee)) : null, partial_offer: part?.hasQuote ? { spaces: want, our_total: money(part.buyerPriceTotal), retail_total: money(Number(s.cemetery_retail) * want), add_on_fees: part.buyerFees.map(f => `${f.label} ${money(f.amount)}`) } : null, add_on_fees: figures.buyerFees.map((f: any) => `${f.label} ${money(f.amount)}`), pricing_version: BUYER_PRICING_VERSION };
  }).filter((x: any) => x.our_total && x.retail_total);
  if (rows.length && !items.length) throw new Error("Matching spaces exist, but retail or buyer pricing needs staff confirmation. No waitlist reply has been drafted.");
  // No hard space-count filter: the form field is often wrong (e.g. "1 plot" while the
  // message describes a four-person family estate). The model reads the whole inquiry
  // and decides which options genuinely fit; we just give it the range, largest groups first.
  items.sort((a: any, b: any) => b.spaces - a.spaces);
  return { kind, items };
}

// No cemetery named: find cemeteries in the area they mention (region, city or county) where we hold matching spaces.
const areaOf = (b: any) => String(`${b.details ?? ""}\n${b.message ?? ""}`.match(/(?:region|city|area|location)\s*:\s*([^\n]+)/i)?.[1] ?? b.cemetery_city ?? "").replace(/^greater\s+/i, "").replace(/[,.]?\s*(tx|texas)\b.*$/i, "").trim();
async function matches(db: any, buyer: any, exclude: string[] = []) {
  const names = buyerCemeteryNames(buyer);
  if (names.some((n) => canon(n))) {
    const all = await cemeteryDirectory(db);
    // Every cemetery the buyer picked must be identified before anything is said about stock there.
    const wanted: any[] = [];
    for (const n of names.filter((n) => canon(n))) {
      const m = resolveBuyerCemetery(n, all ?? [], buyer.cemetery_city || areaOf(buyer));
      if (!m) throw new Error("Cemetery name is unrecognised or ambiguous. Staff must confirm it before a no-inventory reply can be drafted.");
      if (!wanted.some((w) => w.name === m.name)) wanted.push(m);
    }
    const multi = wanted.length > 1;
    // In-memory only: retain the buyer's original submission and sent email.
    buyer.cemetery = wanted[0].name; buyer.other_cemeteries = wanted.slice(1).map((w) => w.name);
    let own: { kind: string; items: any[]; requested_cemeteries?: string[]; requested_without_options?: string[] } = { kind: "any", items: [] };
    const empty: string[] = [];
    for (const w of wanted) {
      const r = await inventory(db, pinBuyerCemetery(buyer, w), exclude, all ?? []);
      if (!r.items.length) empty.push(w.name);
      own = { kind: r.kind, items: [...own.items, ...(multi ? r.items.map((x: any) => ({ ...x, cemetery: w.name, requested_cemetery: true })) : r.items)] };
    }
    if (multi) { own.requested_cemeteries = wanted.map((w) => w.name); own.requested_without_options = empty; }
    if (!openToOtherCemeteries(buyer)) return { ...own, area: null as string | null };
    // Look at nearby cemeteries we serve too: as the main options when nothing is at
    // their cemeteries, or as a couple of extra choices (within ~25 miles) when there is.
    const milesFrom = (me: any, a: any) => {
      if (me.latitude == null || me.longitude == null || a.latitude == null || a.longitude == null) return 9999;
      const rad = Math.PI / 180, dLat = (a.latitude - me.latitude) * rad, dLng = (a.longitude - me.longitude) * rad;
      const h = Math.sin(dLat / 2) ** 2 + Math.cos(me.latitude * rad) * Math.cos(a.latitude * rad) * Math.sin(dLng / 2) ** 2;
      return 3959 * 2 * Math.asin(Math.sqrt(h));
    };
    // Distance and closeness are measured from the nearest of the cemeteries they asked for.
    const miles = (a: any) => Math.min(...wanted.map((me) => milesFrom(me, a)));
    const rank = (c: any) => Math.min(...wanted.map((me) => (me.city && c.city === me.city ? 0 : me.region && c.region === me.region ? 1 : 2)));
    const wantedKeys = new Set(wanted.map((w) => canon(w.name)));
    const hasOwn = own.items.length > 0;
    const near = (all ?? []).filter((c: any) => !wantedKeys.has(canon(c.name)) && (!hasOwn || miles(c) <= 25))
      .sort((a: any, b: any) => (hasOwn ? 0 : rank(a) - rank(b)) || miles(a) - miles(b) || a.name.localeCompare(b.name));
    const alt: any[] = [];
    const cap = hasOwn ? 2 : 4;
    for (const c of near.slice(0, hasOwn ? 15 : near.length)) {
      if (alt.length >= cap) break;
      const away = Math.round(miles(c));
      try { const r = await inventory(db, pinBuyerCemetery(buyer, c), exclude, all ?? []); alt.push(...r.items.slice(0, hasOwn ? 1 : 2).map((x: any) => ({ ...x, cemetery: c.name, ...(hasOwn ? { also_nearby: true } : { nearby_alternative: true }), miles_away: away }))); } catch { /* needs staff pricing */ }
    }
    if (hasOwn) return { ...own, items: [...own.items, ...alt.slice(0, cap)], area: null as string | null };
    const kept = alt.slice(0, 4);
    return { ...own, items: kept, area: null, nearest_miles_away: kept.length ? Math.min(...kept.map((x: any) => x.miles_away ?? 9999)) : null };
  }
  const area = areaOf(buyer), kind = (category(buyer.property_type) !== "any" ? category(buyer.property_type) : category(buyer.message));
  if (area.length < 3) return { kind, items: [] as any[], area: null };
  const like = `%${area.replace(/[%_,()]/g, " ")}%`;
  let { data: cems } = await db.from("texas_cemeteries").select("name").is("deleted_at", null).or(`region.ilike.${like},city.ilike.${like},county.ilike.${like}`).order("name").limit(80);
  // If the area text barely matched anything, widen to the whole state rather than miss cemeteries.
  let areaWidened = false;
  if ((cems ?? []).length < 3) {
    areaWidened = true;
    const allCems = await cemeteryDirectory(db);
    const have = new Set((cems ?? []).map((c: any) => c.name));
    cems = [...(cems ?? []), ...(allCems ?? []).filter((c: any) => !have.has(c.name))];
  }
  // Check every cemetery in the area (not just the first few alphabetically), keep the
  // best-fitting option per cemetery, then offer a spread across several cemeteries.
  const want = requestedSpaces(buyer.spaces, buyer.message);
  const score = (x: any) => (x.readiness === "available now" ? 0 : /2 weeks/.test(x.readiness) ? 1 : 2) * 10 + (want >= 1 && (x.spaces === want || x.partial_offer) ? 0 : 5);
  const perCem: any[][] = [];
  // One light read of which cemeteries hold live stock, so we only price those.
  const dir = await cemeteryDirectory(db);
  const stocked = new Set<string>();
  for (let offset = 0; ; offset += 1000) {
    const { data: page } = await db.from("contact_submissions").select("cemetery,cemetery_city").is("deleted_at", null).is("archived_at", null).is("closed_at", null).is("sold_at", null).or("la_signed_at.not.is.null,quote_response.eq.accepted").order("id").range(offset, offset + 999);
    for (const r of page ?? []) { const m = resolveBuyerCemetery(r.cemetery, dir ?? [], r.cemetery_city); if (m) stocked.add(m.name); }
    if ((page ?? []).length < 1000) break;
  }
  for (const c of (cems ?? []).filter((c: any) => stocked.has(c.name))) {
    if (!areaWidened || perCem.length < 8) {
      try { const r = await inventory(db, pinBuyerCemetery(buyer, c), exclude, dir ?? []); const best = [...r.items].sort((a: any, b: any) => score(a) - score(b) || (b.savings_percent ?? 0) - (a.savings_percent ?? 0)); if (best.length) perCem.push(best.map((x: any) => ({ ...x, cemetery: c.name }))); } catch { /* pricing needs staff; skip that cemetery */ }
    }
  }
  perCem.sort((a, b) => score(a[0]) - score(b[0]));
  const items: any[] = perCem.map((g) => g[0]);
  for (const g of perCem) if (items.length < 8 && g[1]) items.push(g[1]);
  return { kind, items: items.slice(0, 8), area, area_widened: areaWidened };
}

// Inventory search the model can call itself, so it can look around like a broker
// when the first options don't suit the buyer. Returns only safe, supplied fields.
async function searchTool(db: any, buyer: any, exclude: string[], args: any) {
  const type = args.property_type && args.property_type !== "any" ? args.property_type : buyer.property_type;
  const all = await cemeteryDirectory(db);
  const cems = all ?? [];
  const find = (n: string) => resolveBuyerCemetery(n, cems, buyer.cemetery_city || areaOf(buyer));
  const dist = (a: any, b: any) => {
    if (!a || !b || a.latitude == null || b.latitude == null || a.longitude == null || b.longitude == null) return null;
    const r = Math.PI / 180, dLat = (b.latitude - a.latitude) * r, dLng = (b.longitude - a.longitude) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dLng / 2) ** 2;
    return Math.round(3959 * 2 * Math.asin(Math.sqrt(h)));
  };
  const requested = buyerCemeteryNames(buyer).filter((n) => canon(n)).map((n) => find(n)).filter(Boolean) as any[];
  if (requested.length && !openToOtherCemeteries(buyer) && (!args.cemetery || !requested.some((r) => r.name === find(String(args.cemetery))?.name))) {
    return { error: "The buyer named the cemeteries they want and has not invited alternatives. Search only their requested cemeteries, not other locations.", items: [] };
  }
  let targets: any[] = [];
  let origin: any = null;
  if (args.cemetery) { const c = find(String(args.cemetery)); if (!c) return { error: "No cemetery we serve by that name", items: [] }; targets = [c]; }
  else if (args.near_cemetery) {
    origin = find(String(args.near_cemetery));
    if (!origin) return { error: "No cemetery we serve by that name", items: [] };
    const max = Number(args.max_miles) || 30;
    targets = cems.filter((c: any) => c !== origin).map((c: any) => ({ ...c, _d: dist(origin, c) })).filter((c: any) => c._d != null && c._d <= max).sort((a: any, b: any) => a._d - b._d).slice(0, 40);
  } else if (args.area) {
    const q = String(args.area).toLowerCase();
    targets = cems.filter((c: any) => [c.city, c.region, c.county, c.name].some((v: any) => String(v ?? "").toLowerCase().includes(q))).slice(0, 60);
  } else return { error: "Give cemetery, near_cemetery or area", items: [] };
  const items: any[] = [];
  for (const c of targets) {
    if (items.length >= 25) break;
    try {
      const r = await inventory(db, { ...pinBuyerCemetery(buyer, c), property_type: type }, exclude, cems);
      for (const x of r.items) items.push({ ...x, cemetery: c.name, city: c.city, miles_away: origin ? c._d : undefined });
    } catch { /* pricing needs staff */ }
  }
  return { cemeteries_checked: targets.length, items };
}

async function sharedContext(db: any, buyer: any) {
  const email = String(buyer.email ?? "").toLowerCase();
  const [pb, emails, notes] = await Promise.all([
    db.from("ai_playbook").select("content").is("deleted_at", null).order("version", { ascending: false }).limit(1).maybeSingle(),
    email ? db.from("email_messages").select("from_email,subject,body_text,snippet,received_at").or(`matched_submission_id.eq.${buyer.id}${emailMatchClause(email)}`).is("deleted_at", null).order("received_at", { ascending: false }).limit(8) : Promise.resolve({ data: [] }),
    db.from("customer_notes").select("body,author_name,created_at").eq("submission_id", buyer.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(10),
  ]);
  return {
    playbook: String(pb.data?.content ?? "").slice(0, 12000),
    emails: (emails.data ?? []).map((m: any) => ({ from: m.from_email, subject: m.subject, at: m.received_at, text: String(m.body_text || m.snippet || "").slice(0, 1500) })),
    notes: (notes.data ?? []).map((n: any) => ({ by: n.author_name, at: n.created_at, text: String(n.body ?? "").slice(0, 600) })),
  };
}

// Like the seller AI, read each matched seller record in full (deed scans, notes, emails) so the
// model understands the plot itself. Private context only: never stored in the snapshot or emailed.
async function recordContext(db: any, items: any[]) {
  const out: Record<string, any> = {};
  await Promise.all(items.map(async (it: any) => {
    const { data: s } = await db.from("contact_submissions").select("customer_profile_id,email,plot_description,section,lawn,property_type,message,details").eq("id", it.listing_id).maybeSingle();
    if (!s) return;
    const em = String(s.email ?? "").toLowerCase();
    const [files, notes, mails] = await Promise.all([
      s.customer_profile_id ? db.from("customer_files").select("document_type,extracted_summary").eq("customer_profile_id", s.customer_profile_id).is("deleted_at", null).not("extracted_summary", "is", null).limit(8) : Promise.resolve({ data: [] }),
      db.from("customer_notes").select("body").eq("submission_id", it.listing_id).is("deleted_at", null).order("created_at", { ascending: false }).limit(6),
      db.from("email_messages").select("subject,body_text,snippet").or(`matched_submission_id.eq.${it.listing_id}${filterEmail(em) ? `,from_email.ilike.%${filterEmail(em)}%` : ""}`).is("deleted_at", null).order("received_at", { ascending: false }).limit(4),
    ]);
    out[it.listing_id] = {
      record_fields: { plot_description: s.plot_description, section: s.section, lawn: s.lawn, property_type: s.property_type, seller_message: String(s.message ?? "").slice(0, 600), details: s.details },
      deed_and_document_scans: (files.data ?? []).map((f: any) => ({ type: f.document_type, summary: String(f.extracted_summary ?? "").slice(0, 700) })),
      staff_notes: (notes.data ?? []).map((n: any) => String(n.body ?? "").slice(0, 400)),
      seller_emails: (mails.data ?? []).map((m: any) => ({ subject: m.subject, text: String(m.body_text || m.snippet || "").slice(0, 700) })),
    };
  }));
  return out;
}

async function model(apiKey: string, buyer: any, items: any[], kind: string, feedback?: string | null, ctx: any = { playbook: "", emails: [], notes: [] }, records: Record<string, any> = {}, lastContact: string | null = null, area: string | null = null, location: { nearest_miles_away?: number | null; area_widened?: boolean; requested_cemeteries?: string[]; requested_without_options?: string[] } = {}, tool?: { db: any; exclude: string[]; found: Map<string, any> }) {
  const preneed = isPreneed(buyer);
  const instructions = `${ctx.playbook ? `HOUSE PLAYBOOK (shared with our seller AI — follow its tone, politeness, voice and sign-off rules; seller-only procedures like quotes, listing agreements and paperwork do not apply to buyers):\n${ctx.playbook}\n\nBUYER REPLY RULES (these override the playbook for buyers):\n` : ""}Think like an experienced, gracious broker writing personally to this buyer. Understand what they actually want from their form, emails and notes, decide which options genuinely suit them and in what order, and write a natural email a person would send — not a template. You draft one warm, concise email from Texas Cemetery Brokers to a cemetery-property buyer. A staff member reviews it before sending.
Rules: use only the supplied facts. Match ${kind === "any" ? "the requested property" : kind} type. Do not focus on or mention their budget/price range. For each option state garden, number of spaces, cemetery retail and our price exactly as supplied. The retail_total and our_total figures are the exact price for all spaces in that option and must always be stated. The retail_per_space and our_price_per_space figures are what those totals work out to per space and are optional: mention one only when it helps the buyer and it is a whole-dollar figure that multiplied by the number of spaces equals the total; otherwise leave it out rather than quoting an awkward figure with cents. Never multiply per-space figures together to reach a different total. Never give lot, block, row, grave, crypt, niche or space identifiers. Do not invent features, availability or fees.
Make what the price covers obvious: our price is the final price we charge for those spaces and already includes the cemetery's transfer_fee, which is charged once for the whole transfer rather than per space. Say this plainly in one short sentence after the options — naming the fee once when every option shares the same amount, or per option when they differ. The only fee an email ever names is the cemetery transfer fee: never mention a brokerage adjustment fee, an adjustment, add-on fees, our buyer's premium, commission, markup or how the price is built up; never present the transfer fee as something added on top of our price; never itemise or add figures up; and never state a total that differs from our price as supplied.
NEW BUYER PRICING: supplied final totals already include an adjustment where required to reach at least 70% of actual cemetery retail for that exact number of spaces. Never round down, discount, recompute or substitute historical seller prices. Higher totals remain unchanged. When partial_offer is present, use its exact total and its retail_total for the requested subset. Do not invent a different subset price.
Keep each option's readiness meaning exactly — never make a space sound sooner or more certain than supplied, and never imply we do not have the space — but word it naturally as described under COMPOSE THE EMAIL AS A WHOLE (owner rule, 16 Dec 2026). This section is about wording and layout ONLY: it never changes which options are offered (every suitable own-cemetery option is still presented, whatever its availability), the timing apology, the closing paragraph or the sign-off from Simon with his personal cell, all exactly as required above. The email must read as one clear letter a thoughtful person wrote — neither a stack of identical blocks nor a clever paragraph the buyer has to untangle. Clarity comes first. Structure: a short opening reflecting what they asked for; one sentence introducing what we have; then the options as a simple list, ONE short line each, so every option's own line carries the price for the number of spaces the buyer wants and the matching cemetery price, and the buyer never has to look elsewhere in the email to find an option's price. Never write "respectively", "noted below", "as above" or any other cross-reference. When an option is a larger group, add its whole-group cemetery and our totals briefly at the end of that same line, in brackets. Order the list with spaces available now first; put a short plain heading line above each availability group (for example "Available now:" and "Available within about a month:") instead of repeating the availability on every line, and say any qualifier about whether the timing suits them at most once in the whole email. Do not repeat the same sentence shape or the same caveat from line to line — once the first line has set the pattern, later lines can be briefer. If one fact is true of every option (for example the same cemetery price), you may say it once in the introducing sentence and leave it off the lines, but only when that makes the email simpler to read. Where the record genuinely supports it, add one short honest sentence on how the options differ. Write garden and section names in ordinary capitalisation, and never add remarks about what our records lack (such as a garden name not being recorded). Then the single transfer-fee sentence, anything about cemeteries without options, and the required close and Simon sign-off. Every required total must still appear exactly as supplied and no supplied fact may be changed, softened or dropped to achieve this.
MAP LINKS (owner rule, 20 Dec 2026): when an option has a map_link, put one extra line directly under that option's line reading exactly "See where it is on the cemetery map: " followed by that option's map_link, copied character for character. It is a private link to our map of the cemetery with that garden or section highlighted. Never alter, shorten or invent a link, never give an option another option's link, and write no map line for an option whose map_link is null. The map line is not a second option line and carries no price.
If staff_feedback_on_previous_draft is present, a staff member declined the last draft for that reason — correct that specific problem in the new draft while still following every rule above.`;
  const gateway = createLovableAiGatewayRunIdFetch();
  const tools = tool ? [{ type: "function", name: "search_inventory", description: "Search our live cemetery property inventory. Provide exactly one of cemetery, near_cemetery (with max_miles) or area (city/region/county text).", strict: false, parameters: { type: "object", properties: { cemetery: { type: "string" }, near_cemetery: { type: "string" }, max_miles: { type: "number" }, area: { type: "string" }, property_type: { type: "string", description: "burial, niche, crypt, etc. Omit to use the buyer's" } } } }] : undefined;
  for (const it of items) tool?.found.set(it.listing_id, it);
  const input: any[] = [{ role: "user", content: JSON.stringify({ buyer: { first_name: String(buyer.name ?? "").split(/\s+/)[0] || "there", cemetery: buyer.cemetery, type: buyer.property_type, spaces: buyer.spaces, timeline: buyer.timeline, message: buyer.message, details: buyer.details }, prior_emails: ctx.emails, staff_notes: ctx.notes, options: items.map((o: any) => ({ ...withoutFeeBreakdown(o), private_seller_record: records[o.listing_id] ?? null })), staff_feedback_on_previous_draft: feedback ?? null, last_contact_at: lastContact, requested_cemeteries: location.requested_cemeteries ?? null, requested_cemeteries_without_options: location.requested_without_options ?? null, searched_area: area, nearest_miles_away: location.nearest_miles_away ?? null, area_widened: !!location.area_widened, inquiry_age_days: Math.floor((Date.now() - new Date(buyer.created_at).getTime()) / 86400000) }) }];
  for (let round = 0; round < 6; round++) {
    const res = await aiFetch(`Buyer AI — finding options and drafting reply to ${String(buyer.name ?? "buyer")}`, GATEWAY, { method: "POST", headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "fetch" }, body: JSON.stringify({
      model: MODEL, instructions, stream: true, store: false, reasoning: { effort: "high", summary: "auto" }, include: ["reasoning.encrypted_content"], input,
      ...(tools && round < 5 ? { tools } : {}),
      text: { format: { type: "json_schema", name: "buyer_reply", strict: true, schema: { type: "object", additionalProperties: false, required: ["should_send", "subject", "body", "reason", "chosen_listing_ids", "omitted_options"], properties: { should_send: { type: "boolean" }, subject: { type: "string" }, body: { type: "string" }, reason: { type: "string" }, chosen_listing_ids: { type: "array", items: { type: "string" } }, omitted_options: { type: "array", items: { type: "object", additionalProperties: false, required: ["listing_id", "reason"], properties: { listing_id: { type: "string" }, reason: { type: "string" } } } } } } } },
    }) }, gateway.fetch.bind(gateway));
    if (!res.ok || !res.body) { let message = await res.text(); try { const j = JSON.parse(message); message = j.message ?? j.error?.message ?? j.error ?? message; } catch { /* keep */ } const e = new Error(String(message).slice(0, 500)) as Error & { status?: number }; e.status = res.status; throw e; }
    const reader = res.body.getReader(), dec = new TextDecoder(); let buf = "", out = "", failed = ""; const outputs: any[] = [];
    while (true) { const { value, done } = await reader.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i; while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!line.startsWith("data:")) continue; try { const e = JSON.parse(line.slice(5)); if (e.type === "response.output_text.delta") out += e.delta ?? ""; if (e.type === "response.output_item.done" && e.item) outputs.push(e.item); if (e.type === "response.failed" || e.type === "error") failed = JSON.stringify(e).slice(0, 300); } catch { /* partial */ } } }
    if (failed) throw new Error(failed);
    const calls = outputs.filter((o: any) => o.type === "function_call");
    if (calls.length && tool) {
      input.push(...outputs.filter((o: any) => o.type === "reasoning" || o.type === "function_call"));
      for (const c of calls) {
        let result: any;
        try {
          result = await searchTool(tool.db, buyer, tool.exclude, JSON.parse(c.arguments || "{}"));
          const recs = await recordContext(tool.db, result.items ?? []);
          for (const it of result.items ?? []) tool.found.set(it.listing_id, it);
          result.items = (result.items ?? []).map((o: any) => ({ ...withoutFeeBreakdown(o), private_seller_record: recs[o.listing_id] ?? null }));
        } catch (e) { result = { error: String((e as Error).message).slice(0, 200), items: [] }; }
        input.push({ type: "function_call_output", call_id: c.call_id, output: JSON.stringify(result).slice(0, 60000) });
      }
      continue;
    }
    if (!out.trim()) throw new Error("AI returned no answer or refused this request");
    return JSON.parse(out);
  }
  throw new Error("AI searched too long without finishing a reply");
}

// The sign-off is fixed (owner rule): never leave it to the writer, which sometimes borrows the seller signature.
// A map link is only ever one we issued for an option in this email; a line carrying any other is dropped.
function finishedBody(body: unknown, chosen: any[]): string {
  const signed = String(body ?? "").replace(/\n\s*(?:warm(?:est)? regards|kind regards|best regards|regards|sincerely|best wishes)[,.]?\s*\n[\s\S]*$/i, "").trimEnd() + "\n\nWarm regards,\nSimon\nTexas Cemetery Brokers\nMy personal cell: (310) 804-9586";
  const issued = new Set(chosen.map((o: any) => o.map_link).filter(Boolean));
  return signed.split("\n").filter(line => plotMapLinks(line).every(l => issued.has(l))).join("\n");
}
const replyHtml = (text: string) => `<div data-tcb-email="ai_agent" style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#2d2a26;">${linkPlotMapsHtml(text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")).replace(/\n/g, "<br>")}</div>`;

async function draft(db: any, apiKey: string, id: string, force: boolean) {
  const { data: state } = await db.from("automation_job_state").select("status,pause_reason").eq("job_name", "buyer-ai-drafts").maybeSingle();
  if (state?.status === "paused") throw new Error(state.pause_reason || "Buyer AI is paused; restore access before resuming.");
  const { data: buyer } = await db.from("contact_submissions").select("*").eq("id", id).maybeSingle();
  if (!buyer || !isBuyer(buyer)) return { status: "skipped", reason: "Not a buyer inquiry" };
  if (!buyerReplyAllowed(buyer.buyer_ai_auto_reply_disabled, !force)) return { status: "skipped", reason: "Automatic AI replies are off for this buyer" };
  if (buyer.deleted_at || buyer.archived_at || buyer.closed_at || buyer.ai_paused_at || !buyer.email) return { status: "skipped", reason: "Inquiry is closed, paused or has no email" };
  const { data: replies } = await db.from("email_messages").select("received_at,from_email").eq("matched_submission_id", id).is("deleted_at", null).order("received_at", { ascending: false }).limit(8);
  // Check the file first, like the seller AI: any earlier email from us or staff note means they have been contacted.
  const em = String(buyer.email).toLowerCase();
  const [{ data: ours }, { data: staffNotes }] = await Promise.all([
    db.from("email_messages").select("received_at").or(`matched_submission_id.eq.${id}${filterEmail(em) ? `,to_email.ilike.%${filterEmail(em)}%` : ""}`).or("from_email.ilike.%texascemeterybrokers%,from_email.ilike.%bayercemeterybrokers%").is("deleted_at", null).order("received_at", { ascending: false }).limit(1),
    db.from("customer_notes").select("created_at,author_name").eq("submission_id", id).is("deleted_at", null).not("author_name", "ilike", "%AI%").order("created_at", { ascending: false }).limit(1),
  ]);
  const lastContact = [ours?.[0]?.received_at, staffNotes?.[0]?.created_at].filter(Boolean).sort().pop() ?? null;
  const { data: old } = await db.from("buyer_ai_drafts").select("id,status,error,decision_reason,excluded_listing_ids").eq("submission_id", id).maybeSingle();
  const sendRetry = retryableAutomaticSendDraft(old);
  if (old && !force && !retryableBuyerCreditDraft(old) && !sendRetry) return { status: "skipped", reason: "Already drafted" };
  if (["sent", "sending", "send_failed"].includes(old?.status)) return { status: "skipped", reason: "A reply was already sent or attempted; check the email thread" };
  // Preserve the first pre-send error during the single retry so a second failure becomes visible instead of looping.
  const row = { submission_id: id, status: "processing", error: sendRetry ? old.error : null, updated_at: new Date().toISOString(), deleted_at: null };
  // A run whose request died mid-flight leaves the row stuck on "processing"; let a stale one be re-claimed.
  const staleBefore = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: claimed, error } = old ? await db.from("buyer_ai_drafts").update(row).eq("id", old.id).or(`status.neq.processing,updated_at.lt.${staleBefore}`).select("id").maybeSingle() : await db.from("buyer_ai_drafts").insert(row).select("id").maybeSingle();
  if (error || !claimed) return { status: "skipped", reason: "Draft already in progress" };
  try {
    const { kind, items, area, nearest_miles_away, area_widened, requested_cemeteries, requested_without_options } = await matches(db, buyer, old?.excluded_listing_ids ?? []) as any;
    // Already contacted: only write again for a space that became available after the last contact.
    if (lastContact && !items.some((x: any) => x.listed_at && x.listed_at > String(lastContact).slice(0, 10))) {
      await db.from("buyer_ai_drafts").update({ status: "held", reason: "Already contacted by our team and no new matching space has come up since, so no email was drafted.", inventory_snapshot: items, updated_at: new Date().toISOString() }).eq("id", claimed.id);
      return { status: "held" };
    }
    const found = new Map<string, any>();
    for (const item of items) found.set(item.listing_id, item);
    const staffFeedback = old?.status === "rejected" ? old.decision_reason : null;
    const modelArgs = [await sharedContext(db, buyer), await recordContext(db, items), lastContact, area, { nearest_miles_away, area_widened, requested_cemeteries, requested_without_options }, { db, exclude: old?.excluded_listing_ids ?? [], found }] as const;
    let r = await model(apiKey, buyer, items, kind, staffFeedback, ...modelArgs);
    // Baseline: never send a reply offering nothing while we hold stock at the cemetery they asked for. One corrective pass.
    if (r.should_send && canon(buyer.cemetery) && offersNoOwnStock(items, r.chosen_listing_ids ?? [])) {
      r = await model(apiKey, buyer, items, kind, `${staffFeedback ? `${staffFeedback}\n` : ""}${OFFER_OWN_STOCK_FEEDBACK}`, ...modelArgs);
    }
    const chosen = (r.chosen_listing_ids ?? []).map((lid: string) => found.get(lid)).filter(Boolean);
    if (!r.should_send) {
      await db.from("buyer_ai_drafts").update({ status: "held", reason: r.reason, inventory_snapshot: items, updated_at: new Date().toISOString() }).eq("id", claimed.id);
      return { status: "held", reason: r.reason };
    }
    const missing = canon(buyer.cemetery) ? missingOwnOptions(items, r.chosen_listing_ids ?? [], r.omitted_options ?? []) : [];
    if (missing.length || (r.chosen_listing_ids ?? []).some((lid: string) => !found.has(lid))) {
      await db.from("buyer_ai_drafts").update({ status: "held", reason: "Inventory review incomplete: requested-cemetery properties were not all accounted for. Staff must review before sending.", inventory_snapshot: items, updated_at: new Date().toISOString() }).eq("id", claimed.id);
      return { status: "held", reason: "Requested-cemetery inventory review incomplete" };
    }
    r.body = finishedBody(r.body, chosen);
    const pricingError = buyerQuoteTextError(r.body, chosen);
    if (pricingError) {
      await db.from("buyer_ai_drafts").update({ status: "held", reason: pricingError, inventory_snapshot: chosen, updated_at: new Date().toISOString() }).eq("id", claimed.id);
      return { status: "held", reason: pricingError };
    }
    const omissions = (r.omitted_options ?? []).map((x: any) => `${x.listing_id}: ${x.reason}`).join("; ");
    await db.from("buyer_ai_drafts").update({ status: "proposed", subject: r.subject, body: r.body, reason: `${r.reason}${omissions ? `\nNot offered (staff audit): ${omissions}` : ""}`, inventory_snapshot: chosen, updated_at: new Date().toISOString() }).eq("id", claimed.id);
    return { status: "proposed", draft_id: claimed.id, options: chosen.length };
  } catch (e) {
    const status = (e as any).status;
    if ([402, 403, 429].includes(status)) await db.from("automation_job_state").upsert({ job_name: "buyer-ai-drafts", status: "paused", pause_reason: String((e as Error).message).slice(0, 500), updated_at: new Date().toISOString() });
    await db.from("buyer_ai_drafts").update({ status: "failed", error: String((e as Error).message).slice(0, 500), updated_at: new Date().toISOString() }).eq("id", claimed.id);
    throw e;
  }
}

async function sendAutomatically(db: any, url: string, service: string, d: any) {
  const sent = await sendDraft(db, url, `Bearer ${service}`, d, d.subject, d.body, "Buyer AI (automatic)", "Buyer AI reply emailed automatically.", { decided_by_name: "Buyer AI (automatic)", decided_at: new Date().toISOString(), updated_at: new Date().toISOString() });
  if ("error" in sent) {
    // A pre-delivery validation failure gets one fresh draft on the next sweep. Gmail failures
    // remain send_failed and are never retried because delivery may be ambiguous.
    const error = automaticSendError(d.error, sent.error);
    await db.from("buyer_ai_drafts").update({ error, updated_at: new Date().toISOString() }).eq("id", d.id).eq("status", "proposed");
    console.error("buyer automatic send blocked", d.id, error);
  }
  return sent;
}

// Tell the owners, once per buyer, when Buyer AI did not reply (could not write, could not send,
// held back for a person, or got stuck). The notice goes only to OWNER_COPY_TO, never to the buyer.
async function alertOwners(db: any, url: string, service: string) {
  const out: any[] = [];
  const since = new Date(Math.max(Date.parse(BUYER_ALERT_FROM), Date.now() - 14 * 86400000)).toISOString();
  const { data: rows, error } = await db.from("buyer_ai_drafts").select("id,submission_id,status,error,reason,updated_at")
    .is("owner_alerted_at", null).is("deleted_at", null).gte("updated_at", since)
    .in("status", ["failed", "send_failed", "held", "proposed", "processing", "sending"]).order("updated_at", { ascending: true }).limit(500);
  if (error) { console.error("buyer alert lookup failed", error.message); return out; }
  for (const d of rows ?? []) {
    if (out.length >= 5) break;
    const why = buyerAlertReason(d, Date.now());
    if (!why) continue;
    const { data: s } = await db.from("contact_submissions").select("id,name,email,phone,cemetery,customer_kind,source,deleted_at,archived_at,closed_at").eq("id", d.submission_id).maybeSingle();
    const { data: ours } = await db.from("email_messages").select("received_at").eq("matched_submission_id", d.submission_id).or("from_email.ilike.%texascemeterybrokers%,from_email.ilike.%bayercemeterybrokers%").is("deleted_at", null).gt("received_at", d.updated_at).limit(1);
    const { data: claimed } = await db.from("buyer_ai_drafts").update({ owner_alerted_at: new Date().toISOString() }).eq("id", d.id).is("owner_alerted_at", null).select("id");
    if (!claimed?.length) continue;
    // Nothing to report when the record is closed or a person has written to them since.
    if (!s || !isBuyer(s) || s.deleted_at || s.archived_at || s.closed_at || ours?.length) continue;
    const res = await fetch(`${url}/functions/v1/gmail-action`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${service}`, apikey: service }, body: JSON.stringify({ action: "send", to: OWNER_COPY_TO.join(", "), subject: buyerAlertSubject(s), body: buyerAlertText(why, s), htmlBody: buyerAlertHtml(why, s), actorName: "Buyer AI (notice to owners)" }) });
    const text = await res.text();
    if (!res.ok || /"error"/.test(text)) {
      // A clear refusal means nothing went out: release it for the next sweep.
      console.error("buyer alert failed", d.id, res.status, text.slice(0, 300));
      await db.from("buyer_ai_drafts").update({ owner_alerted_at: null }).eq("id", d.id);
      break;
    }
    out.push({ id: d.submission_id, alerted: why.slice(0, 80) });
  }
  return out;
}

// Read the inbox about every five minutes, so a buyer's reply is copied to the owners soon after
// it arrives. The lease is left to run out on purpose: it is the five-minute spacing.
async function readInbox(db: any, url: string, service: string) {
  const { data: due } = await db.rpc("claim_automation_job", { _job_name: "scheduled-inbox-read", _run_id: crypto.randomUUID(), _lease_seconds: 280 });
  if (!due) return;
  const task = fetch(`${url}/functions/v1/sync-inbox`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${service}`, apikey: service }, body: JSON.stringify({ maxResults: 40, threadBackfillLimit: 40, maxThreadsPerSync: 40, attachmentBackfillLimit: 10, campaignCleanupLimit: 5 }) })
    .then(async (r) => { if (!r.ok) console.error("scheduled inbox read failed", r.status, (await r.text()).slice(0, 300)); }).catch((e) => console.error("scheduled inbox read failed", e));
  (globalThis as any).EdgeRuntime?.waitUntil?.(task);
}

// Scheduled every 2 minutes: eligible after 10 minutes, normally sent within 10–15 minutes.
// Covers every open buyer record, newest first, first-round outreach plus one safe pre-send redraft, at most 3 per run,
// single-flight, with every approval-path safety check (prior contact, file review, duplicate address, inventory).
async function sweep(db: any, url: string, service: string, apiKey?: string) {
  if (!apiKey) return { status: "skipped", reason: "AI is not configured" };
  const run = crypto.randomUUID();
  const { data: locked } = await db.rpc("claim_automation_job", { _job_name: "buyer-ai-sweep", _run_id: run, _lease_seconds: 900 });
  if (!locked) return { status: "skipped", reason: "Another run is in progress" };
  const done: any[] = [];
  try {
    const { data: state, error: stateError } = await db.from("automation_job_state").select("status,pause_reason").eq("job_name", "buyer-ai-drafts").maybeSingle();
    if (stateError) throw new Error(stateError.message);
    const recovery = await recoverBuyerCredits(state ?? {}, async () => {
      try {
        await generateResponse(labelRun({ model: MODEL, input: "Reply OK." }, "Buyer AI — checking restored credit access"), { maxRetries: 0 });
        return true;
      } catch { return false; }
    }, async () => {
      // Do not overwrite a different pause applied while the access check was running.
      const { data: resumed, error } = await db.from("automation_job_state").update({ status: "active", pause_reason: null, updated_at: new Date().toISOString() })
        .eq("job_name", "buyer-ai-drafts").eq("status", "paused").eq("pause_reason", state?.pause_reason).select("job_name").maybeSingle();
      if (error) throw new Error(error.message);
      return !!resumed;
    });
    if (!recovery.ready) return { status: "paused", reason: state?.pause_reason, recovered: false };
    const due = new Date(Date.now() - BUYER_REPLY_MIN_DELAY_MS).toISOString();
    const { data: cands } = await db.from("contact_submissions").select("id,email,customer_kind,source").eq("buyer_ai_auto_reply_disabled", false).is("deleted_at", null).is("archived_at", null).is("closed_at", null).is("ai_paused_at", null).not("email", "is", null).lte("created_at", due).order("created_at", { ascending: false }).limit(1000);
    // Skip completed first-round outreach; only credit recovery and one safe pre-send redraft are reconsidered.
    const buyers = (cands ?? []).filter(isBuyer);
    const { data: had } = await db.from("buyer_ai_drafts").select("submission_id,status,error").limit(5000);
    const seenIds = new Set((had ?? []).filter((h: any) => !retryableBuyerCreditDraft(h) && !retryableAutomaticSendDraft(h) && !resumableAutomaticSendDraft(h)).map((h: any) => h.submission_id));
    const seenEmails = new Set(buyers.filter((b: any) => seenIds.has(b.id)).map((b: any) => String(b.email).toLowerCase().trim()));
    const todo: string[] = [];
    for (const b of buyers) {
      const e = String(b.email).toLowerCase().trim();
      if (seenIds.has(b.id) || seenEmails.has(e)) continue;
      seenEmails.add(e); todo.push(b.id);
      if (todo.length >= 3) break;
    }
    for (const id of todo) {
      const { data: pending } = await db.from("buyer_ai_drafts").select("*").eq("submission_id", id).maybeSingle();
      if (resumableAutomaticSendDraft(pending)) {
        const sent = await sendAutomatically(db, url, service, pending);
        done.push({ id, sent: !("error" in sent), error: (sent as any).error });
        continue;
      }
      const r: any = await draft(db, apiKey, id, false);
      if (r.status !== "proposed") { done.push({ id, ...r }); continue; }
      const { data: d } = await db.from("buyer_ai_drafts").select("*").eq("id", r.draft_id).maybeSingle();
      if (d && !d.error) await db.from("buyer_ai_drafts").update({ error: AUTOMATIC_SEND_PENDING }).eq("id", d.id).eq("status", "proposed");
      const sent = await sendAutomatically(db, url, service, d);
      done.push({ id, sent: !("error" in sent), error: (sent as any).error });
    }
    return { status: "ok", recovered: recovery.recovered, done };
  } catch (e) {
    return { status: "error", error: String((e as Error).message), done };
  } finally { await db.rpc("release_automation_job", { _job_name: "buyer-ai-sweep", _run_id: run, _completed: true }); }
}

async function sendDraft(db: any, url: string, auth: string, d: any, subject: string, text_: string, actor: string, note: string, decided: Record<string, unknown>, automatic = true) {
  const fail = (error: string, status: number) => ({ error, status });
    const { data: s } = await db.from("contact_submissions").select("*").eq("id", d.submission_id).maybeSingle();
    if (!s?.email) return fail("Buyer email missing" , 400);
    if (!buyerReplyAllowed(s.buyer_ai_auto_reply_disabled, automatic)) return fail("Automatic AI replies are off for this buyer", 409);
    if (!isBuyer(s) || s.deleted_at || s.archived_at || s.closed_at || s.ai_paused_at) return fail("Buyer record is closed or paused" , 409);
    // Final shared guard before inventory work, claiming or Gmail.
    if (automatic && !automaticReplyTiming(s.created_at).due) return fail("Automatic replies must wait at least 10 minutes after the buyer inquiry arrived.", 409);
    // One person, one reply: block if anything already went to this email address since this draft was made (e.g. a second form they filled in).
    const { data: already } = await db.from("email_messages").select("id").ilike("to_email", `%${String(s.email).toLowerCase()}%`).or("from_email.ilike.%texascemeterybrokers%,from_email.ilike.%bayercemeterybrokers%").gte("received_at", d.created_at).is("deleted_at", null).limit(1);
    if (already?.length) return fail("We have already emailed this address since this draft was made (they may have another inquiry on file). Not sent, to avoid a duplicate." , 409);
    // Every option the email offers must still be available at the same figures.
    const snap = (d.inventory_snapshot as any[]) ?? [];
    const pricingError = buyerQuoteTextError(text_, snap);
    if (pricingError) return fail(pricingError, 409);
    if (automatic && canon(s.cemetery) && !openToOtherCemeteries(s) && snap.some((x: any) => x.nearby_alternative || x.also_nearby || (x.cemetery && !x.requested_cemetery && !buyerCemeteryNames(s).some((n) => canon(n) === canon(x.cemetery))))) {
      return fail("Buyer has not requested other cemeteries. Review and draft requested-cemetery options first.", 409);
    }
    // A zero-option draft must not automatically make a no-stock claim while own-cemetery stock exists.
    if (automatic && !snap.length && canon(s.cemetery)) {
      try {
        const current = await matches(db, { ...s }, d.excluded_listing_ids ?? []);
        if (current.items.some((x: any) => !x.nearby_alternative && !x.also_nearby)) return fail("Matching spaces exist at the requested cemetery. Staff must review this zero-option reply before sending.", 409);
      } catch (e) { return fail(String((e as Error).message), 409); }
    }
    const key = inventoryOfferKey;
    const sendDirectory = snap.length ? await cemeteryDirectory(db) : [];
    for (const g of [...new Set(snap.map((x: any) => JSON.stringify([x.cemetery ?? s.cemetery, x.type])))]) {
      const [cem, type] = JSON.parse(g);
      let live: any[] = [];
      const named = sendDirectory.filter((c: any) => c.name === cem);
      try { live = (await inventory(db, { ...(named.length === 1 ? pinBuyerCemetery(s, named[0]) : { ...s, cemetery: cem }), property_type: type }, d.excluded_listing_ids ?? [], sendDirectory)).items; } catch { /* pricing needs staff */ }
      const liveKeys = new Set(live.map(key));
      if (snap.filter((x: any) => JSON.stringify([x.cemetery ?? s.cemetery, x.type]) === g).some((x: any) => !liveKeys.has(key(x)))) return fail("Inventory changed. Draft again before approving.", 409);
    }
    // Re-check after slow inventory work in case staff took over mid-run.
    if (automatic) {
      const { data: latest, error } = await db.from("contact_submissions").select("buyer_ai_auto_reply_disabled").eq("id", s.id).maybeSingle();
      if (error || !buyerReplyAllowed(latest?.buyer_ai_auto_reply_disabled, true)) return fail("Automatic AI replies are off or the preference could not be verified", 409);
    }
    const { data: sending } = await db.from("buyer_ai_drafts").update({ status: "sending" }).eq("id", d.id).eq("status", "proposed").select("id").maybeSingle();
    if (!sending) return fail("Reply already being sent" , 409);
    const html = replyHtml(text_);
    const res = await fetch(`${url}/functions/v1/gmail-action`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: auth, apikey: auth === `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}` ? (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "") : (Deno.env.get("SUPABASE_ANON_KEY") ?? "") }, body: JSON.stringify({ action: "send", to: s.email, subject: subject, body: text_, htmlBody: html, submissionId: s.id, actorName: actor }) });
    const text = await res.text();
    if (!res.ok || /"error"/.test(text)) { console.error("buyer send failed", d.id, res.status, text.slice(0, 1000)); await db.from("buyer_ai_drafts").update({ status: "send_failed", error: `Send failed (${res.status}): ${text.slice(0, 400)}` }).eq("id", d.id); return fail(`Email failed: ${text.slice(0, 300)}` , 502); }
    await db.from("buyer_ai_drafts").update({ ...decided, status: "sent", error: null, subject: subject, body: text_ }).eq("id", d.id);
    // Internal copy for the owners: a separate summary email (not a BCC), so it is clear who the AI replied to.
    try {
      const fmt = (v: string) => new Date(v).toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" }) + " (Texas time)";
      const cem = [buyerCemeteryNames(s).join(" / "), s.cemetery_city].filter(Boolean).join(", ") || "No cemetery given";
      const summary = `AI reply sent to a buyer\n\nBuyer: ${s.name || "(no name)"} <${s.email}>\nInquired: ${fmt(s.created_at)}\nCemetery: ${cem}\nReplied: ${fmt(new Date().toISOString())}\n\n---------- What the AI sent them ----------\nSubject: ${subject}\n\n${text_}`;
      const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");
      const internalHtml = `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.6;color:#2d2a26;"><p style="font-size:16px;margin:0 0 12px"><b>AI reply sent to a buyer</b></p><table style="border-collapse:collapse;margin-bottom:16px"><tr><td style="padding:2px 12px 2px 0;color:#777">Buyer</td><td><b>${esc(s.name || "(no name)")}</b> &lt;${esc(s.email)}&gt;</td></tr><tr><td style="padding:2px 12px 2px 0;color:#777">Inquired</td><td>${esc(fmt(s.created_at))}</td></tr><tr><td style="padding:2px 12px 2px 0;color:#777">Cemetery</td><td>${esc(cem)}</td></tr><tr><td style="padding:2px 12px 2px 0;color:#777">Replied</td><td>${esc(fmt(new Date().toISOString()))}</td></tr></table><p style="margin:0 0 6px;color:#777">What the AI sent them — Subject: <b>${esc(subject)}</b></p><div style="border-left:3px solid #c9b48a;padding:8px 14px;background:#faf7f0">${esc(text_)}</div></div>`;
      await fetch(`${url}/functions/v1/gmail-action`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: auth, apikey: auth === `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}` ? (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "") : (Deno.env.get("SUPABASE_ANON_KEY") ?? "") }, body: JSON.stringify({ action: "send", to: "simonjamesphd@gmail.com, alexandermaclarenjames@gmail.com", subject: `AI replied to ${s.name || s.email} — ${cem}`, body: summary, htmlBody: internalHtml, actorName: actor }) });
    } catch (e) { console.error("internal copy failed", e); }
    await db.from("customer_notes").insert({ submission_id: s.id, customer_profile_id: s.customer_profile_id, body: note, author_name: actor });
    return { ok: true };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const url = Deno.env.get("SUPABASE_URL"), service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"), apiKey = Deno.env.get("LOVABLE_API_KEY");
  if (!url || !service) return json({ error: "Buyer AI is not configured" }, 500);
  const db = createClient(url, service);
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return json({ error: parsed.error.flatten() }, 400);
  const b = parsed.data;
  try {
    if (b.action === "auto") {
      if ((req.headers.get("authorization") ?? "") !== `Bearer ${service}`) return json({ error: "Forbidden" }, 403);
      if (!apiKey) return json({ error: "AI is not configured" }, 500);
      // Immediate form notifications defer without creating a draft, so the sweep's
      // first-round 'already drafted' filter does not strand this inquiry.
      const { data: inquiry, error: inquiryError } = await db.from("contact_submissions").select("created_at,buyer_ai_auto_reply_disabled").eq("id", b.submission_id).maybeSingle();
      if (inquiryError) throw new Error(inquiryError.message);
      if (!buyerReplyAllowed(inquiry?.buyer_ai_auto_reply_disabled, true)) return json({ status: "skipped", reason: "Automatic AI replies are off for this buyer" });
      const timing = automaticReplyTiming(inquiry?.created_at);
      if (!timing.due) return json({ status: "deferred", reason: "Automatic replies wait at least 10 minutes after inquiry creation; the scheduled sweep will process this inquiry.", eligible_at: timing.eligibleAt });
      const run = crypto.randomUUID(), job = `buyer-ai-${b.submission_id}`;
      const { data: locked, error } = await db.rpc("claim_automation_job", { _job_name: job, _run_id: run, _lease_seconds: 600 });
      if (error) throw new Error(error.message);
      if (!locked) return json({ status: "skipped", reason: "Draft already being processed" });
      try {
        const r: any = await draft(db, apiKey, b.submission_id, false);
        if (r.status !== "proposed") return json(r);
        const { data: d } = await db.from("buyer_ai_drafts").select("*").eq("id", r.draft_id).maybeSingle();
        if (d && !d.error) await db.from("buyer_ai_drafts").update({ error: AUTOMATIC_SEND_PENDING }).eq("id", d.id).eq("status", "proposed");
        const sent = await sendAutomatically(db, url, service, d);
        return json({ ...r, sent: !("error" in sent), error: (sent as any).error });
      }
      finally { await db.rpc("release_automation_job", { _job_name: job, _run_id: run, _completed: true }); }
    }
    if (b.action === "sweep") {
      // Only the scheduler, the internal automation or a signed-in team member may start a sweep.
      if (!(await scheduledCaller(req, "buyer-ai-sweep")) && !(await staffCaller(req))) return json({ error: "Forbidden" }, 403);
      // Both run even while the AI itself is paused or another sweep holds the lock.
      await readInbox(db, url, service).catch((e) => console.error("inbox read not started", e));
      const alerted = await alertOwners(db, url, service).catch((e) => { console.error("buyer alerts failed", e); return []; });
      return json({ ...(await sweep(db, url, service, apiKey)), alerted });
    }
    const user = await staff(db, req);
    if (!user) return json({ error: "Admin or staff only" }, 403);
    if (b.action === "set_auto_reply") {
      const { data: buyer, error: readError } = await db.from("contact_submissions").select("id,customer_kind,source").eq("id", b.submission_id).is("deleted_at", null).maybeSingle();
      if (readError) throw new Error(readError.message);
      if (!buyer || !isBuyer(buyer)) return json({ error: "Buyer inquiry not found" }, 404);
      const { error } = await db.from("contact_submissions").update({ buyer_ai_auto_reply_disabled: !b.enabled }).eq("id", buyer.id);
      if (error) throw new Error(error.message);
      return json({ ok: true, enabled: b.enabled });
    }
    if (b.action === "resume") { await db.from("automation_job_state").update({ status: "active", pause_reason: null }).eq("job_name", "buyer-ai-drafts"); return json({ ok: true }); }
    if (b.action === "preview_matches") { const { data: buyer } = await db.from("contact_submissions").select("*").eq("id", b.submission_id).maybeSingle(); if (!buyer) return json({ error: "Not found" }, 404); const m = await matches(db, buyer, []); return json({ ...m, items: m.items.map((x: any) => ({ cemetery: x.cemetery, garden: x.garden, spaces: x.spaces, type: x.type, our_total: x.our_total, retail_total: x.retail_total, partial_offer: x.partial_offer, add_on_fees: x.add_on_fees, readiness: x.readiness, pricing_version: x.pricing_version })) }); }
    if (b.action === "example") {
      // Shows a team member the reply this buyer would get. It goes only to the person asking, never to the buyer, and nothing is saved.
      if (!apiKey) return json({ error: "AI is not configured" }, 500);
      const { data: buyer } = await db.from("contact_submissions").select("*").eq("id", b.submission_id).maybeSingle();
      if (!buyer || !isBuyer(buyer)) return json({ error: "Buyer inquiry not found" }, 404);
      const m = await matches(db, buyer, []) as any;
      const found = new Map<string, any>();
      for (const item of m.items) found.set(item.listing_id, item);
      const r = await model(apiKey, buyer, m.items, m.kind, null, await sharedContext(db, buyer), await recordContext(db, m.items), null, m.area, { nearest_miles_away: m.nearest_miles_away, area_widened: m.area_widened, requested_cemeteries: m.requested_cemeteries, requested_without_options: m.requested_without_options }, { db, exclude: [], found });
      const chosen = (r.chosen_listing_ids ?? []).map((lid: string) => found.get(lid)).filter(Boolean);
      const body = finishedBody(r.body, chosen);
      const subject = `[Example only, not sent to the buyer] ${String(r.subject || "Your cemetery property inquiry")}`.slice(0, 200);
      const auth = req.headers.get("authorization") ?? "";
      const res = await fetch(`${url}/functions/v1/gmail-action`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: auth, apikey: Deno.env.get("SUPABASE_ANON_KEY") ?? "" }, body: JSON.stringify({ action: "send", to: user.name, subject, body, htmlBody: replyHtml(body), actorName: "Buyer AI (example)" }) });
      const sent = await res.text();
      if (!res.ok || /"error"/.test(sent)) return json({ error: `Example could not be emailed: ${sent.slice(0, 300)}` }, 502);
      return json({ ok: true, to: user.name, subject, body, options: chosen.length, maps: chosen.filter((o: any) => o.map_link).length, price_check: buyerQuoteTextError(body, chosen) });
    }
    if (b.action === "run") { if (!apiKey) return json({ error: "AI is not configured" }, 500); return json(await draft(db, apiKey, b.submission_id, true)); }
    const { data: d } = await db.from("buyer_ai_drafts").select("*").eq("id", b.draft_id).is("deleted_at", null).maybeSingle();
    if (!d || d.status !== "proposed") return json({ error: "Draft is no longer awaiting approval" }, 409);
    const decided = { decided_by_name: user.name, decided_by_user_id: user.id, decided_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    if (b.action === "exclude") {
      const ex = Array.from(new Set([...(d.excluded_listing_ids ?? []), b.listing_id]));
      await db.from("buyer_ai_drafts").update({ excluded_listing_ids: ex }).eq("id", d.id);
      if (!apiKey) return json({ error: "AI is not configured" }, 500);
      return json(await draft(db, apiKey, d.submission_id, true));
    }
    if (b.action === "reject") { await db.from("buyer_ai_drafts").update({ ...decided, status: "rejected", decision_reason: b.reason }).eq("id", d.id); return json({ ok: true }); }
    const r = await sendDraft(db, url, req.headers.get("authorization") ?? "", d, b.subject, b.body, `Buyer AI (approved by ${user.name})`, "Buyer AI reply approved and emailed.", decided, false);
    return "error" in r ? json({ error: r.error }, r.status) : json({ ok: true });
  } catch (e) {
    const status = (e as any).status;
    return json({ error: String((e as Error).message) }, [402, 403, 429].includes(status) ? status : 500);
  }
});