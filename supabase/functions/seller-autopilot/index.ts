import { workBlocker } from "../_shared/sellerWorkPlan.ts";
// Seller autopilot — runs every 10 minutes (and on "Run now" from the admin page).
//  1) Sends AI replies whose natural delay has passed (re-checking the file first).
//  2) Wakes records that have a new seller email or whose check-back is due, and decides
//     with NO AI how much to re-read: nothing, a quick catch-up from the AI's own note,
//     or a full review (new files/payments/contracts/paperwork, a lot changed, a suspected problem).
// Guards: owner switch, single-flight lease, small batches, daily review cap, per-seller
// email cap, office hours (no evenings, weekends or holidays), and a circuit breaker that pauses on 402/403/repeated 429.
import { createClient } from "npm:@supabase/supabase-js@2.119.0";
import { isInternalCall } from "../_shared/internal-auth.ts";
import { recordFingerprint } from "../_shared/recordFingerprint.ts";
import { routeWake, replySendAt, inConversation, isQuietTime, MAX_REMINDERS, REVIEW_STOPPED, REVIEW_FAILURE_CAUSE, afterReviewFailure, failureText, mayResumeAfterStop } from "../_shared/autopilotPolicy.ts";
import { sellerWakeCandidates, sellerMailOutgoing } from "../_shared/sellerWakeCandidates.ts";
import { sellerQuoteBacklog } from "../_shared/sellerQuoteBacklog.ts";
import { humanAttentionEnabled, parseHumanAttention } from "../_shared/humanAttention.ts";
import { legacySuggestionsNeedReview, replacedAutomationBlocker } from "../_shared/sellerBacklog.ts";
import { shouldAttemptCreditRecovery } from "../_shared/autopilotRecovery.ts";
import { labelRun } from "../_shared/aiRunLabel.ts";
import { waitingLoop, lastHumanTouch } from "../_shared/waitingLoop.ts";
import { GatewayError, generateResponse } from "npm:@lovable.dev/ai-gateway@0.1.11";

import { corsHeaders as sdkCorsHeaders } from "npm:@supabase/supabase-js@2.119.0/cors";
const corsHeaders = { ...sdkCorsHeaders, "Access-Control-Allow-Headers": `${sdkCorsHeaders["Access-Control-Allow-Headers"]}, x-automation-secret` };
const JOB = "seller-autopilot";
const URL_ = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(URL_, KEY);
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const MAX_REVIEWS_PER_RUN = 4, MAX_SENDS_PER_RUN = 5, MAX_EMAILS_PER_SELLER_DAY = 3;

async function settings() {
  const { data } = await db.from("ai_agent_settings").select("value").eq("key", "seller_autopilot").maybeSingle();
  const v = (data?.value ?? {}) as any;
  return { mode: (["off", "selected", "all"].includes(v.mode) ? v.mode : "off") as "off" | "selected" | "all", dailyReviews: Math.min(200, Math.max(1, Number(v.daily_reviews) || 40)) };
}
async function pause(reason: string) {
  await db.from("automation_job_state").update({ status: "paused", pause_reason: reason, updated_at: new Date().toISOString() }).eq("job_name", JOB);
}

/** A minimal, record-free gateway request proves that billing access is restored before any seller work resumes. */
async function creditAccessRestored(): Promise<{ ok: boolean; status?: number; error?: string }> {
  try {
    await generateResponse(labelRun({ model: "openai/gpt-6-astra" as const, input: "Reply OK." }, "Seller AI — checking restored credit access"), { maxRetries: 0 });
    return { ok: true };
  } catch (e) {
    if (e instanceof GatewayError) return { ok: false, status: e.httpStatus, error: e.message.slice(0, 200) };
    return { ok: false, error: String((e as Error).message).slice(0, 200) };
  }
}

import { isSellerRecord } from "../_shared/sellerKind.ts";
const isSeller = (s: any) => isSellerRecord(s);
import { groupActivity } from "./activity.ts";
import { SELLER_EMAIL_ACTIONS, SELLER_RECORD_ACTIONS } from "../_shared/sellerAutopilotState.ts";
/** Suggestions from before saved work plans; newer unplanned ones are not re-reviewed (no repeat-review loop). */
const UNPLANNED_BEFORE = "2026-11-18T00:00:00Z";
const AUTOPILOT_ON_SINCE = "2026-11-06T22:00:00Z";
const eligible = (s: any, mode: string) => s && !s.deleted_at && !s.archived_at && !s.closed_at && !s.sold_at && !s.ai_paused_at && isSeller(s) && (mode === "all" || s.ai_autopilot);

/** Put the record at the top of the staff list with a clear task (autopilot then leaves it alone). */
async function flagHuman(sub: any, task: string, reason = "The AI autopilot stopped here so a person can take over.", priority: "urgent" | "high" | "normal" | "low" = "high", marker: Record<string, unknown> = {}) {
  const attention = { priority, importance: priority === "urgent" ? 90 : priority === "high" ? 70 : priority === "normal" ? 50 : 10, category: "human_task", task, reason, evidence: "AI notes and suggestions on this record" };
  // One open task per cause: a repeat of the same problem updates that task instead of adding another.
  if (marker.cause) {
    const { data: open } = await db.from("ai_agent_actions").select("id,payload").eq("submission_id", sub.id).eq("action_type", "flag_human").eq("status", "proposed").is("deleted_at", null).eq("payload->>cause", String(marker.cause)).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (open) {
      await db.from("ai_agent_actions").update({ reason: task, note_body: `Needs a person (${priority} priority): ${task}\n${reason}`, payload: { ...(open.payload ?? {}), human_attention: attention, ...marker } }).eq("id", open.id).eq("status", "proposed");
      return;
    }
  }
  await db.from("ai_agent_actions").insert({ submission_id: sub.id, action_type: "flag_human", status: "proposed", reason: task, note_body: `Needs a person (${priority} priority): ${task}\n${reason}`, confidence: 1, payload: { source: "autopilot", human_attention: attention, ...marker } });
  await db.from("customer_notes").insert({ submission_id: sub.id, customer_profile_id: sub.customer_profile_id, body: `AI autopilot asked for a person: ${task}`, author_name: "AI agent (autopilot)" });
}

