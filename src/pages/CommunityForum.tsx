import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BadgeCheck, Search } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo, { SITE_URL } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { PostForm, StatusTag } from "@/components/forum/ForumParts";
import { useForumStaff } from "@/hooks/useForumStaff";
import bananaLeaf from "@/assets/flowers/banana-leaf-clean.png.asset.json";
import palmFan from "@/assets/flowers/palm-fan-clean.png.asset.json";
import {
  FORUM_NAME, FORUM_PATH, FORUM_SEO, FORUM_SNAPSHOT_ID, FORUM_TOPICS, excerpt, fetchPendingAnswers, fetchQuestions, forumDate, forumSnapshot,
  isBuildRender, topicLabel, type ForumQuestion,
} from "@/lib/forum";

type View = "latest" | "unanswered" | "pending" | "hidden";

const EYEBROW = "text-[10px] font-bold uppercase tracking-[0.3em]";
const WIDTH = "container mx-auto max-w-[1280px] px-6";
const two = (n: number) => String(n).padStart(2, "0");
const threadsLabel = (n: number) => (n === 0 ? "" : n === 1 ? "1 thread" : `${n} threads`);

const STEPS = [
  ["Start a thread", "Write your question below. No account and no email."],
  ["People reply", "Other owners, buyers and our brokers answer underneath, and you can reply back."],
  ["It stays on the page", "The next family with the same question can read the whole thread."],
];

