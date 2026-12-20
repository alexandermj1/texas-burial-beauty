// Data behind the staff phone app. Every read and write runs as the signed-in team member, so the
// database's own access rules decide what they may see; nothing here uses elevated access.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { apiError } from "@/lib/api-route";
import { buildSheetRow, sheetEligible, type SheetContract, type SheetDocument, type SheetRecord, type SheetRow } from "@/lib/priceSheet";
import { assignRefs, availabilityOf, gardenAndSection, leftOffReason, printName, propertyLabel, regionCode, REGIONS } from "@/lib/partnerPriceSheet";
import { normalizeBuyerFees } from "@/lib/quoteFigures";
import { buyerQuotePricing } from "../../supabase/functions/_shared/buyerQuotePricing";
import { cemeteryMedia, streetMapFor } from "@/lib/fieldPhotos.server";
import { sectionMapFor } from "@/lib/fieldMaps.server";
import { matchMapSection } from "@/lib/mapSectionMatch";
import { describeProperty, plotLocation, spaceLabels } from "@/lib/fieldSpaces";
import { openAgreementFor, agreementIsCurrent, holdBuyerFor } from "@/lib/fieldDeals";

type Db = SupabaseClient<Database>;
// Who the team rings from the app. Simon answers questions first; the office line is the fallback.
export const CONTACTS = [
  { label: "Questions", name: "Simon", phone: "+13108040986" },
  { label: "Office", name: "The office", phone: "+12142304740" },
];
export const MAX_HOLD_DAYS = 3;
const HOLD_SEPARATOR = " — for ";

type DirectoryRow = { id: string; name: string; city: string | null; region: string | null; transfer_fee: number | null; address: string | null; latitude: number | null; longitude: number | null; contact_phone: string | null; website: string | null };

async function readPages<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as T[];
    rows.push(...batch);
    if (batch.length < 1000) return rows;
  }
}

// A buyer signs on the live site whichever copy of the app issued the link: previews sit behind a login a buyer does not have.
const SIGN_ORIGIN = "https://texascemeterybrokers.com";
export const siteOrigin = () => (process.env["LOVABLE_SITE_URL"] || "https://texascemeterybrokers.com").replace(/\/$/, "");

/** The signed-in team member; anyone without an office role is refused. */
export async function teamMember(supabase: Db, userId: string) {
  const [{ data: roles, error }, { data: profile }] = await Promise.all([
    supabase.from("user_roles").select("role").eq("user_id", userId).in("role", ["admin", "staff"]),
    supabase.from("profiles").select("full_name,email").eq("id", userId).maybeSingle(),
  ]);
  if (error) throw new Error(error.message);
  if (!roles?.length) throw apiError(403, "This app is for the Texas Cemetery Brokers team.");
  const email = profile?.email || "";
  return { id: userId, name: profile?.full_name || email.split("@")[0] || "Team member", email, admin: roles.some(r => r.role === "admin") };
}
export type TeamMember = Awaited<ReturnType<typeof teamMember>>;

const splitHold = (value: string | null | undefined) => {
  const [by = "", buyer = ""] = String(value || "").split(HOLD_SEPARATOR);
  return { by: by.trim(), buyer: buyer.trim() };
};