/** Steps the autopilot may carry out itself — each finishes entirely on the server with the staff code.
 *  Opening dialogs and genuinely discretionary staff tasks are still handed to a person. */
export const AUTO_RUN = new Set(["pause_document_reminders", "repair_unsigned_agreement", "change_cemetery", "reply_email", "add_note", "update_fields", "update_document_items", "fix_document_request", "edit_family_tree", "edit_document_request", "sync_checklist", "prepare_listing_agreement", "send_document_request", "resend_quote_free_listing", "update_quote_spaces", "increase_quote_ten_percent", "extend_quote_deadline", "resend_expired_quote", "send_quote", "resend_email", "set_stage", "mark_documents_complete", "resend_contract_link", "countersign_contract", "change_listing_option", "send_listing_agreement", "resend_signing_link", "resend_family_tree", "send_family_tree"]);
const STEP_LABEL = (t: string) => t.replace(/_/g, " ");

async function execute(actionId: string) {
  const res = await fetch(`${URL_}/functions/v1/seller-agent`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}`, apikey: KEY }, body: JSON.stringify({ action: "execute", action_id: actionId, autopilot: true }) });
  const body = await res.json().catch(() => ({})) as any;
  return { ok: res.ok && !body?.error, status: res.status, error: String(body?.error ?? (res.ok ? "" : res.status)) };
}

async function humanOpen(sid: string) {
  const { count } = await db.from("ai_agent_actions").select("id", { count: "exact", head: true }).eq("submission_id", sid).eq("status", "proposed").eq("action_type", "flag_human").is("deleted_at", null);
  return (count ?? 0) > 0;
}
async function emailsToday(sid: string) {
  const since = new Date(Date.now() - 86400_000).toISOString();
  const { count } = await db.from("ai_outbox").select("id", { count: "exact", head: true }).eq("submission_id", sid).eq("status", "sent").gte("sent_at", since);
  return count ?? 0;
}

/** Phase 1 — send held replies that are due, if the file still supports them. */
async function sendDue(mode: string) {
  const out: any[] = [];
  // A run that died mid-send leaves its row "sending": never retry it blindly — hand it to a person.
  const { data: stuck } = await db.from("ai_outbox").select("id,submission_id").eq("status", "sending").lt("send_at", new Date(Date.now() - 20 * 60_000).toISOString()).limit(10);
  for (const st of stuck ?? []) {
    await db.from("ai_outbox").update({ status: "failed", status_reason: "Interrupted while sending — check what reached the seller" }).eq("id", st.id);
    const { data: sub } = await db.from("contact_submissions").select("id,customer_profile_id").eq("id", st.submission_id).maybeSingle();
    if (sub) await flagHuman(sub, "An automatic AI step was interrupted part-way. Check the emails and notes to see what reached the seller, then finish it.", "The autopilot never repeats a step it can't confirm.", "high", { cause: "interrupted_step" });
  }
  if (isQuietTime(Date.now())) return out;
  const { data: due } = await db.from("ai_outbox").select("*").eq("status", "held").lte("send_at", new Date().toISOString()).order("send_at").limit(MAX_SENDS_PER_RUN);
  for (const o of due ?? []) {
    const cancel = async (why: string) => { await db.from("ai_outbox").update({ status: "cancelled", status_reason: why }).eq("id", o.id); out.push({ id: o.id, cancelled: why }); };
    const { data: act } = await db.from("ai_agent_actions").select("*").eq("id", o.action_id).maybeSingle();
    const { data: sub } = await db.from("contact_submissions").select("*").eq("id", o.submission_id).maybeSingle();
    if (!act || act.status !== "proposed") { await cancel("Suggestion already handled or replaced"); continue; }
    if (!eligible(sub, mode)) { await cancel("Record no longer on autopilot"); continue; }
    const { data: newer } = await db.from("email_messages").select("id,from_email").eq("matched_submission_id", o.submission_id).is("deleted_at", null).gt("received_at", act.created_at);
    if ((newer ?? []).some((e) => !sellerMailOutgoing(e.from_email))) {
      await cancel("Seller wrote again — a fresh reply will be drafted");
      await db.from("ai_record_memory").update({ fingerprint: null, due_at: new Date().toISOString() }).eq("submission_id", o.submission_id);
      continue;
    }
    if ((newer ?? []).length) { await cancel("Our team already emailed since this was drafted"); continue; }
    const { data: staffTasks } = await db.from("ai_agent_actions").select("id,action_type,status,payload").eq("submission_id", sub.id).eq("action_type", "flag_human").is("deleted_at", null);
    if (await emailsToday(o.submission_id) >= MAX_EMAILS_PER_SELLER_DAY) { await db.from("ai_outbox").update({ send_at: new Date(Date.now() + 86400_000).toISOString() }).eq("id", o.id); continue; }
    // Claim the row first so an overlapping run can never send it twice.
    const { data: claimed } = await db.from("ai_outbox").update({ status: "sending", send_at: new Date().toISOString() }).eq("id", o.id).eq("status", "held").select("id").maybeSingle();
    if (!claimed) continue;
    // Carry out the whole review in order: record/document changes, then notes, then the reply last.
    const { data: siblings } = await db.from("ai_agent_actions").select("id,action_type,status,created_at,payload").eq("run_id", act.run_id).is("deleted_at", null).order("created_at");
    const rank = (t: string) => t === "reply_email" ? 2 : t === "add_note" ? 1 : 0;
    const steps = (siblings ?? []).filter((x) => x.status === "proposed" && AUTO_RUN.has(x.action_type)).sort((x, y) => rank(x.action_type) - rank(y.action_type));
    const primaryBlock = workBlocker(act, siblings ?? [], staffTasks ?? []);
    if (primaryBlock && !act.payload?.execution?.depends_on_action_types?.length) { await cancel(primaryBlock); continue; }
    const done: string[] = [];
    let failed: string | null = null;
    for (const st of steps) {
      if (workBlocker(st, siblings ?? [], staffTasks ?? [])) continue;
      const r = await execute(st.id);
      if (!r.ok) { failed = `${STEP_LABEL(st.action_type)}: ${r.error.slice(0, 200)}`; continue; }
      done.push(st.action_type); st.status = "executed";
    }
    if (failed) {
      await db.from("ai_outbox").update({ status: "failed", status_reason: `Stopped at ${failed}${done.length ? ` (already done: ${done.map(STEP_LABEL).join(", ")})` : ""}` }).eq("id", o.id);
      await flagHuman(sub, `The AI couldn't finish a planned step (${failed}). Please check this step${done.includes("reply_email") ? " — an independent reply was sent" : " — no reply was confirmed"}.`, "Completed independent steps were retained; dependent work remains blocked. Check delivery before retrying any send.", "high", { cause: "step_failure" });
      out.push({ id: o.id, failed }); continue;
    }
    if (!done.includes(act.action_type)) { await cancel("Dependent action is still waiting; independent changes were retained"); continue; }
    const now = new Date().toISOString();
    await db.from("ai_outbox").update({ status: "sent", sent_at: now, status_reason: done.map(STEP_LABEL).join(", ") || null }).eq("id", o.id);
    // Remember the file as it is now (our email is part of it) so the next visit doesn't treat it as new.
    const { data: mem } = await db.from("ai_record_memory").select("reminder_count,last_route,fingerprint").eq("submission_id", sub.id).maybeSingle();
    const { data: fresh } = await db.from("contact_submissions").select("*").eq("id", sub.id).maybeSingle();
    const after = await recordFingerprint(db, fresh ?? sub);
    // Acknowledge our sent mail only; never swallow concurrent seller/evidence changes.
    await db.from("ai_record_memory").update({ fingerprint: mem?.fingerprint ? { ...mem.fingerprint, our_email: after.our_email,
      // The AI's own executed steps change these parts; accept them so its own work never wakes another review (the Clemente loop).
      ...(done.some((d) => d !== "reply_email") ? { record: after.record, documents: after.documents, family_tree: after.family_tree } : {}) } : null, reminder_count: (mem?.reminder_count ?? 0) + (mem?.last_route === "checkback" ? 1 : 0) }).eq("submission_id", sub.id);
    out.push({ id: o.id, sent: true });
  }
  return out;
}

