import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BadgeCheck, Search } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo, { SITE_URL } from "@/components/Seo";
import { PostForm, StatusTag } from "@/components/forum/ForumParts";
import { useForumStaff } from "@/hooks/useForumStaff";
import palmFan from "@/assets/flowers/palm-fan-clean.png.asset.json";
import {
  FORUM_NAME, FORUM_PATH, FORUM_SEO, FORUM_SNAPSHOT_ID, FORUM_TOPICS, excerpt, fetchPendingAnswers, fetchQuestions, forumDate, forumSnapshot,
  isBuildRender, topicLabel, type ForumQuestion,
} from "@/lib/forum";

type View = "latest" | "unanswered" | "pending" | "hidden";

const EYEBROW = "text-[10px] font-bold uppercase tracking-[0.3em]";
const WIDTH = "container mx-auto max-w-[1280px] px-6";

const QuestionRow = ({ q }: { q: ForumQuestion }) => (
  <li>
    <Link to={`${FORUM_PATH}/${q.slug}`} className="group flex items-start justify-between gap-6 py-6">
      <span className="min-w-0">
        <span className="block font-display text-xl leading-snug text-foreground transition-colors group-hover:text-primary md:text-2xl">{q.title}</span>
        {q.body && <span className="mt-1.5 block text-[0.9375rem] leading-relaxed text-foreground/65">{excerpt(q.body, 150)}</span>}
        <span className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>{q.author_name}</span><span aria-hidden>·</span><time dateTime={q.created_at}>{forumDate(q.created_at)}</time><span aria-hidden>·</span><span>{topicLabel(q.topic)}</span>
          {q.staff_answered && <span className="inline-flex items-center gap-1 font-semibold text-primary"><BadgeCheck className="h-3.5 w-3.5" />Broker replied</span>}
          <StatusTag status={q.status} />
        </span>
      </span>
      <span className={`shrink-0 pt-1 text-right text-sm tabular-nums ${q.answer_count ? "font-semibold text-foreground" : "text-foreground/40"}`}>{q.answer_count} {q.answer_count === 1 ? "reply" : "replies"}</span>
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

  const count = (id: string) => (id === "all" ? live.length : live.filter((q) => q.topic === id).length);
  const pickTopic = (id: string) => {
    setParams(id === "all" ? {} : { topic: id }, { replace: true });
    if (view === "pending" || view === "hidden") setView("latest");
    document.getElementById("threads")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const tiles = [{ id: "all", label: "All questions" }, ...FORUM_TOPICS.map(({ id, label }) => ({ id, label }))];
  const heading = view === "pending" ? "Awaiting approval" : view === "hidden" ? "Hidden" : topic === "all" ? (view === "unanswered" ? "Waiting for a reply" : "Latest questions") : topicLabel(topic);
  const views: [View, string][] = [["latest", "Latest"], ["unanswered", "No replies yet"], ...(staff.isStaff ? ([["pending", `Awaiting approval (${pendingCount})`], ["hidden", "Hidden"]] as [View, string][]) : [])];

  return (
    <div className="flex min-h-screen flex-col bg-background [&>footer]:mt-auto">
      <Seo {...FORUM_SEO} path={FORUM_PATH} jsonLd={jsonLd} />
      {isBuildRender && questions && <script id={FORUM_SNAPSHOT_ID} type="application/json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ questions, answers: {} }).replace(/</g, "\\u003c") }} />}
      <Navbar forceScrolled />

      <header className="relative overflow-hidden bg-sand-light pb-12 pt-24 md:pb-16 md:pt-32">
        <img src={palmFan.url} alt="" aria-hidden className="pointer-events-none absolute -right-40 -top-10 hidden w-[22rem] rotate-6 select-none opacity-10 lg:block" />
        <div className={`${WIDTH} relative`}>
          <p className={`${EYEBROW} text-accent`}>New for 2027</p>
          <h1 className="mt-4 font-display text-5xl leading-none text-foreground md:text-7xl">Community <span className="italic text-primary">Forum</span></h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-foreground/75 md:text-lg">
            We are starting this forum for 2027 to help answer questions from the public about cemetery property in Texas. Ask anything, with no account needed. Every question and its answers stay here, so other families can read them and add their own.
          </p>
        </div>
      </header>

      <main className={`${WIDTH} grid gap-x-16 gap-y-8 py-10 md:py-14 lg:grid-cols-[240px_minmax(0,1fr)]`}>
        <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <h2 className={`${EYEBROW} hidden text-foreground/50 lg:block`}>Topics</h2>
          <nav aria-label="Topics" className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 lg:mx-0 lg:mt-4 lg:block lg:space-y-0.5 lg:overflow-visible lg:px-0 lg:pb-0">
            {tiles.map((t) => {
              const active = topic === t.id;
              return (
                <button key={t.id} type="button" aria-pressed={active} onClick={() => pickTopic(t.id)}
                  className={`flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-colors lg:-mx-3 lg:w-[calc(100%+1.5rem)] lg:rounded-lg lg:border-0 lg:px-3 lg:py-2.5 lg:text-[0.9375rem] ${active ? "border-primary bg-primary text-primary-foreground lg:bg-sage-light lg:font-semibold lg:text-foreground" : "border-foreground/15 text-foreground/75 hover:text-foreground lg:hover:bg-sand-light"}`}>
                  {t.label}
                  <span className={`text-xs tabular-nums ${active ? "opacity-80 lg:text-primary" : "text-foreground/40"}`}>{count(t.id) || ""}</span>
                </button>
              );
            })}
          </nav>
          <div className="mt-10 hidden border-t border-foreground/10 pt-6 text-sm leading-relaxed text-foreground/70 lg:block">
            <p className="font-semibold text-foreground">Rather speak to a broker?</p>
            <p className="mt-1">A private valuation of your own plot is free.</p>
            <p className="mt-3 flex flex-col gap-1 font-semibold text-primary">
              <Link to="/sell" className="underline-offset-4 hover:underline">Request a valuation</Link>
              <a href="tel:+12142304740" className="underline-offset-4 hover:underline">(214) 230-4740</a>
            </p>
          </div>
        </aside>

        <div className="min-w-0">
          <section id="ask" aria-label="Ask a question" className="scroll-mt-28 rounded-2xl border border-foreground/15 bg-background px-5 py-4 shadow-[0_24px_60px_-48px_hsl(var(--foreground)/0.5)] transition-colors focus-within:border-primary/50 sm:px-7 sm:py-5">
            <PostForm mode="ask" staff={staff} onPosted={(r) => {
              if (r.question && r.status === "published") navigate(`${FORUM_PATH}/${r.question.slug}`);
              else if (r.question) setQuestions((prev) => (staff.isStaff ? [r.question!, ...(prev ?? [])] : prev));
            }} />
          </section>

          <section id="threads" aria-labelledby="forum-questions" className="mt-10 scroll-mt-28 md:mt-12">
            {staff.isStaff && pendingAnswers.length > 0 && (
              <div className="mb-8 border-l-2 border-accent bg-terracotta-light/60 px-5 py-4 text-sm text-foreground">
                <p className="font-semibold">{pendingAnswers.length === 1 ? "1 reply is" : `${pendingAnswers.length} replies are`} awaiting approval</p>
                <ul className="mt-2 space-y-1">
                  {pendingAnswers.map((a) => <li key={a.id}><Link to={`${FORUM_PATH}/${a.slug}#answer-${a.id}`} className="underline underline-offset-2">{a.title}</Link></li>)}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b border-foreground/15 pb-4">
              <div>
                <h2 id="forum-questions" className="font-display text-3xl text-foreground">{heading}</h2>
                {topic !== "all" && <p className="mt-1 text-sm text-muted-foreground">{FORUM_TOPICS.find((t) => t.id === topic)?.blurb}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="flex flex-wrap gap-x-5 gap-y-2" role="group" aria-label="Show">
                  {views.map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}
                      className={`text-sm transition-colors ${view === id ? "font-semibold text-foreground underline decoration-primary decoration-2 underline-offset-[6px]" : "text-muted-foreground hover:text-foreground"}`}>{label}</button>
                  ))}
                </div>
                <label className="relative w-full sm:w-52">
                  <span className="sr-only">Search the forum</span>
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/40" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" type="search"
                    className="h-10 w-full rounded-full border border-foreground/15 bg-background pl-10 pr-4 text-sm text-foreground placeholder:text-foreground/40 focus:border-primary focus:outline-none focus:ring-0" />
                </label>
              </div>
            </div>

            {questions === null && !failed ? (
              <ul className="divide-y divide-foreground/10" aria-busy="true">
                {[0, 1, 2].map((i) => <li key={i} className="space-y-3 py-7"><span className="block h-6 w-2/3 animate-pulse rounded bg-muted" /><span className="block h-3 w-1/2 animate-pulse rounded bg-muted" /></li>)}
              </ul>
            ) : shown.length ? (
              <ul className="divide-y divide-foreground/10">{shown.map((q) => <QuestionRow key={q.id} q={q} />)}</ul>
            ) : (
              <div className="py-14 text-center md:py-20">
                <p className="font-display text-2xl text-foreground md:text-3xl">{failed ? "The forum could not be loaded" : all.length ? "No questions match that" : "No questions yet"}</p>
                <p className="mx-auto mt-2 max-w-md text-[0.9375rem] leading-relaxed text-foreground/65">
                  {failed ? "Please refresh the page to try again." : all.length ? "Try another topic or search, or ask it yourself above." : "Be the first to ask, in the box above. A broker reads every question and replies here."}
                </p>
              </div>
            )}
          </section>

          <p className="mt-10 border-t border-foreground/10 pt-5 text-xs leading-relaxed text-muted-foreground">Posts from visitors are their own views and are not advice from Texas Cemetery Brokers. Replies from our team are marked. Posts containing a link, phone number or email address are checked before they appear.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CommunityForum;
