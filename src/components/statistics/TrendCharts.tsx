// Price-trend charts for the annual report: an indexed line chart with shaded
// areas, selectable series and a year readout, and the Texas–California growth bars.
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  CALIFORNIA, CLASSIFIED_SHARE, INFLATION_GAP, INFLATION_GAP_SUMMARY, PLOT_GROWTH, TEXAS, TREND, TREND_BASE_YEAR, TREND_LAST_YEAR, TREND_SUMMARY,
  resalePrice, usd, type TrendKey,
} from "@/data/texasPlotStatistics";
import { useScrollMotionEnabled } from "./StatCharts";

const EASE = [0.22, 1, 0.36, 1] as const;
const color = (token: string) => `hsl(var(--report-${token}))`;

const SERIES: { key: TrendKey; label: string; note: string; token: string; fill: number; dash?: string }[] = [
  { key: "texas", label: "Texas burial plots", note: "Texas Cemetery Brokers", token: "navy", fill: 0.16 },
  { key: "california", label: "California burial plots", note: "Bayer Cemetery Brokers", token: "teal", fill: 0.12 },
  { key: "core", label: "Core CPI", note: "U.S., excluding food and energy", token: "gold", fill: 0.16 },
  { key: "headline", label: "CPI, all items", note: "U.S. consumer prices", token: "slate", fill: 0, dash: "5 4" },
];

const useWidth = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(960);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const measured = el.getBoundingClientRect().width;
      if (measured > 0) setWidth(measured);
    };
    measure();
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return [ref, width] as const;
};

