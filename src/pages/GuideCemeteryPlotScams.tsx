import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ExternalLink, Mail, Phone, Printer, ShieldCheck, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  MESSAGE_ANATOMY,
  OWN_STORIES,
  SCAM_FAQS,
  SCAM_GUIDE_PATH,
  SCAM_GUIDE_SEO,
  SELLER_REPORTS,
  SOURCES,
  WARNING_SIGNS,
  checkerAdvice,
  recurringListingCost,
  type FeePeriod,
  type SellerReport,
} from "@/data/scamGuide";
import checkArt from "@/assets/scam-guide/check-clean.png";
import phoneArt from "@/assets/scam-guide/telephone-clean.png";
import gatesArt from "@/assets/transfer/cemetery-gates.png";

const SITE = "https://texascemeterybrokers.com";
const FULL = `${SITE}${SCAM_GUIDE_PATH}`;
const REVIEWED = "December 2026";

// Body copy is deliberately large; the "Larger text" switch steps it up again.
const copy = "text-lg leading-[1.8] text-foreground/85 group-data-[large=true]/sg:text-[1.4rem] group-data-[large=true]/sg:leading-[1.75]";
const small = "text-base leading-relaxed text-foreground/75 group-data-[large=true]/sg:text-xl";
const eyebrow = "text-xs font-semibold uppercase tracking-[0.26em]";

const P = ({ children, className }: { children: ReactNode; className?: string }) => (
  <p className={cn(copy, "mb-5 last:mb-0", className)}>{children}</p>
);

const Ext = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary">
    {children}
    <ExternalLink aria-hidden className="ml-1 inline h-[0.8em] w-[0.8em] align-baseline" />
    <span className="sr-only"> (opens in a new window)</span>
  </a>
);

const Chapter = ({ id, number, kicker, title, art, artAlt, children }: { id: string; number: string; kicker: string; title: ReactNode; art?: string; artAlt?: string; children: ReactNode }) => (
  <section id={id} className="scroll-mt-28 border-t border-foreground/20 py-12 md:py-16">
    <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <p className={cn(eyebrow, "mb-4 flex items-center gap-3 text-accent")}>
          <span className="font-display text-2xl normal-case italic tracking-normal text-primary">N° {number}</span>
          <span className="h-px w-10 bg-accent/50" />
          {kicker}
        </p>
        <h2 className="font-display text-4xl leading-[1.05] text-foreground md:text-6xl">{title}</h2>
      </div>
      {art && (
        <div className="hidden lg:col-span-4 lg:row-span-2 lg:block">
          <img src={art} alt={artAlt ?? ""} aria-hidden={artAlt ? undefined : true} width={1024} height={1024} loading="lazy" className="mx-auto w-full max-w-[22rem]" />
        </div>
      )}
      <div className={cn("min-w-0", art ? "lg:col-span-8" : "lg:col-span-9")}>{children}</div>
    </div>
  </section>
);

const Report = ({ report }: { report: SellerReport }) => (
  <figure className="my-8 border-l-2 border-accent pl-6 md:pl-8">
    <blockquote className="font-display text-2xl italic leading-snug text-foreground md:text-[1.75rem] group-data-[large=true]/sg:text-3xl">“{report.quote}”</blockquote>
    <figcaption className={cn(small, "mt-4")}>
      {report.context}. Reported to <Ext href={SOURCES.cemeteryExchange}>The Cemetery Exchange scam alert list</Ext>
    </figcaption>
  </figure>
);

