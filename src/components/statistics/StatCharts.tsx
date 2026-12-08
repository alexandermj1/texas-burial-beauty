// Charts for the public statistics page. Drawn with plain markup so every
// label and figure is real text in the page (readable without JavaScript).
import { useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BROKER_SHARE, CLASSIFIED_SHARE, PRICE_AREAS, PRICE_BANDS, PROPERTY_TYPES, SPACES_OWNED, TEXAS, TRANSFER_FEES,
  channelPrices, usd, type PriceArea,
} from "@/data/texasPlotStatistics";

const EASE = [0.22, 1, 0.36, 1] as const;
const inView = { once: true, margin: "-60px" } as const;
const scrollMotionQuery = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
const subscribeToScrollMotion = (onChange: () => void) => {
  const media = window.matchMedia(scrollMotionQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};
const getScrollMotion = () => window.matchMedia(scrollMotionQuery).matches;
const getServerScrollMotion = () => false;

// Phones and reduced-motion visitors never depend on an intersection callback.
export const useScrollMotionEnabled = () => useSyncExternalStore(subscribeToScrollMotion, getScrollMotion, getServerScrollMotion);
const useScrollReveal = (axis: "scaleX" | "scaleY") => {
  const enabled = useScrollMotionEnabled();
  return {
    initial: enabled ? { [axis]: 0 } : false as const,
    whileInView: enabled ? { [axis]: 1 } : undefined,
    animate: enabled ? undefined : { [axis]: 1 },
    viewport: inView,
  };
};
const pct = (n: number) => `${Math.round(n * 100)}%`;

const CHANNELS = [
  { key: "cemetery", label: "Bought new from the cemetery", short: "Cemetery price", share: 1, dot: "bg-report-navy", bar: "bg-report-navy", ink: "text-report-navy" },
  { key: "broker", label: "Resold through a cemetery broker", short: "Through a broker", share: BROKER_SHARE, dot: "bg-report-blue", bar: "bg-report-blue", ink: "text-report-blue" },
  { key: "classified", label: "Resold through online classifieds or eBay", short: "Classifieds or eBay", share: CLASSIFIED_SHARE, dot: "bg-report-gold", bar: "bg-report-gold", ink: "text-report-gold" },
] as const;

export const SmallSample = () => (
  <span className="ml-2 whitespace-nowrap rounded-sm border border-foreground/20 px-2 py-0.5 align-middle text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Smaller sample</span>
);

/** Headline: the same Texas plot at three prices. */
export const ChannelRibbons = () => {
  const reveal = useScrollReveal("scaleX");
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
              {...reveal}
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
        <div role="group" aria-label="Choose average or median" className="inline-flex border border-foreground/25 text-xs">
          {(["average", "median"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={measure === m} onClick={() => setMeasure(m)}
              className={`px-4 py-1.5 font-semibold capitalize transition-colors ${measure === m ? "bg-report-navy text-background" : "text-muted-foreground hover:text-foreground"}`}>{m}</button>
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
                  {a.link ? <Link to={a.link} className="underline decoration-foreground/15 underline-offset-4 hover:decoration-report-navy">{a.name}</Link> : a.name}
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

/** Share of plots in each cemetery-price band, under the running (cumulative) share. */
export const PriceBandChart = () => {
  const reveal = useScrollReveal("scaleY");
  const top = Math.max(...PRICE_BANDS.map((b) => b.share));
  const axis = 30;
  const n = PRICE_BANDS.length;
  const cum = PRICE_BANDS.reduce<number[]>((a, b) => [...a, (a[a.length - 1] ?? 0) + b.share], []);
  const cx = (i: number) => ((i + 0.5) / n) * 100;
  const line = cum.map((c, i) => `${cx(i)},${100 - c}`).join(" ");
  const PANEL = "text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground";
  return (
    <div>
      <p className={PANEL}><span aria-hidden className="mr-2 inline-block h-0.5 w-5 bg-report-gold align-middle" />Cumulative share of plots at or below each band</p>
      <div className="relative mt-8 h-28 border-b border-foreground/40">
        {[25, 50, 75, 100].map((t) => <span key={t} aria-hidden className="absolute inset-x-0 border-t border-foreground/10" style={{ bottom: `${t}%` }} />)}
        <svg aria-hidden className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polygon points={`${cx(0)},100 ${line} ${cx(n - 1)},100`} className="fill-report-gold/15" />
          <polyline points={line} fill="none" className="stroke-report-gold" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </svg>
        {cum.map((c, i) => (
          <span key={i} className="absolute -ml-4 mb-2.5 w-8 text-center text-xs font-semibold tabular-nums text-foreground" style={{ left: `${cx(i)}%`, bottom: `${c}%` }}>{c}%</span>
        ))}
        {cum.map((c, i) => (
          <span key={i} aria-hidden className="absolute -mb-1.5 -ml-1.5 h-3 w-3 rounded-full border-2 border-background bg-report-gold" style={{ left: `${cx(i)}%`, bottom: `${c}%` }} />
        ))}
      </div>

      <p className={`mt-8 ${PANEL}`}><span aria-hidden className="mr-2 inline-block h-2.5 w-2.5 bg-report-navy align-middle" />Share of plots in each band</p>
      <ol className="relative mt-4 grid grid-cols-6" aria-label="Share of Texas plots by cemetery price">
        {PRICE_BANDS.map((b, i) => (
          <li key={b.label} className="flex flex-col items-center px-1 md:px-3">
            <div className="relative flex h-44 w-full items-end border-b border-foreground/40 md:h-56">
              {[10, 20, 30].map((t) => <span key={t} aria-hidden className="absolute -inset-x-1 border-t border-foreground/10 md:-inset-x-3" style={{ bottom: `${(t / axis) * 100}%` }} />)}
              <span className="absolute inset-x-0 mb-1.5 text-center text-base font-semibold tabular-nums text-foreground md:text-2xl" style={{ bottom: `${(b.share / axis) * 100}%` }}>{b.share}%</span>
              <motion.div
                className={`relative w-full origin-bottom ${b.share === top ? "bg-report-navy" : "bg-report-blue/55"}`}
                style={{ height: `${(b.share / axis) * 100}%` }}
                {...reveal}
                transition={{ duration: 0.9, delay: 0.08 * i, ease: EASE }}
              />
            </div>
            <span className="mt-2 text-center text-[10px] font-semibold leading-tight text-muted-foreground md:text-xs">{b.label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
};

/** Average and median as columns, with the typical range (middle half) as a whisker, by property type. */
export const PropertyTypeChart = () => {
  const reveal = useScrollReveal("scaleY");
  const max = 20000;
  const ticks = [0, 5000, 10000, 15000, 20000];
  const h = (v: number) => `${(v / max) * 100}%`;
  const k = (v: number) => `$${(v / 1000).toFixed(1)}k`;
  const COL = "relative h-full w-3 sm:w-8 md:w-12";
  const TAG = "absolute -inset-x-3 mb-1 hidden text-center text-[11px] font-semibold tabular-nums text-foreground md:block";
  return (
    <div>
      <ul className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 bg-report-navy" />Average</li>
        <li className="flex items-center gap-2"><span className="h-2.5 w-2.5 bg-report-sky" />Median</li>
        <li className="flex items-center gap-2"><span className="relative h-3 w-2.5 border-y-2 border-foreground"><span className="absolute inset-y-0 left-1/2 -ml-px w-0.5 bg-foreground" /></span>Typical range (middle half of prices)</li>
      </ul>
      <div className="mt-8 flex">
        <div className="relative h-64 w-9 shrink-0 md:h-80 md:w-11">
          {ticks.map((t) => <span key={t} className="absolute right-2 -mb-2 text-[11px] leading-4 tabular-nums text-muted-foreground" style={{ bottom: h(t) }}>{t === 0 ? "$0" : `$${t / 1000}k`}</span>)}
        </div>
        <div className="relative h-64 flex-1 md:h-80">
          {ticks.map((t) => <span key={t} aria-hidden className={`absolute inset-x-0 border-t ${t === 0 ? "border-foreground/50" : "border-foreground/10"}`} style={{ bottom: h(t) }} />)}
          <div className="absolute inset-0 grid grid-cols-4">
            {PROPERTY_TYPES.map((t, i) => (
              <div key={t.id} className="flex items-end justify-center gap-1 md:gap-2.5">
                <div className={COL}>
                  <span className={TAG} style={{ bottom: h(t.average) }}>{k(t.average)}</span>
                  <motion.div className="absolute inset-x-0 bottom-0 origin-bottom bg-report-navy" style={{ height: h(t.average) }}
                    {...reveal} transition={{ duration: 0.9, delay: 0.1 * i, ease: EASE }} />
                </div>
                <div className={COL}>
                  <motion.div className="absolute inset-x-0 bottom-0 origin-bottom bg-report-sky" style={{ height: h(t.median) }}
                    {...reveal} transition={{ duration: 0.9, delay: 0.1 * i + 0.05, ease: EASE }} />
                </div>
                <div aria-hidden className="relative h-full w-2 sm:w-3 md:w-4">
                  <span className="absolute left-1/2 -ml-px w-0.5 bg-foreground" style={{ bottom: h(t.low), height: h(t.high - t.low) }} />
                  <span className="absolute inset-x-0 -mb-px h-0.5 bg-foreground" style={{ bottom: h(t.low) }} />
                  <span className="absolute inset-x-0 -mb-px h-0.5 bg-foreground" style={{ bottom: h(t.high) }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex">
        <div className="w-9 shrink-0 md:w-11" />
        <ul className="grid flex-1 grid-cols-4 pt-3 text-center text-[11px] font-semibold leading-tight text-foreground md:text-sm">
          {PROPERTY_TYPES.map((t) => <li key={t.id} className="min-w-0 break-words px-1">{t.name}</li>)}
        </ul>
      </div>

      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-left text-sm tabular-nums">
          <thead>
            <tr className="border-y border-foreground/25 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              <th scope="col" className="py-3 pr-4 font-semibold">Property type</th>
              <th scope="col" className="py-3 pr-4 font-semibold">Average</th>
              <th scope="col" className="py-3 pr-4 font-semibold">Median</th>
              <th scope="col" className="py-3 font-semibold">Typical range</th>
            </tr>
          </thead>
          <tbody>
            {PROPERTY_TYPES.map((t) => (
              <tr key={t.id} className="border-b border-foreground/10">
                <th scope="row" className="py-3 pr-4 font-medium text-foreground">{t.name}{t.smallSample && <SmallSample />}<span className="block text-xs font-normal text-muted-foreground">{t.note}</span></th>
                <td className="py-3 pr-4 text-foreground/85">{usd(t.average)}</td>
                <td className="py-3 pr-4 text-foreground/85">{usd(t.median)}</td>
                <td className="py-3 text-foreground/85">{usd(t.low)}–{usd(t.high)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/** Average recorded transfer fee by area. */
export const TransferFeeChart = () => {
  const reveal = useScrollReveal("scaleX");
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
              className="h-full origin-left bg-report-navy"
              style={{ width: `${(a.average / top) * 100}%` }}
              {...reveal}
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
  const reveal = useScrollReveal("scaleX");
  const tones = ["bg-report-navy", "bg-report-blue", "bg-report-sky", "bg-report-slate/40"];
  const inks = ["text-background", "text-background", "text-report-navy", "text-foreground"];
  return (
    <div>
      <motion.div
        className="flex h-16 origin-left overflow-hidden rounded-sm md:h-20"
        {...reveal} transition={{ duration: 1.1, ease: EASE }}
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
