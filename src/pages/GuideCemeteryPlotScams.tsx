import { useEffect, useState } from "react";
import { Link } from "@/lib/router-compat";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import ScamGuideIntro from "@/components/scam-guide/ScamGuideIntro";
import {
  BUYING_STEPS,
  CHECKLIST,
  EXAMPLE_MONTHLY_FEE,
  EXAMPLE_YEARS,
  HELP,
  OWN_FEE_DISCLOSURE,
  PATTERNS,
  PAY_MODELS,
  SCAM_GUIDE_PATH,
  SCAM_GUIDE_SEO,
  SELLING_STEPS,
  SOURCES,
  TCE_PAGE,
  recurringListingCost,
} from "@/data/scamGuide";

const SITE = "https://texascemeterybrokers.com";
const FULL = `${SITE}${SCAM_GUIDE_PATH}`;

const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
);

const jsonLd: Record<string, unknown>[] = [
  {
    "@context": "https://schema.org", "@type": "Article",
    headline: SCAM_GUIDE_SEO.title,
    description: SCAM_GUIDE_SEO.description,
    mainEntityOfPage: FULL, url: FULL, inLanguage: "en-US",
    datePublished: "2026-12-01", dateModified: "2026-12-01",
    isAccessibleForFree: true,
    audience: { "@type": "PeopleAudience", suggestedMinAge: 60 },
    author: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    publisher: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE}/` },
    about: ["Cemetery plot scams", "Fake check scams", "Elder fraud prevention", "Selling a cemetery plot safely", "Listing fees"],
    citation: [SOURCES.aarpHelpline, SOURCES.texasChapter711, SOURCES.texasSb614, SOURCES.ftcReport, SOURCES.usFunerals, SOURCES.fca],
  },
  {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE}/guides` },
      { "@type": "ListItem", position: 3, name: "Cemetery Property Scam Warning", item: FULL },
    ],
  },
];

