import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownRight, ArrowUpRight, Landmark } from "lucide-react";
import ExpandableChart from "./ExpandableChart";
import { buildCemeteryTrends, movers, trendValue, type TrendMetric, type TrendRow } from "@/lib/cemeteryTrends";
import { buildYearSeries } from "@/lib/yearComparison";
import { salesCemeteryName } from "@/data/salesCemeteries";

interface Row extends TrendRow {
  cemetery: string | null;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const METRICS: { key: TrendMetric; label: string }[] = [
  { key: "profit", label: "Profit" },
  { key: "revenue", label: "Revenue" },
  { key: "sales", label: "Number of sales" },
  { key: "avgProfit", label: "Avg profit per sale" },
];
type Preset = "top" | "gainers" | "fallers";
const PRESETS: { key: Preset; label: string }[] = [
  { key: "top", label: "Biggest 8" },
  { key: "gainers", label: "Biggest gainers" },
  { key: "fallers", label: "Biggest fallers" },
];
const LINE_COLORS = Array.from({ length: 8 }, (_, i) => `hsl(var(--chart-${i + 1}))`);

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const compact = (n: number) => {
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  return a >= 1_000_000 ? `${sign}$${(a / 1_000_000).toFixed(1)}M` : a >= 1000 ? `${sign}$${Math.round(a / 1000)}k` : `${sign}$${Math.round(a)}`;
};
const pill = (on: boolean) =>
  `px-3 py-1.5 rounded-full text-sm font-medium transition-all ${on ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`;
const axisTick = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };
const tooltipStyle = { background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 13 };

