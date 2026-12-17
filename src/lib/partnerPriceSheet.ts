import type { SheetRow } from "./priceSheet";

/**
 * The price sheet sent to mortuaries, built from the internal price sheet's rows.
 * It carries no seller names, lot or space numbers, commissions or seller proceeds.
 */
export type Availability = "Ready now" | "7+ days" | "14+ days";
export type PartnerListing = { id: string; ref: string; cemetery: string; garden: string; section: string; property: string; availability: Availability; perSpace: number; allSpaces: number | null; retailPerSpace: number | null };
export type PartnerCemetery = { id: string; name: string; city: string; region: string; transferFee: number };
export type SheetNote = { id: string; who: string; note: string };

export const REGIONS = [
  { code: "DFW", name: "Dallas–Fort Worth" },
  { code: "HOU", name: "Greater Houston" },
  { code: "AUS", name: "Austin & Central Texas" },
  { code: "SAT", name: "San Antonio & South Texas" },
  { code: "ETX", name: "East Texas" },
  { code: "WTX", name: "West Texas & Panhandle" },
  { code: "OTX", name: "Other Texas" },
];
const REGION_CODE: Record<string, string> = {
  "Dallas–Fort Worth": "DFW", "Greater Houston": "HOU", "Austin": "AUS", "Central Texas": "AUS", "San Antonio": "SAT", "South Texas": "SAT",
  "East Texas": "ETX", "El Paso & West Texas": "WTX", "West & North Texas": "WTX", "Other Texas": "OTX",
};
/** Highest number already printed per region on the November 2026 sheet; a new code always starts above it. */
export const PRINTED_REF_FLOOR: Record<string, number> = { DFW: 59, HOU: 40, AUS: 9, SAT: 9, ETX: 5, WTX: 2 };

export const regionCode = (region: string | null | undefined) => REGION_CODE[String(region || "").trim()] || null;

// Anything from a lot, space, tier or crypt number onwards identifies the exact property and is never printed.
const IDENTIFIER = /(^|[\s,;(])(lot|spaces?|spc|sp|graves?|plots?|tier|row|crypt|niche|level|number|no\.?|#)(?:\s*[#:/-]?\s*\d|\s*[#/]|\s+(?!of\b|in\b|at\b|on\b|to\b|by\b|or\b)[a-z]{1,2}\d*\b)/i;
const UNKNOWN = /don.?t know|do not know|unknown|not sure|^n\/?a$|^none$|^tbd$/i;
const tidy = (v: string) => v.replace(/\s+/g, " ").replace(/^[\s,;:./-]+|[\s,;:./-]+$/g, "");
const titled = (v: string) => /[a-z]/.test(v) || v.length < 3 ? v : v.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\b(Of|The|And)\b/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase()).replace(/\b(Ii|Iii|Iv)\b/g, w => w.toUpperCase());
const named = (v: string) => /^(\d[\w-]*|[a-z])$/i.test(v) ? `Section ${v.toUpperCase()}` : titled(v);
const same = (a: string, b: string) => a.toLowerCase().replace(/^the\s+/, "") === b.toLowerCase().replace(/^the\s+/, "");

function parts(value: string | null | undefined): string[] {
  const text = String(value || "").split("·")[0]!.replace(/\([^)]*\)/g, " ");
  const kept: string[] = []; let fallback = "";
  let open = true;
  for (const raw of text.split(/[,;]/)) {
    const part = tidy(raw);
    if (!part) continue;
    if (IDENTIFIER.test(` ${part}`)) {
      // Keep any plain name written before the identifier in the same phrase, e.g. "Pioneer Gardens Lot 6A".
      const before = tidy(` ${part}`.replace(new RegExp(IDENTIFIER.source + ".*$", "i"), ""));
      if (open && before && !UNKNOWN.test(before)) kept.push(before);
      open = false; continue;
    }
    if (UNKNOWN.test(part)) continue;
    if (open) kept.push(part);
    else if (!fallback && /^(block|section)\s+[\w-]+$/i.test(part)) fallback = part;
  }
  if (!kept.length && fallback) kept.push(fallback);
  return kept.flatMap(p => { const m = p.match(/^(.+?)\s+(Section\s+[\w-]+)$/i); return m ? [m[1]!, m[2]!] : [p]; }).map(named).filter(p => p.length <= 60);
}

