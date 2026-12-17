import { describe, expect, it } from "vitest";
import { humanTaskDecisionError, selectedAttention, attentionIndex, humanAttentionEnabled, humanAttentionNote, parseHumanAttention, prioritizeHumanAttention, withHumanAttentionPolicy, type AttentionAction, type HumanAttention } from "@/lib/humanAttention";

const attention: HumanAttention = { priority: "high", importance: 85, category: "check", task: "Check whether David's original deed arrived in the office.", reason: "The photo cannot confirm physical receipt.", evidence: "David's latest email and the original-receipt checklist." };
const flag = (id: string, priority: HumanAttention["priority"] = "high", importance = 85): AttentionAction => ({ id: `action-${id}`, submission_id: id, action_type: "flag_human", status: "proposed", created_at: "2026-11-05T01:06:00Z", payload: { human_attention: { ...attention, priority, importance } } });
const quoteFlag = (id: string): AttentionAction => ({ ...flag(id, "urgent", 100), payload: { human_attention: { ...attention, task: "Quote needed: Cici, review the deed and prepare the valuation.", priority: "urgent", importance: 100 } } });
describe("human-attention rollout", () => {
  it("is released by the owner, and still needs the setting switched on", () => {
    expect(humanAttentionEnabled(true)).toBe(true);
    expect(humanAttentionEnabled(false)).toBe(false);
    expect(humanAttentionEnabled(true, false)).toBe(false);
  });
  it("requires release approval and an explicit boolean setting", () => {
    for (const value of [undefined, null, false, "true", {}, 1]) expect(humanAttentionEnabled(value, true)).toBe(false);
    expect(humanAttentionEnabled(true, true)).toBe(true);
  });
  it("does not change existing behavior when disabled", () => {
    const rows = [{ id: "regular" }, { id: "david" }];
    expect(prioritizeHumanAttention(rows, attentionIndex([flag("david")]), false)).toBe(rows);
    expect(withHumanAttentionPolicy("phone-only baseline", false)).toBe("phone-only baseline");
  });
  it("keeps numbers inside a step", () => {
    expect(taskSteps("1. Call Brookside about Spaces 4, 5 and 6. 2. Ask what they accept.")).toEqual(["Call Brookside about Spaces 4, 5 and 6.", "Ask what they accept."]);
  });
});
describe("human task judgments", () => {
  it("retains the requested call outcome and work to resume without inventing it", () => {
    const task = { ...attention, outcome_needed: "Who did the cemetery confirm owns the rights?", after_outcome: "Correct the family tree, resync and prepare the request." };
    expect(parseHumanAttention(task)).toEqual(task);
    expect(parseHumanAttention(attention)?.after_outcome).toBeUndefined();
  });
  it("requires explicit human completion as well as findings", () => {
    expect(humanTaskDecisionError("flag_human", "execute", false, "Checked deed", true)).not.toBeNull();
    expect(humanTaskDecisionError("flag_human", "execute", true, "", true)).not.toBeNull();
    expect(humanTaskDecisionError("flag_human", "execute", true, "Checked original deed in office", true)).toBeNull();
  });
  it("never lets autopilot complete a human task", () => {
    expect(humanTaskDecisionError("flag_human", "execute", true, "Done", false)).not.toBeNull();
  });
  it("requires an explanation to dismiss an unnecessary human task", () => {
    expect(humanTaskDecisionError("flag_human", "reject", false, "", true)).not.toBeNull();
    expect(humanTaskDecisionError("flag_human", "reject", false, "Duplicate of completed office check", true)).toBeNull();
  });
  it("approves AI work independently without closing outstanding staff work", () => {
    expect(humanTaskDecisionError("update_fields", "execute", false, undefined, true)).toBeNull();
    const index = attentionIndex([flag("david"), { ...flag("david"), action_type: "update_fields", status: "executed" }]);
    expect(prioritizeHumanAttention([{ id: "other" }, { id: "david" }], index, true)[0]!.id).toBe("david");
  });
  it("keeps the clicked duplicate's task when details use its stage-leading sibling", () => {
    const index = attentionIndex([flag("charles-intake"), flag("charles-documents", "normal")]);
    expect(selectedAttention(index, "charles-intake", "charles-documents")?.actionId).toBe("action-charles-intake");
  });
  it("retains an explicit task, reason and evidence without inferring urgency from low confidence", () => {
    expect(parseHumanAttention(attention)).toEqual(attention);
    expect(parseHumanAttention({ confidence: 0.1, needs_human: true })).toBeNull();
  });
  it("rejects incomplete or invalid escalation decisions", () => {
    for (const change of [{ task: "" }, { reason: "" }, { evidence: "" }, { priority: "critical" }, { importance: 101 }, { category: "refund" }]) expect(parseHumanAttention({ ...attention, ...change })).toBeNull();
  });
  it("leaves a concrete colleague note explaining the requested check", () => {
    const note = humanAttentionNote(attention);
    expect(note).toContain(attention.task);
    expect(note).toContain(attention.reason);
    expect(note).toContain(attention.evidence);
  });
  it("promotes outstanding human work above normal records and ranks by AI importance", () => {
    const rows = [{ id: "reply" }, { id: "david" }, { id: "deadline" }, { id: "other-check" }, { id: "ordinary" }];
    const index = attentionIndex([flag("david", "high", 85), flag("deadline", "urgent", 90), flag("other-check", "high", 95)]);
    expect(prioritizeHumanAttention(rows, index, true).map(s => s.id)).toEqual(["other-check", "deadline", "david", "reply", "ordinary"]);
  });
  it("labels every quote-preparation task low importance even when an older flag was urgent", () => {
    expect(parseHumanAttention(quoteFlag("quote").payload?.human_attention)).toMatchObject({ priority: "low", importance: 10 });
  });
  it("keeps every unanswered customer ahead of even urgent non-reply tasks and ranks both groups", () => {
    const rows = [{ id: "receipt" }, { id: "paying" }, { id: "urgent" }, { id: "question" }, { id: "reply-only" }];
    const index = attentionIndex([flag("receipt", "high", 15), flag("paying", "normal", 95), flag("urgent", "urgent", 99), flag("question", "high", 60)]);
    const replies = new Set(["paying", "question", "reply-only"]);
    expect(prioritizeHumanAttention(rows, index, true, row => replies.has(row.id)).map(row => row.id)).toEqual(["paying", "question", "reply-only", "urgent", "receipt"]);
  });
  it("uses comparative importance rather than legacy high labels within non-reply tasks", () => {
    const index = attentionIndex([flag("receipt", "high", 15), flag("payment", "normal", 92)]);
    expect(prioritizeHumanAttention([{ id: "receipt" }, { id: "payment" }], index, true).map(row => row.id)).toEqual(["payment", "receipt"]);
  });
  it("places quote preparation behind every other staff-needed task, including other low-priority checks", () => {
    const rows = [{ id: "ordinary" }, { id: "quote" }, { id: "low-check" }, { id: "david" }];
    const index = attentionIndex([quoteFlag("quote"), flag("low-check", "low", 0), flag("david", "high", 85)]);
    expect(prioritizeHumanAttention(rows, index, true).map(s => s.id)).toEqual(["david", "low-check", "quote", "ordinary"]);
  });
  it("does not hide a human task behind a newer sibling reply", () => {
    expect(attentionIndex([flag("david"), { ...flag("david"), id: "reply", action_type: "reply_email", created_at: "2026-11-05T02:00:00Z" }]).get("david")?.actionId).toBe("action-david");
  });
  it("keeps separate records with the same email distinct", () => {
    const rows = [{ id: "ai-test-2", email: "same@example.com" }, { id: "david", email: "same@example.com" }];
    expect(prioritizeHumanAttention(rows, attentionIndex([flag("david")]), true)[0]!.id).toBe("david");
  });
  it("removes resolved, declined, stale and soft-deleted flags from priority", () => {
    for (const status of ["acknowledged", "rejected", "superseded", "executed"]) expect(attentionIndex([{ ...flag("david"), status }]).size).toBe(0);
    expect(attentionIndex([{ ...flag("david"), deleted_at: "2026-11-05T02:00:00Z" }]).size).toBe(0);
  });
  it("does not promote archived or closed records", () => {
    for (const field of ["archived_at", "deleted_at", "sold_at", "closed_at"]) {
      expect(prioritizeHumanAttention([{ id: "normal" }, { id: "david", [field]: "2026-11-05" }], attentionIndex([flag("david")]), true)[0]!.id).toBe("normal");
    }
  });
  it("keeps numbers inside a step", () => {
    expect(taskSteps("1. Call Brookside about Spaces 4, 5 and 6. 2. Ask what they accept.")).toEqual(["Call Brookside about Spaces 4, 5 and 6.", "Ask what they accept."]);
  });
});
import { taskSteps } from "@/lib/attentionText";
describe("taskSteps", () => {
  it("splits numbered staff steps without a stray number bullet", () => {
    expect(taskSteps("1. Arrange a call time with Chad.\n2. Walk him through the documents.\n3. Clarify whether Jaquelin is his spouse.")).toEqual(["Arrange a call time with Chad.", "Walk him through the documents.", "Clarify whether Jaquelin is his spouse."]);
  });
  it("keeps numbers inside a step", () => {
    expect(taskSteps("1. Call Brookside about Spaces 4, 5 and 6. 2. Ask what they accept.")).toEqual(["Call Brookside about Spaces 4, 5 and 6.", "Ask what they accept."]);
  });
});