/** Today's price sheet as the phone shows it: the same rows, prices and codes as the office sheet. */
export async function loadSheet(supabase: Db, me: TeamMember) {
  const [records, directory, savedRefs, signedRows] = await Promise.all([
    readPages<SheetRecord>((from, to) => supabase.from("contact_submissions")
      .select("id,name,email,source,customer_kind,cemetery,cemetery_city,lawn,section,space_numbers,plot_description,property_type,plot_count,spaces,quote_amount,accepted_quote_amount,transfer_fee_amount,cemetery_retail,buyer_fees,quote_response,quote_responded_at,sold_at,closed_at,reserved_until,reserved_by_name,reserved_by_email,listing_live_at,la_signed_at,contracts_completed_at,documents_requested_at,documents_completed_at,ownership_answers,pipeline_stage_override,listing_number,deleted_at,archived_at")
      .is("deleted_at", null).is("archived_at", null).is("sold_at", null).is("closed_at", null)
      .or("quote_response.eq.accepted,la_signed_at.not.is.null,listing_live_at.not.is.null,documents_completed_at.not.is.null,contracts_completed_at.not.is.null")
      .order("id").range(from, to)),
    readPages<DirectoryRow>((from, to) => supabase.from("texas_cemeteries").select("id,name,city,region,transfer_fee,address,latitude,longitude,contact_phone,website").is("deleted_at", null).order("id").range(from, to)),
    readPages<{ submission_id: string; ref: string }>((from, to) => supabase.from("price_sheet_refs").select("submission_id,ref").order("submission_id").range(from, to)),
    // A buyer has signed and payment is awaited: the plot is spoken for, though the record is not marked sold until the money clears.
    readPages<{ id: string; seller_submission_id: string }>((from, to) => supabase.from("purchase_agreements").select("id,seller_submission_id").in("status", ["buyer_signed", "countersigned"]).is("deleted_at", null).order("id").range(from, to)),
  ]);
  const signed = new Map(signedRows.map(a => [a.seller_submission_id, a.id]));
  const eligible = records.filter(sheetEligible);
  const ids = eligible.map(r => r.id);
  const chunks = Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) => ids.slice(i * 100, i * 100 + 100));
  const [docGroups, contractGroups] = await Promise.all([
    Promise.all(chunks.map(chunk => readPages<SheetDocument>((from, to) => supabase.from("submission_documents").select("submission_id,status,doc_code,document_type,label,person_name,manual_override,required_state,needs_notary,file_url,file_urls").is("deleted_at", null).in("submission_id", chunk).order("id").range(from, to)))),
    Promise.all(chunks.map(chunk => readPages<SheetContract>((from, to) => supabase.from("contracts").select("id,submission_id,kind,status,signed_at,notarized_at,signer:fill_data->>principal_name").is("deleted_at", null).neq("status", "void").in("submission_id", chunk).order("id").range(from, to)))),
  ]);
  const docs = new Map<string, SheetDocument[]>(), contracts = new Map<string, SheetContract[]>();
  for (const d of docGroups.flat()) docs.set(d.submission_id, [...(docs.get(d.submission_id) ?? []), d]);
  for (const c of contractGroups.flat()) contracts.set(c.submission_id, [...(contracts.get(c.submission_id) ?? []), c]);

  const now = Date.now();
  const rows = eligible.map(r => buildSheetRow(r, docs.get(r.id) ?? [], directory, now, contracts.get(r.id) ?? []));
  // A plot on hold stays on the phone's sheet (marked as held); every other reason to leave a record off still applies.
  const listable = rows.filter(r => r.active && !leftOffReason({ ...r, reserved: false }));
  const refs = new Map(savedRefs.map(r => [r.submission_id, r.ref]));
  const missing = assignRefs(listable.filter(r => !refs.has(r.id)).map(r => ({ id: r.id, region: regionCode(r.metro)! })), refs);
  if (missing.length) {
    const { error } = await supabase.from("price_sheet_refs").insert(missing.map(m => ({ ...m, created_by: me.id })));
    if (!error) for (const m of missing) refs.set(m.submission_id, m.ref);
  }

  const origin = siteOrigin();
  const byRecord = new Map(eligible.map(r => [r.id, r]));
  const directoryKey = (name: string | null, city: string | null) => `${(name || "").toLowerCase()}|${(city || "").toLowerCase()}`;
  const directoryByKey = new Map(directory.map(d => [directoryKey(d.name, d.city), d]));
  const counts = new Map<string, { n: number; from: number | null }>();
  // The agreement schedule for 1, 2, … spaces of each listing, split the way the office's own agreements are.
  const schedules = new Map<string, { deposit: number; balance: number; transfer_fee: number; adjustments: number; adjustments_note: string }[]>();

  const listings = listable.flatMap(r => {
    const ref = refs.get(r.id);
    const entry = directoryByKey.get(directoryKey(r.directoryName, r.directoryCity));
    if (!ref || !entry) return [];
    const record = byRecord.get(r.id)!;
    const spaces = r.plots!;
    const input = { quoteAmount: record["quote_amount"], acceptedAmount: record["accepted_quote_amount"], transferFee: r.transferFee, buyerFees: normalizeBuyerFees(record["buyer_fees"]), retailPerSpace: record["cemetery_retail"] };
    const priced = Array.from({ length: Math.min(spaces, 12) }, (_, i) => buyerQuotePricing({ ...input, plotCount: i + 1 }));
    const totals = priced.map(p => p.buyerPriceTotal);
    schedules.set(r.id, priced.map(p => ({ deposit: 0, balance: p.buyerPriceTotal - p.transferFee - p.buyerFeesTotal, transfer_fee: p.transferFee, adjustments: p.buyerFeesTotal, adjustments_note: p.buyerFees.map(x => x.label).join(", ") })));
    const g = gardenAndSection(r.lawn, r.section);
    const held = r.reserved ? splitHold(record["reserved_by_name"]) : null;
    const stat = counts.get(entry.id) ?? { n: 0, from: null };
    counts.set(entry.id, { n: stat.n + 1, from: stat.from === null ? r.buyerPerSpace! : Math.min(stat.from, r.buyerPerSpace!) });
    const media = cemeteryMedia(entry.name, origin, entry.city);
    const drawn = sectionMapFor(entry.name, entry.city);
    return [{
      id: r.id, ref, cemeteryId: entry.id, cemetery: printName(entry.name), city: entry.city || r.city || "", regionCode: regionCode(r.metro)!,
      garden: g.garden, section: g.section, property: propertyLabel(r.propertyType, spaces), propertyType: r.propertyType || "", spaces, spaceLabels: spaceLabels(record["space_numbers"], spaces),
      availability: availabilityOf(r.documentState), perSpace: r.buyerPerSpace!, allSpaces: spaces > 1 ? r.buyerTotal : null, totals,
      retailPerSpace: r.retail, transferFee: r.transferFee!,
      savingsPercent: r.retail && r.buyerPerSpace! < r.retail ? Math.floor((1 - r.buyerPerSpace! / r.retail) * 100) : null,
      // The family a colleague is holding for is their own business: only the holder and the owner's account see the name.
      hold: held ? (mine => ({ until: new Date(record["reserved_until"]).toISOString(), by: held.by || "The office", buyer: holdBuyerFor(held.buyer, { holder: mine, admin: me.admin }), mine }))(!!me.email && String(record["reserved_by_email"] || "").toLowerCase() === me.email.toLowerCase()) : null,
      photo: media.photos[0]?.url ?? null,
      location: plotLocation(record as Record<string, any>), underAgreement: signed.has(r.id),
      mapSection: drawn ? matchMapSection(g.garden, g.section, drawn.sections)?.id ?? null : null,
    }];
  });
  // Cemeteries run from the one with the most plots down, never A to Z; within one cemetery the cheapest plot leads.
  const stockAt = (id: string) => counts.get(id)?.n ?? 0;
  listings.sort((a, b) => stockAt(b.cemeteryId) - stockAt(a.cemeteryId) || a.cemetery.localeCompare(b.cemetery) || a.perSpace - b.perSpace);

  const cemeteries = directory.map(d => {
    const code = regionCode(d.region) || "OTX";
    const media = cemeteryMedia(d.name, origin, d.city);
    const stat = counts.get(d.id);
    const drawn = sectionMapFor(d.name, d.city);
    return {
      id: d.id, name: printName(d.name), city: d.city || "", regionCode: code, regionName: REGIONS.find(r => r.code === code)?.name || "Other Texas",
      address: d.address || "", phone: d.contact_phone || "", website: d.website || "",
      latitude: d.latitude == null ? null : Number(d.latitude), longitude: d.longitude == null ? null : Number(d.longitude),
      transferFee: d.transfer_fee == null ? null : Number(d.transfer_fee), photos: media.photos, mapUrl: media.mapUrl, streetMapUrl: media.mapUrl ? null : streetMapFor(d.id, origin),
      sectionMap: drawn ? { url: drawn.url.startsWith("http") ? drawn.url : origin + drawn.url } : null,
      listingCount: stat?.n ?? 0, fromPrice: stat?.from ?? null,
    };
  }).sort((a, b) => b.listingCount - a.listingCount || a.name.localeCompare(b.name));

  const pricesAsOf = new Date(now).toLocaleDateString("en-US", { timeZone: "America/Chicago", month: "long", day: "numeric", year: "numeric" });
  return { me: { name: me.name, email: me.email, admin: me.admin }, contacts: CONTACTS, pricesAsOf, listings, cemeteries, signed, rows: new Map(rows.map(r => [r.id, r])), records: byRecord, schedules };
}
export type LoadedSheet = Awaited<ReturnType<typeof loadSheet>>;
export type AppListing = LoadedSheet["listings"][number];

