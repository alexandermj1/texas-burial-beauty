import { useState, useLayoutEffect, useEffect, useRef, Fragment } from "react";
import { BarChart3, CalendarCheck2, Menu, X, Trees, ShoppingBag, Tag, Handshake, Mail, Phone, ArrowRight, ArrowUpRight, BookOpen, Flower2, ShieldCheck } from "lucide-react";
import TrustedProvidersMenu from "@/components/TrustedProvidersMenu";
import cemeteryExchangeLogo from "@/assets/cemetery-exchange/round-logo-hq.png.asset.json";
import bayerLogo from "@/assets/bayer-logo-navy.png.asset.json";
import { CEMETERY_EXCHANGE_PATH } from "@/data/cemeteryExchangeRecommendation";
import { Link, useLocation } from "@/lib/router-compat";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import hibiscusLogo from "@/assets/flowers/hibiscus-logo.webp.asset.json";
import { SPARKMAN_HERO } from "@/data/sparkmanPhotos";
import hibiscusCoral from "@/assets/flowers/hibiscus-coral.webp.asset.json";
import plumeriaCluster from "@/assets/flowers/plumeria-cluster.webp.asset.json";
import pinkBlossom from "@/assets/flowers/pink-blossom.png.asset.json";

type MenuKey = "cemeteries" | "guides" | "trusted";

// Most-read guides, styled like the cards on /guides
const featuredGuides = [
  { to: "/cemetery-transfer-process-texas", num: "05", kicker: "The Transfer Edition", title: "The Cemetery", accent: "Transfer Process", meta: "8 chapters · 17 min read", panel: "bg-[hsl(200_28%_34%)]", ink: "text-[hsl(40_30%_97%)]", flower: plumeriaCluster.url },
  { to: "/sell-cemetery-plot-texas", num: "01", kicker: "The Seller's Edition", title: "How to Sell a", accent: "Cemetery Plot", meta: "9 min read", panel: "bg-[hsl(16_50%_45%)]", ink: "text-[hsl(40_30%_97%)]", flower: hibiscusCoral.url },
  { to: "/preneed-cemetery-plots-texas", num: "04", kicker: "The Preneed Edition", title: "Preneed Cemetery", accent: "Plots in Texas", meta: "9 chapters · 8 min read", panel: "bg-[hsl(28_22%_38%)]", ink: "text-[hsl(40_30%_97%)]", flower: pinkBlossom.url },
];

// The rest of the series, listed in the menu's contents rail
const otherGuides = [
  { to: "/guides/planning-a-funeral-in-texas", num: "00", title: "Planning a Funeral in Texas" },
  { to: "/cemetery-plots-for-sale-texas", num: "02", title: "Cemetery Plots for Sale" },
  { to: "/cemetery-plot-cost-texas", num: "03", title: "What a Plot Costs in Texas" },
  { to: "/cemetery-plots-for-sale-by-owner-texas", num: "11", title: "Plots for Sale by Owner" },
  { to: "/cemetery-plot-scams", num: "08", title: "Spotting Cemetery Plot Scams" },
  { to: "/texas-cemetery-plot-statistics", num: "09", title: "2026 Annual Report" },
  { to: "/property-types", num: "10", title: "Cemetery Property Types" },
];

// Guides reached from the phone menu, under its Guides item.
const guideChips = [
  { to: "/property-types", label: "Property types" },
  { to: "/cemetery-plots-for-sale-by-owner-texas", label: "Plots for sale by owner" },
  { to: "/cemetery-plot-cost-texas", label: "Plot costs" },
];

// How Buy and Sell stand out in the top menu: an underline bar, a soft pill, or bold with a divider.
const PRIMARY_NAV_STYLE = "divider" as "bar" | "pill" | "divider";
const MotionLink = motion.create(Link);

