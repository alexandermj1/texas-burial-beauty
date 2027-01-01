import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/lib/router-compat";
import useEmblaCarousel from "embla-carousel-react";
import Navbar from "@/components/Navbar";
import Seo from "@/components/Seo";

// Botanical leaves used as editorial accents (same library as the cemetery directory)
const LEAF_MODULES = import.meta.glob("@/assets/leaves/*.png", {
  eager: true,
  import: "default",
}) as Record<string, string>;
const LEAVES = Object.values(LEAF_MODULES);

// Hand-drawn tropical botanicals — individually drawn, properly cropped
import hibiscusCoral from "@/assets/flowers/hibiscus-coral.webp.asset.json";
import plumeriaCluster from "@/assets/flowers/plumeria-cluster.webp.asset.json";
import leafVeined from "@/assets/flowers/leaf-veined.webp.asset.json";
import palmFan from "@/assets/flowers/palm-fan-clean.png.asset.json";
import bananaLeaf from "@/assets/flowers/banana-leaf-clean.png.asset.json";
import pinkBranch from "@/assets/flowers/pink-branch.png.asset.json";

// Six distinct botanicals — three flowering, three foliage.
// Each guide pairs ONE hero flower with ONE supporting leaf so nothing
// repeats inside a panel and foliage never sits on top of a flower head.
const FLORAL = {
  hibiscus: hibiscusCoral.url,
  plumeria: plumeriaCluster.url,
  pinkBranch: pinkBranch.url,
} as const;
const FOLIAGE = {
  veined: leafVeined.url,
  palm: palmFan.url,
  banana: bananaLeaf.url,
} as const;
// Background scatter on the page (kept large + sparse, all different species)
const SCATTER = [FOLIAGE.palm, FLORAL.pinkBranch, FOLIAGE.banana];


interface Guide {
  slug: string;
  issue: string;
  num: string;       // editorial issue number shown large on the panel

  kicker: string;
  title: string;
  titleAccent: string;
  dek: string;
  status: "live" | "coming-soon";
  meta: string;
  panel: string;
  panelInk: string;
  rule: string;
  hero: string;      // featured flower (large, bottom-right of panel)
  accent: string;    // single supporting leaf (small, top-left of panel)
}