/** Hold a plot for up to three days; the office price sheet then shows it as reserved. */
export async function placeHold(supabase: Db, me: TeamMember, listingId: string, days: number, buyer: string) {
  const length = Math.min(MAX_HOLD_DAYS, Math.max(1, Math.round(days)));
  const { data: current, error: readError } = await supabase.from("contact_submissions").select("id,reserved_until,reserved_by_email,sold_at,closed_at,deleted_at").eq("id", listingId).maybeSingle();
  if (readError) throw new Error(readError.message);
  if (!current || current.sold_at || current.closed_at || current.deleted_at) throw apiError(404, "That plot is no longer available.");
  const { data: signedFor } = await supabase.from("purchase_agreements").select("id").eq("seller_submission_id", listingId).in("status", ["buyer_signed", "countersigned"]).is("deleted_at", null).limit(1);
  if (signedFor?.length) throw apiError(409, "A buyer has already signed for this plot and payment is awaited, so it cannot be held.");
  const heldByOther = current.reserved_until && Date.parse(current.reserved_until) > Date.now() && String(current.reserved_by_email || "").toLowerCase() !== me.email.toLowerCase();
  if (heldByOther) throw apiError(409, "Someone else is already holding that plot.");
  const until = new Date(Date.now() + length * 86_400_000).toISOString();
  const { error } = await supabase.from("contact_submissions").update({
    reserved_at: new Date().toISOString(), reserved_until: until, reserved_by_email: me.email,
    reserved_by_name: buyer.trim() ? `${me.name}${HOLD_SEPARATOR}${buyer.trim().slice(0, 120)}` : me.name,
  }).eq("id", listingId);
  if (error) throw new Error(error.message);
  return { until };
}

