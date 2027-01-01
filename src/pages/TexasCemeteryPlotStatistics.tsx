import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, Phone } from "lucide-react";
import { Link } from "@/lib/router-compat";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import PressFeature from "@/components/PressFeature";
import { Button } from "@/components/ui/button";
import {
  AreaPriceChart, ChannelRibbons, PriceBandChart, PropertyTypeChart, SmallSample, SpacesOwnedChart, TransferFeeChart,
} from "@/components/statistics/StatCharts";
import alexanderPhoto from "@/assets/alexander-james.jpg.asset.json";
import simonPhoto from "@/assets/simon-james-portrait.jpg.asset.json";
import emmaPhoto from "@/assets/emma-maclaren-professional.jpg.asset.json";
import waldenPhoto from "@/assets/michael-walden-portrait.jpg.asset.json";
import grubbPhoto from "@/assets/farley-grubb-profile-portrait.jpg.asset.json";
import bruecknerPhoto from "@/assets/jan-brueckner-campus.png.asset.json";
import millerPhoto from "@/assets/norman-miller-portrait.png.asset.json";
import harveyPhoto from "@/assets/campbell-harvey-portrait.jpg.asset.json";
import sorensenPhoto from "@/assets/bent-sorensen-portrait.jpg.asset.json";
import weeksPhoto from "@/assets/shelton-weeks-portrait.jpg.asset.json";
import hummelPhoto from "@/assets/jeffrey-rogers-hummel.png.asset.json";
import { GrowthComparisonChart, InflationGapChart, PriceTrendChart } from "@/components/statistics/TrendCharts";
import {
  AVERAGE_SPACES_OWNED, BROKER_SHARE, CALIFORNIA, CLASSIFIED_SHARE, INFLATION_GAP, INFLATION_GAP_SUMMARY, PLOT_GROWTH, PLOT_GROWTH_BY_YEAR, PLOT_GROWTH_LATEST, PLOT_GROWTH_YEARS_TEXT, PRICE_AREAS, PRICE_BANDS, PROPERTY_TYPES, SAMPLE, SHARE_AT_OR_ABOVE_15K,
  SPACES_OWNED, STATS_EDITION, STATS_PATH, STATS_PERIOD, STATS_REPORT_TITLE, STATS_SEO, STATS_UPDATED, STATS_UPDATED_LABEL, TEXAS, TEXAS_MIDDLE_HALF,
  TRANSFER_FEES, TREND, TREND_BASE_YEAR, TREND_LAST_YEAR, TREND_SUMMARY, channelPrices, impliedTexasAverage, usd,
} from "@/data/texasPlotStatistics";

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
const niche = PROPERTY_TYPES.find((t) => t.id === "niche")!;
const mausoleum = PROPERTY_TYPES.find((t) => t.id === "mausoleum")!;
const topFee = TRANSFER_FEES.areas[0];
const growthPct = Math.round(PLOT_GROWTH * 100);
const latestGrowthPct = Math.round(PLOT_GROWTH_LATEST! * 100);
/** How the plot rise compares with core inflation, in words that stay true if the figures change. */
const plotRatio = TREND_SUMMARY.plotTotal / TREND_SUMMARY.coreTotal;
const plotVsCore = plotRatio >= 3 ? "more than three times" : plotRatio >= 2 ? "more than twice" : "well above";
const gap = INFLATION_GAP_SUMMARY;
const trendRows = TREND.filter((p) => p.year >= TREND_BASE_YEAR);
const CITATION = `Texas Cemetery Brokers, "${STATS_REPORT_TITLE}," ${STATS_UPDATED_LABEL}, ${FULL}`;
const WALDEN_PROFILE = "https://cals.ncsu.edu/agricultural-and-resource-economics/people/michael-walden/";
const WALDEN_QUOTE = "I am cautiously optimistic that the inflation rate will not accelerate in 2027 - meaning it will not be higher. This doesn’t mean prices will drop. Also note that the inflation rate for individual products and services varies.";
const GRUBB_PROFILE = "https://www.nber.org/people/farley_grubb";
const GRUBB_QUOTE = "Burial prices rising faster than the CPI point to a microeconomic market issue: supply and demand. If burial numbers and prices above the CPI are both rising, it is likely a demand-driven story. If prices rise while burial numbers fall, it is likely a supply story, with burial inputs becoming relatively scarce.";
const BRUECKNER_PROFILE = "https://sites.socsci.uci.edu/~jkbrueck/";
const BRUECKNER_QUOTE = [
  "I agree with Farley Grubb's diagnosis, which focuses on supply and demand. Rising demand combined with a limited supply of burial plots indicates that more cemetery space is needed, likely leading to an increase in prices.",
  "A shift away from cremation and toward burial could produce this effect, although I doubt it's happening. Also, growing household incomes, which may lead to a demand for bigger and fancier burial plots, could also raise prices.",
];
const HARVEY_QUOTE = [
  "Need longer sample (more inflation episodes). Too niche and highly illiquid.",
  "the category of real assets does include real estate and this would be a sub-category of real estate.",
];
const MILLER_QUOTE = [
  "This is an unusual market with a lot of regulation, a very narrowly defined use, so a supply monopoly to some extent, and one where we would not expect speculation nor much liquidity. Plot owners are pretty much at the mercy of local managers and operators.",
  "The interesting question not answered is: should one speculate by buying plots early and holding them, or wait until a first death and buy on a must-acquire-now basis? That would be an interesting comparison.",
];

const HUMMEL_QUOTE = [
  "Keep in mind the distinction between relative prices and the price level. The price level is an average, and the prices of individual goods and services can be rising faster or slower than the price level.",
  "So you have to look elsewhere for why the price of burial plots is rising relative to the price level. Since it is happening in both Texas and California, my first best guess is the increase in the relative number of aging people (like myself).",
];

const furtherComments = [
  {
    id: "regulation-supply-adjustment", name: "H. Shelton Weeks",
    role: "Lucas Professor of Real Estate", university: "Florida Gulf Coast University",
    title: "Regulation and slow supply adjustment", photo: weeksPhoto.url,
    quote: "As Norm Miller noted, I suspect it is characterized by significant regulation. Whenever a market is subjected to high levels of government regulation, the probability of slow adjustment of supply to changes in demand increases. This is likely what your data reflects.",
    note: "Weeks suggests that regulation may slow the supply response to changing demand. He noted that he is not familiar with the characteristics of the burial plot market; this is a possible explanation, not a finding established by the report.",
  },
  {
    id: "growing-texas-cities", name: "Bent E. Sorensen",
    role: "Lay Professor of Economics", university: "University of Houston",
    title: "Demand, supply and growing Texas cities", photo: sorensenPhoto.url,
    quote: "It must be demand and supply. Could congested cities have less space, that is, less supply? And with population growing in the big Texas cities, more people likely die, so more demand?",
    note: "Sorensen offers an initial demand-and-supply interpretation of the city pattern, rather than a conclusion from a separate study of this market. His questions point to limited space and population growth as possible pressures.",
  },
];

const keyFacts = [
  `Texas burial plot prices rose ${PLOT_GROWTH_YEARS_TEXT}: an average of ${growthPct}% a year since ${TREND_BASE_YEAR} and ${TREND_SUMMARY.plotTotal}% in total. Core consumer prices (core CPI) rose ${TREND_SUMMARY.coreTotal}% over the same period.`,
  `The average cost of a burial plot in Texas is ${usd(tx.cemetery)} per space when bought new from the cemetery; the median is ${usd(TEXAS.median)}.`,
  `On the secondary market, a Texas plot sells for an average of ${usd(tx.broker)} through a cemetery broker (${brokerPct}% of the cemetery's price) and ${usd(tx.classified)} through online classified listings or eBay (${classifiedPct}%).`,
  `Greater Houston is the most expensive area at ${usd(houston.cemetery)} per space, followed by Dallas–Fort Worth at ${usd(dallas.cemetery)}.`,
  `${SHARE_AT_OR_ABOVE_15K}% of Texas plots carry a cemetery price of $15,000 or more per space.`,
  `Texas cemeteries charge an average recorded transfer fee of ${usd(TRANSFER_FEES.average)} when a plot changes hands.`,
  `${SPACES_OWNED[0]!.share}% of Texas plot owners hold a single space and ${SPACES_OWNED[1]!.share}% hold two; the average owner holds ${AVERAGE_SPACES_OWNED}.`,
];