const Navbar = ({ forceScrolled = false, dark = false, warm = false, framed = false, editorial = false }: { forceScrolled?: boolean; dark?: boolean; warm?: boolean; framed?: boolean; editorial?: boolean }) => {
  const reduceMotion = useReducedMotion();
  const morph = { duration: reduceMotion || !editorial ? 0 : 1.6, ease: [0.65, 0, 0.35, 1] as [number, number, number, number] };
  const holdMs = editorial && !reduceMotion ? 620 : 0;
  const computeScrolled = () =>
    forceScrolled || (typeof window !== "undefined" && window.scrollY > 40);
  // Starts as the server drew it; the layout effect below reads the real scroll
  // position before the first paint.
  const [scrolled, setScrolled] = useState(!!forceScrolled);
  const [menuOpen, setMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const [lastMenu, setLastMenu] = useState<MenuKey>("cemeteries");
  const closeTimer = useRef<number | null>(null);
  const openNow = (k: MenuKey) => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setOpenMenu(k);
    setLastMenu(k);
  };
  const closeMenu = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    setOpenMenu(null);
  };
  const scheduleClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenMenu(null), 140);
  };
  const megaOpen = openMenu !== null;
  // The homepage bar stays in its solid shape until the drop-down has finished
  // closing, so the panel rolls away before the bar morphs back.
  const [megaHold, setMegaHold] = useState(false);
  const megaBar = megaOpen || megaHold;
  useEffect(() => {
    if (megaOpen) { setMegaHold(true); return; }
    const t = window.setTimeout(() => setMegaHold(false), holdMs);
    return () => window.clearTimeout(t);
  }, [megaOpen, holdMs]);
  const [panelHeights, setPanelHeights] = useState<Partial<Record<MenuKey, number>>>({});
  const panelRefs = useRef<Partial<Record<MenuKey, HTMLDivElement | null>>>({});
  useEffect(() => {
    if (typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const next: Partial<Record<MenuKey, number>> = {};
      (Object.keys(panelRefs.current) as MenuKey[]).forEach((k) => {
        const el = panelRefs.current[k];
        if (el) next[k] = el.offsetHeight;
      });
      setPanelHeights((prev) => (Object.keys(next).every((k) => prev[k as MenuKey] === next[k as MenuKey]) ? prev : next));
    };
    const ro = new ResizeObserver(measure);
    Object.values(panelRefs.current).forEach((el) => el && ro.observe(el));
    measure();
    return () => ro.disconnect();
  }, []);
  const location = useLocation();
  useEffect(() => { setOpenMenu(null); }, [location.pathname]);

  useLayoutEffect(() => {
    setMenuOpen(false);
    const onScroll = () => setScrolled(computeScrolled());
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forceScrolled, location.pathname]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (menuOpen) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  return undefined;
}, [menuOpen]);

  const links = [
    { to: "/buy", label: "Buy", desc: "Available listings", Icon: ShoppingBag },
    { to: "/sell", label: "Sell", desc: "List your plot", Icon: Tag },
    { to: "/cemeteries", label: "Cemeteries", desc: "Find a cemetery near you", Icon: Trees },
    { to: "/guides", label: "Guides", desc: "Plain-English help", Icon: BookOpen },
    { to: "/partners", label: "Partners", desc: "Funeral homes & agents", Icon: Handshake },
    { to: "/preneed-cemetery-plots-texas", label: "Pre-planning", desc: "Buy ahead, at today's price", Icon: CalendarCheck2 },
    { to: "/texas-cemetery-plot-statistics", label: "2026 Market Report", desc: "Texas plot prices, the annual report", Icon: BarChart3 },
    { to: CEMETERY_EXCHANGE_PATH, label: "Trusted", desc: "Our recommended providers", Icon: ShieldCheck },
  ];

  const desktopLinks = framed
    ? links.filter((link) => ["/buy", "/sell", "/cemeteries", "/guides", "/preneed-cemetery-plots-texas", "/texas-cemetery-plot-statistics", CEMETERY_EXCHANGE_PATH].includes(link.to))
    : links;

  // Local city landing pages — surfaced inside the existing "Cemeteries" item
  // so the top bar stays uncrowded.
  const cityLinks = [
    { to: "/cemetery-plots-for-sale-dallas", label: "Dallas–Fort Worth", detail: "North Texas" },
    { to: "/cemetery-plots-for-sale-houston", label: "Houston", detail: "Greater Houston" },
    { to: "/cemetery-plots-for-sale-austin", label: "Austin", detail: "Central Texas" },
    { to: "/cemetery-plots-for-sale-san-antonio", label: "San Antonio", detail: "South Texas" },
  ];
  const menuPhoto = SPARKMAN_HERO;


  // Framed pages overlay a transparent bar on the full-screen video until scroll.
  const inFrame = framed && !(scrolled || menuOpen || megaBar);
  const solid = scrolled || menuOpen || megaBar;
  const editorialTop = editorial && inFrame;

  // Dark "dossier" theme — ink/gold editorial pages
  const dkBar = solid
    ? "bg-[hsl(var(--ink-deep)/0.95)] backdrop-blur-lg border-b border-[hsl(var(--gold)/0.25)]"
    : "bg-transparent";
  const dkBrand = "text-[hsl(var(--parchment))]";
  const dkLink = (isActive: boolean) =>
    isActive
      ? "text-[hsl(var(--parchment))] font-medium"
      : "text-[hsl(var(--parchment)/0.65)] hover:text-[hsl(var(--gold))]";

  const trustedMenu = (mobile: boolean, className: string) => (
    <TrustedProvidersMenu key={location.pathname} mobile={mobile} className={className} onNavigate={() => setMenuOpen(false)} onOpen={closeMenu} />
  );

  return (
    <>
      {editorial && (
        // One solid sheet behind the bar while the drop-down opens over the
        // opening video, so the bar and panel read as a single surface.
        <div
          aria-hidden
          style={{ transitionDuration: megaBar ? "260ms" : "600ms" }}
          className={`pointer-events-none fixed inset-x-0 top-0 z-40 hidden h-[124px] bg-background transition-opacity ease-out motion-reduce:transition-none lg:block ${megaBar && !scrolled ? "opacity-100" : "opacity-0"}`}
        />
      )}
      <motion.nav
        layout={editorial && !reduceMotion}
        layoutRoot
        transition={{ layout: morph }}
        onMouseLeave={scheduleClose}
        onMouseEnter={() => { if (closeTimer.current) window.clearTimeout(closeTimer.current); }}
        className={`fixed z-50 ${editorial ? "transition-[background-color,backdrop-filter,box-shadow,border-color] duration-[1600ms] ease-[cubic-bezier(0.65,0,0.35,1)]" : "transition-[background-color,backdrop-filter,box-shadow,border-color,top,left,right] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"} motion-reduce:transition-none top-0 left-0 right-0 ${
          dark
            ? dkBar
            : solid
              ? `${editorial && megaBar && !menuOpen ? "bg-background" : "bg-background/95 backdrop-blur-lg"} ${megaBar && !menuOpen ? "" : "shadow-soft"} border-b ${editorial && megaBar && !menuOpen ? "border-transparent" : "border-border"}`
              : warm
                ? "bg-background/20 backdrop-blur-xs border-b border-foreground/5"
                : "bg-transparent"
        }`}
      >
        <motion.div layout={editorial && !reduceMotion} transition={{ layout: morph }} className={`${editorialTop ? "w-full px-5 sm:px-8 lg:px-12 xl:px-16" : inFrame ? "w-full px-5 sm:px-8 lg:px-12 xl:px-16" : "container mx-auto px-6"} py-4 ${editorialTop ? "flex items-center justify-between gap-2 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-y-5 lg:py-6" : "flex items-center justify-between gap-4"}`}>
          <AnimatePresence mode="popLayout" initial={false}>
            {editorialTop && <motion.span key="region" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={morph} className="hidden text-[10px] font-medium uppercase tracking-[0.16em] text-primary-foreground/90 lg:block">All of Texas</motion.span>}
          </AnimatePresence>
          <MotionLink layout={editorial && !reduceMotion ? "position" : false} transition={{ layout: morph }} to="/" className="flex items-center gap-2 whitespace-nowrap shrink-0">
            <span className="relative grid h-8 w-8 shrink-0 place-items-center" aria-hidden>
              <Flower2 className={`h-6 w-6 ${dark ? "text-[hsl(var(--gold))]" : solid || warm ? "text-primary" : "text-primary-foreground"}`} />
              <img src={hibiscusLogo.url} alt="" width={32} height={32} className="absolute inset-0 h-8 w-8 object-contain" onError={(event) => { event.currentTarget.style.display = "none"; }} />
            </span>
            <span className={`font-display ${editorialTop ? "text-[13px] min-[375px]:text-base" : "text-lg"} sm:text-2xl md:text-base lg:text-2xl transition-[color,font-size] ${editorial ? "duration-[1600ms]" : "duration-700"} motion-reduce:transition-none ${dark ? dkBrand : solid || warm ? "text-foreground" : "text-primary-foreground"}`}>
              Texas Cemetery Brokers
            </span>
          </MotionLink>
          <AnimatePresence mode="popLayout" initial={false}>
            {editorialTop && <motion.a key="mobile-call" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={morph} href="tel:+12142304740" aria-label="Call (214) 230-4740" className="text-[10px] uppercase tracking-[0.12em] text-primary-foreground lg:hidden">Call</motion.a>}

            {editorialTop && <motion.a key="desktop-call" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={morph} href="tel:+12142304740" className="hidden justify-self-end text-xs tracking-[0.12em] text-primary-foreground lg:block">(214) 230-4740</motion.a>}
          </AnimatePresence>
          <motion.div layout={editorial && !reduceMotion ? "position" : false} transition={{ layout: morph }} className={`${editorialTop ? "hidden lg:flex lg:col-span-3 lg:row-start-2 justify-center gap-7" : framed ? "hidden lg:flex gap-3 xl:gap-5" : "hidden md:flex gap-2.5 lg:gap-5 xl:gap-7"} items-center`}>
            {desktopLinks.map(link => {
              const isActive = location.pathname === link.to;
              const primary = link.to === "/buy" || link.to === "/sell";
              const onLight = !dark && (solid || warm);
              const primaryCls = !primary ? "" : PRIMARY_NAV_STYLE === "bar"
                ? "relative font-semibold after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:rounded-full after:bg-current"
                : PRIMARY_NAV_STYLE === "pill"
                  ? `rounded-full px-3.5 py-1.5 font-semibold ${onLight ? "bg-foreground/[0.07] hover:bg-foreground/[0.12]" : "bg-primary-foreground/15 hover:bg-primary-foreground/25"}`
                  : "font-semibold";
              const cls = `whitespace-nowrap text-sm transition-colors ${editorial ? "duration-[900ms] ease-[cubic-bezier(0.65,0,0.35,1)]" : "duration-300"} ${primaryCls} ${link.to === "/partners" ? "hidden min-[1500px]:inline" : ""} ${
                dark
                  ? dkLink(isActive || primary)
                  : isActive || primary
                    ? solid || warm ? "text-foreground font-medium" : "text-primary-foreground font-medium"
                    : solid || warm ? "text-foreground/65 hover:text-foreground" : "text-primary-foreground/70 hover:text-primary-foreground"
              }`;
              const key: MenuKey | null = link.to === "/cemeteries" ? "cemeteries" : link.to === "/guides" ? "guides" : link.to === CEMETERY_EXCHANGE_PATH ? "trusted" : null;

              if (!key) {
                return (
                  <Fragment key={link.to}>
                    <MotionLink layout={editorial && !reduceMotion ? "position" : false} transition={{ layout: morph }} to={link.to} className={cls}>
                      {link.label}
                    </MotionLink>
                    {!editorialTop && PRIMARY_NAV_STYLE === "divider" && link.to === "/sell" && (
                      <motion.span aria-hidden initial={editorial && !reduceMotion ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={morph} className={`h-5 w-px ${onLight ? "bg-foreground/25" : "bg-primary-foreground/35"}`} />
                    )}
                  </Fragment>
                );
              }
              const isOpen = openMenu === key;
              return (
                <motion.div layout={editorial && !reduceMotion ? "position" : false} transition={{ layout: morph }} key={link.to} className="py-2 -my-2" onMouseEnter={() => openNow(key)} onFocus={() => openNow(key)}>
                  <Link to={link.to} aria-expanded={isOpen} className={`${cls} inline-flex items-center gap-1.5`}>
                    {link.label}
                    <span className="relative inline-flex items-center justify-center w-4 h-4">
                      <span className={`absolute inset-0 rounded-full border border-current transition-all duration-300 ${isOpen ? "opacity-60 scale-110" : "opacity-25"}`} />
                      <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 overflow-visible">
                        <path d="M2.5 4.5 L6 8 L9.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"
                          className={`origin-center transition-transform duration-500 ease-out ${isOpen ? "rotate-180 -translate-y-px" : ""}`} />
                      </svg>
                    </span>
                  </Link>
                </motion.div>
              );
            })}


            <motion.a
              layout={editorial && !reduceMotion ? "position" : false}
              initial={false}
              animate={{ opacity: editorialTop ? 0 : 1 }}
              transition={morph}
              href="tel:+12142304740"
              aria-label="Call (214) 230-4740"
              className={`${editorialTop ? "hidden" : "inline-flex"} shrink-0 items-center gap-1.5 px-3 py-2 lg:px-4 text-sm font-medium transition-all ${
                dark
                    ? "rounded-full bg-[hsl(var(--gold))] text-[hsl(var(--ink))] hover:bg-[hsl(var(--parchment))]"
                    : solid || warm
                      ? "rounded-full bg-primary text-primary-foreground hover:opacity-90"
                      : "rounded-full bg-primary-foreground/10 text-primary-foreground border border-primary-foreground/30 hover:bg-primary-foreground/20 backdrop-blur-xs"
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span className="hidden whitespace-nowrap xl:inline">(214) 230-4740</span>
            </motion.a>
          </motion.div>

          <motion.button
            layout={editorial && !reduceMotion ? "position" : false}
            transition={{ layout: morph }}
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            className={`${framed ? "lg:hidden" : "md:hidden"} ${editorialTop ? "order-first h-7 w-7 shrink-0 border-0 rounded-none" : "w-11 h-11 rounded-full border"} inline-flex items-center justify-center transition-[color,background-color,border-color,border-radius,width,height] ${editorial ? "duration-[1600ms]" : "duration-700"} motion-reduce:transition-none ${
              dark
                ? "text-[hsl(var(--parchment))] border-[hsl(var(--gold)/0.4)] hover:bg-[hsl(var(--gold)/0.12)]"
                : (solid || warm)
                  ? "text-foreground border-border hover:bg-muted"
                  : "text-primary-foreground border-primary-foreground/30 hover:bg-primary-foreground/10"
            }`}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </motion.button>
        </motion.div>
        {/* Shared mega-panel — Cemeteries and Guides slide between each other */}
        <motion.div
          layout={editorial && !reduceMotion ? "position" : false}
          transition={{ layout: morph }}
          aria-hidden={!megaOpen}
          className={`hidden ${framed ? "lg:block" : "md:block"} absolute left-0 right-0 top-full z-50 ${megaOpen ? "" : "pointer-events-none"}`}
        >
        <div
          style={editorial ? { transitionDuration: reduceMotion ? "0ms" : megaOpen ? "900ms" : "600ms", transitionDelay: megaOpen && !scrolled && !reduceMotion ? "380ms" : "0ms" } : undefined}
          className={`origin-top motion-reduce:transition-none ${
            editorial
              ? `transition-[clip-path,visibility] ease-[cubic-bezier(0.65,0,0.35,1)] ${megaOpen ? "visible [clip-path:inset(0_0_-48px_0)]" : "invisible [clip-path:inset(0_0_100%_0)]"}`
              : `transition-[opacity,transform,filter,visibility] duration-[520ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${megaOpen ? "opacity-100 visible translate-y-0 scale-100 blur-0" : "opacity-0 invisible -translate-y-2 scale-[0.985] blur-[3px]"}`
          }`}
        >
          <div className={`relative w-full overflow-hidden ${editorial ? "border-b" : "border-y"} shadow-hover ${dark ? "border-[hsl(var(--gold)/0.25)] bg-[hsl(var(--ink-deep))]" : "border-border bg-background"}`}>
            <div
              className="relative transition-[height] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none"
              style={{ height: panelHeights[openMenu ?? lastMenu], transitionDuration: reduceMotion ? "0ms" : "500ms" }}
            >
              {(["cemeteries", "guides", "trusted"] as MenuKey[]).map((k) => {
                const shown = (openMenu ?? lastMenu) === k;
                const offset = shown ? "translate-x-0 opacity-100" : k === "cemeteries" ? "-translate-x-12 opacity-0 pointer-events-none" : "translate-x-12 opacity-0 pointer-events-none";
                const reveal = (i: number) => ({
                  className: `transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${shown && megaOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1.5"}`,
                  style: { transitionDelay: shown && megaOpen ? `${(editorial ? (scrolled ? 260 : 640) : 90) + i * 50}ms` : "0ms" },
                });
                return (
                  <div key={k} ref={(el) => { panelRefs.current[k] = el; }} inert={!shown} className={`${shown ? "relative" : "absolute inset-x-0 top-0"} transition-[opacity,transform] duration-[480ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${offset}`}>
                    {k === "trusted" ? (
                      <div aria-label="Trusted providers" className="container mx-auto grid grid-cols-[12rem_minmax(0,1fr)] gap-6 px-6 py-4">
                        <aside className={`border-l pl-5 ${dark ? "border-[hsl(var(--gold)/0.25)] text-[hsl(var(--parchment))]" : "border-border text-foreground"}`}>
                          <p className="text-[10px] font-medium uppercase tracking-[0.3em] opacity-75">Trusted providers</p>
                          <p className="mt-2 font-display text-xl leading-tight">People we recommend</p>
                        </aside>
                        <div className="grid grid-cols-3 gap-7">
                          {[
                            { title: "The Cemetery Exchange", description: "For families who prefer a classified listing service.", to: CEMETERY_EXCHANGE_PATH, logo: cemeteryExchangeLogo.url },
                            { title: "Bayer Cemetery Brokers", description: "Our partner brokerage · Established 1996", to: "https://bayercemeterybrokers.com/", logo: bayerLogo.url },
                            { title: "Our partnership", description: "Meet Bayer and our industry partners.", to: "/partners", logo: bayerLogo.url },
                          ].map((provider, i) => {
                            const content = <><span className="flex min-h-10 items-center gap-3"><img src={provider.logo} alt="" className="h-10 w-10 shrink-0 object-contain" /><span className="min-w-0 flex-1 font-display text-xl leading-tight">{provider.title}</span><ArrowUpRight className="h-4 w-4 shrink-0 transition-transform group-hover/provider:-translate-y-0.5 group-hover/provider:translate-x-0.5" /></span><span className="mt-2 block text-xs leading-5 opacity-80">{provider.description}</span></>;
                            const itemClass = `group/provider block h-full border-t pt-2 transition-colors ${dark ? "border-[hsl(var(--gold)/0.25)] text-[hsl(var(--parchment))] hover:text-[hsl(var(--gold))]" : "border-border text-foreground hover:text-primary"}`;
                            return <div key={provider.to} {...reveal(i)}>{provider.to.startsWith("https:") ? <a href={provider.to} target="_blank" rel="noopener noreferrer" onClick={closeMenu} className={itemClass}>{content}</a> : <Link to={provider.to} onClick={closeMenu} className={itemClass}>{content}</Link>}</div>;
                          })}
                        </div>
                      </div>
                    ) : k === "cemeteries" ? (
                      <div className="container mx-auto grid grid-cols-[minmax(0,1fr)_minmax(0,3fr)] items-center gap-8 px-6 py-5">
                        {menuPhoto && (
                          <figure className="min-w-0">
                            <img src={menuPhoto.src} alt={menuPhoto.alt} loading="lazy" className="h-40 w-full rounded-md object-cover" />
                            <figcaption className={`mt-3 font-display text-sm italic ${dark ? "text-[hsl(var(--parchment)/0.8)]" : "text-foreground/70"}`}>
                              Sparkman-Hillcrest Memorial Park · Dallas
                            </figcaption>
                          </figure>
                        )}
                        <div className="grid grid-cols-2 gap-x-10">
                          <p className={`col-span-2 mb-1 text-[10px] uppercase tracking-[0.28em] font-medium ${dark ? "text-[hsl(var(--gold))]" : "text-muted-foreground"}`}>Explore by region</p>
                          {cityLinks.map((c, i) => (
                            <div key={c.to} {...reveal(i)}>
                              <Link to={c.to} onClick={closeMenu} className={`group/i flex min-h-20 min-w-0 items-center gap-4 border-b py-4 transition-colors ${dark ? "border-[hsl(var(--gold)/0.25)] text-[hsl(var(--parchment))] hover:text-[hsl(var(--gold))]" : "border-border text-foreground hover:text-primary"}`}>
                                <span className={`self-start pt-1 text-xs ${dark ? "text-[hsl(var(--gold))]" : "text-muted-foreground"}`}>0{i + 1}</span>
                                <span className="min-w-0 flex-1">
                                  <span className="block font-display text-2xl leading-tight">{c.label}</span>
                                  <span className={`mt-1 block text-xs ${dark ? "text-[hsl(var(--parchment))]" : "text-muted-foreground"}`}>{c.detail}</span>
                                </span>
                                <ArrowRight className="h-5 w-5 shrink-0 transition-transform duration-300 group-hover/i:translate-x-1" />
                              </Link>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="relative container mx-auto flex h-full flex-col px-6 py-5">
                        <div className="relative flex flex-1 items-stretch gap-7">
                          {/* Contents rail — the rest of the series, set like a magazine index */}
                          <aside className={`flex w-56 shrink-0 flex-col justify-between border-l py-0.5 pl-5 ${dark ? "border-[hsl(var(--gold)/0.25)]" : "border-border"}`}>
                            <div>
                              <p className={`text-[10px] uppercase tracking-[0.3em] font-medium ${dark ? "text-[hsl(var(--gold))]" : "text-muted-foreground"}`}>
                                Also in the series
                              </p>
                              <ul className="mt-1.5">
                                {otherGuides.map((g, i) => (
                                  <li key={g.to} {...reveal(i + 3)}>
                                    <Link
                                      to={g.to}
                                      onClick={closeMenu}
                                      className={`group/s flex items-baseline gap-2.5 border-t py-[7px] transition-colors ${
                                        dark
                                          ? "border-[hsl(var(--gold)/0.2)] text-[hsl(var(--parchment))] hover:text-[hsl(var(--gold))]"
                                          : "border-border/70 text-foreground/80 hover:text-primary"
                                      }`}
                                    >
                                      <span className="font-display text-[11px] italic leading-none opacity-55">N°{g.num}</span>
                                      <span className="font-display text-[14px] leading-snug">{g.title}</span>
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <Link
                              to="/guides"
                              onClick={closeMenu}
                              className={`group/a mt-3 inline-flex items-center gap-2 font-display text-sm italic transition-colors ${
                                dark ? "text-[hsl(var(--parchment))] hover:text-[hsl(var(--gold))]" : "text-foreground/70 hover:text-primary"
                              }`}
                            >
                              All seven guides <ArrowRight className="h-4 w-4 transition-transform group-hover/a:translate-x-1" />
                            </Link>
                          </aside>
                          <div className="grid flex-1 grid-cols-3 gap-4">
                            {featuredGuides.map((g, i) => (
                              <div key={g.to} {...reveal(i)}>
                                <Link to={g.to} onClick={closeMenu} className={`group/g relative flex h-full min-h-[13rem] flex-col justify-between overflow-hidden rounded-2xl p-6 ${g.panel} ${g.ink} transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1`}>
                                  <div
                                    aria-hidden
                                    className="absolute inset-0 opacity-[0.10] mix-blend-overlay"
                                    style={{
                                      backgroundImage:
                                        "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
                                      backgroundSize: "44px 44px",
                                    }}
                                  />
                                  <img src={g.flower} alt="" aria-hidden className="pointer-events-none absolute -bottom-8 -right-8 h-36 w-36 object-contain opacity-70 transition-transform duration-700 ease-out group-hover/g:scale-110 group-hover/g:-rotate-6" />
                                  <div className="relative flex items-start justify-between">
                                    <span className="text-[10px] uppercase tracking-[0.22em] opacity-90">{g.kicker}</span>
                                    <span className="font-display text-3xl leading-none opacity-45">{g.num}</span>
                                  </div>
                                  <div className="relative max-w-[68%]">
                                    <p className="font-display text-[1.45rem] leading-[1.12]">{g.title} <span className="italic">{g.accent}</span></p>
                                    <p className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium opacity-90">{g.meta} <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover/g:translate-x-0.5 group-hover/g:-translate-y-0.5" /></p>
                                  </div>
                                </Link>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        </motion.div>
      </motion.nav>

      {/* Mobile menu panel — rendered outside nav to avoid stacking issues */}
      {menuOpen && (
        <div
          className={`${framed ? "lg:hidden" : "md:hidden"} fixed inset-x-0 top-[68px] bottom-0 z-40 overflow-y-auto animate-fade-in ${dark ? "bg-[hsl(var(--ink))]" : "bg-background"}`}
        >
          <div className="relative px-6 pt-6 pb-10 flex flex-col gap-6 min-h-full">
            <p className={`text-[11px] uppercase tracking-[0.18em] font-medium ${dark ? "text-[hsl(var(--gold))]" : "text-muted-foreground"}`}>
              Menu
            </p>

            <ul className="flex flex-col gap-2">
              {links.map(link => {
                const active = location.pathname === link.to;
                const Icon = link.Icon;
                if (link.to === CEMETERY_EXCHANGE_PATH) {
                  return <li key={link.to}>{trustedMenu(true, "h-14 w-full justify-start rounded-md border border-border bg-card px-4 text-base text-foreground")}</li>;
                }
                return (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      onClick={() => setMenuOpen(false)}
                      className={`group flex items-center gap-4 rounded-2xl border px-4 py-3.5 transition-all ${
                        dark
                          ? active
                            ? "border-[hsl(var(--gold)/0.5)] bg-[hsl(var(--gold)/0.12)]"
                            : "border-[hsl(var(--gold)/0.2)] bg-[hsl(var(--ink-deep)/0.6)] hover:border-[hsl(var(--gold)/0.45)] active:scale-[0.98]"
                          : active
                            ? "border-primary/30 bg-primary/5 shadow-xs"
                            : "border-border/60 bg-card/40 hover:border-primary/20 hover:bg-primary/5 active:scale-[0.98]"
                      }`}
                    >
                      <span
                        className={`flex items-center justify-center w-10 h-10 rounded-xl shrink-0 transition-colors ${
                          dark
                            ? active
                              ? "bg-[hsl(var(--gold))] text-[hsl(var(--ink))]"
                              : "bg-[hsl(var(--ink-deep))] text-[hsl(var(--parchment))] group-hover:bg-[hsl(var(--gold))] group-hover:text-[hsl(var(--ink))]"
                            : active
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-foreground group-hover:bg-primary group-hover:text-primary-foreground"
                        }`}
                      >
                        <Icon className="w-5 h-5" strokeWidth={1.75} />
                      </span>
                      <span className="flex flex-col flex-1 min-w-0">
                        <span className={`text-base leading-tight ${dark ? "text-[hsl(var(--parchment))]" : "text-foreground"} ${active ? "font-semibold" : "font-medium"}`}>
                          {link.label}
                        </span>
                        <span className={`text-xs mt-0.5 truncate ${dark ? "text-[hsl(var(--parchment)/0.55)]" : "text-muted-foreground"}`}>
                          {link.desc}
                        </span>
                      </span>
                      <ArrowRight className={`w-4 h-4 group-hover:translate-x-0.5 transition-all shrink-0 ${dark ? "text-[hsl(var(--parchment)/0.5)] group-hover:text-[hsl(var(--gold))]" : "text-muted-foreground/60 group-hover:text-primary"}`} />
                    </Link>
                    {(link.to === "/cemeteries" || link.to === "/guides") && (
                      <div className={`mt-2 ml-3 pl-4 border-l flex flex-wrap gap-2 ${dark ? "border-[hsl(var(--gold)/0.25)]" : "border-border/60"}`}>
                        {(link.to === "/guides" ? guideChips : cityLinks).map(c => (
                          <Link
                            key={c.to}
                            to={c.to}
                            onClick={() => setMenuOpen(false)}
                            className={`px-3 py-1.5 rounded-full border text-xs active:scale-95 transition-all ${
                              dark
                                ? "border-[hsl(var(--gold)/0.3)] bg-[hsl(var(--ink-deep)/0.6)] text-[hsl(var(--parchment)/0.8)]"
                                : "border-border/70 bg-card/50 text-foreground/75"
                            }`}
                          >
                            {c.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>


            <div className={`mt-auto pt-6 border-t flex flex-col gap-3 ${dark ? "border-[hsl(var(--gold)/0.25)]" : "border-border/60"}`}>
              <Link
                to="/contact"
                onClick={() => setMenuOpen(false)}
                className={`flex items-center justify-center gap-2 rounded-full px-6 py-3.5 font-medium shadow-soft hover:shadow-hover transition-shadow ${
                  dark ? "bg-[hsl(var(--gold))] text-[hsl(var(--ink))]" : "bg-primary text-primary-foreground"
                }`}
              >
                <Mail className="w-4 h-4" />
                Get in touch
              </Link>
              <a
                href="tel:+12142304740"
                className={`flex items-center justify-center gap-2 rounded-full border px-6 py-3 text-sm transition-colors ${
                  dark
                    ? "border-[hsl(var(--gold)/0.4)] text-[hsl(var(--parchment))] hover:bg-[hsl(var(--gold)/0.12)]"
                    : "border-border text-foreground hover:bg-muted"
                }`}
              >
                <Phone className="w-4 h-4" />
                Call (214) 230-4740
              </a>
              <p className={`text-center text-[11px] mt-2 ${dark ? "text-[hsl(var(--parchment)/0.5)]" : "text-muted-foreground"}`}>
                Texas Cemetery Brokers
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
