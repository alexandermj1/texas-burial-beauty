// Shared pieces of the Community Forum: who posted, staff marks, the posting
// form and the staff approve/hide controls.
import { useState } from "react";
import { BadgeCheck, Clock, EyeOff, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ANONYMOUS_NAME, FORUM_LIMITS, FORUM_TOPICS, forumDate, forumRequest, needsReview, type ForumAnswer, type ForumQuestion } from "@/lib/forum";

export type ForumStaff = { isStaff: boolean; name: string; title: string };

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "A";

export const Avatar = ({ name, staff, small }: { name: string; staff?: boolean; small?: boolean }) => (
  <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full font-body font-semibold ${small ? "h-7 w-7 text-[11px]" : "h-10 w-10 text-sm"} ${staff ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
    {initials(name)}
  </span>
);

export const StaffBadge = ({ title }: { title?: string | null }) => (
  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
    <BadgeCheck className="h-3.5 w-3.5" />{title || "Texas Cemetery Brokers"}
  </span>
);

export const StatusTag = ({ status }: { status: string }) =>
  status === "published" ? null : (
    <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-terracotta-light px-2.5 py-0.5 text-xs font-semibold text-foreground">
      {status === "pending" ? <Clock className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      {status === "pending" ? "Awaiting approval" : "Hidden"}
    </span>
  );

export const Byline = ({ post }: { post: Pick<ForumQuestion | ForumAnswer, "author_name" | "is_staff" | "staff_title" | "created_at"> }) => (
  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
    <Avatar name={post.author_name} staff={post.is_staff} />
    <div className="min-w-0">
      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
        {post.author_name}{post.is_staff && <StaffBadge title={post.staff_title} />}
      </p>
      <p className="text-xs text-muted-foreground"><time dateTime={post.created_at}>{forumDate(post.created_at)}</time></p>
    </div>
  </div>
);

/** Approve / hide controls, shown to signed-in staff only. */
export const Moderation = ({ kind, id, status, onChange }: { kind: "question" | "answer"; id: string; status: string; onChange: (status: string) => void }) => {
  const [busy, setBusy] = useState(false);
  const set = async (next: "published" | "hidden") => {
    setBusy(true);
    try { onChange((await forumRequest({ action: "moderate", kind, id, status: next })).status); } catch { /* left as it was */ }
    setBusy(false);
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "published" && <Button type="button" size="sm" disabled={busy} onClick={() => set("published")}>{status === "pending" ? "Approve" : "Show again"}</Button>}
      {status !== "hidden" && <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => set("hidden")}>Hide</Button>}
    </div>
  );
};

const FIELD = "mt-1.5 bg-background";
const LABEL = "block text-sm font-medium text-foreground";

/** The form for asking a question or answering one. Visitors need no account; staff post under their saved name. */
export const PostForm = ({ mode, questionId, staff, onPosted }: {
  mode: "ask" | "answer"; questionId?: string; staff: ForumStaff;
  onPosted: (result: { status: string; question?: ForumQuestion; answer?: ForumAnswer }) => void;
}) => {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [topic, setTopic] = useState("general");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [staffName, setStaffName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [held, setHeld] = useState(false);
  const ask = mode === "ask";
  const shownStaffName = staffName ?? staff.name;
  const willBeHeld = !staff.isStaff && needsReview(title, body, name);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); setHeld(false); setBusy(true);
    try {
      const result = await forumRequest({
        action: mode, questionId, title, body, topic, name, website,
        ...(staff.isStaff ? { staffName: shownStaffName } : {}),
      });
      setTitle(""); setBody(""); setHeld(result.status === "pending");
      onPosted(result);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {ask && (
        <div>
          <label htmlFor="forum-title" className={LABEL}>Your question</label>
          <Input id="forum-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={FORUM_LIMITS.titleMax} required
            placeholder="e.g. How long does it take to transfer a plot in Houston?" className={FIELD} />
        </div>
      )}
      <div>
        <label htmlFor={`forum-body-${mode}`} className={LABEL}>{ask ? <>Details <span className="font-normal text-muted-foreground">(optional)</span></> : staff.isStaff ? "Your reply" : "Your answer"}</label>
        <Textarea id={`forum-body-${mode}`} value={body} onChange={(e) => setBody(e.target.value)} maxLength={FORUM_LIMITS.bodyMax} rows={ask ? 4 : 5} required={!ask}
          placeholder={ask ? "The cemetery, the type of property and anything else that helps people answer." : "Share what you know. Please be kind and stick to your own experience."} className={FIELD} />
      </div>
      {ask && (
        <div>
          <label htmlFor="forum-topic" className={LABEL}>Topic</label>
          <select id="forum-topic" value={topic} onChange={(e) => setTopic(e.target.value)}
            className={`${FIELD} flex h-10 w-full rounded-md border border-input px-3 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`}>
            {FORUM_TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </div>
      )}
      {staff.isStaff ? (
        <div className="rounded-lg border border-primary/25 bg-primary/5 p-3">
          <label htmlFor={`forum-staff-${mode}`} className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
            <BadgeCheck className="h-4 w-4 text-primary" />Posting as staff, shown as
          </label>
          <Input id={`forum-staff-${mode}`} value={shownStaffName} onChange={(e) => setStaffName(e.target.value)} maxLength={FORUM_LIMITS.nameMax} className={FIELD} />
          <p className="mt-1.5 text-xs text-muted-foreground">{staff.title}. Your reply appears straight away and the name is remembered.</p>
        </div>
      ) : (
        <div>
          <label htmlFor={`forum-name-${mode}`} className={LABEL}>Name to show <span className="font-normal text-muted-foreground">(optional)</span></label>
          <Input id={`forum-name-${mode}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={FORUM_LIMITS.nameMax} placeholder={`First name or initials. Blank shows as ${ANONYMOUS_NAME}.`} className={FIELD} />
        </div>
      )}
      {/* Left empty by people; filled in by automated spam. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
      </div>
      {willBeHeld && <p className="text-sm text-muted-foreground">This includes a link, email or phone number, so our team will check it before it appears.</p>}
      {error && <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-foreground">{error}</p>}
      {held && <p role="status" className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm text-foreground">Thank you. Your post will appear once our team has checked it.</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="submit" disabled={busy}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
          {ask ? "Post question" : staff.isStaff ? "Post reply" : "Post answer"}
        </Button>
        {!staff.isStaff && <p className="text-xs text-muted-foreground">No account needed. Please leave out names, addresses and plot numbers.</p>}
      </div>
    </form>
  );
};