const faqs = [
  { q: "How fast are burial plot prices rising in Texas?", a: `Texas burial plot prices rose ${PLOT_GROWTH_YEARS_TEXT}. That is an average of ${growthPct}% a year since ${TREND_BASE_YEAR} and a total of ${TREND_SUMMARY.plotTotal}% by ${TREND_LAST_YEAR}. Core consumer prices (core CPI) rose ${TREND_SUMMARY.coreTotal}% over the same period, about ${TREND_SUMMARY.coreAnnual}% a year, so plot prices rose ${TREND_SUMMARY.realTotal}% after inflation. In California, ${CALIFORNIA.source} recorded a ${CALIFORNIA.totalGrowth}% rise in plot prices from 2018 to 2024.` },
  { q: "How much of the rise in burial plot prices is inflation?", a: `The average Texas cemetery price rose from ${usd(gap.basePrice)} per space in ${TREND_BASE_YEAR} to ${usd(gap.lastPrice)} in ${TREND_LAST_YEAR}, an increase of ${usd(gap.rise)}. Had the ${TREND_BASE_YEAR} price risen only with core consumer prices, it would be ${usd(gap.inflationOnly)}. Of the increase, ${usd(gap.inflationPart)} is in line with inflation and ${usd(gap.abovePart)}, or ${gap.aboveShare}%, is above it.` },
  { q: "How much does a burial plot cost in Texas in 2026?", a: `The average cost of a burial plot in Texas is ${usd(tx.cemetery)} per space when bought new from the cemetery, with a median of ${usd(TEXAS.median)}. Half of all Texas plots fall between ${usd(TEXAS_MIDDLE_HALF.low)} and ${usd(TEXAS_MIDDLE_HALF.high)}. On the secondary market the average sale price is ${usd(tx.broker)} through a cemetery broker and ${usd(tx.classified)} through online classified listings or eBay.` },
  { q: "How much is a burial plot in Houston?", a: `${usd(houston.cemetery)} per space at the cemetery's current price, the highest of any Texas metro area. Resold, a Houston plot averages ${usd(houston.broker)} through a cemetery broker and ${usd(houston.classified)} through online classifieds or eBay.` },
  { q: "How much is a burial plot in Dallas–Fort Worth?", a: `${usd(dallas.cemetery)} per space at the cemetery's current price. Resold, a Dallas–Fort Worth plot averages ${usd(dallas.broker)} through a cemetery broker and ${usd(dallas.classified)} through online classifieds or eBay.` },
  { q: "How much does a cemetery plot cost in Austin and San Antonio?", a: `Austin and Central Texas average ${usd(austin.cemetery)} per space and San Antonio and South Texas average ${usd(sanAntonio.cemetery)}, at the cemetery's current price. Both figures rest on smaller samples than Houston and Dallas–Fort Worth.` },
  { q: "How much is a cemetery plot worth on resale in Texas?", a: `A Texas plot sold through a cemetery broker averages ${brokerPct}% of the cemetery's current price, and one sold through online classified listings or eBay averages ${classifiedPct}%. On the average Texas plot that is ${usd(tx.broker)} against ${usd(tx.classified)}, a difference of ${usd(tx.broker - tx.classified)} before commissions and fees.` },
  { q: "How much do cremation niches and mausoleum crypts cost in Texas?", a: `A cremation niche averages ${usd(niche.average)} and a mausoleum crypt ${usd(mausoleum.average)}, against ${usd(ground.average)} for a ground burial plot, all per space at the cemetery's current price. The niche and crypt figures rest on smaller samples than ground burial plots.` },
  { q: "How much is a cemetery transfer fee in Texas?", a: `The average recorded transfer fee across ${TRANSFER_FEES.recorded} Texas cemeteries is ${usd(TRANSFER_FEES.average)} and the median is ${usd(TRANSFER_FEES.median)}. ${topFee!.name} averages ${usd(topFee!.average)}, and the highest fee recorded is ${usd(TRANSFER_FEES.highest)}.` },
];

