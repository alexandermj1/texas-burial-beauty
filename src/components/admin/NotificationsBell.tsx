import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, ArrowRight, Check, Reply } from "lucide-react";

import { useNavigate } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import BroadcastDialog from "./BroadcastDialog";

interface Notif {
  id: string;
  title: string;
  body: string | null;
  link_url: string | null;
  read_at: string | null;
  created_at: string;
  sender_id: string | null;
  source_type: string | null;
}

const formatWhen = (iso: string) => {
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};

const canReply = (n: Notif) =>
  !!n.sender_id && (n.source_type === "direct_message" || n.source_type === "broadcast");

/** Same event queued twice (e.g. a seller finishing the form twice) shows once. */
const ackKey = (n: Notif) => `${n.source_type ?? ""}|${n.title}|${n.body ?? ""}`;
const dedupe = (list: Notif[]) => {
  const seen = new Set<string>();
  return list.filter(n => {
    const k = ackKey(n);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};


const NotificationsBell = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState<Notif[]>([]);
  const [pendingAck, setPendingAck] = useState<Notif[]>([]);
  const [replyTo, setReplyTo] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("user_notifications" as any)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20);
      if (!cancelled && data) {
        setNotes(data as any);
        // Queue any existing unread notifications for acknowledgment, collapsing
        // repeats of the same event so one Acknowledge clears them all.
        const unread = (data as any as Notif[]).filter(n => !n.read_at);
        if (unread.length > 0) setPendingAck(dedupe(unread.slice().reverse()));
      }
    })();

    const channel = supabase.channel(`notif:${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "user_notifications", filter: `user_id=eq.${user.id}` }, (p) => {
        const newNote = p.new as Notif;
        setNotes(prev => [newNote, ...prev].slice(0, 20));
        setPendingAck(prev => dedupe([...prev, newNote]));
        try { new Audio("data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=").play().catch(() => {}); } catch {}
      })

      .subscribe();

    return () => { cancelled = true; supabase.removeChannel(channel); };
  }, [user]);


  const unread = notes.filter(n => !n.read_at).length;

  const markAllRead = async () => {
    if (!user || unread === 0) return;
    const ids = notes.filter(n => !n.read_at).map(n => n.id);
    setNotes(prev => prev.map(n => n.read_at ? n : { ...n, read_at: new Date().toISOString() }));
    await supabase.from("user_notifications" as any).update({ read_at: new Date().toISOString() }).in("id", ids);
  };

  if (!user) return null;

  const currentAck = pendingAck[0];

  const acknowledgeCurrent = async (opts?: { follow?: boolean }) => {
    if (!currentAck) return;
    const key = ackKey(currentAck);
    const link = currentAck.link_url;
    const now = new Date().toISOString();
    // Clear every unread copy of this same event, not just the one on screen.
    const ids = notes.filter(n => !n.read_at && ackKey(n) === key).map(n => n.id);
    if (!ids.includes(currentAck.id)) ids.push(currentAck.id);
    setPendingAck(prev => prev.filter(n => ackKey(n) !== key));
    setNotes(prev => prev.map(n => ids.includes(n.id) && !n.read_at ? { ...n, read_at: now } : n));
    await supabase.from("user_notifications" as any).update({ read_at: now }).in("id", ids);
    if (opts?.follow && link) {
      navigate(link);
      setTimeout(() => window.dispatchEvent(new PopStateEvent("popstate")), 0);
    }
  };


  const startReply = (n: Notif) => {
    if (!n.sender_id) return;
    setReplyTo(n.sender_id);
    setOpen(false);
    if (currentAck?.id === n.id) acknowledgeCurrent();
  };

  const goToLink = (n: Notif) => {
    setOpen(false);
    if (n.link_url) {
      navigate(n.link_url);
      setTimeout(() => window.dispatchEvent(new PopStateEvent("popstate")), 0);
    }
  };

  return (
    <div className="relative">

      <button
        onClick={() => { setOpen(o => !o); if (!open) markAllRead(); }}
        className="relative inline-flex items-center justify-center w-10 h-10 rounded-full border border-border text-muted-foreground hover:text-foreground"
        title="Notifications"
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-semibold flex items-center justify-center">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-12 w-80 max-h-[60vh] overflow-auto bg-card border border-border rounded-lg shadow-lg z-50">
            <div className="px-3 py-2 border-b border-border flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground">Notifications</p>
              <span className="text-[10px] text-muted-foreground">{notes.length} recent</span>
            </div>
            {notes.length === 0 ? (
              <p className="text-xs text-muted-foreground italic p-4 text-center">No notifications yet.</p>
            ) : (
              <ul>
                {notes.map(n => (
                  <li
                    key={n.id}
                    className={`px-3 py-2.5 border-b border-border/50 hover:bg-muted/50 ${!n.read_at ? "bg-primary/5" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`min-w-0 flex-1 ${n.link_url ? "cursor-pointer" : ""}`}
                        onClick={() => n.link_url && goToLink(n)}
                      >
                        <p className="text-xs font-medium text-foreground">{n.title}</p>
                        {n.body && <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">{n.body}</p>}
                        <p className="text-[10px] text-muted-foreground mt-1">{formatWhen(n.created_at)}</p>
                      </div>
                      {canReply(n) && (
                        <button
                          type="button"
                          onClick={() => startReply(n)}
                          className="shrink-0 inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                          title="Reply to sender"
                        >
                          <Reply className="w-3 h-3" /> Reply
                        </button>
                      )}
                    </div>
                    {n.link_url?.includes("submission=") && (
                      <button
                        type="button"
                        onClick={() => goToLink(n)}
                        className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                      >
                        Open submission <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
      {currentAck && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[9999] bg-foreground/40 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-card rounded-2xl shadow-[0_25px_80px_-20px_hsl(var(--foreground)/0.35)] overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-4 duration-300 border border-border/60">
            <div className="h-1 w-full bg-gradient-to-r from-primary via-primary/70 to-accent" />
            <div className="px-7 pt-7 pb-2 flex items-start gap-4">
              <div className="shrink-0 w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center ring-4 ring-primary/5">
                <Bell className="w-5 h-5 text-primary" strokeWidth={2.25} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-medium">
                  New notification{pendingAck.length > 1 ? ` · ${pendingAck.length - 1} more queued` : ""}
                </p>
                <h2 className="mt-1.5 text-xl font-serif text-foreground leading-snug">
                  {currentAck.title}
                </h2>
              </div>
            </div>
            {currentAck.body && (
              <div className="px-7 pt-3">
                <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">
                  {currentAck.body}
                </p>
              </div>
            )}
            <div className="px-7 pt-4 pb-6">
              <p className="text-[11px] text-muted-foreground">{formatWhen(currentAck.created_at)}</p>
            </div>
            <div className="px-7 py-4 border-t border-border/60 bg-muted/30 flex items-center justify-end gap-2.5">
              {canReply(currentAck) && (
                <button
                  onClick={() => startReply(currentAck)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium tracking-wide border border-border bg-background hover:bg-muted text-foreground transition-colors"
                >
                  <Reply className="w-3.5 h-3.5" />
                  Reply
                </button>
              )}
              {currentAck.link_url && (
                <button
                  onClick={() => acknowledgeCurrent({ follow: true })}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium tracking-wide border border-border bg-background hover:bg-muted text-foreground transition-colors"
                >
                  {currentAck.link_url.includes("submission=") ? "Open submission" : "Open & acknowledge"}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={() => acknowledgeCurrent()}
                autoFocus
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold tracking-wide bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                Acknowledge
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      <BroadcastDialog
        open={replyTo !== null}
        onClose={() => setReplyTo(null)}
        prefillTo={replyTo}
      />
    </div>
  );

};

export default NotificationsBell;
