// Monday paperwork check. Reads only sellers whose documents are out and not yet
// complete, counts each request in code (no AI), moves files with every item in to
// Complete and sends staff one list of the files that are one or two items away.
import { createClient } from "npm:@supabase/supabase-js@2.119.0";
import { corsHeaders } from "npm:@supabase/supabase-js@2.119.0/cors";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";
import { isInternalCall } from "../_shared/internal-auth.ts";
import { staffCaller } from "../_shared/callerAccess.ts";
import { isSellerRecord } from "../_shared/sellerKind.ts";
import { completionVerdict } from "../_shared/completionCheck.ts";

const JOB = "seller-completion-check";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

// deno-lint-ignore no-explicit-any
async function pages(build: (from: number, to: number) => any): Promise<any[]> {
  // deno-lint-ignore no-explicit-any
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await build(from, from + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if ((data ?? []).length < 1000) return out;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const scheduled = !authenticateCronRequest(req.clone());
  const staff = scheduled || isInternalCall(req) ? null : await staffCaller(req, ["admin"]);
  if (!scheduled && !isInternalCall(req) && !staff) return json({ error: "Not authorised" }, 403);
  const body = await req.json().catch(() => ({})) as { dry_run?: boolean };
  const dryRun = body.dry_run === true;
  const runId = crypto.randomUUID();
  if (!dryRun) {
    const { data: claimed } = await db.rpc("claim_automation_job", { _job_name: JOB, _run_id: runId, _lease_seconds: 600 });
    if (!claimed) return json({ skipped: "already running or paused" });
  }
  try {
    const subs = (await pages((from, to) => db.from("contact_submissions")
      .select("id,name,email,customer_profile_id,customer_kind,source,quote_sent_at,la_signed_at,ownership_answers")
      .not("documents_requested_at", "is", null).is("documents_completed_at", null)
      .is("deleted_at", null).is("archived_at", null).is("closed_at", null).is("sold_at", null)
      .order("id").range(from, to))).filter(isSellerRecord);

    // deno-lint-ignore no-explicit-any
    const docsBy = new Map<string, any[]>(), contractsBy = new Map<string, any[]>();
    for (let i = 0; i < subs.length; i += 20) {
      const ids = subs.slice(i, i + 20).map(s => s.id);
      const docs = await pages((from, to) => db.from("submission_documents")
        .select("id,submission_id,doc_code,document_type,label,person_name,status,manual_override,required_state,needs_notary,file_url,file_urls,copy_verified_at")
        .in("submission_id", ids).is("deleted_at", null).order("id").range(from, to));
      for (const d of docs) docsBy.set(d.submission_id, [...(docsBy.get(d.submission_id) ?? []), d]);
      const contracts = await pages((from, to) => db.from("contracts")
        .select("id,submission_id,kind,status,signed_at,notarized_at,signature_name")
        .in("submission_id", ids).order("id").range(from, to));
      for (const c of contracts) contractsBy.set(c.submission_id, [...(contractsBy.get(c.submission_id) ?? []), { ...c, signer: c.signature_name }]);
    }

    const completed: { id: string; name: string; items: number; sellerPostedOnly: number }[] = [];
    const close: { id: string; name: string; outstanding: string[] }[] = [];
    for (const s of subs) {
      const v = completionVerdict(docsBy.get(s.id) ?? [], s, contractsBy.get(s.id) ?? []);
      const name = s.name || s.email || "Seller";
      if (v.verdict === "close") close.push({ id: s.id, name, outstanding: v.outstanding });
      if (v.verdict !== "complete") continue;
      if (!dryRun) {
        const { data: moved, error } = await db.from("contact_submissions").update({ documents_completed_at: new Date().toISOString() })
          .eq("id", s.id).is("documents_completed_at", null).select("id");
        if (error) throw new Error(error.message);
        if (!moved?.length) continue;
        await db.from("customer_activity_log").insert({
          customer_profile_id: s.customer_profile_id, submission_id: s.id, actor_name: "Monday paperwork check", action_type: "documents_completed",
          action_summary: `Moved to Complete: all ${v.total} requested items are in${v.sellerPostedOnly ? ` (${v.sellerPostedOnly} counted from the seller's "posted" tick)` : ""}.`,
        });
      }
      completed.push({ id: s.id, name, items: v.total, sellerPostedOnly: v.sellerPostedOnly });
    }

    if (!dryRun && (completed.length || close.length)) {
      const { data: team } = await db.from("user_roles").select("user_id").in("role", ["admin", "staff"]);
      const users = [...new Set((team ?? []).map((r: { user_id: string }) => r.user_id))];
      const lines = [
        completed.length ? `Moved to Complete: ${completed.map(c => c.name).join(", ")}.` : "No files were ready to move to Complete.",
        close.length ? `Nearly there: ${close.slice(0, 15).map(c => `${c.name} — still needs ${c.outstanding.join(" and ")}`).join("; ")}${close.length > 15 ? `; and ${close.length - 15} more` : ""}.` : "",
      ].filter(Boolean).join("\n");
      if (users.length) await db.from("user_notifications").insert(users.map(user_id => ({
        user_id, title: `Monday paperwork check: ${completed.length} completed, ${close.length} nearly there`, body: lines,
        link_url: "/admin?tab=submissions", source_type: "completion_check", source_id: runId,
      })));
    }
    if (!dryRun) await db.rpc("release_automation_job", { _job_name: JOB, _run_id: runId, _completed: true });
    return json({ ok: true, dry_run: dryRun, checked: subs.length, completed, close });
  } catch (e) {
    console.error(e);
    if (!dryRun) await db.rpc("release_automation_job", { _job_name: JOB, _run_id: runId, _completed: false });
    return json({ ok: false, error: String((e as Error)?.message ?? e) }, 500);
  }
});
