import { useState } from "react";

const ROWS = [
  { key: "plot", label: "Plot price" },
  { key: "transfer", label: "Transfer fees" },
  { key: "care", label: "Care charges" },
  { key: "other", label: "Other fees or services" },
] as const;
type Side = "owner" | "cemetery";
type Amounts = Record<string, string>;
const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const total = (amounts: Amounts, side: Side) => ROWS.reduce((sum, r) => sum + (Number(amounts[`${side}-${r.key}`]) || 0), 0);
const filled = (amounts: Amounts, side: Side) => ROWS.some(r => (amounts[`${side}-${r.key}`] ?? "") !== "");

/** Adds up two written quotes for the same space. Nothing is sent anywhere: the sums stay in the visitor's browser. */
export default function QuoteCompare() {
  const [amounts, setAmounts] = useState<Amounts>({});
  const owner = total(amounts, "owner"), cemetery = total(amounts, "cemetery");
  const both = filled(amounts, "owner") && filled(amounts, "cemetery");
  const gap = cemetery - owner;
  return (
    <div className="border border-foreground/20 bg-card p-5 shadow-soft sm:p-8">
      <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)] items-end gap-x-3 gap-y-3 sm:gap-x-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Costs in USD</p>
        <p className="text-sm font-semibold text-primary">By owner</p>
        <p className="text-sm font-semibold text-foreground">Cemetery</p>
        {ROWS.map(row => (
          <div key={row.key} className="contents">
            <p className="self-center text-sm leading-snug text-foreground sm:text-base">{row.label}</p>
            {(["owner", "cemetery"] as Side[]).map(side => (
              <input
                key={side}
                type="number"
                inputMode="decimal"
                min={0}
                placeholder="—"
                aria-label={`${side === "owner" ? "By owner" : "Cemetery"} ${row.label.toLowerCase()} in dollars`}
                value={amounts[`${side}-${row.key}`] ?? ""}
                onChange={e => setAmounts(a => ({ ...a, [`${side}-${row.key}`]: e.target.value }))}
                className="h-12 w-full min-w-0 border border-input bg-background px-3 text-base text-foreground outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              />
            ))}
          </div>
        ))}
        <p className="border-t border-foreground/20 pt-4 text-sm font-semibold text-foreground sm:text-base">Total</p>
        <p className="border-t border-foreground/20 pt-4 font-display text-2xl text-primary sm:text-3xl">{filled(amounts, "owner") ? money(owner) : "—"}</p>
        <p className="border-t border-foreground/20 pt-4 font-display text-2xl text-foreground sm:text-3xl">{filled(amounts, "cemetery") ? money(cemetery) : "—"}</p>
      </div>
      <p aria-live="polite" className="mt-5 text-sm leading-relaxed text-foreground/80 sm:text-base">
        {!both
          ? "Enter the amounts from both written quotes to compare them. Enter 0 for a cost that is included or waived."
          : gap > 0
            ? `On these figures the by-owner quote is ${money(gap)} lower than the cemetery's.`
            : gap < 0
              ? `On these figures the cemetery's quote is ${money(-gap)} lower than the by-owner one.`
              : "On these figures the two quotes come to the same total."}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" onClick={() => setAmounts({})} className="text-sm text-foreground underline underline-offset-4 hover:text-primary">Clear amounts</button>
        <a href="#buyer-inquiry" className="text-sm font-medium text-primary underline underline-offset-4">Missing a price? Ask us for a resale quote</a>
      </div>
    </div>
  );
}
