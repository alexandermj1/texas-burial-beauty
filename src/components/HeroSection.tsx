import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import heroVideo from "@/assets/hero-trees-v6.mp4.asset.json";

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
  const reduceMotion = useReducedMotion();
  const typed = useTypewriter(TYPED_PHRASES, !reduceMotion);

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
      className="relative m-2 flex min-h-[calc(100svh-1rem)] flex-col overflow-hidden rounded-xl sm:m-5 sm:min-h-[calc(100svh-2.5rem)] sm:rounded-2xl lg:m-8 lg:min-h-[calc(100svh-4rem)]"
      role="banner"
      aria-labelledby="home-hero-heading"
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

      <div className="relative z-10 mt-auto grid w-full items-end gap-7 px-5 pb-6 pt-28 sm:px-8 sm:pb-8 sm:pt-32 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.75fr)] lg:gap-12 lg:px-12 lg:pb-10 xl:gap-20 xl:px-16 xl:pb-12">
        <div className="min-w-0">
          <motion.p
            {...reveal(0.2, 10)}
            className="mb-3 text-[10px] font-medium text-primary-foreground/90 drop-shadow-md sm:mb-4 sm:text-xs"
          >
            Partnered with Bayer Cemetery Brokers · Est. 1996 · All of Texas
          </motion.p>

          <motion.h1
            id="home-hero-heading"
            {...reveal(0.35, 26)}
            className="font-display text-[clamp(2.25rem,10vw,3rem)] font-normal leading-[1.02] tracking-tight text-primary-foreground drop-shadow-2xl sm:text-6xl md:text-7xl lg:text-[clamp(3.75rem,5.3vw,6rem)]"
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

        <motion.div
          {...reveal(0.65)}
          className="min-w-0 rounded-xl bg-background/95 p-5 text-foreground shadow-2xl backdrop-blur-md sm:p-6 lg:mb-1 lg:max-w-md lg:justify-self-end xl:p-7"
        >
          <p data-simon-review className="max-w-xl text-sm font-light leading-6 sm:text-base sm:leading-7">
            For most people, buying or selling cemetery property is a once-in-a-lifetime experience. We explain how the system works and help you through the paperwork, whether you’re finding a resting place or selling a plot you no longer need.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <Link
              to="/cemeteries"
              className="group flex min-h-12 items-center justify-between rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground shadow-soft transition-colors hover:bg-primary/90 sm:min-h-14 sm:px-5 sm:text-base"
            >
              Buy
              <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            <Link
              to="/sell"
              className="group flex min-h-12 items-center justify-between rounded-md border border-foreground/30 bg-transparent px-4 text-sm font-medium text-foreground transition-colors hover:bg-foreground/5 sm:min-h-14 sm:px-5 sm:text-base"
            >
              Sell
              <ArrowUpRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>

          <a
            href="tel:+12142304740"
            className="mt-4 inline-block text-xs font-medium text-foreground/75 underline-offset-4 transition-colors hover:text-foreground hover:underline sm:text-sm"
          >
            Prefer to talk? Call (214) 230-4740
          </a>
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