/** The guide itself. `embedded` drops the page chrome so the homepage can hold it as a compartment. */
export const ScamGuideBody = ({ embedded = false }: { embedded?: boolean }) => {
  const Main = embedded ? "div" : "main";
  const [large, setLarge] = useState(false);

  useEffect(() => {
    const done = () => document.body.classList.remove("sg-print-guide");
    window.addEventListener("afterprint", done);
    return () => { window.removeEventListener("afterprint", done); done(); };
  }, []);
  const printGuide = () => { document.body.classList.add("sg-print-guide"); window.print(); };

  return (
    <div data-large={large} className="sg-clean sg-guide">
      <div className="sg-bar sg-noprint">
        <div className="sg-wrap">
          <span className="sg-kicker">Consumer guide</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "calc(var(--u) * 0.6)" }}>
            <button type="button" onClick={() => setLarge(!large)} aria-pressed={large} className="sg-btn">{large ? "Standard text" : "Larger text"}</button>
            <button type="button" onClick={printGuide} className="sg-btn sg-btn-solid">Print this guide</button>
          </div>
        </div>
      </div>

      <Main>
        <ScamGuideIntro titleAs={embedded ? "h2" : "h1"} />

        <section className="sg-rule">
          <div className="sg-wrap sg-sec" style={{ gap: "calc(var(--u) * 1.3)" }}>
            <h2 className="sg-h2" style={{ fontSize: "clamp(calc(var(--u) * 1.6), 3.4vw, calc(var(--u) * 2.1))" }}>Why older owners are targeted</h2>
            <div className="sg-grid sg-soft" style={{ ["--min" as string]: "calc(var(--u) * 17)", gap: "calc(var(--u) * 1.2) clamp(calc(var(--u) * 1.5), 4vw, calc(var(--u) * 3))" }}>
              <p>Owners of unused cemetery property tend to have bought it decades ago. Many are recently widowed, moving closer to family, or settling an estate. The property is hard to value, the paperwork is unfamiliar, and the decision often comes at a difficult time.</p>
              <p>Buyers are exposed too. A family arranging a funeral has days, not weeks, and a plot advertised far below the cemetery’s price is hard to pass up. Both sides are easier to mislead when no one else is watching the transaction.</p>
            </div>
          </div>
        </section>

        <section id="patterns" className="sg-white">
          <div className="sg-wrap sg-sec">
            <div className="sg-head">
              <h2 className="sg-h2">Six scams and bad deals</h2>
              <p className="sg-soft">Some of these are crimes. Others are legal, but the terms work against the customer.</p>
            </div>
            <ol className="sg-patterns">
              {PATTERNS.map((p, i) => (
                <li key={p.title}>
                  <div><h3>{i + 1}. {p.title}</h3><span className="sg-label">{p.targets}</span></div>
                  <div><span className="sg-label">How it works</span><p className="sg-sm sg-soft">{p.how}</p></div>
                  <div><span className="sg-label sg-label-warn">Warning sign</span><p className="sg-sm sg-soft">{p.sign}</p></div>
                  <div><span className="sg-label sg-label-ink">What to do</span><p className="sg-sm">{p.todo}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="fees" className="sg-sand">
          <div className="sg-wrap sg-sec">
            <div className="sg-head">
              <h2 className="sg-h2">Ask how the company gets paid</h2>
              <p>There are three common arrangements. Pay particular attention to monthly or yearly charges that keep renewing while your plot sits unsold. A one-time listing fee is not, by itself, evidence of a scam; ask what it covers and get all fees in writing.</p>
            </div>
            <div className="sg-cards">
              {PAY_MODELS.map((m) => (
                <article key={m.name} className="sg-card">
                  <h3>{m.name}</h3>
                  <dl>
                    {[["Paid", m.paid], ["If it never sells", m.unsold], ["To leave", m.leave]].map(([label, text]) => (
                      <div key={label}><dt className="sg-label">{label}</dt><dd>{text}</dd></div>
                    ))}
                  </dl>
                  <p className="sg-ask">Ask: {m.ask}</p>
                </article>
              ))}
            </div>
            <div className="sg-grid sg-split">
              <div className="sg-stack">
                <h3 className="sg-h3">Why a listing can run for years</h3>
                <p className="sg-sm">There are far more plots for sale than buyers. One of the largest plot marketplaces showed more than 44,000 listings in October 2026 and roughly 8,100 plots sold through its site, according to <Out href={SOURCES.usFunerals}>us-funerals.com</Out>. Resale plots commonly go for half the cemetery’s price or less, and many never sell.</p>
                <p className="sg-sm">Be wary of anyone who promises a quick sale, or a price above what the cemetery itself charges.</p>
              </div>
              <div className="sg-stack">
                <h3 className="sg-h3">What a subscription adds up to</h3>
                <div className="sg-sums">
                  {EXAMPLE_YEARS.map((years) => (
                    <div key={years}><span>After {years} {years === 1 ? "year" : "years"}</span><strong>${recurringListingCost(EXAMPLE_MONTHLY_FEE, "month", years * 12).toLocaleString("en-US")}</strong></div>
                  ))}
                </div>
                <p className="sg-xs">An example at ${EXAMPLE_MONTHLY_FEE} a month. Ask the company for its own figures, and add any sign-up fee.</p>
              </div>
            </div>
            <p className="sg-sm" style={{ maxWidth: "calc(var(--u) * 46)" }}>Some listing services are honest, and a low flat fee can suit an owner who wants to handle the sale personally. Brokers paid on commission can behave badly too. Ask the same questions of all of them, us included.</p>
          </div>
        </section>

        <section className="sg-wrap sg-sec">
          <div className="sg-grid" style={{ ["--min" as string]: "calc(var(--u) * 20)" }}>
            <h2 className="sg-h2">Texas no longer registers cemetery brokers</h2>
            <div className="sg-stack sg-soft" style={{ gap: "calc(var(--u) * 1)" }}>
              <p>Texas once required cemetery brokers to register with the Texas Department of Banking. That requirement was <Out href={SOURCES.texasChapter711}>repealed on September 1, 2019</Out>. Today there is no state list to check a resale company against.</p>
              <p>State law still ties any resale to the cemetery’s own rules, which is why the cemetery office is the most reliable check a family has.</p>
              <p>That leaves reviews. A company with a Google Business Profile and a street address can be held to account in public. Many cemetery listing companies have neither, so an unhappy customer has no way to warn the next one.</p>
            </div>
          </div>
        </section>

        <section className="sg-rule">
          <div className="sg-wrap sg-sec" style={{ gap: "calc(var(--u) * 1.6)" }}>
            <div className="sg-head">
              <h2 className="sg-h2">How to sell or buy safely</h2>
              <p className="sg-soft">Done in this order, most of the schemes above have no opening.</p>
            </div>
            <div className="sg-grid">
              {([["If you are selling", SELLING_STEPS], ["If you are buying", BUYING_STEPS]] as const).map(([title, steps]) => (
                <div key={title} className="sg-stack">
                  <h3 className="sg-h3">{title}</h3>
                  <ol className="sg-rows sg-steps">{steps.map((text, i) => <li key={text}><span>{i + 1}</span><span>{text}</span></li>)}</ol>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="checklist" className="sg-white">
          <div className="sg-wrap sg-sec" style={{ gap: "calc(var(--u) * 1.4)" }}>
            <div className="sg-checkhead">
              <h2 className="sg-h2">Questions to ask before you pay</h2>
              <button type="button" onClick={printGuide} className="sg-btn sg-noprint">Print the checklist</button>
            </div>
            <ol className="sg-checks">
              {CHECKLIST.map((q) => <li key={q}><label><input type="checkbox" /><span>{q}</span></label></li>)}
            </ol>
            <p className="sg-soft" style={{ fontSize: "calc(var(--u) * 0.92)" }}>If a company will not answer these, do not use it.</p>
          </div>
        </section>

        <section id="help" className="sg-wrap sg-sec">
          <div className="sg-head">
            <h2 className="sg-h2">If you have already paid</h2>
            <p className="sg-soft">Call your bank first, then report it. A small loss is still worth reporting.</p>
          </div>
          <div className="sg-cards" style={{ ["--min" as string]: "calc(var(--u) * 19)" }}>
            <article className="sg-aarp">
              <div><h3>AARP Fraud Watch Network Helpline</h3><p className="sg-sm">Free, and open to everyone. Membership is not required. Monday to Friday, 8 a.m. to 8 p.m. Eastern.</p></div>
              <a href="tel:+18779083360">877-908-3360</a>
            </article>
            {HELP.map((h) => (
              <article key={h.name} className="sg-help">
                <h3>{h.name}</h3>
                <p className="sg-sm sg-soft">{h.text}</p>
                {"href" in h && <Out href={h.href}>{h.label}</Out>}
              </article>
            ))}
          </div>
        </section>

        <section id="share" className="sg-sand">
          <div className="sg-wrap sg-sec">
            <div className="sg-grid" style={{ ["--min" as string]: "calc(var(--u) * 20)" }}>
              <div className="sg-stack" style={{ gap: "calc(var(--u) * 0.9)" }}>
                <h2 className="sg-h2">Not sure about a message or an offer?</h2>
                <p>Call or email us before you reply or pay. We will tell you what we think, at no charge, whether or not you sell or buy through us.</p>
                <p className="sg-soft">To report a scam, or if you have lost money, contact the organisations listed here as well.</p>
              </div>
              <div className="sg-formbox">
                <ul className="sg-rows">
                  <li><strong>Texas Cemetery Brokers</strong><br /><a href="tel:+12142304740">(214) 230-4740</a> · <a href="mailto:info@texascemeterybrokers.com">info@texascemeterybrokers.com</a></li>
                  <li><strong>AARP Fraud Watch Network Helpline</strong><br /><a href="tel:+18779083360">877-908-3360</a>, free and open to everyone</li>
                  {HELP.filter((h) => "href" in h).map((h) => (
                    <li key={h.name}><strong>{h.name}</strong><br />{"href" in h && <Out href={h.href}>{h.label}</Out>}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="sg-wrap sg-sec">
          <div className="sg-grid sg-about">
            <div>
              <h2>Who wrote this</h2>
              <p>Texas Cemetery Brokers resells privately owned cemetery property in Texas. {OWN_FEE_DISCLOSURE}</p>
              <p>This guide is independent. It is not affiliated with or endorsed by AARP, the Federal Trade Commission or any agency named here, and it is not legal advice.</p>
            </div>
            <div>
              <h2>Use this guide</h2>
              <p>You may quote, link to, print or reprint this guide without charge. Please credit Texas Cemetery Brokers and link to this page. Senior centers, libraries, churches and funeral homes are welcome to hand out printed copies.</p>
              <p>Corrections: <a href="mailto:info@texascemeterybrokers.com">info@texascemeterybrokers.com</a></p>
            </div>
            <div>
              <h2>Sources</h2>
              <ul>
                <li><Out href={SOURCES.aarpHelpline}>AARP Fraud Watch Network Helpline</Out></li>
                <li><Out href={SOURCES.texasChapter711}>Texas Health and Safety Code, Chapter 711</Out></li>
                <li><Out href={SOURCES.texasSb614}>Texas S.B. 614 (2019), bill analysis</Out></li>
                <li><Out href={SOURCES.ftcReport}>Federal Trade Commission, ReportFraud</Out></li>
                <li>The Cemetery Exchange, Scam Alerts ({TCE_PAGE})</li>
                <li><Out href={SOURCES.usFunerals}>us-funerals.com, selling and buying a cemetery plot (2026)</Out></li>
                <li><Out href={SOURCES.fca}>Funeral Consumers Alliance, plot resales</Out></li>
              </ul>
              {!embedded && <p className="sg-noprint"><Link to="/guides">All our guides</Link></p>}
            </div>
          </div>
        </section>
      </Main>
    </div>
  );
};

const GuideCemeteryPlotScams = () => (
  <div className="flex min-h-screen flex-col [&>footer]:mt-auto">
    <Seo {...SCAM_GUIDE_SEO} path={SCAM_GUIDE_PATH} type="article" jsonLd={jsonLd} />
    <Navbar forceScrolled />
    <div className="pt-[4.75rem] md:pt-[4.25rem]"><ScamGuideBody /></div>
    <Footer />
  </div>
);

export default GuideCemeteryPlotScams;
