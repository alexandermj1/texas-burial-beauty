import { sellerFilmsEnabled } from "@/config/classifiedContent";
import { useEffect, useMemo, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { useSearchParams } from "@/lib/router-compat";
import { forgetSellerHeadline, sellerHeadlines, sellerHeadlineTest, trackSellerHeadlineShown, type SellerHeadlineTest } from "@/components/seller/headlineTest";
import { feesTest, forgetSellPageTests, phoneLayoutTest, trackSellPageShown, type PageVersion } from "@/components/seller/pageTests";
import { splitStart, type Split } from "@/lib/splitTest";
import { useIsMobile } from "@/hooks/use-mobile";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, ArrowRight, Plus, Phone } from "lucide-react";
import MortuarySheetShowcase from "@/components/MortuarySheetShowcase";
import EmmaEditorialPassage from "@/components/guides/EmmaEditorialPassage";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import SellerQuoteForm from "@/components/SellerQuoteForm";
import ListingFeePromo, { tiers } from "@/components/ListingFeePromo";
import SellerBrokerValue from "@/components/SellerBrokerValue";
import SellerVsl from "@/components/SellerVsl";
import BayerTeamCard from "@/components/BayerTeamCard";
import MarketReportHomeSection from "@/components/MarketReportHomeSection";
import PressFeature from "@/components/PressFeature";
import { CEMETERY_EXCHANGE_ENDORSEMENT_URL } from "@/data/cemeteryExchangeRecommendation";
import { Button } from "@/components/ui/button";
import hibiscusCoral from "@/assets/flowers/hibiscus-coral.webp.asset.json";
import bananaLeaf from "@/assets/flowers/banana-leaf-clean.png.asset.json";
import plumeriaCluster from "@/assets/flowers/plumeria-cluster.webp.asset.json";
import palmFan from "@/assets/flowers/palm-fan-clean.png.asset.json";
import pinkBranch from "@/assets/flowers/pink-branch.png.asset.json";
import valuationImg from "@/assets/sell/valuation-t.png";
import keysImg from "@/assets/sell/keys-closing-t.png";
import paymentImg from "@/assets/sell/payment-envelope-t.png";
import sellerVslVideo from "@/assets/sell/tcb-seller-vsl-v5.mp4.asset.json";
import sellerVslCover from "@/assets/buy/buyer-film-cover-tudor-lawn.png.asset.json";

const sellerFilmCover = { src: sellerVslCover.url, alt: "A Tudor-style memorial park building behind a clipped hedge, a curving path and a wide lawn under a clear sky" };

const ownershipIntro = "Often people find that they are an owner, or part-owner, of a plot while going through the records of a recently deceased relative. Suddenly there’s the deed, and they realize there’s cemetery property and wonder what to do with it. If you don’t want to use that property, you may be looking to see if you can get some value from it. We help you work out the ownership, the cemetery’s requirements and your options for selling.";

const benefits = [
  { num: "01", kicker: "Three listing options", title: "Listing packages from $299.", desc: "Starter $299, Pro $399, Featured $499. One-time upfront listing fees. Your valuation is free." },
  { num: "02", kicker: "Free valuation", title: "An honest market price.", desc: "The deeds may still exist, the plots may still be there and unused. If you don’t want to use that property, we help you see what value you may be able to get from it.", review: true },
  { num: "03", kicker: "Done for you", title: "We handle every form.", desc: "Whether you sell to a relative, to a third party or through a broker, there’s a lot of paperwork to get through. We organize it with the cemetery.", review: true },
  { num: "04", kicker: "You decide", title: "Nothing happens without you.", desc: "List with us and stay in control. We negotiate on your behalf. You approve every offer." },
  { num: "05", kicker: "Texas reach", title: "A real buyer network.", desc: "Thousands of qualified buyers across Dallas, Houston, Austin and San Antonio." },
  { num: "06", kicker: "Patient selling", title: "Finding the right family.", desc: "We’ve seen terrific plots take a long time to sell, and plots that surprisingly sell quickly. We urge patience: a month is possible, but a sale can take over a year. There’s no promised deadline.", review: true },
];

