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
    if (!out[v.mortuary_id] || v.visited_on > out[v.mortuary_id]) out[v.mortuary_id] = v.visited_on;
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
export type Tone = "positive" | "negative" | "neutral" | "none";

/** Green = keen, red = said no, grey = spoken to with no clear answer, none = not spoken to yet. */
export function outreachTone(standing: string): Tone {
  if (standing === "interested" || standing === "partner") return "positive";
  if (standing === "declined") return "negative";
  if (standing === "contacted" || standing === "visited") return "neutral";
  return "none";
}

/** The four choices staff pick from, and the standing each one saves. */
export const TONE_CHOICES: { tone: Tone; label: string; standing: Standing }[] = [
  { tone: "none", label: "Not yet", standing: "not_visited" },
  { tone: "neutral", label: "Neutral", standing: "visited" },
  { tone: "positive", label: "Positive", standing: "interested" },
  { tone: "negative", label: "Negative", standing: "declined" },
];

export const toneLabel = (tone: Tone) => TONE_CHOICES.find((t) => t.tone === tone)!.label;

export const MORTUARY_METROS = ["Dallas–Fort Worth", "Houston", "San Antonio", "Austin", "Rest of Texas"] as const;

// Phones cannot open the protected preview, so the QR always points at the live site.
export const mortuaryPhotoUrl = (token: string) => `https://texascemeterybrokers.com/mortuary-photos#${token}`;
export const MORTUARY_VISIT_URL = "https://texascemeterybrokers.com/admin/mortuary-visit";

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

const METRO_CENTRES: [string, number, number, number][] = [
  ["Dallas–Fort Worth", 32.85, -97.03, 60], ["Houston", 29.76, -95.37, 50], ["San Antonio", 29.42, -98.49, 35], ["Austin", 30.27, -97.74, 35],
];
/** Which metro tab a map position belongs under; anywhere outside the four metros is "Rest of Texas". */
export function metroFor(spot: { lat: number; lng: number } | null): string {
  const hit = spot && METRO_CENTRES.find(([, lat, lng, miles]) => milesApart(spot, { lat, lng }) <= miles);
  return hit ? hit[0] : "Rest of Texas";
}
