import { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from "recharts";
import ExpandableChart from "./ExpandableChart";
import { salesAgentKey, sellerDisplayName } from "@/data/mortuaryPartners";
import { salesCemeteryName } from "@/data/salesCemeteries";
import { measureValue, median, pooled, profitHistogram, seasonality, summarize, type InsightRow, type Measure } from "@/lib/salesInsights";

export interface InsightSaleRow extends InsightRow {
  agent_name: string;
  is_mortuary: boolean;
  cemetery: string | null;
  listing_source: string | null;
}

type GroupBy = "seller" | "agent" | "mortuary" | "cemetery" | "source";
const GROUPS: { key: GroupBy; label: string; noun: string }[] = [
  { key: "seller", label: "Agents + mortuaries", noun: "agent or mortuary" },
  { key: "agent", label: "Agents only", noun: "agent" },
  { key: "mortuary", label: "Mortuaries only", noun: "mortuary" },
  { key: "cemetery", label: "Cemeteries", noun: "cemetery" },
  { key: "source", label: "Lead source", noun: "lead source" },
];
const MEASURES: { key: Measure; label: string }[] = [
  { key: "profit", label: "Total profit" },
  { key: "avgProfit", label: "Avg profit per sale" },
  { key: "avgSale", label: "Avg sale price" },
  { key: "margin", label: "Profit margin" },
  { key: "sales", label: "Number of sales" },
];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const compact = (n: number) => (Math.abs(n) >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : Math.abs(n) >= 1000 ? `$${Math.round(n / 1000)}k` : `$${Math.round(n)}`);
const fmtMeasure = (m: Measure, n: number, short = false) =>
  m === "margin" ? `${(n * 100).toFixed(0)}%` : m === "sales" ? (Number.isInteger(n) ? String(n) : n.toFixed(1)) : short ? compact(n) : money(n);

const tooltipBox = "bg-card border border-border rounded-xl px-3 py-2 text-xs shadow-md space-y-0.5";
const axisTick = { fontSize: 12, fill: "hsl(var(--muted-foreground))" };
const pill = (on: boolean) =>
  `px-3 py-1.5 rounded-full text-sm font-medium transition-all ${on ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;

const SalesInsightsCharts = ({ rows, allRows, periodLabel }: { rows: InsightSaleRow[]; allRows: InsightSaleRow[]; periodLabel: string }) => {
  const [groupBy, setGroupBy] = useState<GroupBy>("seller");
  const [measure, setMeasure] = useState<Measure>("avgProfit");
  const [minThree, setMinThree] = useState(true);
  const [order, setOrder] = useState<"top" | "bottom">("top");

  const scoped = useMemo(
    () => (groupBy === "agent" ? rows.filter((r) => !r.is_mortuary) : groupBy === "mortuary" ? rows.filter((r) => r.is_mortuary) : rows),
    [rows, groupBy]
  );
  const groups = useMemo(() => {
    if (groupBy === "cemetery") return summarize(scoped, (r) => salesCemeteryName(r.cemetery), (r) => sellerDisplayName(salesAgentKey(r.agent_name)));
    if (groupBy === "source") return summarize(scoped, (r) => r.listing_source?.trim() || "Not recorded", (r) => salesCemeteryName(r.cemetery));
    return summarize(scoped, (r) => salesAgentKey(r.agent_name), (r) => salesCemeteryName(r.cemetery), sellerDisplayName);
  }, [scoped, groupBy]);

  // Mortuaries get their own colour when ranked alongside agents.
  const mortuaryKeys = useMemo(
    () => (groupBy === "seller" ? new Set(scoped.filter((r) => r.is_mortuary).map((r) => salesAgentKey(r.agent_name))) : new Set<string>()),
    [scoped, groupBy]
  );
  const eligible = groups.filter((g) => g.count >= (minThree ? 3 : 1));
  const isTotal = measure === "profit" || measure === "sales";
  const average = isTotal ? (eligible.length ? eligible.reduce((s, g) => s + measureValue(g, measure), 0) / eligible.length : 0) : pooled(scoped, measure);
  const ranked = [...eligible].sort((a, b) => measureValue(b, measure) - measureValue(a, measure));
  const bars = (order === "top" ? ranked.slice(0, 12) : ranked.slice(-12).reverse()).map((g) => ({ ...g, value: measureValue(g, measure) }));
  // Expanded, the ranking lists everyone and the window scrolls.
  const allBars = (order === "top" ? ranked : [...ranked].reverse()).map((g) => ({ ...g, value: measureValue(g, measure) }));

  const avgProfitAll = pooled(scoped, "avgProfit");
  const byProfit = [...eligible].sort((a, b) => b.profit - a.profit).map((g) => g.key);
  const labelled = new Set(byProfit.slice(0, 6));
  const labelledBig = new Set(byProfit.slice(0, 14)); // more names fit once the chart is expanded
  const points = eligible.map((g) => ({ ...g, x: g.count, y: Math.round(g.avgProfit), z: Math.max(g.profit, 0), tag: labelled.has(g.key) ? g.label : "", bigTag: labelledBig.has(g.key) ? g.label : "" }));

  const profits = rows.filter((r) => r.profit != null).map((r) => r.profit as number);
  const bands = useMemo(() => profitHistogram(rows), [rows]);
  const medianProfit = median(profits);
  const typical = useMemo(() => seasonality(allRows, measure).map((v, i) => ({ month: MONTHS[i], value: v })), [allRows, measure]);
  const typicalValues = typical.filter((t) => t.value != null).map((t) => t.value as number);
  const best = Math.max(...typicalValues, 0);
  const worst = typicalValues.length ? Math.min(...typicalValues) : 0;

  const noun = GROUPS.find((g) => g.key === groupBy)!.noun;
  const measureLabel = MEASURES.find((m) => m.key === measure)!.label;

  return (
    <section className="bg-card rounded-2xl p-5 shadow-soft space-y-5">
      <div>
        <h3 className="font-display text-xl text-foreground">Insights</h3>
        <p className="text-sm text-muted-foreground">Averages and rankings for {periodLabel}. Use the switches to change what you compare.</p>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="text-xs uppercase tracking-wide text-muted-foreground">Compare</span>
        <div className="flex flex-wrap gap-1 bg-muted/50 rounded-2xl p-1">
          {GROUPS.map((g) => (
            <button key={g.key} onClick={() => setGroupBy(g.key)} className={pill(groupBy === g.key)}>{g.label}</button>
          ))}
        </div>
        <span className="text-xs uppercase tracking-wide text-muted-foreground">By</span>
        <div className="flex flex-wrap gap-1 bg-muted/50 rounded-2xl p-1">
          {MEASURES.map((m) => (
            <button key={m.key} onClick={() => setMeasure(m.key)} className={pill(measure === m.key)}>{m.label}</button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        <div className="flex gap-1 bg-muted/50 rounded-full p-1">
          <button onClick={() => setOrder("top")} className={pill(order === "top")}>Highest 12</button>
          <button onClick={() => setOrder("bottom")} className={pill(order === "bottom")}>Lowest 12</button>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={minThree} onChange={(e) => setMinThree(e.target.checked)} className="rounded" />
          Only those with 3 or more sales
        </label>
      </div>

      <div className="grid xl:grid-cols-2 gap-6">
        {/* Ranking */}
        <div>
          <h4 className="text-sm font-semibold text-foreground">{measureLabel} by {noun}</h4>
          <p className="text-xs text-muted-foreground mb-2">
            Blue bars are above the {isTotal ? `average ${noun}` : "overall average"} of {fmtMeasure(measure, average)}; grey bars are below it.
            {mortuaryKeys.size > 0 && " Mortuaries are in navy."}
          </p>
          {bars.length === 0 ? (
            <p className="text-sm text-muted-foreground py-10 text-center">Nothing to show for this period.</p>
          ) : (
            <ExpandableChart title={`${measureLabel} by ${noun}`} note={`${periodLabel}. Showing all ${allBars.length}, scroll down to see everyone. The dashed line is the average.`}>{(big) => { const shown = big ? allBars : bars; return (<ResponsiveContainer width="100%" height={shown.length * (big ? 34 : 30) + 40}>
              <BarChart data={shown} layout="vertical" margin={{ top: 4, right: 56, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tickFormatter={(n) => fmtMeasure(measure, n, true)} tick={axisTick} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="label" width={200} tick={axisTick} tickLine={false} axisLine={false} tickFormatter={(s: string) => (s.length > 34 ? `${s.slice(0, 33)}…` : s)} />
                <Tooltip
                  cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                  content={({ active, payload }) => {
                    const g = payload?.[0]?.payload;
                    if (!active || !g) return null;
                    return (
                      <div className={tooltipBox}>
                        <div className="font-semibold text-foreground text-sm">{g.label}</div>
                        {mortuaryKeys.has(g.key) && <div className="text-accent">Mortuary partner</div>}
                        <div>{g.count} sales · {money(g.profit)} profit</div>
                        <div>{money(g.avgProfit)} profit per sale · {money(g.avgSale)} avg sale</div>
                        {g.margin != null && <div>{(g.margin * 100).toFixed(0)}% margin</div>}
                        {g.top && <div className="text-muted-foreground">Most often: {g.top}</div>}
                      </div>
                    );
                  }}
                />
                <ReferenceLine x={average} stroke="hsl(var(--accent))" strokeDasharray="4 4" />
                <Bar dataKey="value" radius={[0, 6, 6, 0]} isAnimationActive={false}>
                  {shown.map((g) => (
                    <Cell key={g.key} fill={mortuaryKeys.has(g.key) ? "hsl(var(--accent))" : g.value >= average ? "hsl(var(--primary))" : "hsl(var(--muted-foreground) / 0.45)"} />
                  ))}
                  <LabelList dataKey="value" position="right" formatter={(n: number) => fmtMeasure(measure, n, true)} style={{ fontSize: 11, fill: "hsl(var(--foreground))" }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>); }}</ExpandableChart>
          )}
        </div>

        {/* Volume against profitability */}
        <div>
          <h4 className="text-sm font-semibold text-foreground">Volume against profit per sale</h4>
          <p className="text-xs text-muted-foreground mb-2">
            Each circle is one {noun}. Further right means more sales, higher means more profit on each one, bigger means more profit in total. The dashed line is the overall average of {money(avgProfitAll)} per sale.
          </p>
          <ExpandableChart title={"Volume against profit per sale"} note={`${periodLabel}. Each circle is one ${noun}: further right is more sales, higher is more profit on each, bigger is more profit in total.`}>{(big) => (<ResponsiveContainer width="100%" height={big ?? (400)}>
            <ScatterChart margin={{ top: 16, right: 24, left: 0, bottom: 16 }}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <XAxis type="number" dataKey="x" name="Sales" tick={axisTick} tickLine={false} axisLine={{ stroke: "hsl(var(--border))" }} allowDecimals={false} label={{ value: "Number of sales", position: "insideBottom", offset: -8, fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis type="number" dataKey="y" name="Profit per sale" tickFormatter={compact} tick={axisTick} tickLine={false} axisLine={false} width={52} />
              <ZAxis type="number" dataKey="z" range={[50, 900]} />
              <Tooltip
                cursor={{ strokeDasharray: "3 3" }}
                content={({ active, payload }) => {
                  const g = payload?.[0]?.payload;
                  if (!active || !g) return null;
                  return (
                    <div className={tooltipBox}>
                      <div className="font-semibold text-foreground text-sm">{g.label}</div>
                      <div>{g.count} sales · {money(g.avgProfit)} profit per sale</div>
                      <div>{money(g.profit)} profit in total</div>
                    </div>
                  );
                }}
              />
              <ReferenceLine y={avgProfitAll} stroke="hsl(var(--accent))" strokeDasharray="4 4" />
              <Scatter data={points} fill="hsl(var(--primary))" fillOpacity={0.55} stroke="hsl(var(--primary))" isAnimationActive={false}>
                {points.map((g) => (
                  <Cell key={g.key} fill={mortuaryKeys.has(g.key) ? "hsl(var(--accent))" : "hsl(var(--primary))"} stroke={mortuaryKeys.has(g.key) ? "hsl(var(--accent))" : "hsl(var(--primary))"} />
                ))}
                <LabelList dataKey={big ? "bigTag" : "tag"} position="top" stroke="none" fill="hsl(var(--foreground))" style={{ fontSize: 11 }} />
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>)}</ExpandableChart>
        </div>

        {/* Spread of profit per sale */}
        <div>
          <h4 className="text-sm font-semibold text-foreground">How much each sale makes</h4>
          <p className="text-xs text-muted-foreground mb-2">
            Number of sales in each profit band. Average {money(pooled(rows, "avgProfit"))} per sale; the middle sale makes {money(medianProfit)}.
          </p>
          <ExpandableChart title={"How much each sale makes"} note={`${periodLabel}. Number of sales in each profit band.`}>{(big) => (<ResponsiveContainer width="100%" height={big ?? (260)}>
            <BarChart data={bands} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tick={{ ...axisTick, fontSize: 11 }} tickLine={false} axisLine={{ stroke: "hsl(var(--border))" }} interval={0} />
              <YAxis tick={axisTick} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
              <Tooltip cursor={{ fill: "hsl(var(--muted) / 0.4)" }} formatter={(v: number) => [`${v} sales`, "Sales"]} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 13 }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                {bands.map((b) => (
                  <Cell key={b.label} fill={b.label === "Loss" ? "hsl(var(--destructive) / 0.7)" : "hsl(var(--primary))"} />
                ))}
                <LabelList dataKey="count" position="top" style={{ fontSize: 11, fill: "hsl(var(--foreground))" }} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>)}</ExpandableChart>
        </div>

        {/* Typical month */}
        <div>
          <h4 className="text-sm font-semibold text-foreground">A typical year: {measureLabel.toLowerCase()} by month</h4>
          <p className="text-xs text-muted-foreground mb-2">
            Each month averaged across every year on record, finished months only. Strongest month in blue, weakest in navy.
          </p>
          <ExpandableChart title={`A typical year: ${measureLabel.toLowerCase()} by month`} note={"Each month averaged across every year on record, finished months only."}>{(big) => (<ResponsiveContainer width="100%" height={big ?? (260)}>
            <BarChart data={typical} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="hsl(var(--border))" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tick={axisTick} tickLine={false} axisLine={{ stroke: "hsl(var(--border))" }} />
              <YAxis tickFormatter={(n) => fmtMeasure(measure, n, true)} tick={axisTick} tickLine={false} axisLine={false} width={52} />
              <Tooltip cursor={{ fill: "hsl(var(--muted) / 0.4)" }} formatter={(v: number) => [fmtMeasure(measure, v), measureLabel]} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 12, fontSize: 13 }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                {typical.map((t) => (
                  <Cell key={t.month} fill={t.value === best ? "hsl(var(--primary))" : t.value === worst ? "hsl(var(--accent))" : "hsl(var(--primary) / 0.4)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>)}</ExpandableChart>
        </div>
      </div>
    </section>
  );
};

export default SalesInsightsCharts;
