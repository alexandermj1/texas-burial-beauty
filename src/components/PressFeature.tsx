import { ArrowUpRight } from "lucide-react";
import { Link } from "@/lib/router-compat";
import yahooFinanceLogo from "@/assets/press/yahoo-finance-logo.svg.asset.json";
import moneywiseLogo from "@/assets/press/moneywise-logo-yellow.svg.asset.json";
import aolLogo from "@/assets/press/aol-logo.svg.asset.json";
import njLogo from "@/assets/press/nj-logo.png.asset.json";
import clevelandLogo from "@/assets/press/cleveland-logo.png.asset.json";

// One Moneywise article (Becky Robertson, 16 Sep 2026), syndicated by Yahoo Finance and AOL.
// NJ.com and Cleveland.com carry a separate Claudia Dimuro story citing Bayer's research.
// It cites Bayer Cemetery Brokers' research; the full display uses an attributed summary.
const OUTLETS = [
  {
    name: "Moneywise",
    logo: moneywiseLogo.url,
    size: "h-12 sm:h-14 lg:h-16",
    href: "https://moneywise.com/investing/real-estate/cemetery-plot-flipping-investment",
  },
  {
    name: "AOL",
    logo: aolLogo.url,
    size: "h-9 sm:h-11 lg:h-12",
    href: "https://www.aol.com/articles/forget-flipping-houses-people-now-113500000.html",
  },
  {
    name: "Yahoo Finance",
    logo: yahooFinanceLogo.url,
    size: "h-9 sm:h-11 lg:h-12",
    href: "https://finance.yahoo.com/real-estate/articles/cemetery-plot-prices-jumped-65-113500939.html",
  },
  {
    name: "NJ.com",
    logo: njLogo.url,
    size: "h-10 sm:h-12",
    href: "https://www.nj.com/news/2026/09/even-dying-has-gotten-more-expensive-in-the-us.html",
  },
  {
    name: "Cleveland.com",
    logo: clevelandLogo.url,
    size: "h-7 sm:h-8",
    href: "https://www.cleveland.com/news/2026/09/even-dying-has-gotten-more-expensive-in-the-us.html",
  },
];

// Render with the section (not an effect) so build-time HTML includes the sources.
// Coverage concerns Bayer's research, not an endorsement of Texas Cemetery Brokers.
const PRESS_COVERAGE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Research in the press",
  description: "Coverage citing Bayer Cemetery Brokers’ California research. Texas Cemetery Brokers is operated with Bayer Cemetery Brokers.",
  numberOfItems: OUTLETS.length,
  itemListElement: OUTLETS.map((outlet, index) => ({
    "@type": "ListItem",
    position: index + 1,
    item: {
      "@type": "NewsArticle",
      url: outlet.href,
      publisher: { "@type": "Organization", name: outlet.name },
      about: { "@type": "Organization", name: "Bayer Cemetery Brokers" },
      description: "News coverage citing Bayer Cemetery Brokers’ cemetery plot research.",
    },
  })),
};

