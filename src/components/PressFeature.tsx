import { ArrowUpRight } from "lucide-react";
import yahooFinanceLogo from "@/assets/press/yahoo-finance-logo.svg.asset.json";
import moneywiseLogo from "@/assets/press/moneywise-logo-yellow.svg.asset.json";
import aolLogo from "@/assets/press/aol-logo.svg.asset.json";

// One Moneywise article (Becky Robertson, 16 Sep 2026), syndicated by Yahoo Finance and AOL.
// It cites research published by Bayer Cemetery Brokers; wording below is quoted from the article.
const OUTLETS = [
  {
    name: "Yahoo Finance",
    logo: yahooFinanceLogo.url,
    size: "h-9 sm:h-11 lg:h-12",
    href: "https://finance.yahoo.com/real-estate/articles/cemetery-plot-prices-jumped-65-113500939.html",
  },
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
];

const PressFeature = () => (
  <section aria-labelledby="press-feature-title" className="bg-background px-4 py-6 sm:px-8 sm:py-8">
    <div className="mx-auto max-w-[1240px] border border-foreground/20 bg-valuation-paper px-5 py-10 text-center shadow-soft sm:px-10 sm:py-14">
      <h2 id="press-feature-title" className="flex items-center justify-center gap-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
        <span aria-hidden="true" className="h-px w-8 bg-foreground/25 sm:w-14" />
        As featured in
        <span aria-hidden="true" className="h-px w-8 bg-foreground/25 sm:w-14" />
      </h2>

      <ul className="mx-auto mt-8 grid max-w-4xl grid-cols-1 items-center gap-8 sm:mt-10 sm:grid-cols-3 sm:gap-0">
        {OUTLETS.map((outlet, index) => (
          <li key={outlet.name} className={`flex min-w-0 justify-center sm:px-6 ${index > 0 ? "sm:border-l sm:border-foreground/20" : ""}`}>
            <a
              href={outlet.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Read the article on ${outlet.name}`}
              className="block transition-transform duration-300 hover:scale-[1.03] focus-visible:scale-[1.03] motion-reduce:transition-none motion-reduce:hover:scale-100"
            >
              <img src={outlet.logo} alt={`${outlet.name} logo`} className={`${outlet.size} w-auto max-w-full object-contain`} loading="lazy" />
            </a>
          </li>
        ))}
      </ul>

      <figure className="mx-auto mt-10 max-w-3xl border-t border-foreground/15 pt-8 sm:mt-12 sm:pt-10">
        <blockquote className="font-display text-lg leading-relaxed text-foreground sm:text-xl lg:text-2xl">
          “Bayer Cemetery Brokers, for example, highlights a 65% price appreciation of the property type between 2018 and 2024, while consumer inflation rose 25% in comparison.”
        </blockquote>
        <figcaption className="mt-6">
          <p className="mx-auto max-w-xl text-xs leading-relaxed text-muted-foreground">
            Becky Robertson, Moneywise, September 16, 2026. Also published by Yahoo Finance and AOL. The figures come from research published by Bayer Cemetery Brokers, the firm Texas Cemetery Brokers is operated with.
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
    </div>
  </section>
);

export default PressFeature;