const faqs = [
  { q: "What types of property can I sell?", a: "We help sell all types of cemetery property: single plots, side-by-side plots, family estates, crypts, mausoleum spaces, niches, and more." },
  { q: "How much does it cost to list?", a: "Starter is $299, Pro is $399, Featured is $499. Each is a one-time upfront listing fee. The seller’s 15% commission at closing is separate. Valuations remain free." },
  { q: "How do you determine the value of my property?", a: "We research recent sales of similar properties in the same cemetery, considering factors like location within the cemetery, property type, and current market demand." },
  { q: "What if I inherited property and don't have the deed?", a: "No problem. We can help you navigate the process of obtaining a replacement deed or the necessary documentation from the cemetery." },
  { q: "Do buyers have to pay all at once?", a: "No — we offer qualified buyers 0% interest financing, which widens the pool of families who can purchase your property. It makes no difference to you: you're still paid the full agreed amount upfront at closing, and we carry the payment plan." },
];

const SellProperty = () => {
  const isMobile = useIsMobile();
  // The headline wording is drawn per browser; the server and first paint hold the original, faded in once the draw is known.
  const hydrated = useHydrated();
  const [searchParams] = useSearchParams();
  const headlineTest = useMemo<SellerHeadlineTest>(
    () => (hydrated ? sellerHeadlineTest(searchParams.get("headline")) : { version: "A", measured: false }),
    [hydrated, searchParams],
  );
  const headline = sellerHeadlines[headlineTest.version];
  useEffect(() => {
    if (!hydrated) return;
    trackSellerHeadlineShown(headlineTest);
    return forgetSellerHeadline;
  }, [hydrated, headlineTest]);
  // Two more independent draws: where the form sits on a phone, and when listing fees are shown.
  const phoneLayout = useMemo<Split<PageVersion>>(() => (hydrated ? phoneLayoutTest(searchParams.get("phonelayout")) : splitStart("A")), [hydrated, searchParams]);
  const fees = useMemo<Split<PageVersion>>(() => (hydrated ? feesTest(searchParams.get("fees")) : splitStart("A")), [hydrated, searchParams]);
  useEffect(() => {
    if (!hydrated) return;
    trackSellPageShown("fees", fees);
    // The phone layout only differs on a phone, so only phone visits are counted.
    if (isMobile) trackSellPageShown("phone_layout", phoneLayout);
    return forgetSellPageTests;
  }, [hydrated, fees, phoneLayout, isMobile]);
  const formFirst = phoneLayout.version === "B";
  const later = formFirst ? " max-md:order-2" : "";
  return (
    <div className={`min-h-screen bg-[hsl(var(--sand-light))] flex flex-col [&>footer]:mt-auto${phoneLayout.version === "C" ? " max-md:pb-20" : ""}`}>
      <Seo
        title="Sell Your Cemetery Plot in Texas | Free Valuation"
        description="Sell a Texas cemetery plot, niche or crypt. Free valuation within 24 hours, listing packages from $299, and we handle the cemetery paperwork for you."
        path="/sell"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "Service",
            serviceType: "Cemetery Plot Resale",
            provider: { "@id": "https://texascemeterybrokers.com/#organization" },
            areaServed: "Texas, United States",
            offers: { "@type": "Offer", description: "One-time listing fees: Starter $299, Pro $399, Featured $499" },
          },
          ...(sellerFilmsEnabled() ? [{
            "@context": "https://schema.org",
            "@type": "VideoObject",
            name: "How Texas Cemetery Brokers sells your cemetery property",
            description: "An overview of our mortuary and cemetery coordination, advance paperwork, buyer inquiries and closing support for Texas cemetery property sellers.",
            thumbnailUrl: `https://texascemeterybrokers.com${sellerVslCover.url}`,
            contentUrl: `https://texascemeterybrokers.com${sellerVslVideo.url}`,
            uploadDate: "2026-11-10",
            duration: "PT2M39S",
            inLanguage: "en-US",
          }] : []),
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://texascemeterybrokers.com/" },
              { "@type": "ListItem", position: 2, name: "Sell Property", item: "https://texascemeterybrokers.com/sell" },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          },
        ]}
      />
      <Navbar forceScrolled />

      {/* ====================================================
          VOGUE-STYLE HERO — broken editorial masthead with the
          form embedded as the focal interactive element.
          No mirrored text blocks. Layered, asymmetric.
         ==================================================== */}
      <section className="relative pt-24 pb-12 md:pt-28 md:pb-28 overflow-hidden bg-[hsl(var(--sand-light))]">
        {/* Subtle botanicals far from text */}
        <motion.img src={bananaLeaf.url} alt="" aria-hidden
          initial={{ opacity: 0, x: -40, rotate: -20 }} animate={{ opacity: 0.1, x: 0, rotate: -14 }}
          transition={{ duration: 1.4, ease: "easeOut" }}
          className="hidden md:block absolute -left-60 top-40 w-[28rem] pointer-events-none select-none"
        />
        <motion.img src={palmFan.url} alt="" aria-hidden
          initial={{ opacity: 0, x: 40, rotate: 12 }} animate={{ opacity: 0.1, x: 0, rotate: 8 }}
          transition={{ duration: 1.4, ease: "easeOut" }}
          className="hidden lg:block absolute -right-44 bottom-10 w-[26rem] pointer-events-none select-none"
        />
        <motion.img src={hibiscusCoral.url} alt="" aria-hidden
          initial={{ opacity: 0, rotate: 18 }} animate={{ opacity: 0.85, rotate: 6 }}
          transition={{ duration: 1.2, delay: 0.4 }}
          className="hidden md:block absolute right-[6%] top-32 w-24 lg:w-28 pointer-events-none select-none drop-shadow-md"
        />
        <motion.img src={pinkBranch.url} alt="" aria-hidden
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 0.5, y: 0 }}
          transition={{ duration: 1.2, delay: 0.5 }}
          className="hidden md:block absolute left-[4%] bottom-20 w-28 lg:w-36 pointer-events-none select-none -rotate-6"
        />


        <div className="relative container mx-auto px-6">
          {/* --- BROKEN EDITORIAL GRID --- */}
          <div className="max-w-7xl mx-auto grid grid-cols-12 gap-x-6 gap-y-7 md:gap-y-10">
            {/* Centered headline — "right" sits visually between the two columns below */}
            <div className="col-span-12 text-left lg:text-center">
              <p className="text-[10px] tracking-[0.3em] uppercase font-bold text-accent mb-5"><span className="md:hidden">Texas Cemetery Brokers</span><span className="hidden md:inline">A guide for Texas families</span></p>
              <h1 className={`font-display text-foreground leading-[1.02] md:leading-[0.92] text-4xl min-[375px]:text-5xl md:text-[clamp(3rem,9vw,8.5rem)] transition-opacity duration-300 ${hydrated ? "opacity-100" : "opacity-0"}`}>
                <span className="block">{headline.first}{" "}</span>
                <span className="block">
                  {headline.before}<span className="italic font-medium text-primary">{headline.accent}</span>{headline.after}
                </span>
              </h1>
              <p data-simon-review className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-foreground/80 md:text-lg">
                We help you value and sell your Texas cemetery property. We find buyers, organize the paperwork and coordinate the sale with the cemetery. You approve every offer.
              </p>
              <div className={formFirst ? "hidden" : "mt-5 md:hidden"}>
                <Button asChild size="lg" className="min-h-12 rounded-full"><a href="#quote-form">Get my free valuation <ArrowRight /></a></Button>
                <p className="mt-3 text-xs text-muted-foreground">No obligation. Your valuation is free.</p>
              </div>
            </div>

            <div className={`col-span-12 mt-1 md:mt-2${later}`}>
              <PressFeature integrated />
            </div>

            {isMobile && sellerFilmsEnabled() && <div className={`col-span-12${later}`}><SellerVsl embedded cover={sellerFilmCover} posterTitle="How selling your cemetery plot works" /></div>}

            <section aria-labelledby="mobile-selling-steps" className={`col-span-12 border-t border-foreground/20 pt-7 md:hidden${later}`}>
              <div className="flex items-center justify-between gap-5">
                <h2 id="mobile-selling-steps" className="font-display text-3xl leading-tight">How selling<br /><em className="text-primary">with us works.</em></h2>
                <img src={valuationImg} alt="" aria-hidden width={1024} height={1024} className="h-24 w-24 shrink-0 object-contain" />
              </div>
              <ol className="mt-4 divide-y divide-foreground/15">
                {[
                  { title: "Start with a free valuation.", text: "Tell us about your property. We help you understand its value and your options." },
                  { title: "Choose a package. We find buyers.", text: "We market your property and negotiate on your behalf. You decide whether to accept an offer." },
                  { title: "We coordinate the transfer.", text: "We organize the paperwork with the cemetery. You receive your agreed proceeds at closing." },
                ].map((step, index) => <li key={step.title} className="grid grid-cols-[1.5rem_1fr] gap-3 py-4"><span className="font-display text-xl italic text-primary">{index + 1}</span><div><h3 className="text-base font-medium leading-snug">{step.title}</h3><p className="mt-1 text-sm leading-relaxed text-foreground/70">{step.text}</p></div></li>)}
              </ol>
            </section>

            {/* --- THE EMBEDDED FORM --- magazine page within the page */}
            <div className={`col-span-12 grid grid-cols-12 gap-x-6 gap-y-8 ${formFirst ? "max-md:order-1 md:mt-6" : "mt-6"}`}>
              {/* Section opener label — left margin */}
              <div className="hidden lg:block col-span-12 lg:col-span-3 lg:pt-2">
              <div className="flex items-center gap-4 mb-6">
                <span className="text-[10px] tracking-[0.35em] uppercase font-bold text-accent">N° 01</span>
                <span className="h-px flex-1 bg-foreground/25" />
              </div>
              <h3 className="font-display text-foreground leading-[0.95] tracking-tight text-[clamp(2.75rem,5.5vw,4.5rem)]">
                Start
                <span className="block italic font-light text-primary -mt-1">
                  here<span className="text-foreground not-italic font-normal">.</span>
                </span>
              </h3>
              <motion.div
                animate={{ x: [0, 10, 0], opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="flex items-center gap-3 mt-5 text-foreground/70"
                aria-hidden
              >
                <span className="h-px w-10 bg-foreground/50" />
                <ArrowRight className="w-5 h-5" />
              </motion.div>
              <p className="font-display italic text-xl md:text-2xl text-foreground/80 leading-snug mt-7 max-w-[26ch]">
                Your free valuation begins with a single field <span className="lg:hidden">below</span><span className="hidden lg:inline">to the right</span>.
              </p>
              <p className="text-[13px] text-foreground/65 mt-4 leading-relaxed max-w-[30ch]">
                One question at a time — no overwhelming forms. Reply in your inbox within 24 hours.
              </p>

              </div>

              {/* The form, embedded directly on the page — no card, no in-your-face panel */}
              <div className="col-span-12 lg:col-span-9 border-t border-foreground/20 pt-7 md:border-t-0 md:pt-0 lg:border-l lg:border-foreground/20 lg:pl-10 [&_#quote-form]:scroll-mt-24">
                <div className="mb-7 md:hidden">
                  <p className="mb-2 text-xs font-semibold text-accent">Your next step</p>
                  <h2 className="font-display text-3xl">Your free valuation.</h2>
                  <p className="mt-2 text-sm leading-relaxed text-foreground/70">Tell us what you own. We’ll reply with your valuation and listing options within 24 hours.</p>
                </div>
                {fees.version === "B" && (
                  <p className="mb-7 border-l-2 border-primary pl-4 text-sm leading-relaxed text-foreground/80">
                    Your valuation is free. You only choose a listing package if you decide to list.
                  </p>
                )}
                <SellerQuoteForm editorial />
              </div>
            </div>
            <details className={`col-span-12 border-y border-foreground/15 py-4${later}`}>
              <summary className="cursor-pointer font-display text-xl text-foreground">Inherited a plot or unsure about ownership?</summary>
              <p data-simon-review className="mt-4 text-sm leading-relaxed text-foreground/75">{ownershipIntro}</p>
            </details>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-(--breakpoint-2xl) px-6 pb-14 sm:pb-20 lg:px-10">
        <BayerTeamCard />
        <aside aria-label="The Cemetery Exchange endorsement" className="mt-8 rounded-2xl border border-foreground/20 bg-background p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Recommended by The Cemetery Exchange</p>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-foreground/80">
            The Cemetery Exchange recommends Texas Cemetery Brokers as a trusted cemetery broker for Texas families, highlighting our personal service and help with the paperwork.
          </p>
          <a href={CEMETERY_EXCHANGE_ENDORSEMENT_URL} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4">
            Read their endorsement of Texas Cemetery Brokers <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </a>
        </aside>
      </div>

      {!isMobile && <SellerVsl cover={sellerFilmCover} posterTitle="How selling your cemetery plot works" />}

      {/* Mobile: explain our work before showing the property sheet and package choices. */}
      <div className="flex flex-col">
        <div className="order-3 lg:order-2">
          {fees.version === "C" ? (
            <section id="listing-fees" className="border-y border-foreground/10 bg-[hsl(var(--warm-white))] py-10 md:py-12">
              <div className="container mx-auto px-6 text-center">
                <p className="font-display text-2xl md:text-3xl text-foreground">Listing from <span className="italic text-primary">{tiers[0]!.now}</span>.</p>
                <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-foreground/70">Your valuation is free and comes first. We send the full listing packages with it, and you only choose one if you decide to list.</p>
              </div>
            </section>
          ) : <ListingFeePromo compact />}
        </div>

        <div className="order-2 lg:order-1">
          <MortuarySheetShowcase />
        </div>

        <div className="order-1 lg:order-3">
          <SellerBrokerValue />
        </div>
      </div>

      <div className="bg-background pb-10 sm:pb-12">
        <MarketReportHomeSection intro={`We research the market to pursue the best prices for our customers and to bring more transparency to cemetery property pricing. Each year we publish that research, with comments from leading academics, freely available to every buyer and seller of cemetery property in Texas.`} />
      </div>

      {/* ============================================
          WHY SELLERS CHOOSE US — editorial index, matches palette
         ============================================ */}
      <section className="relative py-12 md:py-32 bg-[hsl(var(--warm-white))] overflow-hidden">
        <motion.img src={plumeriaCluster.url} alt="" aria-hidden
          initial={{ opacity: 0 }} whileInView={{ opacity: 0.18 }} viewport={{ once: true }} transition={{ duration: 1 }}
          className="hidden md:block absolute -right-20 top-10 w-64 pointer-events-none select-none rotate-12"
        />
        <div className="container mx-auto px-6">
          <div className="max-w-7xl mx-auto">
            {/* Section masthead */}
            <div className="border-b border-foreground/15 pb-4 mb-6 md:mb-16 flex items-end justify-between flex-wrap gap-4">
              <div>
                <p className="text-[10px] tracking-[0.3em] uppercase font-bold text-accent mb-3"><span className="md:hidden">What’s included</span><span className="hidden md:inline">The Index</span></p>
                <h2 className="font-display text-4xl md:text-6xl text-foreground tracking-tight leading-[1.02] max-w-2xl">
                  Why sellers <span className="italic text-primary">choose us.</span>
                </h2>
                <p data-simon-review className="mt-4 text-[15px] leading-relaxed text-foreground/75 md:hidden">We handle everything — the documents, the paperwork and the calls. We work with the cemetery and with mortuaries to get you the highest amount we can for your property. Every listing stays live until the property sells. Once you are listed, you can have peace of mind that we are working to sell your plot, and we will reach back out to you when it has sold.</p>
              </div>
              <p className="hidden md:block font-display italic text-foreground/60 max-w-sm text-base leading-relaxed">
                Six reasons owners hand us the deed and breathe out for the first time in months.
              </p>
            </div>

            {/* Editorial numbered list — two columns of meaty entries */}
            <div className="grid md:grid-cols-2 gap-x-12 lg:gap-x-20 gap-y-0">
              {benefits.map((b, i) => (
                <motion.article
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.5, delay: (i % 2) * 0.08 }}
                  className="group grid grid-cols-[auto_1fr] gap-x-4 md:gap-x-6 py-5 md:py-8 border-t border-foreground/15 first:border-t-0 md:[&:nth-child(2)]:border-t-0"
                >
                  <div className="font-display italic text-3xl md:text-6xl text-primary/80 leading-none group-hover:text-primary transition-colors">
                    {b.num}
                  </div>
                  <div>
                    <p data-simon-review={b.review || undefined} className="text-[10px] tracking-[0.3em] uppercase font-bold text-accent mb-2">{b.kicker}</p>
                    <h3 data-simon-review={b.review || undefined} className="font-display text-2xl md:text-3xl text-foreground tracking-tight leading-tight mb-3">
                      {b.title}
                    </h3>
                    <p data-simon-review={b.review || undefined} className="text-foreground/70 leading-relaxed text-[15px]">{b.desc}</p>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </div>
      </section>






      {/* FAQs — editorial accordion */}
      <div className="container mx-auto max-w-6xl px-6"><EmmaEditorialPassage topic="emotions" /></div>
      <FaqSection faqs={faqs} />

      {/* CTA */}
      <section className="py-20 bg-gradient-sage">
        <div className="container mx-auto px-6 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
            <motion.img src={keysImg} alt="" aria-hidden loading="lazy" width={1024} height={1024}
              initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}
              className="mx-auto mb-8 w-32 md:w-40 pointer-events-none select-none"
            />
            <h2 className="font-display text-3xl md:text-5xl text-foreground mb-4">Ready to sell your property?</h2>
            <p className="text-foreground/70 mb-8 text-lg font-light max-w-lg mx-auto">Get a free, no-obligation valuation today. We respond within 24 hours — and there's never any pressure.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById("quote-form");
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "center" });
                    const firstField = el.querySelector<HTMLElement>("input, select, textarea");
                    setTimeout(() => firstField?.focus({ preventScroll: true }), 600);
                  }
                }}
                className="inline-flex items-center gap-2 px-8 py-4 bg-primary text-primary-foreground font-medium rounded-full text-sm hover:opacity-90 transition-all shadow-soft"
              >
                Get a Free Valuation <ArrowRight className="w-4 h-4" />
              </button>
              <a href="mailto:info@texascemeterybrokers.com" className="inline-flex items-center gap-2 text-sm text-foreground hover:text-primary transition-colors underline underline-offset-4">
                <Mail className="w-4 h-4" /> Or email us instead
              </a>
            </div>
          </motion.div>
        </div>
      </section>


      <Footer />
      {phoneLayout.version === "C" && <PinnedBar />}
    </div>
  );
};

