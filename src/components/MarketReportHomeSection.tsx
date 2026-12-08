import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { PLOT_GROWTH, BROKER_SHARE, STATS_EDITION, STATS_PATH, TEXAS, TREND_BASE_YEAR, usd } from "@/data/texasPlotStatistics";
import waldenPhoto from "@/assets/michael-walden-portrait.jpg.asset.json";
import grubbPhoto from "@/assets/farley-grubb-profile-portrait.jpg.asset.json";
import millerPhoto from "@/assets/norman-miller-portrait.png.asset.json";
import harveyPhoto from "@/assets/campbell-harvey-portrait.jpg.asset.json";

const ACADEMICS = [
  { name: "Michael L. Walden, Ph.D.", role: "Distinguished Professor Emeritus", school: "North Carolina State University", photo: waldenPhoto.url, pos: "object-center" },
  { name: "Farley Grubb", role: "Professor of Economics (Retired)", school: "University of Delaware", photo: grubbPhoto.url, pos: "object-center" },
  { name: "Norman Miller", role: "Professor Emeritus of Real Estate Finance", school: "University of San Diego", photo: millerPhoto.url, pos: "object-top" },
  { name: "Campbell Harvey", role: "Professor of Finance", school: "Duke University", photo: harveyPhoto.url, pos: "object-top" },
];

const FIGURES = [
  { value: `${Math.round(PLOT_GROWTH * 100)}%`, label: `Average yearly rise in Texas burial plot prices since ${TREND_BASE_YEAR}` },
  { value: usd(TEXAS.average), label: "Average cemetery price for a burial plot in Texas" },
  { value: `${Math.round(BROKER_SHARE * 100)}%`, label: "Of the cemetery's price: the average resale price through a broker" },
];

/** Homepage feature for the annual market report and the academics who commented on it. */
const MarketReportHomeSection = () => (
  <section aria-labelledby="home-market-report-title" className="bg-background py-16 sm:py-24">
    <div className="container mx-auto max-w-[1500px] px-4 sm:px-10 lg:px-16">
      <div className="overflow-hidden rounded-3xl bg-valuation-paper ring-1 ring-foreground/10">
        <div className="grid lg:grid-cols-[1.05fr_1fr]">
          <div className="p-7 sm:p-12 lg:p-16">
            <span className="block text-[11px] font-medium uppercase tracking-[0.3em] text-primary">
              {STATS_EDITION} Market Report · Published every year
            </span>
            <h2 id="home-market-report-title" className="mt-4 font-display text-3xl leading-[1.05] tracking-tight text-foreground sm:text-4xl md:text-5xl">
              The most transparent cemetery broker in Texas.
            </h2>
            <p className="mt-6 max-w-xl text-base font-light leading-relaxed text-muted-foreground sm:text-lg">
              Every year we publish our Texas cemetery plot pricing report, have it reviewed by leading academics, and make it freely available to every buyer and seller of cemetery property in Texas.
            </p>

            <dl className="mt-9 grid gap-6 border-t border-foreground/15 pt-7 sm:grid-cols-3">
              {FIGURES.map((f) => (
                <div key={f.label}>
                  <dd className="font-display text-4xl tracking-tight text-report-navy sm:text-5xl">{f.value}</dd>
                  <dt className="mt-2 text-sm leading-snug text-muted-foreground">{f.label}</dt>
                </div>
              ))}
            </dl>

            <Link
              to={STATS_PATH}
              className="group mt-10 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Read the {STATS_EDITION} Market Report
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="border-t border-foreground/10 bg-secondary/40 p-7 sm:p-12 lg:border-l lg:border-t-0 lg:p-16">
            <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-muted-foreground">Reviewed by leading academics</p>
            <ul className="mt-6 grid gap-x-6 gap-y-6 sm:grid-cols-2">
              {ACADEMICS.map((a) => (
                <li key={a.name} className="flex items-center gap-4">
                  <span className="block h-16 w-16 shrink-0 overflow-hidden rounded-full ring-1 ring-foreground/10">
                    <img src={a.photo} alt={`${a.name}, ${a.school}`} width={64} height={64} loading="lazy" className={`h-full w-full object-cover ${a.pos}`} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-base font-semibold leading-snug text-foreground">{a.name}</span>
                    <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{a.role}</span>
                    <span className="block text-sm leading-snug text-muted-foreground">{a.school}</span>
                  </span>
                </li>
              ))}
            </ul>

            <figure className="mt-9 border-t border-foreground/15 pt-7">
              <blockquote className="font-display text-xl leading-snug text-foreground sm:text-2xl">
                <p>“Burial prices rising faster than the CPI point to a microeconomic market issue: supply and demand.”</p>
              </blockquote>
              <figcaption className="mt-4 text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">Farley Grubb</span> · University of Delaware, commenting on the {STATS_EDITION} report
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </div>
  </section>
);

export default MarketReportHomeSection;