const DoInstead = ({ items }: { items: string[] }) => (
  <div className="mt-8 border-t border-primary/30 pt-6">
    <p className={cn(eyebrow, "text-primary")}>What to do instead</p>
    <ul className="mt-4 space-y-3">
      {items.map((item) => (
        <li key={item} className={cn(copy, "flex items-start gap-4")}>
          <span className="mt-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check aria-hidden className="h-4 w-4" /></span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  </div>
);

const CHECK_STEPS = [
  { when: "Day 1", title: "The check arrives", text: "It looks real. It may be a cashier’s check with a real bank’s name on it, for more than your price." },
  { when: "Day 2", title: "The money appears", text: "By law your bank makes the funds available quickly. This does not mean the check is good." },
  { when: "Day 3", title: "You send back the “extra”", text: "By wire, payment app or gift card. This is your own real money leaving." },
  { when: "Weeks later", title: "The check is returned", text: "The bank finds it is fake and takes the full amount back out of your account." },
  { when: "The result", title: "You owe the bank", text: "The buyer has gone, and you still own the plot." },
];

const PAY_MODELS = [
  { name: "A fee that repeats", how: "Monthly, yearly or on renewal, for as long as the plot is listed.", paid: "Whether or not it sells", reward: "Earns more the longer the plot stays listed." },
  { name: "A single flat fee", how: "Paid once when the listing goes up.", paid: "Whether or not it sells", reward: "Earns the same on day one as on day one thousand." },
  { name: "Commission only", how: "A share of the price, taken at closing.", paid: "Only if it sells", reward: "Earns nothing unless a sale completes." },
  { name: "A fee and a commission", how: "A one-time fee up front, then a share at closing.", paid: "Partly up front, mostly on sale", reward: "Most of the income depends on a completed sale. This is how we are paid." },
];

const QUESTIONS = [
  { q: "Is the fee paid once, or does it repeat?", ours: "Once. Our listing fee is a one-time fee with no monthly or renewal charge. Current prices are on our selling page." },
  { q: "What else will I pay if it sells?", ours: "A 15% seller commission at closing. The cemetery’s own transfer fee is separate and is set by the cemetery." },
  { q: "What happens if I change my mind?", ours: "On our Pro and Featured options you can cancel at any time at no charge. On Starter, an early cancellation fee applies if you withdraw within 36 months." },
  { q: "Who speaks to buyers and checks the payment?", ours: "We do. We handle buyer contact, the paperwork and the coordination with the cemetery." },
  { q: "Can you promise it will sell?", ours: "No, and nobody honestly can. Some plots sell quickly; in our experience some take more than a year." },
];

const HELP = [
  { name: "AARP Fraud Watch Network Helpline", phone: "877-908-3360", hours: "Monday–Friday, 8 a.m.–8 p.m. Eastern", note: "Free. Trained fraud specialists help you decide whether something is a scam and what to do next.", href: SOURCES.aarpHelpline },
  { name: "National Elder Fraud Hotline", phone: "833-372-8311", hours: "Monday–Friday, 10 a.m.–6 p.m. Eastern", note: "Run by the U.S. Department of Justice for anyone aged 60 or over. English, Spanish and other languages.", href: SOURCES.elderHotline },
  { name: "Texas Attorney General", phone: "800-621-0508", hours: "Consumer Protection Hotline", note: "File a consumer complaint about a business or individual in Texas.", href: SOURCES.texasAg },
  { name: "Texas Department of Banking", phone: "877-276-5554", hours: "Toll-free", note: "For complaints about a perpetual care cemetery or a prepaid funeral contract.", href: SOURCES.texasBanking },
];

const faqsJson = SCAM_FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } }));
const jsonLd: Record<string, unknown>[] = [
  {
    "@context": "https://schema.org", "@type": "Article",
    headline: "Cemetery plot scams: a guide for seniors and families",
    description: SCAM_GUIDE_SEO.description,
    mainEntityOfPage: FULL, url: FULL, inLanguage: "en-US",
    datePublished: "2026-12-01", dateModified: "2026-12-01",
    isAccessibleForFree: true,
    audience: { "@type": "PeopleAudience", suggestedMinAge: 60 },
    author: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    publisher: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    about: ["Cemetery plot scams", "Fake check scams", "Elder fraud prevention", "Selling a cemetery plot safely", "Listing fees"],
    citation: [SOURCES.ftcFakeChecks, SOURCES.ftcOlderAdults, SOURCES.cemeteryExchange, SOURCES.aarpHelpline],
  },
  {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE}/guides` },
      { "@type": "ListItem", position: 3, name: "Cemetery Plot Scams", item: FULL },
    ],
  },
  { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqsJson },
];

function FeeCalculator() {
  const [fee, setFee] = useState("25");
  const [period, setPeriod] = useState<FeePeriod>("month");
  const [years, setYears] = useState(3);
  const total = recurringListingCost(Number(fee), period, years * 12);
  return (
    <div className="mt-10 border border-foreground/20 bg-background p-6 md:p-10">
      <p className={cn(eyebrow, "text-accent")}>Work it out for yourself</p>
      <h3 className="mt-3 font-display text-3xl text-foreground md:text-4xl">What would a repeating fee add up to?</h3>
      <p className={cn(small, "mt-3 max-w-3xl")}>Type in the fee you have been quoted. The figures shown to begin with are only an example, not any company’s price.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="grid gap-6 sm:grid-cols-3">
          <label className="block">
            <span className={cn(eyebrow, "text-foreground/70")}>The fee</span>
            <span className="mt-2 flex items-center border-b-2 border-foreground/40 focus-within:border-primary">
              <span className="font-display text-4xl text-foreground/60">$</span>
              <input inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value.replace(/[^0-9.]/g, ""))} aria-label="Fee amount in dollars" className="w-full bg-transparent py-2 pl-2 font-display text-4xl text-foreground outline-none" />
            </span>
          </label>
          <fieldset>
            <legend className={cn(eyebrow, "text-foreground/70")}>Charged every</legend>
            <div className="mt-3 flex gap-2">
              {(["month", "year"] as const).map((value) => (
                <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)} className={cn("min-h-12 flex-1 rounded-full border px-4 text-lg capitalize transition-colors", period === value ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 text-foreground hover:border-primary")}>{value}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className={cn(eyebrow, "text-foreground/70")}>Years listed</legend>
            <div className="mt-3 flex gap-2">
              {[1, 2, 3, 5].map((value) => (
                <button key={value} type="button" aria-pressed={years === value} onClick={() => setYears(value)} className={cn("min-h-12 flex-1 rounded-full border text-lg transition-colors", years === value ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 text-foreground hover:border-primary")}>{value}</button>
              ))}
            </div>
          </fieldset>
        </div>
        <div aria-live="polite" className="border-t border-foreground/20 pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
          <p className={cn(eyebrow, "text-primary")}>Total paid in {years} {years === 1 ? "year" : "years"}</p>
          <p className="mt-2 font-display text-6xl italic text-primary md:text-7xl">${total.toLocaleString("en-US")}</p>
          <p className={cn(small, "mt-2")}>whether or not the plot has sold.</p>
        </div>
      </div>
    </div>
  );
}

function MessageChecker() {
  const [ticked, setTicked] = useState<number[]>([]);
  const advice = checkerAdvice(ticked.length);
  const toggle = (i: number) => setTicked((list) => (list.includes(i) ? list.filter((n) => n !== i) : [...list, i]));
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <ul className="space-y-3 lg:col-span-7">
        {WARNING_SIGNS.map((sign, i) => {
          const on = ticked.includes(i);
          return (
            <li key={sign}>
              <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(i)} className={cn("flex min-h-16 w-full items-center gap-4 border px-5 py-4 text-left transition-colors", copy, on ? "border-accent bg-terracotta-light text-foreground" : "border-foreground/20 bg-background hover:border-primary")}>
                <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-2", on ? "border-accent bg-accent text-accent-foreground" : "border-foreground/40")}>{on && <Check aria-hidden className="h-5 w-5" />}</span>
                <span>{sign}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="lg:col-span-5">
        <div aria-live="polite" className={cn("sticky top-28 border-t-4 p-7 md:p-9", advice.level === "stop" ? "border-accent bg-terracotta-light" : advice.level === "pause" ? "border-gold bg-secondary" : "border-primary bg-sage-light")}>
          <p className={cn(eyebrow, "text-foreground/70")}>{ticked.length} of {WARNING_SIGNS.length} ticked</p>
          <p className="mt-3 font-display text-3xl leading-tight text-foreground md:text-4xl">{advice.headline}</p>
          <p className={cn(copy, "mt-4")}>{advice.body}</p>
          {advice.level !== "none" && (
            <a href="tel:+18779083360" className="mt-6 inline-flex min-h-14 items-center gap-3 rounded-full bg-primary px-7 text-lg font-semibold text-primary-foreground">
              <Phone aria-hidden className="h-5 w-5" /> AARP helpline · 877-908-3360
            </a>
          )}
          {ticked.length > 0 && (
            <button type="button" onClick={() => setTicked([])} className="mt-5 flex items-center gap-2 text-base text-foreground/70 underline underline-offset-4"><X aria-hidden className="h-4 w-4" /> Clear my answers</button>
          )}
        </div>
      </div>
    </div>
  );
}

/** The guide itself. `embedded` drops the page chrome so the homepage can hold it as a compartment. */
export const ScamGuideBody = ({ embedded = false }: { embedded?: boolean }) => {
  const Main = embedded ? "div" : "main";
  const [large, setLarge] = useState(false);

  useEffect(() => {
    const done = () => document.body.classList.remove("sg-print-card");
    window.addEventListener("afterprint", done);
    return () => { window.removeEventListener("afterprint", done); done(); };
  }, []);

  const printCard = () => { document.body.classList.add("sg-print-card"); window.print(); };
  const mailHref = `mailto:?subject=${encodeURIComponent("A guide to cemetery plot scams")}&body=${encodeURIComponent(`I thought this was worth reading before selling or buying a cemetery plot:\n\n${FULL}`)}`;

  return (
    <div data-large={large} className={cn("group/sg", !embedded && "flex min-h-screen flex-col bg-sand-light [&>footer]:mt-auto")}>
      {!embedded && <Seo {...SCAM_GUIDE_SEO} path={SCAM_GUIDE_PATH} type="article" jsonLd={jsonLd} />}
      {!embedded && <div className="sg-screen"><Navbar forceScrolled /></div>}

      {!embedded && <header className="sg-screen relative overflow-hidden bg-foreground pb-12 pt-24 text-background md:pb-16 md:pt-28">
        <div className="container relative mx-auto px-6">
          <div className="mx-auto grid max-w-7xl grid-cols-12 gap-x-6 gap-y-8 md:gap-y-10">
            <div className="col-span-12">
              <Button asChild variant="link" className="h-auto p-0 text-sm text-background/70"><Link to="/guides"><ArrowLeft className="mr-2 h-4 w-4" />All guides</Link></Button>
            </div>
            <div className="col-span-12 text-left lg:text-center">
              <p className={cn(eyebrow, "mb-5 text-gold")}>A free consumer guide · For older adults and their families</p>
              <h1 className="font-display text-[2.75rem] leading-[0.95] text-background sm:text-6xl md:text-7xl lg:text-8xl xl:text-[7.5rem]">
                <span className="block">Spot the scam</span>
                <span className="block"><span className="font-medium italic text-gold">before</span> it costs you.</span>
              </h1>
            </div>
            <div className="col-span-12 md:col-span-7 lg:col-span-6 lg:col-start-2">
              <p className="text-xl font-light leading-relaxed text-background/90 first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:font-display first-letter:text-7xl first-letter:leading-none first-letter:text-gold group-data-[large=true]/sg:text-2xl">
                Most people sell a cemetery plot once in their lives. The people who try to cheat them do it every day, and they follow a script. This guide sets that script out in plain English, using the words sellers themselves have reported, so that you can recognise it within the first message. It also explains something that is not a scam but is worth understanding before you pay anyone: how the companies that list plots are paid.
              </p>
              <div className={cn(eyebrow, "mt-6 flex flex-wrap items-center gap-3 text-background/70")}><span>By Texas Cemetery Brokers</span><span className="h-px w-8 bg-background/30" /><span>Reviewed {REVIEWED}</span><span className="h-px w-8 bg-background/30" /><span>12 minute read</span></div>
            </div>
            <aside className="col-span-12 border-background/25 md:col-span-5 md:border-l md:pl-8 lg:col-span-4">
              <div className="mb-6 flex aspect-[4/3] w-60 items-center justify-center rounded-sm bg-sand-light p-5 md:w-72"><img src={checkArt} alt="Illustration of a magnifying glass resting on a check" width={715} height={420} className="h-full w-full object-contain" /></div>
              <p className="font-display text-2xl italic leading-snug text-background md:text-[1.7rem]">A genuine buyer pays the price you agreed, speaks to you by phone, and finishes at the cemetery office.</p>
              <p className={cn(eyebrow, "mt-4 text-background/70")}>The whole guide in one sentence</p>
            </aside>
          </div>
        </div>
      </header>}
      {!embedded && (
        <a href="#overpayment" className="sg-screen block bg-accent text-accent-foreground">
          <span className="container mx-auto flex max-w-[1328px] items-center gap-4 px-6 py-5">
            <AlertTriangle aria-hidden className="h-8 w-8 shrink-0" />
            <span className="font-display text-2xl leading-tight md:text-3xl">A check for more than your price is not a mistake. <span className="italic">Do not deposit it.</span></span>
            <ArrowRight aria-hidden className="ml-auto hidden h-6 w-6 shrink-0 sm:block" />
          </span>
        </a>
      )}

      <Main>
        <div className="sg-screen">
          {/* Facts strip */}
          <div className="container mx-auto max-w-[1328px] px-6">
            <dl className="grid border-b border-foreground/25 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["$3 billion", "reported lost to fraud by Americans aged 60 and over in 2025"],
                ["5×", "the amount older adults reported losing in 2020"],
                ["$2,000", "the median loss reported by people aged 80 and over"],
                ["Weeks", "how long a fake check can take to be discovered by a bank"],
              ].map(([figure, label], i) => (
                <div key={figure} className={cn("py-6 sm:px-6", i > 0 && "border-t border-foreground/15 sm:border-t-0", i % 2 === 1 && "sm:border-l sm:border-foreground/15", i >= 2 && "sm:border-t lg:border-t-0", i > 0 && "lg:border-l lg:border-foreground/15")}>
                  <dt className="font-display text-5xl italic text-primary">{figure}</dt>
                  <dd className={cn(small, "mt-2")}>{label}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Figures from the <Ext href={SOURCES.ftcOlderAdults}>Federal Trade Commission’s 2025–2026 report on protecting older consumers</Ext> and its <Ext href={SOURCES.ftcFakeChecks}>guidance on fake checks</Ext>. They cover all fraud, not cemetery plots alone.
            </p>

            {/* Reading tools */}
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 border-b border-foreground/20 pb-8">
              <div role="group" aria-label="Text size" className="flex items-center gap-3">
                <span className={cn(eyebrow, "text-foreground/70")}>Text size</span>
                <button type="button" aria-pressed={!large} onClick={() => setLarge(false)} className={cn("min-h-12 rounded-full border px-5 text-base", !large ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 text-foreground")}>Standard</button>
                <button type="button" aria-pressed={large} onClick={() => setLarge(true)} className={cn("min-h-12 rounded-full border px-5 text-xl", large ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 text-foreground")}>Larger</button>
              </div>
              <button type="button" onClick={printCard} className="flex min-h-12 items-center gap-2 text-lg text-primary underline decoration-primary/40 underline-offset-4"><Printer aria-hidden className="h-5 w-5" /> Print the card to keep by the phone</button>
              <a href={mailHref} className="flex min-h-12 items-center gap-2 text-lg text-primary underline decoration-primary/40 underline-offset-4"><Mail aria-hidden className="h-5 w-5" /> Email this guide to someone</a>
            </div>
          </div>

          {/* Three rules */}
          <section aria-labelledby="three-rules" className="container mx-auto max-w-[1328px] px-6 py-12 md:py-16">
            <p className={cn(eyebrow, "text-accent")}>If you remember nothing else</p>
            <h2 id="three-rules" className="mt-3 font-display text-4xl leading-[1.05] text-foreground md:text-6xl">Three rules that stop <span className="italic text-primary">almost every one.</span></h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-0">
              {[
                ["Never send money back.", "No honest buyer pays more than the price and asks for the difference. If a check is for too much, it is not a mistake."],
                ["Finish at the cemetery office.", "The cemetery holds the ownership record. A sale is only complete when the cemetery has recorded the transfer."],
                ["Talk to one person first.", "Before money or documents move, tell a family member, your bank or a free helpline. Scams depend on you deciding alone."],
              ].map(([title, text], i) => (
                <li key={title} className={cn("md:px-8", i === 0 && "md:pl-0", i > 0 && "md:border-l md:border-foreground/20")}>
                  <span className="font-display text-7xl italic leading-none text-accent">{i + 1}</span>
                  <h3 className="mt-4 font-display text-3xl leading-tight text-foreground">{title}</h3>
                  <p className={cn(copy, "mt-3")}>{text}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Illustrated contents */}
          <div className="container mx-auto max-w-[1328px] px-6">
            <nav aria-label="In this guide" className="grid border-t border-foreground/20 py-8 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { n: "01", title: "The buyer who pays too much", href: "#overpayment" },
                { n: "02", title: "The buyer who will not call", href: "#text-only" },
                { n: "03", title: "The request for your details", href: "#your-details" },
                { n: "06", title: "Fees that keep running", href: "#listing-fees" },
              ].map((item, i) => (
                <a key={item.href} href={item.href} className={cn("group block px-4 py-5 lg:px-8", i > 0 && "border-t border-foreground/15 sm:border-t-0", i % 2 === 1 && "sm:border-l sm:border-foreground/15", i >= 2 && "sm:border-t lg:border-t-0", i > 0 && "lg:border-l lg:border-foreground/15")}>
                  <span className="flex items-baseline justify-between"><span className="font-display text-6xl italic leading-none text-primary/70">{item.n}</span><ArrowRight aria-hidden className="h-5 w-5 text-primary transition-transform motion-safe:group-hover:translate-x-1" /></span>
                  <span className="mt-4 block font-display text-2xl leading-snug text-foreground underline decoration-transparent underline-offset-4 group-hover:decoration-primary/40 lg:text-[1.7rem]">{item.title}</span>
                </a>
              ))}
            </nav>
          </div>

          <article className="container mx-auto max-w-[1328px] px-6">
            <Chapter id="overpayment" number="01" kicker="The most common one" title={<>The buyer who pays <span className="italic text-primary">too much.</span></>}>
              <P>A buyer agrees to your price almost at once. A check arrives in the post, often a cashier’s check, and it is made out for more than you asked. There is a reason ready: a secretary’s mistake, money meant for the funeral director, the cost of a casket. You are asked to pay the check in and send the difference back.</P>
              <P>The check is counterfeit. The <Ext href={SOURCES.ftcFakeChecks}>Federal Trade Commission</Ext> explains why this works: by law, banks have to make deposited funds available quickly, so the money shows in your account within a day or two. But a fake check can take weeks to be discovered. When it is, the bank takes the full amount back, and whatever you sent on has gone for good.</P>
              <Report report={SELLER_REPORTS.overpaidCheck} />
              <P>That seller did the right thing. Instead of paying the check in, they took it to their bank and explained what had happened.</P>
              <Report report={SELLER_REPORTS.bankAdvice} />
            </Chapter>

            {/* Check timeline */}
            <section aria-labelledby="check-timeline" className="border-t border-foreground/20 py-12 md:py-14">
              <p className={cn(eyebrow, "text-primary")}>How a fake check takes your money</p>
              <h3 id="check-timeline" className="mt-3 max-w-4xl font-display text-3xl leading-tight text-foreground md:text-5xl">“The funds are in my account” is <span className="italic text-accent">not</span> the same as “the check is good.”</h3>
              <ol className="relative mt-12 grid gap-8 md:grid-cols-5 md:gap-0">
                <span aria-hidden className="absolute left-[13px] top-2 h-[calc(100%-1rem)] w-px bg-foreground/25 md:left-0 md:top-[13px] md:h-px md:w-full" />
                {CHECK_STEPS.map((step, i) => {
                  const danger = i >= 2;
                  return (
                    <li key={step.title} className="relative pl-12 md:pl-0 md:pr-6">
                      <span className={cn("absolute left-0 top-0 flex h-7 w-7 items-center justify-center rounded-full border-2 bg-sand-light text-sm font-bold md:static", danger ? "border-accent text-accent" : "border-primary text-primary")}>{i + 1}</span>
                      <p className={cn(eyebrow, "md:mt-5", danger ? "text-accent" : "text-primary")}>{step.when}</p>
                      <p className="mt-2 font-display text-2xl leading-tight text-foreground">{step.title}</p>
                      <p className={cn(small, "mt-2")}>{step.text}</p>
                    </li>
                  );
                })}
              </ol>
              <DoInstead items={[
                "Never accept a check for more than the agreed price. Return it or tear it up.",
                "Never send money back to a buyer, or on to anyone the buyer names.",
                "Take any unexpected check to a teller at your bank and tell them exactly how you received it.",
                "Ask the buyer to pay at the cemetery office on the day of the transfer.",
              ]} />
            </section>

            <Chapter id="text-only" number="02" kicker="There is always a reason" title={<>The buyer who will <span className="italic text-primary">not call.</span></>}>
              <P>The first contact is a text message or an email. The buyer is out of town, overseas, working away, or unable to use the telephone. They cannot meet you at the cemetery, but they are keen, and they would like to settle everything now and “do the transfer later.”</P>
              <Report report={SELLER_REPORTS.textOnly} />
              <P>The Cemetery Exchange, a national listing service that keeps a public list of these approaches, puts it plainly: someone truly interested in your property will give you the courtesy of a phone call. Its owner told <Ext href={SOURCES.aarpSelling}>AARP</Ext> that a long-distance number is a red flag as well, because you would expect a buyer to have a local area code.</P>
              <P>There are honest exceptions. A son or daughter in another state may be arranging a burial for a parent, and some people are hard of hearing. But a genuine buyer in that position will still let the cemetery office handle the paperwork and the payment. The test is simple, and one seller found it worked immediately.</P>
              <Report report={SELLER_REPORTS.takeItToTheCemetery} />
            </Chapter>

            {/* Anatomy of a message */}
            <section aria-labelledby="anatomy" className="border-t border-foreground/20 py-12 md:py-14">
              <p className={cn(eyebrow, "text-primary")}>Anatomy of a scam message</p>
              <h3 id="anatomy" className="mt-3 max-w-4xl font-display text-3xl leading-tight text-foreground md:text-5xl">Four messages. <span className="italic text-accent">Four warning signs.</span></h3>
              <p className={cn(small, "mt-4 max-w-3xl")}>The wording below is taken from messages that sellers reported to The Cemetery Exchange’s scam alert list. The spelling and grammar are the senders’ own.</p>
              <ol className="mt-10 space-y-8">
                {MESSAGE_ANATOMY.map((m, i) => (
                  <li key={m.flag} className="grid gap-5 md:grid-cols-12 md:items-center md:gap-8">
                    <div className="md:col-span-7">
                      <div className="relative rounded-3xl rounded-bl-md border border-foreground/15 bg-background px-6 py-5 shadow-sm">
                        <p className={cn(copy, "text-foreground")}>{m.text}</p>
                        <span className="absolute -right-3 -top-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent font-display text-xl italic text-accent-foreground">{i + 1}</span>
                      </div>
                    </div>
                    <div className="border-l-2 border-accent pl-5 md:col-span-5">
                      <p className="flex items-center gap-2 font-display text-2xl text-foreground"><AlertTriangle aria-hidden className="h-5 w-5 shrink-0 text-accent" />{m.flag}</p>
                      <p className={cn(small, "mt-2")}>{m.note}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <DoInstead items={[
                "Let calls from numbers you do not know go to voicemail. A genuine buyer will leave a message.",
                "Do not reply to a text or email from someone you never gave your details to.",
                "Search the name, number or email address on The Cemetery Exchange’s scam alert list.",
                "Say: “I am happy to go ahead. We will complete it at the cemetery office.”",
              ]} />
            </section>

            <Chapter id="your-details" number="03" kicker="Your papers and your bank" title={<>The request for <span className="italic text-primary">your details.</span></>}>
              <P>Some approaches are not after a payment at first. They ask for your full name and address, the name of your bank, part of your Social Security number, or a photograph of your deed “to verify ownership with the cemetery.”</P>
              <P>Nobody needs the name of your bank to write you a check. And a buyer does not need your deed to confirm that you own the plot, because the deed is not the controlling record. The cemetery’s own records are. A buyer who wants to check ownership can telephone the cemetery office, and you can give the office permission to confirm it.</P>
              <Report report={SELLER_REPORTS.considerItSold} />
              <P>In that case the buyer went on to say the check would be for double the asking price, by a secretary’s mistake. The requests for details and the overpaid check are usually two halves of the same approach.</P>
              <DoInstead items={[
                "Do not give your bank’s name, account number or Social Security number to a buyer.",
                "Do not send a copy of your deed to someone you have not spoken to and cannot identify.",
                "Offer to have the cemetery office confirm ownership directly instead.",
              ]} />
            </Chapter>

            <Chapter id="buyer-waiting" number="04" kicker="The unexpected telephone call" title={<>The caller who already <span className="italic text-primary">has a buyer.</span></>}>
              <P>This one arrives the other way round. Someone you have never contacted telephones to say they have a buyer ready for your plot, sometimes at a surprisingly good price. All that is needed first is a fee: for a title search, a transfer, taxes or “processing.” They would like it today, by wire, gift card, cryptocurrency or a payment app.</P>
              <P>It is worth being careful with words here, because a fee is not in itself the sign of a scam. Honest listing websites charge fees. So do brokers, and so do we. The warning signs are the ones that surround it: you did not contact them, they promise a buyer or a price before anything is in writing, they press you to decide the same day, and they want to be paid in a way that cannot be traced or reversed.</P>
              <DoInstead items={[
                "Ask for the company’s name, street address and telephone number, then look them up yourself and call back.",
                "Ask for the agreement in writing and read it before you pay anything.",
                "Refuse to pay any business by gift card, wire transfer or cryptocurrency.",
                "Telephone the cemetery office and ask whether they know the company.",
              ]} />
            </Chapter>

            <Chapter id="for-buyers" number="05" kicker="If you are the one buying" title={<>The seller who does not <span className="italic text-primary">own the plot.</span></>}>
              <P>Buyers can be cheated too. A plot is advertised privately at an attractive price, the seller is in a hurry, and you are asked for a deposit to “hold” it before you have seen anything from the cemetery.</P>
              <P>When you buy a cemetery plot you are buying the right of burial in that space, and the record of who holds that right is kept by the cemetery, not by the county. That makes the check a simple one: ask the cemetery office, using the telephone number on the cemetery’s own website, whether the person selling is the owner of record and whether the space is unused and free to transfer.</P>
              <DoInstead items={[
                "Confirm the owner and the exact space with the cemetery office before paying anything.",
                "Ask the cemetery what its transfer fee is and who is expected to pay it.",
                "Pay when the transfer is being completed, not weeks beforehand.",
                "Keep the cemetery’s written confirmation that the space is now in your name.",
              ]} />
            </Chapter>
          </article>

          {/* Cemetery office band */}
          <section aria-labelledby="cemetery-office" className="my-4 bg-primary text-primary-foreground">
            <div className="container mx-auto grid max-w-[1328px] gap-8 px-6 py-14 md:grid-cols-12 md:items-center md:py-20">
              <div className="md:col-span-4">
                <div className="mx-auto aspect-square w-56 rounded-full bg-sand-light p-6 md:w-72"><img src={gatesArt} alt="" width={1024} height={1024} loading="lazy" className="h-full w-full object-contain" /></div>
              </div>
              <div className="md:col-span-8">
                <p className={cn(eyebrow, "text-primary-foreground/80")}>The one habit that defeats all five</p>
                <h2 id="cemetery-office" className="mt-4 font-display text-4xl leading-[1.05] md:text-6xl">Finish it at the <span className="italic">cemetery office.</span></h2>
                <p className="mt-6 max-w-3xl text-xl leading-relaxed text-primary-foreground/90 group-data-[large=true]/sg:text-2xl">Every scam in this guide needs the cemetery to be left out. The fake buyer will “do the transfer later.” The fake seller would rather you did not call. In Texas, a sale of burial rights has to be filed and recorded with the cemetery, and it is the cemetery’s record that decides who owns the space. If both people are willing to sit down at the office, the sale is almost certainly genuine.</p>
                <p className="mt-5 text-base text-primary-foreground/80">See <a href={SOURCES.texasCemeteryLaw} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Texas Health and Safety Code § 711.0381</a> and our <Link to="/cemetery-transfer-process-texas" className="underline underline-offset-4">guide to the transfer process</Link>.</p>
              </div>
            </div>
          </section>

          <article className="container mx-auto max-w-[1328px] px-6">
            <Chapter id="listing-fees" number="06" kicker="Not a scam, but worth understanding" title={<>Fees that keep <span className="italic text-primary">running.</span></>}>
              <P>Everything above is fraud. This chapter is about something different: ordinary, lawful businesses, and the way they are paid. We include it because an owner can lose money this way too: slowly, a little each month or each year, and without anyone having done anything wrong.</P>
              <P>Listing websites do a real job. For an owner who is comfortable taking calls and handling the sale themselves, a listing can be the right and the cheapest choice, and many are run by people who care about their customers. The Cemetery Exchange’s public scam list, which this guide relies on, is the best resource of its kind we know.</P>
              <P>But it is fair to ask one question of any company before you pay it: <strong className="font-semibold text-foreground">what is this business rewarded for?</strong> Where the fee repeats for as long as the plot is listed, the company earns more the longer your plot stays unsold. That does not make anyone dishonest. It does mean that the company is paid for the listing, not for the sale, and that the cost to you grows quietly with time.</P>
            </Chapter>

            <section aria-label="How listing services are paid" className="border-t border-foreground/20 py-12 md:py-14">
              <p className={cn(eyebrow, "text-primary")}>Four ways of being paid</p>
              <h3 className="mt-3 max-w-4xl font-display text-3xl leading-tight text-foreground md:text-5xl">How a company is paid tells you <span className="italic text-primary">what it is paid for.</span></h3>
              <div className="mt-10 grid border-t border-foreground/25 md:grid-cols-2 lg:grid-cols-4">
                {PAY_MODELS.map((m, i) => (
                  <div key={m.name} className={cn("border-b border-foreground/25 py-7 md:px-7", i === 0 && "md:pl-0", i % 2 === 1 && "md:border-l md:border-foreground/15", i === 2 && "lg:border-l lg:border-foreground/15")}>
                    <p className="font-display text-5xl italic leading-none text-accent">{String.fromCharCode(65 + i)}</p>
                    <h4 className="mt-4 font-display text-[1.7rem] leading-tight text-foreground">{m.name}</h4>
                    <p className={cn(small, "mt-3")}>{m.how}</p>
                    <p className={cn(eyebrow, "mt-5 text-foreground/60")}>You pay</p>
                    <p className={cn(small, "mt-1 text-foreground")}>{m.paid}</p>
                    <p className={cn(eyebrow, "mt-5 text-foreground/60")}>What it rewards</p>
                    <p className={cn(small, "mt-1 text-foreground")}>{m.reward}</p>
                  </div>
                ))}
              </div>
              <p className={cn(small, "mt-6 max-w-4xl")}>None of these is wrong, and each has a cost. Ours does too: you pay a fee before any sale has taken place. We would rather you knew that before you called us than discovered it afterwards.</p>

              <FeeCalculator />

              <div className="mt-14">
                <p className={cn(eyebrow, "text-accent")}>Ask before you pay anyone, including us</p>
                <h3 className="mt-3 font-display text-3xl leading-tight text-foreground md:text-5xl">Five questions, and our own answers.</h3>
                <dl className="mt-8 border-t border-foreground/25">
                  {QUESTIONS.map((item, i) => (
                    <div key={item.q} className="grid gap-3 border-b border-foreground/25 py-7 md:grid-cols-12 md:gap-8">
                      <dt className="flex gap-4 font-display text-2xl leading-snug text-foreground md:col-span-5 md:text-[1.7rem]"><span className="italic text-accent">{i + 1}.</span>{item.q}</dt>
                      <dd className="md:col-span-7"><p className={cn(eyebrow, "mb-2 text-primary")}>Texas Cemetery Brokers’ answer</p><p className={copy}>{item.ours}</p></dd>
                    </div>
                  ))}
                </dl>
                <p className={cn(small, "mt-6 max-w-4xl")}>Put the same five questions to any listing website or broker you are considering, and ask for the answers in writing. A good company will be glad you asked.</p>
              </div>
            </section>

            {/* Stories */}
            <section id="stories" aria-labelledby="stories-title" className="scroll-mt-28 border-t border-foreground/20 py-12 md:py-16">
              <p className={cn(eyebrow, "text-accent")}>What it sounds like from the other side of the table</p>
              <h2 id="stories-title" className="mt-3 font-display text-4xl leading-[1.05] text-foreground md:text-6xl">Three kitchen-table <span className="italic text-primary">stories.</span></h2>
              <div className="mt-10 grid gap-10 lg:grid-cols-3 lg:gap-0">
                {OWN_STORIES.map((story, i) => (
                  <figure key={story.title} className={cn("flex flex-col lg:px-8", i === 0 && "lg:pl-0", i > 0 && "border-t border-foreground/20 pt-10 lg:border-l lg:border-t-0 lg:pt-0")}>
                    {!story.real && <span className="mb-5 self-start rounded-full border border-primary/40 px-4 py-1.5 text-sm font-semibold text-primary">Illustrative example</span>}
                    <span aria-hidden className="font-display text-8xl leading-[0.6] text-accent">“</span>
                    <p className="font-display text-3xl leading-tight text-foreground">{story.title}</p>
                    <blockquote className={cn(copy, "mt-4 flex-1")}>{story.quote}</blockquote>
                    <figcaption className={cn(eyebrow, "mt-6 border-t border-foreground/20 pt-4 text-foreground/70")}>{story.who}</figcaption>
                  </figure>
                ))}
              </div>
              {OWN_STORIES.some((story) => !story.real) && (
                <p className={cn(small, "mt-8 max-w-4xl")}>The stories marked “Illustrative example” are written by us to show how these situations typically unfold. They are not the words of real people. The accounts quoted earlier in this guide are real and are linked to their source.</p>
              )}
            </section>

            {/* Checker */}
            <section id="check-a-message" aria-labelledby="checker-title" className="scroll-mt-28 border-t border-foreground/20 py-12 md:py-16">
              <p className={cn(eyebrow, "text-accent")}>A two-minute check</p>
              <h2 id="checker-title" className="mt-3 font-display text-4xl leading-[1.05] text-foreground md:text-6xl">Had a message or a call? <span className="italic text-primary">Check it here.</span></h2>
              <p className={cn(copy, "mb-10 mt-5 max-w-3xl")}>Tick every statement that is true of the person who contacted you. Nothing you tick is sent to us or stored anywhere.</p>
              <MessageChecker />
            </section>
          </article>

          {/* If it is happening now */}
          <section id="get-help" aria-labelledby="help-title" className="scroll-mt-28 bg-foreground text-background">
            <div className="container mx-auto max-w-[1328px] px-6 py-14 md:py-20">
              <div className="grid gap-10 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <p className={cn(eyebrow, "text-gold")}>If you think it is happening now</p>
                  <h2 id="help-title" className="mt-4 font-display text-4xl leading-[1.05] md:text-6xl">Stop. Then make <span className="italic text-gold">one call.</span></h2>
                  <ol className="mt-8 space-y-5">
                    {[
                      "Stop replying. You do not owe a stranger an explanation.",
                      "Do not deposit the check, and do not send money or gift cards.",
                      "If money has already gone, call your bank now on the number printed on your card.",
                      "Report it at ReportFraud.ftc.gov, and to your local police if you have lost money.",
                      "Forward scam texts to 7726 (SPAM), then block the number.",
                    ].map((text, i) => (
                      <li key={text} className="flex gap-4 text-lg leading-relaxed text-background/90 group-data-[large=true]/sg:text-[1.4rem]"><span className="font-display text-3xl italic leading-none text-gold">{i + 1}</span><span>{text}</span></li>
                    ))}
                  </ol>
                  <p className="mt-8 text-lg leading-relaxed text-background/80 group-data-[large=true]/sg:text-[1.4rem]">If this has happened to you, you are not foolish and you are not alone. These approaches are written by people who do nothing else, and they catch careful, intelligent people every day. Reporting it is what protects the next person.</p>
                </div>
                <div className="lg:col-span-7">
                  <ul className="grid gap-px overflow-hidden bg-background/20 sm:grid-cols-2">
                    {HELP.map((h) => (
                      <li key={h.name} className="bg-foreground p-6 md:p-8">
                        <p className={cn(eyebrow, "text-gold")}>{h.name}</p>
                        <a href={`tel:+1${h.phone.replace(/-/g, "")}`} className="mt-3 block font-display text-4xl text-background underline decoration-background/30 underline-offset-8 hover:decoration-background md:text-[2.6rem]">{h.phone}</a>
                        <p className="mt-3 text-base text-background/80">{h.hours}</p>
                        <p className="mt-2 text-base leading-relaxed text-background/80 group-data-[large=true]/sg:text-xl">{h.note}</p>
                        <a href={h.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-base text-gold underline underline-offset-4">Official page <ExternalLink aria-hidden className="h-4 w-4" /></a>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 grid gap-x-8 gap-y-4 md:grid-cols-3">
                    {[
                      ["Report fraud to the FTC", "ReportFraud.ftc.gov", SOURCES.ftcReport],
                      ["Report online fraud to the FBI", "ic3.gov", SOURCES.ic3],
                      ["Check a name or number", "The Cemetery Exchange scam list", SOURCES.cemeteryExchange],
                    ].map(([label, name, href]) => (
                      <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="block border-t border-background/30 pt-4">
                        <span className={cn(eyebrow, "block text-background/70")}>{label}</span>
                        <span className="mt-2 flex items-center gap-2 font-display text-xl text-background underline decoration-background/30 underline-offset-4">{name}<ExternalLink aria-hidden className="h-4 w-4 shrink-0" /></span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Printable card */}
        <section id="phone-card" aria-labelledby="card-title" className="container mx-auto max-w-[1328px] scroll-mt-28 px-6 py-14 md:py-20">
          <div className="sg-screen mb-8 flex flex-wrap items-end justify-between gap-6">
            <div className="flex items-end gap-6">
              <img src={phoneArt} alt="" width={730} height={400} loading="lazy" className="hidden w-40 md:block" />
              <div>
              <p className={cn(eyebrow, "text-accent")}>Print it, cut it out, keep it by the phone</p>
              <h2 id="card-title" className="mt-3 font-display text-4xl leading-[1.05] text-foreground md:text-6xl">The card by <span className="italic text-primary">the telephone.</span></h2>
            </div>
            </div>
            <Button type="button" size="lg" onClick={printCard} className="min-h-14 rounded-full px-8 text-lg"><Printer aria-hidden className="mr-2 h-5 w-5" /> Print this card</Button>
          </div>
          <div className="sg-card mx-auto max-w-4xl border-2 border-dashed border-foreground/40 bg-background p-3">
            <div className="border border-gold p-7 md:p-10">
              <div className="flex items-start justify-between gap-6">
                <div>
                  <p className={cn(eyebrow, "text-primary")}>Selling or buying a cemetery plot</p>
                  <p className="mt-2 font-display text-4xl leading-tight text-foreground md:text-5xl">Before I send money or papers</p>
                </div>
                <ShieldCheck aria-hidden className="h-12 w-12 shrink-0 text-primary" />
              </div>
              <ul className="mt-7 grid gap-x-10 gap-y-4 md:grid-cols-2">
                {[
                  "I will not send money back to a buyer, for any reason.",
                  "I will not accept a check for more than the price.",
                  "I will not give out my bank’s name or my Social Security number.",
                  "I will finish the sale at the cemetery office.",
                  "I will not pay anyone by gift card, wire or cryptocurrency.",
                  "I will talk to someone I trust before I decide.",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-3 text-xl leading-snug text-foreground"><span className="mt-1 h-6 w-6 shrink-0 rounded border-2 border-foreground/60" />{line}</li>
                ))}
              </ul>
              <div className="mt-8 grid gap-6 border-t border-foreground/25 pt-6 sm:grid-cols-3">
                {[["AARP fraud helpline", "877-908-3360"], ["Elder Fraud Hotline", "833-372-8311"], ["Texas Attorney General", "800-621-0508"]].map(([label, number]) => (
                  <div key={number}><p className={cn(eyebrow, "text-foreground/70")}>{label}</p><p className="mt-1 font-display text-3xl text-foreground">{number}</p></div>
                ))}
              </div>
              <div className="mt-6 grid gap-6 border-t border-foreground/25 pt-6 sm:grid-cols-2">
                <p className="text-lg text-foreground">My cemetery office: <span className="mt-6 block border-b border-foreground/50" /></p>
                <p className="text-lg text-foreground">Someone I trust: <span className="mt-6 block border-b border-foreground/50" /></p>
              </div>
              <p className="mt-6 text-sm text-foreground/70">From the free guide at texascemeterybrokers.com{SCAM_GUIDE_PATH}</p>
            </div>
          </div>
        </section>

        <div className="sg-screen">
          <article className="container mx-auto max-w-[1328px] px-6">
            <Chapter id="for-families" number="07" kicker="For sons, daughters and friends" title={<>How to raise it <span className="italic text-primary">without a lecture.</span></>}>
              <P>If a parent or a friend is selling a plot, the most useful thing you can offer is not a warning. It is company. Scams work by keeping one person alone with a decision and short of time.</P>
              <P>Ask to be told when a buyer turns up, “so we can go to the cemetery together.” Offer to be the second pair of eyes on any check or any message. Agree, in advance and without any drama, that nobody in the family sends money to anyone on the same day they are asked.</P>
              <P>And if something has already gone wrong, begin with the fact that it happens to a great many careful people. Embarrassment is the reason most of these losses are never reported, and the FTC’s own figures on older adults count only the cases that were.</P>
            </Chapter>

            <section id="faq" className="scroll-mt-28 border-t border-foreground/20 py-12 md:py-16">
              <p className={cn(eyebrow, "text-primary")}>Common questions</p>
              <h2 className="mt-3 font-display text-4xl leading-[1.05] text-foreground md:text-6xl">Common questions, answered</h2>
              <div className="mt-8 divide-y divide-foreground/20 border-y border-foreground/20">
                {SCAM_FAQS.map((f) => (
                  <details key={f.q} className="group py-6">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-6 font-display text-2xl leading-snug text-foreground marker:hidden md:text-[1.7rem]">{f.q}<span aria-hidden className="mt-1 shrink-0 text-3xl leading-none text-primary transition-transform group-open:rotate-45">+</span></summary>
                    <p className={cn(copy, "mt-4 max-w-4xl")}>{f.a}</p>
                  </details>
                ))}
              </div>
            </section>

            <section aria-labelledby="about-guide" className="grid gap-10 border-t border-foreground/20 py-12 md:grid-cols-2 md:py-16">
              <div>
                <p className={cn(eyebrow, "text-primary")}>About this guide</p>
                <h2 id="about-guide" className="mt-3 font-display text-3xl leading-tight text-foreground md:text-4xl">Who wrote it, and why you should weigh that.</h2>
                <p className={cn(small, "mt-5")}>This guide is written and kept up to date by Texas Cemetery Brokers, working with Bayer Cemetery Brokers, established in 1996. We are a brokerage, which means we earn our living when people sell through us. We have tried to write it so that it is just as useful to someone who never does. The seller accounts linked to The Cemetery Exchange are quoted as they were published and are not our own customers.</p>
                <p className={cn(small, "mt-4")}>It is free to print, quote and link to. If you find something out of date, or have had an approach that is not described here, please tell us at <a href="mailto:info@texascemeterybrokers.com" className="font-medium text-primary underline underline-offset-4">info@texascemeterybrokers.com</a> or <a href="tel:+12142304740" className="font-medium text-primary underline underline-offset-4">(214) 230-4740</a>.</p>
                <p className={cn(small, "mt-4")}>If you would rather not deal with strangers yourself, <Link to="/sell" className="font-medium text-primary underline underline-offset-4">this is how selling through us works</Link>.</p>
              </div>
              <div>
                <p className={cn(eyebrow, "text-primary")}>Sources</p>
                <ul className="mt-5 space-y-4">
                  {[
                    ["Federal Trade Commission", "How to spot, avoid and report fake check scams", SOURCES.ftcFakeChecks],
                    ["Federal Trade Commission", "Protecting Older Consumers 2025–2026: report to Congress, October 2026", SOURCES.ftcOlderAdults],
                    ["Federal Trade Commission", "How to recognize and report spam text messages", SOURCES.ftcSpamTexts],
                    ["The Cemetery Exchange", "Current scam alerts, a public list of reported approaches", SOURCES.cemeteryExchange],
                    ["AARP", "How to sell a burial plot you’re never going to use", SOURCES.aarpSelling],
                    ["AARP", "Fraud Watch Network Helpline", SOURCES.aarpHelpline],
                    ["U.S. Department of Justice", "National Elder Fraud Hotline", SOURCES.elderHotline],
                    ["Texas Legislature", "Health and Safety Code, Chapter 711", SOURCES.texasCemeteryLaw],
                  ].map(([org, title, href]) => (
                    <li key={href} className={small}><span className="text-foreground">{org}.</span> <Ext href={href}>{title}</Ext></li>
                  ))}
                </ul>
              </div>
            </section>

            <aside className="mb-16 border-t border-foreground/20 pt-7 text-sm leading-relaxed text-muted-foreground">
              <p><strong className="text-foreground">General information only.</strong> This guide is not legal or financial advice. Telephone numbers and opening hours were checked in {REVIEWED} and can change; confirm them on the official pages linked above. Texas Cemetery Brokers is not affiliated with AARP, the Federal Trade Commission, the Department of Justice or The Cemetery Exchange, and none of them has endorsed this guide.</p>
            </aside>
          </article>
        </div>
      </Main>
      {!embedded && <div className="sg-screen [&>footer]:mt-0"><Footer /></div>}
    </div>
  );
};

const GuideCemeteryPlotScams = () => <ScamGuideBody />;

export default GuideCemeteryPlotScams;
