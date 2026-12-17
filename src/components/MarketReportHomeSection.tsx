import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/router-compat";
import { STATS_EDITION, STATS_PATH, TREND, TREND_BASE_YEAR, TREND_LAST_YEAR } from "@/data/texasPlotStatistics";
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
const W = 520, H = 230, L = 6, R = 12, T = 14, B = 30;
const Y_MIN = 100, Y_MAX = 150;
const px = (i: number) => L + (i * (W - L - R)) / (POINTS.length - 1);
const py = (v: number) => T + ((Y_MAX - v) / (Y_MAX - Y_MIN)) * (H - T - B);
const line = (key: "texas" | "core") => POINTS.map((p, i) => `${i ? "L" : "M"}${px(i).toFixed(1)},${py(p[key] ?? 100).toFixed(1)}`).join(" ");
const GAP_AREA = `${line("texas")} ${[...POINTS].reverse().map((p, i) => `L${px(POINTS.length - 1 - i).toFixed(1)},${py(p.core ?? 100).toFixed(1)}`).join(" ")} Z`;

const TrendChart = () => (
  <figure className="border border-foreground/20 bg-valuation-paper p-5 md:p-7">
    <p className="border-b border-foreground/15 pb-3 text-sm text-foreground"><span className="font-semibold">Figure 1.</span> Texas burial plot prices and consumer prices, {TREND_BASE_YEAR}–{TREND_LAST_YEAR}.</p>
    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
      <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 bg-report-navy" />Burial plot prices</span>
      <span className="inline-flex items-center gap-2"><span className="h-0.5 w-5 bg-report-gold" />Consumer prices</span>
    </div>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Line chart comparing Texas burial plot prices with consumer prices, ${TREND_BASE_YEAR} to ${TREND_LAST_YEAR}. The figures are in the report.`} className="mt-4 h-auto w-full">
      {[100, 110, 120, 130, 140, 150].map((v) => (
        <line key={v} x1={L} x2={W - R} y1={py(v)} y2={py(v)} className="stroke-foreground/10" strokeWidth={1} />
      ))}
      {POINTS.map((p, i) => (
        <text key={p.year} x={px(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === POINTS.length - 1 ? "end" : "middle"} className="fill-muted-foreground text-[14px]">{p.year}</text>
      ))}
      <path d={GAP_AREA} className="fill-report-navy/10" />
      <path d={line("core")} fill="none" className="stroke-report-gold" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      <path d={line("texas")} fill="none" className="stroke-report-navy" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      {POINTS.map((p, i) => <circle key={p.year} cx={px(i)} cy={py(p.texas ?? 100)} r={3.5} className="fill-valuation-paper stroke-report-navy" strokeWidth={2} />)}
    </svg>
    <figcaption className="mt-4 border-t border-foreground/15 pt-3 text-xs leading-relaxed text-muted-foreground">Source: Texas Cemetery Brokers, {STATS_EDITION} Annual Report; U.S. Bureau of Labor Statistics. The figures are published in the report.</figcaption>
  </figure>
);

const LABEL = "text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground";
/** Graph-paper ruling, as on the report's cover. */
const GRID = {
  backgroundImage: "linear-gradient(hsl(var(--foreground) / 0.07) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground) / 0.07) 1px, transparent 1px)",
  backgroundSize: "28px 28px",
  maskImage: "linear-gradient(to bottom, black 20%, transparent)",
  WebkitMaskImage: "linear-gradient(to bottom, black 20%, transparent)",
} as const;

const DEFAULT_INTRO = `Each year we publish our research on cemetery plot prices across Texas. The ${STATS_EDITION} report includes comments from leading academics and is freely available to every buyer and seller of cemetery property in Texas.`;

/** Feature for the annual market report and the academics who commented on it. */
const MarketReportHomeSection = ({ intro = DEFAULT_INTRO }: { intro?: string }) => (
  <section aria-labelledby="home-market-report-title" className="bg-background px-4 pt-10 sm:px-8 sm:pt-12">
    <div className="relative mx-auto max-w-[1240px] overflow-hidden border border-foreground/20 bg-valuation-paper px-5 py-7 shadow-soft sm:px-8 sm:py-8 lg:px-10">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={GRID} />
      <div className="relative">
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground pb-3 ${LABEL}`}>
        <span>Texas Cemetery Brokers · Research</span><span>Annual Report · {STATS_EDITION}</span>
      </div>

      <div className="mt-6 grid items-center gap-6 lg:grid-cols-[1fr_1.05fr] lg:gap-10">
        <div>
          <h2 id="home-market-report-title" className="font-body text-3xl font-semibold leading-[1.12] text-foreground sm:text-4xl">
            <span className="block text-report-navy">{STATS_EDITION} Annual Report</span>
            <span className="block">Texas cemetery plot prices and burial plot costs</span>
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-foreground/80 sm:text-base">
            {intro}
          </p>
          <Button asChild className="mt-5 h-auto whitespace-normal rounded-sm bg-report-navy px-5 py-3 text-primary-foreground hover:bg-report-navy/90">
          <Link
            to={STATS_PATH}
            className="group"
          >
            Read the {STATS_EDITION} Annual Report
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
          </Button>
        </div>
        <TrendChart />
      </div>

      <div className="mt-7 border-t border-foreground/25 pt-5">
        <p className={LABEL}>Comments by</p>
        <ul className="mt-4 grid gap-x-6 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
          {ACADEMICS.map((a) => (
            <li key={a.name} className="flex items-center gap-4">
              <span className="block h-12 w-12 shrink-0 overflow-hidden rounded-sm">
                <img src={a.photo} alt={`${a.name}, ${a.school}`} width={64} height={64} loading="lazy" className={`h-full w-full object-cover ${a.pos}`} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug text-report-blue">{a.name}</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{a.role}</span>
                <span className="block text-xs leading-snug text-muted-foreground">{a.school}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      </div>
    </div>
  </section>
);

export default MarketReportHomeSection;
