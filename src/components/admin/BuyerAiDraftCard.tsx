import { useCallback, useEffect, useState } from "react";
import { Bot, Loader2, RefreshCw, Check, X, Mail, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { announceBuyerAiChange } from "@/lib/buyerDesk";

type Draft = {
  id: string; status: string; subject: string | null; body: string | null;
  reason: string | null; error: string | null; inventory_snapshot: any[];
  created_at: string; updated_at?: string; decided_by_name?: string | null; decision_reason?: string | null;
};

async function callBuyerAi(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("buyer-agent", { body });
  if (error) { let msg = error.message; try { msg = (await (error as any).context?.json())?.error ?? msg; } catch { /* keep */ } throw new Error(String(msg)); }
  return data;
}

/** The AI's workspace on one buyer record — mirrors the seller AI card: draft, approve, decline with feedback. */
export default function BuyerAiDraftCard({ submissionId }: { submissionId: string }) {
  const { toast } = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [pauseReason, setPauseReason] = useState<string | null>(null);
  const [declining, setDeclining] = useState(false);
  const [why, setWhy] = useState("");
  const [showWhy, setShowWhy] = useState(false);
  const [showSent, setShowSent] = useState(false);

  const [autoReplyEnabled, setAutoReplyEnabled] = useState<boolean | null>(null);
  const [preferenceBusy, setPreferenceBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: buyer, error } = await supabase.from("contact_submissions").select("buyer_ai_auto_reply_disabled").eq("id", submissionId).maybeSingle();
    setAutoReplyEnabled(error || !buyer ? null : !buyer.buyer_ai_auto_reply_disabled);
    const { data } = await supabase.from("buyer_ai_drafts").select("*").eq("submission_id", submissionId).is("deleted_at", null).maybeSingle();
    const d = data as Draft | null;
    setDraft(d);
    if (d?.status === "proposed") { setSubject(d.subject ?? ""); setBody(d.body ?? ""); }
    const { data: state } = await supabase.from("automation_job_state").select("status,pause_reason").eq("job_name", "buyer-ai-drafts").maybeSingle();
    setPauseReason(state?.status === "paused" ? state.pause_reason || "Buyer AI is paused." : null);
    announceBuyerAiChange();
  }, [submissionId]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (draft?.status !== "processing") return; const t = setInterval(load, 4000); return () => clearInterval(t); }, [draft?.status, load]);

  const toggleAutoReply = async (enabled: boolean) => {
    setPreferenceBusy(true);
    try {
      await callBuyerAi({ action: "set_auto_reply", submission_id: submissionId, enabled });
      setAutoReplyEnabled(enabled);
      toast({ title: enabled ? "Automatic AI replies turned on" : "Automatic AI replies turned off" });
    } catch (e) {
      toast({ title: "Couldn't change automatic replies", description: (e as Error).message, variant: "destructive" });
    } finally { setPreferenceBusy(false); }
  };

  const act = async (name: string, payload: Record<string, unknown>, done: string) => {
    setBusy(name);
    try { await callBuyerAi(payload); toast({ title: done }); await load(); }
    catch (e) { toast({ title: "Buyer AI couldn't finish", description: (e as Error).message, variant: "destructive" }); await load(); }
    setBusy(null);
  };

  const reject = async () => {
    if (!why.trim()) { toast({ title: "Tell the AI why", description: "A short reason helps it learn what it got wrong." }); return; }
    await act("reject", { action: "reject", draft_id: draft!.id, reason: why.trim() }, "Draft declined");
    setDeclining(false); setWhy("");
  };

  const proposed = draft?.status === "proposed";
  // A draft whose request died mid-run must not leave the card waiting forever.
  const stuck = !!draft && draft.status === "processing" && !!draft.updated_at && Date.now() - new Date(draft.updated_at).getTime() > 4 * 60 * 1000;
  const working = (busy === "run" || draft?.status === "processing") && !stuck;

  const count = draft?.inventory_snapshot?.length ?? 0;
  const offered = !!draft && ["proposed", "sending", "sent", "send_failed"].includes(draft.status);
  const state = working ? "Checking matching spaces and drafting…"
    : stuck ? "That draft stopped responding. Press Draft again."
    : !draft ? "No reply drafted yet"
    : draft.status === "proposed" ? "Reply waiting for your approval"
    : draft.status === "sent" ? `Reply sent${draft.decided_by_name ? ` by ${draft.decided_by_name}` : ""}`
    : draft.status === "sending" ? "Sending…"
    : draft.status === "send_failed" ? "Send failed"
    : draft.status === "rejected" ? `Reply declined${draft.decided_by_name ? ` by ${draft.decided_by_name}` : ""}`
    : draft.status === "held" ? "Held off emailing this buyer"
    : draft.status === "failed" ? "Last draft failed"
    : "Drafted";
  const when = draft ? new Date(draft.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "";

  return (
    <section aria-label="Buyer AI" className="rounded-2xl border border-indigo-500/40 bg-indigo-500/5 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="w-7 h-7 shrink-0 rounded-full bg-indigo-600 text-primary-foreground flex items-center justify-center"><Bot className="w-4 h-4" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-indigo-800 dark:text-indigo-200 leading-tight">Buyer AI</p>
          <p className={`truncate text-[11px] ${stuck || draft?.status === "failed" || draft?.status === "send_failed" ? "text-destructive" : "text-muted-foreground"}`}>
            {state}{when && !working ? ` · ${when}` : ""}{offered && count ? ` · ${count} plot${count === 1 ? "" : "s"} offered, marked above` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2" title={autoReplyEnabled ? "The first reply normally goes within 10–15 minutes" : "Off for this buyer. You can still draft and approve by hand."}>
          <Label htmlFor={`buyer-auto-${submissionId}`} className="text-xs text-muted-foreground">Auto-reply</Label>
          <Switch id={`buyer-auto-${submissionId}`} checked={autoReplyEnabled === true} onCheckedChange={toggleAutoReply} disabled={preferenceBusy || autoReplyEnabled === null} aria-label="Automatic AI replies" />
        </div>
        <Button size="sm" variant="outline" onClick={() => act("run", { action: "run", submission_id: submissionId }, "Buyer reply drafted")} disabled={!!busy || !!pauseReason || (["processing", "sending", "sent", "send_failed"].includes(draft?.status ?? "") && !stuck)} className="h-8 border-indigo-500/40 text-indigo-700 dark:text-indigo-300">
          {working ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <RefreshCw className="w-4 h-4 mr-1" />}
          {draft ? "Draft again" : "Draft reply"}
        </Button>
      </div>

      {pauseReason && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-destructive">{pauseReason}</p>
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => act("resume", { action: "resume" }, "Buyer AI resumed")}>Resume after restoring access</Button>
        </div>
      )}
      {draft?.status === "failed" && draft.error && <p className="text-xs text-destructive">{draft.error}</p>}
      {draft?.status === "send_failed" && draft.error && <p className="text-xs text-destructive">{draft.error}</p>}

      {(draft?.reason || draft?.decision_reason || (draft?.body && !proposed)) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {(draft?.reason || draft?.decision_reason) && (
            <button type="button" aria-expanded={showWhy} onClick={() => setShowWhy(v => !v)} className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showWhy ? "rotate-180" : ""}`} />The AI's reasoning
            </button>
          )}
          {draft?.body && !proposed && (
            <button type="button" aria-expanded={showSent} onClick={() => setShowSent(v => !v)} className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showSent ? "rotate-180" : ""}`} />{draft.status === "sent" ? "The reply it sent" : "Its last reply"}
            </button>
          )}
        </div>
      )}
      {showWhy && (
        <div className="rounded-lg bg-card/70 border border-indigo-500/20 px-3 py-2 text-xs text-muted-foreground space-y-1 whitespace-pre-wrap">
          {draft?.reason && <p>{draft.reason}</p>}
          {draft?.decision_reason && <p>Staff reason: {draft.decision_reason}</p>}
        </div>
      )}
      {showSent && draft?.body && !proposed && <pre className="whitespace-pre-wrap text-sm text-foreground bg-card/70 border border-indigo-500/20 rounded-lg p-3 font-sans">{draft.body}</pre>}

      {proposed && count > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-muted-foreground">In this reply:</span>
          {draft.inventory_snapshot.map((x, i) => (
            <span key={x.listing_id ?? i} className="inline-flex items-center gap-1 rounded-full border border-indigo-500/25 bg-card py-0.5 pl-2.5 pr-1 text-[11px] text-foreground" title={[x.seller_name, x.our_total ? `ours ${x.our_total}` : "", x.readiness].filter(Boolean).join(" · ")}>
              {x.garden || "Garden not named"} · {x.spaces}
              {x.listing_id && (
                <button type="button" disabled={!!busy} aria-label={`Remove ${x.garden || "this plot"} from the reply`} title="Take this plot out and redraft"
                  onClick={() => act("exclude", { action: "exclude", draft_id: draft.id, listing_id: x.listing_id }, "Plot removed — email redrafted")}
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-50">
                  <X className="h-3 w-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {proposed && (
        <div className="rounded-xl border border-indigo-500/30 bg-card p-4 space-y-2.5">
          {draft.error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
              {draft.error.startsWith("Retry failed:") ? "The automatic retry could not send this reply. Review it below, then use Draft again or approve it manually." : "Automatic sending was blocked. Safe pre-send checks get one retry; otherwise review the reply below."}
              <span className="mt-1 block">{draft.error.replace(/^Retry failed: /, "")}</span>
            </p>
          )}
          <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300"><Mail className="w-3.5 h-3.5" />Reply email</div>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} className="min-h-[220px] text-sm leading-relaxed" />
          <div className="flex gap-2">
            <Button size="sm" onClick={() => act("approve", { action: "approve", draft_id: draft.id, subject, body }, "Reply sent")} disabled={!!busy || !subject.trim() || !body.trim()} className="bg-indigo-600 hover:bg-indigo-700 text-primary-foreground">
              {busy === "approve" ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4 mr-1" />Approve & send</>}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setDeclining((v) => !v)} disabled={!!busy}><X className="w-4 h-4 mr-1" />Decline</Button>
          </div>
          {declining && (
            <div className="space-y-2 rounded-lg border border-border p-2.5">
              <Textarea value={why} onChange={(e) => setWhy(e.target.value)} rows={2} placeholder="Why is this wrong? (e.g. they asked for a niche, not a burial plot)" className="text-sm" />
              <Button size="sm" variant="outline" onClick={reject} disabled={busy === "reject" || !why.trim()}>
                {busy === "reject" ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}Decline and tell the AI
              </Button>
            </div>
          )}
        </div>
      )}

    </section>
  );
}
