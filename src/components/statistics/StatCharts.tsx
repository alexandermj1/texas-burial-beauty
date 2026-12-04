// Charts for the public statistics page. Drawn with plain markup so every
// label and figure is real text in the page (readable without JavaScript).
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BROKER_SHARE, CLASSIFIED_SHARE, PRICE_AREAS, PRICE_BANDS, PROPERTY_TYPES, SPACES_OWNED, TEXAS, TRANSFER_FEES,
  channelPrices, usd, type PriceArea,
} from "@/data/texasPlotStatistics";

const EASE = [0.22, 1, 0.36, 1] as const;
const inView = { once: true, margin: "-60px" } as const;
const pct = (n: number) => `${Math.round(n * 100)}%`;

const CHANNELS = [
  { key: "cemetery", label: "Bought new from the cemetery", short: "Cemetery price", share: 1, dot: "bg-foreground", bar: "bg-foreground", ink: "text-foreground" },
  { key: "broker", label: "Resold through a cemetery broker", short: "Through a broker", share: BROKER_SHARE, dot: "bg-primary", bar: "bg-primary", ink: "text-primary" },
  { key: "classified", label: "Resold through online classifieds or eBay", short: "Classifieds or eBay", share: CLASSIFIED_SHARE, dot: "bg-accent", bar: "bg-accent", ink: "text-accent" },
] as const;

export const SmallSample = () => (
  <span className="ml-2 whitespace-nowrap rounded-sm border border-foreground/20 px-2 py-0.5 align-middle text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Smaller sample</span>
);

