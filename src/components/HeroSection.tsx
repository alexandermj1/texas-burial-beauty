import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import heroVideo from "@/assets/home-buy-sell-landscape-hd.mp4.asset.json";
import heroPoster from "@/assets/home-buy-sell-poster-hd.jpg.asset.json";
import { Button } from "@/components/ui/button";

const HeroSection = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduceMotion = useReducedMotion();
  const [activeSide, setActiveSide] = useState<string | null>(null);
  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const smoothX = useSpring(cursorX, { stiffness: 65, damping: 24 });
  const smoothY = useSpring(cursorY, { stiffness: 65, damping: 24 });
  const sceneX = useTransform(smoothX, (value) => value * -6);
  const sceneY = useTransform(smoothY, (value) => value * -4);
  const textX = useTransform(smoothX, (value) => value * 9);
  const textY = useTransform(smoothY, (value) => value * 6);
  const resetCursor = () => { cursorX.set(0); cursorY.set(0); };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reduceMotion) return;
    const play = () => { video.play().catch(() => {}); };
    play();
    video.addEventListener("loadeddata", play);
    const onVisible = () => { if (!document.hidden) play(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pointerdown", play, { once: true });
    return () => {
      video.removeEventListener("loadeddata", play);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pointerdown", play);
    };
  }, [reduceMotion]);

  return (
    <section role="banner" aria-labelledby="home-hero-heading" data-home-design="split" className="relative mx-3.5 my-4 h-[calc(100svh-2rem)] min-h-[640px] overflow-hidden rounded-[28px] bg-foreground sm:m-0 sm:h-[100svh] sm:rounded-none"
      onPointerMove={(event) => {
        if (reduceMotion || event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const rect = event.currentTarget.getBoundingClientRect();
        cursorX.set(((event.clientX - rect.left) / rect.width - 0.5) * 2);
        cursorY.set(((event.clientY - rect.top) / rect.height - 0.5) * 2);
      }}
      onPointerLeave={() => { resetCursor(); setActiveSide(null); }}
    >
      <h1 id="home-hero-heading" className="sr-only">Buy and sell cemetery property in Texas</h1>
      <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ x: sceneX, y: sceneY, scale: reduceMotion ? 1 : 1.025 }}>
        <video ref={videoRef} src={reduceMotion ? undefined : heroVideo.url} poster={heroPoster.url} autoPlay={!reduceMotion} muted loop playsInline controls={false} disablePictureInPicture preload="auto" className="absolute inset-0 h-full w-full object-cover" />
      </motion.div>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-foreground/50" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-foreground/70 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-foreground/30 to-transparent" />
      <div className="relative grid h-full grid-rows-2 pt-16 sm:grid-cols-2 sm:grid-rows-1 sm:pt-0">
        {[{ title: "Buy", description: "Finding a resting place", label: "Buy cemetery property", to: "/buy" }, { title: "Sell", description: "Selling a plot you no longer need", label: "Sell cemetery property", to: "/sell" }].map((item, index) => (
          <div key={item.title} data-hero-side={item.title} onPointerEnter={(event) => { if (event.pointerType === "mouse") setActiveSide(item.title); }} onFocus={() => setActiveSide(item.title)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setActiveSide(null); }} className={`group flex flex-col items-center justify-center px-4 text-primary-foreground transition-colors duration-700 motion-reduce:transition-none ${activeSide && activeSide !== item.title ? "sm:bg-foreground/25" : ""} ${index === 1 ? "border-t border-primary-foreground/25 sm:border-l sm:border-t-0" : ""}`}>
            <motion.div className="flex flex-col items-center" style={{ x: textX, y: textY }}>
            <p className={`font-display text-8xl font-normal leading-none transition-opacity duration-500 motion-reduce:transition-none lg:text-[8rem] ${activeSide && activeSide !== item.title ? "sm:opacity-50" : "opacity-100"}`}>{item.title}</p>
            <p className={`mt-4 text-center text-sm leading-snug transition-opacity duration-500 motion-reduce:transition-none sm:mt-5 ${activeSide === item.title ? "sm:opacity-100" : "sm:opacity-0"}`}>{item.description}</p>
            <Button asChild variant="outline" className={`mt-6 h-14 max-w-full rounded-none border-primary-foreground/60 px-5 text-[9px] font-medium uppercase tracking-[0.12em] transition-colors duration-500 motion-reduce:transition-none sm:mt-4 sm:h-12 sm:text-[10px] ${activeSide === item.title ? "sm:bg-background sm:text-foreground sm:hover:bg-background/95 sm:hover:text-foreground" : ""} bg-transparent text-primary-foreground hover:bg-background hover:text-foreground`}>
              <Link to={item.to}>{item.label}<ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></Link>
            </Button>
            </motion.div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default HeroSection;
