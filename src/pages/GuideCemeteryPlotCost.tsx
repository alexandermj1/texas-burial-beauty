import { classifiedContentEnabled } from "@/config/classifiedContent";
import { Link } from "@/lib/router-compat";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Plus, Phone, ExternalLink, MapPin, Receipt, Landmark, TrendingUp, Lightbulb, CircleHelp } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import MetroCemeteryMap from "@/components/MetroCemeteryMap";
import PreneedBlock from "@/components/PreneedBlock";
import DallasFilm from "@/components/DallasFilm";
import PlotResaleCalculator from "@/components/PlotResaleCalculator";
import GuideBuyerForm from "@/components/guides/GuideBuyerForm";
import { RESTLAND_STRIP } from "@/data/restlandDossierPhotos";
import { MotionConfig } from "framer-motion";
import transferBotanical from "@/assets/transfer-guide-botanical.png";
import { Button } from "@/components/ui/button";
import { COST_GUIDE_SEO } from "@/data/publicSeoUpgrades";



const PATH = "/cemetery-plot-cost-texas";
const SITE = "https://texascemeterybrokers.com";
const FULL = `${SITE}${PATH}`;
const TRENDS_URL = "https://bayercemeterybrokers.com/cemetery-grave-plot-price-increases-market-trend-analysis/";

const Section: React.FC<{
  id?: string;
  icon: typeof MapPin;
  eyebrow: string;
  title: React.ReactNode;
  children: React.ReactNode;
}> = ({ id, icon: Icon, eyebrow, title, children }) => (
  <section id={id} className="cost-chapter scroll-mt-28 border-t border-border/60 pt-10 md:pt-14 pb-12 md:pb-16">
    <div className="w-full">
      <div className="mb-5 flex items-center gap-3">
        <Icon className="w-7 h-7 text-primary" strokeWidth={1.4} />
        <p className="text-[10px] uppercase tracking-[0.2em] text-primary font-medium">{eyebrow}</p>
      </div>
      <h2 className="font-display text-3xl md:text-[2.6rem] text-foreground mb-6 leading-tight">{title}</h2>
      <div className="prose prose-lg max-w-none text-foreground/80 [&_p]:leading-[1.8] [&_p]:mb-5 [&_strong]:text-foreground [&_strong]:font-medium">
        {children}
      </div>
    </div>
  </section>
);

const cityPrices = [
  { city: "Dallas–Fort Worth", retail: "High", resale: "Well below retail", href: "/cemetery-plots-for-sale-dallas" },
  { city: "Houston", retail: "High", resale: "Well below retail", href: "/cemetery-plots-for-sale-houston" },
  { city: "Austin", retail: "High", resale: "Well below retail", href: "/cemetery-plots-for-sale-austin" },
  { city: "San Antonio", retail: "Moderate–high", resale: "Well below retail", href: "/cemetery-plots-for-sale-san-antonio" },
  { city: "El Paso", retail: "Moderate", resale: "Well below retail" },
  { city: "Corpus Christi", retail: "Moderate", resale: "Well below retail" },
  { city: "Lubbock & West Texas", retail: "Lower", resale: "Well below retail" },
  { city: "Waco & Central Texas", retail: "Moderate", resale: "Well below retail" },
];

const extras = [
  { t: "Opening and closing", d: "Charged by the cemetery at the time of burial, and normally one of the larger line items after the space itself. Cremation interments cost considerably less than a full ground burial.", n: "Required" },
  { t: "Outer burial container / vault", d: "Most Texas memorial parks require one; some older municipal and church cemeteries do not. Prices vary widely by material and warranty.", n: "Usually required" },
  { t: "Marker or monument", d: "Bronze, granite, flat or upright — the range here is enormous, and cemeteries set rules on what is permitted in each section.", n: "Optional timing" },
  { t: "Marker foundation / setting", d: "A separate cemetery fee to pour the base and install the marker.", n: "With marker" },
  { t: "Transfer / recording fee", d: "Paid to the cemetery when ownership changes hands. Fees vary by park: some are charged per space, others once for the transfer. We confirm the current amount, how it applies to your property and who pays it before closing.", n: "On resale" },
  { t: "Endowment / perpetual care", d: "Usually bundled into the original purchase, though some cemeteries add a care contribution on a resale transfer.", n: "Varies" },
];

