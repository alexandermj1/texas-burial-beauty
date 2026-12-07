import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, BadgeCheck, MessageSquare, MessagesSquare, Search } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo, { SITE_URL } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, PostForm, StatusTag } from "@/components/forum/ForumParts";
import { useForumStaff } from "@/hooks/useForumStaff";
import {
  FORUM_NAME, FORUM_PATH, FORUM_SEO, FORUM_SNAPSHOT_ID, FORUM_TOPICS, answersLabel, excerpt, fetchPendingAnswers, fetchQuestions, forumDate, forumSnapshot,
  isBuildRender, topicLabel, type ForumQuestion,
} from "@/lib/forum";

type View = "latest" | "unanswered" | "pending" | "hidden";

const chip = (active: boolean) =>
  `whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition-colors ${active ? "border-foreground bg-foreground text-background" : "border-border bg-background text-foreground/75 hover:border-foreground/40 hover:text-foreground"}`;

const QuestionRow = ({ q }: { q: ForumQuestion }) => (
  <li>
    <Link to={`${FORUM_PATH}/${q.slug}`} className="group grid grid-cols-[auto_1fr] gap-4 py-6 sm:gap-6">
      <span className={`flex h-16 w-16 flex-col items-center justify-center rounded-2xl border text-center sm:h-[4.5rem] sm:w-[4.5rem] ${q.staff_answered ? "border-primary/30 bg-primary/10 text-primary" : q.answer_count ? "border-border bg-card text-foreground" : "border-dashed border-border text-muted-foreground"}`}>
        <span className="font-display text-2xl leading-none">{q.answer_count}</span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider">{q.answer_count === 1 ? "answer" : "answers"}</span>
      </span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {topicLabel(q.topic)}
          {q.staff_answered && <span className="inline-flex items-center gap-1 normal-case tracking-normal text-primary"><BadgeCheck className="h-3.5 w-3.5" />Broker answered</span>}
          <StatusTag status={q.status} />
        </span>
        <span className="mt-1.5 block font-display text-xl leading-snug text-foreground decoration-primary/40 underline-offset-4 group-hover:underline sm:text-2xl">{q.title}</span>
        {q.body && <span className="mt-1.5 block text-sm leading-relaxed text-foreground/70">{excerpt(q.body)}</span>}
        <span className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Avatar small name={q.author_name} staff={q.is_staff} />
          <span>Asked by <span className="font-medium text-foreground/80">{q.author_name}</span> on <time dateTime={q.created_at}>{forumDate(q.created_at)}</time></span>
        </span>
      </span>
    </Link>
  </li>
);