/** Garden and section as printed: names and section codes only, never a lot, space, tier or crypt number. */
export function gardenAndSection(lawn: string | null | undefined, section: string | null | undefined) {
  const lawnParts = parts(lawn), sectionParts = parts(section);
  const first = lawnParts[0] || sectionParts[0] || "";
  const garden = tidy(first.split("/")[0]!) || first;
  if (!garden) return { garden: "", section: "" };
  const rest = (lawnParts[0] ? sectionParts : sectionParts.slice(1))
    .map(p => named(tidy(p.replace(new RegExp(garden.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), ""))))
    .filter(p => p && !same(p, garden) && !/^block\b/i.test(p));
  return { garden, section: rest[0] || "" };
}

export function propertyLabel(type: string | null | undefined, count: number) {
  const t = String(type || "").toLowerCase();
  const kind = /double.?depth.*cryptorium|cryptorium/.test(t) ? "double-depth cryptorium" : /double.?depth/.test(t) ? "double-depth lawn crypt"
    : /companion/.test(t) ? "companion lawn crypt" : /lawn crypt/.test(t) ? "lawn crypt" : /mausoleum|crypt/.test(t) ? "mausoleum crypt"
    : /niche|columbari/.test(t) ? "cremation niche" : "burial plot";
  return `${count} ${kind}${count === 1 ? "" : "s"}`;
}

/** Paperwork all in = ready now; documents requested or returning = a week; nothing requested yet = two weeks. */
export const availabilityOf = (state: SheetRow["documentState"]): Availability => state === "complete" ? "Ready now" : state === "not_requested" ? "14+ days" : "7+ days";

/** Cemetery name as printed: the park's name without its funeral-home or monument-shop suffix. */
export const printName = (name: string) => name.replace(/\s+Funeral Home\s*(&|and)\s*Cemetery$/i, "").replace(/\bFuneral Home\s*(&|and)\s*/i, "").replace(/\s+(&|and)\s+Monuments$/i, "").trim() || name;
const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const who = (r: SheetRow) => `${r.seller} · ${r.cemetery}`;
const cents = (n: number) => Math.round(n * 100);

/** Why an active record cannot be printed, or null when it can. */
export function leftOffReason(r: SheetRow): string | null {
  if (r.internalTest) return "Internal test record.";
  if (r.reserved) return "Reserved for a buyer.";
  if (!r.agreementEligible) return "No accepted quote or signed agreement.";
  if (!r.directoryName) return "Cemetery not matched to the directory.";
  if (!regionCode(r.metro)) return "Cemetery has no region in the directory.";
  if (!r.plots) return "Number of spaces not confirmed.";
  if (r.netPerSpace == null) return "No sale price recorded.";
  if (r.transferFee == null) return "Transfer fee unknown, so no buyer price.";
  if (r.buyerPerSpace == null) return "No buyer price calculated.";
  if (r.plots > 1 && r.buyerTotal == null) return "No all-spaces total.";
  return null;
}

/** Independent checks on a printed row: the figures must agree with each other, not just exist. */
export function rowChecks(r: SheetRow): string[] {
  const notes: string[] = [];
  const each = r.buyerPerSpace!, all = r.buyerTotal, fee = r.transferFee!, n = r.plots!;
  if (!(each > fee)) notes.push("Price per space is not above the transfer fee.");
  if (n > 1 && all != null && cents(all) > cents(each * n)) notes.push("All-spaces price is higher than buying each space separately.");
  if (n > 1 && all != null && cents(all) < cents(each)) notes.push("All-spaces price is lower than a single space.");
  if (n === 1 && all != null && cents(all) !== cents(each)) notes.push("Single-space total differs from the per-space price.");
  if (r.retail == null) notes.push("No cemetery retail price saved, so no saving is printed.");
  else {
    // Rounding to end in 95 may sit up to $50 under the 70% line (owner rule, 15 Dec 2026).
    if (cents(each) < cents(r.retail * 0.7) - 5000) notes.push("Price per space is below 70% of cemetery retail.");
    if (each >= r.retail) notes.push("Price per space is at or above cemetery retail, so no saving is printed.");
  }
  if (r.savedTransferFee != null && Number(r.savedTransferFee) !== fee) notes.push("Directory transfer fee differs from the fee saved on the quote; the directory fee is used.");
  if (!gardenAndSection(r.lawn, r.section).garden) notes.push("No garden or section name on file; prints “Section on request”.");
  return notes;
}

