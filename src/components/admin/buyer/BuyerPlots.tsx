import { useMemo, useState } from "react";
import { DollarSign, MessageCircle, RefreshCw, Table2 } from "lucide-react";
import { cemeteryCanon } from "@/lib/cemeteryCanon";
import { useBuyerAiPicks, useSheet } from "@/lib/buyerDesk";
import { BuyerPlotCard } from "./BuyerPlotCard";

type Props = {
  submissionId: string;
  cemetery: string | null | undefined;
  onOpenDesk: (tab: "sheet" | "ask") => void;
  onOpenRecord: (id: string) => void;
  onSendQuote: () => void;
};

const FIRST = 6;
const pill = "inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted/60";

/** What we can offer this buyer today: the price sheet's plots at their cemetery, the Buyer AI's picks first and marked. */
export default function BuyerPlots({ submissionId, cemetery, onOpenDesk, onOpenRecord, onSendQuote }: Props) {
  const { sheet, failed, reload } = useSheet();
  const picks = useBuyerAiPicks(submissionId);
  const [all, setAll] = useState(false);

  const { plots, elsewhere } = useMemo(() => {
    const key = cemeteryCanon(cemetery);
    const picked = new Set(picks);
    const here = (sheet?.listings ?? []).filter(l => !!key && cemeteryCanon(l.cemetery) === key);
    const ids = new Set(here.map(l => l.id));
    // Plots the AI offered at another cemetery (a nearby alternative) still belong on this buyer's page.
    const away = (sheet?.listings ?? []).filter(l => picked.has(l.id) && !ids.has(l.id));
    const rank = (id: string) => (picked.has(id) ? 0 : 1);
    return { plots: [...here].sort((a, b) => rank(a.id) - rank(b.id) || a.perSpace - b.perSpace), elsewhere: away };
  }, [sheet, cemetery, picks]);

  const shown = all ? plots : plots.slice(0, Math.max(FIRST, plots.filter(p => picks.includes(p.id)).length));
  const place = (cemetery || "").trim();

  return (
    <section aria-label="Plots we can offer" className="rounded-2xl border border-border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-lg leading-tight text-foreground">{place ? `Plots at ${place}` : "Plots we can offer"}</h3>
          <p className="text-xs text-muted-foreground">
            {!sheet && !failed ? "Loading the price sheet…" : failed ? failed : `${plots.length} on the price sheet${picks.length ? ` · ${picks.length} recommended by the Buyer AI` : ""}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className={pill} onClick={() => onOpenDesk("sheet")}><Table2 className="h-3.5 w-3.5" />Price sheet</button>
          <button type="button" className={pill} onClick={() => onOpenDesk("ask")}><MessageCircle className="h-3.5 w-3.5" />Ask</button>
          <button type="button" className={pill} onClick={onSendQuote}><DollarSign className="h-3.5 w-3.5" />Send quote</button>
        </div>
      </div>

      {failed && <button type="button" className={pill} onClick={reload}><RefreshCw className="h-3.5 w-3.5" />Try again</button>}

      {!sheet && !failed && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {[0, 1, 2].map(i => <div key={i} className="h-[132px] animate-pulse rounded-2xl bg-muted" />)}
        </div>
      )}

      {sheet && plots.length === 0 && (
        <p className="rounded-xl border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">
          {place ? `Nothing on the price sheet at ${place} right now.` : "This buyer did not name a cemetery."} Open the price sheet to look elsewhere, or ask what is close by.
        </p>
      )}

      {shown.length > 0 && (
        <div className="grid gap-3 pt-1 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map(p => <BuyerPlotCard key={p.id} plot={p} recommended={picks.includes(p.id)} onOpenRecord={onOpenRecord} />)}
        </div>
      )}
      {plots.length > shown.length && <button type="button" onClick={() => setAll(true)} className="text-xs font-medium text-primary hover:underline">Show all {plots.length}</button>}

      {elsewhere.length > 0 && (
        <div className="space-y-2 border-t border-border pt-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Also offered by the Buyer AI, at other cemeteries</p>
          <div className="grid gap-3 pt-1 sm:grid-cols-2 xl:grid-cols-3">
            {elsewhere.map(p => <BuyerPlotCard key={p.id} plot={p} recommended showCemetery onOpenRecord={onOpenRecord} />)}
          </div>
        </div>
      )}
    </section>
  );
}