export async function releaseHold(supabase: Db, me: TeamMember, listingId: string) {
  const { data: current, error: readError } = await supabase.from("contact_submissions").select("id,reserved_by_email").eq("id", listingId).maybeSingle();
  if (readError) throw new Error(readError.message);
  if (!current) throw apiError(404, "That plot was not found.");
  if (String(current.reserved_by_email || "").toLowerCase() !== me.email.toLowerCase()) throw apiError(403, "Only the person who placed a hold can release it.");
  const { error } = await supabase.from("contact_submissions").update({ reserved_at: null, reserved_until: null, reserved_by_email: null, reserved_by_name: null }).eq("id", listingId);
  if (error) throw new Error(error.message);
}

const taskColumns = "id,title,detail,done,due_date,created_at";
type TaskRow = { id: string; title: string; detail: string | null; done: boolean; due_date: string | null; created_at: string };
export const toRequest = (t: TaskRow) => ({ id: t.id, title: t.title, detail: t.detail || "", done: t.done, dueDate: t.due_date, createdAt: new Date(t.created_at).toISOString() });

/** A request to the office lands on the team's task list, where the office already works. */
export async function askOffice(supabase: Db, me: TeamMember, title: string, detail: string, dueDate?: string | null) {
  const { data, error } = await supabase.from("team_tasks").insert({ title: title.slice(0, 200), detail: detail.slice(0, 4000), created_by: me.id, created_by_name: `${me.name} (phone app)`, ...(dueDate ? { due_date: dueDate } : {}) }).select(taskColumns).single();
  if (error) throw new Error(error.message);
  return toRequest(data as TaskRow);
}

