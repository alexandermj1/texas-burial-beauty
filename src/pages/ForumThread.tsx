import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CornerDownRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo, { SITE_URL } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Byline, Moderation, PostForm, StatusTag } from "@/components/forum/ForumParts";
import { useForumStaff } from "@/hooks/useForumStaff";
import {
  FORUM_NAME, FORUM_PATH, FORUM_SNAPSHOT_ID, answersLabel, excerpt, fetchQuestions, fetchThread, forumSnapshot, isBuildRender, threadAnswers, topicLabel,
  type ForumAnswer, type ForumQuestion,
} from "@/lib/forum";

const Prose = ({ text, lead, small }: { text: string; lead?: boolean; small?: boolean }) => (
  <div className={`space-y-4 leading-relaxed text-foreground/85 ${lead ? "text-lg md:text-xl md:leading-relaxed" : small ? "text-[0.9375rem]" : "text-base md:text-[1.0625rem]"}`}>
    {text.split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-line break-words">{p}</p>)}
  </div>
);

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-screen flex-col bg-background [&>footer]:mt-auto">
    <Navbar forceScrolled />
    <main className="container mx-auto max-w-[1280px] px-6 pb-16 pt-24 md:pb-24 md:pt-32">{children}</main>
    <Footer />
  </div>
);

