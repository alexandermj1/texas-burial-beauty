// The replies under one question: staff first, each with the conversation
// beneath it and a reply box that opens in place. Used by the forum feed and
// by each question's own page.
import { useState } from "react";
import { CornerDownRight } from "lucide-react";
import { Byline, Moderation, PostForm, StatusTag, type ForumStaff } from "@/components/forum/ForumParts";
import { threadAnswers, type ForumAnswer } from "@/lib/forum";

export const Prose = ({ text, lead, small }: { text: string; lead?: boolean | undefined; small?: boolean | undefined }) => (
  <div className={`space-y-4 leading-relaxed text-foreground/85 ${lead ? "text-lg md:text-xl md:leading-relaxed" : small ? "text-[0.9375rem]" : "text-base md:text-[1.0625rem]"}`}>
    {text.split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-line break-words">{p}</p>)}
  </div>
);

type Update = (change: (prev: ForumAnswer[]) => ForumAnswer[]) => void;

/** Adds a newly posted reply to the list when it is visible to this reader. */
export const addPosted = (update: Update, staff: ForumStaff) => (r: { status: string; answer?: ForumAnswer }) => {
  if (r.answer && (r.status === "published" || staff.isStaff)) update((prev) => [...prev, r.answer!]);
};

export const ThreadReplies = ({ questionId, answers, staff, update, limit, compact }: {
  questionId: string; answers: ForumAnswer[]; staff: ForumStaff; update: Update; limit?: number | undefined; compact?: boolean | undefined;
}) => {
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const threads = threadAnswers(answers.filter((a) => staff.isStaff || a.status === "published"));
  const shown = limit && !showAll ? threads.slice(0, limit) : threads;
  const more = threads.length - shown.length;
  const posted = addPosted(update, staff);
  const onPosted = (r: { status: string; answer?: ForumAnswer }) => { posted(r); if (r.status === "published") setReplyTo(null); };

  const Post = ({ a, nested }: { a: ForumAnswer; nested?: boolean }) => (
    <div id={`answer-${a.id}`} className={`scroll-mt-28 ${a.status !== "published" ? "opacity-75" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <Byline post={a} />
        <div className="flex flex-wrap items-center gap-4">
          <StatusTag status={a.status} />
          {staff.isStaff && <Moderation kind="answer" id={a.id} status={a.status} onChange={(status) => update((prev) => prev.map((x) => (x.id === a.id ? { ...x, status } : x)))} />}
        </div>
      </div>
      <div className={compact ? "mt-3 sm:pl-[3.25rem]" : "mt-4 sm:pl-[3.25rem]"}>
        <Prose text={a.body} small={nested || compact} />
        {a.status === "published" && (
          <button type="button" onClick={() => setReplyTo(replyTo === a.id ? null : a.id)} aria-expanded={replyTo === a.id}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-foreground/60 underline-offset-4 transition-colors hover:text-primary hover:underline">
            <CornerDownRight className="h-3.5 w-3.5" />Reply
          </button>
        )}
      </div>
    </div>
  );

  if (!threads.length) return null;
  return (
    <>
      <ol className={compact ? "space-y-6" : "divide-y divide-foreground/10"}>
        {shown.map(({ answer: a, replies }) => {
          const replying = replyTo === a.id || replies.some((r) => r.id === replyTo);
          return (
            <li key={a.id} className={compact
              ? (a.is_staff ? "rounded-xl bg-sage-light/50 p-4 sm:p-5" : "")
              : `py-8 ${a.is_staff ? "relative before:absolute before:-left-4 before:bottom-8 before:top-8 before:w-0.5 before:bg-primary sm:before:-left-6" : ""}`}>
              <Post a={a} />
              {(replies.length > 0 || replying) && (
                <div className={`ml-5 border-l border-foreground/15 pl-5 sm:pl-8 ${compact ? "mt-5 space-y-5" : "mt-7 space-y-7"}`}>
                  {replies.map((r) => <Post key={r.id} a={r} nested />)}
                  {replying && (
                    <div>
                      <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.3em] text-accent">Replying to {(replies.find((r) => r.id === replyTo) ?? a).author_name}</p>
                      <PostForm mode="answer" questionId={questionId} parentId={a.id} staff={staff} onPosted={onPosted} onCancel={() => setReplyTo(null)} autoFocus />
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {more > 0 && (
        <button type="button" onClick={() => setShowAll(true)} className="mt-6 text-sm font-semibold text-primary underline-offset-4 hover:underline">
          Show {more} more {more === 1 ? "reply" : "replies"}
        </button>
      )}
    </>
  );
};