const QuestionRow = ({ q }: { q: ForumQuestion }) => (
  <li>
    <Link to={`${FORUM_PATH}/${q.slug}`} className="group grid grid-cols-[minmax(0,1fr)_auto] items-start gap-6 py-7 md:gap-12 md:py-8">
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] font-bold uppercase tracking-[0.2em] text-foreground/55">
          {topicLabel(q.topic)}
          {q.staff_answered && <span className="inline-flex items-center gap-1 text-primary"><BadgeCheck className="h-3.5 w-3.5" />Broker replied</span>}
          <StatusTag status={q.status} />
        </span>
        <span className="mt-2.5 block font-display text-2xl leading-[1.15] text-foreground transition-colors group-hover:text-primary md:text-[1.75rem]">{q.title}</span>
        {q.body && <span className="mt-2 block max-w-2xl text-[0.9375rem] leading-relaxed text-foreground/70">{excerpt(q.body)}</span>}
        <span className="mt-3.5 block text-xs text-muted-foreground">
          <span className="font-semibold text-foreground/80">{q.author_name}</span>{q.is_staff && <span className="text-primary"> · Texas Cemetery Brokers</span>} · <time dateTime={q.created_at}>{forumDate(q.created_at)}</time>
        </span>
      </span>
      <span className="flex items-start gap-4 pt-1 text-right md:gap-6">
        <span>
          <span className={`block font-display text-4xl leading-none md:text-5xl ${q.answer_count ? "text-foreground" : "text-foreground/25"}`}>{q.answer_count}</span>
          <span className="mt-1.5 block text-[10px] font-bold uppercase tracking-[0.2em] text-foreground/55">{q.answer_count === 1 ? "reply" : "replies"}</span>
        </span>
        <ArrowUpRight className="mt-1 hidden h-5 w-5 text-foreground/30 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary md:block" />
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

  const count = (id: string) => (id === "all" ? live.length : live.filter((q) => q.topic === id).length);
  const pickTopic = (id: string) => {
    setParams(id === "all" ? {} : { topic: id }, { replace: true });
    if (view === "pending" || view === "hidden") setView("latest");
    document.getElementById("threads")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const tiles = [{ id: "all", label: "All threads", blurb: "Everything on the forum, newest activity first." }, ...FORUM_TOPICS];
  const heading = view === "pending" ? "Awaiting approval" : view === "hidden" ? "Hidden threads" : topic === "all" ? (view === "unanswered" ? "Waiting for a reply" : "Latest threads") : topicLabel(topic);
  const views: [View, string][] = [["latest", "Latest"], ["unanswered", "No replies yet"], ...(staff.isStaff ? ([["pending", `Awaiting approval (${pendingCount})`], ["hidden", "Hidden"]] as [View, string][]) : [])];

  return (
    <div className="flex min-h-screen flex-col bg-background [&>footer]:mt-auto">
      <Seo {...FORUM_SEO} path={FORUM_PATH} jsonLd={jsonLd} />
      {isBuildRender && questions && <script id={FORUM_SNAPSHOT_ID} type="application/json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ questions, answers: {} }).replace(/</g, "\\u003c") }} />}
      <Navbar forceScrolled />

      {/* Masthead: the same editorial opening as the sell and buy pages. */}
      <header className="relative overflow-hidden bg-sand-light pb-28 pt-24 md:pb-36 md:pt-32">
        <img src={bananaLeaf.url} alt="" aria-hidden className="pointer-events-none absolute -left-56 top-24 hidden w-[26rem] -rotate-12 select-none opacity-10 md:block" />
        <img src={palmFan.url} alt="" aria-hidden className="pointer-events-none absolute -right-40 bottom-0 hidden w-[24rem] rotate-6 select-none opacity-10 lg:block" />
        <div className={`${WIDTH} relative`}>
          <p className={`${EYEBROW} text-accent`}>Opening for 2027 <span className="mx-2 text-foreground/30">/</span> Open to everyone</p>
          <h1 className="mt-5 font-display text-[clamp(3rem,9.5vw,8rem)] leading-[0.95] text-foreground">
            <span className="block">The Community</span>
            <span className="block"><span className="italic text-primary">Forum</span>.</span>
          </h1>
          <div className="mt-10 grid gap-10 border-t border-foreground/15 pt-8 md:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
            <p className="max-w-xl text-lg leading-relaxed text-foreground/80 md:text-xl md:leading-relaxed">
              We are starting this forum for 2027 to help answer questions from the public about cemetery property in Texas. A question asked here stays on the page with its answers, so more than one family benefits. Read other people&rsquo;s questions, answers and comments, or add your own.
            </p>
            <ol className="space-y-5">
              {STEPS.map(([title, text], i) => (
                <li key={title} className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-3">
                  <span className="font-display text-2xl italic text-primary">{i + 1}.</span>
                  <span><span className="block font-semibold text-foreground">{title}</span><span className="mt-0.5 block text-sm leading-relaxed text-foreground/70">{text}</span></span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </header>

      <main className="pb-16 md:pb-24">
        {/* The composer overlaps the masthead so starting a thread is the first thing on the page. */}
        <section id="ask" aria-labelledby="ask-title" className={`${WIDTH} relative -mt-16 scroll-mt-28 md:-mt-20`}>
          <div className="rounded-[1.75rem] border border-foreground/10 bg-background p-6 shadow-[0_40px_90px_-60px_hsl(var(--foreground)/0.55)] sm:p-9 md:p-12">
            <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 id="ask-title" className="font-display text-3xl text-foreground md:text-4xl">Start a thread</h2>
              <p className="text-sm text-muted-foreground">It appears on this page for others to reply to.</p>
            </div>
            <PostForm mode="ask" staff={staff} onPosted={(r) => {
              if (r.question && r.status === "published") navigate(`${FORUM_PATH}/${r.question.slug}`);
              else if (r.question) setQuestions((prev) => (staff.isStaff ? [r.question!, ...(prev ?? [])] : prev));
            }} />
          </div>
        </section>

        <section aria-labelledby="forum-topics" className={`${WIDTH} mt-16 md:mt-24`}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className={`${EYEBROW} text-accent`}>Browse</p>
              <h2 id="forum-topics" className="mt-3 font-display text-3xl text-foreground md:text-5xl">Topic areas</h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">Pick an area to read its threads. Choose the same area when you post so the right people find it.</p>
          </div>
          <nav aria-label="Topics" className="mt-8 grid grid-cols-2 border-l border-t border-foreground/15 lg:grid-cols-4">
            {tiles.map((t, i) => {
              const active = topic === t.id;
              return (
                <button key={t.id} type="button" aria-pressed={active} onClick={() => pickTopic(t.id)}
                  className={`group flex min-h-[9.5rem] flex-col border-b border-r border-foreground/15 p-4 text-left transition-colors sm:p-6 md:min-h-[12.5rem] ${active ? "bg-primary text-primary-foreground" : "bg-background hover:bg-sage-light"}`}>
                  <span className="flex items-baseline justify-between gap-3">
                    <span className={`font-display text-lg italic ${active ? "text-primary-foreground/70" : "text-accent"}`}>{two(i)}</span>
                    <span className={`text-[10px] font-bold uppercase tracking-[0.18em] ${active ? "text-primary-foreground/75" : "text-foreground/50"}`}>{threadsLabel(count(t.id))}</span>
                  </span>
                  <span className="mt-auto block pt-6 font-display text-xl leading-tight sm:text-2xl md:text-[1.75rem]">{t.label}</span>
                  <span className={`mt-2 hidden text-sm leading-snug sm:block ${active ? "text-primary-foreground/80" : "text-foreground/65"}`}>{t.blurb}</span>
                </button>
              );
            })}
          </nav>
        </section>

        <section id="threads" aria-labelledby="forum-questions" className={`${WIDTH} mt-16 min-w-0 scroll-mt-28 md:mt-24`}>
          {staff.isStaff && pendingAnswers.length > 0 && (
            <div className="mb-10 border-l-2 border-accent bg-terracotta-light/60 px-5 py-4 text-sm text-foreground">
              <p className="font-semibold">{pendingAnswers.length === 1 ? "1 reply is" : `${pendingAnswers.length} replies are`} awaiting approval</p>
              <ul className="mt-2 space-y-1">
                {pendingAnswers.map((a) => <li key={a.id}><Link to={`${FORUM_PATH}/${a.slug}#answer-${a.id}`} className="underline underline-offset-2">{a.title}</Link></li>)}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 border-b border-foreground pb-5">
            <div>
              <p className={`${EYEBROW} text-accent`}>{topic === "all" ? "The forum" : "Topic area"}</p>
              <h2 id="forum-questions" className="mt-3 font-display text-3xl text-foreground md:text-5xl">{heading}</h2>
            </div>
            <div className="flex w-full flex-wrap items-center gap-x-7 gap-y-4 md:w-auto">
              <div className="flex flex-wrap gap-x-6 gap-y-2" role="group" aria-label="Show">
                {views.map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}
                    className={`border-b-2 pb-1 text-sm transition-colors ${view === id ? "border-primary font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>{label}</button>
                ))}
              </div>
              <label className="relative w-full md:w-60">
                <span className="sr-only">Search the forum</span>
                <Search className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/40" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search threads" type="search"
                  className="w-full border-0 border-b border-foreground/25 bg-transparent py-1.5 pl-6 pr-0 text-sm text-foreground placeholder:text-foreground/40 focus:border-primary focus:outline-none focus:ring-0" />
              </label>
            </div>
          </div>

          {questions === null && !failed ? (
            <ul className="divide-y divide-foreground/10" aria-busy="true">
              {[0, 1, 2].map((i) => <li key={i} className="space-y-3 py-8"><span className="block h-2.5 w-28 animate-pulse rounded bg-muted" /><span className="block h-7 w-2/3 animate-pulse rounded bg-muted" /><span className="block h-3 w-1/2 animate-pulse rounded bg-muted" /></li>)}
            </ul>
          ) : shown.length ? (
            <ul className="divide-y divide-foreground/10 border-b border-foreground/10">{shown.map((q) => <QuestionRow key={q.id} q={q} />)}</ul>
          ) : (
            <div className="grid gap-6 border-b border-foreground/10 py-14 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:py-20">
              <div>
                <p className="font-display text-3xl leading-tight text-foreground md:text-4xl">
                  {failed ? "The forum could not be loaded." : all.length ? "No threads match that." : <>Nothing here yet. <span className="italic text-primary">Yours can be the first.</span></>}
                </p>
                <p className="mt-3 max-w-lg text-base leading-relaxed text-foreground/70">
                  {failed ? "Please refresh the page to try again." : all.length ? "Try another topic area or search, or start the thread yourself." : "The forum has just opened. A broker reads every question and replies to it here."}
                </p>
              </div>
              {!failed && <Button asChild size="lg" className="h-12 w-fit rounded-full px-7"><a href="#ask">Start a thread <ArrowRight className="ml-2 h-4 w-4" /></a></Button>}
            </div>
          )}
        </section>

        <section className={`${WIDTH} mt-14 grid gap-8 md:mt-20 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-20`}>
          <div>
            <h2 className="font-display text-2xl text-foreground">Rather speak to a broker?</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-foreground/70">For a question about your own plot, a private valuation is free.</p>
            <div className="mt-4 flex flex-wrap gap-x-7 gap-y-2 text-sm font-semibold text-primary">
              <Link to="/sell" className="underline-offset-4 hover:underline">Request a valuation</Link>
              <a href="tel:+12142304740" className="underline-offset-4 hover:underline">(214) 230-4740</a>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground md:pt-1">Posts from visitors are their own views and are not advice from Texas Cemetery Brokers. Replies from our team are marked. Posts containing a link, phone number or email address are checked before they appear.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default CommunityForum;
