import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { cleanAttentionText, taskSteps } from "@/lib/attentionText";
import { useToast } from "@/hooks/use-toast";
import AiVisuals, { type AiVisual } from "./AiVisuals";
import AiActionFeedback from "./AiActionFeedback";
import AiQuotePreview from "./AiQuotePreview";
import { updateSubmissionCemetery } from "@/lib/updateSubmissionCemetery";
import { treeDocumentChanges } from "@/lib/aiTreeDocPreview";
import { queueAiDocOp } from "@/lib/aiDocOps";
import { HUMAN_ATTENTION_RELEASED, parseHumanAttention } from "@/lib/humanAttention";
import { Loader2, Check, X, Mail, StickyNote, UserRound, FileSignature, Link2, Users, DollarSign, FileText, PencilLine } from "lucide-react";

export type AiAction = {
  id: string; run_id?: string | null; submission_id: string; action_type: string; status: string; reason: string | null;
  confidence: number | null; email_to: string | null; email_subject: string | null; email_body: string | null;
  note_body: string | null; created_at: string; decided_by_name: string | null; error: string | null; decision_reason?: string | null;
  payload?: { execution?: { independent: boolean; reason: string; depends_on_action_types: string[]; depends_on_staff_task_ids: string[] }; human_attention?: unknown; fields?: Record<string, string>; items?: { id: string; state: string | null; attach_file_ids: string[]; note: string | null }[]; visuals?: AiVisual[]; changes?: AiChanges; research?: { tools: string[]; text: string }; instruction?: string; tree?: Record<string, unknown>; before_tree?: Record<string, unknown> | null } | null;
};

type AiChanges = {
  fields?: { label: string; before: string; after: string }[];
  rebuild?: string[]; untouched?: string[];
  items?: { label: string; before: string; after: string | null; attach: string[]; detach?: string[]; note: string | null }[];
};