async function callAgent(body: Record<string, unknown>) {
  try {
    const res = await fetch(`${URL_}/functions/v1/seller-agent`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}`, apikey: KEY }, body: JSON.stringify({ action: "autopilot_review", ...body }) });
    const text = await res.text();
    let parsed: any = {};
    try { parsed = JSON.parse(text); } catch { parsed = text.trim() ? { error: text.trim().slice(0, 300) } : {}; }
    return { status: res.status, body: parsed };
  } catch (e) {
    // A dropped connection is a failed review for this record, not a reason to abandon the whole sweep.
    return { status: 0, body: { error: String((e as Error).message ?? e).slice(0, 300) } };
  }
}

/** Reviews the platform killed mid-way never close themselves; mark them so they stop showing as "running". */
async function closeAbandonedRuns() {
  const { data } = await db.from("ai_agent_runs").update({ status: "error", error: "Review stopped before finishing (ran out of memory or time); nothing from it was saved or sent." })
    .eq("status", "running").lt("created_at", new Date(Date.now() - 30 * 60_000).toISOString()).select("id");
  return (data ?? []).length;
}

/** Latest moment a person (not the AI) wrote a note on, or emailed, this seller. */
async function lastPersonTouch(sid: string): Promise<number> {
  const [notes, mail, sent] = await Promise.all([
    db.from("customer_notes").select("created_at").eq("submission_id", sid).is("deleted_at", null).not("author_name", "ilike", "AI agent%").order("created_at", { ascending: false }).limit(1),
    db.from("email_messages").select("from_email,received_at").eq("matched_submission_id", sid).is("deleted_at", null).order("received_at", { ascending: false }).limit(40),
    db.from("ai_agent_actions").select("executed_at").eq("submission_id", sid).eq("status", "executed").eq("decided_by_name", "AI autopilot").in("action_type", [...SELLER_EMAIL_ACTIONS]).is("deleted_at", null).order("executed_at", { ascending: false }).limit(40),
  ]);
  return lastHumanTouch({ staffNoteAts: (notes.data ?? []).map((n) => n.created_at), ourEmailAts: (mail.data ?? []).filter((m) => sellerMailOutgoing(m.from_email)).map((m) => m.received_at), autopilotSendAts: (sent.data ?? []).map((a) => a.executed_at).filter(Boolean) });
}

/** After an autopilot review: hold the review's steps with a natural delay, or hand them to a person. */
const RECORD_ONLY = SELLER_RECORD_ACTIONS;
const PAPERWORK_LABEL: Record<string, string> = { edit_document_request: "document request change", edit_family_tree: "family tree update", sync_checklist: "checklist re-sync", send_document_request: "document request email", prepare_listing_agreement: "listing agreement preparation" };
/** Carry out a review's record-only steps now, and accept them into memory so they don't wake another review. */
async function runRecordSteps(sub: any, list: { id: string; action_type: string; status: string; payload?: any }[]) {
  const done: string[] = [];
  const { data: staffTasks } = await db.from("ai_agent_actions").select("id,action_type,status,payload").eq("submission_id", sub.id).eq("action_type", "flag_human").is("deleted_at", null);
  for (const a of list.filter((x: any) => x.status === "proposed" && !x.error && RECORD_ONLY.has(x.action_type)).sort((x, y) => (x.action_type === "add_note" ? 1 : 0) - (y.action_type === "add_note" ? 1 : 0))) {
    if (workBlocker(a, list, staffTasks ?? [])) continue;
    const r = await execute(a.id);
    if (r.ok) { done.push(a.action_type); a.status = "executed"; }
    else {
      await flagHuman(sub, `The AI could not finish ${STEP_LABEL(a.action_type)}: ${r.error.slice(0, 180)}. Check this step before sending its reply.`, "Other completed changes are retained; no confirmation reply has been sent.", "high", { cause: `step_failure:${a.action_type}` });
      continue;
    }
  }
  if (done.some((d) => d !== "add_note")) {
    const { data: mem } = await db.from("ai_record_memory").select("fingerprint").eq("submission_id", sub.id).maybeSingle();
    const { data: fresh } = await db.from("contact_submissions").select("*").eq("id", sub.id).maybeSingle();
    if (mem?.fingerprint) { const after = await recordFingerprint(db, fresh ?? sub); await db.from("ai_record_memory").update({ fingerprint: { ...mem.fingerprint, record: after.record, contracts: after.contracts, documents: after.documents, family_tree: after.family_tree } }).eq("submission_id", sub.id); }
  }
  return done;
}

/** The AI has already told this seller we are waiting on a colleague and would say it again: stop, so a person replies. */
async function waitingLoopStop(sub: any, draft: string | null) {
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [sent, notes, mail] = await Promise.all([
    db.from("ai_agent_actions").select("action_type,email_body,executed_at").eq("submission_id", sub.id).eq("status", "executed").eq("decided_by_name", "AI autopilot").in("action_type", [...SELLER_EMAIL_ACTIONS]).is("deleted_at", null).gte("executed_at", since),
    db.from("customer_notes").select("created_at").eq("submission_id", sub.id).is("deleted_at", null).not("author_name", "ilike", "AI agent%").order("created_at", { ascending: false }).limit(1),
    db.from("email_messages").select("from_email,received_at").eq("matched_submission_id", sub.id).is("deleted_at", null).gte("received_at", since).order("received_at", { ascending: false }).limit(60),
  ]);
  if (sent.error || notes.error || mail.error) return null; // never block a reply on a failed read
  const lastHumanAt = lastHumanTouch({ staffNoteAts: (notes.data ?? []).map((n) => n.created_at), ourEmailAts: (mail.data ?? []).filter((m) => sellerMailOutgoing(m.from_email)).map((m) => m.received_at), autopilotSendAts: (sent.data ?? []).map((a) => a.executed_at) });
  const r = waitingLoop({ draft, sent: (sent.data ?? []).filter((a) => a.action_type === "reply_email").map((a) => ({ body: a.email_body, at: a.executed_at })), lastHumanAt });
  return r.stop ? r : null;
}

async function queueReply(sub: any, runId: string) {
  // Claim the review once: the wake call and the stranded-review recovery must never both carry it out.
  const { data: claim } = await db.from("ai_agent_runs").update({ autopilot_processed_at: new Date().toISOString() }).eq("id", runId).is("autopilot_processed_at", null).select("id").maybeSingle();
  if (!claim) return { already_processed: true };
  const { data: acts } = await db.from("ai_agent_actions").select("id,action_type,email_body,created_at,status,payload,error").eq("run_id", runId).is("deleted_at", null).order("created_at");
  const list = acts ?? [];
  if (!list.length) return null;
  const manual = list.filter((a) => a.status === "proposed" && !AUTO_RUN.has(a.action_type) && a.action_type !== "flag_human");
  const done = await runRecordSteps(sub, list);
  const { data: staffTasks } = await db.from("ai_agent_actions").select("id,action_type,status,payload").eq("submission_id", sub.id).eq("action_type", "flag_human").is("deleted_at", null);
  const candidates = list.filter(a => a.status === "proposed" && AUTO_RUN.has(a.action_type) && !RECORD_ONLY.has(a.action_type));
  const reply = candidates.find(a => a.action_type === "reply_email" && !workBlocker(a, list, staffTasks ?? []));
  const primary = reply ?? candidates.find(a => !workBlocker(a, list, staffTasks ?? []));
  if (!primary) return { waiting_for_dependencies: true, done, manual_steps: manual.map(a => a.action_type) };
  if (reply && primary.id === reply.id) {
    const loop = await waitingLoopStop(sub, reply.email_body);
    if (loop) {
      // The draft stays on the record unsent, for the person to use or rewrite.
      if (!(staffTasks ?? []).some((t: any) => t.status === "proposed" && t.payload?.waiting_loop)) {
        const first = String(sub.name ?? "this seller").split(" ")[0];
        await flagHuman(sub, `Reply to ${first} personally — the AI has stopped emailing them. It has already told them ${loop.already} times that we are waiting on a colleague's confirmation, and they have written again.`, "Another \"we are still waiting\" email does not help the seller. Get the answer they are waiting for, then reply yourself; the AI's unsent draft is on this record. The AI replies again once a person has emailed them or added a note.", "urgent", { waiting_loop: true });
      }
      return { held_for_person: "Repeated waiting replies — a person must answer", done };
    }
  }
  const { data: mail } = await db.from("email_messages").select("from_email,received_at").eq("matched_submission_id", sub.id).is("deleted_at", null).order("received_at", { ascending: false }).limit(10);
  const seller = (mail ?? []).find((m) => !/texascemeterybrokers/i.test(m.from_email ?? ""));
  const oursBefore = seller ? (mail ?? []).find((m) => /texascemeterybrokers/i.test(m.from_email ?? "") && m.received_at <= seller.received_at) : null;
  const words = String(reply?.email_body ?? "").split(/\s+/).filter(Boolean).length;
  const at = replySendAt({ now: Date.now(), receivedAt: seller ? Date.parse(seller.received_at) : undefined, inConversation: inConversation(seller?.received_at ?? null, oursBefore?.received_at ?? null), words, rand: Math.random(), rand2: Math.random() });
  await db.from("ai_outbox").insert({ submission_id: sub.id, action_id: primary.id, send_at: new Date(at).toISOString() });
  return { held_until: new Date(at).toISOString() };
}

