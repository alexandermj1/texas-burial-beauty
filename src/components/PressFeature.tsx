import { ArrowUpRight } from "lucide-react";
import yahooFinanceLogo from "@/assets/press/yahoo-finance-logo.svg.asset.json";
import moneywiseLogo from "@/assets/press/moneywise-logo.png.asset.json";

// One Moneywise article (Becky Robertson, 16 Sep 2026), syndicated by Yahoo Finance.
// It cites research published by Bayer Cemetery Brokers; wording below is quoted from the article.
const OUTLETS = [
  {
    name: "Yahoo Finance",
    logo: yahooFinanceLogo.url,
    size: "h-6 sm:h-7",
    href: "https://finance.yahoo.com/real-estate/articles/cemetery-plot-prices-jumped-65-113500939.html",
  },
  {
    name: "Moneywise",
    logo: moneywiseLogo.url,
    size: "h-6 sm:h-7",
    href: "https://moneywise.com/investing/real-estate/cemetery-plot-flipping-investment",
  },
];

const PressFeature = () => (
  <section aria-labelledby="press-feature-title" className="bg-background px-4 py-6 sm:px-8 sm:py-8">
    <div className="mx-auto grid max-w-[1240px] border border-foreground/20 bg-valuation-paper shadow-soft lg:grid-cols-[minmax(280px,0.8fr)_2fr]">
      <div className="flex flex-col justify-between gap-8 border-b border-foreground/15 px-5 py-8 sm:px-8 lg:border-b-0 lg:border-r lg:px-10 lg:py-10">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">As featured in</p>
          <h2 id="press-feature-title" className="mt-2 font-display text-xl leading-snug text-foreground sm:text-2xl">Our research, in the national press.</h2>
        </div>
        <ul className="flex flex-wrap items-center gap-x-8 gap-y-6 lg:flex-col lg:items-start lg:gap-7">
          {OUTLETS.map((outlet) => (
            <li key={outlet.name}>
              <a
                href={outlet.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Read the article on ${outlet.name}`}
                className="block opacity-80 brightness-0 transition duration-300 hover:opacity-100 hover:brightness-100 focus-visible:opacity-100 focus-visible:brightness-100 motion-reduce:transition-none"
              >
                <img src={outlet.logo} alt={`${outlet.name} logo`} className={`${outlet.size} w-auto`} loading="lazy" />
              </a>
            </li>
          ))}
        </ul>
      </div>

      <figure className="px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Moneywise · September 16, 2026</p>
        <p className="mt-3 font-display text-2xl leading-tight text-foreground sm:text-3xl lg:text-4xl">
          “Cemetery plot prices jumped 65% from 2018 to 2024”
        </p>
        <blockquote className="mt-6 border-l border-foreground/25 pl-5 text-sm leading-relaxed text-muted-foreground sm:text-base">
          “Bayer Cemetery Brokers, for example, highlights a 65% price appreciation of the property type between 2018 and 2024, while consumer inflation rose 25% in comparison.”
        </blockquote>
        <figcaption className="mt-6 flex flex-col gap-4 border-t border-foreground/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            By Becky Robertson. The figures come from research published by Bayer Cemetery Brokers, the firm Texas Cemetery Brokers is operated with.
          </p>
          <div className="flex shrink-0 flex-wrap gap-x-6 gap-y-2">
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