export async function myRequests(supabase: Db, me: TeamMember) {
  const { data, error } = await supabase.from("team_tasks").select(taskColumns).eq("created_by", me.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(50);
  if (error) throw new Error(error.message);
  return ((data ?? []) as TaskRow[]).map(toRequest);
}

const functionsUrl = () => `${process.env["SUPABASE_URL"] || process.env["VITE_SUPABASE_URL"]}/functions/v1/purchase-agreement`;

/** Calls the same purchase-agreement service the office uses, as the signed-in team member. */
async function agreementService(request: Request, body: Record<string, unknown>) {
  const res = await fetch(functionsUrl(), { method: "POST", headers: { "Content-Type": "application/json", Authorization: request.headers.get("Authorization") || "", apikey: process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || "" }, body: JSON.stringify(body) });
  const json = await res.json().catch(() => ({})) as Record<string, any>;
  if (!res.ok || json["error"]) throw apiError(res.status === 409 ? 409 : 400, String(json["error"] || "The purchase agreement could not be prepared."));
  return json;
}

type AgreementEvent = { at?: string; type?: string; by?: string };
type AgreementRow = { id: string; seller_submission_id: string; status: string; fields: any; created_at: string; sign_token: string | null; created_by?: string | null; sent_at?: string | null; buyer_signed_at?: string | null; paid_at?: string | null; events?: AgreementEvent[] | null };
const agreementColumns = "id,seller_submission_id,status,fields,created_at,sign_token,created_by,sent_at,buyer_signed_at,paid_at,events";
const isoOrNull = (v: string | null | undefined) => (v && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
export function toAgreement(a: AgreementRow, sheet: LoadedSheet, me: TeamMember) {
  const listing = sheet.listings.find(l => l.id === a.seller_submission_id);
  const c = a.fields?.charges ?? {}, num = (v: unknown) => Number(v) || 0;
  const property = num(c.deposit) + num(c.balance) + num(c.adjustments);
  const events = Array.isArray(a.events) ? a.events : [];
  const cemetery = a.fields?.property?.cemetery || listing?.cemetery || "";
  return {
    id: a.id, listingId: a.seller_submission_id, ref: listing?.ref ?? "", cemetery, garden: listing?.garden || "",
    buyerName: a.fields?.purchaser?.names || "", buyerEmail: a.fields?.purchaser?.email || "", spaces: Math.max(1, num(a.fields?.property?.spaces)), description: String(a.fields?.property?.description || ""),
    property, transferFee: num(c.transfer_fee), total: property + num(c.transfer_fee), status: a.status, createdAt: new Date(a.created_at).toISOString(),
    signUrl: a.sign_token && a.status !== "draft" ? `${SIGN_ORIGIN}/purchase-agreement/${a.sign_token}` : null,
    sentAt: isoOrNull(a.sent_at), emailedAt: isoOrNull([...events].reverse().find(e => e.type === "emailed")?.at), signedAt: isoOrNull(a.buyer_signed_at), paidAt: isoOrNull(a.paid_at),
    agent: events.find(e => e.type === "matched")?.by || "", mine: !a.created_by || a.created_by === me.id,
    photo: listing?.photo ?? cemeteryMedia(cemetery, siteOrigin(), a.fields?.property?.city).photos[0]?.url ?? null,
  };
}

/** Draft the standard purchase agreement for a plot, priced exactly as the sheet shows it. */
export async function draftAgreement(supabase: Db, request: Request, sheet: LoadedSheet, me: TeamMember, input: { listingId: string; buyerName: string; buyerEmail: string; buyerPhone?: string | undefined; spaces?: number | undefined; spaceLabels?: string[] | undefined }) {
  const listing = sheet.listings.find(l => l.id === input.listingId);
  if (!listing) throw apiError(404, "That plot is not on today's sheet.");
  // Nothing is sold twice: a plot a buyer has signed for, or one a colleague is holding, cannot be written up again.
  if (listing.underAgreement) throw apiError(409, "A buyer has already signed for this plot and payment is awaited. Call the office before offering it again.");
  if (listing.hold && !listing.hold.mine) throw apiError(409, `${listing.hold.by} is holding this plot until the hold runs out or is released.`);
  // One agreement at a time for a plot: the one in play is cancelled before another is written.
  const { data: inPlay } = await supabase.from("purchase_agreements").select("id,status,created_at,sent_at,paid_at,created_by,fields").eq("seller_submission_id", listing.id).in("status", ["draft", "sent", "viewed"]).is("deleted_at", null).order("created_at", { ascending: false }).limit(50);
  const open = openAgreementFor((inPlay ?? []) as unknown as (AgreementRow & { created_at: string })[], Date.now());
  if (open) {
    const mine = !open.created_by || open.created_by === me.id;
    const buyer = mine || me.admin ? String(open.fields?.purchaser?.names || "").trim() : "";
    throw apiError(409, mine ? `You already have an agreement for this plot${buyer ? ` with ${buyer}` : ""}. Cancel it under Deals before writing a new one.` : "A colleague already has an agreement in progress for this plot. Call the office before writing another.");
  }
  const { data: seller, error } = await supabase.from("contact_submissions").select("id,cemetery,cemetery_city,section,lawn,space_numbers,plot_description,property_type").eq("id", listing.id).maybeSingle();
  if (error || !seller) throw apiError(404, "That plot's record could not be read.");
  // Named spaces win over a bare count; a name the listing does not have is refused rather than written into an agreement.
  const chosen = [...new Set((input.spaceLabels ?? []).map(x => x.trim()).filter(Boolean))];
  if (listing.spaceLabels.length && chosen.some(x => !listing.spaceLabels.includes(x))) throw apiError(400, `This listing's spaces are ${listing.spaceLabels.join(", ")}.`);
  const spaces = chosen.length ? Math.min(listing.spaces, chosen.length) : Math.min(listing.spaces, Math.max(1, Math.round(input.spaces || listing.spaces)));
  if (spaces < listing.spaces && !chosen.length && listing.spaceLabels.length) throw apiError(400, `Say which ${spaces === 1 ? "space" : `${spaces} spaces`} of ${listing.spaceLabels.join(", ")} the buyer is taking.`);
  const total = listing.totals[spaces - 1] ?? listing.perSpace * spaces;
  const schedule = sheet.schedules.get(listing.id)?.[spaces - 1] ?? { deposit: 0, balance: total - listing.transferFee, transfer_fee: listing.transferFee, adjustments: 0, adjustments_note: "" };
  const description = describeProperty(seller, chosen, listing.spaces);
  const fields = {
    purchaser: { names: input.buyerName.trim(), address: "", phone: input.buyerPhone?.trim() || "", email: input.buyerEmail.trim().toLowerCase(), dob: "", marital_status: "" },
    property: { cemetery: seller.cemetery || listing.cemetery, city: seller.cemetery_city || listing.city, description, spaces, property_type: seller.property_type || "", commodities: "" },
    deed: { same_as_purchaser: true, holder1: input.buyerName.trim(), holder2: "", names: "", address: "", phone: "", email: "", dob: "", marital_status: "" },
    // The buyer total is the sheet's figure for this many spaces, laid out as the office's agreements are.
    charges: schedule,
    payment: { collection: "manual", deposit_basis: "amount", deposit_value: 0 },
  };
  const created = await agreementService(request, { action: "create", via: "phone_app", seller_submission_id: listing.id, buyer_email: fields.purchaser.email, buyer_name: fields.purchaser.names, fields });
  return toAgreement(created["agreement"] as AgreementRow, sheet, me);
}

export async function sendAgreement(supabase: Db, request: Request, sheet: LoadedSheet, me: TeamMember, id: string, emailIt: boolean) {
  const { data: row } = await supabase.from("purchase_agreements").select("seller_submission_id,created_by").eq("id", id).maybeSingle();
  if (!row) throw apiError(404, "That agreement was not found.");
  // A colleague's agreement, and its buyer, is theirs alone; only the owner's account may act on it.
  if (!me.admin && row.created_by && row.created_by !== me.id) throw apiError(403, "That agreement belongs to a colleague.");
  const other = sheet.signed.get(row.seller_submission_id);
  if (other && other !== id) throw apiError(409, "Another buyer has already signed for this plot. Call the office before sending this one.");
  const hold = sheet.listings.find(l => l.id === row.seller_submission_id)?.hold;
  if (hold && !hold.mine) throw apiError(409, `${hold.by} is holding this plot until the hold runs out or is released.`);
  const result = await agreementService(request, { action: emailIt ? "send" : "link", via: "phone_app", id });
  return toAgreement(result["agreement"] as AgreementRow, sheet, me);
}

/** Cancel an agreement the buyer has not signed, so the plot can be written up again. The office record keeps it as withdrawn. */
export async function cancelAgreement(supabase: Db, request: Request, me: TeamMember, id: string) {
  const { data: row } = await supabase.from("purchase_agreements").select("id,status,created_by").eq("id", id).is("deleted_at", null).maybeSingle();
  if (!row) throw apiError(404, "That agreement was not found.");
  if (!me.admin && row.created_by && row.created_by !== me.id) throw apiError(403, "That agreement belongs to a colleague.");
  if (row.status === "void") return { id, cancelled: true };
  if (!["draft", "sent", "viewed"].includes(row.status)) throw apiError(409, "The buyer has already signed this agreement, so it cannot be cancelled here. Call the office.");
  await agreementService(request, { action: "void", via: "phone_app", id, only_unsigned: true, reason: `Cancelled in the phone app by ${me.name}` });
  return { id, cancelled: true };
}

/** The team member's own live agreements. The owner's account also sees the rest of the team's; nobody else sees a colleague's buyers. */
export async function myAgreements(supabase: Db, me: TeamMember, sheet: LoadedSheet) {
  let query = supabase.from("purchase_agreements").select(agreementColumns).is("deleted_at", null).neq("status", "void").order("created_at", { ascending: false }).limit(200);
  if (!me.admin) query = query.eq("created_by", me.id);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const now = Date.now();
  return ((data ?? []) as unknown as AgreementRow[]).filter(a => agreementIsCurrent(a, sheet.listings.some(l => l.id === a.seller_submission_id), now)).map(a => toAgreement(a, sheet, me));
}

/** Straight-line distance in miles. */
export function miles(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = (d: number) => d * Math.PI / 180, dLat = rad(b.latitude - a.latitude), dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}
export type { SheetRow };
