// Seller AI "still waiting" loop guard (owner, December 4, 2026).
// When the AI has already told a seller we are waiting on a colleague's confirmation and would say
// it again, it stops emailing and hands the reply to a person. Pure: no database, no AI.

/** How many "we are waiting on our side" replies the AI may send before a person must answer. */
export const WAITING_REPLY_LIMIT = 2;
/** An outbound email this close to an autopilot send is the autopilot's own email, not a person's. */
const OWN_SEND_WINDOW_MS = 3 * 60_000;

const WAITING_PATTERNS: RegExp[] = [
  /\bwhile we (?:confirm|await|check|verify|wait)\b/,
  /\bwe(?: are|'re) (?:still )?(?:awaiting|waiting (?:for|on|to hear))(?! you\b| your\b)/,
  /\bwe (?:still )?await\b(?! you\b| your\b)/,
  /\b(?:once|until|when|as soon as) (?:those|that|this|it|they|these|the [a-z' ]{1,40}?) (?:are|is|has been|have been) (?:settled|confirmed|resolved|decided|approved|finali[sz]ed)\b/,
  /\b(?:delay|hold-?up) is on our side\b/,
  /\b(?:is|are|remains?) still outstanding\b/,
  /\b(?:asking|asked) [a-z]+ to confirm\b/,
  /\b(?:confirmation|approval|answer|decision|word) from (?:simon|alexander|cici|susie|emma|our (?:team|manager|management|owner|broker|colleague)|management|the team|a colleague)\b/,
  /\bneeds? [a-z]+'s (?:confirmation|approval|decision)\b/,
  /\b[a-z]+'s (?:confirmation|approval|decision)\b[^.]{0,80}\b(?:outstanding|pending|awaited|needed)\b/,
  /\bwe(?:'ll| will) (?:let you know|update you|be in touch|confirm)[^.]{0,60}\b(?:once|when|as soon as)\b[^.]{0,60}\b(?:settled|confirmed|resolved|decided|approved)\b/,
];

/** True when an email's message is that we are waiting on someone on our side before the seller can move on. */
export function isWaitingReply(body: string | null | undefined): boolean {
  const text = String(body ?? "").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ");
  return WAITING_PATTERNS.some((p) => p.test(text));
}

export type SentReply = { body: string | null; at: string };

/** Latest moment a person (not the autopilot) emailed the seller or wrote a note. */
export function lastHumanTouch(o: { staffNoteAts: string[]; ourEmailAts: string[]; autopilotSendAts: string[] }): number {
  const own = o.autopilotSendAts.map((a) => Date.parse(a)).filter(Number.isFinite);
  const staffMail = o.ourEmailAts.map((a) => Date.parse(a)).filter((t) => Number.isFinite(t) && !own.some((s) => Math.abs(s - t) <= OWN_SEND_WINDOW_MS));
  return Math.max(0, ...staffMail, ...o.staffNoteAts.map((a) => Date.parse(a)).filter(Number.isFinite));
}

/** Stop when the new draft is another "we are waiting" email and the limit was already reached since a person last stepped in. */
export function waitingLoop(o: { draft: string | null | undefined; sent: SentReply[]; lastHumanAt: number; limit?: number }): { stop: boolean; already: number } {
  const already = o.sent.filter((r) => Date.parse(r.at) > o.lastHumanAt && isWaitingReply(r.body)).length;
  return { stop: isWaitingReply(o.draft) && already >= (o.limit ?? WAITING_REPLY_LIMIT), already };
}