const ForumThread = () => {
  const { slug = "" } = useParams();
  const staff = useForumStaff();
  const snap = forumSnapshot();
  const built = snap?.questions.find((q) => q.slug === slug) ?? null;
  const [question, setQuestion] = useState<ForumQuestion | null>(built);
  const [answers, setAnswers] = useState<ForumAnswer[]>(built ? snap?.answers[built.id] ?? [] : []);
  const [state, setState] = useState<"loading" | "ready" | "missing">(built ? "ready" : "loading");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [related, setRelated] = useState<ForumQuestion[]>(snap?.questions.filter((q) => q.slug !== slug).slice(0, 5) ?? []);

  useEffect(() => {
    let cancelled = false;
    fetchThread(slug).then((t) => {
      if (cancelled) return;
      if (!t) return setState("missing");
      setQuestion(t.question); setAnswers(t.answers); setState("ready");
    }).catch(() => !cancelled && setState((s) => (s === "ready" ? s : "missing")));
    fetchQuestions().then((rows) => !cancelled && setRelated(rows.filter((q) => q.slug !== slug && q.status === "published").slice(0, 5))).catch(() => undefined);
    return () => { cancelled = true; };
  }, [slug, staff.isStaff]);

  if (state !== "ready" || !question) {
    return (
      <Shell>
        <Seo title={`${FORUM_NAME} | Texas Cemetery Brokers`} description="A question on the Texas Cemetery Brokers community forum." path={`${FORUM_PATH}/${slug}`} noindex={state === "missing"} />
        {state === "loading" ? (
          <div className="max-w-3xl space-y-4" aria-busy="true"><span className="block h-4 w-40 animate-pulse rounded bg-muted" /><span className="block h-10 w-full animate-pulse rounded bg-muted" /><span className="block h-24 w-full animate-pulse rounded bg-muted" /></div>
        ) : (
          <div className="max-w-xl py-10">
            <h1 className="font-display text-4xl text-foreground">This question is not available</h1>
            <p className="mt-4 text-foreground/75">It may have been removed, or the address may be wrong.</p>
            <Button asChild className="mt-6 rounded-full"><Link to={FORUM_PATH}><ArrowLeft className="mr-2 h-4 w-4" />Back to the {FORUM_NAME}</Link></Button>
          </div>
        )}
      </Shell>
    );
  }

  const url = `${SITE_URL}${FORUM_PATH}/${question.slug}`;
  const liveThreads = threadAnswers(answers.filter((a) => a.status === "published"));
  const live = liveThreads.map((t) => t.answer);
  const liveCount = liveThreads.reduce((n, t) => n + 1 + t.replies.length, 0);
  const threads = threadAnswers(answers.filter((a) => staff.isStaff || a.status === "published"));
  const author = (p: { author_name: string; is_staff: boolean }) =>
    p.is_staff ? { "@type": "Person", name: p.author_name, worksFor: { "@type": "Organization", name: "Texas Cemetery Brokers", url: SITE_URL } } : { "@type": "Person", name: p.author_name };
  const toAnswer = (a: ForumAnswer) => {
    const comments = liveThreads.find((t) => t.answer.id === a.id)?.replies ?? [];
    return {
      "@type": "Answer", text: a.body, datePublished: a.created_at, url: `${url}#answer-${a.id}`, author: author(a),
      ...(comments.length ? { comment: comments.map((c) => ({ "@type": "Comment", text: c.body, datePublished: c.created_at, url: `${url}#answer-${c.id}`, author: author(c) })) } : {}),
    };
  };
  const staffAnswer = live.find((a) => a.is_staff);
  const jsonLd = [
    {
      "@context": "https://schema.org", "@type": "QAPage",
      mainEntity: {
        "@type": "Question", name: question.title, text: question.body || question.title, answerCount: live.length, datePublished: question.created_at, url, author: author(question),
        ...(staffAnswer ? { acceptedAnswer: toAnswer(staffAnswer) } : {}),
        ...(live.some((a) => a !== staffAnswer) ? { suggestedAnswer: live.filter((a) => a !== staffAnswer).map(toAnswer) } : {}),
      },
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: FORUM_NAME, item: `${SITE_URL}${FORUM_PATH}` },
        { "@type": "ListItem", position: 3, name: question.title, item: url },
      ],
    },
  ];
  const description = excerpt(staffAnswer?.body || question.body || `${question.title} Asked on the Texas Cemetery Brokers community forum.`, 158);
  const setAnswerStatus = (id: string, status: string) => setAnswers((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  const onPosted = (r: { status: string; answer?: ForumAnswer }) => {
    if (r.answer && (r.status === "published" || staff.isStaff)) setAnswers((prev) => [...prev, r.answer!]);
    if (r.status === "published") setReplyTo(null);
  };
  const EYEBROW = "text-[10px] font-bold uppercase tracking-[0.3em]";
  const Post = ({ a, nested }: { a: ForumAnswer; nested?: boolean }) => (
    <div id={`answer-${a.id}`} className={`scroll-mt-28 ${a.status !== "published" ? "opacity-75" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <Byline post={a} />
        <div className="flex flex-wrap items-center gap-4">
          <StatusTag status={a.status} />
          {staff.isStaff && <Moderation kind="answer" id={a.id} status={a.status} onChange={(status) => setAnswerStatus(a.id, status)} />}
        </div>
      </div>
      <div className="mt-4 sm:pl-[3.25rem]">
        <Prose text={a.body} small={nested} />
        {a.status === "published" && (
          <button type="button" onClick={() => setReplyTo(replyTo === a.id ? null : a.id)} aria-expanded={replyTo === a.id}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-foreground/60 underline-offset-4 transition-colors hover:text-primary hover:underline">
            <CornerDownRight className="h-3.5 w-3.5" />Reply
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Shell>
      <Seo title={`${question.title} | ${FORUM_NAME}`} description={description} path={`${FORUM_PATH}/${question.slug}`} type="article" jsonLd={jsonLd} noindex={question.status !== "published"} />
      {isBuildRender && <script id={FORUM_SNAPSHOT_ID} type="application/json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ questions: [question, ...related], answers: { [question.id]: answers } }).replace(/</g, "\\u003c") }} />}

      <nav aria-label="Breadcrumb" className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${EYEBROW} text-foreground/55`}>
        <Link to={FORUM_PATH} className="inline-flex items-center gap-1.5 transition-colors hover:text-primary"><ArrowLeft className="h-3.5 w-3.5" />{FORUM_NAME}</Link>
        <span aria-hidden className="text-foreground/30">/</span>
        <Link to={`${FORUM_PATH}?topic=${question.topic}`} className="text-accent transition-colors hover:text-primary">{topicLabel(question.topic)}</Link>
      </nav>

      <div className="mt-8 grid gap-14 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-20">
        <div className="min-w-0">
          <article>
            {question.status !== "published" && <div className="mb-3"><StatusTag status={question.status} /></div>}
            <h1 className="font-display text-4xl leading-[1.05] text-foreground sm:text-5xl md:text-6xl">{question.title}</h1>
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-foreground/15 py-4">
              <Byline post={question} />
              {staff.isStaff && <Moderation kind="question" id={question.id} status={question.status} onChange={(status) => setQuestion({ ...question, status })} />}
            </div>
            {question.body && <div className="mt-8 max-w-3xl"><Prose text={question.body} lead /></div>}
          </article>

          <section aria-labelledby="answers" className="mt-14 md:mt-20">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-foreground pb-4">
              <h2 id="answers" className="font-display text-3xl text-foreground md:text-4xl">{liveCount ? answersLabel(liveCount) : "No replies yet"}</h2>
              <a href="#add-reply" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">Add your reply</a>
            </div>
            {threads.length ? (
              <ol className="divide-y divide-foreground/10">
                {threads.map(({ answer: a, replies }) => (
                  <li key={a.id} className={`py-8 ${a.is_staff ? "relative before:absolute before:-left-4 before:bottom-8 before:top-8 before:w-0.5 before:bg-primary sm:before:-left-6" : ""}`}>
                    <Post a={a} />
                    {(replies.length > 0 || replyTo === a.id || replies.some((r) => r.id === replyTo)) && (
                      <div className="ml-5 mt-7 space-y-7 border-l border-foreground/15 pl-5 sm:pl-8">
                        {replies.map((r) => <Post key={r.id} a={r} nested />)}
                        {(replyTo === a.id || replies.some((r) => r.id === replyTo)) && (
                          <div>
                            <p className={`${EYEBROW} mb-4 text-accent`}>Replying to {(replies.find((r) => r.id === replyTo) ?? a).author_name}</p>
                            <PostForm mode="answer" questionId={question.id} parentId={a.id} staff={staff} onPosted={onPosted} onCancel={() => setReplyTo(null)} autoFocus />
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="border-b border-foreground/10 py-10 font-display text-2xl text-foreground/70">Nobody has replied yet. <span className="italic text-primary">If you know, please share.</span></p>
            )}
          </section>

          <section id="add-reply" aria-labelledby="add-reply-title" className="mt-12 scroll-mt-28 rounded-[1.75rem] border border-foreground/10 bg-background p-6 shadow-[0_40px_90px_-60px_hsl(var(--foreground)/0.55)] sm:p-9">
            <h2 id="add-reply-title" className="font-display text-3xl text-foreground">Add your reply</h2>
            <p className="mb-7 mt-1.5 text-sm text-muted-foreground">Answer the question, or ask a follow-up. To respond to one person, use Reply under their post.</p>
            <PostForm mode="answer" questionId={question.id} staff={staff} onPosted={onPosted} />
          </section>
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">Posts from visitors are their own views and are not advice from Texas Cemetery Brokers. Replies from our team are marked.</p>
        </div>

        <aside className="space-y-10 lg:sticky lg:top-28 lg:self-start">
          <section className="border-t border-foreground pt-5">
            <p className={`${EYEBROW} text-accent`}>Your turn</p>
            <h2 className="mt-3 font-display text-2xl leading-tight text-foreground">Have a question of your own?</h2>
            <p className="mt-2 text-sm leading-relaxed text-foreground/70">Start a thread on the forum, or have a broker value your plot privately at no cost.</p>
            <div className="mt-5 flex flex-col gap-2.5">
              <Button asChild className="h-11 rounded-full"><Link to={`${FORUM_PATH}#ask`}>Start a thread <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
              <Button asChild variant="outline" className="h-11 rounded-full"><Link to="/sell">Request a free valuation</Link></Button>
            </div>
          </section>
          {related.length > 0 && (
            <section className="border-t border-foreground pt-5">
              <h2 className={`${EYEBROW} text-accent`}>More threads</h2>
              <ul className="mt-2 divide-y divide-foreground/10">
                {related.map((q) => (
                  <li key={q.id}><Link to={`${FORUM_PATH}/${q.slug}`} className="block py-4 font-display text-lg leading-snug text-foreground transition-colors hover:text-primary">{q.title}<span className="mt-1.5 block font-body text-xs text-muted-foreground">{answersLabel(q.answer_count)}</span></Link></li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </Shell>
  );
};

export default ForumThread;
