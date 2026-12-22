import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp, Loader2, Lock, MapPin, MessageCircle, Minus, RefreshCw, Search, Send, Table2, X } from "lucide-react";
import { cemeteryCanon } from "@/lib/cemeteryCanon";
import { askDesk, type DeskBlock, type DeskMessage, gardenName, money, plotMatches, type Sheet, useBuyerAiPicks, useSheet } from "@/lib/buyerDesk";
import { BuyerPlotCard, BuyerPlotRow } from "./BuyerPlotCard";

export type DeskTab = "sheet" | "ask";
type Props = {
  tab: DeskTab;
  onTab: (tab: DeskTab) => void;
  onClose: () => void;
  submissionId: string;
  buyerName: string | null | undefined;
  cemetery: string | null | undefined;
  onOpenRecord: (id: string) => void;
};

// Each buyer keeps their own conversation while the page stays open, so closing the desk never loses it.
const conversations = new Map<string, DeskMessage[]>();
let seq = 0;
const uid = () => `m${Date.now().toString(36)}${(seq += 1)}`;
const PAGE = 40;

/**
 * The price sheet and the team assistant in a side panel that stays open beside the email being written.
 * It is not a dialog: nothing behind it is blocked, so staff can look a plot up and keep typing.
 */
export default function BuyerDesk({ tab, onTab, onClose, submissionId, buyerName, cemetery, onOpenRecord }: Props) {
  const { sheet, failed, reload } = useSheet();
  const picks = useBuyerAiPicks(submissionId);
  const tabCls = (on: boolean) => `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted/60"}`;
  return (
    <aside aria-label="Price sheet and assistant" className="fixed bottom-4 left-4 top-24 z-40 flex w-[clamp(320px,32vw,420px)] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
      <header className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div role="tablist" aria-label="Buyer desk" className="flex items-center gap-1">
          <button type="button" role="tab" aria-selected={tab === "sheet"} className={tabCls(tab === "sheet")} onClick={() => onTab("sheet")}><Table2 className="h-3.5 w-3.5" />Price sheet</button>
          <button type="button" role="tab" aria-selected={tab === "ask"} className={tabCls(tab === "ask")} onClick={() => onTab("ask")}><MessageCircle className="h-3.5 w-3.5" />Ask</button>
        </div>
        <button type="button" onClick={onClose} title="Hide" aria-label="Hide the price sheet and assistant" className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted/60 hover:text-foreground"><Minus className="h-4 w-4" /></button>
      </header>
      {buyerName && <p className="truncate border-b border-border bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">Replying to <span className="font-medium text-foreground">{buyerName}</span>{cemetery ? ` · ${cemetery}` : ""}</p>}
      {failed ? (
        <div className="space-y-2 p-4 text-sm text-muted-foreground">
          <p>{failed}</p>
          <button type="button" onClick={reload} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/60"><RefreshCw className="h-3.5 w-3.5" />Try again</button>
        </div>
      ) : !sheet ? (
        <div className="space-y-2 p-3" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => <div key={i} className="h-12 animate-pulse rounded-xl bg-muted" />)}</div>
      ) : tab === "sheet" ? (
        <SheetTab sheet={sheet} cemetery={cemetery} picks={picks} onOpenRecord={onOpenRecord} onReload={reload} />
      ) : (
        <AskTab key={submissionId} sheet={sheet} submissionId={submissionId} cemetery={cemetery} picks={picks} onOpenRecord={onOpenRecord} onChanged={reload} />
      )}
    </aside>
  );
}