/** Phones only: a bar pinned to the bottom of the screen, tucked away while the form itself is on screen. */
const PinnedBar = () => {
  const [formOnScreen, setFormOnScreen] = useState(false);
  useEffect(() => {
    const form = document.getElementById("quote-form");
    if (!form || typeof IntersectionObserver === "undefined") return;
    const watch = new IntersectionObserver(([entry]) => setFormOnScreen(!!entry?.isIntersecting));
    watch.observe(form);
    return () => watch.disconnect();
  }, []);
  return (
    <div className={`fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-foreground/15 bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur transition-transform duration-300 md:hidden ${formOnScreen ? "translate-y-full" : "translate-y-0"}`} aria-hidden={formOnScreen}>
      <Button asChild size="lg" className="min-h-12 flex-1 rounded-full"><a href="#quote-form" tabIndex={formOnScreen ? -1 : 0}>Free valuation <ArrowRight /></a></Button>
      <Button asChild size="lg" variant="outline" className="min-h-12 rounded-full"><a href="tel:+12142304740" tabIndex={formOnScreen ? -1 : 0} aria-label="Call (214) 230-4740"><Phone /> Call</a></Button>
    </div>
  );
};

/* ============================================================
   BUYER FINANCING — editorial split. Seller paid in full upfront,
   buyer pays over time at 0%.
   ============================================================ */
