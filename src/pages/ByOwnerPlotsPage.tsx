import { ArrowRight, Phone } from "lucide-react";
import { Link } from "@/lib/router-compat";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { RegionalPress } from "@/components/PressFeature";
import CurrentListings, { usePageListings } from "@/components/listings/CurrentListings";
import GuideBuyerForm from "@/components/guides/GuideBuyerForm";
import GuideCemeteryGallery, { guideGalleryJsonLd } from "@/components/guides/GuideCemeteryGallery";
import MetroShortcuts from "@/components/MetroShortcuts";
import MarketReportHomeSection from "@/components/MarketReportHomeSection";
import BayerTeamCard from "@/components/BayerTeamCard";
import QuoteCompare from "@/components/buy/QuoteCompare";
import { BY_OWNER_PATH } from "@/lib/publicListings";
import { BLUEBONNET_HERO } from "@/data/bluebonnetPhotos";
import { SPARKMAN_HERO } from "@/data/sparkmanPhotos";
import { RESTHAVEN_HERO } from "@/data/resthavenPhotos";
import { AVERAGE_SPACES_OWNED, BROKER_SHARE, PRICE_AREAS, TEXAS, TRANSFER_FEES, resalePrice, usd } from "@/data/texasPlotStatistics";
import { STATIC_ROUTES } from "@/lib/routeMeta";

const SITE = "https://texascemeterybrokers.com";
const FULL = `${SITE}${BY_OWNER_PATH}`;
const WIDE = "mx-auto w-full max-w-[1440px] px-6 lg:px-10";
const link = "text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary";

const PRICE_ROWS = [{ name: "All of Texas", average: TEXAS.average, link: "/cemetery-plots-for-sale-texas" as string | undefined }, ...PRICE_AREAS.map(a => ({ name: a.name, average: a.average, link: a.link }))];
const texasResale = usd(resalePrice(TEXAS.average, BROKER_SHARE));

const REASONS = [
  { t: "The family moved away", d: "The spaces are in Texas and the family now lives, and plans to be buried, somewhere else." },
  { t: "Plans changed", d: "A choice made years ago, often for a casket burial, no longer matches what the family wants." },
  { t: "Unused family property", d: `Owners hold ${AVERAGE_SPACES_OWNED} spaces on average, and inherited groups often include spaces nobody will need.` },
];

const CHECKS = [
  { t: "The owner of record", d: "The name on the cemetery's file matches the person selling, or their heirs can show how it passed to them." },
  { t: "The exact location", d: "The garden, lot and space are confirmed on the cemetery's own map, and the space is unused." },
  { t: "What is included", d: "Whether the sale is the space alone or also covers items the owner prepaid, such as a vault or a marker." },
  { t: "The cemetery's rules and fees", d: "The transfer fee and the forms the cemetery requires, in writing, along with its later charges for a burial." },
  { t: "The recorded transfer", d: "The cemetery updates its record and issues the document showing the space is now in your name." },
];

export const BY_OWNER_FAQS = [
  { q: "Is it legal to buy a cemetery plot from a private owner in Texas?", a: "Yes. An owner holds the right to be buried in the space and can transfer it to someone else, subject to the cemetery's rules. The purchase is complete when the cemetery records you as the new owner." },
  { q: "How do I know the seller really owns the plot?", a: "The cemetery keeps the ownership record. Before any money changes hands, the seller's name and the space should be confirmed against it. We confirm that for each space we list. A photograph of a deed alone cannot show who owns the space today." },
  { q: "Are burial plots for sale by owner always cheaper?", a: `Usually, but not always. The 2026 Texas market report puts the average resale plot sold through a broker at ${texasResale}, against ${usd(TEXAS.average)} new from the cemetery. The gap differs by cemetery and section, so compare written quotes for the same space with every fee included.` },
  { q: "What does it cost to transfer a cemetery plot in Texas?", a: `Cemeteries charge a transfer fee for each space. Across the Texas cemeteries whose fee we have on record the average is ${usd(TRANSFER_FEES.average)}, and the highest is ${usd(TRANSFER_FEES.highest)}. We confirm the figure with the cemetery in writing before you commit.` },
  { q: "Am I buying from the cemetery?", a: "No. You are buying from the family that owns the space. The cemetery approves and records the transfer, then issues the ownership document in your name, and it looks after the space exactly as it would one it sold itself." },
  { q: "Do I deal with the owner directly?", a: "No. We handle contact with the owner, prepare the cemetery's paperwork and coordinate with the cemetery office. You choose the space and approve the price." },
  { q: "Can I buy a by-owner plot when a death has just happened?", a: "Yes. Tell us it is an immediate need and call (214) 230-4740. How quickly a transfer can be recorded depends on the cemetery office, so we check that with them first." },
  { q: "Can I pay for a by-owner plot over time?", a: "Often, when you are buying ahead of need. Where we can offer it, the price can be spread interest-free over up to 24 months, and the space transfers once the balance is settled." },
];

