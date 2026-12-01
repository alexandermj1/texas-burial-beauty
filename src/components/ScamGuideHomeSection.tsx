import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowRight, ChevronUp, Phone } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { SCAM_GUIDE_PATH } from "@/data/scamGuide";
import ScamEvidence, { ScamPlatformNote } from "@/components/ScamEvidence";

const ScamGuideBody = lazy(() => import("@/pages/GuideCemeteryPlotScams").then((m) => ({ default: m.ScamGuideBody })));

/** Links to any of these open the compartment, so a shared link always shows the whole guide. */
const GUIDE_ANCHORS = ["scam-guide", "overpayment", "text-only", "your-details", "buyer-waiting", "for-buyers", "listing-fees", "listing-sites", "stories", "check-a-message", "get-help", "phone-card", "for-families", "faq"];

const RULES = [
  ["Never send money back.", "No honest buyer pays more than the price and asks for the difference."],
  ["Finish at the cemetery office.", "A sale is only complete when the cemetery has recorded the transfer."],
  ["Talk to one person first.", "Scams depend on you deciding alone, and in a hurry."],
];

const CHAPTERS = [
  { title: "The buyer who pays too much", hash: "overpayment" },
  { title: "The buyer who will not call", hash: "text-only" },
  { title: "The request for your details", hash: "your-details" },
  { title: "Fees that keep running", hash: "listing-fees" },
  { title: "Choosing a listing site", hash: "listing-sites" },
  { title: "Check a message", hash: "check-a-message" },
];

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
  <section id="scam-guide" aria-labelledby="scam-guide-title" className="sg-clean scroll-mt-16 border-y border-foreground/10 py-6 md:py-10">
    <div className="container mx-auto max-w-[1328px] px-6">
      <div className="rounded-[2rem] bg-muted px-6 py-14 text-center md:py-20">
        <p className="mx-auto flex w-fit items-center gap-2 rounded-full bg-accent/10 px-4 py-1.5 text-sm font-semibold text-accent"><AlertTriangle aria-hidden className="h-4 w-4" />Consumer warning</p>
        <h2 id="scam-guide-title" className="mx-auto mt-5 max-w-4xl font-display text-[2.6rem] leading-[1.05] text-foreground sm:text-5xl md:text-7xl">Cemetery Property Scam Warning</h2>
        <p className="mx-auto mt-6 max-w-2xl text-xl leading-relaxed text-muted-foreground md:text-2xl">How to spot a fake buyer or seller, what to do, and who to call. A free guide for older adults and their families.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
          {!open && (
            <button type="button" onClick={() => setOpen(true)} aria-expanded={false} aria-controls="scam-guide-full" className="inline-flex min-h-14 items-center gap-3 rounded-full bg-primary px-8 text-lg font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5">
              Read the full guide here <ArrowRight aria-hidden className="h-5 w-5" />
            </button>
          )}
          <Link to={{ hash: "#phone-card" }} className="text-lg text-primary underline decoration-primary/40 underline-offset-4">Print the phone card</Link>
          <Link to={SCAM_GUIDE_PATH} className="text-lg text-primary underline decoration-primary/40 underline-offset-4">Open on its own page</Link>
        </div>
      </div>
    </div>

    {!open && (
      <div className="container mx-auto max-w-[1328px] px-6 pb-10 pt-4 text-center">
        <Link to={{ hash: "#overpayment" }} className="flex items-center justify-center gap-4 rounded-3xl bg-accent/10 px-6 py-5 text-accent">
          <AlertTriangle aria-hidden className="hidden h-7 w-7 shrink-0 sm:block" />
          <span className="text-xl font-semibold leading-snug md:text-2xl">A check for more than your price is not a mistake. Do not deposit it.</span>
        </Link>

        <div className="mt-10"><ScamPlatformNote /></div>

        <h3 className="mt-16 font-display text-4xl leading-[1.05] text-foreground md:text-5xl">Three rules that stop almost every one</h3>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {RULES.map(([title, text], i) => (
            <li key={title} className="flex flex-col items-center rounded-3xl bg-muted p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary font-display text-2xl text-primary-foreground">{i + 1}</span>
              <h4 className="mt-5 font-display text-3xl leading-tight text-foreground">{title}</h4>
              <p className="mt-3 text-lg leading-relaxed text-foreground/80">{text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-16"><ScamEvidence only={["text", "check"]} headingLevel="h3" /></div>

        <h3 className="mt-16 font-display text-3xl text-foreground md:text-4xl">In the full guide</h3>
        <nav aria-label="Chapters of the scam guide" className="mx-auto mt-6 flex max-w-4xl flex-wrap justify-center gap-3">
          {CHAPTERS.map((c) => (
            <Link key={c.hash} to={{ hash: `#${c.hash}` }} className="inline-flex min-h-12 items-center rounded-full border border-foreground/20 px-5 text-lg text-foreground transition-colors hover:border-primary hover:text-primary">{c.title}</Link>
          ))}
        </nav>

        <div className="mx-auto mt-16 max-w-4xl rounded-3xl bg-muted px-6 py-10 md:px-10">
          <h3 className="font-display text-3xl leading-tight text-foreground md:text-4xl">Worried about a message or a call? Ask first.</h3>
          <div className="mt-8 grid gap-8 sm:grid-cols-2">
            {[["AARP Fraud Watch Helpline", "877-908-3360", "Free · Mon–Fri, 8 a.m.–8 p.m. Eastern"], ["National Elder Fraud Hotline", "833-372-8311", "U.S. Department of Justice · Mon–Fri"]].map(([name, number, note]) => (
              <a key={number} href={`tel:+1${number.replace(/-/g, "")}`} className="block">
                <span className="block text-sm font-semibold text-primary">{name}</span>
                <span className="mt-2 flex items-center justify-center gap-3 font-display text-4xl text-foreground"><Phone aria-hidden className="h-6 w-6 shrink-0 text-primary" />{number}</span>
                <span className="mt-2 block text-base text-foreground/70">{note}</span>
              </a>
            ))}
          </div>
        </div>
        <p className="mx-auto mt-4 max-w-2xl text-sm text-muted-foreground">Texas Cemetery Brokers is not affiliated with AARP, the Department of Justice or The Cemetery Exchange. The helplines are listed because they are free and independent.</p>
      </div>
    )}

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
