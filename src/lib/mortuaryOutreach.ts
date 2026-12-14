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
