import { motion } from "framer-motion";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { SPARKMAN_HERO } from "@/data/sparkmanPhotos";
import BayerTeamCard from "@/components/BayerTeamCard";
import BuyPriceGuide from "@/components/buy/BuyPriceGuide";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Seo from "@/components/Seo";
import BuyerWizard from "@/components/BuyerWizard";
import BuyerVsl from "@/components/BuyerVsl";
import { buyerVslJsonLd } from "@/data/buyerVsl";
import EmmaEditorialPassage from "@/components/guides/EmmaEditorialPassage";
import MetroShortcuts, { METROS, metroHref } from "@/components/MetroShortcuts";
import BuyCemeteryProfiles from "@/components/buy/BuyCemeteryProfiles";

const eyebrow = "text-[11px] font-semibold uppercase tracking-[0.2em]";

const BuyProperty = () => {
  return (
    <div className="min-h-svh bg-background flex flex-col">
      <Seo
        title="Buy a Cemetery Plot in Texas — Burial Plots 30–50% Below Cemetery Prices"
        description="Looking for burial plots for sale in Texas? Our free buyer concierge matches you with privately resold cemetery plots, niches and crypts in Dallas, Houston, Austin & beyond — typically 30–50% below cemetery prices."
        path="/buy"
        jsonLd={[
          buyerVslJsonLd("/buy"),
          {
            "@context": "https://schema.org",
            "@type": "Service",
            serviceType: "Cemetery Plot Buyer Concierge",
            provider: { "@id": "https://texascemeterybrokers.com/#organization" },
            areaServed: "Texas, United States",
            description: "Guided concierge that matches Texas buyers with privately resold cemetery plots, niches, mausoleums and crypts at below-market prices.",
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://texascemeterybrokers.com/" },
              { "@type": "ListItem", position: 2, name: "Buy Property", item: "https://texascemeterybrokers.com/buy" },
            ],
          },
        ]}
      />
      <Navbar framed editorial />

      {/* Opening: the Sparkman-Hillcrest photograph, composed like the home page. */}
      <header className="relative flex h-[100svh] min-h-[680px] flex-col items-center justify-center overflow-hidden bg-foreground px-5 text-primary-foreground">
        <img src={SPARKMAN_HERO.src} alt={SPARKMAN_HERO.alt} fetchPriority="high" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-foreground/50" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-foreground/70 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-foreground/40 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-foreground/45 to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-foreground/45 to-transparent" />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex max-w-5xl flex-col items-center pb-16 pt-20 text-center"
        >
          <p className="font-display text-8xl font-normal leading-none lg:text-[8rem]" aria-hidden>Buy</p>
          <h1 className="mt-5 font-display text-3xl font-normal leading-tight sm:text-4xl lg:text-5xl">
            The plot you want, <span className="italic font-light">for thousands less.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base font-medium leading-snug text-primary-foreground sm:text-lg">
            Privately resold spaces, typically 30–50% below the cemetery’s price.
          </p>
          <a
            href="#buyer-inquiry"
            className="group mt-7 inline-flex h-12 items-center gap-2 border border-primary-foreground/60 px-5 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors duration-500 hover:bg-background hover:text-foreground"
          >
            Start your search <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
          </a>
          <nav aria-label="Browse by city" className="mt-9 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
            {METROS.map((m) => (
              <Link key={m.slug} to={metroHref(m.slug)} className="inline-flex items-center gap-1 border-b border-primary-foreground/40 pb-0.5 text-primary-foreground/90 transition-colors hover:border-primary-foreground hover:text-primary-foreground">
                {m.short} <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            ))}
          </nav>
        </motion.div>
        <p className="absolute bottom-24 left-1/2 hidden -translate-x-1/2 whitespace-nowrap text-[10px] uppercase tracking-[0.16em] text-primary-foreground/60 sm:block">Sparkman-Hillcrest Memorial Park · Dallas</p>
      </header>

      <main className="flex-1 min-h-0">
        {/* The form rises out of the photograph as one framed sheet. */}
        <div className="relative z-10 mx-auto -mt-16 w-full max-w-screen-2xl px-4 sm:-mt-20 sm:px-6 lg:px-10">
          <div id="buyer-inquiry" className="scroll-mt-24 border border-foreground/15 bg-background px-5 pb-10 pt-9 shadow-soft sm:px-10 sm:pt-12 [&>div>div:first-child]:border-t-0 [&>div>div:first-child]:pt-0">
            <div className="mx-auto mb-9 max-w-2xl text-center">
              <p data-simon-review className="text-base leading-relaxed text-muted-foreground">
                People’s plans change and plots they bought years ago are still there, unused. Buying from those owners is another way to find a resting place. We help you compare the spaces and get through the cemetery’s transfer paperwork.
              </p>
              <p className={`${eyebrow} mt-5 text-muted-foreground`}>Personal guidance · Every step handled · No concierge fee</p>
            </div>
            <BuyerWizard />
          </div>
        </div>

        <BuyPriceGuide />

        {/* City pages, the same thumbnails as the home page. */}
        <section aria-labelledby="buy-cities-heading" className="mx-auto w-full max-w-screen-2xl px-6 py-14 sm:py-20 lg:px-10">
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <div>
              <p className={`${eyebrow} text-muted-foreground`}>Browse by city</p>
              <h2 id="buy-cities-heading" className="mt-3 font-display text-4xl leading-none text-foreground sm:text-5xl">
                Where are you <span className="italic text-primary">looking?</span>
              </h2>
            </div>
            <Link to="/cemeteries" className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary">
              Search every Texas cemetery <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <MetroShortcuts links="buy" className="mt-10" />
        </section>

        <div className="mx-auto w-full max-w-screen-2xl px-6 pb-14 sm:pb-20 lg:px-10">
          <BayerTeamCard />
        </div>

        <BuyerVsl ctaHref="#buyer-inquiry" />
        <BuyCemeteryProfiles />
      </main>

      {/* Buying editorial — shares the masthead's width and typographic hierarchy. */}
      <section className="border-t border-foreground/20 bg-background">
        <div className="w-full max-w-screen-2xl mx-auto px-6 lg:px-10 py-12 sm:py-16">
          <p className="text-center text-xs text-accent font-medium uppercase border-b border-foreground/20 pb-3">The buying perspective / Texas</p>
          <div className="text-center py-8 sm:py-10">
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl text-foreground leading-none">
              A place that feels right.<br />
              <span className="italic text-primary">A price that makes sense.</span>
            </h2>
            <p data-simon-review className="max-w-2xl mx-auto mt-5 text-base text-muted-foreground leading-relaxed">
              People look at where the plot is positioned, how it’s being kept and looked after, and if it’s a place they feel some sort of bond with. One family can find an absolute perfect fit, while another family finds it just doesn’t work for them. It’s a deeply personal decision.
            </p>
          </div>
          <div className="border-t border-foreground/20 pt-8 sm:pt-10">
            <div className="grid gap-x-12 md:grid-cols-3 max-md:divide-y max-md:divide-foreground/20">
              {[
                { title: "The cemetery you want. Less to pay.", text: "Private resale means buying from an existing owner, rather than the cemetery’s own inventory. A comparable space can cost meaningfully less — we help you compare the location, property and full purchase costs before you decide." },
                { title: "See the place. Make it personal.", text: "Some want to be near a tree, others want to be as far away as possible. Some want to be near a curb, some don’t. Some would like a slope with a view, others want it as flat as possible. There’s a great deal about relatives visiting and the ease of getting to the plot. We can walk the sections with you before you commit.", review: true },
                { title: "A clear path from choice to ownership.", text: "Cemeteries want to be very precise, making sure the person selling has the full and complete authority and that any other co-owners give the required consent. We organize the paperwork and coordinate the transfer. On selected pre-need properties, financing is available for up to two years at 0% interest; our buyer concierge is free.", review: true },
              ].map((item, index) => (
                <article key={item.title} className="py-6 md:py-0">
                  <div className="flex flex-col gap-3">
                    <span className="font-display italic text-xl text-primary shrink-0">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <h3 className="font-display text-2xl sm:text-3xl text-foreground leading-tight">{item.title}</h3>
                      <p data-simon-review={item.review || undefined} className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed max-w-2xl">{item.text}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="mt-12 sm:mt-16 grid lg:grid-cols-12 gap-6 lg:gap-12 border-t border-foreground/20 pt-8">
            <div className="lg:col-span-5">
              <p className="text-xs text-accent font-medium uppercase mb-3">Before you decide</p>
              <h2 className="font-display text-3xl sm:text-4xl text-foreground leading-tight">A few things<br /><span className="italic text-primary">worth knowing.</span></h2>
            </div>
            <div className="lg:col-span-7 divide-y divide-border border-b border-border">
            {[
              {
                q: "How much do burial plots cost in Texas?",
                a: "It varies widely by cemetery and section. Direct-from-cemetery single spaces in major Texas metros generally run from around $2,000 to well over $10,000, and premium mausoleum crypts considerably more. Private resales can offer meaningful savings; the exact difference depends on the property and location.",
              },
              {
                q: "Is it legal to buy a cemetery plot from a private seller?",
                a: "Yes. Texas law allows plot owners to resell their interment rights. The transfer is recorded with the cemetery via a deed or assignment — we handle the paperwork and coordinate with the cemetery so the transfer is clean and documented.",
              },
              {
                q: "Can I buy ahead of time (pre-need)?",
                a: "Absolutely — pre-need buyers usually get the best selection and pricing, and on selected properties we can arrange 0% interest financing for up to two years. At-need buyers are prioritized and we can often present options the same day.",
              },
              {
                q: "Which cemeteries do you serve?",
                a: "We cover cemeteries across Texas, with the most activity around Dallas–Fort Worth and Houston — including Restland Memorial Park, Sparkman/Hillcrest, Bluebonnet Hills, Forest Park and many more. Browse the directory or just tell us the cemetery you have in mind.",
              },
            ].map((f, i) => (
              <details key={i} className="group">
                <summary className="flex items-center justify-between gap-4 py-4 cursor-pointer list-none text-sm sm:text-[15px] font-medium text-foreground hover:text-primary transition-colors [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45 text-lg leading-none">+</span>
                </summary>
                <p className="pb-4 text-sm text-muted-foreground leading-relaxed max-w-3xl">{f.a}</p>
              </details>
            ))}
            </div>
          </div>

          <div className="mt-8 border-t border-foreground/20 pt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm">
            <Link to="/cemetery-plots-for-sale-texas" className="text-primary font-medium hover:underline">How to buy a cemetery plot →</Link>
            <Link to="/cemetery-plot-cost-texas" className="text-primary font-medium hover:underline">Texas cemetery plot costs →</Link>
            <Link to="/cemeteries" className="text-primary font-medium hover:underline">Browse the cemetery directory →</Link>
          </div>
          <EmmaEditorialPassage topic="buyerChecks" />
        </div>
      </section>
    </div>
  );
};

export default BuyProperty;