const CemeteryTrendCharts = ({ rows }: { rows: Row[] }) => {
  const [metric, setMetric] = useState<TrendMetric>("profit");
  const table = useMemo(() => buildCemeteryTrends(rows, (r) => salesCemeteryName(r.cemetery)), [rows]);
  const years = table.years;
  const latest = years[years.length - 1];
  const [toYear, setToYear] = useState<number | null>(null);
  const to = toYear && years.includes(toYear) && toYear !== years[0] ? toYear : latest;
  const from = to! - 1;
  const [preset, setPreset] = useState<Preset>("top");
  const [picked, setPicked] = useState<string[] | null>(null);
  const [runYear, setRunYear] = useState<number | null>(null);
  const [showAllGrid, setShowAllGrid] = useState(false);

  const isCount = metric === "sales";
  const fmt = (n: number) => (isCount ? Math.round(n).toLocaleString("en-US") : money(n));
  const axisFmt = (n: number) => (isCount ? String(n) : compact(n));
  const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${isCount ? Math.abs(Math.round(n)) : compact(Math.abs(n))}`;
  const metricLabel = METRICS.find((m) => m.key === metric)!.label;

  const moves = useMemo(() => (years.length > 1 ? movers(table, metric, from, to!) : []), [table, metric, from, to, years.length]);
  const gainers = moves.filter((m) => m.change > 0);
  const fallers = moves.filter((m) => m.change < 0).reverse(); // biggest fall first
  const moverBars = [...gainers.slice(0, 8), ...fallers.slice(0, 8).reverse()];
  const allMoverBars = moves.filter((m) => m.change !== 0);

  const bySize = useMemo(() => [...table.cemeteries].sort((a, b) => trendValue(b, latest!, metric) - trendValue(a, latest!, metric)), [table, latest, metric]);
  const presetKeys = preset === "top" ? bySize.slice(0, 8).map((c) => c.key) : (preset === "gainers" ? gainers : fallers).slice(0, 8).map((m) => m.key);
  const lineKeys = (picked ?? presetKeys).slice(0, 8);
  const colorOf = (key: string) => LINE_COLORS[lineKeys.indexOf(key) % LINE_COLORS.length];

  const yearly = years.map((y) => {
    const point: Record<string, number | string> = { year: String(y) };
    for (const key of lineKeys) point[key] = Math.round(trendValue(table.cemeteries.find((c) => c.key === key)!, y, metric));
    return point;
  });

  const running = runYear && years.includes(runYear) ? runYear : latest;
  const monthly = useMemo(() => {
    const series = lineKeys.map((key) => ({
      key,
      s: buildYearSeries(rows.filter((r) => salesCemeteryName(r.cemetery) === key), metric).find((s) => s.year === running),
    }));
    return MONTHS.map((month, m) => {
      const point: Record<string, number | string | null> = { month };
      for (const { key, s } of series) point[key] = s ? s.cumulative[m]! : m <= table.throughMonth || running! < latest! ? 0 : null;
      return point;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, metric, running, lineKeys.join("|")]);

  if (years.length === 0 || table.cemeteries.length === 0) return null;

  const partYear = table.throughMonth < 11;
  const scope = partYear ? `January to ${MONTHS[table.throughMonth]} of each year, so years are compared at the same point.` : "Full years.";
  const toggle = (key: string) => {
    const cur = picked ?? presetKeys;
    setPicked(cur.includes(key) ? cur.filter((k) => k !== key) : cur.length >= 8 ? cur : [...cur, key]);
  };
  const grid = showAllGrid ? bySize : bySize.slice(0, 12);
  const gridMax = Math.max(1, ...bySize.flatMap((c) => years.map((y) => Math.abs(trendValue(c, y, metric)))));

  const lines = (big: number | null, curve: "linear" | "monotone" = "monotone") =>
    lineKeys.map((key) => (
      <Line key={key} type={curve} dataKey={key} name={key} stroke={colorOf(key)} strokeWidth={big ? 3 : 2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />
    ));

  return (
    <section className="bg-card rounded-2xl p-5 shadow-soft space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center"><Landmark className="w-5 h-5" /></span>
          <div>
            <h3 className="font-display text-xl text-foreground">Cemeteries, year against year</h3>
            <p className="text-sm text-muted-foreground">Which cemeteries grew, which fell behind, and how each one builds through the year.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1 bg-muted/50 rounded-2xl p-1 ml-auto">
          {METRICS.map((m) => (
            <button key={m.key} onClick={() => setMetric(m.key)} className={pill(metric === m.key)}>{m.label}</button>
          ))}
        </div>
      </div>

      {/* Gainers and fallers */}
      {years.length > 1 && (
        <div>
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h4 className="text-sm font-semibold text-foreground">Biggest gainers and fallers</h4>
            <div className="flex gap-1 bg-muted/50 rounded-full p-1">
              {years.slice(1).map((y) => (
                <button key={y} onClick={() => setToYear(y)} className={pill(to === y)}>{y} vs {y - 1}</button>
              ))}
            </div>
            <span className="text-xs text-muted-foreground">{scope}</span>
          </div>
          <div className="grid md:grid-cols-2 gap-3 mb-4">
            {[{ title: "Gained the most", list: gainers, up: true }, { title: "Fell the most", list: fallers, up: false }].map((col) => (
              <div key={col.title} className="rounded-xl border border-border p-3">
                <div className={`flex items-center gap-1.5 text-xs uppercase tracking-wide mb-2 ${col.up ? "text-primary" : "text-destructive"}`}>
                  {col.up ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />} {col.title}
                </div>
                {col.list.length === 0 && <p className="text-sm text-muted-foreground">None.</p>}
                {col.list.slice(0, 3).map((m) => (
                  <div key={m.key} className="flex items-baseline justify-between gap-3 py-1 text-sm">
                    <span className="text-foreground truncate">{m.key}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {fmt(m.from)} → {fmt(m.to)} <span className={`font-semibold ${col.up ? "text-primary" : "text-destructive"}`}>{signed(m.change)}</span>
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mb-2">Change in {metricLabel.toLowerCase()} from {from} to {to}. Blue bars to the right grew; red bars to the left fell behind.</p>
          {moverBars.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No change to show between these years.</p>
          ) : (
            <ExpandableChart title={`${metricLabel}: change by cemetery, ${from} to ${to}`} note={`${scope} Showing all ${allMoverBars.length} cemeteries that changed, scroll down to see everyone.`}>{(big) => {
              const shown = big ? allMoverBars : moverBars;
              return (
                <ResponsiveContainer width="100%" height={shown.length * (big ? 32 : 28) + 40}>
                  <BarChart data={shown} layout="vertical" margin={{ top: 4, right: 64, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tickFormatter={axisFmt} tick={axisTick} tickLine={false} axisLine={false} allowDecimals={false} />
                    <YAxis type="category" dataKey="key" width={200} tick={axisTick} tickLine={false} axisLine={false} interval={0} tickFormatter={(s: string) => (s.length > 30 ? `${s.slice(0, 29)}…` : s)} />
                    <Tooltip
                      cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                      content={({ active, payload }) => {
                        const m = payload?.[0]?.payload;
                        if (!active || !m) return null;
                        return (
                          <div className="bg-card border border-border rounded-xl px-3 py-2 text-xs shadow-soft space-y-0.5">
                            <div className="font-semibold text-foreground text-sm">{m.key}</div>
                            <div>{from}: {fmt(m.from)} from {m.salesFrom} sales</div>
                            <div>{to}: {fmt(m.to)} from {m.salesTo} sales</div>
                            <div className={m.change >= 0 ? "text-primary" : "text-destructive"}>Change: {signed(m.change)}</div>
                          </div>
                        );
                      }}
                    />
                    <ReferenceLine x={0} stroke="hsl(var(--foreground) / 0.5)" />
                    <Bar dataKey="change" radius={4} isAnimationActive={false}>
                      {shown.map((m) => (
                        <Cell key={m.key} fill={m.change >= 0 ? "hsl(var(--primary))" : "hsl(var(--destructive) / 0.8)"} />
                      ))}
                      <LabelList dataKey="change" position="right" formatter={(n: number) => signed(n)} style={{ fontSize: 11, fill: "hsl(var(--foreground))" }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              );
            }}</ExpandableChart>
          )}
        </div>
      )}

      {/* Which cemeteries the line charts follow */}
      <div className="border-t border-border pt-5">
        <div className="flex flex-wrap items-center gap-3 mb-2">
          <h4 className="text-sm font-semibold text-foreground">Follow cemeteries over time</h4>
          <div className="flex gap-1 bg-muted/50 rounded-full p-1">
            {PRESETS.map((p) => (
              <button key={p.key} onClick={() => { setPreset(p.key); setPicked(null); }} className={pill(!picked && preset === p.key)}>{p.label}</button>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">Or click names below to pick your own, up to 8.</span>
        </div>
        <div className="flex flex-wrap gap-1.5 mb-4">
          {bySize.slice(0, 24).concat(bySize.slice(24).filter((c) => lineKeys.includes(c.key))).map((c) => {
            const on = lineKeys.includes(c.key);
            return (
              <button
                key={c.key}
                onClick={() => toggle(c.key)}
                aria-pressed={on}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs transition-colors ${on ? "border-primary/40 bg-primary/5 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}
              >
                {on && <span className="w-2.5 h-2.5 rounded-full" style={{ background: colorOf(c.key) }} />}
                {c.key}
              </button>
            );
          })}
        </div>

        <div className="grid xl:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-semibold text-foreground">Each cemetery, year by year</h4>
            <p className="text-xs text-muted-foreground mb-2">A line climbing to the right is a cemetery that is growing; one sloping down has fallen behind. {scope}</p>
            <ExpandableChart title={`${metricLabel} by cemetery, year by year`} note={scope}>{(big) => (
              <ResponsiveContainer width="100%" height={big ?? 340}>
                <LineChart data={yearly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="year" tick={axisTick} tickLine={false} axisLine={{ stroke: "hsl(var(--border))" }} padding={{ left: 40, right: 40 }} />
                  <YAxis tickFormatter={axisFmt} tick={axisTick} tickLine={false} axisLine={false} width={56} allowDecimals={false} />
                  <Tooltip formatter={(v: number, name: string) => [fmt(v), name]} contentStyle={tooltipStyle} labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }} itemSorter={(i) => -(i.value as number)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {lines(big, "linear")}
                </LineChart>
              </ResponsiveContainer>
            )}</ExpandableChart>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-sm font-semibold text-foreground">{metric === "avgProfit" ? "Average so far through" : "Building through"} the year</h4>
              <div className="flex gap-1 bg-muted/50 rounded-full p-0.5 ml-auto">
                {years.map((y) => (
                  <button key={y} onClick={() => setRunYear(y)} className={`${pill(running === y)} !py-1 !text-xs`}>{y}</button>
                ))}
              </div>
            </div>
            <p className="text-xs text-muted-foreground mb-2">Running total month by month in {running}. A steep stretch is a strong run; a flat line means nothing sold there.</p>
            <ExpandableChart title={`${metricLabel} by cemetery through ${running}`} note="Running total from January, month by month.">{(big) => (
              <ResponsiveContainer width="100%" height={big ?? 340}>
                <LineChart data={monthly} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: "hsl(var(--border))" }} />
                  <YAxis tickFormatter={axisFmt} tick={axisTick} tickLine={false} axisLine={false} width={56} allowDecimals={false} />
                  <Tooltip formatter={(v: number, name: string) => [fmt(v), name]} contentStyle={tooltipStyle} labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }} itemSorter={(i) => -(i.value as number)} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  {lines(big)}
                </LineChart>
              </ResponsiveContainer>
            )}</ExpandableChart>
          </div>
        </div>
      </div>

      {/* Year grid: darker = more */}
      <div className="border-t border-border pt-5">
        <h4 className="text-sm font-semibold text-foreground">Every cemetery at a glance</h4>
        <p className="text-xs text-muted-foreground mb-3">{metricLabel} in each year; the darker the box, the bigger the figure. {scope}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-separate border-spacing-1">
            <thead>
              <tr className="text-xs text-muted-foreground">
                <th className="text-left font-medium px-2">Cemetery</th>
                {years.map((y) => <th key={y} className="font-medium px-2 w-28">{y}</th>)}
                {years.length > 1 && <th className="font-medium px-2 w-28">{latest} vs {latest! - 1}</th>}
              </tr>
            </thead>
            <tbody>
              {grid.map((c) => {
                const now = trendValue(c, latest!, metric);
                const before = trendValue(c, latest! - 1, metric);
                const diff = now - before;
                return (
                  <tr key={c.key}>
                    <td className="px-2 py-1.5 text-foreground whitespace-nowrap">{c.key}</td>
                    {years.map((y) => {
                      const v = trendValue(c, y, metric);
                      const strength = Math.min(1, Math.abs(v) / gridMax);
                      const sold = (c.byYear[y]?.count ?? 0) > 0;
                      return (
                        <td
                          key={y}
                          className={`px-2 py-1.5 text-center rounded-md ${strength > 0.55 ? "text-primary-foreground" : "text-foreground"}`}
                          style={{ background: !sold ? "hsl(var(--muted) / 0.4)" : v < 0 ? `hsl(var(--destructive) / ${0.15 + strength * 0.6})` : `hsl(var(--primary) / ${0.06 + strength * 0.94})` }}
                          title={sold ? `${c.byYear[y]!.count} sales` : "No sales"}
                        >
                          {sold ? (isCount ? v : compact(v)) : "—"}
                        </td>
                      );
                    })}
                    {years.length > 1 && (
                      <td className={`px-2 py-1.5 text-center font-medium ${diff > 0 ? "text-primary" : diff < 0 ? "text-destructive" : "text-muted-foreground"}`}>
                        {diff === 0 ? "—" : signed(diff)}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {bySize.length > 12 && (
          <button onClick={() => setShowAllGrid((v) => !v)} className="mt-3 px-3 py-1 rounded-full border border-border text-xs text-muted-foreground hover:text-foreground">
            {showAllGrid ? "Show the biggest 12" : `Show all ${bySize.length} cemeteries`}
          </button>
        )}
      </div>
    </section>
  );
};

export default CemeteryTrendCharts;