function ChangesView({ c }: { c: AiChanges }) {
  return (
    <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2.5 text-sm">
      <div className="text-xs font-semibold text-foreground">What approving this will change</div>
      {!!c.fields?.length && (
        <ul className="space-y-1.5">
          {c.fields.map((f, i) => (
            <li key={i}>
              <div className="text-xs text-muted-foreground capitalize">{f.label}</div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-destructive/10 px-1.5 py-0.5 line-through text-muted-foreground">{f.before}</span>
                <span className="text-muted-foreground">→</span>
                <span className="rounded bg-primary/15 px-1.5 py-0.5 font-medium text-foreground">{f.after}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {!!c.rebuild?.length && (
        <div><div className="text-xs text-muted-foreground">Documents rebuilt with the new wording and re-sent on the documents page</div>
          <ul className="mt-1 space-y-0.5">{c.rebuild.map((d) => <li key={d} className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-primary" />{d}</li>)}</ul></div>
      )}
      {!!c.untouched?.length && (
        <div><div className="text-xs text-muted-foreground">Left as they are</div>
          <ul className="mt-1 space-y-0.5 text-muted-foreground">{c.untouched.map((d) => <li key={d}>{d}</li>)}</ul></div>
      )}
      {!!c.items?.length && (
        <ul className="space-y-1.5">
          {c.items.map((i, k) => (
            <li key={k}>
              <div className="font-medium text-foreground">{i.label}</div>
              <div className="text-xs text-muted-foreground">
                {i.after ? <>Status: <span className="line-through">{i.before}</span> → <span className="font-medium text-foreground">{i.after}</span></> : `Status stays ${i.before}`}
                {i.attach.length > 0 && <> · attach {i.attach.join(", ")}</>}
                {(i.detach?.length ?? 0) > 0 && <> · remove {i.detach?.join(", ")}</>}
              </div>
              {i.note && <div className="text-xs text-muted-foreground italic">{i.note}</div>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Which documents the rules engine would ask for before vs after a family-tree correction. */
function TreeDocsView({ before, after }: { before: Record<string, unknown> | null; after: Record<string, unknown> }) {
  const d = treeDocumentChanges(before, after);
  if (!d.added.length && !d.removed.length) return <p className="text-xs text-muted-foreground">The document checklist stays the same with this correction.</p>;
  return (
    <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm space-y-1.5">
      <div className="text-xs font-semibold text-foreground">Document request after this correction</div>
      {d.added.map((l) => <div key={`a${l}`} className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-primary" />Adds {l}</div>)}
      {d.removed.map((l) => <div key={`r${l}`} className="flex items-center gap-1.5 text-muted-foreground line-through"><FileText className="w-3.5 h-3.5" />{l}</div>)}
      <div className="text-[11px] text-muted-foreground">Cemetery-specific forms are added on sync as usual.</div>
    </div>
  );
}

/** Actions whose email text staff can edit before approving. */
const EMAIL_TYPES = ["send_document_request", "reply_email", "fix_document_request", "resend_quote_free_listing", "increase_quote_ten_percent", "resend_expired_quote", "update_quote_spaces", "send_quote", "resend_email"];

export const AI_TYPE_META: Record<string, { label: string; Icon: typeof Mail; approve: string }> = {
  pause_document_reminders: { label: "Pause automatic follow-ups", Icon: Mail, approve: "Pause follow-ups" },
  repair_unsigned_agreement: { label: "Correct unsigned agreement", Icon: FileSignature, approve: "Correct agreement" },
  reply_email: { label: "Reply email", Icon: Mail, approve: "Approve & send" },
  add_note: { label: "Internal note", Icon: StickyNote, approve: "Add note" },
  flag_human: { label: "Needs a person", Icon: UserRound, approve: "I'll handle it" },
  update_fields: { label: "Update record", Icon: PencilLine, approve: "Apply update" },
  send_listing_agreement: { label: "Send listing agreement", Icon: FileSignature, approve: "Send agreement" },
  resend_signing_link: { label: "Resend signing link", Icon: Link2, approve: "Resend link" },
  send_family_tree: { label: "Send family tree", Icon: Users, approve: "Send family tree" },
  resend_family_tree: { label: "Resend family tree", Icon: Users, approve: "Send follow-up + tree link" },
  open_quote_dialog: { label: "Send quote", Icon: DollarSign, approve: "Open quote dialog" },
  open_document_request: { label: "Document request", Icon: FileText, approve: "Open document request" },
  fix_document_request: { label: "Fix document request", Icon: FileText, approve: "Fix, resync & email seller" },
  update_document_items: { label: "Update document checklist", Icon: FileText, approve: "Apply to checklist" },
  update_quote_spaces: { label: "Correct quote spaces", Icon: DollarSign, approve: "Correct & send quote" },
  increase_quote_ten_percent: { label: "Revised quote · +10%", Icon: DollarSign, approve: "Send revised quote" },
  resend_expired_quote: { label: "Renew expired quote", Icon: DollarSign, approve: "Re-send quote" },
  extend_quote_deadline: { label: "Extend quote deadline", Icon: DollarSign, approve: "Extend deadline" },
  send_quote: { label: "Send quote", Icon: DollarSign, approve: "Send quote" },
  resend_email: { label: "Re-send earlier email", Icon: Mail, approve: "Re-send email" },
  set_stage: { label: "Move pipeline stage", Icon: PencilLine, approve: "Move stage" },
  mark_documents_complete: { label: "Move to Complete", Icon: FileText, approve: "Move to Complete" },
  resend_contract_link: { label: "Re-send contract signing link", Icon: Link2, approve: "Re-send link" },
  email_signed_copy: { label: "Email signed copy", Icon: FileSignature, approve: "Email copy" },
  edit_document_request: { label: "Change document request", Icon: FileText, approve: "Apply & prepare PDFs" },
  edit_family_tree: { label: "Correct family tree", Icon: Users, approve: "Fix tree & resync checklist" },
  sync_checklist: { label: "Sync document checklist", Icon: FileText, approve: "Sync checklist" },
  send_document_request: { label: "Send document request", Icon: FileText, approve: "Send document request" },
  prepare_listing_agreement: { label: "Prepare listing agreement", Icon: FileSignature, approve: "Prepare agreement" },
  change_listing_option: { label: "Change listing option", Icon: DollarSign, approve: "Change option" },
  change_cemetery: { label: "Change cemetery", Icon: PencilLine, approve: "Change cemetery" },
  resend_quote_free_listing: { label: "Resend historical waived-fee quote (recorded as Pro)", Icon: DollarSign, approve: "Resend quote" },
};

export async function callSellerAgent(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("seller-agent", { body });
  if (error) {
    let msg: unknown = error.message;
    try { msg = (await (error as any).context?.json())?.error ?? msg; } catch { /* keep */ }
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return data;
}

type Props = {
  action: AiAction;
  sellerName?: string | null | undefined;
  sellerSub?: string | null | undefined;
  onOpenSubmission?: ((id: string) => void) | undefined;
  /** Called after approval of an "open dialog" action, with which dialog to open. */
  onOpen?: ((which: "quote" | "documents", action: AiAction) => void) | undefined;
  onChanged: () => void;
  compact?: boolean | undefined;
  streamlined?: boolean | undefined;
  prerequisites?: AiAction[] | undefined;
};

/** Ids of actions that should show their visuals: a run's shared deed/compare visuals appear on only the first card that carries them. */
export function visualOwners(actions: { id: string; submission_id?: string | null; payload?: { visuals?: unknown } | null }[]): Set<string> {
  const seen = new Set<string>(), owners = new Set<string>();
  for (const a of actions) {
    const v = a.payload?.visuals; if (!v) { owners.add(a.id); continue; }
    const key = `${a.submission_id ?? ""}|${JSON.stringify(v)}`;
    if (!seen.has(key)) { seen.add(key); owners.add(a.id); }
  }
  return owners;
}

export default function AiActionCard({ action: a, sellerName, sellerSub, onOpenSubmission, onOpen, onChanged, compact, streamlined = false, hideVisuals, prerequisites = [] }: Props & { hideVisuals?: boolean | undefined }) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [subject, setSubject] = useState(a.email_subject ?? "");
  const [body, setBody] = useState(a.email_body ?? "");
  const [decisionReason, setDecisionReason] = useState("");
  const [staffCompleted, setStaffCompleted] = useState(false);
  const [editingEmail, setEditingEmail] = useState(false);
  const attention = HUMAN_ATTENTION_RELEASED ? parseHumanAttention(a.payload?.human_attention) : null;
  const baseMeta = (AI_TYPE_META[a.action_type] ?? AI_TYPE_META["add_note"])!;
  const humanTask = a.action_type === "flag_human";
  const meta = humanTask ? { ...baseMeta, approve: "Complete staff task & give findings to AI" } : baseMeta;
  const pending = a.status === "proposed";

  const approve = async () => {
    if (prerequisites.length) return;
    if (attention && !decisionReason.trim()) {
      toast({ title: "What did you find?", description: "Add the result of your check or call before resolving it." });
      return;
    }
    setBusy(true);
    try {
       if (EMAIL_TYPES.includes(a.action_type) && (body !== a.email_body || subject !== a.email_subject)) {
        await supabase.from("ai_agent_actions" as never).update({ email_body: body, email_subject: subject } as never).eq("id", a.id);
      }
      const r = await callSellerAgent({ action: "execute", action_id: a.id, reason: decisionReason.trim(), staff_completed: humanTask && staffCompleted });
      const op = r?.client_op as ({ kind: string; action_id: string } & Record<string, unknown>) | null | undefined;
      if (op?.kind === "change_cemetery") {
        // Same audited reassignment as the Change cemetery button.
        try {
          await updateSubmissionCemetery(a.submission_id, String(op["cemetery"]), (op["city"] as string | null) ?? null);
          await callSellerAgent({ action: "client_result", action_id: a.id, ok: true, message: `cemetery set to ${op["cemetery"]}` });
        } catch (e) {
          await callSellerAgent({ action: "client_result", action_id: a.id, ok: false, message: (e as Error).message }).catch(() => {});
          throw e;
        }
      } else if (op) {
        // Hand the step to the Documents panel, which applies it with the normal staff code.
        queueAiDocOp(a.submission_id, op);
      }
      if (r?.open && !(op?.kind === "change_cemetery")) {
        if (onOpen) onOpen(r.open, a);
        else { onOpenSubmission?.(a.submission_id); toast({ title: "Opening the record", description: r.open === "quote" ? "Use Send quote on the record to review and send." : "Open Family tree & documents to review and send." }); }
      } else toast({ title: "Done", description: meta!.label });
      onChanged();
    } catch (e) { toast({ title: "Couldn't complete", description: (e as Error).message, variant: "destructive" }); }
    setBusy(false);
  };
  const [declining, setDeclining] = useState(false);
  const [why, setWhy] = useState("");
  const reject = async () => {
    if (!why.trim()) { toast({ title: "Tell the AI why", description: "A short reason helps it learn what it got wrong." }); return; }
    setBusy(true);
    try { await callSellerAgent({ action: "reject", action_id: a.id, reason: why.trim() }); setDeclining(false); setWhy(""); onChanged(); }
    catch (e) { toast({ title: "Couldn't reject", description: (e as Error).message, variant: "destructive" }); }
    setBusy(false);
  };

  return (
    <div id={`ai-action-${a.id}`} className={`${streamlined ? "rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5" : `rounded-lg border border-border bg-card ${compact ? "p-3" : "p-4 md:p-5"}`} space-y-2.5`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          {sellerName !== undefined && (
            <button onClick={() => onOpenSubmission?.(a.submission_id)} className="font-medium text-foreground hover:text-indigo-600 text-left">{sellerName ?? "Seller"}</button>
          )}
          {sellerSub && <div className="text-xs text-muted-foreground">{sellerSub}</div>}
          <div className={streamlined ? "flex items-center gap-2.5 text-[15px] font-semibold text-foreground" : "flex items-center gap-1.5 text-xs font-medium text-primary"}>
            {streamlined ? <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><meta.Icon className="h-4 w-4" /></span> : <meta.Icon className="w-3.5 h-3.5" />}{humanTask && streamlined ? "Staff task" : meta!.label}
            {!streamlined && a.confidence != null && <span className="text-muted-foreground font-normal">· {Math.round(a.confidence * 100)}% sure</span>}
          </div>
        </div>
        {!pending && <span className="text-[11px] px-2 py-0.5 rounded-full border border-border text-muted-foreground">{a.status}{a.decided_by_name ? ` · ${a.decided_by_name}` : ""} · {new Date(a.created_at).toLocaleDateString()}</span>}
      </div>
      {streamlined && pending && !humanTask && <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${prerequisites.length || a.payload?.execution?.depends_on_staff_task_ids?.length ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}>{prerequisites.length ? "Waiting on another step" : a.payload?.execution?.depends_on_staff_task_ids?.length ? "Needs your findings first" : "Ready to approve"}</span>}
      {!streamlined && !humanTask && a.payload?.execution && <p className="text-xs text-muted-foreground">{a.payload.execution.depends_on_staff_task_ids?.length ? "Requires the specified staff findings" : a.payload.execution.depends_on_action_types?.length ? "Requires the listed AI changes first" : a.payload.execution.independent ? "AI can do this without staff findings" : "Requires staff findings"} · {a.payload.execution.reason}</p>}
      {!humanTask && a.reason && <p className="text-sm leading-relaxed text-muted-foreground">{a.reason}</p>}
      {humanTask && <div className="text-sm space-y-2">{!streamlined && <p className="font-semibold text-foreground">{pending ? "Staff — still to do" : a.status === "acknowledged" ? "Staff task completed" : "Staff task dismissed"}</p>}<ul className="list-disc space-y-2 pl-5">{taskSteps(attention?.task ?? a.note_body ?? a.reason).map((step, i) => <li key={i}>{step}</li>)}</ul>{attention && <details open={streamlined ? undefined : true}><summary className="cursor-pointer text-xs font-medium text-muted-foreground hover:text-foreground">Why this is needed & where to check</summary><p className="mt-2 text-muted-foreground">{cleanAttentionText(attention.reason)}</p><p className="mt-1 text-xs text-muted-foreground">{cleanAttentionText(attention.evidence)}</p></details>}</div>}
      {/* The changes list below already shows before → after; an AI "compare" table of the same fields would repeat it. */}
      {!streamlined && humanTask && attention?.outcome_needed && <p className="text-sm text-foreground"><span className="font-medium">Tell the AI:</span> {attention.outcome_needed}</p>}
      {!streamlined && humanTask && attention?.after_outcome && <p className="text-sm text-muted-foreground"><span className="font-medium">AI work waiting for this outcome:</span> {attention.after_outcome}</p>}
      {!hideVisuals && <AiVisuals visuals={a.payload?.changes ? a.payload?.visuals?.filter((v) => v.kind !== "compare") : a.payload?.visuals} />}
      {!streamlined && !humanTask && a.payload?.research && (
        <details className="text-xs bg-muted/40 rounded-lg p-2.5">
          <summary className="cursor-pointer text-muted-foreground">What the AI checked first ({a.payload.research.tools.length} lookups)</summary>
          <p className="mt-1.5 text-muted-foreground">{[...new Set(a.payload.research.tools)].map((t) => t.replace(/_/g, " ")).join(" · ") || "No lookups"}</p>
          <pre className="mt-1.5 whitespace-pre-wrap font-sans text-foreground">{a.payload.research.text}</pre>
        </details>
      )}
       {EMAIL_TYPES.includes(a.action_type) && a.email_body !== null && (pending && (!streamlined || editingEmail) ? (
        <div className="space-y-2">
          <Input aria-label="Email subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
          <Textarea aria-label="Email message" value={body} onChange={(e) => setBody(e.target.value)} className="min-h-[200px] text-sm leading-relaxed" />
          {streamlined && <Button size="sm" variant="ghost" onClick={() => setEditingEmail(false)}>Done editing</Button>}
        </div>
      ) : <div className={streamlined ? "rounded-xl bg-muted/50 p-4 space-y-2" : "space-y-2"}>{streamlined && a.email_to && <p className="text-xs text-muted-foreground">To {a.email_to}</p>}<div className="flex items-start justify-between gap-3"><p className="text-sm font-semibold text-foreground">{subject}</p>{pending && streamlined && <button type="button" onClick={() => setEditingEmail(true)} className="shrink-0 text-xs font-medium text-primary hover:underline">Edit</button>}</div><pre className={`whitespace-pre-wrap break-words text-sm text-foreground font-sans leading-relaxed ${streamlined ? "max-h-64 overflow-y-auto" : ""}`}>{body}</pre></div>)}
      {a.payload?.changes && <ChangesView c={a.payload.changes} />}
      {!a.payload?.changes && ["update_fields", "fix_document_request", "update_quote_spaces", "send_quote", "set_stage", "resend_email", "resend_contract_link", "email_signed_copy"].includes(a.action_type) && a.payload?.fields && (
        <ul className="text-sm bg-muted/40 rounded-lg p-3 space-y-0.5">
          {Object.entries(a.payload.fields).map(([k, v]) => <li key={k}><span className="text-muted-foreground">{k.replace(/_/g, " ")}:</span> {v}</li>)}
        </ul>
      )}
      {a.action_type === "edit_family_tree" && a.payload?.tree && <TreeDocsView before={a.payload.before_tree ?? null} after={a.payload.tree} />}
      {!a.payload?.changes && a.action_type === "update_document_items" && a.payload?.items && (
        <ul className="text-sm bg-muted/40 rounded-lg p-3 space-y-0.5">
          {a.payload.items.map((i) => <li key={i.id}>{i.note ?? "Checklist item"}{i.state ? ` — mark ${i.state.replace(/_/g, " ")}` : ""}{i.attach_file_ids.length ? ` · attach ${i.attach_file_ids.length} file${i.attach_file_ids.length > 1 ? "s" : ""}` : ""}</li>)}
        </ul>
      )}
      {!humanTask && !["reply_email", "increase_quote_ten_percent", "resend_expired_quote"].includes(a.action_type) && a.note_body && <p className="text-sm text-foreground bg-muted/40 rounded-lg p-3 whitespace-pre-wrap">{a.note_body}</p>}
      {a.action_type === "send_quote" && <AiQuotePreview submissionId={a.submission_id} fields={a.payload?.fields} />}
      {["increase_quote_ten_percent", "update_quote_spaces", "send_quote"].includes(a.action_type) && <p className="text-xs text-muted-foreground">Approval emails the seller the branded quote with live listing-option buttons (same as Send seller pack); any text above then goes out as a separate follow-up email.</p>}
      {a.action_type === "resend_expired_quote" && <p className="text-xs text-muted-foreground">Approval re-sends the quote at the same figures with a fresh 10-day window; the text above appears as its intro.</p>}
      {a.action_type === "edit_document_request" && <p className="text-xs text-muted-foreground">Approval applies the change, re-syncs the checklist and prepares required PDFs before reporting completion. Nothing is emailed unless the separate send step is approved.</p>}
      {a.action_type === "edit_family_tree" && <p className="text-xs text-muted-foreground">Approval saves the corrected family tree (the old version is kept), re-syncs the document checklist from it and rebuilds prepared forms. Nothing is emailed by this step.</p>}
      {a.action_type === "send_document_request" && <p className="text-xs text-muted-foreground">Approval syncs the checklist, waits for prepared forms, then emails the seller their document request. The text above appears as the personal note in that email.</p>}
      {a.action_type === "sync_checklist" && <p className="text-xs text-muted-foreground">Approval re-runs the document rules from the current family tree, like Sync checklist.</p>}
      {a.action_type === "prepare_listing_agreement" && <p className="text-xs text-muted-foreground">Approval prepares and fills the listing agreement without emailing it.</p>}
      {a.action_type === "change_listing_option" && <p className="text-xs text-muted-foreground">Only changes the saved option — no payment is taken and the quote is not marked accepted.</p>}
      {a.error && <p className="text-sm text-destructive">{a.error}</p>}
      {pending && (
        <div className={streamlined ? "space-y-3 border-t border-border pt-4" : "space-y-2"}>
          {prerequisites.length > 0 && <div className="border-l-2 border-destructive pl-3 text-sm text-foreground">
            <p className="font-medium">Waiting for:</p>
            {prerequisites.map(p => <a key={p.id} className="block text-primary underline underline-offset-2" href={`#ai-action-${p.id}`}>{AI_TYPE_META[p.action_type]?.approve ?? p.action_type.replace(/_/g, " ")}</a>)}
          </div>}
          {humanTask ? <div className="space-y-1.5"><label htmlFor={`findings-${a.id}`} className="text-sm font-medium text-foreground">{streamlined && attention?.outcome_needed ? cleanAttentionText(attention.outcome_needed) : "What happened / what did you find?"}</label><Textarea id={`findings-${a.id}`} aria-label="Staff findings" rows={3} maxLength={2000} value={decisionReason} onChange={e => setDecisionReason(e.target.value)} placeholder={streamlined ? "Type what happened or what you found" : attention?.outcome_needed ?? "Record the call result, findings or confirmation of the staff-only task."} /></div> : streamlined ? null : <Textarea aria-label="Decision reason" rows={2} maxLength={2000} value={decisionReason} onChange={e => setDecisionReason(e.target.value)} placeholder="Why accept or decline? (optional)" />}
          {humanTask && <label className="flex items-start gap-2 text-sm text-foreground"><Checkbox checked={staffCompleted} onCheckedChange={v => setStaffCompleted(v === true)} className="mt-0.5" />{streamlined ? "I've done this task" : "I have completed this staff task and recorded the findings above."}</label>}
        <div className={streamlined ? "flex flex-wrap items-center justify-end gap-3" : "flex flex-wrap gap-2"}>
          {streamlined && <button type="button" onClick={() => setDeclining((v) => !v)} disabled={busy} className="text-sm text-muted-foreground hover:text-foreground">{humanTask ? "Not needed" : "Decline"}</button>}
          <Button size="sm" onClick={approve} disabled={busy || prerequisites.length > 0 || (humanTask && (!staffCompleted || !decisionReason.trim()))} className="h-auto min-h-9 whitespace-normal text-left">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 mr-1" />{streamlined && humanTask ? "Send findings to AI" : meta!.approve}</>}
          </Button>
          {!streamlined && <Button size="sm" variant="outline" onClick={() => { setWhy(decisionReason); setDeclining((v) => !v); }} disabled={busy}><X className="w-4 h-4 mr-1" />{humanTask ? "Task not needed…" : "Decline"}</Button>}
        </div>
        </div>
      )}
      {pending && declining && (
        <div className="space-y-2 rounded-lg border border-border p-2.5">
          <Textarea value={why} onChange={(e) => setWhy(e.target.value)} rows={2} aria-label="Reason for declining" placeholder={humanTask ? "Why isn't this needed?" : "What's wrong with this? The AI learns from your answer."} className="text-sm" />
          <Button size="sm" variant="outline" onClick={reject} disabled={busy || !why.trim()}>Decline and tell the AI</Button>
        </div>
      )}
      {!pending && a.decision_reason && <p className="text-xs text-muted-foreground">Reason: {a.decision_reason}</p>}
      {streamlined ? null : <AiActionFeedback actionId={a.id} completed={["executed", "acknowledged"].includes(a.status)} call={callSellerAgent} />}
    </div>
  );
}
