// Seller autopilot policy: pure functions (no I/O) so they can be unit-tested.
// Decides WHEN the AI replies, and HOW MUCH it needs to re-read on a wake-up —
// like a person returning to a file: read only what changed, do a full review
// when a lot changed, something important changed, or a problem is suspected.

export const FP_PARTS = ["seller_email", "our_email", "staff_note", "files", "payments", "contracts", "documents", "family_tree", "record"] as const;
export type FpPart = typeof FP_PARTS[number];
export type Fingerprint = Partial<Record<FpPart, string>>;

/** Changes that always need the whole file re-read (new evidence, money, signatures, paperwork). */
export const FULL_REVIEW_PARTS: FpPart[] = ["files", "payments", "contracts", "documents", "family_tree"];
export const MAX_REMINDERS = 3;
export const FULL_REVIEW_EVERY_DAYS = 14;

export const PART_LABEL: Record<FpPart, string> = {
  seller_email: "new email from the seller", our_email: "an email sent by our team", staff_note: "a staff note",
  files: "files added or changed", payments: "a payment or refund", contracts: "a contract sent, signed or changed",
  documents: "document request changed", family_tree: "family tree changed", record: "record details changed",
};

export function diffFingerprint(before: Fingerprint | null | undefined, now: Fingerprint): FpPart[] {
  if (!before) return [...FP_PARTS];
  return FP_PARTS.filter((p) => (before[p] ?? "") !== (now[p] ?? ""));
}

export type Memory = {
  due_at: string | null; suspect_problem: boolean; reminder_count: number;
  last_full_review_at: string | null; fingerprint: Fingerprint | null;
};
export type Route =
  | { kind: "wait"; reason: string }
  | { kind: "human"; reason: string }
  | { kind: "escalate_reminders"; reason: string }
  | { kind: "checkback"; reason: string }
  | { kind: "catch_up"; reason: string; changed: FpPart[] }
  | { kind: "full"; reason: string; changed: FpPart[] };

/** What to do for one record on a wake-up. Errs towards a full review when in doubt. */
export function routeWake(o: { memory: Memory | null; now: Fingerprint; at: number; humanOpen: boolean }): Route {
  const m = o.memory;
  if (!m || !m.fingerprint) return { kind: "full", reason: "No memory of this record yet", changed: [...FP_PARTS] };
  const changed = diffFingerprint(m.fingerprint, o.now);
  if (o.humanOpen) {
    if (changed.length) return { kind: "full", reason: "New evidence or staff findings received; continue independent work without completing outstanding staff tasks", changed };
    return { kind: "human", reason: "Waiting for staff outcome; no new context to review" };
  }
  const sinceFull = m.last_full_review_at ? o.at - Date.parse(m.last_full_review_at) : Infinity;
  if (changed.length) {
    if (m.suspect_problem) return { kind: "full", reason: "Last review suspected a problem", changed };
    const big = changed.filter((p) => FULL_REVIEW_PARTS.includes(p));
    if (big.length) return { kind: "full", reason: `Important change: ${big.map((p) => PART_LABEL[p]).join(", ")}`, changed };
    if (changed.length >= 3) return { kind: "full", reason: "A lot has changed", changed };
    if (sinceFull > FULL_REVIEW_EVERY_DAYS * 86400_000) return { kind: "full", reason: "Periodic full review", changed };
    return { kind: "catch_up", reason: `Only ${changed.map((p) => PART_LABEL[p]).join(" and ")}`, changed };
  }
  const due = m.due_at ? Date.parse(m.due_at) <= o.at : false;
  if (!due) return { kind: "wait", reason: "Nothing changed; check-back not due" };
  if (m.reminder_count >= MAX_REMINDERS) return { kind: "escalate_reminders", reason: `${m.reminder_count} reminders without a reply` };
  if (sinceFull > FULL_REVIEW_EVERY_DAYS * 86400_000) return { kind: "full", reason: "Periodic full review", changed: [] };
  return { kind: "checkback", reason: "Check-back due and nothing changed" };
}

export function clampCheckBackDays(n: unknown): number {
  const v = Number(n);
  if (!Number.isFinite(v)) return 3;
  return Math.min(14, Math.max(1, Math.round(v)));
}