const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(1)}%`;

/** Indexed price trend, 2021 = 100. Series can be switched on and off and the year read off by pointing. */
export const PriceTrendChart = () => {
  const [ref, width] = useWidth();
  const [on, setOn] = useState<Record<TrendKey, boolean>>({ texas: true, california: true, core: true, headline: false });
  const [from, setFrom] = useState<2018 | 2021>(2018);
  const [hover, setHover] = useState<number | null>(null);

  const points = TREND.filter((p) => p.year >= from);
  const shown = SERIES.filter((s) => on[s.key]);
  const values = points.flatMap((p) => shown.map((s) => p[s.key]).filter((v): v is number => v !== null));
  const lo = Math.floor((Math.min(...values, 100) - 4) / 10) * 10;
  const hi = Math.ceil((Math.max(...values, 100) + 2) / 10) * 10;
  const ticks = Array.from({ length: (hi - lo) / 10 + 1 }, (_, i) => lo + i * 10);

  const compact = width < 560;
  const height = compact ? 300 : 420;
  const m = { l: 40, r: 26, t: 14, b: 30 };
  const x = (year: number) => m.l + ((year - from) / (TREND_LAST_YEAR - from)) * (width - m.l - m.r);
  const y = (v: number) => m.t + (1 - (v - lo) / (hi - lo)) * (height - m.t - m.b);
  const active = hover !== null && hover >= from ? hover : TREND_LAST_YEAR;
  const activePoint = TREND.find((p) => p.year === active)!;

  const toggle = (key: TrendKey) => setOn((cur) => {
    const next = { ...cur, [key]: !cur[key] };
    return Object.values(next).some(Boolean) ? next : cur;
  });
  const point = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - box.left - m.l) / (box.width - m.l - m.r);
    setHover(Math.min(TREND_LAST_YEAR, Math.max(from, Math.round(from + ratio * (TREND_LAST_YEAR - from)))));
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Index, {TREND_BASE_YEAR} = 100 · reading <strong className="font-semibold tabular-nums text-foreground">{active}</strong></p>
        <div role="group" aria-label="Choose the years shown" className="inline-flex border border-foreground/25 text-xs">
          {([2018, 2021] as const).map((yr) => (
            <button key={yr} type="button" aria-pressed={from === yr} onClick={() => { setFrom(yr); setHover(null); }}
              className={`px-3.5 py-1.5 font-semibold tabular-nums transition-colors ${from === yr ? "bg-report-navy text-background" : "text-muted-foreground hover:text-foreground"}`}>{yr}–{TREND_LAST_YEAR}</button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 border-l border-t border-foreground/15 lg:grid-cols-4">
        {SERIES.map((s) => {
          const v = activePoint[s.key];
          return (
            <button key={s.key} type="button" aria-pressed={on[s.key]} onClick={() => toggle(s.key)}
              className={`border-b border-r border-foreground/15 p-3 text-left transition-colors hover:bg-muted/60 md:p-4 ${on[s.key] ? "" : "opacity-45"}`}>
              <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <span aria-hidden className="h-0.5 w-5 shrink-0" style={{ background: on[s.key] ? color(s.token) : "hsl(var(--muted-foreground))" }} />{s.label}
              </span>
              <span className="mt-0.5 block text-[11px] text-muted-foreground">{s.note}</span>
              <span className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-semibold tracking-tight tabular-nums text-foreground md:text-3xl">{v === null ? "n/a" : v.toFixed(1)}</span>
                {v !== null && <span className="text-xs tabular-nums text-muted-foreground">{signed(v - 100)} vs {TREND_BASE_YEAR}</span>}
              </span>
            </button>
          );
        })}
      </div>

      <div ref={ref} className="mt-6">
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} role="img" className="block touch-pan-y select-none"
          aria-label={`Line chart of burial plot prices and consumer prices, indexed to ${TREND_BASE_YEAR} = 100. The full figures are in the table below.`}
          onPointerMove={point} onPointerDown={point} onPointerLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke="hsl(var(--foreground))" strokeOpacity={t === 100 ? 0.45 : 0.1} strokeDasharray={t === 100 ? "2 3" : undefined} />
              <text x={m.l - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="hsl(var(--muted-foreground))" style={{ fontVariantNumeric: "tabular-nums" }}>{t}</text>
            </g>
          ))}
          {points.map((p) => (compact && (p.year - from) % 2 ? null : (
            <text key={p.year} x={x(p.year)} y={height - 8} textAnchor="middle" fontSize={11} fill="hsl(var(--muted-foreground))" style={{ fontVariantNumeric: "tabular-nums" }}>{p.year}</text>
          )))}
          {points.map((p) => <line key={p.year} x1={x(p.year)} x2={x(p.year)} y1={height - m.b} y2={height - m.b + 5} stroke="hsl(var(--foreground))" strokeOpacity={0.3} />)}
          <line x1={m.l} x2={width - m.r} y1={height - m.b} y2={height - m.b} stroke="hsl(var(--foreground))" strokeOpacity={0.5} />

          {shown.map((s) => {
            const pts = points.filter((p) => p[s.key] !== null).map((p) => [x(p.year), y(p[s.key]!)] as const);
            if (pts.length < 2) return null;
            const line = pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
            const base = height - m.b;
            return (
              <g key={`${s.key}-${from}`}>
                {s.fill > 0 && <path d={`${line} L${pts[pts.length - 1][0].toFixed(1)},${base} L${pts[0][0].toFixed(1)},${base} Z`} fill={color(s.token)} fillOpacity={s.fill} />}
                <motion.path d={line} fill="none" stroke={color(s.token)} strokeWidth={s.key === "texas" ? 3 : 2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash}
                  initial={false} transition={{ duration: 0.5, ease: EASE }} />
              </g>
            );
          })}

          <line x1={x(active)} x2={x(active)} y1={m.t} y2={height - m.b} stroke="hsl(var(--foreground))" strokeOpacity={0.55} />
          {shown.map((s) => activePoint[s.key] === null ? null : (
            <circle key={s.key} cx={x(active)} cy={y(activePoint[s.key]!)} r={5} fill={color(s.token)} stroke="hsl(var(--background))" strokeWidth={2} />
          ))}
        </svg>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Point at the chart to read a year. Select a series above to show or hide it.</p>
    </div>
  );
};

const GROUPS = [
  {
    title: "Texas", period: `${TREND_BASE_YEAR}–${TREND_LAST_YEAR}`, source: "Texas Cemetery Brokers",
    rows: [
      { label: "Burial plot prices", value: PLOT_GROWTH * 100, token: "navy" },
      { label: "Core CPI", value: TREND_SUMMARY.coreAnnual, token: "gold" },
    ],
  },
  {
    title: "California", period: "2018–2024", source: CALIFORNIA.source,
    rows: [
      { label: "Burial plot prices", value: CALIFORNIA.annual.plots, token: "teal" },
      { label: "House prices", value: CALIFORNIA.annual.housing, token: "sky" },
      { label: "Inflation (CPI)", value: CALIFORNIA.annual.inflation, token: "gold" },
    ],
  },
];

/** Average annual growth, Texas beside California, on one shared scale. */
export const GrowthComparisonChart = () => {
  const max = 12;
  const ticks = [0, 3, 6, 9, 12];
  return (
    <div>
      <div className="hidden justify-between pl-[34%] pr-14 text-[11px] tabular-nums text-muted-foreground md:flex">
        {ticks.map((t) => <span key={t} className="w-0 whitespace-nowrap">{t}%</span>)}
      </div>
      <div className="mt-2 divide-y divide-foreground/15 border-y border-foreground/25">
        {GROUPS.map((g) => (
          <div key={g.title} className="py-5 md:grid md:grid-cols-[34%_1fr] md:gap-0">
            <div className="pr-4">
              <p className="text-lg font-semibold tracking-tight text-foreground">{g.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{g.period} · {g.source}</p>
            </div>
            <ul className="mt-4 space-y-3 md:mt-0">
              {g.rows.map((r, i) => (
                <li key={r.label}>
                  <p className="text-xs text-foreground/80">{r.label}</p>
                  <div className="mt-1 flex items-center gap-3">
                    <div className="relative h-5 flex-1">
                      {ticks.map((t) => <span key={t} aria-hidden className="absolute inset-y-0 w-px bg-foreground/10" style={{ left: `${(t / max) * 100}%` }} />)}
                      <motion.div className="relative h-full origin-left" style={{ width: `${(r.value / max) * 100}%`, background: color(r.token) }}
                        initial={false} transition={{ duration: 0.9, delay: 0.08 * i, ease: EASE }} />
                    </div>
                    <span className="w-11 text-right text-base font-semibold tabular-nums text-foreground">{r.value.toFixed(1)}%</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * The average cemetery price in dollars against the base-year price carried
 * forward by core CPI alone. The shaded wedge is the rise above inflation; the
 * 2026 resale prices are marked on the same scale.
 */
export const InflationGapChart = () => {
  const [ref, width] = useWidth();
  const [hover, setHover] = useState<number | null>(null);
  const reveal = useScrollMotionEnabled();

  const compact = width < 560;
  const height = compact ? 300 : 420;
  const m = { l: 44, r: compact ? 18 : 132, t: 16, b: 30 };
  const lo = 4000;
  const hi = 14000;
  const ticks = [4000, 6000, 8000, 10000, 12000, 14000];
  const x = (year: number) => m.l + ((year - TREND_BASE_YEAR) / (TREND_LAST_YEAR - TREND_BASE_YEAR)) * (width - m.l - m.r);
  const y = (v: number) => m.t + (1 - (v - lo) / (hi - lo)) * (height - m.t - m.b);
  const path = (key: "cemetery" | "inflationOnly") => INFLATION_GAP.map((p, i) => `${i ? "L" : "M"}${x(p.year).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");
  const wedge = `${path("cemetery")} ${[...INFLATION_GAP].reverse().map((p) => `L${x(p.year).toFixed(1)},${y(p.inflationOnly).toFixed(1)}`).join(" ")} Z`;

  const active = hover ?? TREND_LAST_YEAR;
  const row = INFLATION_GAP.find((p) => p.year === active)!;
  const last = INFLATION_GAP[INFLATION_GAP.length - 1];
  const { broker, brokerMatch } = INFLATION_GAP_SUMMARY;
  const classified = resalePrice(TEXAS.average, CLASSIFIED_SHARE);
  const endX = x(TREND_LAST_YEAR);
  const matchX = brokerMatch ? x(brokerMatch.at) : endX;

  const point = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - box.left - m.l) / (box.width - m.l - m.r);
    setHover(Math.min(TREND_LAST_YEAR, Math.max(TREND_BASE_YEAR, Math.round(TREND_BASE_YEAR + ratio * (TREND_LAST_YEAR - TREND_BASE_YEAR)))));
  };

  const cells = [
    { label: "Average cemetery price", note: `Per space, ${active}`, value: usd(row.cemetery), swatch: color("navy") },
    { label: `${TREND_BASE_YEAR} price with inflation only`, note: `Core CPI, ${active}`, value: usd(row.inflationOnly), swatch: color("gold") },
    { label: "Rise above inflation", note: `Per space, ${active}`, value: usd(row.above), swatch: "hsl(var(--report-navy) / 0.3)" },
    { label: "Resale through a broker", note: `Average, ${TREND_LAST_YEAR}`, value: usd(broker), swatch: color("teal") },
  ];

  return (
    <div>
      <p className="text-xs text-muted-foreground">Dollars per space · reading <strong className="font-semibold tabular-nums text-foreground">{active}</strong></p>
      <dl className="mt-4 grid grid-cols-2 border-l border-t border-foreground/15 lg:grid-cols-4">
        {cells.map((c) => (
          <div key={c.label} className="border-b border-r border-foreground/15 p-3 md:p-4">
            <dt className="flex items-start gap-2 text-xs font-semibold text-foreground">
              <span aria-hidden className="mt-1.5 h-1 w-5 shrink-0" style={{ background: c.swatch }} />{c.label}
            </dt>
            <dd>
              <span className="mt-0.5 block text-[11px] text-muted-foreground">{c.note}</span>
              <span className="mt-2 block text-2xl font-semibold tracking-tight tabular-nums text-foreground md:text-3xl">{c.value}</span>
            </dd>
          </div>
        ))}
      </dl>

      <motion.div ref={ref} className="mt-6"
        initial={reveal ? { clipPath: "inset(0 100% 0 0)" } : false}
        whileInView={reveal ? { clipPath: "inset(0 0% 0 0)" } : undefined}
        viewport={{ once: true, margin: "-60px" }} transition={{ duration: 1.4, ease: EASE }}>
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} role="img" className="block touch-pan-y select-none"
          aria-label={`Line chart of the average Texas cemetery price per space, ${TREND_BASE_YEAR} to ${TREND_LAST_YEAR}, against the ${TREND_BASE_YEAR} price adjusted for core inflation, with ${TREND_LAST_YEAR} resale prices marked. The full figures are in the table below.`}
          onPointerMove={point} onPointerDown={point} onPointerLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={m.l} x2={width - m.r} y1={y(t)} y2={y(t)} stroke="hsl(var(--foreground))" strokeOpacity={0.1} />
              <text x={m.l - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="hsl(var(--muted-foreground))" style={{ fontVariantNumeric: "tabular-nums" }}>${t / 1000}k</text>
            </g>
          ))}
          {INFLATION_GAP.map((p) => (
            <g key={p.year}>
              <line x1={x(p.year)} x2={x(p.year)} y1={height - m.b} y2={height - m.b + 5} stroke="hsl(var(--foreground))" strokeOpacity={0.3} />
              <text x={x(p.year)} y={height - 8} textAnchor="middle" fontSize={11} fill="hsl(var(--muted-foreground))" style={{ fontVariantNumeric: "tabular-nums" }}>{p.year}</text>
            </g>
          ))}
          <line x1={m.l} x2={width - m.r} y1={height - m.b} y2={height - m.b} stroke="hsl(var(--foreground))" strokeOpacity={0.5} />

          <path d={wedge} fill={color("navy")} fillOpacity={0.16} />
          <path d={path("inflationOnly")} fill="none" stroke={color("gold")} strokeWidth={2} strokeDasharray="6 4" strokeLinejoin="round" strokeLinecap="round" />
          <path d={path("cemetery")} fill="none" stroke={color("navy")} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />

          {/* Today's broker resale price, carried back to the year the cemetery charged the same. */}
          <line x1={matchX} x2={endX} y1={y(broker)} y2={y(broker)} stroke={color("teal")} strokeWidth={1.5} strokeDasharray="3 3" />
          {brokerMatch && <line x1={matchX} x2={matchX} y1={y(broker)} y2={height - m.b} stroke={color("teal")} strokeWidth={1} strokeDasharray="2 3" />}
          {brokerMatch && <circle cx={matchX} cy={y(broker)} r={3.5} fill="hsl(var(--background))" stroke={color("teal")} strokeWidth={1.5} />}
          <circle cx={endX} cy={y(broker)} r={5} fill={color("teal")} stroke="hsl(var(--background))" strokeWidth={2} />
          <circle cx={endX} cy={y(classified)} r={5} fill={color("slate")} stroke="hsl(var(--background))" strokeWidth={2} />
          <text x={endX - 10} y={y(broker) + 16} textAnchor="end" fontSize={compact ? 10 : 11} fill={color("teal")} fontWeight={600}>
            Broker resale, {TREND_LAST_YEAR}: {usd(broker)}
          </text>
          {brokerMatch && (
            <text x={endX - 10} y={y(broker) + 30} textAnchor="end" fontSize={compact ? 10 : 11} fill="hsl(var(--muted-foreground))">
              the cemetery price of {brokerMatch.from}–{String(brokerMatch.to).slice(2)}
            </text>
          )}
          <text x={endX - 10} y={y(classified) + 4} textAnchor="end" fontSize={compact ? 10 : 11} fill={color("slate")} fontWeight={600}>
            {compact ? "Classifieds or eBay" : `Classifieds or eBay, ${TREND_LAST_YEAR}`}: {usd(classified)}
          </text>

          {width >= 760 && (
            <text x={endX - 12} y={y((last.cemetery + last.inflationOnly) / 2) + 2} textAnchor="end" fontSize={11} fill={color("navy")} fontWeight={600}>
              Above inflation: {usd(last.above)}
            </text>
          )}
          {!compact && (
            <>
              <text x={endX + 10} y={y(last.cemetery) + 4} fontSize={11} fill={color("navy")} fontWeight={600}>Cemetery price</text>
              <text x={endX + 10} y={y(last.inflationOnly) + 4} fontSize={11} fill={color("gold")} fontWeight={600}>Inflation only</text>
            </>
          )}

          <line x1={x(active)} x2={x(active)} y1={m.t} y2={height - m.b} stroke="hsl(var(--foreground))" strokeOpacity={hover === null ? 0 : 0.55} />
          <circle cx={x(active)} cy={y(row.inflationOnly)} r={5} fill={color("gold")} stroke="hsl(var(--background))" strokeWidth={2} />
          <circle cx={x(active)} cy={y(row.cemetery)} r={5} fill={color("navy")} stroke="hsl(var(--background))" strokeWidth={2} />
        </svg>
      </motion.div>
      <p className="mt-3 text-xs text-muted-foreground">Point at the chart to read a year. The shaded area is the part of the price rise above core inflation.</p>
    </div>
  );
};