const FinancingSection = () => (
  <section className="relative py-24 md:py-32 bg-[hsl(var(--warm-white))] overflow-hidden border-t border-foreground/10">
    <motion.img
      src={plumeriaCluster.url}
      alt=""
      aria-hidden
      initial={{ opacity: 0, rotate: -8 }}
      whileInView={{ opacity: 0.14, rotate: -14 }}
      viewport={{ once: true }}
      transition={{ duration: 1.2 }}
      className="hidden md:block absolute -left-24 bottom-0 w-72 pointer-events-none select-none"
    />
    <div className="relative container mx-auto px-6">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-x-12 gap-y-12 items-start">
        {/* Left — the story */}
        <div className="lg:col-span-6">
          <div className="flex items-center gap-4 mb-6">
            <span className="text-[10px] tracking-[0.35em] uppercase font-bold text-accent">N° 02</span>
            <span className="h-px w-16 bg-foreground/25" />
            <span className="text-[10px] tracking-[0.3em] uppercase font-bold text-foreground/55">Buyer financing</span>
          </div>
          <h2 className="font-display text-4xl md:text-6xl text-foreground tracking-tight leading-[1.02]">
            More buyers can say yes —
            <span className="block italic text-primary">you still get paid in full.</span>
          </h2>
          <p className="text-base md:text-lg text-foreground/80 leading-relaxed font-light mt-6 max-w-xl">
            Most families who need a plot need it suddenly, and not everyone has the full amount on hand that week. So we
            finance the purchase for them — at <span className="font-medium text-foreground">0% interest</span>, with no
            fees passed to you. They pay us over time. You are paid the agreed amount, in full, upfront at closing.
          </p>
          <p className="text-base text-foreground/70 leading-relaxed font-light mt-4 max-w-xl">
            It's the reason our properties reach a far wider pool of buyers than a private listing ever could — and why
            plots that sat unsold for months often move once financing is on the table.
          </p>

          <div className="mt-10 grid sm:grid-cols-2 gap-px bg-foreground/15 border-y border-foreground/15">
            {[
              { v: "0%", l: "Interest for buyers" },
              { v: "100%", l: "Paid to you upfront" },
            ].map((s) => (
              <div key={s.l} className="bg-[hsl(var(--warm-white))] px-5 py-6">
                <div className="font-display text-4xl italic text-primary">{s.v}</div>
                <div className="text-[10px] tracking-[0.3em] uppercase font-bold text-foreground/60 mt-1">{s.l}</div>
              </div>
            ))}
          </div>

          <motion.img src={paymentImg} alt="" aria-hidden loading="lazy" width={1024} height={1024}
            initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8 }}
            className="mt-10 w-40 md:w-52 pointer-events-none select-none"
          />
        </div>

        {/* Right — the three-beat flow */}
        <div className="lg:col-span-5 lg:col-start-8">
          <p className="text-[10px] tracking-[0.3em] uppercase font-bold text-accent mb-6">How it works</p>
          <ol className="relative border-l border-foreground/20 pl-8 space-y-9">
            {[
              {
                t: "A buyer chooses your plot.",
                d: "If they can't pay the full amount today, we offer them an interest-free payment plan on the spot.",
              },
              {
                t: "We carry the financing.",
                d: "The plan is between us and the buyer. You are not lending anything and you carry no risk.",
              },
              {
                t: "You are paid in full at closing.",
                d: "One payment, the agreed amount, upfront — regardless of how long the buyer takes to finish paying us.",
              },
            ].map((s, i) => (
              <motion.li
                key={i}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="relative"
              >
                <span className="absolute -left-[41px] top-1 w-4 h-4 rounded-full bg-[hsl(var(--warm-white))] border border-primary flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                </span>
                <h3 className="font-display text-xl md:text-2xl text-foreground tracking-tight leading-snug">{s.t}</h3>
                <p className="text-[15px] text-foreground/70 leading-relaxed mt-2">{s.d}</p>
              </motion.li>
            ))}
          </ol>
          <p className="font-display italic text-lg text-foreground/70 leading-snug mt-10 border-t border-foreground/15 pt-6">
            Financing is ours to carry — the sale is yours to keep.
          </p>
        </div>
      </div>
    </div>
  </section>
);