export const guides: Guide[] = [
  {
    slug: "texas-cemetery-plot-statistics",
    issue: "Issue N°09", num: "09",
    kicker: "The Annual Report",
    title: "Texas Cemetery Plot Prices", titleAccent: "2026 Annual Report",
    dek: "Average plot prices in Houston, Dallas–Fort Worth, Austin and San Antonio, what plots resell for by sales channel, and what cemeteries charge to transfer them.",
    status: "live", meta: "Six charts · 4 min read",
    panel: "bg-[hsl(200_28%_34%)]", panelInk: "text-[hsl(40_30%_97%)]", rule: "bg-[hsl(40_45%_82%)]",
    hero: FLORAL.hibiscus, accent: FOLIAGE.palm,
  },
  {
    slug: "cemetery-plot-scams",
    issue: "Issue N°08", num: "08",
    kicker: "The Safety Edition",
    title: "Spot the Scam Before", titleAccent: "It Costs You",
    dek: "A consumer warning for older Texans and their families: six scams and bad deals, real examples from 2026, how companies are paid, and what to ask before you pay.",
    status: "live", meta: "Six scams · 8 min read",
    panel: "bg-primary", panelInk: "text-primary-foreground", rule: "bg-primary-foreground/40",
    hero: FLORAL.pinkBranch, accent: FOLIAGE.banana,
  },
  {
    slug: "guides/what-does-a-cemetery-broker-do",
    issue: "Issue N°07", num: "07",
    kicker: "The Brokerage Edition",
    title: "What Does a Cemetery Broker", titleAccent: "Actually Do?",
    dek: "The daily work behind a plot sale: finding buyers, checking ownership, organizing signatures and helping families make an informed decision.",
    status: "live", meta: "5 chapters · 6 min read",
    panel: "bg-primary", panelInk: "text-primary-foreground", rule: "bg-primary-foreground/40",
    hero: FLORAL.hibiscus, accent: FOLIAGE.palm,
  },
  {
    slug: "what-is-my-cemetery-plot-worth-texas",
    issue: "Issue N°06",
    num: "06",

    kicker: "The Valuation Edition",
    title: "What Is My Cemetery Plot",
    titleAccent: "Worth in Texas?",
    dek: "An instant resale estimate, what changes your plot’s value, and how to turn a range into a written broker valuation.",
    status: "live",
    meta: "Calculator · 6 min read",
    panel: "bg-primary",
    panelInk: "text-primary-foreground",
    rule: "bg-primary-foreground/40",
    hero: FLORAL.plumeria,
    accent: FOLIAGE.veined,
  },
  {
    slug: "guides/planning-a-funeral-in-texas",
    issue: "Start here",
    num: "00",

    kicker: "The Starting-Point Guide",
    title: "Planning a Funeral in",
    titleAccent: "Texas",
    dek: "Just lost someone and don't know what to do first? Your rights, real Dallas–Fort Worth prices, the exact words to use on the phone, and where families most often overspend.",
    status: "live",
    meta: "12 chapters · 14 min read",
    panel: "bg-[hsl(16_50%_58%)]",
    panelInk: "text-[hsl(40_30%_97%)]",
    rule: "bg-[hsl(40_45%_82%)]",
    hero: FLORAL.hibiscus,
    accent: FOLIAGE.veined,
  },
  {
    slug: "sell-cemetery-plot-texas",
    issue: "Issue N°01",
    num: "01",

    kicker: "The Seller's Edition",
    title: "How to Sell a Cemetery Plot in",
    titleAccent: "Texas",
    dek: "What your plot is really worth, the legal steps in Texas, and the most reliable way to turn unwanted plots, crypts and niches into cash.",
    status: "live",
    meta: "8 chapters · 9 min read",
    panel: "bg-[hsl(145_25%_36%)]",
    panelInk: "text-[hsl(40_30%_97%)]",
    rule: "bg-[hsl(40_45%_82%)]",
    hero: FLORAL.hibiscus,
    accent: FOLIAGE.banana,
  },
  {
    slug: "cemetery-plots-for-sale-texas",
    issue: "Issue N°02",
    num: "02",

    kicker: "The Buyer's Edition",
    title: "Cemetery Plots for Sale in",
    titleAccent: "Texas",
    dek: "Buy plots, niches and crypts across Texas for typically 30–50% below cemetery retail — verified resale inventory, in-person showings and 0% interest pre-need financing over 24 months.",
    status: "live",
    meta: "10 chapters · 8 min read",
    panel: "bg-[hsl(16_50%_58%)]",
    panelInk: "text-[hsl(40_30%_97%)]",
    rule: "bg-[hsl(40_45%_82%)]",
    hero: FLORAL.plumeria,
    accent: FOLIAGE.palm,
  },
  {
    slug: "cemetery-plots-for-sale-by-owner-texas",
    issue: "Issue N°11", num: "11",
    kicker: "The By-Owner Edition",
    title: "Cemetery Plots for Sale", titleAccent: "by Owner in Texas",
    dek: "What \"for sale by owner\" means for a burial plot, why families sell, average prices by area from our annual report, and the five things to check before you pay.",
    status: "live", meta: "Five checks · 7 min read",
    panel: "bg-primary", panelInk: "text-primary-foreground", rule: "bg-primary-foreground/40",
    hero: FLORAL.hibiscus, accent: FOLIAGE.veined,
  },
  {
    slug: "cemetery-plot-cost-texas",
    issue: "Issue N°03",
    num: "03",

    kicker: "The Pricing Edition",
    title: "How Much Does a Cemetery Plot",
    titleAccent: "Cost in Texas?",
    dek: "Plot prices city by city, the fees cemeteries add on top, what resale spaces really sell for, and exactly what a broker charges.",
    status: "live",
    meta: "6 chapters · 7 min read",
    panel: "bg-[hsl(28_22%_38%)]",
    panelInk: "text-[hsl(40_30%_97%)]",
    rule: "bg-[hsl(40_45%_82%)]",
    hero: FLORAL.pinkBranch,
    accent: FOLIAGE.veined,
  },
  {
    slug: "preneed-cemetery-plots-texas",
    issue: "Issue N°04",
    num: "04",

    kicker: "The Preneed Edition",
    title: "Preneed Cemetery Plots in",
    titleAccent: "Texas",
    dek: "Buying the space before it's needed — what preneed really means, why buying from an owner costs less than the cemetery's price list, and how to choose calmly instead of in the week of a funeral.",
    status: "live",
    meta: "9 chapters · 8 min read",
    panel: "bg-[hsl(200_28%_34%)]",
    panelInk: "text-[hsl(40_30%_97%)]",
    rule: "bg-[hsl(40_45%_82%)]",
    hero: FLORAL.plumeria,
    accent: FOLIAGE.banana,
  },
  {
    slug: "cemetery-transfer-process-texas",
    issue: "Issue N°05",
    num: "05",


    kicker: "The Transfer Edition",
    title: "The Cemetery",
    titleAccent: "Transfer Process",
    dek: "Who owns an inherited Texas cemetery plot, who must sign, and how spousal rights, heirs, cemetery records and transfer rules work together.",
    status: "live",
    meta: "8 chapters · 17 min read",
    panel: "bg-[hsl(28_22%_38%)]",
    panelInk: "text-[hsl(40_30%_97%)]",
    rule: "bg-[hsl(40_45%_82%)]",
    hero: FLORAL.pinkBranch,
    accent: FOLIAGE.veined,
  },
];