const faqs = [
  {
    q: "What does a burial plot cost in Texas?",
    a: "It depends almost entirely on the cemetery. Rural and small church cemeteries are inexpensive; established memorial parks in Dallas–Fort Worth, Houston and Austin are several times that, and premium gardens, mausoleum crypts and family estates sit higher again. Rather than quote a statewide average, we price each request against the specific cemetery and section.",
  },
  {
    q: "Why are resale plots priced below the cemetery's price?",
    a: "Because a resale space has to compete with everything a cemetery can offer. The cemetery is the first place a family goes when someone passes away, and it can bundle the space with opening and closing, a vault, a marker, care and financing in one appointment. A private seller or broker offers one thing: the space. Most families also don't know a secondary market exists — cemeteries have no reason to advertise it — so a resale plot has to be priced significantly below retail to be a genuinely attractive option for budget-conscious buyers.",
  },
  {
    q: "Can you sell a cemetery plot back to the cemetery?",
    a: "Sometimes, but rarely on good terms. Many Texas cemeteries decline buy-backs entirely, and those that do often offer the original purchase price rather than today's value, occasionally minus an administrative fee. An open-market resale usually recovers considerably more.",
  },
  {
    q: "Do cemetery plots go up in value?",
    a: "Some cemetery retail prices have increased over time, but that does not guarantee a gain on an individual resale. Demand, the section, available inventory and transfer costs all affect what an owner can recover. Our partner Bayer Cemetery Brokers publishes a long-run market-trend analysis; a current valuation is more useful than assuming future appreciation.",
  },
  {
    q: "What does it cost to transfer a cemetery plot in Texas?",
    a: "The cemetery sets its own recording or transfer fee, and the spread across Texas is wide — from nominal at some small cemeteries to well over a thousand dollars at others. We confirm the exact figure in writing with your cemetery before a sale completes, so it is never a surprise at closing.",
  },
  {
    q: "What's the cheapest way to buy a cemetery plot in Texas?",
    a: "Compare pre-owned spaces first: they can cost meaningfully less than comparable cemetery retail, depending on the cemetery and section, but there is no fixed discount. Buying before you need the space gives you more time to compare. Check the transfer fee, any buyer premium and what is included — opening and closing, a vault and the marker are often separate charges. Eligible veterans and family members should also check national cemetery benefits before buying.",
  },
  {
    q: "How does buying a cemetery plot from a private seller work?",
    a: "The seller's ownership and authority to sell are verified with the cemetery, you agree a price, and the cemetery records the transfer under its rules for a fee. A broker coordinates the verification, paperwork, payment and showing where available. Confirm the complete buyer price and the cemetery's requirements before committing.",
  },
];