/** Headline: the same Texas plot at three prices. */
export const ChannelRibbons = () => {
  const p = channelPrices(TEXAS.average);
  return (
    <div className="grid gap-9 md:grid-cols-3 md:gap-8">
      {CHANNELS.map((c, i) => (
        <div key={c.key}>
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            <span className={`h-2 w-2 rounded-full ${c.dot}`} />{c.label}
          </p>
          <p className={`mt-3 text-5xl font-semibold leading-none tracking-tight tabular-nums md:text-6xl ${c.ink}`}>{usd(p[c.key])}</p>
          <div className="mt-5 h-2.5 overflow-hidden rounded-sm bg-foreground/10">
            <motion.div
              className={`h-full origin-left rounded-sm ${c.bar}`}
              style={{ width: pct(c.share) }}
              initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={inView}
              transition={{ duration: 1.1, delay: 0.15 * i, ease: EASE }}
            />
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            {c.share === 1 ? "Average price per space, statewide" : <><strong className="font-semibold text-foreground">{pct(c.share)}</strong> of the cemetery's current price</>}
          </p>
        </div>
      ))}
    </div>
  );
};

/** Each area on one shared dollar scale: classifieds → broker → cemetery. */
export const AreaPriceChart = () => {
  const [measure, setMeasure] = useState<"average" | "median">("average");
  const rows: PriceArea[] = [TEXAS, ...PRICE_AREAS];
  const max = 18000;
  const ticks = [0, 6000, 12000, 18000];
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
          {[...CHANNELS].reverse().map((c) => <li key={c.key} className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${c.dot}`} />{c.short}</li>)}
        </ul>
        <div role="group" aria-label="Choose average or median" className="inline-flex rounded-md border border-foreground/20 p-1 text-xs">
          {(["average", "median"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={measure === m} onClick={() => setMeasure(m)}
              className={`rounded px-4 py-1.5 font-semibold capitalize transition-colors ${measure === m ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>{m}</button>
          ))}
        </div>
      </div>

      <div className="mt-8 hidden justify-between pl-[30%] text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground md:flex">
        {ticks.map((t) => <span key={t}>{t === 0 ? "$0" : `$${t / 1000}k`}</span>)}
      </div>
      <div className="mt-2 divide-y divide-foreground/10 border-y border-foreground/20">
        {rows.map((a, i) => {
          const p = channelPrices(a[measure]);
          const left = (v: number) => `${(v / max) * 100}%`;
          return (
            <div key={a.id} id={`price-${a.id}`} className="scroll-mt-28 py-5 md:grid md:grid-cols-[30%_1fr] md:items-center">
              <div className="pr-4">
                <p className={`text-lg font-semibold tracking-tight text-foreground md:text-xl`}>
                  {a.link ? <Link to={a.link} className="underline decoration-foreground/15 underline-offset-4 hover:decoration-primary">{a.name}</Link> : a.name}
                </p>
                {a.smallSample && <p className="mt-1"><span className="-ml-2"><SmallSample /></span></p>}
              </div>
              <div>
                <div className="relative mt-4 h-6 md:mt-0">
                  <div className="absolute inset-x-0 top-1/2 h-px bg-foreground/15" />
                  <motion.div
                    className="absolute top-[calc(50%-3px)] h-1.5 rounded-sm bg-foreground/20"
                    animate={{ left: left(p.classified), width: left(p.cemetery - p.classified) }}
                    initial={false} transition={{ duration: 0.7, delay: 0.04 * i, ease: EASE }}
                  />
                  {CHANNELS.map((c) => (
                    <motion.span key={c.key} aria-hidden
                      className={`absolute top-1/2 -ml-2 -mt-2 h-4 w-4 rounded-full border-2 border-background ${c.dot}`}
                      animate={{ left: left(p[c.key]) }} initial={false} transition={{ duration: 0.7, delay: 0.04 * i, ease: EASE }}
                    />
                  ))}
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  {[...CHANNELS].reverse().map((c) => (
                    <div key={c.key}>
                      <dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{c.short}</dt>
                      <dd className={`font-semibold tracking-tight tabular-nums text-xl md:text-2xl ${c.ink}`}>{usd(p[c.key])}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Share of plots in each cemetery-price band. */
export const PriceBandChart = () => {
  const top = Math.max(...PRICE_BANDS.map((b) => b.share));
  return (
    <ol className="grid grid-cols-6 items-end gap-2 md:gap-4" aria-label="Share of Texas plots by cemetery price">
      {PRICE_BANDS.map((b, i) => (
        <li key={b.label} className="flex flex-col items-center">
          <span className={`font-semibold tracking-tight tabular-nums text-2xl md:text-4xl ${b.share === top ? "text-primary" : "text-foreground"}`}>{b.share}%</span>
          <div className="mt-2 flex h-44 w-full items-end md:h-60">
            <motion.div
              className={`w-full origin-bottom rounded-t-sm ${b.share === top ? "bg-primary" : "bg-primary/35"}`}
              style={{ height: `${(b.share / top) * 100}%` }}
              initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={inView}
              transition={{ duration: 0.9, delay: 0.08 * i, ease: EASE }}
            />
          </div>
          <span className="mt-3 border-t border-foreground/20 pt-2 text-center text-[10px] font-semibold leading-tight text-muted-foreground md:text-xs">{b.label}</span>
        </li>
      ))}
    </ol>
  );
};

/** Typical range (middle half) with the median marked, by property type. */
export const PropertyTypeChart = () => {
  const max = 20000;
  return (
    <div className="divide-y divide-foreground/10 border-y border-foreground/20">
      {PROPERTY_TYPES.map((t, i) => (
        <div key={t.id} className="grid gap-3 py-5 md:grid-cols-[28%_1fr_auto] md:items-center md:gap-8">
          <div>
            <p className="text-lg font-semibold tracking-tight text-foreground md:text-xl">{t.name}{t.smallSample && <SmallSample />}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t.note}</p>
          </div>
          <div className="relative h-8">
            <div className="absolute inset-x-0 top-1/2 h-px bg-foreground/15" />
            {/* The wrapper positions the bar; the animation's own transform must not replace that centring. */}
            <div className="absolute top-1/2 -mt-1.5 h-3" style={{ left: `${(t.low / max) * 100}%`, width: `${((t.high - t.low) / max) * 100}%` }}>
              <motion.div
                className="h-full w-full origin-left rounded-sm bg-primary/30"
                initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={inView}
                transition={{ duration: 0.9, delay: 0.1 * i, ease: EASE }}
              />
            </div>
            <span aria-hidden className="absolute top-1/2 -ml-0.5 -mt-3 h-6 w-1 rounded-sm bg-primary" style={{ left: `${(t.median / max) * 100}%` }} />
            <span aria-hidden className="absolute top-1/2 -ml-[7px] -mt-[7px] h-3.5 w-3.5 rounded-full border-2 border-background bg-accent" style={{ left: `${(t.average / max) * 100}%` }} />
          </div>
          <dl className="grid grid-cols-3 gap-4 text-sm md:w-[19rem]">
            <div><dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Average</dt><dd className="font-semibold tracking-tight tabular-nums text-xl text-accent">{usd(t.average)}</dd></div>
            <div><dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Median</dt><dd className="font-semibold tracking-tight tabular-nums text-xl text-primary">{usd(t.median)}</dd></div>
            <div><dt className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">Typical range</dt><dd className="pt-1 text-foreground/80">{usd(t.low)}–{usd(t.high)}</dd></div>
          </dl>
        </div>
      ))}
    </div>
  );
};

/** Average recorded transfer fee by area. */
export const TransferFeeChart = () => {
  const top = Math.max(...TRANSFER_FEES.areas.map((a) => a.average));
  return (
    <ul className="space-y-5">
      {TRANSFER_FEES.areas.map((a, i) => (
        <li key={a.name}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm font-medium text-foreground md:text-base">{a.name}{a.smallSample && <SmallSample />}</span>
            <span className="font-semibold tracking-tight tabular-nums text-2xl text-foreground md:text-3xl">{usd(a.average)}</span>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-sm bg-foreground/10">
            <motion.div
              className="h-full origin-left rounded-sm bg-primary"
              style={{ width: `${(a.average / top) * 100}%` }}
              initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={inView}
              transition={{ duration: 1, delay: 0.08 * i, ease: EASE }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
};

/** How many spaces an owner holds, as one divided bar. */
export const SpacesOwnedChart = () => {
  const tones = ["bg-primary", "bg-primary/60", "bg-accent", "bg-accent/50"];
  const inks = ["text-primary-foreground", "text-primary-foreground", "text-accent-foreground", "text-foreground"];
  return (
    <div>
      <motion.div
        className="flex h-16 origin-left overflow-hidden rounded-sm md:h-20"
        initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={inView} transition={{ duration: 1.1, ease: EASE }}
      >
        {SPACES_OWNED.map((s, i) => (
          <div key={s.label} className={`flex items-center justify-center ${tones[i]}`} style={{ width: `${s.share}%` }}>
            <span className={`font-semibold tracking-tight tabular-nums text-lg md:text-3xl ${inks[i]}`}>{s.share}%</span>
          </div>
        ))}
      </motion.div>
      <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 md:grid-cols-4">
        {SPACES_OWNED.map((s, i) => (
          <li key={s.label} className="flex items-center gap-2.5 text-sm text-foreground/80">
            <span className={`h-3 w-3 shrink-0 rounded-full ${tones[i]}`} />
            <span><strong className="font-semibold text-foreground">{s.share}%</strong> own {s.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