function SheetTab({ sheet, cemetery, picks, onOpenRecord, onReload }: { sheet: Sheet; cemetery: string | null | undefined; picks: string[]; onOpenRecord: (id: string) => void; onReload: () => void }) {
  const key = cemeteryCanon(cemetery);
  const atTheirs = useMemo(() => sheet.listings.filter(l => !!key && cemeteryCanon(l.cemetery) === key).length, [sheet, key]);
  const [query, setQuery] = useState("");
  const [onlyTheirs, setOnlyTheirs] = useState(atTheirs > 0);
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => { setOnlyTheirs(atTheirs > 0); setQuery(""); setLimit(PAGE); }, [key, atTheirs]);

  const groups = useMemo(() => {
    const picked = new Set(picks);
    const found = sheet.listings.filter(l => (!onlyTheirs || cemeteryCanon(l.cemetery) === key) && plotMatches(l, query));
    const by = new Map<string, typeof found>();
    for (const l of found) by.set(l.cemeteryId, [...(by.get(l.cemeteryId) ?? []), l]);
    return [...by.values()]
      .map(list => list.sort((a, b) => Number(picked.has(b.id)) - Number(picked.has(a.id)) || a.perSpace - b.perSpace))
      // The buyer's own cemetery first, then the ones with most stock, as the phone app orders them.
      .sort((a, b) => Number(cemeteryCanon(b[0]!.cemetery) === key) - Number(cemeteryCanon(a[0]!.cemetery) === key) || b.length - a.length);
  }, [sheet, query, onlyTheirs, key, picks]);
  const total = groups.reduce((n, g) => n + g.length, 0);
  let left = limit;

  return (
    <>
      <div className="space-y-2 border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={e => { setQuery(e.target.value); setLimit(PAGE); }} placeholder="Cemetery, garden, city or kind…" aria-label="Search the price sheet"
            className="w-full rounded-full border border-border bg-background py-2 pl-8 pr-8 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-hidden" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear the search" className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"><X className="h-3.5 w-3.5" /></button>}
        </div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            {atTheirs > 0 && <button type="button" aria-pressed={onlyTheirs} onClick={() => setOnlyTheirs(true)} className={`truncate rounded-full border px-2.5 py-1 text-[11px] font-medium ${onlyTheirs ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`}>Their cemetery ({atTheirs})</button>}
            <button type="button" aria-pressed={!onlyTheirs} onClick={() => setOnlyTheirs(false)} className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium ${!onlyTheirs ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`}>Everywhere ({sheet.listings.length})</button>
          </div>
          <button type="button" onClick={onReload} title="Read the sheet again" aria-label="Read the price sheet again" className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted/60 hover:text-foreground"><RefreshCw className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {total === 0 && <p className="p-4 text-sm text-muted-foreground">No plot on the sheet matches that. Try a shorter search, or look everywhere.</p>}
        {groups.map(list => {
          if (left <= 0) return null;
          const rows = list.slice(0, left);
          left -= rows.length;
          const first = list[0]!;
          return (
            <section key={first.cemeteryId}>
              <h4 className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-muted/90 px-3 py-1.5 text-[11px] font-semibold text-foreground backdrop-blur">
                <span className="truncate">{first.cemetery}{first.city ? ` · ${first.city}` : ""}</span>
                <span className="shrink-0 font-normal text-muted-foreground">{list.length}</span>
              </h4>
              <ul className="divide-y divide-border/60">
                {rows.map(p => <BuyerPlotRow key={p.id} plot={p} recommended={picks.includes(p.id)} onOpenRecord={onOpenRecord} />)}
              </ul>
            </section>
          );
        })}
        {total > limit && <button type="button" onClick={() => setLimit(n => n + PAGE)} className="w-full px-3 py-3 text-xs font-medium text-primary hover:underline">Show more ({total - limit} more)</button>}
      </div>
      <p className="border-t border-border px-3 py-1.5 text-[10px] text-muted-foreground">Prices include the cemetery transfer fee. Sheet as of {sheet.pricesAsOf}.</p>
    </>
  );
}

function AskTab({ sheet, submissionId, cemetery, picks, onOpenRecord, onChanged }: { sheet: Sheet; submissionId: string; cemetery: string | null | undefined; picks: string[]; onOpenRecord: (id: string) => void; onChanged: () => void }) {
  const [chat, setChat] = useState<DeskMessage[]>(() => conversations.get(submissionId) ?? []);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { conversations.set(submissionId, chat.slice(-30)); end.current?.scrollIntoView({ block: "end" }); }, [chat, busy, submissionId]);

  const send = async (words: string) => {
    const q = words.trim();
    if (!q || busy) return;
    const question: DeskMessage = { id: uid(), role: "user", text: q };
    const history = [...chat.filter(m => !m.failed), question];
    setChat(history);
    setText("");
    setBusy(true);
    try {
      const reply = await askDesk(history);
      const said = reply.blocks.filter(b => b.kind === "text").map(b => b.text ?? "").join("\n").trim();
      setChat(current => [...current, { id: uid(), role: "assistant", text: said, blocks: reply.blocks.filter(b => b.kind !== "text"), suggestions: reply.suggestions }]);
      if (reply.blocks.some(b => ["hold", "released", "agreement"].includes(b.kind))) onChanged();
    } catch {
      setChat(current => [...current, { id: uid(), role: "assistant", text: "That did not go through. Send it again.", failed: true }]);
    } finally { setBusy(false); }
  };

  const place = (cemetery || "").trim();
  const starters = place
    ? [`What do we have at ${place}?`, `Cheapest plots at ${place} that are ready now`, `What is closest to ${place} if nothing suits?`]
    : ["Which cemeteries have the most plots?", "What is ready now in Dallas?", "Cheapest two spaces together in Houston"];
  const last = chat[chat.length - 1];
  const chips = !chat.length ? starters : last?.role === "assistant" && !busy ? last.suggestions ?? [] : [];

  return (
    <>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3" aria-live="polite">
        {!chat.length && <p className="text-sm text-muted-foreground">Ask about plots, prices, cemeteries or how something is done, the same as in the phone app. It reads today's price sheet.</p>}
        {chat.map(m => m.role === "user" ? (
          <p key={m.id} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-primary px-3 py-2 text-sm text-primary-foreground">{m.text}</p>
        ) : (
          <div key={m.id} className="space-y-2">
            {m.text && <p className={`whitespace-pre-wrap text-sm leading-relaxed ${m.failed ? "text-destructive" : "text-foreground"}`}>{m.text}</p>}
            {m.blocks?.map((b, i) => <Block key={i} block={b} sheet={sheet} picks={picks} onOpenRecord={onOpenRecord} />)}
          </div>
        ))}
        {busy && <p className="inline-flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" />Looking at the sheet…</p>}
        {chips.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {chips.slice(0, 4).map(s => <button key={s} type="button" onClick={() => void send(s)} className="rounded-full border border-border bg-background px-2.5 py-1 text-left text-[11px] text-foreground hover:bg-muted/60">{s}</button>)}
          </div>
        )}
        <div ref={end} />
      </div>
      <form onSubmit={e => { e.preventDefault(); void send(text); }} className="flex items-end gap-2 border-t border-border p-2.5">
        <textarea value={text} onChange={e => setText(e.target.value)} rows={1} placeholder="Ask about plots, prices or cemeteries…" aria-label="Ask the assistant"
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(text); } }}
          className="max-h-28 min-h-[40px] flex-1 resize-none rounded-2xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-hidden" />
        {chat.length > 0 && <button type="button" onClick={() => setChat([])} title="Start a new conversation" aria-label="Start a new conversation" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted/60 hover:text-foreground"><RefreshCw className="h-4 w-4" /></button>}
        <button type="submit" disabled={busy || !text.trim()} aria-label="Send" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"><ArrowUp className="h-4 w-4" /></button>
      </form>
    </>
  );
}

function Note({ icon, title, children }: { icon: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background p-2.5">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">{icon}</span>
      <div className="min-w-0 text-xs"><p className="font-semibold text-foreground">{title}</p>{children && <p className="text-muted-foreground">{children}</p>}</div>
    </div>
  );
}

function Block({ block, sheet, picks, onOpenRecord }: { block: DeskBlock; sheet: Sheet; picks: string[]; onOpenRecord: (id: string) => void }) {
  const plot = (id: string | undefined) => sheet.listings.find(l => l.id === id);
  if (block.kind === "plots") {
    const plots = (block.listingIds ?? []).map(plot).filter(x => !!x);
    if (!plots.length) return null;
    return (
      <div className="space-y-2.5 pt-1">
        {block.note && <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{block.note}</p>}
        {plots.map(p => <BuyerPlotCard key={p.id} plot={p} recommended={picks.includes(p.id)} showCemetery onOpenRecord={onOpenRecord} />)}
      </div>
    );
  }
  if (block.kind === "cemeteries" || block.kind === "map") {
    const found = (block.cemeteryIds ?? []).map(id => sheet.cemeteries.find(c => c.id === id)).filter(x => !!x);
    if (!found.length) return null;
    return (
      <ul className="space-y-1.5">
        {found.map(c => (
          <li key={c.id} className="flex items-center gap-2.5 rounded-xl border border-border bg-background p-2.5 text-xs">
            <MapPin className="h-4 w-4 shrink-0 text-primary" />
            <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-foreground">{c.name}</span>
              <span className="text-muted-foreground">{c.city}{c.listingCount ? ` · ${c.listingCount} plot${c.listingCount === 1 ? "" : "s"}${c.fromPrice ? ` from ${money(c.fromPrice)}` : ""}` : " · nothing on the sheet"}</span></span>
            {c.mapUrl && <a href={c.mapUrl} target="_blank" rel="noreferrer" className="shrink-0 font-medium text-primary hover:underline">Map</a>}
          </li>
        ))}
      </ul>
    );
  }
  if (block.kind === "hold" || block.kind === "released") {
    const l = plot(block.listingId);
    if (!l) return null;
    return <Note icon={<Lock className="h-3.5 w-3.5" />} title={block.kind === "hold" ? `On hold · ${gardenName(l)}` : `Hold released · ${gardenName(l)}`}>{l.cemetery}{block.kind === "hold" && block.note ? ` · until ${new Date(block.note).toLocaleString("en-US", { weekday: "long", hour: "numeric", minute: "2-digit" })}` : ""}</Note>;
  }
  if (block.kind === "agreement" && block.agreement) {
    const a = block.agreement;
    return <Note icon={<Send className="h-3.5 w-3.5" />} title={`Purchase agreement drafted · ${a.garden || a.cemetery}`}>{a.buyerName} · {money(a.total)} · find it under Purchase agreement on the seller's record</Note>;
  }
  if (block.kind === "outline") {
    const l = plot(block.listingId);
    if (!l) return null;
    return <Note icon={<Send className="h-3.5 w-3.5" />} title={`Agreement outline · ${gardenName(l)}`}>{[block.buyerName, block.buyerEmail].filter(Boolean).join(" · ") || "Buyer details still needed"} · write it up from the seller's record</Note>;
  }
  if (block.kind === "guide" && block.steps?.length) {
    return (
      <div className="rounded-xl border border-border bg-background p-2.5 text-xs">
        <p className="mb-1.5 font-semibold uppercase tracking-wide text-foreground">{block.text ?? "How to"}</p>
        <ol className="list-decimal space-y-1 pl-4 text-foreground">{block.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        {block.url && <a href={block.url} target="_blank" rel="noreferrer" className="mt-1.5 inline-block font-medium text-primary hover:underline">{block.urlLabel || "Open the page"}</a>}
      </div>
    );
  }
  if (block.kind === "office" && block.request) return <Note icon={<Send className="h-3.5 w-3.5" />} title="Sent to the office">{block.request.title}</Note>;
  return null;
}
