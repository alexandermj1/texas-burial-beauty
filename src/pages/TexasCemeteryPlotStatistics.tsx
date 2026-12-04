import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { Button } from "@/components/ui/button";
import {
  AreaPriceChart, ChannelRibbons, PriceBandChart, PropertyTypeChart, SmallSample, SpacesOwnedChart, TransferFeeChart,
} from "@/components/statistics/StatCharts";
import {
  AVERAGE_SPACES_OWNED, BROKER_SHARE, CLASSIFIED_SHARE, PRICE_AREAS, PRICE_BANDS, PROPERTY_TYPES, SAMPLE, SHARE_AT_OR_ABOVE_15K,
  SPACES_OWNED, STATS_EDITION, STATS_PATH, STATS_PERIOD, STATS_SEO, STATS_UPDATED, STATS_UPDATED_LABEL, TEXAS, TEXAS_MIDDLE_HALF,
  TRANSFER_FEES, channelPrices, usd,
} from "@/data/texasPlotStatistics";
import bananaLeaf from "@/assets/flowers/banana-leaf-clean.png.asset.json";
import palmFan from "@/assets/flowers/palm-fan-clean.png.asset.json";

const SITE = "https://texascemeterybrokers.com";
const FULL = `${SITE}${STATS_PATH}`;
const brokerPct = Math.round(BROKER_SHARE * 100);
const classifiedPct = Math.round(CLASSIFIED_SHARE * 100);
const tx = channelPrices(TEXAS.average);
const area = (id: string) => PRICE_AREAS.find((a) => a.id === id)!;
const houston = channelPrices(area("houston").average);
const dallas = channelPrices(area("dallas-fort-worth").average);
const austin = channelPrices(area("austin").average);
const sanAntonio = channelPrices(area("san-antonio").average);
const ground = PROPERTY_TYPES.find((t) => t.id === "ground")!;
const topFee = TRANSFER_FEES.areas[0];
const CITATION = `Texas Cemetery Brokers, "Texas Cemetery Plot Statistics ${STATS_EDITION}," ${STATS_UPDATED_LABEL}, ${FULL}`;

const keyFacts = [
  `The average price of a cemetery plot in Texas is ${usd(tx.cemetery)} per space when bought new from the cemetery; the median is ${usd(TEXAS.median)}.`,
  `On the secondary market, a Texas plot sells for an average of ${usd(tx.broker)} through a cemetery broker (${brokerPct}% of the cemetery's price) and ${usd(tx.classified)} through online classified listings or eBay (${classifiedPct}%).`,
  `Greater Houston is the most expensive area at ${usd(houston.cemetery)} per space, followed by Dallas–Fort Worth at ${usd(dallas.cemetery)}.`,
  `${SHARE_AT_OR_ABOVE_15K}% of Texas plots carry a cemetery price of $15,000 or more per space.`,
  `Texas cemeteries charge an average recorded transfer fee of ${usd(TRANSFER_FEES.average)} when a plot changes hands.`,
  `${SPACES_OWNED[0].share}% of Texas plot owners hold a single space and ${SPACES_OWNED[1].share}% hold two; the average owner holds ${AVERAGE_SPACES_OWNED}.`,
];