/** Slim strip for the regional pages: a trust signal beside the page's own content, not a feature. */
const RegionalPress = ({ city, metro, className = "" }: { city: string; metro: string; className?: string }) => (
  <section aria-labelledby="press-feature-title" className={className}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PRESS_COVERAGE_SCHEMA).replace(/</g, "\\u003c") }} />
    <div className="grid gap-x-10 gap-y-5 border-y border-foreground/15 py-5 md:py-6 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] lg:items-center">
      <div className="text-center lg:text-left">
        <h2 id="press-feature-title" className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
          Our research in the press
        </h2>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted-foreground lg:mx-0">
          National coverage of Bayer Cemetery Brokers’ California price research. Texas Cemetery Brokers, serving {metro}, is operated with Bayer.{" "}
          <Link to="/texas-cemetery-plot-statistics" className="font-semibold text-report-navy underline-offset-4 hover:underline">
            See our Texas report for {city} buyers and sellers
          </Link>
        </p>
      </div>
      <ul className="flex flex-wrap items-center justify-center gap-x-7 gap-y-4 lg:flex-nowrap lg:justify-between">
        {OUTLETS.map((outlet) => (
          <li key={outlet.name} className="flex h-9 min-w-0 items-center justify-center">
            <a
              href={outlet.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Read ${outlet.name} coverage citing Bayer Cemetery Brokers’ research`}
              className="block opacity-80 transition-opacity duration-300 hover:opacity-100 focus-visible:opacity-100 motion-reduce:transition-none"
            >
              <img src={outlet.logo} alt={`${outlet.name} logo`} className={`${outlet.name === "Moneywise" ? "h-9" : outlet.name === "Cleveland.com" ? "h-5" : "h-7"} w-auto max-w-full object-contain`} loading="lazy" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

const PressFeature = ({ compact = false, integrated = false }: { compact?: boolean; integrated?: boolean }) => (
  <section aria-labelledby="press-feature-title" className={integrated ? "w-full" : compact ? "px-6 pb-4 pt-8" : "bg-background px-4 py-6 sm:px-8 sm:py-8"}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PRESS_COVERAGE_SCHEMA).replace(/</g, "\\u003c") }} />
    <div className={integrated ? "border-y border-foreground/20 py-6 text-center" : compact ? "mx-auto max-w-[1240px] border-y border-foreground/20 py-7 text-center" : "mx-auto max-w-[1240px] border border-foreground/20 bg-valuation-paper px-5 py-10 text-center shadow-soft sm:px-10 sm:py-14"}>
      <h2 id="press-feature-title" className="flex items-center justify-center gap-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
        <span aria-hidden="true" className="h-px w-8 bg-foreground/25 sm:w-14" />
        Research in the press
        <span aria-hidden="true" className="h-px w-8 bg-foreground/25 sm:w-14" />
      </h2>

      <ul className={integrated ? "mx-auto mt-5 flex max-w-5xl flex-wrap items-center justify-center gap-x-6 gap-y-3" : "mx-auto mt-8 flex max-w-5xl flex-wrap items-center justify-center gap-x-8 gap-y-8 sm:mt-10"}>
        {OUTLETS.map((outlet) => (
          <li key={outlet.name} className={integrated ? "flex h-12 w-[calc(50%-0.75rem)] min-w-0 items-center justify-center md:w-[calc(20%-1.2rem)]" : "flex h-16 w-[calc(50%-1rem)] min-w-0 items-center justify-center sm:w-[calc(33.333%-1.5rem)] lg:w-[calc(20%-1.6rem)]"}>
            <a
              href={outlet.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Read ${outlet.name} coverage citing Bayer Cemetery Brokers’ research`}
              className="block max-w-full transition-transform duration-300 hover:scale-[1.03] focus-visible:scale-[1.03] motion-reduce:transition-none motion-reduce:hover:scale-100"
            >
              <img src={outlet.logo} alt={`${outlet.name} logo`} className={`${integrated ? (outlet.name === "Moneywise" ? "h-11 md:h-12" : outlet.name === "Cleveland.com" ? "h-6 md:h-7" : "h-8 md:h-9") : outlet.size} w-auto max-w-full object-contain`} loading="lazy" />
            </a>
          </li>
        ))}
      </ul>

      {integrated ? (
        <p className="mx-auto mt-4 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          Citing Bayer Cemetery Brokers’ California research. Texas Cemetery Brokers is operated with Bayer Cemetery Brokers.
        </p>
      ) : compact ? (
        <p className="mx-auto mt-6 max-w-3xl text-xs leading-relaxed text-muted-foreground">
          Coverage of Bayer Cemetery Brokers’ California research, published in September 2026. Texas Cemetery Brokers is operated with Bayer Cemetery Brokers.
        </p>
      ) : (
      <figure className="mx-auto mt-10 max-w-3xl border-t border-foreground/15 pt-8 sm:mt-12 sm:pt-10">
        <p className="font-display text-lg leading-relaxed text-foreground sm:text-xl lg:text-2xl">
          Bayer Cemetery Brokers highlights a 65% price appreciation of the property type between 2018 and 2024, while consumer inflation rose 25% in comparison.
        </p>
        <figcaption className="mt-6">
          <p className="mx-auto max-w-xl text-xs leading-relaxed text-muted-foreground">
            Adapted from Becky Robertson, Moneywise, September 16, 2026; also published by Yahoo Finance and AOL. Additional coverage by Claudia Dimuro on NJ.com and Cleveland.com cites Bayer’s research. Bayer Cemetery Brokers is the firm Texas Cemetery Brokers is operated with.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-x-8 gap-y-2">
            {OUTLETS.map((outlet) => (
              <a
                key={outlet.name}
                href={outlet.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-report-navy underline-offset-4 hover:underline"
              >
                Read on {outlet.name} <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </figcaption>
      </figure>
      )}
    </div>
  </section>
);

export { RegionalPress };
export default PressFeature;