const jsonLd: Record<string, unknown>[] = [
  {
    "@context": "https://schema.org", "@type": "Article",
    headline: STATS_REPORT_TITLE,
    description: STATS_SEO.description,
    mainEntityOfPage: FULL, url: FULL, inLanguage: "en-US",
    image: `${SITE}/images/og-default.jpg`,
    datePublished: STATS_UPDATED, dateModified: STATS_UPDATED,
    author: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    publisher: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    hasPart: [{
      "@type": "Quotation", "@id": `${FULL}#expert-perspective`,
      text: WALDEN_QUOTE, dateCreated: "2026-12-07",
      author: {
        "@type": "Person", name: "Michael L. Walden", url: WALDEN_PROFILE,
        jobTitle: "William Neal Reynolds Distinguished Professor Emeritus",
        affiliation: { "@type": "CollegeOrUniversity", name: "North Carolina State University" },
      },
    }, {
      "@type": "Quotation", "@id": `${FULL}#expert-market-perspective`,
      text: GRUBB_QUOTE, dateCreated: "2026-12-07",
      description: "Comments supplied to Texas Cemetery Brokers in response to this report; edited for clarity from his written response.",
      author: {
        "@type": "Person", name: "Farley Grubb", url: GRUBB_PROFILE,
        jobTitle: "Professor of Economics (Retired)",
        affiliation: { "@type": "CollegeOrUniversity", name: "University of Delaware" },
      },
    }, {
      "@type": "Quotation", "@id": `${FULL}#expert-buying-perspective`,
      text: MILLER_QUOTE[0], dateCreated: "2026-12-08",
      description: "Comments supplied to Texas Cemetery Brokers in response to this report; lightly edited for readability.",
      author: {
        "@type": "Person", name: "Norman Miller",
        jobTitle: "Professor Emeritus of Real Estate Finance",
        affiliation: { "@type": "CollegeOrUniversity", name: "University of San Diego" },
      },
    }, {
      "@type": "Quotation", "@id": `${FULL}#expert-supply-demand-perspective`,
      text: BRUECKNER_QUOTE.join(" "), dateCreated: "2026-12-09",
      description: "Comments supplied to Texas Cemetery Brokers in response to this report.",
      author: {
        "@type": "Person", name: "Jan Brueckner", url: BRUECKNER_PROFILE,
        jobTitle: "Distinguished Professor of Economics, Emeritus",
        affiliation: { "@type": "CollegeOrUniversity", name: "University of California, Irvine" },
      },
    }, {
      "@type": "Quotation", "@id": `${FULL}#additional-research`,
      text: MILLER_QUOTE[1], dateCreated: "2026-12-08",
      author: {
        "@type": "Person", name: "Norman Miller",
        jobTitle: "Professor Emeritus of Real Estate Finance",
        affiliation: { "@type": "CollegeOrUniversity", name: "University of San Diego" },
      },
    }, {
      "@type": "Quotation", "@id": `${FULL}#inflation-protection`,
      text: HARVEY_QUOTE[0], dateCreated: "2026-12-08",
      description: "Comments supplied to Texas Cemetery Brokers on whether a burial plot should be thought of as protection against inflation.",
      author: {
        "@type": "Person", name: "Campbell Harvey",
        jobTitle: "Professor of Finance",
        affiliation: { "@type": "CollegeOrUniversity", name: "Duke University" },
      },
    }, {
      "@type": "Quotation", "@id": `${FULL}#relative-prices`,
      text: HUMMEL_QUOTE.join(" […] "),
      author: {
        "@type": "Person", name: "Jeffrey Rogers Hummel", jobTitle: "Professor Emeritus of Economics",
        affiliation: { "@type": "CollegeOrUniversity", name: "San Jose State University" },
      },
    }, ...furtherComments.map((comment) => ({
      "@type": "Quotation", "@id": `${FULL}#${comment.id}`,
      text: comment.quote, dateCreated: "2026-12-11",
      description: "Comments supplied to Texas Cemetery Brokers on December 11, 2026. Edited for clarity from the contributor’s written response.",
      author: {
        "@type": "Person", name: comment.name, jobTitle: comment.role,
        affiliation: { "@type": "CollegeOrUniversity", name: comment.university },
      },
    }))],
    about: ["Burial plot price trends", "Burial plot price inflation", "Burial plot prices adjusted for inflation", "Burial plot cost in Texas", "Cemetery plot prices in Texas", "Cemetery plot resale prices", "Houston cemetery plot prices", "Dallas cemetery plot prices", "Texas cemetery transfer fees"],
  },
  {
    "@context": "https://schema.org", "@type": "Dataset",
    name: STATS_REPORT_TITLE,
    description: `Average and median cemetery plot prices in Texas by metro area and property type, average secondary-market sale prices by sales channel, and recorded cemetery transfer fees. Detailed breakdowns computed from ${SAMPLE.valuations} recorded valuations at ${SAMPLE.cemeteries} Texas cemeteries, ${STATS_PERIOD}, and confirmed by thousands of plot valuations carried out by Texas Cemetery Brokers.`,
    url: FULL, isAccessibleForFree: true,
    license: "https://creativecommons.org/licenses/by/4.0/",
    creator: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    temporalCoverage: "2026-06/2026-12",
    dateModified: STATS_UPDATED,
    spatialCoverage: { "@type": "State", name: "Texas" },
    keywords: ["cemetery plot prices", "burial plot cost", "average cost of a burial plot", "burial plot prices", "Texas", "Houston", "Dallas", "Austin", "San Antonio", "cemetery plot resale"],
    variableMeasured: [
      { "@type": "PropertyValue", name: "Average annual growth in Texas burial plot prices since 2021", value: growthPct, unitText: "percent" },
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
      { "@type": "ListItem", position: 3, name: STATS_REPORT_TITLE, item: FULL },
    ],
  },
  {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
];

const chapters = [
  ["price-trend", "Price trend"], ["expert-perspective", "Expert perspective: 2027 inflation"], ["expert-market-perspective", "Expert perspective: supply and demand"], ["expert-buying-perspective", "Expert perspective: market constraints"], ["texas-california", "Texas and California"], ["resale-price", "Resale prices"], ["inflation-gap", "Prices and inflation"], ["price-by-city", "Burial plot cost by city"], ["price-bands", "Price distribution"], ["property-types", "Property types"],
  ["further-academic-comments", "Further academic comments"], ["transfer-fees", "Transfer fees"], ["ownership", "Ownership"], ["methodology", "Methodology"], ["additional-research", "Research questions and critiques"], ["questions", "Questions"], ["cite", "How to cite"],
];

const H2 = "max-w-3xl font-body text-2xl font-semibold leading-tight tracking-tight text-foreground md:text-[2rem]";
const LABEL = "text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground";
const SECTION = "scroll-mt-28 border-t border-foreground/25 py-10 md:py-12";
// Graph-paper ruling behind the report's cover.
const GRID = {
  backgroundImage: "linear-gradient(hsl(var(--foreground) / 0.07) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--foreground) / 0.07) 1px, transparent 1px)",
  backgroundSize: "28px 28px",
  maskImage: "linear-gradient(to bottom, black 20%, transparent)",
  WebkitMaskImage: "linear-gradient(to bottom, black 20%, transparent)",
} as const;

/** A numbered section: question heading, a one-sentence answer, the numbered figure, its source note. */
const Stat = ({ id, n, eyebrow, figure, title, answer, children, source, ownerWritten }: { ownerWritten?: boolean; id: string; n: number; eyebrow: string; figure: string; title: string; answer: React.ReactNode; children: React.ReactNode; source: string }) => (
  <section id={id} className={SECTION}>
    <p className={LABEL}>Section {n} · {eyebrow}</p>
    <h2 className={`mt-3 ${H2}`}>{title}</h2>
    <p data-report-review={ownerWritten ? undefined : ""} className="mt-4 max-w-3xl text-base leading-relaxed text-foreground/80 md:text-lg">{answer}</p>
    <figure className="mt-8 border border-foreground/20 p-5 md:p-8">
      <p className="mb-7 border-b border-foreground/15 pb-3 text-sm text-foreground"><span className="font-semibold">Figure {n}.</span> {figure}</p>
      {children}
      <figcaption className="mt-8 border-t border-foreground/15 pt-4 text-xs leading-relaxed text-muted-foreground">{source}</figcaption>
    </figure>
  </section>
);

/** A quoted comment beside the speaker's round photo. */
const Commentary = ({ id, photo, zoom, name, role, quote }: { id: string; photo: string; zoom?: boolean; name: string; role: string; quote: string }) => (
  <section id={id} className={SECTION}>
    <p className={LABEL}>Commentary</p>
    <figure className="mt-6 grid gap-6 md:grid-cols-[auto_1fr] md:gap-10">
      <span className="block h-24 w-24 overflow-hidden rounded-full md:h-28 md:w-28">
        <img src={photo} alt={`${name}, ${role}`} width={480} height={480} loading="lazy" className={`h-full w-full object-cover ${zoom ? "translate-x-[3%] scale-[1.1]" : ""}`} />
      </span>
      <div className="border-l-2 border-report-navy pl-6">
        <blockquote className="max-w-3xl text-xl font-medium leading-snug tracking-tight text-foreground md:text-2xl"><p>“{quote}”</p></blockquote>
        <figcaption className="mt-5 text-sm text-muted-foreground"><span className="font-semibold text-foreground">{name}</span> · {role}</figcaption>
      </div>
    </figure>
  </section>
);

const CiteBox = () => {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(CITATION).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => undefined);
  return (
    <section id="cite" className={SECTION}>
      <p className={LABEL}>For journalists, researchers and funeral professionals</p>
      <h2 className={`mt-3 ${H2}`}>How to cite this report</h2>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-foreground/80">Every figure and chart in this report may be quoted or reproduced with a credit and a link to this page. Suggested citation:</p>
      <p className="mt-5 border-l-2 border-foreground bg-muted/60 p-5 font-mono text-sm leading-relaxed text-foreground">{CITATION}</p>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <Button type="button" variant="outline" onClick={copy}>{copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}{copied ? "Copied" : "Copy citation"}</Button>
        <a href="mailto:info@texascemeterybrokers.com?subject=2026%20Annual%20Report" className="text-sm text-foreground/80 underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">Ask for a figure or a comment: info@texascemeterybrokers.com</a>
      </div>
    </section>
  );
};

