// Which of the newer admin-parity actions apply to a seller record right now.
// Kept separate (and pure) so the rules can be tested without the edge runtime.
import { isUsableTree } from "./familyTree.ts";

type Rec = Record<string, any>;

/** Legacy browser operations; new executions finish server-side before reporting success. */
export const CLIENT_OP_TYPES = ["edit_family_tree", "sync_checklist", "send_document_request", "prepare_listing_agreement", "edit_document_request"];

/** Record/checklist changes that must be approved before a reply from the same review goes out. */
export const RECORD_CHANGE_TYPES = ["pause_document_reminders", "update_fields", "update_document_items", "fix_document_request", "edit_family_tree", "edit_document_request", "change_cemetery", "change_listing_option", "sync_checklist"];

export function parityAllowed(sub: Rec, contracts: Rec[]): Set<string> {
  const out = new Set<string>(["change_cemetery"]);
  const a = (sub["ownership_answers"] ?? {}) as Rec;
  const done = !!sub["sold_at"] || !!sub["closed_at"] || !!sub["archived_at"];
  if (!done && !sub["deleted_at"] && !sub["document_followup_paused_at"]) out.add("pause_document_reminders");
  const accepted = sub["quote_response"] === "accepted" || Number(sub["accepted_quote_amount"]) > 0 || !!sub["listing_paid_at"];
  if (sub["quote_sent_at"] && sub["listing_paid_at"] && !sub["sold_at"]) out.add("change_listing_option");
  if (accepted && !contracts.some((c) => c["kind"] === "listing_agreement" && c["status"] !== "void")) out.add("prepare_listing_agreement");
  if (!done) out.add("edit_family_tree"); // A missing/broken input tree is precisely what this action repairs.
  if (!done && isUsableTree(a["v2"])) out.add("sync_checklist");
  if (!done && a["sellerConfirmedAt"] && isUsableTree(a["v2"]) && sub["email"]) out.add("send_document_request");
  return out;
}

/** A send must wait for tree/request fixes proposed in the same review. */
export function pendingBefore(actions: { id: string; run_id?: string | null; status: string; action_type: string }[], act: { id: string; run_id?: string | null }) {
  return !!act.run_id && actions.some((x) => x.id !== act.id && x.run_id === act.run_id && x.status === "proposed" && RECORD_CHANGE_TYPES.includes(x.action_type));
}