/** Phase 1b — a long review can outlive the sweep's request (504) yet still finish and save its plan.
 *  Carry out those finished-but-unprocessed autopilot reviews so their work never sits waiting for approval. */
async function finishStranded(mode: string) {
  const out: any[] = [];
  const { data: runs } = await db.from("ai_agent_runs").select("id,submission_id,created_at").like("trigger", "autopilot:%").eq("status", "done").is("autopilot_processed_at", null).is("deleted_at", null)
    .gte("created_at", new Date(Date.now() - 48 * 3600_000).toISOString()).lte("created_at", new Date(Date.now() - 3 * 60_000).toISOString()).order("created_at", { ascending: false }).limit(30);
  for (const run of runs ?? []) {
    const { data: latest } = await db.from("ai_agent_runs").select("id").eq("submission_id", run.submission_id).is("deleted_at", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
    const { data: sub } = await db.from("contact_submissions").select("*").eq("id", run.submission_id).maybeSingle();
    if (latest?.id !== run.id || !eligible(sub, mode)) { await db.from("ai_agent_runs").update({ autopilot_processed_at: new Date().toISOString() }).eq("id", run.id).is("autopilot_processed_at", null); continue; }
    out.push({ sid: run.submission_id, recovered: await queueReply(sub, run.id) });
  }
  return out;
}

/** Phase 2 — wake records with a new seller email or a due check-back. */
async function wake(mode: string, dailyReviews: number, quoteTasksOnly = false) {
  const out: any[] = [];
  const since = new Date(Date.now() - 86400_000).toISOString();
  const { count: today } = await db.from("ai_agent_runs").select("id", { count: "exact", head: true }).like("trigger", "autopilot:%").gte("created_at", since);
  let budget = Math.min(MAX_REVIEWS_PER_RUN, dailyReviews - (today ?? 0));
  budget = Math.max(0, budget); // Quote-task surfacing costs no inference and must still run at the cap.
  const readPages = async (table: string, fields: string, key = "id") => {
    const rows: any[] = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await db.from(table).select(fields).order(key).range(offset, offset + 499);
      if (error) throw new Error(`Could not read ${table} for seller wake: ${error.message}`);
      rows.push(...(data ?? []));
      if ((data ?? []).length < 500) return rows;
    }
  };
  // Light metadata only: no three-day/global-message cap can hide an unanswered seller.
  const [allSubs, allMail, memories, proposals, automaticRuns, profiles, files, documents, attentionSetting] = await Promise.all([
    readPages("contact_submissions", "id,name,email,created_at,customer_kind,source,customer_profile_id,cemetery,section,lawn,seller_attachments,quote_sent_at,quote_response,la_signed_at,documents_requested_at,documents_completed_at,deleted_at,archived_at,closed_at,sold_at,ai_paused_at,ai_autopilot,reply_dismissed_at,ownership_answers"),
    readPages("email_messages", "id,matched_submission_id,from_email,to_email,received_at,deleted_at"),
    readPages("ai_record_memory", "submission_id,due_at", "submission_id"),
    readPages("ai_agent_actions", "id,submission_id,action_type,status,deleted_at,reason,payload,run_id,created_at"),
    readPages("ai_agent_runs", "id,trigger"),
    readPages("customer_profiles", "id,primary_email,alt_emails,deleted_at"),
    readPages("customer_files", "id,customer_profile_id,deleted_at"),
    readPages("submission_documents", "id,submission_id,file_url,file_urls,deleted_at"),
    db.from("ai_agent_settings").select("value").eq("key", "human_attention_queue").maybeSingle(),
  ]);
  const active = allSubs.filter(s => eligible(s, mode));
  const activeIds = new Set(active.map(s => s.id));
  // Staff work is not the same as an unanswered email. Surface the attachment/quote
  // stage even when we already acknowledged it, without spending an AI review.
  if (humanAttentionEnabled(attentionSetting.data?.value)) {
    const quoteRows = sellerQuoteBacklog(allSubs, profiles.filter(p => !p.deleted_at), files.filter(f => !f.deleted_at), documents.filter(d => !d.deleted_at)).filter(s => activeIds.has(s.id));
    for (const sub of quoteRows) {
      const existing = proposals.filter(p => p.submission_id === sub.id && p.action_type === "flag_human" && p.status === "proposed" && !p.deleted_at);
      if (existing.some(p => parseHumanAttention(p.payload?.human_attention) && /quote|valuation/i.test(p.payload?.human_attention?.task ?? "") && !replacedAutomationBlocker(p))) continue;
      const task = `Quote needed: Cici, review the attachments for ${sub.name || "this seller"}${sub.cemetery ? ` at ${sub.cemetery}` : ""}, check the deed and prepare their valuation. If the deed is missing or unreadable, request a clear copy first.`;
      await flagHuman(sub, task, "No quote has been sent. Our acknowledgement does not finish the valuation; this remains staff work even when our email is the latest reply.", "low");
      out.push({ sid: sub.id, quote_task: true });
    }
  }
  if (quoteTasksOnly) return out;
  if (budget <= 0) return [...out, { skipped: "Daily review limit reached; quote tasks still checked" }];
  const due = memories.filter(m => activeIds.has(m.submission_id) && m.due_at && Date.parse(m.due_at) <= Date.now()).sort((a,b) => a.due_at.localeCompare(b.due_at)).map(m => m.submission_id);
  const openProposals = proposals.filter(p => p.status === "proposed" && !p.deleted_at);
  const ids = [...new Set([...sellerWakeCandidates(active, allMail.filter(e => !e.deleted_at), due, new Set(memories.map(m => m.submission_id))), ...openProposals.map(p => p.submission_id).filter(id => activeIds.has(id))])];
  const autoIds = new Set(automaticRuns.filter(r => String(r.trigger).startsWith("autopilot:")).map(r => r.id));
  for (const sid of ids) {
    if (budget <= 0) break;
    const { data: sub } = await db.from("contact_submissions").select("*").eq("id", sid).maybeSingle();
    if (!eligible(sub, mode)) continue;
    const { count: held } = await db.from("ai_outbox").select("id", { count: "exact", head: true }).eq("submission_id", sid).eq("status", "held");
    const { data: memory } = await db.from("ai_record_memory").select("*").eq("submission_id", sid).maybeSingle();
    if (memory?.last_route === "error" && Date.parse(memory.updated_at) > Date.now() - 2 * 3600_000) continue; // back off after a failed review
    // Stopped after repeated failures: left alone until a person has stepped in since.
    if (memory?.last_route === REVIEW_STOPPED && !mayResumeAfterStop({ lastRoute: memory.last_route, stoppedAt: memory.updated_at, lastHumanAt: await lastPersonTouch(sid) })) continue;
    const proposed = openProposals.filter(p => p.submission_id === sid);
    const retired = proposed.filter(replacedAutomationBlocker);
    if (retired.length) {
      const { error } = await db.from("ai_agent_actions").update({ status: "superseded", decision_reason: "Owner requested a fresh autonomous review; this approval-only blocker is obsolete." }).in("id", retired.map(p => p.id)).eq("status", "proposed");
      if (error) throw error;
    }
    const legacy = legacySuggestionsNeedReview(proposed, autoIds, !!held) || retired.length > 0;
    // Older suggestions saved without a work plan can't tell independent work from staff-dependent work, so they strand behind any staff task. Re-plan them once.
    const unplanned = !held && proposed.some(p => p.action_type !== "flag_human" && !p.payload?.execution && autoIds.has(p.run_id) && p.created_at < UNPLANNED_BEFORE);
    const now = await recordFingerprint(db, sub);
    const blocked = await humanOpen(sid);
    const route = (legacy && !blocked) || unplanned ? { kind: "full" as const, changed: [], reason: "Reassess abandoned manual suggestions under owner-enabled autonomy; never send an old draft without reviewing it again" } : routeWake({ memory: memory as any, now, at: Date.now(), humanOpen: blocked });
    if (route.kind === "wait" || route.kind === "human") continue;
    if (held && route.kind === "checkback") continue;
    if (held) await db.from("ai_outbox").update({ status: "cancelled", status_reason: "File changed — redrafting" }).eq("submission_id", sid).eq("status", "held");
    if (route.kind === "escalate_reminders") {
      await flagHuman(sub, `${MAX_REMINDERS} reminders sent with no reply about ${memory?.waiting_for ?? "the next step"} — please give ${String(sub.name ?? "them").split(" ")[0]} a call.`, undefined, "high", { cause: "reminders_exhausted" });
      await db.from("ai_record_memory").update({ due_at: new Date(Date.now() + 7 * 86400_000).toISOString(), last_route: "escalated" }).eq("submission_id", sid);
      out.push({ sid, route: route.kind }); continue;
    }
    budget--;
    const mode0 = route.kind === "checkback" ? "checkback" : route.kind;
    let r = await callAgent({ submission_id: sid, mode: mode0, changed: "changed" in route ? route.changed : [], reason: route.reason });
    if (r.status === 200 && r.body?.escalate && budget > 0) { budget--; r = await callAgent({ submission_id: sid, mode: "full", changed: "changed" in route ? route.changed : [], reason: "Catch-up found something that needs a full review" }); }
    if ([402, 403].includes(r.status)) { await pause(`AI access stopped (${r.status}): ${String(r.body?.error ?? "").slice(0, 200)}`); out.push({ sid, paused: r.status }); break; }
    if (r.status === 429) {
      const { data: st } = await db.from("automation_job_state").select("consecutive_rate_limits").eq("job_name", JOB).maybeSingle();
      const n = (st?.consecutive_rate_limits ?? 0) + 1;
      await db.from("automation_job_state").update({ consecutive_rate_limits: n }).eq("job_name", JOB);
      if (n >= 3) await pause("AI rate limited three runs in a row");
      break;
    }
    await db.from("automation_job_state").update({ consecutive_rate_limits: 0 }).eq("job_name", JOB);
    if (r.status !== 200) {
      // Always leave a next step: retry later, and after repeated failures hand it to a person.
      const why = failureText(r.status, r.body);
      const f = afterReviewFailure((memory as any)?.history, why, new Date().toISOString());
      // Two retries two hours apart; on the third failure in a row stop for good and tell staff once.
      await db.from("ai_record_memory").upsert({ submission_id: sid, summary: memory?.summary ?? "", fingerprint: memory?.fingerprint ?? null,
        last_route: f.stop ? REVIEW_STOPPED : "error", due_at: f.stop ? null : new Date(Date.now() + 2 * 3600_000).toISOString(), updated_at: new Date().toISOString(), history: f.history });
      if (f.stop) await flagHuman(sub, `The AI could not finish reviewing ${sub.name || "this seller"}'s file ${f.streak} times in a row, so it has stopped trying. Please review the file and reply to the seller yourself. Technical cause: ${why}.`,
        "Automatic reviews for this record are switched off until a person adds a note, emails the seller or runs a review from the record. Dismissing this task does not restart them.", "high", { cause: REVIEW_FAILURE_CAUSE, technical_error: why, failures: f.streak });
    }
    const q = r.status === 200 && r.body?.run_id ? await queueReply(sub, r.body.run_id) : null;
    out.push({ sid, route: route.kind, reason: route.reason, status: r.status, error: r.body?.error, reply: q });
  }
  return out;
}

