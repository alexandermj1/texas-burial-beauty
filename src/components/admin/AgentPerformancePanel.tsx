import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, Award, Calendar, DollarSign, Building2, Search, Trophy, Landmark } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format, parseISO } from "date-fns";
import YearComparisonCharts from "./YearComparisonCharts";
import SalesInsightsCharts from "./SalesInsightsCharts";
import CemeteryTrendCharts from "./CemeteryTrendCharts";
import { salesCemeteryName } from "@/data/salesCemeteries";
import { summarize, type GroupSummary } from "@/lib/salesInsights";
import { mortuaryBrand, salesAgentKey, sellerDisplayName } from "@/data/mortuaryPartners";

interface SaleRow {
  id: string;
  sale_date: string;
  sale_number: string | null;
  agent_name: string;
  is_mortuary: boolean;
  cemetery: string | null;
  listing_source: string | null;
  sale_amount: number | null;
  profit: number | null;
}

type RangeKey = "ytd" | "year" | "month" | "all";
type SectionKey = "charts" | "mortuaries" | "agents" | "cemeteries";
const SECTIONS: { key: SectionKey; label: string }[] = [
  { key: "charts", label: "Charts" },
  { key: "mortuaries", label: "Mortuaries" },
  { key: "agents", label: "Agents" },
  { key: "cemeteries", label: "Cemeteries" },
];

const fmtMoney = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

