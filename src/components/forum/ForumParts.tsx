// Shared pieces of the Community Forum: who posted, staff marks, the posting
// form and the staff approve/hide controls.
import { useEffect, useId, useState } from "react";
import { BadgeCheck, Clock, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ANONYMOUS_NAME, FORUM_LIMITS, FORUM_TOPICS, forumDate, forumRequest, needsReview, type ForumAnswer, type ForumQuestion } from "@/lib/forum";

export type ForumStaff = { isStaff: boolean; name: string; title: string };

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "A";

/** A monogram in the display face; staff are filled in the brand green. */
export const Avatar = ({ name, staff, small }: { name: string; staff?: boolean; small?: boolean }) => (
  <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full font-display leading-none ${small ? "h-7 w-7 text-xs" : "h-10 w-10 text-base"} ${staff ? "bg-primary text-primary-foreground" : "border border-foreground/15 bg-sand-light text-foreground/80"}`}>
    {initials(name)}
  </span>
);

export const StaffBadge = ({ title }: { title?: string | null }) => (
  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
    <BadgeCheck className="h-3.5 w-3.5" />{title || "Texas Cemetery Brokers"}
  </span>
);

export const StatusTag = ({ status }: { status: string }) =>
  status === "published" ? null : (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
      {status === "pending" ? <Clock className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      {status === "pending" ? "Awaiting approval" : "Hidden"}
    </span>
  );

export const Byline = ({ post }: { post: Pick<ForumQuestion | ForumAnswer, "author_name" | "is_staff" | "staff_title" | "created_at"> }) => (
  <div className="flex items-center gap-3">
    <Avatar name={post.author_name} staff={post.is_staff} />
    <div className="min-w-0">
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm font-semibold text-foreground">
        {post.author_name}{post.is_staff && <StaffBadge title={post.staff_title} />}
      </p>
      <p className="text-xs text-muted-foreground"><time dateTime={post.created_at}>{forumDate(post.created_at)}</time></p>
    </div>
  </div>
);

const TEXT_ACTION = "text-xs font-semibold uppercase tracking-[0.14em] underline-offset-4 transition-colors hover:underline disabled:opacity-50";

/** Approve / hide controls, shown to signed-in staff only. */
export const Moderation = ({ kind, id, status, onChange }: { kind: "question" | "answer"; id: string; status: string; onChange: (status: string) => void }) => {
  const [busy, setBusy] = useState(false);
  const set = async (next: "published" | "hidden") => {
    setBusy(true);
    try { onChange((await forumRequest({ action: "moderate", kind, id, status: next })).status); } catch { /* left as it was */ }
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-4">
      {status !== "published" && <button type="button" disabled={busy} onClick={() => set("published")} className={`${TEXT_ACTION} text-primary`}>{status === "pending" ? "Approve" : "Show again"}</button>}
      {status !== "hidden" && <button type="button" disabled={busy} onClick={() => set("hidden")} className={`${TEXT_ACTION} text-muted-foreground hover:text-foreground`}>Hide</button>}
    </div>
  );
};

const LABEL = "block text-[10px] font-bold uppercase tracking-[0.2em] text-foreground/60";
const LINE = "w-full border-0 border-b border-foreground/25 bg-transparent px-0 py-2 text-base text-foreground placeholder:text-foreground/35 transition-colors focus:border-primary focus:outline-hidden focus:ring-0 focus:shadow-[0_1px_0_0_hsl(var(--primary))]";
const BOX = "mt-2 w-full resize-y rounded-xl border border-foreground/15 bg-background px-4 py-3 text-base leading-relaxed text-foreground placeholder:text-foreground/35 transition-colors focus:border-primary focus:outline-hidden focus:ring-2 focus:ring-primary/15";
const STAFF_MARK_KEY = "forum-staff-mark";

/** The form for starting a thread or replying in one. Visitors need no account; staff choose whether their post carries the staff mark. */
export const PostForm = ({ mode, questionId, parentId, staff, onPosted, onCancel, autoFocus, compact }: {
  mode: "ask" | "answer"; questionId?: string; parentId?: string; staff: ForumStaff; autoFocus?: boolean; compact?: boolean; onCancel?: () => void;
  onPosted: (result: { status: string; question?: ForumQuestion; answer?: ForumAnswer }) => void;
}) => {
  const uid = useId();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [topic, setTopic] = useState("general");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [staffName, setStaffName] = useState<string | null>(null);
  const [markOn, setMarkOn] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [held, setHeld] = useState(false);
  const [opened, setOpened] = useState(false);
  const ask = mode === "ask";
  const asStaff = staff.isStaff && markOn;
  const shownStaffName = staffName ?? staff.name;
  const willBeHeld = !staff.isStaff && needsReview(title, body, name);

  useEffect(() => {
    try { if (localStorage.getItem(STAFF_MARK_KEY) === "off") setMarkOn(false); } catch { /* keeps the default */ }
  }, []);
  const setMark = (on: boolean) => {
    setMarkOn(on);
    try { localStorage.setItem(STAFF_MARK_KEY, on ? "on" : "off"); } catch { /* not remembered */ }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setHeld(false); setBusy(true);
    try {
      const result = await forumRequest({
        action: mode, questionId, parentId, title, body, topic, name, website,
        ...(staff.isStaff ? { asStaff, ...(asStaff ? { staffName: shownStaffName } : {}) } : {}),
      });
      setTitle(""); setBody(""); setHeld(result.status === "pending"); setOpened(false);
      onPosted(result);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };

  const identity = (
    <div className="space-y-4">
      {staff.isStaff && (
        <label htmlFor={`${uid}-mark`} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-primary/25 bg-sage-light/60 px-4 py-3">
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground"><BadgeCheck className="h-4 w-4 text-primary" />Post as staff</span>
            <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{asStaff ? `Shown with the ${staff.title} mark.` : "Off: shown like any member, with no staff mark."}</span>
          </span>
          <Switch id={`${uid}-mark`} checked={asStaff} onCheckedChange={setMark} />
        </label>
      )}
      {asStaff ? (
        <div>
          <label htmlFor={`${uid}-staff`} className={LABEL}>Your name on the forum</label>
          <input id={`${uid}-staff`} value={shownStaffName} onChange={(e) => setStaffName(e.target.value)} maxLength={FORUM_LIMITS.nameMax} className={LINE} />
        </div>
      ) : (
        <div>
          <label htmlFor={`${uid}-name`} className={LABEL}>Name to show <span className="font-medium normal-case tracking-normal text-foreground/45">optional, blank shows as {ANONYMOUS_NAME}</span></label>
          <input id={`${uid}-name`} value={name} onChange={(e) => setName(e.target.value)} maxLength={FORUM_LIMITS.nameMax} placeholder="First name or initials" className={LINE} />
        </div>
      )}
    </div>
  );

  const notices = (
    <>
      {willBeHeld && <p className="text-sm leading-relaxed text-muted-foreground">This includes a link, email or phone number, so our team will check it before it appears.</p>}
      {error && <p role="alert" className="border-l-2 border-destructive pl-3 text-sm text-foreground">{error}</p>}
      {held && <p role="status" className="border-l-2 border-primary pl-3 text-sm text-foreground">Thank you. Your post will appear once our team has checked it.</p>}
    </>
  );

  const send = (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <Button type="submit" size="lg" disabled={busy} className="h-12 rounded-full px-7">
        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {ask ? "Post to the forum" : "Post reply"}
      </Button>
      {onCancel && <button type="button" onClick={onCancel} className={`${TEXT_ACTION} text-muted-foreground hover:text-foreground`}>Cancel</button>}
      {!staff.isStaff && !onCancel && <p className="text-xs text-muted-foreground">No account or email needed.</p>}
    </div>
  );

  /* Left empty by people; filled in by automated spam. */
  const trap = (
    <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
      <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
    </div>
  );

  if (!ask) {
    // In the feed the reply box is one line until someone clicks into it.
    const openReply = !compact || opened || !!body;
    return (
      <form onSubmit={submit} className="relative space-y-5" noValidate>
        <div>
          <label htmlFor={`${uid}-body`} className={compact ? "sr-only" : LABEL}>Your reply</label>
          <textarea id={`${uid}-body`} value={body} onChange={(e) => setBody(e.target.value)} onFocus={() => setOpened(true)} maxLength={FORUM_LIMITS.bodyMax}
            rows={openReply ? (parentId || compact ? 3 : 5) : 1} required autoFocus={autoFocus}
            placeholder={compact ? "Write a reply…" : "Share what you know, or ask a follow-up."} className={`${BOX} ${compact ? "!mt-0" : ""} ${openReply ? "" : "resize-none"}`} />
        </div>
        {openReply && identity}
        {trap}
        {notices}
        {openReply && send}
      </form>
    );
  }

  // Starting a thread is one line until someone begins typing; the rest then opens beneath it.
  const open = opened || !!title || !!body;
  return (
    <form onSubmit={submit} className="relative" noValidate>
      <label htmlFor="forum-title" className="sr-only">Your question</label>
      <div className="flex items-center gap-3">
        <input id="forum-title" value={title} onChange={(e) => setTitle(e.target.value)} onFocus={() => setOpened(true)} maxLength={FORUM_LIMITS.titleMax} required
          placeholder="Ask a question…" className="min-w-0 flex-1 border-0 bg-transparent p-0 font-display text-xl text-foreground placeholder:text-foreground/40 focus:outline-hidden focus:ring-0 sm:text-2xl" />
        {!open && <Button type="button" onClick={() => document.getElementById("forum-title")?.focus()} className="h-11 shrink-0 rounded-full px-6">Ask</Button>}
      </div>
      {open && (
        <div className="mt-5 space-y-6 border-t border-foreground/10 pt-6">
          <div>
            <label htmlFor={`${uid}-body`} className={LABEL}>Details <span className="font-medium normal-case tracking-normal text-foreground/45">optional</span></label>
            <textarea id={`${uid}-body`} value={body} onChange={(e) => setBody(e.target.value)} maxLength={FORUM_LIMITS.bodyMax} rows={3}
              placeholder="The city or cemetery, the type of property and anything else that helps people answer." className={BOX} />
          </div>
          <fieldset>
            <legend className={LABEL}>Topic</legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {FORUM_TOPICS.map((t) => (
                <label key={t.id} className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40 ${topic === t.id ? "border-primary bg-primary text-primary-foreground" : "border-foreground/15 text-foreground/75 hover:border-foreground/40 hover:text-foreground"}`}>
                  <input type="radio" name={`${uid}-topic`} value={t.id} checked={topic === t.id} onChange={() => setTopic(t.id)} className="sr-only" />{t.label}
                </label>
              ))}
            </div>
          </fieldset>
          {identity}
          {notices}
          {send}
        </div>
      )}
      {trap}
      {!open && held && <div className="mt-4">{notices}</div>}
    </form>
  );
};