async function autopilotTotals() {
  const head = { count: "exact" as const, head: true };
  const [sent, changes, flagged, reviews] = await Promise.all([
    db.from("ai_agent_actions").select("id", head).eq("status", "executed").eq("decided_by_name", "AI autopilot").in("action_type", [...SELLER_EMAIL_ACTIONS]).gte("executed_at", AUTOPILOT_ON_SINCE),
    db.from("ai_agent_actions").select("id", head).eq("status", "executed").eq("decided_by_name", "AI autopilot").in("action_type", [...SELLER_RECORD_ACTIONS]).gte("executed_at", AUTOPILOT_ON_SINCE),
    db.from("ai_agent_actions").select("submission_id").eq("action_type", "flag_human").is("deleted_at", null).is("decided_by_user_id", null).gte("created_at", AUTOPILOT_ON_SINCE),
    db.from("ai_agent_runs").select("submission_id").like("trigger", "autopilot:%"),
  ]);
  return { since: AUTOPILOT_ON_SINCE, emails_sent: sent.count ?? 0, record_changes: changes.count ?? 0,
    records_to_staff: new Set((flagged.data ?? []).map((f: any) => f.submission_id)).size,
    reviews: (reviews.data ?? []).length, records_reviewed: new Set((reviews.data ?? []).map((r: any) => r.submission_id)).size };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const { data: job } = await db.from("automation_job_state").select("*").eq("job_name", JOB).maybeSingle();
  if (!job) return json({ error: "Job not set up" }, 500);
  const body = await req.json().catch(() => ({})) as any;
  let allowed = isInternalCall(req) || (!!job.trigger_secret && req.headers.get("x-automation-secret") === job.trigger_secret);
  let adminName: string | null = null;
  let canControl = false;
  if (!allowed || body?.op) {
    const tok = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: u } = tok ? await db.auth.getUser(tok) : { data: { user: null } } as any;
    if (u?.user) {
      const { data: roles } = await db.from("user_roles").select("role").eq("user_id", u.user.id);
      const rs = (roles ?? []).map((r: any) => r.role);
      allowed = rs.includes("admin"); if (allowed) adminName = u.user.email ?? "Admin";
      // Staff accounts (e.g. Cici) can watch results but never control the autopilot.
      canControl = allowed && !rs.includes("staff");
    }
    if (body?.op && !adminName) return json({ error: "Admins only" }, 403);
    if (["set", "resume", "pause_record", "scan_quote_tasks"].includes(body?.op) && !canControl) return json({ error: "Only the owners can control the Seller AI" }, 403);
  }
  if (!allowed) return json({ error: "Not allowed" }, 403);
  if (body?.op === "scan_quote_tasks") {
    const config = await settings();
    if (config.mode === "off") return json({ status: "skipped", reason: "Seller AI is off" });
    return json({ status: "ok", tasks: await wake(config.mode, config.dailyReviews, true) });
  }
  if (body?.op === "pause_record") {
    const sid = String(body.submission_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(sid)) return json({ error: "Bad record" }, 400);
    await db.from("contact_submissions").update({ ai_paused_at: body.paused ? new Date().toISOString() : null }).eq("id", sid);
    if (body.paused) await db.from("ai_outbox").update({ status: "cancelled", status_reason: `Paused by ${adminName}` }).eq("submission_id", sid).eq("status", "held");
    return json({ ok: true, paused: !!body.paused });
  }
  if (body?.op === "status" || body?.op === "set" || body?.op === "resume") {
    if (body.op === "set") {
      const mode = ["off", "selected", "all"].includes(body.mode) ? body.mode : "off";
      const daily = Math.min(200, Math.max(1, Math.round(Number(body.daily_reviews) || 40)));
      await db.from("ai_agent_settings").upsert({ key: "seller_autopilot", value: { mode, daily_reviews: daily }, updated_at: new Date().toISOString(), updated_by_name: adminName });
      if (mode !== "off" && job.pause_reason === "Not switched on yet") await db.from("automation_job_state").update({ status: "active", pause_reason: null }).eq("job_name", JOB);
    }
    if (body.op === "resume") await db.from("automation_job_state").update({ status: "active", pause_reason: null, consecutive_rate_limits: 0 }).eq("job_name", JOB);
    const since = new Date(Date.now() - 86400_000).toISOString();
    const [{ data: st }, { count: reviews }, { count: sent }, { count: held }] = await Promise.all([
      db.from("automation_job_state").select("status,pause_reason,last_completed_at").eq("job_name", JOB).maybeSingle(),
      db.from("ai_agent_runs").select("id", { count: "exact", head: true }).like("trigger", "autopilot:%").gte("created_at", since),
      db.from("ai_agent_actions").select("id", { count: "exact", head: true }).eq("status", "executed").eq("decided_by_name", "AI autopilot").in("action_type", [...SELLER_EMAIL_ACTIONS]).gte("executed_at", since),
      db.from("ai_outbox").select("id", { count: "exact", head: true }).eq("status", "held"),
    ]);
    const { data: log } = await db.from("ai_outbox").select("id,submission_id,status,status_reason,send_at,sent_at,created_at,action_id").order("created_at", { ascending: false }).limit(40);
    const sids = [...new Set((log ?? []).map((l) => l.submission_id))], aids = (log ?? []).map((l) => l.action_id);
    const [{ data: names }, { data: acts }, { data: lastRun }] = await Promise.all([
      sids.length ? db.from("contact_submissions").select("id,name,email").in("id", sids) : Promise.resolve({ data: [] as any[] }),
      aids.length ? db.from("ai_agent_actions").select("id,action_type,email_subject,reason").in("id", aids) : Promise.resolve({ data: [] as any[] }),
      db.from("ai_agent_runs").select("created_at,submission_id,stage_summary").like("trigger", "autopilot:%").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    const nm = new Map((names ?? []).map((n: any) => [n.id, n.name || n.email]));
    const am = new Map((acts ?? []).map((a: any) => [a.id, a]));
    const entries = (log ?? []).map((l) => ({ ...l, seller: nm.get(l.submission_id) ?? "Seller", subject: (am.get(l.action_id) as any)?.email_subject ?? null, what: (am.get(l.action_id) as any)?.reason ?? null, kind: (am.get(l.action_id) as any)?.action_type ?? null }));
    const lastSent = entries.find((e) => e.status === "sent")?.sent_at ?? null;
    // Running console: what's coming up next and what the AI recently did.
    const nowIso2 = new Date().toISOString();
    const [{ data: upMem }, { data: recentRuns }, { data: recentFlags }] = await Promise.all([
      db.from("ai_record_memory").select("submission_id,due_at,waiting_for,next_if_silent,last_route").gte("due_at", nowIso2).order("due_at").limit(25),
      db.from("ai_agent_runs").select("id,created_at,status,submission_id,stage_summary").like("trigger", "autopilot:%").order("created_at", { ascending: false }).limit(80),
      db.from("ai_agent_actions").select("created_at,submission_id,reason,run_id").eq("action_type", "flag_human").order("created_at", { ascending: false }).limit(15),
    ]);
    const more = [...new Set([...(upMem ?? []), ...(recentRuns ?? []), ...(recentFlags ?? [])].map((r: any) => r.submission_id).filter((x: string) => x && !nm.has(x)))];
    if (more.length) { const { data: n2 } = await db.from("contact_submissions").select("id,name,email,archived_at,ai_paused_at").in("id", more); for (const n of n2 ?? []) nm.set(n.id, n.name || n.email); }
    const nameOf = (id: string) => nm.get(id) ?? "Seller";
    const upcoming = [
      ...entries.filter((e) => e.status === "held").map((e) => ({ at: e.send_at, submission_id: e.submission_id, seller: e.seller, kind: "send", text: `Send reply${e.subject ? `: “${e.subject}”` : ""}` })),
      ...(upMem ?? []).map((m: any) => ({ at: m.due_at, submission_id: m.submission_id, seller: nameOf(m.submission_id), kind: "check", text: `Check back${m.waiting_for ? ` — waiting for ${m.waiting_for}` : ""}${m.next_if_silent ? `; if silent: ${m.next_if_silent}` : ""}` })),
    ].sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(0, 30);
    // One line per seller per scan: catch-up + escalated full review (or several models) merge into one entry.
    const runIds = (recentRuns ?? []).map((r: any) => r.id);
    const { data: runActs } = runIds.length ? await db.from("ai_agent_actions").select("run_id,action_type,status,decided_by_name,email_subject").in("run_id", runIds) : { data: [] as any[] };
    const activity = groupActivity({ runs: recentRuns ?? [], actions: runActs ?? [], outbox: entries, flags: recentFlags ?? [], nameOf }).slice(0, 40);
    const totals = await autopilotTotals();
    return json({ settings: await settings(), state: st, last24h: { reviews, sent, held }, log: entries, last_sent_at: lastSent, last_review: lastRun ?? null, upcoming, activity, totals, can_control: canControl });
  }
  const s = await settings();
  if (s.mode === "off") return json({ status: "off" });
  let recovered = false;
  if (job.status === "paused") {
    if (!shouldAttemptCreditRecovery(job)) return json({ status: "paused", reason: job.pause_reason });
    const check = await creditAccessRestored();
    if (!check.ok) return json({ status: "paused", reason: job.pause_reason, credit_recovery: "Waiting for AI access; will check again on the next scheduled sweep" });
    const { error } = await db.from("automation_job_state").update({ status: "active", pause_reason: null, consecutive_rate_limits: 0, updated_at: new Date().toISOString() }).eq("job_name", JOB).eq("status", "paused");
    if (error) return json({ error: error.message }, 500);
    recovered = true;
  }
  const nowIso = new Date().toISOString();
  const { data: lease } = await db.from("automation_job_state").update({ lease_until: new Date(Date.now() + 8 * 60_000).toISOString(), last_started_at: nowIso, locked_by: crypto.randomUUID() })
    .eq("job_name", JOB).or(`lease_until.is.null,lease_until.lt.${nowIso}`).select("locked_by").maybeSingle();
  if (!lease) return json({ status: "busy" });
  try {
    const abandoned = await closeAbandonedRuns();
    const sent = await sendDue(s.mode);
    const stranded = await finishStranded(s.mode);
    const woke = await wake(s.mode, s.dailyReviews);
    return json({ status: "ok", recovered, abandoned, stranded, sent, woke });
  } catch (e) {
    return json({ error: String((e as Error).message) }, 500);
  } finally {
    await db.from("automation_job_state").update({ lease_until: null, last_completed_at: new Date().toISOString() }).eq("job_name", JOB).eq("locked_by", lease.locked_by);
  }
});
