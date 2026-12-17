// Owner-controlled rollout lock — released by the owner (Nov 2026) together with the seller autopilot.
export const HUMAN_ATTENTION_RELEASED = true;
export const HUMAN_ATTENTION_SETTING = "human_attention_queue";
export const humanAttentionEnabled = (value: unknown, released: boolean = HUMAN_ATTENTION_RELEASED) => released && value === true;

export type HumanAttention = {
  priority: "urgent" | "high" | "normal" | "low";
  importance: number;
  category: "call" | "check" | "human_task" | "uncertain";
  task: string;
  reason: string;
  evidence: string;
  outcome_needed?: string;
  after_outcome?: string;
  existing_task_id?: string;
};
export const QUOTE_TASK_IMPORTANCE = 10;
export const isQuoteNeededAttention = (a: Pick<HumanAttention, "task">) => /^quote needed\s*:/i.test(a.task.trim());
const text = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";
export function parseHumanAttention(value: unknown): HumanAttention | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (!["urgent", "high", "normal", "low"].includes(String(v["priority"])) ||
      !["call", "check", "human_task", "uncertain"].includes(String(v["category"]))) return null;
  if (typeof v["importance"] !== "number" || !Number.isFinite(v["importance"]) || v["importance"] < 0 || v["importance"] > 100) return null;
  const task = text(v["task"], 1000), reason = text(v["reason"], 1000), evidence = text(v["evidence"], 1000);
  if (!task || !reason || !evidence) return null;
  const outcome = text(v["outcome_needed"], 1000), after = text(v["after_outcome"], 1000);
  const parsed = { priority: v["priority"] as HumanAttention["priority"], category: v["category"] as HumanAttention["category"], importance: Math.round(v["importance"]), task, reason, evidence, ...(outcome ? { outcome_needed: outcome } : {}), ...(after ? { after_outcome: after } : {}), ...(/^[0-9a-f-]{36}$/i.test(String(v["existing_task_id"] ?? "")) ? { existing_task_id: String(v["existing_task_id"]) } : {}) };
  return isQuoteNeededAttention(parsed) ? { ...parsed, priority: "low" as const, importance: Math.min(parsed.importance, QUOTE_TASK_IMPORTANCE) } : parsed;
}
export const humanAttentionNote = (a: HumanAttention) =>
  `Needs a person (${a.priority} priority): ${a.task}\n${a.reason}\nWhere to check: ${a.evidence}${a.outcome_needed ? `\nOutcome needed: ${a.outcome_needed}` : ""}${a.after_outcome ? `\nAI next, after staff outcome: ${a.after_outcome}` : ""}`;

/** Human completion is separate from approval of the AI's executable work. */
export function humanTaskDecisionError(actionType: string, decision: string, completed: boolean, reason: string | undefined, staff: boolean): string | null {
  if (actionType !== "flag_human") return null;
  if (!staff) return "Only a staff member can close a human task.";
  if (!reason?.trim()) return decision === "reject" ? "Explain why this staff task is not needed." : "Record what you did and found before completing this staff task.";
  if (decision === "execute" && !completed) return "Confirm that you completed the staff task; approving AI work does not complete it.";
  return null;
}

export type AttentionAction = { id: string; submission_id: string; action_type: string; status: string; created_at: string; deleted_at?: string | null; payload?: { human_attention?: unknown } | null };
export type AttentionEntry = { actionId: string; createdAt: string; attention: HumanAttention };
/** Preserve the clicked task even when documents come from a stage-leading duplicate. */
export const selectedAttention = (index: Map<string, AttentionEntry>, clickedId: string | undefined, documentId: string) =>
  (clickedId ? index.get(clickedId) : undefined) ?? index.get(documentId);