const TexasCemeteryPlotStatistics = () => (
  <div className="flex min-h-screen flex-col bg-valuation-paper [&>footer]:mt-auto">
    <Seo {...STATS_SEO} path={STATS_PATH} type="article" jsonLd={jsonLd} />
    <Navbar forceScrolled />

    <header className="relative overflow-hidden pt-24 md:pt-28">
      <div aria-hidden className="pointer-events-none absolute inset-0" style={GRID} />
      <div className="container relative mx-auto max-w-[1120px] px-6 xl:max-w-[1240px] 2xl:max-w-[1440px]">
        <Button asChild variant="link" className="h-auto p-0 text-xs text-muted-foreground"><Link to="/guides"><ArrowLeft className="mr-2 h-3.5 w-3.5" />All guides</Link></Button>
        <div className={`mt-8 flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground pb-3 ${LABEL}`}>
          <span>Texas Cemetery Brokers · Research</span><span>Annual Report · {STATS_EDITION}</span>
        </div>
        <h1 className="mt-8 max-w-4xl font-body text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl md:text-6xl">
          <span className="block text-report-navy">{STATS_EDITION} Annual Report</span>
          <span className="block">Texas cemetery plot prices and burial plot costs</span>
        </h1>
        <p className="mt-6 max-w-3xl text-base leading-relaxed text-foreground/80 md:text-lg">Our report shows what a burial plot costs in Texas in {STATS_EDITION}, at retail and in the secondary market. It also shows transaction volumes at different price points and in different metro areas across the state. The figures in this report were collected from thousands of plot valuations and transactions carried out by Texas Cemetery Brokers and by Bayer Cemetery Brokers in California.</p>
        <p className="mt-9 border-t border-foreground/25 pt-4 text-sm leading-relaxed text-foreground/75">Published <time dateTime={STATS_UPDATED}>{STATS_UPDATED_LABEL}</time> by Texas Cemetery Brokers. Covers Texas statewide and by metro area. Based on thousands of plot valuations.</p>
      </div>
    </header>

    <main>
      <PressFeature compact />
      <article className="container mx-auto max-w-[1120px] px-6 xl:max-w-[1240px] 2xl:max-w-[1440px] pb-12">
        <section id="headline-figure" aria-labelledby="headline-figure-title" className="scroll-mt-28 pt-4">
          <div className="grid items-center gap-6 border-y-2 border-report-navy py-8 md:grid-cols-[auto_1fr] md:gap-12 md:py-10">
            <p className="font-body text-7xl font-semibold leading-none tracking-tight text-report-navy tabular-nums sm:text-8xl md:text-9xl">{TREND_SUMMARY.plotTotal}%</p>
            <div>
              <p className={LABEL}>Our primary finding · {TREND_BASE_YEAR}–{TREND_LAST_YEAR}</p>
              <h2 id="headline-figure-title" className="mt-3 max-w-3xl font-body text-2xl font-semibold leading-tight tracking-tight text-foreground md:text-[2rem]">Texas burial plot prices rose {TREND_SUMMARY.plotTotal}% between {TREND_BASE_YEAR} and {TREND_LAST_YEAR}, {plotVsCore} the {TREND_SUMMARY.coreTotal}% rise in core consumer prices.</h2>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">Source: Texas Cemetery Brokers, {STATS_EDITION} Annual Report; core CPI from the U.S. Bureau of Labor Statistics. <a href="#price-trend" className="text-foreground/80 underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">See the year-by-year figures</a> · <a href="#cite" className="text-foreground/80 underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground">Cite this figure</a></p>
            </div>
          </div>
        </section>

        <section id="key-statistics" className="scroll-mt-28 py-10 md:py-12">
          <div className="grid gap-10 lg:grid-cols-[2fr_1fr] lg:gap-14">
            <div>
              <p className={LABEL}>Summary</p>
              <h2 className={`mt-3 ${H2}`}>Key findings, {STATS_EDITION}</h2>
              <ol className="mt-6 divide-y divide-foreground/10 border-y border-foreground/25">
                {keyFacts.map((fact, i) => (
                  <li key={i} className="flex gap-5 py-4">
                    <span className="pt-0.5 font-mono text-sm text-muted-foreground">{i + 1}.</span>
                    <span className="text-base leading-relaxed text-foreground/85">{fact}</span>
                  </li>
                ))}
              </ol>
            </div>
            <nav aria-label="Contents of this report" className="lg:pt-1">
              <p className={LABEL}>Contents</p>
              <ol className="mt-3 border-t border-foreground/25 text-sm lg:mt-[3.25rem]">
                {chapters.map(([id, label], i) => (
                  <li key={id} className="border-b border-foreground/10">
                    <a href={`#${id}`} className="flex items-baseline gap-4 py-2.5 text-foreground/80 transition-colors hover:text-report-blue"><span className="w-5 font-mono text-xs text-muted-foreground">{i + 1}</span>{label}</a>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        </section>

        <Commentary id="california-commentary" photo={simonPhoto.url} name="Simon James" role="Chief Executive Officer, Bayer Cemetery Brokers"
          quote="The trends seen by Texas Cemetery Brokers largely reflect the changes we have seen in our business in California, particularly the price discrepancy between major city metros and more rural areas." />

        <Stat ownerWritten id="price-trend" n={1} eyebrow="Price trend" figure={`Burial plot prices against consumer prices, indexed to ${TREND_BASE_YEAR} = 100.`}
          title="How fast are burial plot prices rising in Texas?"
          answer={<>Texas burial plot prices rose {PLOT_GROWTH_YEARS_TEXT}. That is an average of <strong className="font-semibold text-foreground">{growthPct}% a year since {TREND_BASE_YEAR}</strong> and a total of {TREND_SUMMARY.plotTotal}% by {TREND_LAST_YEAR}. Core consumer prices rose {TREND_SUMMARY.coreTotal}% over the same period, about {TREND_SUMMARY.coreAnnual}% a year. After accounting for inflation, a burial plot in Texas costs the average family {TREND_SUMMARY.realTotal}% more than it would have done five years ago.</>}
          source={`Sources: Texas Cemetery Brokers, ${STATS_EDITION} Annual Report (Texas burial plots: 5% a year from 2018 to ${TREND_BASE_YEAR}, then ${PLOT_GROWTH_YEARS_TEXT}); ${CALIFORNIA.source}, analysis of ${CALIFORNIA.sales.toLocaleString("en-US")} California plot sales, ${CALIFORNIA.period} (mid-year median price, read from the published chart), continued at 4% a year for 2025 and 2026 as a Texas Cemetery Brokers estimate; U.S. Bureau of Labor Statistics, Consumer Price Index for all urban consumers, seasonally adjusted (${TREND_LAST_YEAR} is January to October).`}>
          <PriceTrendChart />
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm tabular-nums">
              <caption className="mb-3 text-left text-sm text-foreground"><span className="font-semibold">Table 1.</span> Texas burial plot price index and core CPI, {TREND_BASE_YEAR}–{TREND_LAST_YEAR} ({TREND_BASE_YEAR} = 100)</caption>
              <thead>
                <tr className="border-y border-foreground/25 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  <th scope="col" className="py-3 pr-4 font-semibold">Year</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Rise on the year before</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Texas plot price index</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Average Texas cemetery price</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Core CPI index</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">CPI, all items</th>
                  <th scope="col" className="py-3 font-semibold">Plot prices after inflation</th>
                </tr>
              </thead>
              <tbody>
                {trendRows.map((p) => (
                  <tr key={p.year} className="border-b border-foreground/10">
                    <th scope="row" className="py-3 pr-4 font-medium text-foreground">{p.year}</th>
                    <td className="py-3 pr-4 text-foreground/85">{PLOT_GROWTH_BY_YEAR[p.year] ? `${Math.round(PLOT_GROWTH_BY_YEAR[p.year]! * 100)}%` : "Base year"}</td>
                    <td className="py-3 pr-4 text-foreground/85">{p.texas!.toFixed(1)}</td>
                    <td className="py-3 pr-4 text-foreground/85">{usd(impliedTexasAverage(p.year))}</td>
                    <td className="py-3 pr-4 text-foreground/85">{p.core!.toFixed(1)}</td>
                    <td className="py-3 pr-4 text-foreground/85">{p.headline!.toFixed(1)}</td>
                    <td className="py-3 text-foreground/85">{((p.texas! / p.core!) * 100).toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Stat>

        <div className="border-t border-foreground/25 py-10 md:py-12">
        <p className={LABEL}>Expert perspectives</p>
        <div className="mt-7 grid gap-10 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-0">
        <section id="expert-perspective" aria-labelledby="expert-perspective-title" className="min-w-0 scroll-mt-28 lg:row-span-5 lg:grid lg:grid-rows-[subgrid]">
          <div className="flex items-center gap-5">
            <span className="block h-20 w-20 shrink-0 overflow-hidden rounded-sm md:h-24 md:w-24">
              <img src={waldenPhoto.url} alt="Michael L. Walden, North Carolina State University Professor Emeritus" width={451} height={451} loading="lazy" className="h-full w-full object-cover" />
            </span>
            <div className="min-w-0">
              <a href={WALDEN_PROFILE} className="text-lg font-semibold leading-snug text-report-blue underline decoration-report-blue/30 underline-offset-4 hover:decoration-report-blue">Michael L. Walden, Ph.D.</a>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">William Neal Reynolds Distinguished Professor Emeritus · North Carolina State University</p>
            </div>
          </div>
          <h2 id="expert-perspective-title" className="mt-7 font-body text-2xl font-semibold leading-tight text-foreground">The inflation outlook for 2027</h2>
          <figure className="mt-5 border-t border-report-navy/25 pt-5 lg:row-span-2 lg:grid lg:grid-rows-[subgrid]">
            <blockquote cite={WALDEN_PROFILE} className="text-xl leading-relaxed text-foreground">
              <p>“{WALDEN_QUOTE}”</p>
            </blockquote>
            <figcaption className="mt-5 text-xs leading-relaxed text-muted-foreground">Comments supplied to Texas Cemetery Brokers.</figcaption>
          </figure>
          <p className="mt-6 border-t border-foreground/10 pt-4 text-sm leading-relaxed text-foreground/80">Walden’s comments underline that slower inflation does not mean lower prices, and individual markets can follow different trends.</p>
        </section>

        <section id="expert-market-perspective" aria-labelledby="expert-market-perspective-title" className="min-w-0 scroll-mt-28 lg:row-span-5 lg:grid lg:grid-rows-[subgrid]">
          <div className="flex items-center gap-5">
            <span className="block h-20 w-20 shrink-0 overflow-hidden rounded-sm md:h-24 md:w-24">
              <img src={grubbPhoto.url} alt="Farley Grubb, retired Professor of Economics at the University of Delaware" width={381} height={381} loading="lazy" className="h-full w-full object-cover" />
            </span>
            <div className="min-w-0">
              <a href={GRUBB_PROFILE} className="text-lg font-semibold leading-snug text-report-blue underline decoration-report-blue/30 underline-offset-4 hover:decoration-report-blue">Farley Grubb</a>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Professor of Economics (Retired) · University of Delaware</p>
            </div>
          </div>
          <h2 id="expert-market-perspective-title" className="mt-7 font-body text-2xl font-semibold leading-tight text-foreground">Why burial plot prices can outpace inflation</h2>
          <figure className="mt-5 border-t border-report-navy/25 pt-5 lg:row-span-2 lg:grid lg:grid-rows-[subgrid]">
            <blockquote cite={GRUBB_PROFILE} className="text-xl leading-relaxed text-foreground">
              <p>“{GRUBB_QUOTE}”</p>
            </blockquote>
            <figcaption className="mt-5 text-xs leading-relaxed text-muted-foreground">Comments supplied to Texas Cemetery Brokers in response to this report. Edited for clarity from his written response.</figcaption>
          </figure>
          <p className="mt-6 border-t border-foreground/10 pt-4 text-sm leading-relaxed text-foreground/80">Grubb’s response suggests examining burial numbers alongside prices. Our price comparison alone cannot establish whether supply or demand is driving the rise.</p>
        </section>

        <section id="expert-buying-perspective" aria-labelledby="expert-buying-perspective-title" className="min-w-0 scroll-mt-28 lg:row-span-5 lg:grid lg:grid-rows-[subgrid]">
          <div className="flex items-center gap-5">
              <span className="block h-20 w-20 shrink-0 overflow-hidden rounded-sm md:h-24 md:w-24">
                <img src={millerPhoto.url} alt="Norman Miller, Professor Emeritus of Real Estate Finance at the University of San Diego" width={892} height={674} loading="lazy" className="h-full w-full object-cover object-top" />
              </span>
            <div className="min-w-0">
              <p className="text-lg font-semibold leading-snug text-report-blue">Norman Miller</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Professor Emeritus of Real Estate Finance · University of San Diego</p>
            </div>
          </div>
              <h2 id="expert-buying-perspective-title" className="mt-7 font-body text-2xl font-semibold leading-tight text-foreground">Regulation and limited liquidity</h2>
              <figure className="mt-5 border-t border-report-navy/25 pt-5 lg:row-span-2 lg:grid lg:grid-rows-[subgrid]">
                <blockquote className="text-xl leading-relaxed text-foreground">
                  <p>“{MILLER_QUOTE[0]}”</p>
                </blockquote>
                <figcaption className="mt-5 text-xs leading-relaxed text-muted-foreground">Comments supplied to Texas Cemetery Brokers in response to this report. Lightly edited for readability.</figcaption>
              </figure>
              <p className="mt-6 border-t border-foreground/10 pt-4 text-sm leading-relaxed text-foreground/80">Miller’s comments highlight the restrictions on how cemetery plots can be used and resold, and the influence of local cemetery operators.</p>
        </section>
        </div>
        </div>

        <section id="expert-supply-demand-perspective" aria-labelledby="expert-supply-demand-perspective-title" className="scroll-mt-28 border-t border-foreground/25 py-10 md:py-12">
          <p className={LABEL}>Further perspective · Supply and demand</p>
          <div className="mt-7 grid items-start gap-7 md:grid-cols-[160px_minmax(0,1fr)] md:gap-8">
            <div>
              <img src={bruecknerPhoto.url} alt="Jan Brueckner standing outdoors on campus" width={402} height={832} loading="lazy" className="mx-auto h-auto w-32 rounded-sm md:mx-0 md:w-full" />
              <div className="mt-5">
                <a href={BRUECKNER_PROFILE} className="text-lg font-semibold leading-snug text-report-blue underline decoration-report-blue/30 underline-offset-4 hover:decoration-report-blue">Jan Brueckner</a>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Distinguished Professor of Economics, Emeritus · University of California, Irvine</p>
              </div>
            </div>
            <div className="min-w-0">
              <h2 id="expert-supply-demand-perspective-title" className="font-body text-2xl font-semibold leading-tight text-foreground md:text-3xl">Limited supply and changing demand</h2>
              <figure className="mt-6 border-t border-report-navy/25 pt-5">
                <blockquote className="space-y-5 text-xl leading-relaxed text-foreground">
                  <p>“{BRUECKNER_QUOTE[0]}</p>
                  <p>{BRUECKNER_QUOTE[1]}”</p>
                </blockquote>
                <figcaption className="mt-6 text-xs leading-relaxed text-muted-foreground">Comments supplied to Texas Cemetery Brokers on December 9, 2026.</figcaption>
              </figure>
              <p className="mt-7 border-t border-foreground/10 pt-5 text-sm leading-relaxed text-foreground/80">Brueckner agrees with Grubb’s supply-and-demand diagnosis. He identifies possible demand pressures, while doubting that a shift from cremation to burial is occurring; these are possible explanations, not findings established by this report.</p>
            </div>
          </div>
        </section>

        <section id="further-academic-comments" aria-labelledby="further-academic-comments-title" className={SECTION}>
          <p className={LABEL}>Further academic comments · December 11, 2026</p>
          <h2 id="further-academic-comments-title" className={`mt-3 ${H2}`}>Supply constraints and growing cities</h2>
          <div className="mt-7 grid gap-8 lg:grid-cols-2 lg:gap-10">
            {furtherComments.map((comment) => (
              <section key={comment.id} id={comment.id} aria-labelledby={`${comment.id}-title`} className="min-w-0 scroll-mt-28 border-t border-report-navy/25 pt-6">
                <div className="flex items-center gap-4">
                  <img src={comment.photo} alt={comment.name} width={80} height={96} loading="lazy" className="h-24 w-20 shrink-0 rounded-sm object-cover object-top" />
                  <div className="min-w-0">
                    <p className="text-lg font-semibold leading-snug text-report-blue">{comment.name}</p>
                    <p className="mt-2 text-sm leading-relaxed text-foreground/80">{comment.role}<br />{comment.university}</p>
                  </div>
                </div>
                <h3 id={`${comment.id}-title`} className="mt-5 font-body text-xl font-semibold leading-snug text-foreground">{comment.title}</h3>
                <figure className="mt-4">
                  <blockquote className="text-lg leading-relaxed text-foreground"><p>“{comment.quote}”</p></blockquote>
                  <figcaption className="mt-4 text-xs leading-relaxed text-muted-foreground">Comments supplied to Texas Cemetery Brokers on December 11, 2026. Edited for clarity from his written response.</figcaption>
                </figure>
                <p className="mt-5 border-t border-foreground/10 pt-4 text-sm leading-relaxed text-foreground/80">{comment.note}</p>
              </section>
            ))}
          </div>
        </section>

        <Stat ownerWritten id="texas-california" n={2} eyebrow="Texas and California" figure="Average annual growth in burial plot prices, Texas and California."
          title="How do Texas burial plot prices compare with California?"
          answer={<>In both California and Texas, the two largest markets for cemetery property in the United States, burial plot prices have risen sharply since 2021. In Texas, cemetery property inflation has averaged {growthPct}% a year, while in California, <a href={CALIFORNIA.url} className="font-medium text-report-blue underline decoration-report-blue/30 underline-offset-4 hover:decoration-report-blue">{CALIFORNIA.source}' analysis</a> of {CALIFORNIA.sales.toLocaleString("en-US")} plot sales found a {CALIFORNIA.totalGrowth}% rise between 2018 and 2024, an average of {CALIFORNIA.annual.plots}% a year, against {CALIFORNIA.annual.housing}% for house prices and {CALIFORNIA.annual.inflation}% for inflation.</>}
          source={`Sources: Texas Cemetery Brokers, ${STATS_EDITION} Annual Report; ${CALIFORNIA.source}, "Market Analysis of Cemetery Plot and Grave Price Trends," ${CALIFORNIA.sales.toLocaleString("en-US")} California plot sales, ${CALIFORNIA.period}; U.S. Bureau of Labor Statistics. The two studies cover different years. The Texas rates are compound annual rates; the California rates are the study's average annual increases.`}>
          <GrowthComparisonChart />
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left text-sm tabular-nums">
              <caption className="mb-3 text-left text-sm text-foreground"><span className="font-semibold">Table 2.</span> Burial plot price growth in Texas and California</caption>
              <thead>
                <tr className="border-y border-foreground/25 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  <th scope="col" className="py-3 pr-4 font-semibold">Measure</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Texas</th>
                  <th scope="col" className="py-3 font-semibold">California</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Source", "Texas Cemetery Brokers", CALIFORNIA.source],
                  ["Period", `${TREND_BASE_YEAR}–${TREND_LAST_YEAR}`, CALIFORNIA.period],
                  ["Basis", "Thousands of plot valuations", `${CALIFORNIA.sales.toLocaleString("en-US")} plot sales`],
                  ["Average plot price growth per year", `${growthPct}%`, `${CALIFORNIA.annual.plots}%`],
                  ["Plot price growth over the period", `${TREND_SUMMARY.plotTotal}%`, `${CALIFORNIA.totalGrowth}%`],
                  ["Consumer price growth over the period", `${TREND_SUMMARY.coreTotal}% (core CPI)`, `${CALIFORNIA.cpiGrowth}% (CPI)`],
                  ["Plot price growth above consumer prices", `${TREND_SUMMARY.plotTotal - TREND_SUMMARY.coreTotal} points`, `${CALIFORNIA.totalGrowth - CALIFORNIA.cpiGrowth} points`],
                  ["Growth in the latest year measured", `${latestGrowthPct}%`, `Over ${CALIFORNIA.latestYearGrowth}% (mid-2023 to mid-2024)`],
                ].map(([k, t, c]) => (
                  <tr key={k} className="border-b border-foreground/10">
                    <th scope="row" className="py-3 pr-4 font-medium text-foreground">{k}</th>
                    <td className="py-3 pr-4 text-foreground/85">{t}</td>
                    <td className="py-3 text-foreground/85">{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Stat>

        <section id="relative-prices" aria-labelledby="relative-prices-title" className={SECTION}>
          <p className={LABEL}>Expert perspective · Texas and California</p>
          <h2 id="relative-prices-title" className={`mt-3 ${H2}`}>Could an aging population help explain why plot prices rose faster than inflation?</h2>
          <figure className="mt-6 grid max-w-[1120px] items-start gap-5 lg:grid-cols-[10rem_minmax(0,1fr)] lg:gap-6">
            <figcaption className="flex items-center gap-4 lg:flex-col lg:items-start lg:gap-3">
              <img src={hummelPhoto.url} alt="Jeffrey Rogers Hummel" width={764} height={994} loading="lazy" className="aspect-[4/5] w-28 shrink-0 rounded-sm object-cover object-top sm:w-32 lg:w-40" />
              <div>
                <p className="text-lg font-semibold leading-snug text-report-blue">Jeffrey Rogers Hummel</p>
                <p className="mt-2 text-sm leading-relaxed text-foreground/80">Professor Emeritus of Economics<br />San Jose State University</p>
              </div>
            </figcaption>
            <div className="min-w-0">
              <blockquote className="space-y-4 text-lg leading-relaxed text-foreground sm:text-xl sm:leading-relaxed">
                <p>“{HUMMEL_QUOTE[0]} […]</p>
                <p>{HUMMEL_QUOTE[1]}”</p>
              </blockquote>
              <p className="mt-5 border-t border-foreground/15 pt-4 text-sm leading-relaxed text-foreground/80">Table 2 shows how far plot prices outpaced inflation in each state. It doesn’t tell us how much, if any, of that gap an aging population explains.</p>
            </div>
          </figure>
        </section>

        <Stat ownerWritten id="resale-price" n={3} eyebrow="Resale prices" figure="Average price of one Texas plot by how it is sold."
          title="How much is a cemetery plot worth on resale in Texas?"
          answer={<>Cemetery property sold through a broker sold for an average of <strong className="font-semibold text-foreground">{brokerPct}% of the current cemetery retail price</strong>. This compares with an average of <strong className="font-semibold text-foreground">{classifiedPct}%</strong> when sold through a classified listing service or an online marketplace like eBay or Craigslist. When applied to our average broker sale price of {usd(tx.broker)}, that difference was approximately {usd(tx.broker - tx.classified)} between selling with a broker and selling it online.</>}
          source={`Source: Texas Cemetery Brokers, ${STATS_EDITION} Annual Report. Average sale price per space, before commissions, listing fees and cemetery transfer fees. Individual sales vary.`}>
          <ChannelRibbons />
        </Stat>

        <Stat ownerWritten id="inflation-gap" n={4} eyebrow="Prices and inflation" figure={`Average Texas cemetery price per space against the ${TREND_BASE_YEAR} price adjusted for core inflation, with the resale price through a broker at ${brokerPct}% of the cemetery price.`}
          title="How much of the rise in burial plot prices is inflation?"
          answer={<>The average Texas cemetery price rose from {usd(gap.basePrice)} per space in {TREND_BASE_YEAR} to {usd(gap.lastPrice)} in {TREND_LAST_YEAR}, an increase of {usd(gap.rise)}. Had the {TREND_BASE_YEAR} price risen only with core consumer prices, it would be {usd(gap.inflationOnly)} in {TREND_LAST_YEAR}. Of the {usd(gap.rise)} increase, {usd(gap.inflationPart)} is in line with inflation and <strong className="font-semibold text-foreground">{usd(gap.abovePart)}, or {gap.aboveShare}%, is above it</strong>. Resale through a cemetery broker averages {brokerPct}% of the cemetery price, so a space bought through a broker in {TREND_BASE_YEAR} cost an average of {usd(gap.brokerBase)} against {usd(gap.basePrice)} from the cemetery. The average resale price through a broker in {TREND_LAST_YEAR} is {usd(gap.broker)}, {gap.brokerBelowInflationOnly}% below the inflation-adjusted {TREND_BASE_YEAR} cemetery price and above the {TREND_BASE_YEAR} broker price.</>}
          source={`Sources: Texas Cemetery Brokers, ${STATS_EDITION} Annual Report; U.S. Bureau of Labor Statistics, core Consumer Price Index for all urban consumers, seasonally adjusted (${TREND_LAST_YEAR} is January to October). The inflation-only line is the ${TREND_BASE_YEAR} average cemetery price multiplied by the rise in core CPI. Prices are rounded to the nearest $100. The broker line applies the ${brokerPct}% average to each year's cemetery price; individual sales vary.`}>
          <InflationGapChart />
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm tabular-nums">
              <caption className="mb-3 text-left text-sm text-foreground"><span className="font-semibold">Table 3.</span> Average Texas cemetery price and the {TREND_BASE_YEAR} price adjusted for core inflation and the resale price through a broker, {TREND_BASE_YEAR}–{TREND_LAST_YEAR}</caption>
              <thead>
                <tr className="border-y border-foreground/25 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                  <th scope="col" className="py-3 pr-4 font-semibold">Year</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Average cemetery price</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">{TREND_BASE_YEAR} price with inflation only</th>
                  <th scope="col" className="py-3 pr-4 font-semibold">Rise above inflation</th>
                  <th scope="col" className="py-3 font-semibold">Resale through a broker ({brokerPct}%)</th>
                </tr>
              </thead>
              <tbody>
                {INFLATION_GAP.map((p) => (
                  <tr key={p.year} className="border-b border-foreground/10">
                    <th scope="row" className="py-3 pr-4 font-medium text-foreground">{p.year}</th>
                    <td className="py-3 pr-4 text-foreground/85">{usd(p.cemetery)}</td>
                    <td className="py-3 pr-4 text-foreground/85">{usd(p.inflationOnly)}</td>
                    <td className="py-3 pr-4 text-foreground/85">{usd(p.above)}</td>
                    <td className="py-3 text-foreground/85">{usd(p.broker)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Stat>

        <Commentary id="commentary" photo={alexanderPhoto.url} zoom name="Alexander M" role="Data Analysis · Texas Cemetery Brokers"
          quote={`What stands out to me is that burial plots are a commodity I would expect to be relatively insulated from inflationary pressures such as oil price shocks and tariffs. Yet prices have risen ${TREND_SUMMARY.plotTotal}% since ${TREND_BASE_YEAR}, against ${TREND_SUMMARY.coreTotal}% in core consumer prices—far more than I would have expected.`} />

        <Stat ownerWritten id="price-by-city" n={5} eyebrow="Prices by city" figure="Cemetery price and resale price per space, by area."
          title="How much does a burial plot cost in Houston, Dallas, Austin and San Antonio?"
          answer={<>Within Texas, our data points to Houston being the most expensive market for the fifth year in a row. Average cemetery retail prices were {usd(houston.cemetery)}, compared with {usd(dallas.cemetery)} in Dallas. San Antonio and South Texas were {usd(sanAntonio.cemetery)}, and Central Texas and Austin were {usd(austin.cemetery)}, coming in the lowest. The average across the state was {usd(tx.cemetery)}.</>}
          source={`Source: Texas Cemetery Brokers, ${STATS_EDITION} Annual Report. Cemetery price is the cemetery's current price per space for plots valued ${STATS_PERIOD}, rounded to the nearest $100. Resale figures apply the ${brokerPct}% and ${classifiedPct}% channel averages. Areas marked "smaller sample" rest on fewer than 30 recorded valuations.`}>
          <AreaPriceChart />
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm tabular-nums">
              <caption className="mb-3 text-left text-sm text-foreground"><span className="font-semibold">Table 4.</span> Average and median cemetery plot prices in Texas by area, {STATS_EDITION}</caption>
              <thead>
                <tr className="border-y border-foreground/25 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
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
                      <td className="py-3 pr-4 text-foreground/85">{usd(p.broker)}</td>
                      <td className="py-3 text-foreground/85">{usd(p.classified)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Stat>

        <Stat ownerWritten id="price-bands" n={6} eyebrow="Price distribution" figure="Distribution of Texas plots by cemetery price, with the cumulative share."
          title="What is the price range for a burial plot in Texas?"
          answer={<>Prices of burial plots across the state are fairly evenly distributed, with no band making up more than 30% of the total market. Half of all burial plots were between {usd(TEXAS_MIDDLE_HALF.low)} and {usd(TEXAS_MIDDLE_HALF.high)}, and almost 40% of burial plots have a cemetery retail price of more than $15,000. As of {STATS_EDITION}, about {PRICE_BANDS[0]!.share}% are under $5,000, excluding church cemeteries and municipal cemeteries.</>}
          source={`Source: Texas Cemetery Brokers, ${STATS_EDITION} Annual Report. Share of ${SAMPLE.valuations} recorded valuations by the cemetery's current price per space. The upper panel adds the bands together from the lowest price up.`}>
          <PriceBandChart />
        </Stat>

        <Stat ownerWritten id="property-types" n={7} eyebrow="Property types" figure="Average, median and typical price range by property type."
          title="How do prices compare for burial plots, crypts and niches?"
          answer={<>In-ground spaces were the most common property sold on the secondary market, as well as the most common property purchased. The average price for an in-ground space was {usd(ground.average)}, with the majority of spaces falling between {usd(ground.low)} and {usd(ground.high)}. Lawn crypts and mausoleums in particular averaged higher than these values, while niches remained the most affordable option, averaging significantly less.</>}
          source={`Source: Texas Cemetery Brokers, ${STATS_EDITION} Annual Report. Columns show the average and the median; the bracket marks the typical range, the middle half of prices. Cemetery's current price per space.`}>
          <PropertyTypeChart />
        </Stat>

        <Stat ownerWritten id="transfer-fees" n={8} eyebrow="Transfer fees" figure="Average recorded cemetery transfer fee, by area."
          title="How much is a cemetery transfer fee in Texas?"
          answer={<>Transfer fees in Texas did not change much compared with last year, with average fees of {usd(TRANSFER_FEES.average)} and a median of {usd(TRANSFER_FEES.median)}. Fees are highest in {topFee!.name} at {usd(topFee!.average)} on average, which is in alignment with Houston having the highest-priced cemetery property in the state. The largest single fee recorded is {usd(TRANSFER_FEES.highest)} and the lowest is {usd(TRANSFER_FEES.lowest)}.</>}
          source={`Source: Texas Cemetery Brokers transfer-fee directory, ${STATS_EDITION} Annual Report. Average of fees recorded at ${TRANSFER_FEES.recorded} of the ${TRANSFER_FEES.cemeteriesTracked} Texas cemeteries tracked. Fees are set by each cemetery and can change; areas marked "smaller sample" have fewer than 10 recorded fees.`}>
          <TransferFeeChart />
          <p className="mt-8 text-sm text-muted-foreground">Fees for individual cemeteries are listed in the <Link to="/cemetery-transfer-process-texas#cemetery-transfer-fees" className="font-medium text-report-blue underline decoration-report-blue/30 underline-offset-4 hover:decoration-report-blue">Texas transfer-fee directory</Link>.</p>
        </Stat>

        <Commentary id="transfer-fee-commentary" photo={emmaPhoto.url} name="Emma" role="SoCal Portfolio Manager, Bayer Cemetery Brokers"
          quote="Matching sellers to buyers across Southern California requires us to keep adjusting as transfer fees and endowment care upgrade charges change what sellers can charge and what buyers will pay. In some instances, a plot can accumulate $4,000 in cemetery fees overnight." />

        <Stat ownerWritten id="ownership" n={9} eyebrow="Ownership" figure="Share of owners by number of spaces held."
          title="How many spaces does a Texas plot owner hold?"
          answer={<>The average cemetery property owner looking to sell on the secondary market owns {AVERAGE_SPACES_OWNED} spaces, with slightly less than half of all people reselling owning a single space ({SPACES_OWNED[0]!.share}%) and {SPACES_OWNED[1]!.share}% owning a pair. {SPACES_OWNED[2]!.share + SPACES_OWNED[3]!.share}% of families owned three or more spaces.</>}
          source={`Source: Texas Cemetery Brokers, ${STATS_EDITION} Annual Report. Share of ${SAMPLE.valuations} recorded valuations (${SAMPLE.spaces} spaces) by number of spaces held.`}>
          <SpacesOwnedChart />
        </Stat>

        <section id="methodology" className={SECTION}>
          <p className={LABEL}>Section 10 · Sources and method</p>
          <h2 className={`mt-3 ${H2}`}>Methodology</h2>
          <div className="mt-5 max-w-3xl space-y-4 text-base leading-[1.75] text-foreground/80 [&_strong]:font-semibold [&_strong]:text-foreground">
            <p><strong>Cemetery prices.</strong> When an owner asks Texas Cemetery Brokers to value a plot, the cemetery's current price for a comparable space is recorded. The breakdowns in this report are computed from {SAMPLE.valuations} recorded valuations, covering {SAMPLE.spaces} spaces at {SAMPLE.cemeteries} Texas cemeteries, made in {STATS_PERIOD}. They are confirmed by the thousands of plot valuations Texas Cemetery Brokers has carried out. Prices are per space and exclude opening and closing, markers and other cemetery charges.</p>
            <p><strong>Resale prices.</strong> The {brokerPct}% and {classifiedPct}% figures are Texas Cemetery Brokers' {STATS_EDITION} averages for what a plot sells for, as a share of the cemetery's current price, through a cemetery broker and through online classified listings or eBay. Dollar figures for each area apply those shares to that area's average cemetery price. They are sale prices before commissions, listing fees and cemetery transfer fees, and individual sales vary.</p>
            <p><strong>Price trend.</strong> The Texas index applies Texas Cemetery Brokers' {STATS_EDITION} figure for the rise in burial plot prices: {PLOT_GROWTH_YEARS_TEXT}, compounded, which averages {growthPct}% a year since {TREND_BASE_YEAR}, with 5% a year from 2018 to {TREND_BASE_YEAR}. The average price shown for each year is the {TREND_LAST_YEAR} statewide average carried back at those rates. Core CPI and CPI for all items are the U.S. Bureau of Labor Statistics' seasonally adjusted indexes for all urban consumers, averaged over the months published for each year ({TREND_LAST_YEAR} runs January to October). The California figures are from {CALIFORNIA.source}' published analysis of {CALIFORNIA.sales.toLocaleString("en-US")} plot sales, {CALIFORNIA.period}; its yearly index is read from the mid-year median prices in that analysis and is approximate. That analysis ends in 2024; the California line for 2025 and 2026 is a Texas Cemetery Brokers estimate of 4% a year.</p>
            <p><strong>Prices and inflation.</strong> The inflation-only price for each year is the {TREND_BASE_YEAR} average cemetery price multiplied by the rise in core CPI since {TREND_BASE_YEAR}, rounded to the nearest $100. The rise above inflation is the difference between that figure and the average cemetery price for the same year.</p>
            <p><strong>Transfer fees.</strong> Averages are taken from the fees recorded in the public transfer-fee directory. Cemeteries set and change their own fees.</p>
            <p><strong>Limits.</strong> The recorded sample is made of plots whose owners sought a valuation, so it leans toward larger, established cemeteries in the major metro areas. Areas marked "smaller sample" should be read as indications. Figures are rounded, and no individual cemetery's prices are published here.</p>
          </div>
        </section>

        <section id="additional-research" aria-labelledby="additional-research-title" className={SECTION}>
          <p className={LABEL}>Further research</p>
          <h2 id="additional-research-title" className={`mt-3 ${H2}`}>Additional research questions and critiques</h2>
          <div className="mt-8 grid gap-12 lg:grid-cols-2 lg:gap-x-0 lg:gap-y-0">
          <article className="min-w-0 scroll-mt-28 lg:row-span-4 lg:grid lg:grid-rows-[subgrid] lg:gap-y-0 lg:pr-12">
            <p className="inline-block justify-self-start border border-report-navy/40 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-report-navy">Research question</p>
            <h3 className="mt-4 font-body text-xl font-semibold leading-snug text-foreground">Buying early or waiting until a plot is needed?</h3>
            <div className="mt-6 flex items-center gap-5">
              <span className="block h-20 w-20 shrink-0 overflow-hidden rounded-sm md:h-24 md:w-24">
                <img src={millerPhoto.url} alt="Norman Miller, Professor Emeritus of Real Estate Finance at the University of San Diego" width={892} height={674} loading="lazy" className="h-full w-full object-cover object-top" />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-semibold leading-snug text-report-blue">Norman Miller</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Professor Emeritus of Real Estate Finance · University of San Diego</p>
              </div>
            </div>
            <div>
              <figure className="mt-6 border-l-2 border-report-navy pl-6">
                <blockquote className="text-xl leading-relaxed text-foreground"><p>“{MILLER_QUOTE[1]}”</p></blockquote>
                <figcaption className="mt-5 text-xs leading-relaxed text-muted-foreground">Comments supplied to Texas Cemetery Brokers in response to this report.</figcaption>
              </figure>
              <p className="mt-6 text-base leading-relaxed text-foreground/80">Miller raises an important question as to whether it is prudent to purchase cemetery property in advance given the rate of inflation, at the same time as considering the depreciation incurred once purchased, and at what point the inflation offsets the loss by depreciation. In our experience, we would recommend purchasing the plot in advance from somebody else, already depreciated, and then holding on to it as a hedge against the high inflation rates.</p>
            </div>
          </article>
          <article id="inflation-protection" className="min-w-0 scroll-mt-28 lg:row-span-4 lg:grid lg:grid-rows-[subgrid] lg:gap-y-0 border-t border-foreground/15 pt-10 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
            <p className="inline-block justify-self-start border border-report-gold px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground">Critique</p>
            <h3 className="mt-4 font-body text-xl font-semibold leading-snug text-foreground">Is a burial plot protection against inflation?</h3>
            <div className="mt-6 flex items-center gap-5">
              <span className="block h-20 w-20 shrink-0 overflow-hidden rounded-sm md:h-24 md:w-24">
                <img src={harveyPhoto.url} alt="Campbell Harvey, Professor of Finance at Duke University" width={620} height={620} loading="lazy" className="h-full w-full object-cover object-top" />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-semibold leading-snug text-report-blue">Campbell Harvey</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Professor of Finance · Duke University</p>
              </div>
            </div>
            <div>
              <p className="mt-6 text-base leading-relaxed text-foreground/80">Campbell Harvey, Professor of Finance at Duke University, studies how different assets perform when inflation surges. Asked whether a burial plot should be thought of as protection against inflation, he is cautious:</p>
              <figure className="mt-5 border-l-2 border-report-gold pl-6">
                <blockquote className="text-xl leading-relaxed text-foreground"><p>“{HARVEY_QUOTE[0]}”</p></blockquote>
                <figcaption className="mt-5 text-xs leading-relaxed text-muted-foreground">Comments supplied to Texas Cemetery Brokers.</figcaption>
              </figure>
              <p className="mt-6 text-base leading-relaxed text-foreground/80">He adds that “{HARVEY_QUOTE[1]}”</p>
            </div>
          </article>
          </div>
        </section>

        <section id="questions" className={SECTION}>
          <p className={LABEL}>Section 11 · Questions</p>
          <h2 className={`mt-3 ${H2}`}>Frequently asked questions</h2>
          <dl className="mt-6 grid gap-x-12 md:grid-cols-2">
            {faqs.map((f) => (
              <div key={f.q} className="border-t border-foreground/15 py-5">
                <dt><h3 className="font-body text-lg font-semibold leading-snug tracking-tight text-foreground">{f.q}</h3></dt>
                <dd className="mt-2 leading-relaxed text-foreground/75">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <CiteBox />

        <section className={SECTION}>
          <div className="grid gap-8 md:grid-cols-2 md:gap-12">
            <div>
              <p className={LABEL}>Valuations</p>
              <h2 className={`mt-3 ${H2}`}>Request a valuation of a Texas cemetery plot</h2>
              <div className="mt-6 flex flex-wrap items-center gap-3"><Button asChild><Link to="/sell">Request a free valuation <ArrowRight className="ml-2 h-4 w-4" /></Link></Button><Button asChild variant="link" className="px-0"><a href="tel:+12142304740"><Phone className="mr-2 h-3.5 w-3.5" />(214) 230-4740</a></Button></div>
            </div>
            <ul className="divide-y divide-foreground/10 border-y border-foreground/25 text-base">
              {[
                ["/cemetery-plot-cost-texas", "How much does a cemetery plot cost in Texas?"],
                ["/what-is-my-cemetery-plot-worth-texas", "What is my cemetery plot worth?"],
                ["/cemetery-transfer-process-texas", "The Texas cemetery transfer process"],
                ["/cemeteries", "Texas cemetery directory"],
              ].map(([to, label]) => <li key={to}><Link to={to!} className="flex items-center justify-between gap-4 py-4 text-foreground/85 transition-colors hover:text-report-blue">{label}<ArrowRight className="h-4 w-4 shrink-0" /></Link></li>)}
            </ul>
          </div>
        </section>
      </article>
    </main>
    <Footer />
  </div>
);

export default TexasCemeteryPlotStatistics;
