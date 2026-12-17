import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "@/lib/router-compat";
import { BadgeCheck, Search } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo, { SITE_URL } from "@/components/Seo";
import { Byline, Moderation, PostForm, StatusTag } from "@/components/forum/ForumParts";
import { Prose, ThreadReplies, addPosted } from "@/components/forum/ThreadReplies";
import { useForumStaff } from "@/hooks/useForumStaff";
import palmFan from "@/assets/flowers/palm-fan-clean.png.asset.json";
import {
  FORUM_NAME, FORUM_PATH, FORUM_SEO, FORUM_SNAPSHOT_ID, FORUM_TOPICS, answersLabel, fetchAnswers, fetchPendingAnswers, fetchQuestions, forumSnapshot,
  isBuildRender, topicLabel, type ForumAnswer, type ForumQuestion,
} from "@/lib/forum";

type View = "latest" | "unanswered" | "pending" | "hidden";
type Answers = Record<string, ForumAnswer[]>;

const EYEBROW = "text-[10px] font-bold uppercase tracking-[0.3em]";
const WIDTH = "container mx-auto max-w-[820px] px-5 sm:px-6";

const CommunityForum = () => {
  const staff = useForumStaff();
  const [params, setParams] = useSearchParams();
  const [questions, setQuestions] = useState<ForumQuestion[] | null>(forumSnapshot()?.questions ?? null);
  const [answers, setAnswers] = useState<Answers>(forumSnapshot()?.answers ?? {});
  const [failed, setFailed] = useState(false);
  const [pendingAnswers, setPendingAnswers] = useState<{ id: string; slug: string; title: string }[]>([]);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("latest");
  const topic = FORUM_TOPICS.some((t) => t.id === params.get("topic")) ? params.get("topic")! : "all";

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchQuestions(), fetchAnswers()])
      .then(([rows, replies]) => { if (!cancelled) { setQuestions(rows); setAnswers(replies); } })
      .catch(() => !cancelled && setFailed(true));
    if (staff.isStaff) fetchPendingAnswers().then((rows) => !cancelled && setPendingAnswers(rows));
    return () => { cancelled = true; };
  }, [staff.isStaff]);

  const all = questions ?? [];
  const live = all.filter((q) => q.status === "published");
  const pendingCount = all.filter((q) => q.status === "pending").length;
  const liveReplies = (q: ForumQuestion) => (answers[q.id] ?? []).filter((a) => a.status === "published");
  const shown = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((q) => {
      if (view === "pending" || view === "hidden") { if (q.status !== view) return false; }
      else if (q.status === "hidden") return false;
      const replies = (answers[q.id] ?? []).filter((a) => a.status === "published");
      if (view === "unanswered" && replies.length > 0) return false;
      if (topic !== "all" && q.topic !== topic) return false;
      const text = `${q.title} ${q.body} ${replies.map((a) => a.body).join(" ")}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [all, answers, search, view, topic]);

  const jsonLd = [
    {
      "@context": "https://schema.org", "@type": "CollectionPage", name: `${FORUM_NAME} | Texas Cemetery Brokers`, url: `${SITE_URL}${FORUM_PATH}`,
      description: FORUM_SEO.description, isPartOf: { "@type": "WebSite", name: "Texas Cemetery Brokers", url: SITE_URL },
      mainEntity: { "@type": "ItemList", numberOfItems: live.length, itemListElement: live.slice(0, 50).map((q, i) => ({ "@type": "ListItem", position: i + 1, name: q.title, url: `${SITE_URL}${FORUM_PATH}/${q.slug}` })) },
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: SITE_URL }, { "@type": "ListItem", position: 2, name: FORUM_NAME, item: `${SITE_URL}${FORUM_PATH}` }],
    },
  ];

  const count = (id: string) => (id === "all" ? live.length : live.filter((q) => q.topic === id).length);
  const pickTopic = (id: string) => {
    setParams(id === "all" ? {} : { topic: id }, { replace: true });
    if (view === "pending" || view === "hidden") setView("latest");
  };
  const tiles = [{ id: "all", label: "All" }, ...FORUM_TOPICS.map(({ id, label }) => ({ id, label }))];
  const views: [View, string][] = [["latest", "Latest"], ["unanswered", "No replies yet"], ...(staff.isStaff ? ([["pending", `Awaiting approval (${pendingCount})`], ["hidden", "Hidden"]] as [View, string][]) : [])];
  const updateFor = (id: string) => (change: (prev: ForumAnswer[]) => ForumAnswer[]) => setAnswers((prev) => ({ ...prev, [id]: change(prev[id] ?? []) }));

  return (
    <div className="flex min-h-screen flex-col bg-background [&>footer]:mt-auto">
      <Seo {...FORUM_SEO} path={FORUM_PATH} jsonLd={jsonLd} />
      {isBuildRender && questions && <script id={FORUM_SNAPSHOT_ID} type="application/json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ questions, answers }).replace(/</g, "\\u003c") }} />}
      <Navbar forceScrolled />

      <header className="relative overflow-hidden bg-sand-light pb-12 pt-24 text-center md:pb-16 md:pt-32">
        <img src={palmFan.url} alt="" aria-hidden className="pointer-events-none absolute -right-40 -top-10 hidden w-[22rem] rotate-6 select-none opacity-10 lg:block" />
        <div className={`${WIDTH} relative`}>
          <p className={`${EYEBROW} text-accent`}>Texas Cemetery Brokers</p>
          <h1 className="mt-4 font-display text-5xl leading-none text-foreground md:text-7xl">2027 Community <span className="italic text-primary">Forum</span></h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-foreground/75 md:text-lg">
            We are starting this forum for 2027 to help answer questions from the public about cemetery property in Texas. Ask anything, with no account needed. Every question and its answers stay here, so other families can read them and add their own.
          </p>
        </div>
      </header>

      <main className={`${WIDTH} py-10 md:py-14`}>
        <section id="ask" aria-label="Ask a question" className="scroll-mt-28 rounded-2xl border border-foreground/15 bg-background px-5 py-4 shadow-[0_24px_60px_-48px_hsl(var(--foreground)/0.5)] transition-colors focus-within:border-primary/50 sm:px-7 sm:py-5">
          <PostForm mode="ask" staff={staff} onPosted={(r) => {
            if (r.question && (r.status === "published" || staff.isStaff)) setQuestions((prev) => [r.question!, ...(prev ?? [])]);
          }} />
        </section>

        <nav aria-label="Topics" className="-mx-5 mt-8 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
          {tiles.map((t) => {
            const active = topic === t.id;
            return (
              <button key={t.id} type="button" aria-pressed={active} onClick={() => pickTopic(t.id)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-foreground/15 text-foreground/75 hover:border-foreground/40 hover:text-foreground"}`}>
                {t.label}{count(t.id) > 0 && <span className={`ml-1.5 text-xs tabular-nums ${active ? "opacity-80" : "text-foreground/40"}`}>{count(t.id)}</span>}
              </button>
            );
          })}
        </nav>

        <section id="threads" aria-labelledby="forum-questions" className="mt-8 scroll-mt-28">
          <h2 id="forum-questions" className="sr-only">Questions and answers</h2>
          {staff.isStaff && pendingAnswers.length > 0 && (
            <div className="mb-6 border-l-2 border-accent bg-terracotta-light/60 px-5 py-4 text-sm text-foreground">
              <p className="font-semibold">{pendingAnswers.length === 1 ? "1 reply is" : `${pendingAnswers.length} replies are`} awaiting approval</p>
              <ul className="mt-2 space-y-1">
                {pendingAnswers.map((a) => <li key={a.id}><a href={`#answer-${a.id}`} className="underline underline-offset-2">{a.title}</a></li>)}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-foreground/15 pb-4">
            <div className="flex flex-wrap gap-x-5 gap-y-2" role="group" aria-label="Show">
              {views.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}
                  className={`text-sm transition-colors ${view === id ? "font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-[6px]" : "text-muted-foreground hover:text-foreground"}`}>{label}</button>
              ))}
            </div>
            <label className="relative w-full sm:w-56">
              <span className="sr-only">Search the forum</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/40" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the forum" type="search"
                className="h-10 w-full rounded-full border border-foreground/15 bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-foreground/40 focus:border-primary focus:outline-hidden focus:ring-0" />
            </label>
          </div>

          {questions === null && !failed ? (
            <ul className="mt-6 space-y-6" aria-busy="true">
              {[0, 1, 2].map((i) => <li key={i} className="space-y-3 rounded-2xl border border-foreground/10 p-7"><span className="block h-6 w-2/3 animate-pulse rounded bg-muted" /><span className="block h-3 w-1/2 animate-pulse rounded bg-muted" /></li>)}
            </ul>
          ) : shown.length ? (
            <div className="mt-6 space-y-6">
              {shown.map((q) => {
                const replies = liveReplies(q);
                const update = updateFor(q.id);
                return (
                  <article key={q.id} id={q.slug} className={`scroll-mt-28 rounded-2xl border border-foreground/12 bg-background p-5 sm:p-8 ${q.status !== "published" ? "opacity-80" : ""}`}>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <button type="button" onClick={() => pickTopic(q.topic)} className="rounded-full bg-sage-light px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary transition-colors hover:bg-primary hover:text-primary-foreground">{topicLabel(q.topic)}</button>
                        {replies.some((a) => a.is_staff) && <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><BadgeCheck className="h-3.5 w-3.5" />Broker replied</span>}
                        <StatusTag status={q.status} />
                      </div>
                      {staff.isStaff && <Moderation kind="question" id={q.id} status={q.status} onChange={(status) => setQuestions((prev) => (prev ?? []).map((x) => (x.id === q.id ? { ...x, status } : x)))} />}
                    </div>
                    <h3 className="mt-4 font-display text-2xl leading-snug text-foreground md:text-[1.75rem]">{q.title}</h3>
                    {q.body && <div className="mt-3"><Prose text={q.body} /></div>}
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                      <Byline post={q} />
                      <Link to={`${FORUM_PATH}/${q.slug}`} className="text-xs text-muted-foreground underline-offset-4 hover:text-primary hover:underline">Link to this question</Link>
                    </div>

                    <div className="mt-6 border-t border-foreground/10 pt-5">
                      <p className={`${EYEBROW} mb-5 text-foreground/50`}>{replies.length ? answersLabel(replies.length) : "No replies yet · be the first to answer"}</p>
                      <ThreadReplies questionId={q.id} answers={answers[q.id] ?? []} staff={staff} update={update} limit={staff.isStaff ? undefined : 3} compact />
                      {q.status === "published" && (
                        <div className={replies.length ? "mt-6" : ""}>
                          <PostForm mode="answer" questionId={q.id} staff={staff} onPosted={addPosted(update, staff)} compact />
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="py-14 text-center md:py-20">
              <p className="font-display text-2xl text-foreground md:text-3xl">{failed ? "The forum could not be loaded" : all.length ? "No questions match that" : "No questions yet"}</p>
              <p className="mx-auto mt-2 max-w-md text-[0.9375rem] leading-relaxed text-foreground/65">
                {failed ? "Please refresh the page to try again." : all.length ? "Try another topic or search, or ask it yourself above." : "Be the first to ask, in the box above. A broker reads every question and replies here."}
              </p>
            </div>
          )}
        </section>

        <p className="mt-10 text-center text-sm text-foreground/70">Rather speak to a broker? <Link to="/sell" className="font-semibold text-primary underline-offset-4 hover:underline">Request a free valuation</Link> or call <a href="tel:+12142304740" className="font-semibold text-primary underline-offset-4 hover:underline">(214) 230-4740</a>.</p>
        <p className="mt-6 border-t border-foreground/10 pt-5 text-center text-xs leading-relaxed text-muted-foreground">Posts from visitors are their own views and are not advice from Texas Cemetery Brokers. Replies from our team are marked. Posts containing a link, phone number or email address are checked before they appear.</p>
      </main>
      <Footer />
    </div>
  );
};

export default CommunityForum;
