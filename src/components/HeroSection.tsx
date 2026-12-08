import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import heroVideo from "@/assets/hero-trees-v6.mp4.asset.json";
import { Button } from "@/components/ui/button";
import { selectHomeHeroVariant, type HomeHeroVariant } from "@/lib/homeHeroVariant";

const TYPED_PHRASES = [
  "made simple.",
  "made personal.",
  "made affordable.",
  "for you.",
  "for your family.",
];

const useTypewriter = (phrases: string[], active: boolean) => {
  const [text, setText] = useState(phrases[0]);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!active) return;
    const current = phrases[phraseIdx];
    if (!deleting && text === current) {
      const timeout = window.setTimeout(() => setDeleting(true), 2500);
      return () => window.clearTimeout(timeout);
    }
    if (deleting && text === "") {
      setDeleting(false);
      setPhraseIdx((index) => (index + 1) % phrases.length);
      return;
    }
    const timeout = window.setTimeout(() => {
      setText((previous) =>
        deleting ? current.slice(0, previous.length - 1) : current.slice(0, previous.length + 1),
      );
    }, deleting ? 80 : 120);
    return () => window.clearTimeout(timeout);
  }, [active, deleting, phraseIdx, phrases, text]);

  return text;
};

const HeroSection = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const variantChosen = useRef(false);
  const [variant, setVariant] = useState<HomeHeroVariant>("classic");
  const reduceMotion = useReducedMotion();
  const typed = useTypewriter(TYPED_PHRASES, !reduceMotion);

  useEffect(() => {
    if (variantChosen.current) return;
    variantChosen.current = true;
    try {
      setVariant(selectHomeHeroVariant(window.localStorage));
    } catch {
      setVariant("classic");
    }
  }, []);

  // iOS/Safari can refuse the initial autoplay (low power mode, first paint race)
  // and then paints its native play button. Keep retrying, and resume on any
  // user interaction or when the tab becomes visible again.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const tryPlay = () => {
      const p = el.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    };

    tryPlay();
    let ticks = 0;
    const iv = window.setInterval(() => {
      ticks += 1;
      if (el.paused) tryPlay();
      if (ticks > 12 || !el.paused) window.clearInterval(iv);
    }, 250);
    el.addEventListener("loadeddata", tryPlay);
    el.addEventListener("canplay", tryPlay);
    el.addEventListener("pause", tryPlay);
    document.addEventListener("visibilitychange", tryPlay);
    window.addEventListener("touchstart", tryPlay, { passive: true });
    window.addEventListener("pointerdown", tryPlay);
    window.addEventListener("scroll", tryPlay, { passive: true });

    return () => {
      clearInterval(iv);
      el.removeEventListener("loadeddata", tryPlay);
      el.removeEventListener("canplay", tryPlay);
      el.removeEventListener("pause", tryPlay);
      document.removeEventListener("visibilitychange", tryPlay);
      window.removeEventListener("touchstart", tryPlay);
      window.removeEventListener("pointerdown", tryPlay);
      window.removeEventListener("scroll", tryPlay);
    };
  }, []);

  const reveal = (delay: number, distance = 20) => ({
    initial: reduceMotion ? false : { opacity: 0, y: distance },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay: reduceMotion ? 0 : delay, ease: [0.25, 0.46, 0.45, 0.94] as const },
  });

  return (
    <section
      className="relative flex min-h-[100svh] flex-col overflow-hidden"
      role="banner"
      aria-labelledby="home-hero-heading"
      data-home-design={variant}
    >
      <video
        ref={videoRef}
        src={heroVideo.url}
        autoPlay
        muted
        loop
        playsInline
        controls={false}
        disablePictureInPicture
        disableRemotePlayback
        preload="auto"
        {...({
          "webkit-playsinline": "true",
          "x5-playsinline": "true",
          fetchpriority: "high",
        } as Record<string, string>)}
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover pointer-events-none [&::-webkit-media-controls]:hidden [&::-webkit-media-controls-start-playback-button]:hidden [&::-webkit-media-controls-play-button]:hidden"
      />

      <div className="absolute inset-0 bg-foreground/15 pointer-events-none" />
      <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-foreground/65 via-foreground/30 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-full bg-gradient-to-t from-foreground/90 via-foreground/45 to-transparent pointer-events-none lg:h-[78%] lg:from-foreground/85 lg:via-foreground/40" />

      <div className="relative z-10 mt-auto grid w-full items-end gap-7 px-5 pb-6 pt-28 sm:px-8 sm:pb-8 sm:pt-32 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.75fr)] lg:items-center lg:gap-12 lg:px-12 lg:pb-10 xl:gap-20 xl:px-16 xl:pb-12">
        <div className="min-w-0">
          <motion.h1
            id="home-hero-heading"
            {...reveal(0.35, 26)}
            className="font-display text-[3.125rem] font-normal leading-[1.02] tracking-normal text-primary-foreground drop-shadow-2xl sm:text-6xl md:text-7xl lg:text-[5rem] xl:text-[5.25rem]"
          >
            <span className="block lg:whitespace-nowrap">Cemetery property,</span>
            <span className="block">
              <span className="italic font-light">
                {typed}
                <span
                  className={`ml-1 inline-block h-[0.85em] w-[0.05em] bg-primary-foreground/80 align-baseline ${reduceMotion ? "hidden" : "animate-pulse"}`}
                  aria-hidden="true"
                />
              </span>
            </span>
          </motion.h1>
        </div>

        {variant === "classic" ? (
          <motion.div {...reveal(0.65)} className="min-w-0 w-full text-primary-foreground lg:max-w-md lg:justify-self-end">
            <p className="mb-5 text-sm leading-relaxed text-primary-foreground/95 sm:text-base">
              For most people, buying or selling cemetery property is a once-in-a-lifetime experience. We explain how the system works and help you through the paperwork, whether you’re finding a resting place or selling a plot you no longer need.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button asChild variant="secondary" className="h-12 justify-between bg-background px-4 font-display text-xl font-normal text-foreground hover:bg-background/90">
                <Link to="/cemeteries">Buy<ArrowUpRight /></Link>
              </Button>
              <Button asChild variant="outline" className="h-12 justify-between border-primary-foreground/60 bg-transparent px-4 font-display text-xl font-normal text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                <Link to="/sell">Sell<ArrowUpRight /></Link>
              </Button>
            </div>
            <a href="tel:+12142304740" className="mt-3 inline-flex items-center gap-2 text-xs leading-relaxed text-primary-foreground/95 hover:underline sm:text-sm">
              Prefer to talk? Call (214) 230-4740
            </a>
          </motion.div>
        ) : (
        <motion.div
          {...reveal(0.65)}
          className="min-w-0 w-full rounded-2xl bg-background/25 p-2 text-primary-foreground shadow-2xl ring-1 ring-primary-foreground/30 backdrop-blur-xl lg:max-w-md lg:justify-self-end"
        >
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/cemeteries"
              className="group relative flex min-h-[7.5rem] flex-col justify-between overflow-hidden rounded-xl bg-primary p-4 text-primary-foreground shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl sm:min-h-[8.5rem] sm:p-5"
            >
              <span className="flex items-start justify-between gap-2">
                <span className="font-display text-3xl leading-none tracking-tight sm:text-4xl">Buy</span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15 transition-colors group-hover:bg-primary-foreground group-hover:text-primary">
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </span>
              <span className="text-xs leading-snug text-primary-foreground/80 sm:text-sm">Resale plots below cemetery prices</span>
            </Link>
            <Link
              to="/sell"
              className="group relative flex min-h-[7.5rem] flex-col justify-between overflow-hidden rounded-xl border border-foreground/15 bg-background p-4 text-foreground transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground/30 hover:shadow-xl sm:min-h-[8.5rem] sm:p-5"
            >
              <span className="flex items-start justify-between gap-2">
                <span className="font-display text-3xl italic font-light leading-none tracking-tight sm:text-4xl">Sell</span>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-foreground/20 transition-colors group-hover:border-foreground group-hover:bg-foreground group-hover:text-background">
                  <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </span>
              <span className="text-xs leading-snug text-muted-foreground sm:text-sm">Free valuation for your plot</span>
            </Link>
          </div>

          <a
            href="tel:+12142304740"
            className="group mt-2 flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-primary-foreground/90 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground sm:px-4"
          >
            <span className="flex items-center gap-2.5"><Phone className="h-4 w-4" />Prefer to talk?</span>
            <span className="font-medium">(214) 230-4740</span>
          </a>
        </motion.div>
        )}
      </div>
    </section>
  );
};

export default HeroSection;