const CommunityForum = () => {
  const staff = useForumStaff();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [questions, setQuestions] = useState<ForumQuestion[] | null>(forumSnapshot()?.questions ?? null);
  const [failed, setFailed] = useState(false);
  const [pendingAnswers, setPendingAnswers] = useState<{ id: string; slug: string; title: string }[]>([]);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("latest");
  const topic = FORUM_TOPICS.some((t) => t.id === params.get("topic")) ? params.get("topic")! : "all";

  useEffect(() => {
    let cancelled = false;
    fetchQuestions().then((rows) => !cancelled && setQuestions(rows)).catch(() => !cancelled && setFailed(true));
    if (staff.isStaff) fetchPendingAnswers().then((rows) => !cancelled && setPendingAnswers(rows));
    return () => { cancelled = true; };
  }, [staff.isStaff]);

  const all = questions ?? [];
  const live = all.filter((q) => q.status === "published");
  const pendingCount = all.filter((q) => q.status === "pending").length;
  const shown = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((q) => {
      if (view === "pending" || view === "hidden") { if (q.status !== view) return false; }
      else if (q.status === "hidden") return false;
      if (view === "unanswered" && q.answer_count > 0) return false;
      if (topic !== "all" && q.topic !== topic) return false;
      const text = `${q.title} ${q.body}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [all, search, view, topic]);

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

  const views: [View, string][] = [["latest", "Latest"], ["unanswered", "Unanswered"], ...(staff.isStaff ? ([["pending", `Awaiting approval (${pendingCount})`], ["hidden", "Hidden"]] as [View, string][]) : [])];

  return (
    <div className="flex min-h-screen flex-col bg-background [&>footer]:mt-auto">
      <Seo {...FORUM_SEO} path={FORUM_PATH} jsonLd={jsonLd} />
      {isBuildRender && questions && <script id={FORUM_SNAPSHOT_ID} type="application/json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ questions, answers: {} }).replace(/</g, "\\u003c") }} />}
      <Navbar forceScrolled />

      <header className="border-b border-border bg-sage-light pt-24 md:pt-28">
        <div className="container mx-auto max-w-[1240px] px-6 pb-10 md:pb-14">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary"><MessagesSquare className="h-4 w-4" />Texas Cemetery Brokers</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl leading-[1.05] text-foreground sm:text-5xl md:text-6xl">{FORUM_NAME}</h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-foreground/75 md:text-lg">
            Questions and answers about buying, selling, pricing and transferring cemetery plots in Texas. Anyone can ask or answer, with no account needed, and our brokers reply too.
          </p>
          <div className="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search the forum</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search questions" className="h-12 rounded-full bg-background pl-10" />
            </label>
            <Button asChild size="lg" className="h-12 rounded-full px-6"><a href="#ask">Ask a question <ArrowRight className="ml-2 h-4 w-4" /></a></Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-[1240px] px-6 py-10 md:py-14">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
          <section aria-labelledby="forum-questions" className="min-w-0">
            <h2 id="forum-questions" className="sr-only">Questions</h2>
            {staff.isStaff && pendingAnswers.length > 0 && (
              <div className="mb-6 rounded-2xl border border-accent/40 bg-terracotta-light p-4 text-sm text-foreground">
                <p className="font-semibold">{pendingAnswers.length === 1 ? "1 answer is" : `${pendingAnswers.length} answers are`} awaiting approval</p>
                <ul className="mt-2 space-y-1">
                  {pendingAnswers.map((a) => <li key={a.id}><Link to={`${FORUM_PATH}/${a.slug}#answer-${a.id}`} className="underline underline-offset-2">{a.title}</Link></li>)}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {views.map(([id, label]) => <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)} className={chip(view === id)}>{label}</button>)}
            </div>
            <nav aria-label="Topics" className="-mx-6 mt-3 flex gap-2 overflow-x-auto px-6 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
              {[{ id: "all", label: "All topics" }, ...FORUM_TOPICS].map((t) => (
                <button key={t.id} type="button" aria-pressed={topic === t.id} onClick={() => setParams(t.id === "all" ? {} : { topic: t.id }, { replace: true })}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-sm transition-colors ${topic === t.id ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground hover:text-foreground"}`}>{t.label}</button>
              ))}
            </nav>

            {questions === null && !failed ? (
              <ul className="mt-6 divide-y divide-border border-y border-border" aria-busy="true">
                {[0, 1, 2].map((i) => <li key={i} className="flex gap-6 py-6"><span className="h-16 w-16 animate-pulse rounded-2xl bg-muted" /><span className="flex-1 space-y-3"><span className="block h-3 w-24 animate-pulse rounded bg-muted" /><span className="block h-6 w-3/4 animate-pulse rounded bg-muted" /><span className="block h-3 w-1/2 animate-pulse rounded bg-muted" /></span></li>)}
              </ul>
            ) : shown.length ? (
              <ul className="mt-6 divide-y divide-border border-y border-border">{shown.map((q) => <QuestionRow key={q.id} q={q} />)}</ul>
            ) : (
              <div className="mt-6 rounded-3xl border border-dashed border-border px-6 py-14 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-primary/60" />
                <p className="mt-4 font-display text-2xl text-foreground">{failed ? "The forum could not be loaded" : all.length ? "No questions match" : "No questions yet"}</p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                  {failed ? "Please refresh the page to try again." : all.length ? "Try another topic or search, or ask it yourself." : "Be the first to ask. A broker reads every question."}
                </p>
                {!failed && <Button asChild variant="outline" className="mt-6 rounded-full"><a href="#ask">Ask a question</a></Button>}
              </div>
            )}
          </section>

          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <section id="ask" aria-labelledby="ask-title" className="scroll-mt-28 rounded-3xl border border-border bg-card p-6 md:p-7">
              <h2 id="ask-title" className="font-display text-2xl text-foreground">Ask a question</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">It appears on this page for others to answer.</p>
              <div className="relative mt-5">
                <PostForm mode="ask" staff={staff} onPosted={(r) => {
                  if (r.question && r.status === "published") navigate(`${FORUM_PATH}/${r.question.slug}`);
                  else if (r.question) setQuestions((prev) => (staff.isStaff ? [r.question!, ...(prev ?? [])] : prev));
                }} />
              </div>
            </section>
            <section className="rounded-3xl border border-border p-6 text-sm leading-relaxed text-foreground/75">
              <h2 className="font-display text-lg text-foreground">Rather speak to a broker?</h2>
              <p className="mt-2">For a question about your own plot, a private valuation is free.</p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-medium text-primary">
                <Link to="/sell" className="underline-offset-4 hover:underline">Request a valuation</Link>
                <a href="tel:+12142304740" className="underline-offset-4 hover:underline">(214) 230-4740</a>
              </div>
              <p className="mt-4 border-t border-border pt-4 text-xs text-muted-foreground">Answers from visitors are their own views and are not advice from Texas Cemetery Brokers. Replies from our team are marked.</p>
            </section>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CommunityForum;
