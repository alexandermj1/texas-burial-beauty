import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ExternalLink, Mail, Phone, Printer, ShieldCheck, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import ScamEvidence, { ScamPlatformNote } from "@/components/ScamEvidence";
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
import phoneArt from "@/assets/scam-guide/telephone-clean.png";
import gatesArt from "@/assets/transfer/cemetery-gates.png";

const SITE = "https://texascemeterybrokers.com";
const FULL = `${SITE}${SCAM_GUIDE_PATH}`;
const REVIEWED = "December 2026";

// Body copy is deliberately large; the "Larger text" switch steps it up again.
const copy = "text-lg leading-[1.8] text-foreground/85 group-data-[large=true]/sg:text-[1.4rem] group-data-[large=true]/sg:leading-[1.75]";
const small = "text-base leading-relaxed text-foreground/75 group-data-[large=true]/sg:text-xl";
const eyebrow = "text-sm font-semibold";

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

const Chapter = ({ id, number, kicker, title, children }: { id: string; number: string; kicker: string; title: ReactNode; children: ReactNode }) => (
  <section id={id} className="scroll-mt-28 border-t border-foreground/15 py-14 md:py-20">
    <div className="mx-auto max-w-3xl">
      <div className="text-center">
        <p className="mb-3 text-base font-semibold text-primary">{Number(number)}. {kicker}</p>
        <h2 className="font-display text-4xl leading-[1.05] text-foreground md:text-5xl">{title}</h2>
      </div>
      <div className="mt-8 min-w-0">{children}</div>
    </div>
  </section>
);

const Report = ({ report }: { report: SellerReport }) => (
  <figure className="my-8 rounded-3xl bg-muted p-6 text-center md:p-8">
    <blockquote className="text-xl leading-relaxed text-foreground md:text-2xl group-data-[large=true]/sg:text-3xl">“{report.quote}”</blockquote>
    <figcaption className={cn(small, "mt-4")}>{report.context}. Reported to The Cemetery Exchange and published on its scam alert list.</figcaption>
  </figure>
);

