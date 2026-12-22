import { useState } from "react";
import { Check, Clock, Copy, ExternalLink, Lock, Sparkles } from "lucide-react";
import plotArt from "@/assets/kinds/plot.png.asset.json";
import lawnCryptArt from "@/assets/kinds/lawn-crypt.png.asset.json";
import mausoleumArt from "@/assets/kinds/mausoleum.png.asset.json";
import nicheArt from "@/assets/kinds/niche.png.asset.json";
import { emailLine, gardenName, kindLabel, kindLine, money, type Plot, plotKind, readyLabel, readyState } from "@/lib/buyerDesk";

const ART = { plot: plotArt.url, "lawn-crypt": lawnCryptArt.url, mausoleum: mausoleumArt.url, niche: nicheArt.url } as const;

function ReadyMark({ plot }: { plot: Plot }) {
  const state = readyState(plot);
  const cls = state === "ready" ? "bg-primary text-primary-foreground" : state === "held" ? "bg-foreground text-background" : "border border-amber-500 bg-card text-amber-600";
  const Icon = state === "ready" ? Check : state === "held" ? Lock : Clock;
  return <span title={readyLabel(plot)} aria-label={readyLabel(plot)} className={`absolute -bottom-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full ring-2 ring-card ${cls}`}><Icon className="h-2.5 w-2.5" strokeWidth={3} /></span>;
}

function KindTile({ plot, size }: { plot: Plot; size: number }) {
  const kind = plotKind(plot);
  return (
    <span className="relative shrink-0">
      <span className="flex items-center justify-center rounded-xl bg-secondary" style={{ width: size, height: size }}>
        <img src={ART[kind]} alt={kindLabel(kind)} width={Math.round(size * 0.78)} height={Math.round(size * 0.78)} className="object-contain" />
      </span>
      <ReadyMark plot={plot} />
    </span>
  );
}

function CopyLine({ plot, compact }: { plot: Plot; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(emailLine(plot)); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard refused: nothing to show */ }
  };
  return (
    <button type="button" onClick={copy} title="Copy a line for the email: garden, price and transfer fee" className={`inline-flex items-center gap-1 rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-foreground hover:bg-muted/60 ${compact ? "h-7 w-7 justify-center" : "px-2.5 py-1 text-[11px] font-medium"}`}>
      {copied ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3" />}
      {!compact && (copied ? "Copied" : "Copy")}
    </button>
  );
}

type Props = { plot: Plot; recommended?: boolean; showCemetery?: boolean; onOpenRecord?: (id: string) => void };

/** A plot as the phone app's assistant shows it: what it is, the garden, the price with the transfer fee in it. */
export function BuyerPlotCard({ plot, recommended, showCemetery, onOpenRecord }: Props) {
  const several = plot.spaces > 1;
  return (
    <article aria-label={`${gardenName(plot)}, ${kindLine(plot)}${recommended ? ", recommended by the Buyer AI" : ""}`} className={`relative flex flex-col gap-2 rounded-2xl border p-3 ${recommended ? "border-primary bg-primary/[0.05] ring-2 ring-primary/20" : "border-border bg-card"}`}>
      {recommended && <span className="absolute -top-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground"><Sparkles className="h-3 w-3" />AI recommended</span>}
      <div className="flex items-center gap-3">
        <KindTile plot={plot} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-primary">{kindLine(plot)}</p>
          <p className="font-display text-[17px] leading-tight text-foreground line-clamp-2">{gardenName(plot)}</p>
          {showCemetery && <p className="truncate text-[11px] text-muted-foreground">{plot.cemetery}{plot.city ? ` · ${plot.city}` : ""}</p>}
        </div>
      </div>
      <div>
        <p className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-xl font-bold tabular-nums text-foreground">{money(plot.perSpace)}</span>
          {several && <span className="text-[11px] text-muted-foreground">for one space</span>}
          {plot.savingsPercent ? <span className="text-[11px] font-semibold text-primary">{plot.savingsPercent}% below the cemetery</span> : null}
        </p>
        <p className="text-[11px] text-muted-foreground tabular-nums">
          {several && plot.allSpaces ? `All ${plot.spaces} together ${money(plot.allSpaces)} · ` : ""}includes {money(plot.transferFee)} transfer fee
        </p>
      </div>
      {plot.location && <p className="truncate text-[11px] text-muted-foreground" title={plot.location}>{plot.location}</p>}
      <div className="mt-auto flex items-center justify-between gap-2">
        <span className={`min-w-0 truncate text-[11px] font-medium ${readyState(plot) === "ready" ? "text-primary" : "text-foreground"}`}>{readyLabel(plot)}</span>
        <span className="flex shrink-0 items-center gap-1">
          <CopyLine plot={plot} />
          {onOpenRecord && <button type="button" onClick={() => onOpenRecord(plot.id)} title="Open the seller's record" aria-label="Open the seller's record" className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-foreground hover:bg-muted/60"><ExternalLink className="h-3 w-3" /></button>}
        </span>
      </div>
    </article>
  );
}

/** The same plot as one line of the price sheet. */
export function BuyerPlotRow({ plot, recommended, showCemetery, onOpenRecord }: Props) {
  return (
    <li className={`flex items-center gap-2.5 px-3 py-2 ${recommended ? "bg-primary/[0.06]" : ""}`}>
      <KindTile plot={plot} size={36} />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 truncate text-[13px] font-medium text-foreground">
          {recommended && <Sparkles aria-label="Recommended by the Buyer AI" className="h-3 w-3 shrink-0 text-primary" />}
          <span className="truncate">{gardenName(plot)}</span>
        </p>
        <p className="truncate text-[11px] text-muted-foreground" title={plot.location || undefined}>
          {showCemetery ? `${plot.cemetery} · ` : ""}{kindLine(plot)} · {readyLabel(plot)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-[13px] font-bold tabular-nums text-foreground">{money(plot.perSpace)}</p>
        {plot.spaces > 1 && <p className="text-[10px] text-muted-foreground tabular-nums">{plot.allSpaces ? `${money(plot.allSpaces)} all ${plot.spaces}` : "for one"}</p>}
      </div>
      <CopyLine plot={plot} compact />
      {onOpenRecord && <button type="button" onClick={() => onOpenRecord(plot.id)} title="Open the seller's record" aria-label="Open the seller's record" className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted/60"><ExternalLink className="h-3 w-3" /></button>}
    </li>
  );
}
