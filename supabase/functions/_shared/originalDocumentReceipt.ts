type Document = { doc_code?: string | null | undefined; label?: string | null | undefined; person_name?: string | null | undefined; needs_notary?: boolean | null | undefined; manual_override?: string | null | undefined; required_state?: string | null | undefined; status?: string | null | undefined };
type Answers = { mailSkip?: string[] | undefined; mailOriginals?: Record<string, unknown> | undefined };

export function requiresPhysicalOriginal(doc: Document, answers: Answers = {}): boolean {
  const code = String(doc.doc_code ?? "");
  // The deed is never satisfied by a photograph or by "in the post".
  if (code === "D1") return true;
  if (doc.needs_notary) return true;
  const key = `${code}::${doc.person_name ?? ""}`;
  if (answers.mailOriginals?.[key]) return true;
  if (answers.mailSkip?.includes(key)) return false;
  return !["LA", "REVIEW", "NOTE", "D2", "D2P", "D15"].includes(code);
}

export function physicalOriginalLogged(doc: Document): boolean {
  return ["received", "notarized", "complete"].includes(doc.manual_override ?? "");
}

/** Keep safe attachment work even when the proposed state would falsely confirm originals. */
export function safeChecklistState(doc: Document, state: string | null, answers: Answers = {}): { state: string | null; warning: string | null } {
  if (["received", "notarized"].includes(state ?? "") && requiresPhysicalOriginal(doc, answers) && !physicalOriginalLogged(doc)) {
    return { state: null, warning: "Copy reviewed; the physical original is still needed until staff log its receipt." };
  }
  return { state, warning: null };
}

export function documentSatisfied(doc: Document, answers: Answers = {}): boolean {
  const state = doc.manual_override ?? doc.required_state ?? doc.status;
  if (["not_needed", "not_required", "waived"].includes(state ?? "")) return true;
  if (requiresPhysicalOriginal(doc, answers)) return physicalOriginalLogged(doc);
  return ["received", "notarized", "complete", "completed"].includes(state ?? "") || doc.status === "received";
}

export function pendingRecordChanges(actions: { id: string; run_id?: string | null; status: string; action_type: string }[], reply: { id: string; run_id?: string | null }): boolean {
  return !!reply.run_id && actions.some(a => a.id !== reply.id && a.run_id === reply.run_id && a.status === "proposed" && ["extend_quote_deadline", "update_fields", "update_document_items", "fix_document_request", "edit_family_tree", "edit_document_request", "change_cemetery", "change_listing_option", "sync_checklist"].includes(a.action_type));
}