const faqs = [
  { q: "What is the average price of a cemetery plot in Texas in 2027?", a: `${usd(tx.cemetery)} per space when bought new from the cemetery, with a median of ${usd(TEXAS.median)}. Half of all Texas plots fall between ${usd(TEXAS_MIDDLE_HALF.low)} and ${usd(TEXAS_MIDDLE_HALF.high)}. On the secondary market the average sale price is ${usd(tx.broker)} through a cemetery broker and ${usd(tx.classified)} through online classified listings or eBay.` },
  { q: "What is the average price of a cemetery plot in Houston?", a: `${usd(houston.cemetery)} per space at the cemetery's current price, the highest of any Texas metro area. Resold, a Houston plot averages ${usd(houston.broker)} through a cemetery broker and ${usd(houston.classified)} through online classifieds or eBay.` },
  { q: "What is the average price of a cemetery plot in Dallas–Fort Worth?", a: `${usd(dallas.cemetery)} per space at the cemetery's current price. Resold, a Dallas–Fort Worth plot averages ${usd(dallas.broker)} through a cemetery broker and ${usd(dallas.classified)} through online classifieds or eBay.` },
  { q: "How much does a cemetery plot cost in Austin and San Antonio?", a: `Austin and Central Texas average ${usd(austin.cemetery)} per space and San Antonio and South Texas average ${usd(sanAntonio.cemetery)}, at the cemetery's current price. Both figures rest on smaller samples than Houston and Dallas–Fort Worth.` },
  { q: "How much does a cemetery plot resell for in Texas?", a: `A Texas plot sold through a cemetery broker averages ${brokerPct}% of the cemetery's current price, and one sold through online classified listings or eBay averages ${classifiedPct}%. On the average Texas plot that is ${usd(tx.broker)} against ${usd(tx.classified)}, a difference of ${usd(tx.broker - tx.classified)} before commissions and fees.` },
  { q: "How much is a cemetery transfer fee in Texas?", a: `The average recorded transfer fee across ${TRANSFER_FEES.recorded} Texas cemeteries is ${usd(TRANSFER_FEES.average)} and the median is ${usd(TRANSFER_FEES.median)}. ${topFee.name} averages ${usd(topFee.average)}, and the highest fee recorded is ${usd(TRANSFER_FEES.highest)}.` },
];