/** Give every listed record a permanent code: saved ones keep theirs, new ones take the next free number in their region. */
export function assignRefs(rows: { id: string; region: string }[], saved: Map<string, string>) {
  const next: Record<string, number> = { ...PRINTED_REF_FLOOR };
  for (const ref of saved.values()) { const [code, n] = ref.split("-"); next[code!] = Math.max(next[code!] || 0, parseInt(n!, 10) || 0); }
  const added: { submission_id: string; ref: string }[] = [];
  for (const r of rows) {
    if (saved.has(r.id)) continue;
    next[r.region] = (next[r.region] || 0) + 1;
    added.push({ submission_id: r.id, ref: `${r.region}-${String(next[r.region]).padStart(2, "0")}` });
  }
  return added;
}

export function buildPartnerSheet(rows: SheetRow[], refs: Map<string, string>, now = new Date()) {
  const leftOff: SheetNote[] = [], checks: SheetNote[] = [], listings: PartnerListing[] = [], needRefs: { id: string; region: string }[] = [];
  const cemeteries = new Map<string, PartnerCemetery>();
  const ordered = rows.filter(r => r.active).sort((a, b) => (a.directoryName || "").localeCompare(b.directoryName || "") || a.id.localeCompare(b.id));
  for (const r of ordered) {
    const reason = leftOffReason(r);
    if (reason) { leftOff.push({ id: r.id, who: who(r), note: reason }); continue; }
    const region = regionCode(r.metro)!, id = slug(`${r.directoryName} ${r.directoryCity || ""}`), fee = r.transferFee!;
    const known = cemeteries.get(id);
    if (!known) cemeteries.set(id, { id, name: printName(r.directoryName!), city: r.directoryCity || r.city || "", region, transferFee: fee });
    else if (known.transferFee !== fee) checks.push({ id: r.id, who: who(r), note: `Transfer fee ${fee} differs from ${known.transferFee} on other ${known.name} listings.` });
    for (const note of rowChecks(r)) checks.push({ id: r.id, who: who(r), note });
    const ref = refs.get(r.id);
    if (!ref) { needRefs.push({ id: r.id, region }); continue; }
    const g = gardenAndSection(r.lawn, r.section);
    listings.push({ id: r.id, ref, cemetery: id, garden: g.garden, section: g.section, property: propertyLabel(r.propertyType, r.plots!), availability: availabilityOf(r.documentState),
      perSpace: r.buyerPerSpace!, allSpaces: r.plots! > 1 ? r.buyerTotal : null, retailPerSpace: r.retail });
  }
  const texas = (options: Intl.DateTimeFormatOptions) => now.toLocaleDateString("en-US", { timeZone: "America/Chicago", ...options });
  return {
    listings, leftOff, checks, needRefs, cemeteries: [...cemeteries.values()], regions: REGIONS,
    edition: texas({ month: "long", year: "numeric" }), pricesAsOf: texas({ month: "long", day: "numeric", year: "numeric" }),
    ready: listings.filter(l => l.availability === "Ready now").length,
  };
}
export type PartnerSheet = ReturnType<typeof buildPartnerSheet>;

/** The same sheet narrowed to one area (by region code); every figure and code is unchanged. */
export function partnerSheetForRegion(sheet: PartnerSheet, region: string | null): PartnerSheet {
  if (!region) return sheet;
  const cemeteries = sheet.cemeteries.filter(c => c.region === region);
  const ids = new Set(cemeteries.map(c => c.id));
  const listings = sheet.listings.filter(l => ids.has(l.cemetery));
  return { ...sheet, cemeteries, listings, regions: sheet.regions.filter(r => r.code === region), ready: listings.filter(l => l.availability === "Ready now").length };
}