const quoteGroup = (entry: AttentionEntry) => isQuoteNeededAttention(entry.attention) ? 0 : 1;
export function compareAttention(a: AttentionEntry, b: AttentionEntry): number {
  return quoteGroup(b) - quoteGroup(a) || b.attention.importance - a.attention.importance || a.createdAt.localeCompare(b.createdAt);
}
export function attentionIndex(actions: AttentionAction[]): Map<string, AttentionEntry> {
  const out = new Map<string, AttentionEntry>();
  for (const a of actions) {
    if (a.action_type !== "flag_human" || a.status !== "proposed" || a.deleted_at) continue;
    const attention = parseHumanAttention(a.payload?.human_attention);
    if (!attention) continue;
    const entry = { actionId: a.id, createdAt: a.created_at, attention };
    const previous = out.get(a.submission_id);
    if (!previous || compareAttention(entry, previous) < 0) out.set(a.submission_id, entry);
  }
  return out;
}
export function prioritizeHumanAttention<T extends { id: string; archived_at?: string | null; deleted_at?: string | null; sold_at?: string | null; closed_at?: string | null }>(
  rows: T[], index: Map<string, AttentionEntry>, enabled: boolean, needsReply: (row: T) => boolean = () => false,
): T[] {
  if (!enabled) return rows;
  const eligible = (s: T) => !s.archived_at && !s.deleted_at && !s.sold_at && !s.closed_at ? index.get(s.id) : undefined;
  return [...rows].sort((a, b) => {
    const replyOrder = Number(needsReply(b)) - Number(needsReply(a));
    if (replyOrder) return replyOrder;
    const aa = eligible(a), bb = eligible(b);
    return aa && bb ? compareAttention(aa, bb) : aa ? -1 : bb ? 1 : 0;
  });
}

/** Rollout-only protocol; the saved playbook remains the business/tone authority. */
export function withHumanAttentionPolicy(instructions: string, enabled: boolean): string {
  if (!enabled) return instructions;
  const softened = instructions
    .replace(/nothing goes to staff except a phone call/gi, "handle all work you can safely perform; request a person only for a concrete blocker")
    .replace(/flag_human only (?:if|when)[^.\n]+\./gi, "Use flag_human for a concrete human-only blocker, not ordinary uncertainty you can resolve from the file.")
    .replace(/- flag_human: ONLY[^\n]+/, "- flag_human: request a necessary human check, call, human-only task or genuinely unresolved material uncertainty.");
  return `${softened}\n\nHUMAN ATTENTION QUEUE (owner-controlled):
Use discretion like an experienced admin. Read the available evidence and try the safe actions you can do first. Do not escalate merely because a case is complex, a deed owner died, or an action needs routine staff approval. Never guess a material fact or force your best answer when genuinely unsure. If a human must call, inspect something unavailable to you (including physical originals), perform a task you cannot perform, or settle uncertainty that remains after research, propose flag_human alongside any independent safe fixes/reply. A staff instruction does not remove a real blocker. Do not claim a colleague has called or completed a check.
Each flag_human action MUST include human_attention: {priority: "urgent"|"high"|"normal"|"low", importance: integer 0..100, category: "call"|"check"|"human_task"|"uncertain", task: string, reason: string, evidence: string}. Say exactly who to contact/what to check or decide, why you cannot settle it, and where in the file to look. Importance is the PRIMARY comparative ranking across all staff tasks, not merely a tie-break within high/medium/low labels. Imagine the whole team's queue: evidenced immediate deadlines, harm, a customer ready to pay, or a time-sensitive blocked transaction deserve the highest positions; active confusion or stalled progress should outrank unsolicited routine checks for whether originals arrived. Routine receipt checks without a customer question, deadline or blocked transaction belong near the bottom. Do not label every call, document issue or old record high; explain the actual consequence of waiting. Use the full score range with meaningful differences, exercising judgment rather than a fixed score per stage. Unanswered customers always form the first group; the same comparative ranking applies inside that group and separately inside the remaining group. Routine quote-needed flags retain their low-importance policy. note must explain the task in plain colleague language. These are internal notes, never customer messages. Keep handling everything else you safely can. Only propose flag_human when this concrete task is still outstanding.`;
}