const AgentPerformancePanel = () => {
  const [rows, setRows] = useState<SaleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<RangeKey>("ytd");
  const [year, setYear] = useState<number>(new Date().getFullYear());
  const [month, setMonth] = useState<number>(new Date().getMonth());
  const [showMortuaries, setShowMortuaries] = useState(true);
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState<{ kind: "seller" | "cemetery"; key: string } | null>(null);
  const [sections, setSections] = useState<Record<SectionKey, boolean>>({ charts: true, mortuaries: true, agents: true, cemeteries: true });
  const [allCemeteries, setAllCemeteries] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("agent_sales" as any)
        .select("*")
        .is("deleted_at", null)
        .order("sale_date", { ascending: false });
      if (!error) setRows((data ?? []) as any);
      setLoading(false);
    })();
  }, []);

  const years = useMemo(() => {
    const ys = Array.from(new Set(rows.map((r) => parseISO(r.sale_date).getFullYear())));
    return ys.sort((a, b) => b - a);
  }, [rows]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (!showMortuaries && r.is_mortuary) return false;
      const d = parseISO(r.sale_date);
      if (range === "year" && d.getFullYear() !== year) return false;
      if (range === "month" && (d.getFullYear() !== year || d.getMonth() !== month)) return false;
      if (range === "ytd") {
        const now = new Date();
        if (d.getFullYear() !== now.getFullYear()) return false;
      }
      return true;
    });
  }, [rows, range, year, month, showMortuaries]);

  // Aggregate by agent
  const byAgent = useMemo(() => {
    const map = new Map<string, { name: string; isMortuary: boolean; count: number; totalSale: number; totalProfit: number; lastSale: string; cemeteries: Map<string, number> }>();
    for (const r of filtered) {
      const key = salesAgentKey(r.agent_name);
      const cur = map.get(key) ?? { name: key, isMortuary: r.is_mortuary, count: 0, totalSale: 0, totalProfit: 0, lastSale: r.sale_date, cemeteries: new Map() };
      cur.count += 1;
      cur.totalSale += r.sale_amount ?? 0;
      cur.totalProfit += r.profit ?? 0;
      if (r.sale_date > cur.lastSale) cur.lastSale = r.sale_date;
      if (r.cemetery) cur.cemeteries.set(r.cemetery, (cur.cemeteries.get(r.cemetery) ?? 0) + 1);
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.totalProfit - a.totalProfit);
  }, [filtered]);

  const q = search.trim().toLowerCase();
  const visible = byAgent.filter((a) => a.name.toLowerCase().includes(q) || sellerDisplayName(a.name).toLowerCase().includes(q));
  const visibleMortuaries = visible.filter((a) => a.isMortuary);
  const visibleAgents = visible.filter((a) => !a.isMortuary);
  const sumUp = (list: typeof visible) => ({
    count: list.reduce((s, a) => s + a.count, 0),
    profit: list.reduce((s, a) => s + a.totalProfit, 0),
  });

  const totals = useMemo(
    () => ({
      sales: filtered.length,
      revenue: filtered.reduce((s, r) => s + (r.sale_amount ?? 0), 0),
      profit: filtered.reduce((s, r) => s + (r.profit ?? 0), 0),
      agents: byAgent.filter((a) => !a.isMortuary).length,
      mortuaries: byAgent.filter((a) => a.isMortuary).length,
    }),
    [filtered, byAgent]
  );

  // Each seller's average profit per sale across every year on record.
  const allTime = useMemo(() => {
    const map = new Map<string, { count: number; profit: number }>();
    for (const r of rows) {
      const key = salesAgentKey(r.agent_name);
      const cur = map.get(key) ?? { count: 0, profit: 0 };
      cur.count += 1;
      cur.profit += r.profit ?? 0;
      map.set(key, cur);
    }
    return map;
  }, [rows]);

  const byCemetery = useMemo(
    () => summarize(filtered, (r) => salesCemeteryName(r.cemetery), (r) => sellerDisplayName(salesAgentKey(r.agent_name))),
    [filtered]
  );
  const visibleCemeteries = byCemetery.filter((c) => c.label.toLowerCase().includes(q));
  const chartRows = showMortuaries ? rows : rows.filter((r) => !r.is_mortuary);
  const periodLabel =
    range === "ytd" ? `${new Date().getFullYear()} so far` : range === "year" ? String(year) : range === "month" ? format(new Date(year, month, 1), "MMMM yyyy") : "all years";

  const selected = selection?.kind === "seller" ? byAgent.find((a) => a.name === selection.key) : null;
  const selectedCemetery = selection?.kind === "cemetery" ? byCemetery.find((c) => c.key === selection.key) : null;
  const selectedSales = selection
    ? filtered
        .filter((r) => (selection.kind === "seller" ? salesAgentKey(r.agent_name) : salesCemeteryName(r.cemetery)) === selection.key)
        .sort((a, b) => b.sale_date.localeCompare(a.sale_date))
    : [];
  const detail = selected
    ? { title: sellerDisplayName(selected.name), kind: selected.isMortuary ? "Mortuary partner" : "Agent", count: selected.count, revenue: selected.totalSale, profit: selected.totalProfit }
    : selectedCemetery
      ? { title: selectedCemetery.label, kind: "Cemetery", count: selectedCemetery.count, revenue: selectedCemetery.revenue, profit: selectedCemetery.profit }
      : null;

  if (loading) return <div className="text-center py-12 text-muted-foreground">Loading sales…</div>;

  return (
    <div className="bayer-performance space-y-6">
      {/* Filters */}
      <div className="bg-card rounded-2xl p-4 shadow-soft flex flex-wrap items-center gap-3">
        <div className="flex gap-1 bg-muted/50 rounded-full p-1">
          {(["ytd", "year", "month", "all"] as RangeKey[]).map((k) => (
            <button
              key={k}
              onClick={() => setRange(k)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${range === k ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {k === "ytd" ? "Year-to-date" : k === "year" ? "By Year" : k === "month" ? "By Month" : "All time"}
            </button>
          ))}
        </div>
        {(range === "year" || range === "month") && (
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="bg-background border border-border rounded-full px-4 py-1.5 text-sm">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        )}
        {range === "month" && (
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="bg-background border border-border rounded-full px-4 py-1.5 text-sm">
            {Array.from({ length: 12 }, (_, i) => <option key={i} value={i}>{format(new Date(2000, i, 1), "MMMM")}</option>)}
          </select>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs uppercase tracking-wide text-muted-foreground mr-1">Show</span>
          {SECTIONS.map((sec) => (
            <button
              key={sec.key}
              onClick={() => setSections((v) => ({ ...v, [sec.key]: !v[sec.key] }))}
              aria-pressed={sections[sec.key]}
              className={`px-3 py-1 rounded-full text-sm border transition-all ${sections[sec.key] ? "bg-primary/10 border-primary/40 text-foreground" : "border-border text-muted-foreground line-through"}`}
            >
              {sec.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer ml-auto">
          <input type="checkbox" checked={showMortuaries} onChange={(e) => setShowMortuaries(e.target.checked)} className="rounded" />
          Include mortuaries
        </label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search agent, mortuary or cemetery…"
            className="bg-background border border-border rounded-full pl-9 pr-4 py-1.5 text-sm w-56"
          />
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatCard icon={TrendingUp} label="Sales" value={totals.sales.toString()} />
        <StatCard icon={DollarSign} label="Revenue" value={fmtMoney(totals.revenue)} />
        <StatCard icon={Trophy} label="Profit" value={fmtMoney(totals.profit)} accent />
        <StatCard icon={Award} label="Avg profit / sale" value={fmtMoney(totals.profit / Math.max(1, totals.sales))} />
        <StatCard icon={DollarSign} label="Profit margin" value={totals.revenue > 0 ? `${((totals.profit / totals.revenue) * 100).toFixed(0)}%` : "—"} />
        <StatCard icon={Landmark} label="Agents · Mortuaries · Cemeteries" value={`${totals.agents} · ${totals.mortuaries} · ${byCemetery.length}`} />
      </div>

      {/* Year-against-year charts: every year, regardless of the date range above */}
      {sections.charts && <YearComparisonCharts rows={chartRows} />}
      {sections.charts && <SalesInsightsCharts rows={filtered} allRows={chartRows} periodLabel={periodLabel} />}
      {sections.charts && sections.cemeteries && <CemeteryTrendCharts rows={chartRows} />}

      {/* Mortuary partners */}
      {sections.mortuaries && visibleMortuaries.length > 0 && (
        <section className="space-y-3">
          <SectionHeading title="Mortuary partners" sellers={visibleMortuaries.length} noun="mortuaries" {...sumUp(visibleMortuaries)} />
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleMortuaries.map((a, idx) => (
              <SellerCard key={a.name} a={a} idx={idx} allTime={allTime.get(a.name)} onOpen={() => setSelection({ kind: "seller", key: a.name })} />
            ))}
          </div>
        </section>
      )}

      {/* Agents */}
      {sections.agents && visibleAgents.length > 0 && (
        <section className="space-y-3">
          <SectionHeading title="Agents" sellers={visibleAgents.length} noun="agents" {...sumUp(visibleAgents)} />
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleAgents.map((a, idx) => (
              <SellerCard key={a.name} a={a} idx={idx} top={idx === 0 && range !== "all"} allTime={allTime.get(a.name)} onOpen={() => setSelection({ kind: "seller", key: a.name })} />
            ))}
          </div>
        </section>
      )}

      {/* Cemeteries */}
      {sections.cemeteries && visibleCemeteries.length > 0 && (
        <section className="space-y-3">
          <SectionHeading title="Cemeteries" sellers={visibleCemeteries.length} noun="cemeteries" count={visibleCemeteries.reduce((s, c) => s + c.count, 0)} profit={visibleCemeteries.reduce((s, c) => s + c.profit, 0)} />
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(allCemeteries || q ? visibleCemeteries : visibleCemeteries.slice(0, 9)).map((c, idx) => (
              <CemeteryCard key={c.key} c={c} idx={idx} rank={byCemetery.indexOf(c) + 1} onOpen={() => setSelection({ kind: "cemetery", key: c.key })} />
            ))}
          </div>
          {!q && visibleCemeteries.length > 9 && (
            <div className="text-center">
              <button onClick={() => setAllCemeteries((v) => !v)} className="px-4 py-1.5 rounded-full border border-border text-sm text-foreground hover:border-primary/40">
                {allCemeteries ? "Show the top 9 only" : `Show all ${visibleCemeteries.length} cemeteries`}
              </button>
            </div>
          )}
        </section>
      )}

      {visible.length === 0 && visibleCemeteries.length === 0 && (
        <div className="text-center text-muted-foreground py-12">No sales for this period.</div>
      )}

      {/* Detail modal: one seller's or one cemetery's sales */}
      {detail && (
        <div className="fixed inset-0 bg-foreground/40 z-50 flex items-center justify-center p-4" onClick={() => setSelection(null)}>
          <div onClick={(e) => e.stopPropagation()} className="bg-card rounded-2xl shadow-xl max-w-3xl w-full max-h-[85vh] overflow-y-auto">
            <div className="sticky top-0 bg-card border-b border-border p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  {selected?.isMortuary && <BrandTile name={selected.name} />}
                  {selectedCemetery && <CemeteryTile />}
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl text-foreground">{detail.title}</h2>
                    <p className="text-sm text-muted-foreground">
                      {detail.kind} · {detail.count} sales · {fmtMoney(detail.profit)} profit · {periodLabel}
                    </p>
                  </div>
                </div>
                <button onClick={() => setSelection(null)} aria-label="Close" className="text-muted-foreground hover:text-foreground">✕</button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Field label="Revenue" value={fmtMoney(detail.revenue)} />
                <Field label="Avg sale" value={fmtMoney(detail.revenue / Math.max(1, detail.count))} />
                <Field label="Avg profit / sale" value={fmtMoney(detail.profit / Math.max(1, detail.count))} highlight />
                <Field label="Margin" value={detail.revenue > 0 ? `${((detail.profit / detail.revenue) * 100).toFixed(0)}%` : "—"} />
              </div>
            </div>
            <div className="p-5 space-y-2">
              {selectedSales.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 text-sm">
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{format(parseISO(s.sale_date), "MMM d, yyyy")}</span>
                    <span className="text-muted-foreground">
                      {selectedCemetery ? sellerDisplayName(salesAgentKey(s.agent_name)) : salesCemeteryName(s.cemetery) ?? "—"}
                    </span>
                    {s.sale_number && <span className="text-xs text-muted-foreground">#{s.sale_number}</span>}
                  </div>
                  <div className="flex gap-4">
                    <span className="text-muted-foreground">{fmtMoney(s.sale_amount ?? 0)}</span>
                    <span className="font-medium text-primary w-20 text-right">{fmtMoney(s.profit ?? 0)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface SellerSummary {
  name: string;
  isMortuary: boolean;
  count: number;
  totalSale: number;
  totalProfit: number;
  lastSale: string;
  cemeteries: Map<string, number>;
}

/** Brand tile for a mortuary: its logo, its wordmark, or a plain building mark. */
const BrandTile = ({ name }: { name: string }) => {
  const brand = mortuaryBrand(name);
  if (!brand) {
    return (
      <div className="w-14 h-14 flex-shrink-0 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
        <Building2 className="w-6 h-6" />
      </div>
    );
  }
  if (brand.logoUrl) {
    return (
      <div className="w-24 h-14 flex-shrink-0 rounded-lg bg-primary border border-border flex items-center justify-center overflow-hidden p-2">
        <img src={brand.logoUrl} alt={`${brand.displayName} logo`} className="max-w-full max-h-full object-contain" />
      </div>
    );
  }
  return (
    <div
      className={`w-14 h-14 flex-shrink-0 rounded-xl flex items-center justify-center text-center leading-none px-1 ${brand.serif ? "font-display text-[13px]" : "font-semibold text-lg tracking-wide"}`}
      style={{ backgroundColor: brand.tileBg, color: brand.tileFg }}
      aria-label={`${brand.displayName} logo`}
    >
      {brand.mark}
    </div>
  );
};

const SectionHeading = ({ title, sellers, noun, count, profit }: { title: string; sellers: number; noun: string; count: number; profit: number }) => (
  <div className="flex items-baseline justify-between gap-3 px-1">
    <h3 className="font-display text-xl text-foreground">{title}</h3>
    <p className="text-xs text-muted-foreground">
      {sellers} {noun} · {count} sales · {fmtMoney(profit)} profit
    </p>
  </div>
);

const SellerCard = ({ a, idx, top, allTime, onOpen }: { a: SellerSummary; idx: number; top?: boolean; allTime?: { count: number; profit: number }; onOpen: () => void }) => {
  const brand = a.isMortuary ? mortuaryBrand(a.name) : undefined;
  return (
    <motion.button
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(idx, 20) * 0.02 }}
      onClick={onOpen}
      className={`text-left bg-card rounded-2xl p-5 shadow-soft hover:shadow-md transition-all border ${a.isMortuary ? "border-amber-200 hover:border-amber-400" : "border-transparent hover:border-primary/30"}`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3 min-w-0">
          {a.isMortuary && <BrandTile name={a.name} />}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-lg text-foreground leading-tight">{sellerDisplayName(a.name)}</h3>
              {top && <Trophy className="w-4 h-4 text-amber-500 flex-shrink-0" />}
            </div>
            <span className={`inline-block mt-1 text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full ${a.isMortuary ? "bg-amber-100 text-amber-800" : "bg-primary/10 text-primary"}`}>
              {a.isMortuary ? "Mortuary partner" : "Agent"}
            </span>
            {brand && brand.displayName !== a.name && (
              <div className="mt-1 text-[11px] text-muted-foreground">On the sales sheet as {a.name}</div>
            )}
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="text-2xl font-display text-foreground">{a.count}</div>
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">sales</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-sm">
        <Field label="Revenue" value={fmtMoney(a.totalSale)} />
        <Field label="Profit" value={fmtMoney(a.totalProfit)} highlight />
        <Field label="Avg profit / sale" value={fmtMoney(a.totalProfit / Math.max(1, a.count))} highlight />
        <Field label="Avg sale" value={fmtMoney(a.totalSale / Math.max(1, a.count))} />
        <Field label="Margin" value={a.totalSale > 0 ? `${((a.totalProfit / a.totalSale) * 100).toFixed(0)}%` : "—"} />
        <Field label="Last sale" value={format(parseISO(a.lastSale), "MMM d, yyyy")} />
      </div>
      {allTime && allTime.count > 0 && (
        <div className="mt-3 rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Overall: <span className="font-medium text-foreground">{fmtMoney(allTime.profit / allTime.count)}</span> profit per sale across all {allTime.count} sales on record
        </div>
      )}
      {a.cemeteries.size > 0 && (
        <div className="mt-3 pt-3 border-t border-border flex items-center gap-1 text-xs text-muted-foreground truncate">
          <Building2 className="w-3 h-3 flex-shrink-0" />
          Top: {salesCemeteryName(Array.from(a.cemeteries.entries()).sort((x, y) => y[1] - x[1])[0][0])}
        </div>
      )}
    </motion.button>
  );
};

/** Tile that marks a card as a cemetery, not a person or a mortuary. */
const CemeteryTile = () => (
  <div className="w-14 h-14 flex-shrink-0 rounded-xl bg-primary text-primary-foreground flex items-center justify-center">
    <Landmark className="w-6 h-6" />
  </div>
);

const CemeteryCard = ({ c, idx, rank, onOpen }: { c: GroupSummary; idx: number; rank: number; onOpen: () => void }) => (
  <motion.button
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: Math.min(idx, 20) * 0.02 }}
    onClick={onOpen}
    className="text-left bg-primary/5 rounded-2xl p-5 shadow-soft hover:shadow-md transition-all border border-primary/25 hover:border-primary/60"
  >
    <div className="flex items-start justify-between gap-3 mb-3">
      <div className="flex items-start gap-3 min-w-0">
        <CemeteryTile />
        <div className="min-w-0">
          <h3 className="font-display text-lg text-foreground leading-tight">{c.label}</h3>
          <span className="inline-block mt-1 text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full bg-primary text-primary-foreground">Cemetery</span>
          <div className="mt-1 text-[11px] text-muted-foreground">#{rank} by profit</div>
        </div>
      </div>
      <div className="text-right flex-shrink-0">
        <div className="text-2xl font-display text-foreground">{c.count}</div>
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground">sales</div>
      </div>
    </div>
    <div className="grid grid-cols-3 gap-2 text-sm">
      <Field label="Revenue" value={fmtMoney(c.revenue)} />
      <Field label="Profit" value={fmtMoney(c.profit)} highlight />
      <Field label="Avg profit / sale" value={fmtMoney(c.avgProfit)} highlight />
      <Field label="Avg sale price" value={fmtMoney(c.avgSale)} />
      <Field label="Margin" value={c.margin != null ? `${(c.margin * 100).toFixed(0)}%` : "—"} />
      <Field label="Last sale" value={format(parseISO(c.lastSale), "MMM d, yyyy")} />
    </div>
    <div className="mt-3">
      <div className="h-1.5 rounded-full bg-primary/15 overflow-hidden">
        <div className="h-full bg-primary rounded-full" style={{ width: `${Math.max(0, Math.min(100, c.share * 100))}%` }} />
      </div>
      <div className="mt-1 text-xs text-muted-foreground">{(c.share * 100).toFixed(1)}% of all profit in this period</div>
    </div>
    {c.top && (
      <div className="mt-3 pt-3 border-t border-primary/15 flex items-center gap-1 text-xs text-muted-foreground truncate">
        <Award className="w-3 h-3 flex-shrink-0" />
        Top seller: {c.top}
      </div>
    )}
  </motion.button>
);

const StatCard = ({ icon: Icon, label, value, accent }: { icon: any; label: string; value: string; accent?: boolean }) => (
  <div className={`bg-card rounded-2xl p-4 shadow-soft ${accent ? "ring-1 ring-primary/30" : ""}`}>
    <div className="flex items-center gap-2 text-muted-foreground text-xs uppercase tracking-wide mb-2">
      <Icon className="w-3.5 h-3.5" /> {label}
    </div>
    <div className={`font-display text-2xl ${accent ? "text-primary" : "text-foreground"}`}>{value}</div>
  </div>
);

const Field = ({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) => (
  <div>
    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
    <div className={`text-sm ${highlight ? "text-primary font-medium" : "text-foreground"}`}>{value}</div>
  </div>
);

export default AgentPerformancePanel;
