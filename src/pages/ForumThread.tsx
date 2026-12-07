import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BadgeCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo, { SITE_URL } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Byline, Moderation, PostForm, StatusTag } from "@/components/forum/ForumParts";
import { useForumStaff } from "@/hooks/useForumStaff";
import {
  FORUM_NAME, FORUM_PATH, FORUM_SNAPSHOT_ID, answersLabel, excerpt, fetchQuestions, fetchThread, forumSnapshot, isBuildRender, orderAnswers, topicLabel,
  type ForumAnswer, type ForumQuestion,
} from "@/lib/forum";

const Prose = ({ text }: { text: string }) => (
  <div className="space-y-4 text-base leading-relaxed text-foreground/85 md:text-[1.0625rem]">
    {text.split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-line break-words">{p}</p>)}
  </div>
);

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-screen flex-col bg-background [&>footer]:mt-auto">
    <Navbar forceScrolled />
    <main className="container mx-auto max-w-[1240px] px-6 pb-14 pt-24 md:pb-20 md:pt-28">{children}</main>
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
  const live = orderAnswers(answers.filter((a) => a.status === "published"));
  const visible = orderAnswers(answers.filter((a) => staff.isStaff || a.status === "published"));
  const author = (p: { author_name: string; is_staff: boolean }) =>
    p.is_staff ? { "@type": "Person", name: p.author_name, worksFor: { "@type": "Organization", name: "Texas Cemetery Brokers", url: SITE_URL } } : { "@type": "Person", name: p.author_name };
  const toAnswer = (a: ForumAnswer) => ({ "@type": "Answer", text: a.body, datePublished: a.created_at, url: `${url}#answer-${a.id}`, author: author(a) });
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
  };

  return (
    <Shell>
      <Seo title={`${question.title} | ${FORUM_NAME}`} description={description} path={`${FORUM_PATH}/${question.slug}`} type="article" jsonLd={jsonLd} noindex={question.status !== "published"} />
      {isBuildRender && <script id={FORUM_SNAPSHOT_ID} type="application/json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ questions: [question, ...related], answers: { [question.id]: answers } }).replace(/</g, "\\u003c") }} />}

      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link to={FORUM_PATH} className="inline-flex items-center gap-1.5 font-medium text-foreground/80 hover:text-primary"><ArrowLeft className="h-3.5 w-3.5" />{FORUM_NAME}</Link>
        <span aria-hidden>/</span>
        <Link to={`${FORUM_PATH}?topic=${question.topic}`} className="hover:text-primary">{topicLabel(question.topic)}</Link>
      </nav>

      <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16">
        <div className="min-w-0">
          <article>
            <div className="flex flex-wrap items-center gap-2"><StatusTag status={question.status} /></div>
            <h1 className="mt-2 font-display text-3xl leading-[1.12] text-foreground sm:text-4xl md:text-5xl">{question.title}</h1>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <Byline post={question} />
              {staff.isStaff && <Moderation kind="question" id={question.id} status={question.status} onChange={(status) => setQuestion({ ...question, status })} />}
            </div>
            {question.body && <div className="mt-6"><Prose text={question.body} /></div>}
          </article>

          {staff.isStaff && (
            <section aria-labelledby="staff-reply" className="relative mt-10 rounded-3xl border border-primary/30 bg-sage-light p-6 md:p-7">
              <h2 id="staff-reply" className="flex items-center gap-2 font-display text-2xl text-foreground"><BadgeCheck className="h-5 w-5 text-primary" />Reply as {staff.name}</h2>
              <div className="mt-4"><PostForm mode="answer" questionId={question.id} staff={staff} onPosted={onPosted} /></div>
            </section>
          )}

          <section aria-labelledby="answers" className="mt-12">
            <h2 id="answers" className="border-b border-foreground/20 pb-3 font-display text-2xl text-foreground">{answersLabel(live.length)}</h2>
            {visible.length ? (
              <ol className="divide-y divide-border">
                {visible.map((a) => (
                  <li key={a.id} id={`answer-${a.id}`} className={`scroll-mt-28 py-7 ${a.is_staff ? "-mx-4 my-4 rounded-2xl border border-primary/20 bg-sage-light px-4 sm:-mx-6 sm:px-6" : ""} ${a.status !== "published" ? "opacity-80" : ""}`}>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <Byline post={a} />
                      <div className="flex flex-wrap items-center gap-3">
                        <StatusTag status={a.status} />
                        {staff.isStaff && <Moderation kind="answer" id={a.id} status={a.status} onChange={(status) => setAnswerStatus(a.id, status)} />}
                      </div>
                    </div>
                    <div className="mt-4"><Prose text={a.body} /></div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="py-8 text-foreground/70">No answers yet. If you know, please share below.</p>
            )}
          </section>

          {!staff.isStaff && (
            <section aria-labelledby="add-answer" className="relative mt-8 rounded-3xl border border-border bg-card p-6 md:p-7">
              <h2 id="add-answer" className="font-display text-2xl text-foreground">Add your answer</h2>
              <div className="mt-4"><PostForm mode="answer" questionId={question.id} staff={staff} onPosted={onPosted} /></div>
            </section>
          )}
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">Answers from visitors are their own views and are not advice from Texas Cemetery Brokers. Replies from our team are marked.</p>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-3xl border border-border bg-card p-6">
            <h2 className="font-display text-xl text-foreground">Have a question of your own?</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Ask it on the forum, or have a broker value your plot privately at no cost.</p>
            <div className="mt-5 flex flex-col gap-2.5">
              <Button asChild className="rounded-full"><Link to={`${FORUM_PATH}#ask`}>Ask a question <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
              <Button asChild variant="outline" className="rounded-full"><Link to="/sell">Request a free valuation</Link></Button>
            </div>
          </section>
          {related.length > 0 && (
            <section>
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">More questions</h2>
              <ul className="mt-3 divide-y divide-border border-y border-border">
                {related.map((q) => (
                  <li key={q.id}><Link to={`${FORUM_PATH}/${q.slug}`} className="block py-3.5 text-sm leading-snug text-foreground/85 hover:text-primary">{q.title}<span className="mt-1 block text-xs text-muted-foreground">{answersLabel(q.answer_count)}</span></Link></li>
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
