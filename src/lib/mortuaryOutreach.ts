// Pure helpers for the admin Mortuaries tab (outreach to Texas funeral homes).
export const STANDINGS = [
  { key: "not_visited", label: "Not yet visited" },
  { key: "contacted", label: "Contacted" },
  { key: "visited", label: "Visited" },
  { key: "interested", label: "Interested" },
  { key: "partner", label: "Working with us" },
  { key: "declined", label: "Not interested" },
] as const;

export type Standing = (typeof STANDINGS)[number]["key"];

export const standingLabel = (key: string) =>
  STANDINGS.find((s) => s.key === key)?.label ?? key;

export interface VisitLike { mortuary_id: string; visited_on: string }
export interface MortuaryLike { id: string; name: string; standing: string }

/** Latest visit date (YYYY-MM-DD) per mortuary. */
export function lastVisitByMortuary(visits: VisitLike[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const v of visits) {
    if (!out[v.mortuary_id] || v.visited_on > out[v.mortuary_id]!) out[v.mortuary_id] = v.visited_on;
  }
  return out;
}

/** Visited mortuaries first (most recent visit on top), then the rest A–Z. */
export function sortForOutreach<T extends MortuaryLike>(rows: T[], visits: VisitLike[]): T[] {
  const last = lastVisitByMortuary(visits);
  return [...rows].sort((a, b) => {
    const av = last[a.id] ?? "", bv = last[b.id] ?? "";
    if (av !== bv) return av < bv ? 1 : -1;
    return a.name.localeCompare(b.name);
  });
}

/** Headline counts. "Visited" counts mortuaries with at least one logged visit, not the status label. */
export function outreachSummary(rows: MortuaryLike[], visits: VisitLike[]) {
  const visitedIds = new Set(visits.map((v) => v.mortuary_id));
  const visited = rows.filter((r) => visitedIds.has(r.id)).length;
  return {
    total: rows.length,
    visited,
    notVisited: rows.length - visited,
    keen: rows.filter((r) => r.standing === "interested" || r.standing === "partner").length,
    visits: visits.filter((v) => rows.some((r) => r.id === v.mortuary_id)).length,
  };
}

/** The standing to save after a visit is logged: a first visit moves "not yet visited"/"contacted" on; later standings are kept. */
export function standingAfterVisit(current: string): string {
  return current === "not_visited" || current === "contacted" ? "visited" : current;
}

/** How a mortuary reads at a glance: the pin and dot colour on the Mortuaries map. */
export type Tone = "partner" | "positive" | "negative" | "neutral" | "none";

/** Own colour = currently working with us, green = keen, red = said no, grey = spoken to with no clear answer, none = not spoken to yet. */
export function outreachTone(standing: string): Tone {
  if (standing === "partner") return "partner";
  if (standing === "interested") return "positive";
  if (standing === "declined") return "negative";
  if (standing === "contacted" || standing === "visited") return "neutral";
  return "none";
}

/** The choices staff pick from, and the standing each one saves. */
export const TONE_CHOICES: { tone: Tone; label: string; standing: Standing }[] = [
  { tone: "none", label: "Not yet", standing: "not_visited" },
  { tone: "neutral", label: "Neutral", standing: "visited" },
  { tone: "positive", label: "Positive", standing: "interested" },
  { tone: "negative", label: "Negative", standing: "declined" },
  { tone: "partner", label: "Currently working with", standing: "partner" },
];

export const toneLabel = (tone: Tone) => TONE_CHOICES.find((t) => t.tone === tone)!.label;

/** List order: the mortuaries we work with first, then keen, declined, undecided, not yet spoken to. */
export const TONE_ORDER: Record<Tone, number> = { partner: 0, positive: 1, negative: 2, neutral: 3, none: 4 };