const DoInstead = ({ items, title = "What to do instead" }: { items: string[]; title?: string }) => (
  <div className="mx-auto mt-8 max-w-3xl rounded-3xl border border-primary/25 p-6 md:p-8">
    <p className="text-center font-display text-2xl text-foreground">{title}</p>
    <ul className="mt-5 space-y-3">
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
    <div className="mx-auto mt-12 max-w-4xl rounded-3xl bg-muted p-6 text-center md:p-10">
      <p className={cn(eyebrow, "text-center text-primary")}>Work it out for yourself</p>
      <h3 className="mx-auto mt-3 text-center font-display text-3xl text-foreground md:text-4xl">What would a repeating fee add up to?</h3>
      <p className={cn(small, "mx-auto mt-3 max-w-2xl")}>Type in the fee you have been quoted. The figures shown to begin with are only an example, not any company’s price.</p>
      <div className="mt-8 grid gap-8">
        <div className="grid gap-6 sm:grid-cols-3">
          <label className="block">
            <span className={cn(eyebrow, "text-foreground/70")}>The fee</span>
            <span className="mt-2 flex items-center border-b-2 border-foreground/40 focus-within:border-primary">
              <span className="font-display text-4xl text-foreground/60">$</span>
              <input inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value.replace(/[^0-9.]/g, ""))} aria-label="Fee amount in dollars" className="w-full bg-transparent py-2 pl-2 text-center font-display text-4xl text-foreground outline-none" />
            </span>
          </label>
          <fieldset>
            <legend className={cn(eyebrow, "text-foreground/70")}>Charged every</legend>
            <div className="mt-3 flex gap-2">
              {(["month", "year"] as const).map((value) => (
                <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)} className={cn("min-h-12 flex-1 rounded-full border px-4 text-lg capitalize transition-colors", period === value ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 bg-background text-foreground hover:border-primary")}>{value}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className={cn(eyebrow, "text-foreground/70")}>Years listed</legend>
            <div className="mt-3 flex gap-2">
              {[1, 2, 3, 5].map((value) => (
                <button key={value} type="button" aria-pressed={years === value} onClick={() => setYears(value)} className={cn("min-h-12 flex-1 rounded-full border text-lg transition-colors", years === value ? "border-primary bg-primary text-primary-foreground" : "border-foreground/30 bg-background text-foreground hover:border-primary")}>{value}</button>
              ))}
            </div>
          </fieldset>
        </div>
        <div aria-live="polite" className="border-t border-foreground/20 pt-6">
          <p className={cn(eyebrow, "text-center text-primary")}>Total paid in {years} {years === 1 ? "year" : "years"}</p>
          <p className="mt-2 font-display text-6xl text-primary md:text-7xl">${total.toLocaleString("en-US")}</p>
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
    <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-12">
      <ul className="space-y-3 lg:col-span-7">
        {WARNING_SIGNS.map((sign, i) => {
          const on = ticked.includes(i);
          return (
            <li key={sign}>
              <button type="button" role="checkbox" aria-checked={on} onClick={() => toggle(i)} className={cn("flex min-h-16 w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left transition-colors", copy, on ? "border-accent bg-accent/10 text-foreground" : "border-foreground/20 bg-background hover:border-primary")}>
                <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-2", on ? "border-accent bg-accent text-accent-foreground" : "border-foreground/40")}>{on && <Check aria-hidden className="h-5 w-5" />}</span>
                <span>{sign}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="lg:col-span-5">
        <div aria-live="polite" className={cn("sticky top-28 flex flex-col items-center rounded-3xl p-7 text-center md:p-9", advice.level === "stop" ? "bg-accent/10" : advice.level === "pause" ? "bg-muted" : "bg-primary/10")}>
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
    <div data-large={large} className={cn("sg-clean group/sg", !embedded && "flex min-h-screen flex-col [&>footer]:mt-auto")}>
      {!embedded && <Seo {...SCAM_GUIDE_SEO} path={SCAM_GUIDE_PATH} type="article" jsonLd={jsonLd} />}
      {!embedded && <div className="sg-screen"><Navbar forceScrolled /></div>}

      {!embedded && (
        <header className="sg-screen pt-24 md:pt-28">
          <div className="container mx-auto max-w-[1328px] px-6">
            <div className="rounded-[2rem] bg-muted px-6 py-14 text-center md:py-20">
              <Button asChild variant="link" className="h-auto p-0 text-sm text-muted-foreground"><Link to="/guides"><ArrowLeft className="mr-2 h-4 w-4" />All guides</Link></Button>
              <p className="mx-auto mt-6 flex w-fit items-center gap-2 rounded-full bg-accent/10 px-4 py-1.5 text-sm font-semibold text-accent"><AlertTriangle aria-hidden className="h-4 w-4" />Consumer warning</p>
              <h1 className="mx-auto mt-5 max-w-4xl font-display text-[2.6rem] leading-[1.05] text-foreground sm:text-5xl md:text-7xl">Cemetery Property Scam Warning</h1>
              <p className="mx-auto mt-6 max-w-2xl text-xl leading-relaxed text-muted-foreground md:text-2xl group-data-[large=true]/sg:text-3xl">How to spot a fake buyer or seller, what to do, and who to call. A free guide for older adults and their families.</p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <a href="#check-a-message" className="inline-flex min-h-14 items-center gap-3 rounded-full bg-primary px-8 text-lg font-semibold text-primary-foreground">Check a message or call <ArrowRight aria-hidden className="h-5 w-5" /></a>
                <a href="#get-help" className="inline-flex min-h-14 items-center gap-3 rounded-full border border-foreground/25 bg-background px-8 text-lg font-semibold text-foreground"><Phone aria-hidden className="h-5 w-5" />Who to call</a>
              </div>
              <p className="mt-8 text-sm text-muted-foreground">Texas Cemetery Brokers · Reviewed {REVIEWED} · 12 minute read</p>
            </div>
          </div>
        </header>
      )}
      <div className="sg-screen container mx-auto max-w-[1328px] px-6 pb-12 pt-4">
        <a href="#overpayment" className="flex items-center justify-center gap-4 rounded-3xl bg-accent/10 px-6 py-5 text-center text-accent">
          <AlertTriangle aria-hidden className="hidden h-7 w-7 shrink-0 sm:block" />
          <span className="text-xl font-semibold leading-snug md:text-2xl">A check for more than your price is not a mistake. Do not deposit it.</span>
        </a>
        <div className="mt-10"><ScamPlatformNote /></div>
      </div>

      <Main>
        <div className="sg-screen">
          <div className="container mx-auto max-w-[1328px] px-6 pb-14 md:pb-20"><ScamEvidence /></div>

          {/* Facts strip */}
          <div className="container mx-auto max-w-[1328px] px-6">
            <dl className="grid border-y border-foreground/15 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["$3 billion", "reported lost to fraud by Americans aged 60 and over in 2025"],
                ["5×", "the amount older adults reported losing in 2020"],
                ["$2,000", "the median loss reported by people aged 80 and over"],
                ["Weeks", "how long a fake check can take to be discovered by a bank"],
              ].map(([figure, label], i) => (
                <div key={figure} className={cn("py-6 text-center sm:px-6", i > 0 && "border-t border-foreground/15 sm:border-t-0", i % 2 === 1 && "sm:border-l sm:border-foreground/15", i >= 2 && "sm:border-t lg:border-t-0", i > 0 && "lg:border-l lg:border-foreground/15")}>
                  <dt className="font-display text-5xl text-primary">{figure}</dt>
                  <dd className={cn(small, "mt-2")}>{label}</dd>
                </div>
              ))}
            </dl>
            <p className="mx-auto mt-3 max-w-3xl text-center text-sm leading-relaxed text-muted-foreground">
              Figures from the <Ext href={SOURCES.ftcOlderAdults}>Federal Trade Commission’s 2025–2026 report on protecting older consumers</Ext> and its <Ext href={SOURCES.ftcFakeChecks}>guidance on fake checks</Ext>. They cover all fraud, not cemetery plots alone.
            </p>

            {/* Reading tools */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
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
            <p className={cn(eyebrow, "text-center text-primary")}>If you remember nothing else</p>
            <h2 id="three-rules" className="mx-auto mt-3 text-center font-display text-4xl leading-[1.05] text-foreground md:text-5xl">Three rules that stop <span>almost every one.</span></h2>
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {[
                ["Never send money back.", "No honest buyer pays more than the price and asks for the difference. If a check is for too much, it is not a mistake."],
                ["Finish at the cemetery office.", "The cemetery holds the ownership record. A sale is only complete when the cemetery has recorded the transfer."],
                ["Talk to one person first.", "Before money or documents move, tell a family member, your bank or a free helpline. Scams depend on you deciding alone."],
              ].map(([title, text], i) => (
                <li key={title} className="flex flex-col items-center rounded-3xl bg-muted p-8 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary font-display text-2xl text-primary-foreground">{i + 1}</span>
                  <h3 className="mt-5 font-display text-3xl leading-tight text-foreground">{title}</h3>
                  <p className={cn(copy, "mt-3")}>{text}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Contents */}
          <div className="container mx-auto max-w-[1328px] px-6 pb-14 text-center md:pb-20">
            <p className={cn(eyebrow, "text-primary")}>In this guide</p>
            <nav aria-label="In this guide" className="mx-auto mt-5 flex max-w-4xl flex-wrap justify-center gap-3">
              {[
                ["The buyer who pays too much", "#overpayment"],
                ["The buyer who will not call", "#text-only"],
                ["The request for your details", "#your-details"],
                ["The caller who already has a buyer", "#buyer-waiting"],
                ["The seller who does not own the plot", "#for-buyers"],
                ["Fees that keep running", "#listing-fees"],
                ["Choosing a listing site", "#listing-sites"],
                ["Check a message", "#check-a-message"],
                ["Who to call", "#get-help"],
              ].map(([title, href]) => (
                <a key={href} href={href} className="inline-flex min-h-12 items-center rounded-full border border-foreground/20 px-5 text-lg text-foreground transition-colors hover:border-primary hover:text-primary">{title}</a>
              ))}
            </nav>
          </div>

          <article className="container mx-auto max-w-[1328px] px-6">
            <Chapter id="overpayment" number="01" kicker="The most common one" title={<>The buyer who pays <span>too much.</span></>}>
              <P>A buyer agrees to your price almost at once. A check arrives in the post, often a cashier’s check, and it is made out for more than you asked. There is a reason ready: a secretary’s mistake, money meant for the funeral director, the cost of a casket. You are asked to pay the check in and send the difference back.</P>
              <P>The check is counterfeit. The <Ext href={SOURCES.ftcFakeChecks}>Federal Trade Commission</Ext> explains why this works: by law, banks have to make deposited funds available quickly, so the money shows in your account within a day or two. But a fake check can take weeks to be discovered. When it is, the bank takes the full amount back, and whatever you sent on has gone for good.</P>
              <Report report={SELLER_REPORTS.overpaidCheck} />
              <P>That seller did the right thing. Instead of paying the check in, they took it to their bank and explained what had happened.</P>
              <Report report={SELLER_REPORTS.bankAdvice} />
            </Chapter>

            {/* Check timeline */}
            <section aria-labelledby="check-timeline" className="border-t border-foreground/20 py-12 md:py-14">
              <p className={cn(eyebrow, "text-center text-primary")}>How a fake check takes your money</p>
              <h3 id="check-timeline" className="mx-auto mt-3 text-center max-w-4xl font-display text-3xl leading-tight text-foreground md:text-5xl">“The funds are in my account” is <span>not</span> the same as “the check is good.”</h3>
              <ol className="relative mt-12 grid gap-8 md:grid-cols-5 md:gap-0">
                <span aria-hidden className="absolute left-[13px] top-2 h-[calc(100%-1rem)] w-px bg-foreground/25 md:left-0 md:top-[13px] md:h-px md:w-full" />
                {CHECK_STEPS.map((step, i) => {
                  const danger = i >= 2;
                  return (
                    <li key={step.title} className="relative pl-12 md:px-3 md:text-center">
                      <span className={cn("absolute left-0 top-0 flex h-7 w-7 items-center justify-center rounded-full border-2 bg-background text-sm font-bold md:static md:mx-auto", danger ? "border-accent text-accent" : "border-primary text-primary")}>{i + 1}</span>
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

            <Chapter id="text-only" number="02" kicker="There is always a reason" title={<>The buyer who will <span>not call.</span></>}>
              <P>The first contact is a text message or an email. The buyer is out of town, overseas, working away, or unable to use the telephone. They cannot meet you at the cemetery, but they are keen, and they would like to settle everything now and “do the transfer later.”</P>
              <Report report={SELLER_REPORTS.textOnly} />
              <P>The Cemetery Exchange, a national listing service that keeps a public list of these approaches, puts it plainly: someone truly interested in your property will give you the courtesy of a phone call. Its owner told <Ext href={SOURCES.aarpSelling}>AARP</Ext> that a long-distance number is a red flag as well, because you would expect a buyer to have a local area code.</P>
              <P>There are honest exceptions. A son or daughter in another state may be arranging a burial for a parent, and some people are hard of hearing. But a genuine buyer in that position will still let the cemetery office handle the paperwork and the payment. The test is simple, and one seller found it worked immediately.</P>
              <Report report={SELLER_REPORTS.takeItToTheCemetery} />
            </Chapter>

            {/* Anatomy of a message */}
            <section aria-labelledby="anatomy" className="border-t border-foreground/20 py-12 md:py-14">
              <p className={cn(eyebrow, "text-center text-primary")}>Anatomy of a scam message</p>
              <h3 id="anatomy" className="mx-auto mt-3 text-center max-w-4xl font-display text-3xl leading-tight text-foreground md:text-5xl">Four messages. <span>Four warning signs.</span></h3>
              <p className={cn(small, "mx-auto mt-4 max-w-3xl text-center")}>The wording below is taken from messages that sellers reported to The Cemetery Exchange’s scam alert list. The spelling and grammar are the senders’ own.</p>
              <ol className="mx-auto mt-10 max-w-5xl space-y-8">
                {MESSAGE_ANATOMY.map((m, i) => (
                  <li key={m.flag} className="grid gap-5 md:grid-cols-12 md:items-center md:gap-8">
                    <div className="md:col-span-7">
                      <div className="relative rounded-3xl rounded-bl-md border border-foreground/15 bg-background px-6 py-5 shadow-sm">
                        <p className={cn(copy, "text-foreground")}>{m.text}</p>
                        <span className="absolute -right-3 -top-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent font-display text-xl text-accent-foreground">{i + 1}</span>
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
                "Search the name, number or email address on The Cemetery Exchange’s scam alert list (thecemeteryexchange.com).",
                "Say: “I am happy to go ahead. We will complete it at the cemetery office.”",
              ]} />
            </section>

            <Chapter id="your-details" number="03" kicker="Your papers and your bank" title={<>The request for <span>your details.</span></>}>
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

            <Chapter id="buyer-waiting" number="04" kicker="The unexpected telephone call" title={<>The caller who already <span>has a buyer.</span></>}>
              <P>This one arrives the other way round. Someone you have never contacted telephones to say they have a buyer ready for your plot, sometimes at a surprisingly good price. All that is needed first is a fee: for a title search, a transfer, taxes or “processing.” They would like it today, by wire, gift card, cryptocurrency or a payment app.</P>
              <P>It is worth being careful with words here, because a fee is not in itself the sign of a scam. Honest listing websites charge fees. So do brokers, and so do we. The warning signs are the ones that surround it: you did not contact them, they promise a buyer or a price before anything is in writing, they press you to decide the same day, and they want to be paid in a way that cannot be traced or reversed.</P>
              <DoInstead items={[
                "Ask for the company’s name, street address and telephone number, then look them up yourself and call back.",
                "Ask for the agreement in writing and read it before you pay anything.",
                "Refuse to pay any business by gift card, wire transfer or cryptocurrency.",
                "Telephone the cemetery office and ask whether they know the company.",
              ]} />
            </Chapter>

            <Chapter id="for-buyers" number="05" kicker="If you are the one buying" title={<>The seller who does not <span>own the plot.</span></>}>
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
            <div className="container mx-auto max-w-3xl px-6 py-14 text-center md:py-20">
              <div className="mx-auto aspect-square w-40 rounded-full bg-background p-5 md:w-48"><img src={gatesArt} alt="" width={1024} height={1024} loading="lazy" className="h-full w-full object-contain" /></div>
              <p className={cn(eyebrow, "mt-8 text-primary-foreground/80")}>The one habit that defeats all five</p>
              <h2 id="cemetery-office" className="mt-4 font-display text-4xl leading-[1.05] md:text-5xl">Finish it at the cemetery office.</h2>
              <p className="mt-6 text-xl leading-relaxed text-primary-foreground/90 group-data-[large=true]/sg:text-2xl">Every scam in this guide needs the cemetery to be left out. The fake buyer will “do the transfer later.” The fake seller would rather you did not call. In Texas, a sale of burial rights has to be filed and recorded with the cemetery, and it is the cemetery’s record that decides who owns the space. If both people are willing to sit down at the office, the sale is almost certainly genuine.</p>
              <p className="mt-5 text-base text-primary-foreground/80">See <a href={SOURCES.texasCemeteryLaw} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">Texas Health and Safety Code § 711.0381</a> and our <Link to="/cemetery-transfer-process-texas" className="underline underline-offset-4">guide to the transfer process</Link>.</p>
            </div>
          </section>

          <article className="container mx-auto max-w-[1328px] px-6">
            <Chapter id="listing-fees" number="06" kicker="Not a scam, but worth understanding" title={<>Fees that keep <span>running.</span></>}>
              <P>Everything above is fraud. This chapter is about something different: ordinary, lawful businesses, and the way they are paid. We include it because an owner can lose money this way too: slowly, a little each month or each year, and without anyone having done anything wrong.</P>
              <P>Listing websites do a real job. For an owner who is comfortable taking calls and handling the sale themselves, a listing can be the right and the cheapest choice, and many are run by people who care about their customers. The Cemetery Exchange’s public scam list, which this guide relies on, is the best resource of its kind we know.</P>
              <P>But it is fair to ask one question of any company before you pay it: <strong className="font-semibold text-foreground">what is this business rewarded for?</strong> Where the fee repeats for as long as the plot is listed, the company earns more the longer your plot stays unsold. That does not make anyone dishonest. It does mean that the company is paid for the listing, not for the sale, and that the cost to you grows quietly with time.</P>
            </Chapter>

            <section aria-label="How listing services are paid" className="border-t border-foreground/20 py-12 md:py-14">
              <p className={cn(eyebrow, "text-center text-primary")}>Four ways of being paid</p>
              <h3 className="mx-auto mt-3 text-center max-w-4xl font-display text-3xl leading-tight text-foreground md:text-5xl">How a company is paid tells you <span>what it is paid for.</span></h3>
              <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {PAY_MODELS.map((m, i) => (
                  <div key={m.name} className="flex flex-col items-center rounded-3xl bg-muted p-7 text-center">
                    <p className="flex h-12 w-12 items-center justify-center rounded-full bg-primary font-display text-2xl text-primary-foreground">{String.fromCharCode(65 + i)}</p>
                    <h4 className="mt-4 font-display text-[1.7rem] leading-tight text-foreground">{m.name}</h4>
                    <p className={cn(small, "mt-3")}>{m.how}</p>
                    <p className={cn(eyebrow, "mt-5 text-foreground/60")}>You pay</p>
                    <p className={cn(small, "mt-1 text-foreground")}>{m.paid}</p>
                    <p className={cn(eyebrow, "mt-5 text-foreground/60")}>What it rewards</p>
                    <p className={cn(small, "mt-1 text-foreground")}>{m.reward}</p>
                  </div>
                ))}
              </div>
              <p className={cn(small, "mx-auto mt-6 max-w-3xl text-center")}>None of these is wrong, and each has a cost. Ours does too: you pay a fee before any sale has taken place. We would rather you knew that before you called us than discovered it afterwards.</p>

              <FeeCalculator />

              <div className="mt-14">
                <p className={cn(eyebrow, "text-center text-primary")}>Ask before you pay anyone, including us</p>
                <h3 className="mx-auto mt-3 text-center font-display text-3xl leading-tight text-foreground md:text-5xl">Five questions, and our own answers.</h3>
                <dl className="mx-auto mt-8 max-w-3xl border-t border-foreground/20">
                  {QUESTIONS.map((item, i) => (
                    <div key={item.q} className="border-b border-foreground/20 py-7 text-center">
                      <dt className="font-display text-2xl leading-snug text-foreground md:text-[1.7rem]">{i + 1}. {item.q}</dt>
                      <dd className="mt-4"><p className={cn(eyebrow, "mb-2 text-primary")}>Texas Cemetery Brokers’ answer</p><p className={copy}>{item.ours}</p></dd>
                    </div>
                  ))}
                </dl>
                <p className={cn(small, "mx-auto mt-6 max-w-3xl text-center")}>Put the same five questions to any listing website or broker you are considering, and ask for the answers in writing. A good company will be glad you asked.</p>
              </div>
            </section>

            {/* Choosing a listing site */}
            <Chapter id="listing-sites" number="07" kicker="If you would rather sell it yourself" title="Choose a listing site run by real people.">
              <P>A classified listing can be a sensible, low-cost way to sell a plot, provided the website is run by people you can reach. Before you pay for a listing, telephone the company during business hours. See whether a person answers, or calls you back, and put the five questions above to them.</P>
              <DoInstead title="Before you list anywhere" items={[
                "Call the telephone number on the website. A real business answers, or returns the call.",
                "Ask how long it has been operating and how many plots it has helped to sell.",
                "Ask whether your telephone number and email address will be shown to the public.",
                "Ask whether it warns its sellers about scams, and what it does when one is reported.",
              ]} />
              <P className="mt-8">Two long-running services that owners often use are The Cemetery Exchange, a listing service founded in 2011 that publishes the scam alert list quoted in this guide, and Grave Solutions, which has listed cemetery property for resale for many years. Both are established businesses run by people you can telephone. We are not connected with either, and we receive nothing for mentioning them.</P>
              <P>Wherever you advertise, the approaches described in this guide can still reach you, because they are sent to anyone whose contact details are public. A good listing site does not prevent them. It tells you about them, and it picks up the telephone.</P>
            </Chapter>

            {/* Stories */}
            <section id="stories" aria-labelledby="stories-title" className="scroll-mt-28 border-t border-foreground/20 py-12 md:py-16">
              <p className={cn(eyebrow, "text-center text-primary")}>What it sounds like from the other side of the table</p>
              <h2 id="stories-title" className="mx-auto mt-3 text-center font-display text-4xl leading-[1.05] text-foreground md:text-5xl">Three kitchen-table <span>stories.</span></h2>
              <div className="mt-10 grid gap-6 lg:grid-cols-3">
                {OWN_STORIES.map((story) => (
                  <figure key={story.title} className="flex flex-col items-center rounded-3xl bg-muted p-8 text-center">
                    {!story.real && <span className="mb-5 rounded-full border border-primary/40 px-4 py-1.5 text-sm font-semibold text-primary">Illustrative example</span>}
                    <p className="font-display text-3xl leading-tight text-foreground">{story.title}</p>
                    <blockquote className={cn(copy, "mt-4 flex-1")}>{story.quote}</blockquote>
                    <figcaption className={cn(eyebrow, "mt-6 w-full border-t border-foreground/20 pt-4 text-foreground/70")}>{story.who}</figcaption>
                  </figure>
                ))}
              </div>
              {OWN_STORIES.some((story) => !story.real) && (
                <p className={cn(small, "mx-auto mt-8 max-w-3xl text-center")}>The stories marked “Illustrative example” are written by us to show how these situations typically unfold. They are not the words of real people. The accounts quoted earlier in this guide are real and are credited to their source.</p>
              )}
            </section>

            {/* Checker */}
            <section id="check-a-message" aria-labelledby="checker-title" className="scroll-mt-28 border-t border-foreground/20 py-12 md:py-16">
              <p className={cn(eyebrow, "text-center text-primary")}>A two-minute check</p>
              <h2 id="checker-title" className="mx-auto mt-3 text-center font-display text-4xl leading-[1.05] text-foreground md:text-5xl">Had a message or a call? <span>Check it here.</span></h2>
              <p className={cn(copy, "mx-auto mb-10 mt-5 max-w-3xl text-center")}>Tick every statement that is true of the person who contacted you. Nothing you tick is sent to us or stored anywhere.</p>
              <MessageChecker />
            </section>
          </article>

          {/* If it is happening now */}
          <section id="get-help" aria-labelledby="help-title" className="scroll-mt-28 bg-foreground text-background">
            <div className="container mx-auto max-w-[1328px] px-6 py-14 text-center md:py-20">
              <p className={cn(eyebrow, "text-background/70")}>If you think it is happening now</p>
              <h2 id="help-title" className="mt-4 font-display text-4xl leading-[1.05] md:text-5xl">Stop. Then make one call.</h2>
              <ul className="mx-auto mt-10 grid max-w-5xl gap-4 sm:grid-cols-2">
                {HELP.map((h) => (
                  <li key={h.name} className="flex flex-col items-center rounded-3xl bg-background/10 p-6 md:p-8">
                    <p className={cn(eyebrow, "text-background/80")}>{h.name}</p>
                    <a href={`tel:+1${h.phone.replace(/-/g, "")}`} className="mt-3 block font-display text-4xl text-background underline decoration-background/30 underline-offset-8 hover:decoration-background md:text-[2.6rem]">{h.phone}</a>
                    <p className="mt-3 text-base text-background/80">{h.hours}</p>
                    <p className="mt-2 text-base leading-relaxed text-background/80 group-data-[large=true]/sg:text-xl">{h.note}</p>
                    <a href={h.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 text-base text-background underline underline-offset-4">Official page <ExternalLink aria-hidden className="h-4 w-4" /></a>
                  </li>
                ))}
              </ul>
              <ol className="mx-auto mt-12 max-w-2xl space-y-4 text-left">
                {[
                  "Stop replying. You do not owe a stranger an explanation.",
                  "Do not deposit the check, and do not send money or gift cards.",
                  "If money has already gone, call your bank now on the number printed on your card.",
                  "Report it at ReportFraud.ftc.gov, and to your local police if you have lost money.",
                  "Forward scam texts to 7726 (SPAM), then block the number.",
                ].map((text, i) => (
                  <li key={text} className="flex items-start gap-4 text-lg leading-relaxed text-background/90 group-data-[large=true]/sg:text-[1.4rem]"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background/15 text-base font-semibold">{i + 1}</span><span>{text}</span></li>
                ))}
              </ol>
              <div className="mt-10 flex flex-wrap justify-center gap-x-10 gap-y-3">
                {[
                  ["Report fraud to the FTC: ReportFraud.ftc.gov", SOURCES.ftcReport],
                  ["Report online fraud to the FBI: ic3.gov", SOURCES.ic3],
                ].map(([label, href]) => (
                  <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-lg text-background underline decoration-background/40 underline-offset-4">{label}<ExternalLink aria-hidden className="h-4 w-4 shrink-0" /></a>
                ))}
              </div>
              <p className="mx-auto mt-10 max-w-2xl text-lg leading-relaxed text-background/80 group-data-[large=true]/sg:text-[1.4rem]">If this has happened to you, you are not foolish and you are not alone. These approaches are written by people who do nothing else, and they catch careful, intelligent people every day. Reporting it is what protects the next person.</p>
            </div>
          </section>
        </div>

        {/* Printable card */}
        <section id="phone-card" aria-labelledby="card-title" className="container mx-auto max-w-[1328px] scroll-mt-28 px-6 py-14 md:py-20">
          <div className="sg-screen mb-10 flex flex-col items-center text-center">
            <img src={phoneArt} alt="" width={730} height={400} loading="lazy" className="w-36" />
            <p className={cn(eyebrow, "mt-4 text-primary")}>Print it, cut it out, keep it by the phone</p>
            <h2 id="card-title" className="mt-3 font-display text-4xl leading-[1.05] text-foreground md:text-5xl">The card by the telephone</h2>
            <Button type="button" size="lg" onClick={printCard} className="mt-6 min-h-14 rounded-full px-8 text-lg"><Printer aria-hidden className="mr-2 h-5 w-5" /> Print this card</Button>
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
            <Chapter id="for-families" number="08" kicker="For sons, daughters and friends" title={<>How to raise it <span>without a lecture.</span></>}>
              <P>If a parent or a friend is selling a plot, the most useful thing you can offer is not a warning. It is company. Scams work by keeping one person alone with a decision and short of time.</P>
              <P>Ask to be told when a buyer turns up, “so we can go to the cemetery together.” Offer to be the second pair of eyes on any check or any message. Agree, in advance and without any drama, that nobody in the family sends money to anyone on the same day they are asked.</P>
              <P>And if something has already gone wrong, begin with the fact that it happens to a great many careful people. Embarrassment is the reason most of these losses are never reported, and the FTC’s own figures on older adults count only the cases that were.</P>
            </Chapter>

            <section id="faq" className="scroll-mt-28 border-t border-foreground/20 py-12 md:py-16">
              <p className={cn(eyebrow, "text-center text-primary")}>Common questions</p>
              <h2 className="mx-auto mt-3 text-center font-display text-4xl leading-[1.05] text-foreground md:text-5xl">Common questions, answered</h2>
              <div className="mx-auto mt-8 max-w-3xl divide-y divide-foreground/20 border-y border-foreground/20">
                {SCAM_FAQS.map((f) => (
                  <details key={f.q} className="group py-6">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-6 font-display text-2xl leading-snug text-foreground marker:hidden md:text-[1.7rem]">{f.q}<span aria-hidden className="mt-1 shrink-0 text-3xl leading-none text-primary transition-transform group-open:rotate-45">+</span></summary>
                    <p className={cn(copy, "mt-4 max-w-4xl")}>{f.a}</p>
                  </details>
                ))}
              </div>
            </section>

            <section aria-labelledby="about-guide" className="mx-auto max-w-3xl space-y-12 border-t border-foreground/20 py-12 text-center md:py-16">
              <div>
                <p className={cn(eyebrow, "text-center text-primary")}>About this guide</p>
                <h2 id="about-guide" className="mx-auto mt-3 text-center font-display text-3xl leading-tight text-foreground md:text-4xl">Who wrote it, and why you should weigh that.</h2>
                <p className={cn(small, "mt-5")}>This guide is written and kept up to date by Texas Cemetery Brokers, working with Bayer Cemetery Brokers, established in 1996. We are a brokerage, which means we earn our living when people sell through us. We have tried to write it so that it is just as useful to someone who never does. The seller accounts and screenshots credited to The Cemetery Exchange are quoted as they were published and are not our own customers.</p>
                <p className={cn(small, "mt-4")}>It is free to print, quote and link to. If you find something out of date, or have had an approach that is not described here, please tell us at <a href="mailto:info@texascemeterybrokers.com" className="font-medium text-primary underline underline-offset-4">info@texascemeterybrokers.com</a> or <a href="tel:+12142304740" className="font-medium text-primary underline underline-offset-4">(214) 230-4740</a>.</p>
                <p className={cn(small, "mt-4")}>If you would rather not deal with strangers yourself, <Link to="/sell" className="font-medium text-primary underline underline-offset-4">this is how selling through us works</Link>.</p>
              </div>
              <div>
                <p className={cn(eyebrow, "text-center text-primary")}>Sources</p>
                <ul className="mt-5 space-y-4">
                  {[
                    ["Federal Trade Commission", "How to spot, avoid and report fake check scams", SOURCES.ftcFakeChecks],
                    ["Federal Trade Commission", "Protecting Older Consumers 2025–2026: report to Congress, October 2026", SOURCES.ftcOlderAdults],
                    ["Federal Trade Commission", "How to recognize and report spam text messages", SOURCES.ftcSpamTexts],
                    ["The Cemetery Exchange", "Current Scam Alerts, a public list of reported approaches (thecemeteryexchange.com)", ""],
                    ["AARP", "How to sell a burial plot you’re never going to use", SOURCES.aarpSelling],
                    ["AARP", "Fraud Watch Network Helpline", SOURCES.aarpHelpline],
                    ["U.S. Department of Justice", "National Elder Fraud Hotline", SOURCES.elderHotline],
                    ["Texas Legislature", "Health and Safety Code, Chapter 711", SOURCES.texasCemeteryLaw],
                  ].map(([org, title, href]) => (
                    <li key={title} className={small}><span className="text-foreground">{org}.</span> {href ? <Ext href={href}>{title}</Ext> : title}</li>
                  ))}
                </ul>
              </div>
            </section>

            <aside className="mx-auto mb-16 max-w-3xl border-t border-foreground/20 pt-7 text-center text-sm leading-relaxed text-muted-foreground">
              <p><strong className="text-foreground">General information only.</strong> This guide is not legal or financial advice. Telephone numbers and opening hours were checked in {REVIEWED} and can change; confirm them on the official pages linked above. Texas Cemetery Brokers is not affiliated with AARP, the Federal Trade Commission, the Department of Justice, The Cemetery Exchange or Grave Solutions, and none of them has endorsed this guide.</p>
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
