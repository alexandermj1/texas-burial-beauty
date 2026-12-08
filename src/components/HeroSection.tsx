import { useEffect, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import heroVideo from "@/assets/home-buy-sell-landscape.mp4.asset.json";
import heroPoster from "@/assets/home-buy-sell-poster.jpg.asset.json";
import { Button } from "@/components/ui/button";

const HeroSection = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduceMotion = useReducedMotion();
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
    <section role="banner" aria-labelledby="home-hero-heading" data-home-design="split" className="relative h-[100svh] min-h-[600px] overflow-hidden bg-foreground sm:min-h-[640px]"
      onPointerMove={(event) => {
        if (reduceMotion || event.pointerType !== "mouse" || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
        const rect = event.currentTarget.getBoundingClientRect();
        cursorX.set(((event.clientX - rect.left) / rect.width - 0.5) * 2);
        cursorY.set(((event.clientY - rect.top) / rect.height - 0.5) * 2);
      }}
      onPointerLeave={resetCursor}
    >
      <h1 id="home-hero-heading" className="sr-only">Buy and sell cemetery property in Texas</h1>
      <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ x: sceneX, y: sceneY, scale: reduceMotion ? 1 : 1.025 }}>
        <video ref={videoRef} src={reduceMotion ? undefined : heroVideo.url} poster={heroPoster.url} autoPlay={!reduceMotion} muted loop playsInline controls={false} disablePictureInPicture preload="auto" className="absolute inset-0 h-full w-full object-cover" />
      </motion.div>
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-foreground/45" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-foreground/70 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-foreground/30 to-transparent" />
      <div className="relative grid h-full grid-rows-2 pt-24 sm:grid-cols-2 sm:grid-rows-1 sm:pt-0">
        {[{ title: "Buy", label: "Buy cemetery property", to: "/buy" }, { title: "Sell", label: "Sell cemetery property", to: "/sell" }].map((item, index) => (
          <div key={item.title} className={`group flex flex-col items-center justify-center text-primary-foreground transition-colors duration-700 hover:bg-foreground/10 motion-reduce:transition-none ${index === 1 ? "border-t border-primary-foreground/25 sm:border-l sm:border-t-0" : ""}`}>
            <motion.div className="flex flex-col items-center" style={{ x: textX, y: textY }}>
            <p className="font-display text-7xl font-normal leading-none sm:text-8xl lg:text-[8rem]">{item.title}</p>
            <Button asChild variant="link" className="mt-5 h-auto rounded-none border-b border-primary-foreground/60 px-0 pb-2 pt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-primary-foreground hover:text-primary-foreground hover:no-underline sm:mt-7 sm:text-xs">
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