const jsonLd: Record<string, unknown>[] = [
  {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: COST_GUIDE_SEO.title,
    description: COST_GUIDE_SEO.description,
    mainEntityOfPage: FULL,
    url: FULL,
    inLanguage: "en-US",
    author: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    publisher: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    about: ["Cemetery plot prices", "Burial costs", "Texas cemeteries"],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE}/guides` },
      { "@type": "ListItem", position: 3, name: "Cemetery Plot Costs in Texas", item: FULL },
    ],
  },
];

const GuideCemeteryPlotCost = () => (
  <MotionConfig reducedMotion="user"><div className="cost-guide min-h-screen bg-background flex flex-col [&>footer]:mt-auto">
    <Seo
      title={COST_GUIDE_SEO.title}
      description={COST_GUIDE_SEO.description}
      path={PATH}
      type="article"
      jsonLd={jsonLd}
    />
    <Navbar forceScrolled />

    <header className="relative overflow-hidden border-b border-border/50 bg-secondary/40 pb-12 pt-28 md:pb-16">
      <img src={transferBotanical} alt="" aria-hidden width={1024} height={1024} className="pointer-events-none absolute -right-28 top-6 w-[460px] opacity-20 md:-right-12 md:w-[650px]" />
      <div className="container relative mx-auto max-w-[1280px] px-6 lg:px-10">
        <Link to="/guides" className="mb-8 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" /> All guides
        </Link>
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
          <p className="mb-6 text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">The Pricing Edition · Texas · 2026</p>
          <h1 className="max-w-5xl font-display text-4xl sm:text-6xl md:text-7xl leading-tight text-foreground">
            How much does a cemetery plot <span className="italic text-primary">cost in Texas?</span>
          </h1>
          <section aria-labelledby="cost-short-answer" className="mt-7 max-w-4xl border-l-2 border-primary pl-5 md:pl-6">
            <h2 id="cost-short-answer" className="mb-3 text-sm font-semibold text-primary">The short answer</h2>
            <p className="text-base leading-relaxed text-foreground/85 md:text-lg">
              Texas plot prices vary by cemetery and section. Resale can offer substantial savings over comparable retail, but there is no fixed discount. Budget separately for burial services, any required vault, a marker and transfer fees; compare the complete buyer price, including any buyer premium. Spaces sold by their owners are explained in <Link to="/cemetery-plots-for-sale-by-owner-texas" className="text-primary underline underline-offset-4">by-owner burial plots</Link>.
            </p>
          </section>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-xl"><a href="#plot-value-calculator">Estimate your plot value <ArrowRight className="h-4 w-4" /></a></Button>
            <Button asChild variant="outline" size="lg" className="rounded-xl bg-background/80"><a href="tel:+12142304740"><Phone className="h-4 w-4" /> (214) 230-4740</a></Button>
          </div>
        </motion.div>
      </div>
    </header>

    <article className="container mx-auto px-6 lg:px-10 max-w-[1200px] pb-8">
      <div>

        <div className="min-w-0">
      <section className="my-10 md:my-14"><PlotResaleCalculator /></section>

      <Section id="by-city" icon={MapPin} eyebrow="City by city" title="What actually moves the price">
        <p>
          Location is the single biggest factor, followed by the section within the cemetery and how much unsold inventory
          remains. Sold-out and historic sections command the most, because nothing new can be created there.
        </p>
        <div className="not-prose mt-8 border-t border-border/70">
          {cityPrices.map((r) => (
            <div
              key={r.city}
              className="flex flex-wrap items-center gap-x-6 gap-y-2 py-5 border-b border-border/50 group"
            >
              <span className="flex-1 font-display text-lg md:text-xl text-foreground leading-snug">
                {r.href ? (
                  <Link to={r.href} className="hover:text-primary transition-colors underline-offset-4 hover:underline">
                    {r.city}
                  </Link>
                ) : (
                  r.city
                )}
              </span>
              <span className="text-xs uppercase tracking-[0.16em] text-foreground/55">{r.retail} retail</span>
              <span className="text-sm font-display text-primary sm:text-right col-span-2 sm:col-span-1">{r.resale}</span>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-foreground/55 leading-relaxed">
          We deliberately don't publish fixed figures — cemetery pricing changes, and quoting a number that's wrong for your
          cemetery helps no one. Tell us the cemetery and section and we'll give you the current range in writing.
        </p>
      </Section>

      <GuideBuyerForm source="cost_guide_wizard" inquiryChannel="texas_cost_guide" />

      <Section id="extras" icon={Receipt} eyebrow="The rest of the bill" title="What the cemetery charges on top of the space">
        <p data-simon-review>Another factor is just the overall cost of funerals. It’s expensive, and many people want a much cheaper solution. The space is only part of the bill, so check these charges alongside it:</p>
        <div className="not-prose grid grid-cols-1 gap-4 mt-8">
          {extras.map((e) => (
            <div key={e.t} className="p-6 rounded-xl border border-border bg-card">
              <p className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground mb-3">{e.n}</p>
              <h3 className="font-display text-xl text-foreground leading-snug mb-2">{e.t}</h3>
              <p className="text-sm text-foreground/70 leading-relaxed">{e.d}</p>
            </div>
          ))}
        </div>
      </Section>

      <figure className="my-8"><img src={RESTLAND_STRIP.src} alt={RESTLAND_STRIP.alt} loading="lazy" className="w-full aspect-[2/1] md:aspect-[3/1] object-cover rounded-xl" /><figcaption className="text-xs text-muted-foreground mt-3">{RESTLAND_STRIP.caption}</figcaption></figure>

      <p data-simon-review className="mb-10 text-base leading-relaxed">Perpetual-care cemeteries keep funds almost like a university keeps its endowment, using earnings to maintain the overall upkeep of the cemetery. Sometimes the care contribution is part of the purchase price; sometimes it’s an extra line item. Confirm the cemetery’s care arrangements and any contribution on your purchase or resale transfer; the applicable requirements vary.</p>

      <Section id="type" icon={Landmark} eyebrow="By property type" title="Plots, niches, crypts and estates">
        <ul>
          <li><strong>Single ground plot</strong> — one interment; some cemeteries permit an additional cremated interment in the same space.</li>
          <li><strong>Companion / double-depth plot</strong> — two interments in one grave, priced above a single space but below two.</li>
          <li><strong>Cremation niche</strong> — typically the most affordable memorial-park option.</li>
          <li><strong>Lawn crypt</strong> — sold as a companion pair with the vault pre-installed.</li>
          <li><strong>Mausoleum crypt</strong> — priced by tier; eye-level and heart-level positions carry the highest prices.</li>
          <li><strong>Family estate</strong> — the top of the market, and the category where resale discounts are largest in absolute dollars.</li>
        </ul>
        <p>
          Compare them side by side on our{" "}
          <Link to="/property-types" className="text-primary underline-offset-4 hover:underline font-medium">
            cemetery property types
          </Link>{" "}
          page.
        </p>
      </Section>

      <Section id="resale" icon={TrendingUp} eyebrow="The secondary market" title="Why resale plots are priced below retail">
        <p data-simon-review data-emma-editorial="resale">A cemetery’s quoted retail list price is not necessarily what a buyer will pay for a comparable purchase. Cemeteries may offer financing, bundle spaces or provide promotional incentives. A private seller competes with all of those offers, not just the number on the price board.</p>
        <p data-simon-review data-emma-editorial="resale-value">A secondary-market property has to offer genuine value. A buyer might want a particular location that the cemetery no longer has available, but many families also want to spend less. A realistic resale valuation looks at current demand, comparable offers and the full cost of the transfer, rather than simply copying the cemetery’s list price. There is no fixed discount for every property.</p>
        <div className="not-prose my-8 p-7 md:p-9 rounded-xl bg-primary/5 border border-border/60">
          <p className="text-[10px] uppercase tracking-[0.26em] text-muted-foreground mb-3">Market trend</p>
          <p className="font-display text-2xl md:text-3xl text-foreground leading-snug mb-4">
            Past retail price increases do not guarantee what a resale will return.
          </p>
          <a
            href={TRENDS_URL}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Read the grave plot price-increase analysis <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
        {classifiedContentEnabled() && <p>
          Selling back to the cemetery generally returns your original purchase price rather than today's value, and a
          classifieds listing leaves you to verify the buyer, handle funds and complete the transfer alone — the setting where
          most plot-sale fraud happens. Full detail in the{" "}
          <Link to="/sell-cemetery-plot-texas" className="text-primary underline-offset-4 hover:underline font-medium">
            guide to selling a cemetery plot in Texas
          </Link>
          .
        </p>}
      </Section>

      <div className="border-t border-border/60 pt-10 md:pt-14">
        <PreneedBlock id="preneed" eyebrow="More time to compare" />
      </div>



      <div id="map" className="cost-map border-t border-border/60">
        <MetroCemeteryMap
          regions={["Dallas–Fort Worth"]}
          metro="Dallas–Fort Worth"
          searchable
          blurb="Search any cemetery on the map to open its profile. Pricing, sections and the current transfer fee are recorded on each one."
        />
      </div>

      <div className="border-t border-border/60 pt-10 md:pt-14"><DallasFilm embedded /></div>

      <Section id="save" icon={Lightbulb} eyebrow="Practical steps" title="How families keep the total sensible">
        <p>
          Almost none of this is about haggling. Most of the saving comes from knowing which decisions carry a price tag and
          making them deliberately rather than in the days after a death, when there is no time to compare anything.
        </p>
        <div className="not-prose grid grid-cols-1 gap-4 mt-8">
          {[
            { t: "Buy before you need it", d: "Pre-need buyers can look at several cemeteries, compare sections and wait for the right resale space. At-need families rarely have that luxury, and price reflects it." },
            { t: "Consider the neighbouring town", d: "A cemetery twenty minutes further out can be materially less than the flagship park inside the metro, with the same standard of care and grounds." },
            { t: "Check what already transfers with the space", d: "A vault, an opening-and-closing credit or a paid marker foundation included in a resale purchase is real money that would otherwise be charged separately." },
            { t: "Ask about the section, not just the cemetery", d: "Within one park, older and outlying sections can sit far below the feature gardens while offering the same perpetual care." },
            { t: "Confirm the transfer fee in writing first", d: "It is the one cemetery charge people forget on a resale purchase. Get the figure from the cemetery before agreeing a price, not after." },
            { t: "Check veteran eligibility first", d: "Eligible veterans and spouses are entitled to burial at a national cemetery at no cost. It is always worth confirming before buying anything." },
          ].map((s) => (
            <div key={s.t} className="p-6 rounded-xl bg-card border border-border/60 hover:border-primary/35 transition-colors">
              <h3 className="font-display text-xl text-foreground leading-snug mb-2">{s.t}</h3>
              <p className="text-sm text-foreground/70 leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
        <p className="mt-8">
          If you already own property and are wondering what it is worth today rather than what it cost, the{" "}
          <Link to="/sell-cemetery-plot-texas" className="text-primary underline-offset-4 hover:underline font-medium">
            selling guide
          </Link>{" "}
          walks through valuation and the transfer paperwork step by step.
        </p>
      </Section>

      <Section id="faq" icon={CircleHelp} eyebrow="Frequently asked" title="Cemetery plot cost questions">

        <div className="not-prose space-y-3">
          {faqs.map((f, i) => (
            <details key={f.q} className="group p-5 rounded-xl border border-border bg-card">
              <summary className="cursor-pointer list-none flex items-start gap-5">
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums pt-1.5 shrink-0">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="flex-1 font-display text-lg md:text-xl text-foreground leading-snug group-hover:text-primary transition-colors">
                  {f.q}
                </span>
                <span className="shrink-0 mt-1 w-8 h-8 rounded-full border border-border flex items-center justify-center text-foreground group-open:rotate-45 group-open:border-primary group-open:text-primary transition-all">
                  <Plus className="w-3.5 h-3.5" />
                </span>
              </summary>
              <p className="mt-4 pl-9 pr-12 text-foreground/75 leading-[1.8]">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>
        </div>
        {/* CTA band replacing the old sticky rail */}
        <div className="mt-12 border-t border-border bg-primary text-primary-foreground p-8 md:p-10 flex flex-col items-center text-center gap-6 rounded-xl">
          <div>
            <p className="font-display text-2xl md:text-3xl leading-snug mb-2">Ask for the price in your cemetery.</p>
            <p className="text-primary-foreground/80 text-sm md:text-base leading-relaxed max-w-xl mx-auto">
              We reply within 24 hours with a current range and the cemetery's transfer fee in writing.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 shrink-0">
            <Link to="/sell" className="inline-flex items-center gap-2 px-6 py-3 bg-accent text-accent-foreground rounded-full text-sm font-medium hover:-translate-y-0.5 transition-all">
              Free valuation <ArrowRight className="w-4 h-4" />
            </Link>
            <a href="tel:+12142304740" className="inline-flex items-center gap-2 text-sm text-primary-foreground/90 hover:text-primary-foreground transition-colors">
              <Phone className="w-4 h-4" /> (214) 230-4740
            </a>
          </div>
        </div>
      </div>




      {/* City hubs — full width so every local page is one click from the guide */}
      <section aria-labelledby="city-hubs" className="mt-2 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <h2 id="city-hubs" className="font-display text-2xl md:text-3xl text-foreground tracking-normal">
            Plot prices in your city
          </h2>
          <Link to="/cemeteries" className="text-sm text-primary hover:underline underline-offset-4 whitespace-nowrap">
            Full directory
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-3 text-left">
          {[
            { city: "Dallas–Fort Worth", href: "/cemetery-plots-for-sale-dallas", note: "52+ cemeteries covered" },
            { city: "Houston", href: "/cemetery-plots-for-sale-houston", note: "50+ cemeteries covered" },
            { city: "Austin", href: "/cemetery-plots-for-sale-austin", note: "Tightest market in Texas" },
            { city: "San Antonio", href: "/cemetery-plots-for-sale-san-antonio", note: "Historic family sections" },
          ].map((c) => (
            <Link
              key={c.href}
              to={c.href}
              className="group relative overflow-hidden p-6 rounded-xl bg-primary/5 border border-border/60 hover:border-primary/40 hover:-translate-y-1 transition-all"
            >
              <p className="relative font-display text-xl text-foreground leading-snug mb-2">{c.city}</p>
              <p className="relative text-sm text-foreground/60">{c.note}</p>
              <span className="relative mt-4 inline-flex items-center gap-2 text-sm text-primary">
                View plots <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          ))}
        </div>
      </section>


      <section className="mt-6 mb-10">
        <div className="relative overflow-hidden rounded-xl border border-primary/20 p-8 md:p-12 bg-primary text-primary-foreground text-center">
          <p className="relative text-[10px] uppercase tracking-[0.3em] text-primary-foreground/70 mb-5">No obligation</p>
          <h2 className="relative font-display text-3xl md:text-5xl tracking-normal mb-5 leading-[1.02]">
            Want the number for <span className="italic font-light">your</span> cemetery?
          </h2>
          <p className="relative text-primary-foreground/85 text-lg leading-relaxed mb-8 max-w-2xl mx-auto font-light">
            Tell us the cemetery and section and we'll come back within 24 hours with the current range, a realistic resale
            value, and the cemetery's exact transfer fee confirmed in writing.
          </p>
          <div className="relative flex flex-wrap justify-center gap-3">
            <Link
              to="/sell"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-accent text-accent-foreground rounded-full font-medium hover:-translate-y-0.5 transition-all"
            >
              Get a free valuation <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/cemeteries"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-background/15 backdrop-blur border border-primary-foreground/30 rounded-full font-medium hover:bg-background/25 transition-all"
            >
              Browse Texas cemeteries
            </Link>
          </div>
        </div>
      </section>
    </article>

    <Footer />
  </div></MotionConfig>
);

export default GuideCemeteryPlotCost;
