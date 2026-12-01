import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowRight, ChevronUp, Phone } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { SCAM_GUIDE_PATH } from "@/data/scamGuide";
import checkArt from "@/assets/scam-guide/check-clean.png";

const ScamGuideBody = lazy(() => import("@/pages/GuideCemeteryPlotScams").then((m) => ({ default: m.ScamGuideBody })));

/** Links to any of these open the compartment, so a shared link always shows the whole guide. */
const GUIDE_ANCHORS = ["scam-guide", "overpayment", "text-only", "your-details", "buyer-waiting", "for-buyers", "listing-fees", "stories", "check-a-message", "get-help", "phone-card", "for-families", "faq"];

const RULES = [
  ["Never send money back.", "No honest buyer pays more than the price and asks for the difference."],
  ["Finish at the cemetery office.", "A sale is only complete when the cemetery has recorded the transfer."],
  ["Talk to one person first.", "Scams depend on you deciding alone, and in a hurry."],
];

const CHAPTERS = [
  { n: "01", title: "The buyer who pays too much", hash: "overpayment" },
  { n: "02", title: "The buyer who will not call", hash: "text-only" },
  { n: "03", title: "The request for your details", hash: "your-details" },
  { n: "06", title: "Fees that keep running", hash: "listing-fees" },
];

const eyebrow = "text-xs font-semibold uppercase tracking-[0.26em]";

/**
 * The scam guide as a compartment of the homepage. Closed, it is a short
 * summary. Opened by its button, or by arriving on /#scam-guide, it holds the
 * complete guide.
 */