export interface Grouped { id: string; group_name?: string | null }
const groupKey = (name?: string | null) => (name ?? "").trim().toLowerCase();
/** Every other location recorded under the same group name (spelling and capitals aside). */
export function groupSiblings<T extends Grouped>(row: Grouped, rows: T[]): T[] {
  const key = groupKey(row.group_name);
  return key ? rows.filter((r) => r.id !== row.id && groupKey(r.group_name) === key) : [];
}
/** The group names in use, A–Z, one spelling each. */
export function groupNames(rows: Grouped[]): string[] {
  const seen = new Map<string, string>();
  for (const r of rows) { const k = groupKey(r.group_name); if (k && !seen.has(k)) seen.set(k, r.group_name!.trim()); }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

/** The two outreach lists share every screen; only the company name, state, areas and addresses differ. */
export type MortuaryBrand = "texas" | "bayer";
type Centre = [string, number, number, number];
export const MORTUARY_BRANDS: Record<MortuaryBrand, {
  key: MortuaryBrand; company: string; state: string; all: string; rest: string; metros: readonly string[];
  centres: Centre[]; view: [number, number, number]; visitPath: string; photoPath: string;
}> = {
  texas: {
    key: "texas", company: "Texas Cemetery Brokers", state: "TX", all: "All Texas", rest: "Rest of Texas",
    metros: ["Dallas–Fort Worth", "Houston", "San Antonio", "Austin", "Rest of Texas"],
    centres: [["Dallas–Fort Worth", 32.85, -97.03, 60], ["Houston", 29.76, -95.37, 50], ["San Antonio", 29.42, -98.49, 35], ["Austin", 30.27, -97.74, 35]],
    view: [31.3, -99.2, 6], visitPath: "/admin/mortuary-visit", photoPath: "/mortuary-photos",
  },
  bayer: {
    key: "bayer", company: "Bayer Cemetery Brokers", state: "CA", all: "All Southern California", rest: "Rest of California",
    metros: ["Los Angeles", "Orange County", "Inland Empire", "San Diego", "Ventura", "Rest of California"],
    centres: [["Orange County", 33.70, -117.80, 17], ["Los Angeles", 34.05, -118.30, 38], ["San Diego", 32.85, -117.10, 40], ["Ventura", 34.30, -119.10, 28], ["Inland Empire", 33.95, -117.00, 65]],
    view: [33.9, -117.6, 8], visitPath: "/bayer/mortuary-visit", photoPath: "/bayer/mortuary-photos",
  },
};
export const MORTUARY_METROS = MORTUARY_BRANDS.texas.metros;

// Phones cannot open the protected preview, so shared links always point at the live site.
const LIVE = "https://texascemeterybrokers.com";
export const mortuaryPhotoUrl = (token: string, brand: MortuaryBrand = "texas") => `${LIVE}${MORTUARY_BRANDS[brand].photoPath}#${token}`;
export const mortuaryVisitUrl = (brand: MortuaryBrand = "texas") => `${LIVE}${MORTUARY_BRANDS[brand].visitPath}`;
export const MORTUARY_VISIT_URL = mortuaryVisitUrl();

/** What a photo shows; the label is saved as its caption. */
export const PHOTO_KINDS = [
  { kind: "card", caption: "Business card", ask: "Business card" },
  { kind: "mortuary", caption: "Mortuary", ask: "Photo of the mortuary" },
  { kind: "photo", caption: "Photo", ask: "Other photo" },
] as const;
export type PhotoKind = (typeof PHOTO_KINDS)[number]["kind"];

/** A phone or small tablet: the camera is already in hand, so no QR code is offered. */
export function isHandheld(userAgent: string, coarsePointer: boolean, width: number): boolean {
  return /Mobi|Android|iPhone|iPod/i.test(userAgent) || (coarsePointer && width < 820);
}

export interface Spot { latitude: number | null; longitude: number | null }
const rad = (d: number) => (d * Math.PI) / 180;
export function milesApart(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(h));
}

/** The closest mortuaries to where the visitor is standing, nearest first; records without a map position are left out. */
export function nearestMortuaries<T extends Spot>(here: { lat: number; lng: number }, rows: T[], count = 5): (T & { miles: number })[] {
  return rows
    .filter((r) => r.latitude != null && r.longitude != null)
    .map((r) => ({ ...r, miles: milesApart(here, { lat: r.latitude as number, lng: r.longitude as number }) }))
    .sort((a, b) => a.miles - b.miles)
    .slice(0, count);
}

/** Which area tab a map position belongs under; anywhere outside the named areas is the list's "rest of state". */
export function metroFor(spot: { lat: number; lng: number } | null, brand: MortuaryBrand = "texas"): string {
  const b = MORTUARY_BRANDS[brand];
  const hit = spot && b.centres.find(([, lat, lng, miles]) => milesApart(spot, { lat, lng }) <= miles);
  return hit ? hit[0] : b.rest;
}