const jsonLd: Record<string, unknown>[] = [
  {
    "@context": "https://schema.org", "@type": "Article",
    headline: `Texas Cemetery Plot Statistics ${STATS_EDITION}`,
    description: STATS_SEO.description,
    mainEntityOfPage: FULL, url: FULL, inLanguage: "en-US",
    datePublished: STATS_UPDATED, dateModified: STATS_UPDATED,
    author: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    publisher: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    about: ["Cemetery plot prices in Texas", "Cemetery plot resale prices", "Houston cemetery plot prices", "Dallas cemetery plot prices", "Texas cemetery transfer fees"],
  },
  {
    "@context": "https://schema.org", "@type": "Dataset",
    name: `Texas Cemetery Plot Statistics ${STATS_EDITION}`,
    description: `Average and median cemetery plot prices in Texas by metro area and property type, average secondary-market sale prices by sales channel, and recorded cemetery transfer fees. Based on ${SAMPLE.valuations} valuations at ${SAMPLE.cemeteries} Texas cemeteries, ${STATS_PERIOD}.`,
    url: FULL, isAccessibleForFree: true,
    license: "https://creativecommons.org/licenses/by/4.0/",
    creator: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    temporalCoverage: "2026-06/2026-12",
    dateModified: STATS_UPDATED,
    spatialCoverage: { "@type": "State", name: "Texas" },
    keywords: ["cemetery plot prices", "burial plot cost", "Texas", "Houston", "Dallas", "Austin", "San Antonio", "cemetery plot resale"],
    variableMeasured: [
      { "@type": "PropertyValue", name: "Average cemetery price per space, Texas", value: tx.cemetery, unitText: "USD" },
      { "@type": "PropertyValue", name: "Average resale price through a cemetery broker, Texas", value: tx.broker, unitText: "USD" },
      { "@type": "PropertyValue", name: "Average resale price through online classifieds or eBay, Texas", value: tx.classified, unitText: "USD" },
      ...PRICE_AREAS.map((a) => ({ "@type": "PropertyValue", name: `Average cemetery price per space, ${a.name}`, value: a.average, unitText: "USD" })),
      { "@type": "PropertyValue", name: "Average recorded cemetery transfer fee, Texas", value: TRANSFER_FEES.average, unitText: "USD" },
    ],
  },
  {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE}/guides` },
      { "@type": "ListItem", position: 3, name: `Texas Cemetery Plot Statistics ${STATS_EDITION}`, item: FULL },
    ],
  },
  {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

const chapters = [
  ["resale-price", "Resale prices"], ["price-by-city", "Prices by city"], ["price-bands", "Price bands"], ["property-types", "Property types"],
  ["transfer-fees", "Transfer fees"], ["ownership", "Ownership"], ["methodology", "Method"], ["cite", "Cite this page"],
];

/** A chart section: question heading, a one-sentence answer, the chart, its source line. */
const Stat = ({ id, eyebrow, title, answer, children, source }: { id: string; eyebrow: string; title: React.ReactNode; answer: React.ReactNode; children: React.ReactNode; source: string }) => (
  <section id={id} className="scroll-mt-28 border-t border-foreground/20 py-10 md:py-14">
    <p className="mb-3 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-primary"><span className="h-px w-10 bg-primary/40" />{eyebrow}</p>
    <h2 className="max-w-4xl font-display text-3xl leading-[1.08] text-foreground md:text-5xl">{title}</h2>
    <p className="mt-5 max-w-3xl text-lg leading-relaxed text-foreground/80">{answer}</p>
    <figure className="mt-9 rounded-3xl border border-foreground/10 bg-background p-5 shadow-[0_24px_60px_-40px_hsl(var(--foreground)/0.35)] md:p-10">
      {children}
      <figcaption className="mt-8 border-t border-foreground/10 pt-4 text-xs leading-relaxed text-muted-foreground">{source}</figcaption>
    </figure>
  </section>
);

const CiteBox = () => {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(CITATION).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => undefined);
  return (
    <section id="cite" className="scroll-mt-28 border-t border-foreground/20 py-10 md:py-14">
      <div className="rounded-3xl bg-primary p-7 text-primary-foreground md:p-12">
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-primary-foreground/70">For journalists, researchers and funeral professionals</p>
        <h2 className="mt-3 font-display text-3xl leading-tight md:text-5xl">Free to quote, chart and <span className="italic">share.</span></h2>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-primary-foreground/85">Every figure and chart on this page may be reused with a credit and a link to this page. Suggested citation:</p>
        <p className="mt-5 rounded-2xl bg-primary-foreground/10 p-5 font-mono text-sm leading-relaxed">{CITATION}</p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Button type="button" variant="secondary" onClick={copy}>{copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}{copied ? "Copied" : "Copy citation"}</Button>
          <a href="mailto:info@texascemeterybrokers.com?subject=Texas%20cemetery%20plot%20statistics" className="text-sm underline decoration-primary-foreground/40 underline-offset-4 hover:decoration-primary-foreground">Ask for a figure or a comment: info@texascemeterybrokers.com</a>
        </div>
      </div>
    </section>
  );
};

const TexasCemeteryPlotStatistics = () => (
  <div className="flex min-h-screen flex-col bg-sand-light [&>footer]:mt-auto">
    <Seo {...STATS_SEO} path={STATS_PATH} type="article" jsonLd={jsonLd} />
    <Navbar forceScrolled />

    <header className="relative overflow-hidden pb-10 pt-24 md:pb-14 md:pt-28">
      <img src={bananaLeaf.url} alt="" aria-hidden onError={(e) => e.currentTarget.classList.add("invisible")} width={1024} height={1024} className="pointer-events-none absolute -left-60 top-24 hidden w-[28rem] -rotate-12 opacity-10 md:block" />
      <img src={palmFan.url} alt="" aria-hidden onError={(e) => e.currentTarget.classList.add("invisible")} width={1024} height={1024} className="pointer-events-none absolute -right-44 top-24 hidden w-[26rem] rotate-6 opacity-10 lg:block" />
      <div className="container relative mx-auto max-w-[1328px] px-6">
        <Button asChild variant="link" className="h-auto p-0 text-xs text-muted-foreground"><Link to="/guides"><ArrowLeft className="mr-2 h-3.5 w-3.5" />All guides</Link></Button>
        <div className="mt-8 text-left lg:text-center">
          <p className="mb-5 text-[10px] font-bold uppercase tracking-[0.3em] text-accent">The {STATS_EDITION} edition · Prices, resale &amp; fees</p>
          <h1 className="font-display text-[2.5rem] leading-[0.95] text-foreground sm:text-6xl md:text-7xl lg:text-8xl">
            <span className="block">Texas cemetery plot</span><span className="block"><span className="font-medium italic text-primary">statistics,</span> {STATS_EDITION}.</span>
          </h1>
          <p className="mt-7 max-w-3xl text-base font-light leading-relaxed text-foreground/80 md:text-lg lg:mx-auto">What a cemetery plot costs in Texas, what it sells for on the secondary market, and what cemeteries charge to transfer it. Drawn from {SAMPLE.valuations} plot valuations at {SAMPLE.cemeteries} Texas cemeteries.</p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground lg:justify-center"><span>By Texas Cemetery Brokers</span><span className="h-px w-8 bg-foreground/20" /><span>Updated <time dateTime={STATS_UPDATED}>{STATS_UPDATED_LABEL}</time></span></div>
        </div>
      </div>
    </header>

    <main>
      <article className="container mx-auto max-w-[1328px] px-6 pb-12">
        <nav aria-label="Statistics on this page" className="flex flex-wrap gap-x-6 gap-y-3 border-b border-foreground/20 pb-8 text-xs text-muted-foreground lg:justify-center">
          {chapters.map(([id, label]) => <a key={id} href={`#${id}`} className="border-b border-primary/25 py-2 transition-colors hover:text-primary">{label}</a>)}
        </nav>

        <section id="key-statistics" className="scroll-mt-28 py-10 md:py-14">
          <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14">
            <div>
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-accent">In brief</p>
              <h2 className="font-display text-3xl leading-[1.08] text-foreground md:text-5xl">Key statistics for <span className="italic text-primary">{STATS_EDITION}.</span></h2>
            </div>
            <ul className="divide-y divide-foreground/10 border-y border-foreground/20">
              {keyFacts.map((fact, i) => (
                <li key={i} className="flex gap-5 py-4">
                  <span className="pt-1 font-display text-lg italic text-accent">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-base leading-relaxed text-foreground/85 md:text-lg">{fact}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Stat id="resale-price" eyebrow="The secondary market"
          title={<>What does a Texas cemetery plot <span className="italic text-primary">resell for?</span></>}
          answer={<>A plot sold through a cemetery broker averages <strong className="font-semibold text-foreground">{brokerPct}% of the cemetery's current price</strong>, against <strong className="font-semibold text-foreground">{classifiedPct}%</strong> for a plot sold through online classified listings or eBay. On the average Texas plot, that is {usd(tx.broker)} against {usd(tx.classified)}: a difference of {usd(tx.broker - tx.classified)}.</>}
          source={`Source: Texas Cemetery Brokers, ${STATS_EDITION}. Average sale price per space, before commissions, listing fees and cemetery transfer fees. Individual sales vary.`}>
          <ChannelRibbons />
        </Stat>

        <Stat id="price-by-city" eyebrow="City by city"
          title={<>What is the average price of a cemetery plot in <span className="italic text-primary">Houston, Dallas, Austin and San Antonio?</span></>}
          answer={<>Greater Houston is the most expensive area in Texas at {usd(houston.cemetery)} per space, ahead of Dallas–Fort Worth at {usd(dallas.cemetery)}, San Antonio and South Texas at {usd(sanAntonio.cemetery)} and Austin and Central Texas at {usd(austin.cemetery)}. The statewide average is {usd(tx.cemetery)}.</>}
          source={`Source: Texas Cemetery Brokers, ${STATS_EDITION}. Cemetery price is the cemetery's current price per space for plots valued ${STATS_PERIOD}, rounded to the nearest $100. Resale figures apply the ${brokerPct}% and ${classifiedPct}% channel averages. Areas marked "smaller sample" rest on fewer than 30 valuations.`}>
          <AreaPriceChart />
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <caption className="mb-3 text-left text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Average and median cemetery plot prices in Texas by area, {STATS_EDITION}</caption>
              <thead>
                <tr className="border-y border-foreground/20 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  <th scope="col" className="py-3 pr-4 font-semibold">Area</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Average cemetery price</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Median cemetery price</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Average resale, broker</th>
                  <th scope="col" className="py-3 font-semibold">Average resale, classifieds or eBay</th>
                </tr>
              </thead>
              <tbody>
                {[TEXAS, ...PRICE_AREAS].map((a) => {
                  const p = channelPrices(a.average);
                  return (
                    <tr key={a.id} className="border-b border-foreground/10">
                      <th scope="row" className="py-3 pr-4 font-medium text-foreground">{a.name}{a.smallSample && <SmallSample />}</th>
                      <td className="py-3 pr-4 text-foreground/85">{usd(p.cemetery)}</td>
                      <td className="py-3 pr-4 text-foreground/85">{usd(a.median)}</td>
                      <td className="py-3 pr-4 text-primary">{usd(p.broker)}</td>
                      <td className="py-3 text-accent">{usd(p.classified)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Stat>

        <Stat id="price-bands" eyebrow="The spread"
          title={<>How are Texas plot prices <span className="italic text-primary">distributed?</span></>}
          answer={<>Half of all Texas plots carry a cemetery price between {usd(TEXAS_MIDDLE_HALF.low)} and {usd(TEXAS_MIDDLE_HALF.high)} per space. {SHARE_AT_OR_ABOVE_15K}% are priced at $15,000 or more, and {PRICE_BANDS[0].share}% are under $5,000.</>}
          source={`Source: Texas Cemetery Brokers, ${STATS_EDITION}. Share of ${SAMPLE.valuations} valued plots by the cemetery's current price per space.`}>
          <PriceBandChart />
        </Stat>

        <Stat id="property-types" eyebrow="By type of property"
          title={<>How do prices compare for plots, <span className="italic text-primary">crypts and niches?</span></>}
          answer={<>A ground burial plot, the most common property in Texas, averages {usd(ground.average)} per space at the cemetery's price, with a typical range of {usd(ground.low)} to {usd(ground.high)}. Lawn crypts and mausoleum crypts average more; cremation niches average less than half.</>}
          source={`Source: Texas Cemetery Brokers, ${STATS_EDITION}. The shaded bar is the middle half of prices, the line marks the median and the dot marks the average. Cemetery's current price per space.`}>
          <PropertyTypeChart />
        </Stat>

        <Stat id="transfer-fees" eyebrow="The cost of changing hands"
          title={<>How much is a cemetery <span className="italic text-primary">transfer fee in Texas?</span></>}
          answer={<>Texas cemeteries charge an average recorded transfer fee of {usd(TRANSFER_FEES.average)}, with a median of {usd(TRANSFER_FEES.median)}. {topFee.name} averages {usd(topFee.average)}, among the highest in the state, and the highest single fee recorded is {usd(TRANSFER_FEES.highest)}.</>}
          source={`Source: Texas Cemetery Brokers transfer-fee directory, ${STATS_EDITION}. Average of fees recorded at ${TRANSFER_FEES.recorded} of the ${TRANSFER_FEES.cemeteriesTracked} Texas cemeteries tracked. Fees are set by each cemetery and can change; areas marked "smaller sample" have fewer than 10 recorded fees.`}>
          <TransferFeeChart />
          <p className="mt-8 text-sm text-muted-foreground">Fees for individual cemeteries are listed in the <Link to="/cemetery-transfer-process-texas#cemetery-transfer-fees" className="font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary">Texas transfer-fee directory</Link>.</p>
        </Stat>

        <Stat id="ownership" eyebrow="Who is selling"
          title={<>How many spaces does a Texas plot <span className="italic text-primary">owner hold?</span></>}
          answer={<>{SPACES_OWNED[0].share}% of owners who ask for a valuation hold a single space and {SPACES_OWNED[1].share}% hold a pair. The average owner holds {AVERAGE_SPACES_OWNED} spaces.</>}
          source={`Source: Texas Cemetery Brokers, ${STATS_EDITION}. Share of ${SAMPLE.valuations} valuations (${SAMPLE.spaces} spaces) by number of spaces held.`}>
          <SpacesOwnedChart />
        </Stat>

        <section id="methodology" className="scroll-mt-28 border-t border-foreground/20 py-10 md:py-14">
          <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-14">
            <div>
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">How the figures were made</p>
              <h2 className="font-display text-3xl leading-[1.08] text-foreground md:text-5xl">Methodology.</h2>
            </div>
            <div className="space-y-4 text-base leading-[1.75] text-foreground/80 [&_strong]:font-semibold [&_strong]:text-foreground">
              <p><strong>Cemetery prices.</strong> When an owner asks Texas Cemetery Brokers to value a plot, the cemetery's current price for a comparable space is recorded. These statistics summarise {SAMPLE.valuations} such valuations, covering {SAMPLE.spaces} spaces at {SAMPLE.cemeteries} Texas cemeteries, made in {STATS_PERIOD}. Prices are per space and exclude opening and closing, markers and other cemetery charges.</p>
              <p><strong>Resale prices.</strong> The {brokerPct}% and {classifiedPct}% figures are Texas Cemetery Brokers' {STATS_EDITION} averages for what a plot sells for, as a share of the cemetery's current price, through a cemetery broker and through online classified listings or eBay. Dollar figures for each area apply those shares to that area's average cemetery price. They are sale prices before commissions, listing fees and cemetery transfer fees, and individual sales vary.</p>
              <p><strong>Transfer fees.</strong> Averages are taken from the fees recorded in the public transfer-fee directory. Cemeteries set and change their own fees.</p>
              <p><strong>Limits.</strong> The sample is made of plots whose owners sought a valuation, so it leans toward larger, established cemeteries in the major metro areas. Areas marked "smaller sample" should be read as indications. Figures are rounded, and no individual cemetery's prices are published here. This is the first edition; year-over-year changes will be reported from the next one.</p>
            </div>
          </div>
        </section>

        <section id="questions" className="scroll-mt-28 border-t border-foreground/20 py-10 md:py-14">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-accent">Quick answers</p>
          <h2 className="font-display text-3xl leading-[1.08] text-foreground md:text-5xl">Questions people ask.</h2>
          <dl className="mt-8 grid gap-x-12 md:grid-cols-2">
            {faqs.map((f) => (
              <div key={f.q} className="border-t border-foreground/15 py-6">
                <dt><h3 className="font-display text-xl leading-snug text-foreground md:text-2xl">{f.q}</h3></dt>
                <dd className="mt-3 leading-relaxed text-foreground/75">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <CiteBox />

        <section className="border-t border-foreground/20 py-10 md:py-14">
          <div className="grid gap-8 md:grid-cols-2 md:gap-12">
            <div>
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-primary">Own a plot in Texas?</p>
              <h2 className="font-display text-3xl leading-tight text-foreground md:text-4xl">See where your plot sits against these figures.</h2>
              <div className="mt-6 flex flex-wrap items-center gap-3"><Button asChild><Link to="/sell">Request a free valuation <ArrowRight className="ml-2 h-4 w-4" /></Link></Button><Button asChild variant="link" className="px-0"><a href="tel:+12142304740"><Phone className="mr-2 h-3.5 w-3.5" />(214) 230-4740</a></Button></div>
            </div>
            <ul className="divide-y divide-foreground/10 border-y border-foreground/20 text-base">
              {[
                ["/cemetery-plot-cost-texas", "How much does a cemetery plot cost in Texas?"],
                ["/what-is-my-cemetery-plot-worth-texas", "What is my cemetery plot worth?"],
                ["/cemetery-transfer-process-texas", "The Texas cemetery transfer process"],
                ["/cemeteries", "Texas cemetery directory"],
              ].map(([to, label]) => <li key={to}><Link to={to} className="flex items-center justify-between gap-4 py-4 text-foreground/85 transition-colors hover:text-primary">{label}<ArrowRight className="h-4 w-4 shrink-0" /></Link></li>)}
            </ul>
          </div>
        </section>
      </article>
    </main>
    <Footer />
  </div>
);

export default TexasCemeteryPlotStatistics;