const meta = STATIC_ROUTES.find(r => r.path === BY_OWNER_PATH)!;

const jsonLd: Record<string, unknown>[] = [
  {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: "Cemetery plot brokerage",
    name: "Cemetery plots for sale by owner in Texas",
    description: meta.description,
    url: FULL,
    areaServed: { "@type": "State", name: "Texas" },
    provider: { "@type": "LocalBusiness", name: "Texas Cemetery Brokers", telephone: "+1-214-230-4740", email: "info@texascemeterybrokers.com", url: SITE, areaServed: "Texas" },
  },
  { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: BY_OWNER_FAQS.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Buy", item: `${SITE}/buy` },
      { "@type": "ListItem", position: 3, name: "Plots for sale by owner", item: FULL },
    ],
  },
  guideGalleryJsonLd(FULL, "Texas cemeteries where owners list spaces with us"),
];

const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">{children}</p>;
const H2 = ({ id, children }: { id?: string; children: React.ReactNode }) => <h2 id={id} className="font-display text-3xl leading-[1.08] tracking-tight text-foreground md:text-[2.6rem]">{children}</h2>;

const ByOwnerPlotsPage = () => {
  const listings = usePageListings();
  return (
    <div className="flex min-h-screen flex-col bg-background [&>footer]:mt-auto">
      <Seo title={meta.title} description={meta.description} path={BY_OWNER_PATH} type="article" jsonLd={jsonLd} />
      <Navbar forceScrolled />

      {/* Opening */}
      <section className="bg-[hsl(38_35%_95%)] pt-24 md:pt-28">
        <div className={`${WIDE} grid items-center gap-10 pb-10 lg:grid-cols-2 lg:gap-14 lg:pb-14`}>
          <div>
            <nav aria-label="Breadcrumb" className="mb-7 text-[11px] uppercase tracking-[0.18em] text-foreground/50">
              <Link to="/" className="hover:text-foreground">Home</Link><span className="mx-2">/</span>
              <Link to="/buy" className="hover:text-foreground">Buy</Link><span className="mx-2">/</span>
              <span className="text-foreground/80">Plots for sale by owner</span>
            </nav>
            <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">For sale by owner · Texas</p>
            <h1 className="font-display text-4xl leading-[1.06] tracking-tight text-foreground [text-wrap:balance] sm:text-5xl md:text-6xl">
              Cemetery plots for sale by owner in Texas
            </h1>
            <p className="mt-6 max-w-xl text-base font-light leading-relaxed text-foreground/75 md:text-[17px]">
              Many Texas families own burial plots, crypts and niches they no longer need. Texas Cemetery Brokers lists those by-owner spaces, confirms each one against the cemetery's records and coordinates the transfer into your name.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#buyer-inquiry" className="inline-flex items-center rounded-full bg-primary px-7 py-3.5 text-[15px] font-medium text-primary-foreground hover:opacity-90">See by-owner options</a>
              <a href="#prices" className="inline-flex items-center rounded-full border border-accent/50 px-7 py-3.5 text-[15px] font-medium text-accent hover:bg-accent/5">Compare the prices</a>
              <a href="tel:+12142304740" className="ml-1 inline-flex items-center gap-2 text-sm tracking-[0.12em] text-foreground/65 hover:text-foreground"><Phone className="h-4 w-4" />(214) 230-4740</a>
            </div>
            <dl className="mt-10 max-w-xl border-t border-foreground/10">
              {[
                ["The owner", "Matches the cemetery's record"],
                ["The space", "Located on the cemetery's map"],
                ["The fees", "In writing, from the cemetery"],
              ].map(([label, value]) => (
                <div key={label} className="flex items-baseline gap-6 border-b border-foreground/10 py-3.5">
                  <dt className="w-24 shrink-0 text-[10px] uppercase tracking-[0.22em] text-foreground/45 sm:w-32">{label}</dt>
                  <dd className="min-w-0 font-display text-lg text-foreground md:text-xl">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <figure className="relative m-0 overflow-hidden rounded-[28px] shadow-[0_30px_60px_-30px_hsl(var(--foreground)/0.45)] ring-1 ring-foreground/10 aspect-[4/3] lg:aspect-[5/6] xl:aspect-[6/6]">
            <img src={BLUEBONNET_HERO.src} alt={BLUEBONNET_HERO.alt} title="Cemetery plots for sale by owner in Texas" width={1280} height={1280} loading="eager" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-foreground/75 via-foreground/20 to-transparent" />
            <figcaption className="absolute bottom-6 left-6 right-6 text-background md:bottom-8 md:left-8">
              <p className="text-[10px] uppercase tracking-[0.32em] opacity-75">Colleyville · Dallas–Fort Worth</p>
              <p className="mt-2 font-display text-2xl leading-tight md:text-3xl">Bluebonnet Hills Memorial Park</p>
            </figcaption>
          </figure>
        </div>
      </section>

      <RegionalPress city="your area" className={`${WIDE} pb-2 pt-6`} />

      {/* The form comes early: on the city pages the earlier form brought more enquiries. */}
      <section aria-labelledby="by-owner-start" className={`${WIDE} pt-10 md:pt-14`}>
        <div id="buyer-inquiry" className="scroll-mt-24">
          <Eyebrow>Start here</Eyebrow>
          <H2 id="by-owner-start">See what owners have in your cemetery</H2>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-foreground/75 md:text-lg">
            A few short questions. We reply by email with the by-owner spaces that fit, the price and the cemetery's fees.
          </p>
          <div className="[&>section]:mb-0 [&>section]:mt-8">
            <GuideBuyerForm source="by_owner_wizard" inquiryChannel="texas_by_owner" />
          </div>
        </div>
      </section>

      <CurrentListings
        data={listings}
        showCemetery
        heading="Burial plots for sale by owner in Texas today"
        intro="A few of the spaces Texas families have listed with us right now, each with its cemetery, the garden or section it is in and its price."
        links={[
          { to: "/cemetery-plots-for-sale-dallas", label: "Cemetery plots for sale in Dallas–Fort Worth" },
          { to: "/cemetery-plots-for-sale-houston", label: "Cemetery plots for sale in Houston" },
          { to: "/cemetery-plots-for-sale-austin", label: "Cemetery plots for sale in Austin" },
          { to: "/cemetery-plots-for-sale-san-antonio", label: "Cemetery plots for sale in San Antonio" },
        ]}
        className={`${WIDE} pt-14 md:pt-20`}
      />

      {/* What it means */}
      <section aria-labelledby="by-owner-meaning" className={`${WIDE} grid gap-10 pt-16 md:pt-24 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16`}>
        <div>
          <Eyebrow>The basics</Eyebrow>
          <H2 id="by-owner-meaning">What does "for sale by owner" mean for a cemetery plot?</H2>
          <div className="mt-6 space-y-5 text-base leading-relaxed text-foreground/80 md:text-lg">
            <p>It means the seller is a family, not the cemetery. They bought the space earlier and hold the right to be buried there. Texas lets them transfer that right to someone else, under the cemetery's rules. The sale is complete when the cemetery records the new owner.</p>
            <p>The space, the garden and the cemetery's care are the same as for a plot bought at the cemetery office. What differs is who you buy from, and usually the price. An owner may also hold a space in a section the cemetery no longer sells itself, which matters if you want to be near family.</p>
            <p>How the recording works, step by step, is in <Link to="/cemetery-transfer-process-texas" className={link}>the Texas cemetery transfer process</Link>. Buying ahead of need is covered in <Link to="/preneed-cemetery-plots-texas" className={link}>pre-planning a cemetery plot in Texas</Link>.</p>
          </div>
          <h3 className="mt-10 font-display text-2xl text-foreground">Why owners sell</h3>
          <dl className="mt-4 border-t border-foreground/15">
            {REASONS.map(r => (
              <div key={r.t} className="grid gap-x-8 gap-y-1 border-b border-foreground/15 py-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
                <dt className="font-display text-lg text-foreground">{r.t}</dt>
                <dd className="text-base leading-relaxed text-foreground/75">{r.d}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="grid content-start gap-5">
          <figure className="m-0">
            <img src={SPARKMAN_HERO.src} alt={SPARKMAN_HERO.alt} width={1200} height={800} loading="lazy" decoding="async" className="aspect-[3/2] w-full rounded-2xl object-cover" />
            <figcaption className="mt-2.5 text-sm text-muted-foreground"><Link to="/cemeteries/sparkman-hillcrest-memorial-park" className="underline-offset-4 hover:underline">Sparkman-Hillcrest Memorial Park</Link>, Dallas</figcaption>
          </figure>
          <figure className="m-0">
            <img src={RESTHAVEN_HERO.src} alt={RESTHAVEN_HERO.alt} width={1200} height={800} loading="lazy" decoding="async" className="aspect-[3/2] w-full rounded-2xl object-cover" />
            <figcaption className="mt-2.5 text-sm text-muted-foreground"><Link to="/cemeteries/rest-haven-memorial-park" className="underline-offset-4 hover:underline">Rest Haven Memorial Park</Link>, Rockwall</figcaption>
          </figure>
        </div>
      </section>

      {/* Prices */}
      <section id="prices" aria-labelledby="by-owner-prices" className={`${WIDE} scroll-mt-24 grid gap-10 pt-16 md:pt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16`}>
        <div>
          <Eyebrow>Prices</Eyebrow>
          <H2 id="by-owner-prices">Are by-owner cemetery plots cheaper in Texas?</H2>
          <div className="mt-6 space-y-5 text-base leading-relaxed text-foreground/80 md:text-lg">
            <p>On average, yes. The 2026 Texas market report puts the average resale plot sold through a broker at <strong className="font-semibold text-foreground">{texasResale}</strong>, against <strong className="font-semibold text-foreground">{usd(TEXAS.average)}</strong> for a plot bought new from the cemetery. The gap differs by area and by cemetery, so compare figures for the exact space.</p>
            <p>The cemetery's transfer fee is extra. Across the Texas cemeteries whose fee we have on record the average is {usd(TRANSFER_FEES.average)} per space, and the highest is {usd(TRANSFER_FEES.highest)}. Fees cemetery by cemetery are in the <Link to="/cemetery-transfer-process-texas" className={link}>transfer fee directory</Link>, and the full picture of what a space costs is in the <Link to="/cemetery-plot-cost-texas" className={link}>Texas cemetery plot cost guide</Link>.</p>
          </div>
        </div>
        <div>
          <table className="w-full border-collapse text-left">
            <caption className="mb-3 text-left text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Average price of one space</caption>
            <thead>
              <tr className="border-y border-foreground/25 text-xs text-muted-foreground sm:text-sm">
                <th scope="col" className="py-3 pr-3 font-medium">Area</th>
                <th scope="col" className="py-3 pr-3 text-right font-medium">New from the cemetery</th>
                <th scope="col" className="py-3 text-right font-medium">Resale through a broker</th>
              </tr>
            </thead>
            <tbody>
              {PRICE_ROWS.map((row, i) => (
                <tr key={row.name} className={`border-b border-foreground/12 ${i === 0 ? "font-semibold" : ""}`}>
                  <th scope="row" className="py-3.5 pr-3 text-sm font-[inherit] text-foreground sm:text-base">{row.link ? <Link to={row.link} className="underline-offset-4 hover:underline">{row.name}</Link> : row.name}</th>
                  <td className="py-3.5 pr-3 text-right text-sm tabular-nums text-foreground/80 sm:text-base">{usd(row.average)}</td>
                  <td className="py-3.5 text-right font-display text-lg tabular-nums text-primary sm:text-xl">{usd(resalePrice(row.average, BROKER_SHARE))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Area averages from the <Link to="/texas-cemetery-plot-statistics" className={link}>2026 Texas cemetery plot market report</Link>. Averages, not quotes: a particular space can sit well above or below them.
          </p>
        </div>
      </section>

      {/* Five checks */}
      <section aria-labelledby="by-owner-checks" className={`${WIDE} pt-16 md:pt-24`}>
        <Eyebrow>Five checks</Eyebrow>
        <H2 id="by-owner-checks">What should be checked before you buy a plot from an owner?</H2>
        <p className="mt-5 max-w-3xl text-base leading-relaxed text-foreground/80 md:text-lg">
          Five things, and the cemetery can confirm every one. They apply to any by-owner purchase in Texas. Texas Cemetery Brokers completes them on each space before you are asked to pay.
        </p>
        <ol className="mt-8 grid gap-x-8 border-t border-foreground/20 sm:grid-cols-2 lg:grid-cols-5">
          {CHECKS.map((c, i) => (
            <li key={c.t} className="border-b border-foreground/15 py-6 lg:border-b-0">
              <p className="font-display text-3xl leading-none text-primary/40">0{i + 1}</p>
              <h3 className="mt-3 font-display text-xl leading-snug text-foreground">{c.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground/75">{c.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Compare two quotes */}
      <section id="compare" aria-labelledby="by-owner-compare" className={`${WIDE} scroll-mt-24 grid gap-10 pt-16 md:pt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16`}>
        <div>
          <Eyebrow>Resale cost calculator</Eyebrow>
          <H2 id="by-owner-compare">Compare a by-owner quote with the cemetery's</H2>
          <div className="mt-6 space-y-5 text-base leading-relaxed text-foreground/80 md:text-lg">
            <p>Use the same section, number of spaces and burial rights on both sides. Enter the total for all spaces on each line; if a fee is charged per space, multiply it first.</p>
            <p>Include the same services in both quotes and count each charge once. Opening and closing and the marker are charged by the cemetery whoever you buy the space from, so leave them out unless one quote includes them.</p>
          </div>
        </div>
        <QuoteCompare />
      </section>

      {/* Near you */}
      <section aria-labelledby="by-owner-near" className={`${WIDE} pt-16 md:pt-24`}>
        <Eyebrow>Near you</Eyebrow>
        <H2 id="by-owner-near">Cemetery plots for sale by owner near you</H2>
        <p className="mt-5 max-w-3xl text-base leading-relaxed text-foreground/80 md:text-lg">
          The directory covers 198 Texas cemeteries. Start with your area, or go straight to <Link to="/cemeteries" className={link}>the cemetery you have in mind</Link>. The statewide buyer's guide is <Link to="/cemetery-plots-for-sale-texas" className={link}>cemetery plots for sale in Texas</Link>.
        </p>
        <MetroShortcuts links="buy" className="mt-10" />
      </section>

      <div className={WIDE}>
        <GuideCemeteryGallery
          eyebrow="Where owners list with us"
          title="Cemeteries buyers ask us for most often"
          intro="If you are considering one of these memorial parks, we very likely know owners with spaces there. Each cemetery page covers its sections and gardens, the cemetery's transfer fee and its paperwork."
          footer={<>Not on this list? <Link to="/cemeteries" className={link}>Browse every Texas cemetery we serve</Link>, or <a href="#buyer-inquiry" className={link}>tell us the cemetery</a> and we will look for an owner there.</>}
        />
      </div>

      <div className="pt-6 md:pt-10"><MarketReportHomeSection intro="The prices on this page come from our annual report. See average and median prices by area, how resale prices compare with buying from a cemetery, and what economists say about rising burial costs." /></div>

      <div className={`${WIDE} pt-12 md:pt-16`}><BayerTeamCard /></div>

      {/* Questions, shown in full */}
      <section id="faq" aria-labelledby="by-owner-faq" className={`${WIDE} scroll-mt-24 pt-16 md:pt-24`}>
        <Eyebrow>Buying from an owner, in plain terms</Eyebrow>
        <H2 id="by-owner-faq">Questions about buying a burial plot by owner</H2>
        <dl className="mt-8 grid gap-x-14 border-t border-foreground/20 md:grid-cols-2">
          {BY_OWNER_FAQS.map(f => (
            <div key={f.q} className="border-b border-foreground/15 py-6">
              <dt><h3 className="font-display text-xl leading-snug text-foreground">{f.q}</h3></dt>
              <dd className="mt-2.5 text-base leading-relaxed text-foreground/75">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Close */}
      <section className={`${WIDE} pb-16 pt-16 md:pb-24 md:pt-20`}>
        <div className="flex flex-col justify-between gap-6 bg-primary p-8 text-primary-foreground md:flex-row md:items-center md:p-12">
          <div>
            <h2 className="font-display text-3xl leading-tight md:text-4xl">Ask for a resale quote</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/85 md:text-base">Tell us your preferred cemetery, how many spaces you want and when you need them. We send the plot price with the transfer fees alongside it.</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-5">
            <a href="#buyer-inquiry" className="inline-flex items-center gap-2 rounded-full bg-background px-6 py-3 text-sm font-medium text-foreground">Request plot options <ArrowRight className="h-4 w-4" /></a>
            <a href="tel:+12142304740" className="inline-flex items-center gap-2 text-sm text-primary-foreground/90 hover:text-primary-foreground"><Phone className="h-4 w-4" />(214) 230-4740</a>
          </div>
        </div>
        <p className="mt-8 max-w-4xl text-xs leading-relaxed text-muted-foreground">
          Updated January 2027 by Alexander M, Texas Cemetery Brokers. Prices are area averages, not quotes. Photographs show cemetery grounds, not a particular space for sale. Texas Cemetery Brokers is a resale brokerage, operated with Bayer Cemetery Brokers, and is not affiliated with the cemeteries named on this page. Owner looking to sell? See <Link to="/sell" className="underline underline-offset-4">selling a cemetery plot with us</Link>.
        </p>
      </section>

      <Footer />
    </div>
  );
};

export default ByOwnerPlotsPage;