// ───── Natural reply timing (Texas office hours, never on weekends or holidays) ─────
const TZ = "America/Chicago";
const TEXAS_CLOCK = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
function texasParts(ms: number) {
  const p = Object.fromEntries(TEXAS_CLOCK.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { day: p["weekday"] as string, minutes: Number(p["hour"]) * 60 + Number(p["minute"]), y: Number(p["year"]), m: Number(p["month"]), d: Number(p["day"]) };
}
/** Replies go out Monday to Friday between these Texas times. */
export const OPEN = 8 * 60 + 30, CLOSE = 18 * 60;

const weekdayOf = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** Day of the month of the nth given weekday (n = -1 for the last one). */
function nthWeekday(y: number, m: number, weekday: number, n: number) {
  if (n < 0) { const last = daysIn(y, m); return last - ((weekdayOf(y, m, last) - weekday + 7) % 7); }
  return 1 + ((weekday - weekdayOf(y, m, 1) + 7) % 7) + (n - 1) * 7;
}
/** The holiday on a Texas calendar date, or null. Fixed dates falling on a weekend are also kept on the nearest weekday. */
export function holidayOn(y: number, m: number, d: number): string | null {
  const fixed: [number, number, string, boolean][] = [
    [1, 1, "New Year's Day", true], [7, 4, "Independence Day", true], [12, 24, "Christmas Eve", false],
    [12, 25, "Christmas Day", true], [12, 31, "New Year's Eve", false],
  ];
  for (const [fm, fd, name, observe] of fixed) {
    if (m === fm && d === fd) return name;
    if (!observe) continue;
    const w = weekdayOf(y, fm, fd);
    if (w === 6 && fd > 1 && m === fm && d === fd - 1) return `${name} (observed)`;
    if (w === 0 && m === fm && d === fd + 1) return `${name} (observed)`;
  }
  if (m === 5 && d === nthWeekday(y, 5, 1, -1)) return "Memorial Day";
  if (m === 9 && d === nthWeekday(y, 9, 1, 1)) return "Labor Day";
  const thanksgiving = nthWeekday(y, 11, 4, 4);
  if (m === 11 && d === thanksgiving) return "Thanksgiving";
  if (m === 11 && d === thanksgiving + 1) return "Day after Thanksgiving";
  return null;
}
/** Why the AI must not email a seller at this moment, or null when it may. */
export function quietReason(ms: number): string | null {
  const { day, minutes, y, m, d } = texasParts(ms);
  if (day === "Sat" || day === "Sun") return "weekend";
  const holiday = holidayOn(y, m, d);
  if (holiday) return holiday;
  return minutes < OPEN || minutes >= CLOSE ? "out of hours" : null;
}
export function isQuietTime(ms: number) {
  return quietReason(ms) !== null;
}
/** Next allowed moment at/after ms, plus a small random spread so morning sends don't bunch up. */
export function nextAllowedTime(ms: number, rand: number): number {
  if (!isQuietTime(ms)) return ms;
  let t = ms;
  for (let i = 0; i < 60 * 24 * 8 && isQuietTime(t); i++) t += 60_000; // step minute-by-minute (a holiday week can close five days running)
  return t + Math.round(rand * 40) * 60_000;
}

/** When an AI reply should go out. Conversation = we wrote to them shortly before their latest email. */
export function replySendAt(o: { now: number; receivedAt?: number; inConversation: boolean; words: number; rand: number; rand2?: number }): number {
  const base = 5 + 4 * Math.max(0, Math.min(1, o.rand));
  const received = Number.isFinite(o.receivedAt) ? Math.min(o.receivedAt as number, o.now) : o.now;
  const t = Math.max(o.now, received + Math.round(base * 60_000));
  return nextAllowedTime(t, o.rand2 ?? o.rand);
}
export function inConversation(lastSellerAt: string | null, lastOursBeforeSellerAt: string | null) {
  if (!lastSellerAt || !lastOursBeforeSellerAt) return false;
  const gap = Date.parse(lastSellerAt) - Date.parse(lastOursBeforeSellerAt);
  return gap >= 0 && gap <= 45 * 60_000;
}

/** Cheap stable hash for fingerprint parts (FNV-1a). */
export function hashOf(v: unknown): string {
  const s = typeof v === "string" ? v : JSON.stringify(v ?? null);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

// ── Repeated review failures ────────────────────────────────────────────────
// A review that cannot finish (out of memory, timeout, provider error) is retried a couple of
// times, then the record is handed to a person ONCE and left alone. Nothing re-arms it except a
// person stepping in (a staff note, a staff email, or a staff-run review that succeeds).
export const MAX_REVIEW_FAILURES = 3;
export const REVIEW_STOPPED = "stopped_after_failures";
export const REVIEW_FAILURE_CAUSE = "review_failure";
export type HistoryEntry = { at?: string; error?: string; summary?: string; ok?: boolean };

/** Failures in a row at the end of the history; any successful review in between ends the run. */
export function failureStreak(history: HistoryEntry[] | null | undefined): number {
  let n = 0;
  for (const h of [...(history ?? [])].reverse()) { if (h?.error) n++; else break; }
  return n;
}

/** Readable cause from whatever the failed call returned (keeps the platform's own wording). */
export function failureText(status: number, body: any): string {
  const detail = [body?.error, body?.message, body?.code].find((v) => typeof v === "string" && v.trim());
  const known = status === 546 ? "ran out of memory or processing time" : status === 504 ? "timed out" : status === 0 ? "could not be reached" : "";
  return [`error ${status}`, known, detail ? String(detail).trim() : ""].filter(Boolean).join(" — ").slice(0, 300);
}

/** After one more failure: the new history, and whether automatic reviews must now stop. */
export function afterReviewFailure(history: HistoryEntry[] | null | undefined, error: string, at: string) {
  const next = [...(history ?? []), { at, error: error.slice(0, 300) }].slice(-10);
  const streak = failureStreak(next);
  return { history: next, streak, stop: streak >= MAX_REVIEW_FAILURES };
}

/** A stopped record is reviewed again only after a person has acted on it since it stopped. */
export function mayResumeAfterStop(o: { lastRoute: string | null | undefined; stoppedAt: string | null | undefined; lastHumanAt: number }): boolean {
  if (o.lastRoute !== REVIEW_STOPPED) return true;
  const stopped = Date.parse(String(o.stoppedAt ?? ""));
  return Number.isFinite(stopped) && o.lastHumanAt > stopped;
}
