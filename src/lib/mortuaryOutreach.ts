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