const FaqSection = ({ faqs }: { faqs: { q: string; a: string }[] }) => {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="py-24 sm:py-28 bg-[hsl(var(--sand-light))]">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-12 lg:gap-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-4"
          >
            <div className="lg:sticky lg:top-32">
              <p className="text-accent font-bold text-[10px] tracking-[0.3em] uppercase mb-4">
                Seller FAQ
              </p>
              <h2 className="font-display text-4xl md:text-5xl text-foreground leading-[1.05] tracking-tight">
                Questions, <span className="italic font-light text-foreground/60">answered.</span>
              </h2>
              <p className="text-sm text-foreground/70 leading-relaxed mt-5 max-w-sm">
                Everything you need to know before listing your Texas cemetery property. Still curious? Send us a note — we reply within 24 hours.
              </p>
            </div>
          </motion.div>

          <div className="lg:col-span-8 divide-y divide-foreground/15 border-t border-b border-foreground/15">
            {faqs.map((faq, i) => {
              const isOpen = open === i;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.4, delay: i * 0.05 }}
                >
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="w-full text-left py-7 flex items-start gap-6 group"
                  >
                    <span className="font-mono text-[11px] text-foreground/55 tabular-nums pt-1 shrink-0">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1 font-display text-lg sm:text-xl text-foreground leading-snug tracking-tight group-hover:text-primary transition-colors duration-300">
                      {faq.q}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 45 : 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="shrink-0 mt-1 w-8 h-8 rounded-full border border-foreground/25 flex items-center justify-center group-hover:border-primary group-hover:bg-primary/5 transition-colors duration-300"
                    >
                      <Plus className="w-3.5 h-3.5 text-foreground" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="pl-12 pr-14 pb-7 text-foreground/70 text-sm sm:text-base leading-relaxed">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default SellProperty;
