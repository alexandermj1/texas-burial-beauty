import { useMemo, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ExpandableChart from "./ExpandableChart";
import { buildYearSeries, isAverageMetric, totalThroughMonth, type YearComparisonRow, type YearMetric } from "@/lib/yearComparison";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const METRICS: { key: YearMetric; label: string }[] = [
  { key: "profit", label: "Profit" },
  { key: "revenue", label: "Revenue" },
  { key: "sales", label: "Number of sales" },
  { key: "avgProfit", label: "Avg profit per sale" },
  { key: "avgSale", label: "Avg sale price" },
];
// Newest year first: brand green, then terracotta, then quieter tones for older years.
const LINE_COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--muted-foreground))", "hsl(var(--foreground))"];

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const compact = (n: number) => (Math.abs(n) >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : Math.abs(n) >= 1000 ? `$${Math.round(n / 1000)}k` : `$${n}`);

const YearComparisonCharts = ({ rows }: { rows: YearComparisonRow[] }) => {
  const [metric, setMetric] = useState<YearMetric>("profit");
  const series = useMemo(() => buildYearSeries(rows, metric), [rows, metric]);
  const [hidden, setHidden] = useState<number[]>([]);

  const isCount = metric === "sales";
  const fmt = (n: number) => (isCount ? n.toLocaleString("en-US") : money(n));
  const axisFmt = (n: number) => (isCount ? String(n) : compact(n));
  const newestFirst = [...series].reverse();
  const colorFor = (year: number) => LINE_COLORS[Math.min(newestFirst.findIndex((s) => s.year === year), LINE_COLORS.length - 1)];
  const shown = series.filter((s) => !hidden.includes(s.year));

  const data = useMemo(
    () =>
      MONTHS.map((label, m) => {
        const point: Record<string, number | string | null> = { month: label };
        for (const s of series) {
          point[`c${s.year}`] = s.cumulative[m];
          point[`m${s.year}`] = s.monthly[m];
        }
        return point;
      }),
    [series]
  );

  if (series.length === 0) return null;

  const now = new Date();
  const current = series.find((s) => s.year === now.getFullYear());
  const lastMonth = current ? now.getMonth() : 11;

  const metricLabel = METRICS.find((m) => m.key === metric)!.label;
  const chart = (prefix: "c" | "m") => (
    <ExpandableChart
      title={`${metricLabel}: ${prefix === "m" ? "each month on its own" : isAverageMetric(metric) ? "average so far through the year" : "running total through the year"}`}
      note="Every year on one chart, January to December."
    >{(big) => (
    <ResponsiveContainer width="100%" height={big ?? 300}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={{ stroke: "hsl(var(--border))" }} />
        <YAxis tickFormatter={axisFmt} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} tickLine={false} axisLine={false} width={56} allowDecimals={false} />
        <Tooltip
          formatter={(value: number, name: string) => [fmt(value), name]}
          contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 13 }}
          labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
        />
        <Legend wrapperStyle={{ fontSize: 13 }} />
        {shown.map((s) => {
          const newest = s.year === newestFirst[0].year;
          return (
            <Line
              key={s.year}
              type="monotone"
              dataKey={`${prefix}${s.year}`}
              name={String(s.year)}
              stroke={colorFor(s.year)}
              strokeWidth={newest ? 3 : 2}
              dot={{ r: newest ? 3 : 2 }}
              activeDot={{ r: 5 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          );
        })}
      </LineChart>
    </ResponsiveContainer>)}</ExpandableChart>
  );

  return (
    <section className="bg-card rounded-2xl p-5 shadow-soft space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h3 className="font-display text-xl text-foreground">Year against year</h3>
          <p className="text-sm text-muted-foreground">All years on one chart, January to December.</p>
        </div>
        <div className="flex flex-wrap gap-1 bg-muted/50 rounded-2xl p-1 ml-auto">
          {METRICS.map((m) => (
            <button
              key={m.key}
              onClick={() => setMetric(m.key)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${metric === m.key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* One tile per year: click to show or hide its line */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {newestFirst.map((s) => {
          const prev = series.find((p) => p.year === s.year - 1);
          const isCurrent = s.year === current?.year;
          const through = isCurrent ? lastMonth : 11;
          const prevAtSamePoint = prev ? totalThroughMonth(prev, through) : 0;
          const change = prev && prevAtSamePoint > 0 ? ((s.total - prevAtSamePoint) / prevAtSamePoint) * 100 : null;
          const off = hidden.includes(s.year);
          return (
            <button
              key={s.year}
              onClick={() => setHidden((h) => (off ? h.filter((y) => y !== s.year) : [...h, s.year]))}
              aria-pressed={!off}
              className={`text-left rounded-xl border border-border p-3 transition-opacity ${off ? "opacity-40" : ""}`}
            >
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="w-3 h-3 rounded-full" style={{ background: colorFor(s.year) }} />
                {s.year}
                {isCurrent && <span className="text-xs">so far</span>}
              </div>
              <div className="text-xl font-semibold text-foreground mt-1">{fmt(s.total)}</div>
              {change != null && (
                <div className={`text-xs mt-0.5 ${change >= 0 ? "text-primary" : "text-destructive"}`}>
                  {change >= 0 ? "+" : ""}
                  {change.toFixed(0)}% vs {s.year - 1}
                  {isCurrent ? ` at the same point` : ""}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        <div>
          <h4 className="text-sm font-semibold text-foreground">{isAverageMetric(metric) ? "Average so far through the year" : "Running total through the year"}</h4>
          <p className="text-xs text-muted-foreground mb-2">
            {isAverageMetric(metric) ? "The average across every sale from January up to that month." : "A steeper line means a faster stretch; a flat line means a slow one."}
          </p>
          {chart("c")}
        </div>
        <div>
          <h4 className="text-sm font-semibold text-foreground">Each month on its own</h4>
          <p className="text-xs text-muted-foreground mb-2">Shows which months were strong or weak in each year.</p>
          {chart("m")}
        </div>
      </div>
    </section>
  );
};

export default YearComparisonCharts;
