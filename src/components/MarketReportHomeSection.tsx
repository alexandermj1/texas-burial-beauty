import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { STATS_EDITION, STATS_PATH, TREND, TREND_BASE_YEAR, TREND_LAST_YEAR, TREND_SUMMARY } from "@/data/texasPlotStatistics";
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

// Chart geometry: both series indexed to the base year = 100, as published in the report.
const POINTS = TREND.filter((p) => p.year >= TREND_BASE_YEAR);
const W = 520, H = 230, L = 34, R = 12, T = 14, B = 30;
const Y_MIN = 100, Y_MAX = 150;
const px = (i: number) => L + (i * (W - L - R)) / (POINTS.length - 1);
const py = (v: number) => T + ((Y_MAX - v) / (Y_MAX - Y_MIN)) * (H - T - B);
const line = (key: "texas" | "core") => POINTS.map((p, i) => `${i ? "L" : "M"}${px(i).toFixed(1)},${py(p[key]!).toFixed(1)}`).join(" ");
const GAP_AREA = `${line("texas")} ${[...POINTS].reverse().map((p, i) => `L${px(POINTS.length - 1 - i).toFixed(1)},${py(p.core!).toFixed(1)}`).join(" ")} Z`;

const TrendChart = () => (
  <figure className="mt-9 border-t border-foreground/15 pt-7">
    <figcaption className="text-sm font-semibold text-foreground">
      Texas burial plot prices and inflation, {TREND_BASE_YEAR}–{TREND_LAST_YEAR}
    </figcaption>
    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
      <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 bg-report-navy" />Burial plot prices, up {TREND_SUMMARY.plotTotal}%</span>
      <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 bg-report-gold" />Inflation, up {TREND_SUMMARY.coreTotal}%</span>
    </div>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Line chart: Texas burial plot prices rose ${TREND_SUMMARY.plotTotal}% from ${TREND_BASE_YEAR} to ${TREND_LAST_YEAR}, against ${TREND_SUMMARY.coreTotal}% for inflation.`} className="mt-4 h-auto w-full max-w-xl">
      {[100, 110, 120, 130, 140, 150].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={py(v)} y2={py(v)} className="stroke-foreground/10" strokeWidth={1} />
          <text x={L - 8} y={py(v) + 4} textAnchor="end" className="fill-muted-foreground text-[14px]">{v}</text>
        </g>
      ))}
      {POINTS.map((p, i) => (
        <text key={p.year} x={px(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === POINTS.length - 1 ? "end" : "middle"} className="fill-muted-foreground text-[14px]">{p.year}</text>
      ))}
      <path d={GAP_AREA} className="fill-report-navy/10" />
      <path d={line("core")} fill="none" className="stroke-report-gold" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      <path d={line("texas")} fill="none" className="stroke-report-navy" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      {POINTS.map((p, i) => <circle key={p.year} cx={px(i)} cy={py(p.texas!)} r={3.5} className="fill-valuation-paper stroke-report-navy" strokeWidth={2} />)}
    </svg>
    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Index, {TREND_BASE_YEAR} = 100. Inflation is the U.S. Consumer Price Index (Bureau of Labor Statistics). Source: Texas Cemetery Brokers, {STATS_EDITION} Annual Report.</p>
  </figure>
);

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
              The {STATS_EDITION} Texas Cemetery Plot Market Report.
            </h2>
            <p className="mt-6 max-w-xl text-base font-light leading-relaxed text-muted-foreground sm:text-lg">
              Each year we publish our research on cemetery plot prices across Texas. The {STATS_EDITION} report is reviewed by leading academics and is freely available to every buyer and seller of cemetery property in Texas.
            </p>

            <TrendChart />

            <Link
              to={STATS_PATH}
              className="group mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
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
