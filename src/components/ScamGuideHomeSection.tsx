import { ArrowRight, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { SCAM_GUIDE_PATH } from "@/data/scamGuide";
import checkArt from "@/assets/scam-guide/check-magnifier.png";
import phoneArt from "@/assets/scam-guide/telephone.png";
import deedArt from "@/assets/scam-guide/deed-padlock.png";
import hourglassArt from "@/assets/scam-guide/hourglass-bills.png";

const RULES = [
  ["Never send money back.", "No honest buyer pays more than the price and asks for the difference."],
  ["Finish at the cemetery office.", "A sale is only complete when the cemetery has recorded the transfer."],
  ["Talk to one person first.", "Scams depend on you deciding alone, and in a hurry."],
];

const CHAPTERS = [
  { art: checkArt, title: "The buyer who pays too much", hash: "overpayment" },
  { art: phoneArt, title: "The buyer who will not call", hash: "text-only" },
  { art: deedArt, title: "The request for your details", hash: "your-details" },
  { art: hourglassArt, title: "Fees that keep running", hash: "listing-fees" },
];

const eyebrow = "text-xs font-semibold uppercase tracking-[0.26em]";

/** Homepage introduction to the scam guide. Shareable as /#scam-guide. */
const ScamGuideHomeSection = () => (
  <section id="scam-guide" aria-labelledby="scam-guide-title" className="scroll-mt-20 border-y border-foreground/15 bg-sand-light">
    <div className="container mx-auto max-w-[1328px] px-6 py-16 md:py-24">
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-8">
          <p className={`${eyebrow} text-accent`}>A free consumer guide · For older adults and their families</p>
          <h2 id="scam-guide-title" className="mt-5 font-display text-5xl leading-[0.95] text-foreground sm:text-6xl md:text-7xl lg:text-8xl">
            Spot the scam <span className="block"><span className="font-medium italic text-primary">before</span> it costs you.</span>
          </h2>
          <p className="mt-7 max-w-3xl text-xl font-light leading-relaxed text-foreground/85">
            Most people sell a cemetery plot once in their lives. The people who try to cheat them do it every day, and they follow a script. Our guide sets that script out in plain English, in the words sellers themselves have reported, with the free helplines to call.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link to={SCAM_GUIDE_PATH} className="inline-flex min-h-14 items-center gap-3 rounded-full bg-primary px-8 text-lg font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5">
              Read the full guide <ArrowRight aria-hidden className="h-5 w-5" />
            </Link>
            <Link to={`${SCAM_GUIDE_PATH}#phone-card`} className="text-lg text-primary underline decoration-primary/40 underline-offset-4">Print the card to keep by the phone</Link>
          </div>
        </div>
        <div className="lg:col-span-4">
          <img src={checkArt} alt="Watercolor of reading glasses and a magnifying glass resting on a check and envelopes" width={1024} height={1024} loading="lazy" className="mx-auto w-64 lg:w-full lg:max-w-sm" />
        </div>
      </div>

      <ol className="mt-14 grid gap-10 border-t border-foreground/20 pt-10 md:grid-cols-3 md:gap-0">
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
          <Link key={c.hash} to={`${SCAM_GUIDE_PATH}#${c.hash}`} className={`group flex items-center gap-4 border-b border-foreground/15 py-5 lg:block lg:border-b-0 lg:px-6 lg:py-8 ${i > 0 ? "lg:border-l lg:border-foreground/15" : "lg:pl-0"}`}>
            <img src={c.art} alt="" width={1024} height={1024} loading="lazy" className="h-24 w-24 shrink-0 object-contain transition-transform duration-500 motion-safe:group-hover:scale-105 lg:mx-auto lg:h-40 lg:w-auto" />
            <span className="flex flex-1 items-center justify-between gap-3 font-display text-2xl leading-snug text-foreground lg:mt-3">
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
    </div>
  </section>
);

export default ScamGuideHomeSection;