const ScamGuideHomeSection = () => {
  const { hash } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (GUIDE_ANCHORS.includes(decodeURIComponent(hash.slice(1)))) setOpen(true);
  }, [hash]);

  // The close button floats only while the opened guide is on screen.
  const fullRef = useRef<HTMLDivElement>(null);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const el = fullRef.current;
    if (!open || !el) { setReading(false); return; }
    const observer = new IntersectionObserver(([entry]) => setReading(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, [open]);

  const close = () => {
    setOpen(false);
    document.getElementById("scam-guide")?.scrollIntoView();
  };

  return (
  <section id="scam-guide" aria-labelledby="scam-guide-title" className="scroll-mt-16 border-b border-foreground/15 bg-sand-light">
    <div className="bg-foreground text-background">
      <div className="container mx-auto grid max-w-[1328px] gap-x-12 gap-y-8 px-6 py-16 md:py-20 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-8">
          <p className={`${eyebrow} text-gold`}>A free consumer guide · For older adults and their families</p>
          <h2 id="scam-guide-title" className="mt-5 font-display text-5xl leading-[0.95] sm:text-6xl md:text-7xl lg:text-8xl">
            Spot the scam <span className="block"><span className="font-medium italic text-gold">before</span> it costs you.</span>
          </h2>
          <p className="mt-7 max-w-3xl text-xl font-light leading-relaxed text-background/90">
            Most people sell a cemetery plot once in their lives. The people who try to cheat them do it every day, and they follow a script. Our guide sets that script out in plain English, in the words sellers themselves have reported, with the free helplines to call.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            {!open && (
              <button type="button" onClick={() => setOpen(true)} aria-expanded={false} aria-controls="scam-guide-full" className="inline-flex min-h-14 items-center gap-3 rounded-full bg-gold px-8 text-lg font-semibold text-foreground transition-transform hover:-translate-y-0.5">
                Read the full guide here <ArrowRight aria-hidden className="h-5 w-5" />
              </button>
            )}
            <Link to={{ hash: "#phone-card" }} className="text-lg text-background underline decoration-background/40 underline-offset-4">Print the card to keep by the phone</Link>
            <Link to={SCAM_GUIDE_PATH} className="text-lg text-background underline decoration-background/40 underline-offset-4">Open the guide on its own page</Link>
          </div>
        </div>
        <div className="lg:col-span-4">
          <div className="mx-auto flex aspect-[4/3] w-64 items-center justify-center rounded-sm bg-sand-light p-6 lg:w-full lg:max-w-sm">
            <img src={checkArt} alt="Illustration of a magnifying glass resting on a check" width={715} height={420} loading="lazy" className="h-full w-full object-contain" />
          </div>
        </div>
      </div>
    </div>
    <Link to={{ hash: "#overpayment" }} className="block bg-accent text-accent-foreground">
      <span className="container mx-auto flex max-w-[1328px] items-center gap-4 px-6 py-5">
        <AlertTriangle aria-hidden className="h-8 w-8 shrink-0" />
        <span className="font-display text-2xl leading-tight md:text-3xl">A check for more than your price is not a mistake. <span className="italic">Do not deposit it.</span></span>
        <ArrowRight aria-hidden className="ml-auto hidden h-6 w-6 shrink-0 sm:block" />
      </span>
    </Link>

    <div className={`container mx-auto max-w-[1328px] px-6 ${open ? "" : "py-14 md:py-20"}`}>
      {!open && (<>
      <ol className="grid gap-10 md:grid-cols-3 md:gap-0">
        {RULES.map(([title, text], i) => (
          <li key={title} className={`md:px-8 ${i === 0 ? "md:pl-0" : "md:border-l md:border-foreground/20"}`}>
            <span className="font-display text-6xl italic leading-none text-accent">{i + 1}</span>
            <h3 className="mt-3 font-display text-3xl leading-tight text-foreground">{title}</h3>
            <p className="mt-3 text-lg leading-relaxed text-foreground/80">{text}</p>
          </li>
        ))}
      </ol>

      <nav aria-label="Chapters of the scam guide" className="mt-14 grid border-t border-foreground/20 sm:grid-cols-2 lg:grid-cols-4">
        {CHAPTERS.map((c, i) => (
          <Link key={c.hash} to={{ hash: `#${c.hash}` }} className={`group flex items-baseline gap-5 border-b border-foreground/15 py-5 lg:block lg:border-b-0 lg:px-6 lg:py-8 ${i > 0 ? "lg:border-l lg:border-foreground/15" : "lg:pl-0"}`}>
            <span className="font-display text-5xl italic leading-none text-primary/70 lg:text-6xl">{c.n}</span>
            <span className="flex flex-1 items-center justify-between gap-3 font-display text-2xl leading-snug text-foreground lg:mt-4">
              {c.title}
              <ArrowRight aria-hidden className="h-5 w-5 shrink-0 text-primary transition-transform motion-safe:group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </nav>

      <div className="mt-12 grid gap-8 bg-foreground p-8 text-background md:grid-cols-[1.2fr_1fr_1fr] md:items-center md:p-10">
        <p className="font-display text-3xl leading-tight md:text-4xl">Worried about a message or a call? <span className="italic text-gold">Ask first.</span></p>
        {[["AARP Fraud Watch Helpline", "877-908-3360", "Free · Mon–Fri, 8 a.m.–8 p.m. Eastern"], ["National Elder Fraud Hotline", "833-372-8311", "U.S. Department of Justice · Mon–Fri"]].map(([name, number, note]) => (
          <a key={number} href={`tel:+1${number.replace(/-/g, "")}`} className="block border-t border-background/25 pt-5 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <span className={`${eyebrow} block text-gold`}>{name}</span>
            <span className="mt-2 flex items-center gap-3 font-display text-4xl"><Phone aria-hidden className="h-6 w-6 shrink-0 text-gold" />{number}</span>
            <span className="mt-2 block text-base text-background/80">{note}</span>
          </a>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Texas Cemetery Brokers is not affiliated with AARP or the Department of Justice. Their helplines are listed because they are free and independent.</p>
      </>)}
    </div>

    {open && (
      <div id="scam-guide-full" ref={fullRef}>
        {reading && (
          <button type="button" onClick={close} aria-controls="scam-guide-full" aria-expanded className="sg-screen fixed bottom-5 left-1/2 z-40 flex min-h-12 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-foreground px-6 text-base font-semibold text-background shadow-lg">
            Close the guide <ChevronUp aria-hidden className="h-5 w-5" />
          </button>
        )}
        <Suspense fallback={<p className="container mx-auto max-w-[1328px] px-6 py-16 text-lg text-foreground/70">Opening the guide…</p>}>
          <ScamGuideBody embedded />
        </Suspense>
        <div className="container mx-auto max-w-[1328px] px-6 pb-16 text-center">
          <button type="button" onClick={close} className="inline-flex min-h-14 items-center gap-3 rounded-full border border-primary px-8 text-lg font-semibold text-primary">
            Close the guide and return to the homepage <ChevronUp aria-hidden className="h-5 w-5" />
          </button>
        </div>
      </div>
    )}
  </section>
  );
};

export default ScamGuideHomeSection;