const Guides = () => {
  const [emblaRef, emblaApi] = useEmblaCarousel({ align: "center", loop: false, containScroll: "trimSnaps" });
  const [selected, setSelected] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      setSelected(emblaApi.selectedScrollSnap());
      setCanPrev(emblaApi.canScrollPrev());
      setCanNext(emblaApi.canScrollNext());
    };
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    onSelect();
  }, [emblaApi]);

  // Mouse wheel / trackpad navigates the carousel (since the page can't scroll vertically)
  useEffect(() => {
    if (!emblaApi) return;
    const node = emblaApi.rootNode();
    let cooldown = false;
    const handler = (e: WheelEvent) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 8) return;
      e.preventDefault();
      if (cooldown) return;
      cooldown = true;
      setTimeout(() => { cooldown = false; }, 420);
      if (delta > 0) emblaApi.scrollNext();
      else emblaApi.scrollPrev();
    };
    // Attach to window so the user doesn't have to hover the carousel exactly
    window.addEventListener("wheel", handler, { passive: false });
    return () => window.removeEventListener("wheel", handler);
  }, [emblaApi]);

  // Lock body scroll so the Guides hub fits exactly in the viewport
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  return (
    <div className="h-screen bg-[hsl(38_35%_95%)] flex flex-col relative overflow-hidden">
      <Seo
        title="Guides | Texas Cemetery Brokers — Buying, Selling & Transfer"
        description="Plain-English guides for Texas families on selling, buying, and transferring cemetery property — written by specialists who handle these transactions every day."
        path="/guides"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Texas Cemetery Brokers — How-To Guides",
            description: "Field guides for Texas families on selling, buying and transferring cemetery property.",
            url: "https://texascemeterybrokers.com/guides",
            inLanguage: "en-US",
            isPartOf: { "@type": "WebSite", name: "Texas Cemetery Brokers", url: "https://texascemeterybrokers.com/" },
            publisher: { "@type": "Organization", name: "Texas Cemetery Brokers", url: "https://texascemeterybrokers.com/" },
            hasPart: guides
              .filter((g) => g.status === "live")
              .map((g) => ({
                "@type": "Article",
                headline: `${g.title} ${g.titleAccent}`.trim(),
                description: g.dek,
                url: `https://texascemeterybrokers.com/${g.slug}`,
              })),
          },
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Texas Cemetery Brokers Guides",
            itemListOrder: "https://schema.org/ItemListOrderAscending",
            itemListElement: guides.map((g, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: `${g.title} ${g.titleAccent}`.trim(),
              url: g.status === "live"
                ? `https://texascemeterybrokers.com/${g.slug}`
                : "https://texascemeterybrokers.com/guides",
            })),
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://texascemeterybrokers.com/" },
              { "@type": "ListItem", position: 2, name: "Guides", item: "https://texascemeterybrokers.com/guides" },
            ],
          },
        ]}
      />
      <Navbar forceScrolled />

      {/* Editorial paper texture — soft dotted grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.4]"
        style={{
          backgroundImage:
            "radial-gradient(hsl(28 20% 70% / 0.35) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />

      {/* Scattered page accents — three different species, well spaced, never overlapping */}
      <img loading="lazy" decoding="async" src={SCATTER[0]} alt="" aria-hidden className="hidden md:block absolute -top-10 -left-20 w-56 opacity-50 rotate-[14deg] pointer-events-none select-none" />
      <img loading="lazy" decoding="async" src={SCATTER[1]} alt="" aria-hidden className="hidden md:block absolute top-40 -right-12 w-60 opacity-55 -rotate-[12deg] pointer-events-none select-none" />
      <img loading="lazy" decoding="async" src={SCATTER[2]} alt="" aria-hidden className="hidden lg:block absolute bottom-24 -left-16 w-64 opacity-45 -rotate-[8deg] pointer-events-none select-none" />

      <section className="relative flex-1 flex flex-col pt-[5.5rem] pb-2 overflow-hidden z-10 min-h-0">
        {/* Masthead */}
        <div className="container mx-auto px-6 max-w-[1600px] mb-1 md:mb-2 mt-1">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="flex items-end justify-between gap-6 border-b border-[hsl(28_20%_25%)]/15 pb-3"
          >
            <div>
              <p className="text-[10px] md:text-[11px] tracking-[0.42em] uppercase font-semibold text-[hsl(145_25%_36%)] mb-2">
                The Texas Cemetery Field Manual · Vol. 1
              </p>
              <h1 className="font-display text-[2.4rem] md:text-[3.5rem] lg:text-[4.25rem] xl:text-[4.75rem] text-[hsl(28_20%_15%)] leading-[0.95] tracking-tight">
                The <span className="italic text-[hsl(145_25%_36%)]">How-To</span> Guides
              </h1>
              <p className="mt-1.5 text-sm text-[hsl(28_20%_25%)]/75 font-light max-w-xl">
                Everything Texas families need to know about cemetery property — written by the specialists who do it every day.
              </p>
            </div>
            <p className="hidden lg:block text-xs tracking-[0.18em] uppercase text-[hsl(28_20%_25%)]/60 max-w-xs text-right">
              Eight complete editions · swipe through to read →
            </p>
          </motion.div>
        </div>

        {/* Carousel */}
        <div className="relative flex-1 flex items-stretch min-h-0 py-1">
          <div ref={emblaRef} className="overflow-hidden w-full h-full">
            <div className="flex h-full">
              {guides.map((g, i) => {
                const isLive = g.status === "live";
                const isActive = i === selected;

                const inner = (
                  <article
                    className={`group relative h-full w-full rounded-[1.25rem] overflow-hidden bg-[hsl(40_30%_97%)] border border-[hsl(28_20%_25%)]/10 transition-all duration-500 ${
                      isActive
                        ? "shadow-[0_30px_60px_-30px_hsl(28_20%_15%/0.35)] opacity-100"
                        : "shadow-[0_10px_30px_-20px_hsl(28_20%_15%/0.3)] opacity-60 scale-[0.96]"
                    }`}
                  >
                    <div className="grid grid-rows-[40%_60%] grid-cols-1 md:grid-rows-none md:grid-cols-[1.05fr_0.95fr] h-full">
                      {/* LEFT — editorial text panel */}
                      <div className="relative flex flex-col p-5 md:p-7 lg:p-8 order-2 md:order-1">

                        {/* Top meta line */}
                        <div className="flex items-center justify-between mb-5 md:mb-8">
                          <p className="text-[10px] tracking-[0.32em] uppercase font-semibold text-[hsl(28_20%_25%)]/65">
                            {g.issue}
                          </p>
                          <span
                            className={`inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.22em] font-bold px-2.5 py-1 rounded-full ${
                              isLive
                                ? "bg-[hsl(145_25%_36%)] text-[hsl(40_30%_97%)]"
                                : "bg-[hsl(28_20%_25%)]/8 text-[hsl(28_20%_25%)]/70 border border-[hsl(28_20%_25%)]/15"
                            }`}
                          >
                            {isLive && <span className="w-1 h-1 rounded-full bg-[hsl(40_30%_97%)] animate-pulse" />}
                            {isLive ? "Available" : "Soon"}
                          </span>
                        </div>

                        <p className="font-display italic text-[hsl(16_50%_45%)] text-base md:text-lg mb-2 md:mb-3">
                          {g.kicker}
                        </p>

                        <h2 className="font-display text-[1.5rem] md:text-[2rem] lg:text-[2.4rem] leading-[1.05] md:leading-[1] text-[hsl(28_20%_15%)] tracking-tight mb-3 md:mb-4">
                          {g.title}{" "}
                          <span className="italic">{g.titleAccent}</span>
                        </h2>

                        <div className={`w-12 h-px ${g.rule} mb-3 md:mb-4`} />

                        <p className="text-[hsl(28_20%_25%)]/75 text-[13px] md:text-[0.95rem] leading-relaxed font-light max-w-md mb-4 md:mb-6 line-clamp-3 md:line-clamp-none">
                          {g.dek}
                        </p>

                        <div className="mt-auto flex items-end justify-between gap-4 pt-3 md:pt-4 border-t border-[hsl(28_20%_25%)]/10">
                          <span className="text-[10px] tracking-[0.24em] uppercase text-[hsl(28_20%_25%)]/55 font-medium">
                            {g.meta}
                          </span>
                          {isLive ? (
                            <span className="inline-flex items-center gap-2 text-[hsl(145_25%_36%)] font-semibold text-sm tracking-wide group-hover:gap-3 transition-all">
                              Read the guide <ArrowUpRight className="w-4 h-4" />
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-2 text-[hsl(28_20%_25%)]/60 font-medium text-sm tracking-wide">
                              Notify me <ArrowRight className="w-4 h-4" />
                            </span>
                          )}
                        </div>
                      </div>

                      {/* RIGHT (mobile: TOP) — colour panel with botanical */}
                      <div className={`relative flex overflow-hidden order-1 md:order-2 ${g.panel}`}>
                        {/* Soft texture */}
                        <div
                          className="absolute inset-0 opacity-[0.08] mix-blend-overlay"
                          style={{
                            backgroundImage:
                              "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
                            backgroundSize: "48px 48px",
                          }}
                        />
                        {/* Hero flower — bottom-right of panel; placement tuned per breakpoint */}
                        <img loading="lazy" decoding="async"
                          src={g.hero}
                          alt=""
                          aria-hidden
                          className="absolute pointer-events-none select-none right-[-6%] bottom-[-30%] w-[44%] max-w-[200px] rotate-[-10deg] opacity-95 md:right-[-8%] md:bottom-[-10%] md:w-[70%] md:max-w-[420px] md:rotate-[-8deg]"
                          style={{ filter: "drop-shadow(0 10px 20px hsl(28 30% 10% / 0.18))" }}
                        />
                        {/* Supporting leaf — opposite corner, well clear of the hero */}
                        <img loading="lazy" decoding="async"
                          src={g.accent}
                          alt=""
                          aria-hidden
                          className="absolute pointer-events-none select-none left-[-4%] top-[-40%] w-[26%] max-w-[120px] rotate-[18deg] opacity-55 md:left-[-6%] md:top-[-8%] md:w-[38%] md:max-w-[200px] md:rotate-[22deg]"
                        />

                        {/* Issue number — editorial display */}
                        <div className={`relative z-10 flex flex-col justify-between p-4 md:p-7 lg:p-8 w-full ${g.panelInk}`}>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[10px] tracking-[0.32em] uppercase font-semibold opacity-80 truncate">
                              {g.kicker}
                            </p>
                            <p className="text-[10px] tracking-[0.32em] uppercase font-semibold opacity-80 shrink-0">
                              {String(i + 1).padStart(2, "0")} / {String(guides.length).padStart(2, "0")}
                            </p>
                          </div>
                          <div>
                            <p className="font-display italic text-sm md:text-base opacity-90 mb-1 md:mb-2">N°{g.num}</p>
                            <p className="font-display text-[3rem] md:text-[4rem] lg:text-[5.5rem] leading-[0.85] tracking-tighter">
                              {g.num}
                            </p>

                            <div className={`mt-2 md:mt-4 w-12 md:w-16 h-px ${g.rule} opacity-80`} />
                            <p className="mt-2 md:mt-3 text-[10px] md:text-[11px] tracking-[0.26em] md:tracking-[0.28em] uppercase opacity-85 font-semibold">
                              Texas Cemetery Brokers
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );

                return (
                  <div
                    key={g.slug}
                    className="flex-[0_0_98%] md:flex-[0_0_96%] lg:flex-[0_0_94%] xl:flex-[0_0_90%] min-w-0 px-2 md:px-4 h-full"
                  >
                    {isLive ? (
                      <Link to={`/${g.slug}`} className="block h-full">
                        {inner}
                      </Link>
                    ) : (
                      <Link to="/contact" className="block h-full">
                        {inner}
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Arrows */}
          <button
            onClick={() => emblaApi?.scrollPrev()}
            disabled={!canPrev}
            aria-label="Previous guide"
            className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 md:w-12 md:h-12 rounded-full bg-[hsl(40_30%_97%)] border border-[hsl(28_20%_25%)]/15 shadow-md flex items-center justify-center text-[hsl(28_20%_15%)] hover:bg-white hover:scale-105 transition-all disabled:opacity-25 disabled:hover:scale-100"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => emblaApi?.scrollNext()}
            disabled={!canNext}
            aria-label="Next guide"
            className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 md:w-12 md:h-12 rounded-full bg-[hsl(40_30%_97%)] border border-[hsl(28_20%_25%)]/15 shadow-md flex items-center justify-center text-[hsl(28_20%_15%)] hover:bg-white hover:scale-105 transition-all disabled:opacity-25 disabled:hover:scale-100"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Footer rail — dots + counter */}
        <div className="hidden md:flex container mx-auto px-6 items-center justify-between border-t border-[hsl(28_20%_25%)]/15 py-2.5 max-w-[1600px]">
          <p className="text-[10px] tracking-[0.32em] uppercase text-[hsl(28_20%_25%)]/65 font-semibold">
            {String(selected + 1).padStart(2, "0")} / {String(guides.length).padStart(2, "0")}
          </p>
          <div className="flex items-center gap-2">
            {guides.map((g, i) => (
              <button
                key={g.slug}
                onClick={() => emblaApi?.scrollTo(i)}
                aria-label={`Go to guide ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === selected
                    ? "w-10 bg-[hsl(145_25%_36%)]"
                    : "w-1.5 bg-[hsl(28_20%_25%)]/25 hover:bg-[hsl(28_20%_25%)]/45"
                }`}
              />
            ))}
          </div>
          <p className="text-[10px] tracking-[0.32em] uppercase text-[hsl(28_20%_25%)]/65 font-semibold hidden md:block">
            Swipe →
          </p>
        </div>
        {/* SEO content rail — keyword-rich internal links to high-intent pages */}
        <aside className="relative z-10 shrink-0 border-t border-[hsl(28_20%_25%)]/15 bg-[hsl(40_30%_97%)]/70 backdrop-blur-xs hidden md:block">
          <div className="container mx-auto px-6 max-w-[1600px] py-2 flex flex-col md:flex-row md:items-center gap-2 md:gap-6">
            <p className="text-[10px] tracking-[0.32em] uppercase font-semibold text-[hsl(145_25%_36%)] shrink-0">
              Popular in Texas
            </p>
            <nav aria-label="Popular Texas cemetery resources" className="flex flex-wrap gap-x-4 gap-y-1">
              {[
                { label: "Cemetery plots for sale in Dallas", to: "/cemeteries?region=Dallas" },
                { label: "Cemetery plots for sale in Houston", to: "/cemeteries?region=Houston" },
                { label: "Austin cemetery plots", to: "/cemeteries?region=Austin" },
                { label: "San Antonio cemetery plots", to: "/cemeteries?region=San+Antonio" },
                { label: "Cemetery plots for sale by owner", to: "/cemetery-plots-for-sale-by-owner-texas" },
                { label: "Cemetery property types", to: "/property-types" },
                { label: "Sell my cemetery plot in Texas", to: "/sell" },
                { label: "Free plot valuation", to: "/contact#sell-inquiry" },
                { label: "Browse Texas cemeteries", to: "/cemeteries" },
              ].map((r) => (
                <Link
                  key={r.to}
                  to={r.to}
                  className="text-[11px] text-[hsl(28_20%_25%)]/85 hover:text-[hsl(145_25%_36%)] underline-offset-4 hover:underline font-medium"
                >
                  {r.label}
                </Link>
              ))}
            </nav>
          </div>
        </aside>
      </section>
    </div>
  );
};

export default Guides;
