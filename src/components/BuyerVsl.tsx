import { useFilmTracking } from "@/hooks/useFilmTracking";
import { useRef, useState } from "react";
import { ArrowUpRight, Check, Clock3, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { buyerVsl } from "@/data/buyerVsl";

interface BuyerVslProps {
  embedded?: boolean;
  ctaHref?: string;
}

const BuyerVsl = ({ embedded = false, ctaHref = "/buy#buyer-inquiry" }: BuyerVslProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  useFilmTracking(videoRef, "buyer");
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);

  const play = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.ended) video.currentTime = 0;
    setFailed(false);
    // Reveal native controls before playback so blocked playback remains usable.
    setStarted(true);
    try { await video.play(); } catch { setFailed(true); }
  };

  return (
    <section id="buyer-vsl" aria-labelledby="buyer-vsl-title" className={cn("border-y border-border bg-secondary/25 py-7 md:py-12 scroll-mt-24", embedded && "bg-transparent")}>
      <div className={cn("mx-auto w-full max-w-screen-2xl px-6 lg:px-10", embedded && "max-w-none px-0 lg:px-0")}>
        <div className={cn("mx-auto", embedded ? "max-w-5xl" : "max-w-none")}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
            <span className="font-medium uppercase text-accent">The buyer film</span>
            <span className="inline-flex items-center gap-2"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" />1 min 46 sec</span>
          </div>
          <h2 id="buyer-vsl-title" className={cn("mb-4 font-display text-3xl leading-tight text-foreground md:text-5xl", embedded && "md:text-4xl")}>
            Buying a cemetery plot in Texas.<br /><span className="italic text-primary">A different way to find the right space.</span>
          </h2>
          <p className="mb-6 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">Explore private resale, see the grounds before you decide, and let our team guide the paperwork and transfer.</p>
          <figure className="m-0">
            <div className="relative aspect-video overflow-hidden border border-border bg-secondary shadow-soft">
              <video ref={videoRef} src={buyerVsl.video} poster={buyerVsl.cover} controls={started} playsInline preload="none"
                title={buyerVsl.title} aria-label={`${buyerVsl.title}, 1 minute 46 seconds`} aria-describedby="buyer-vsl-summary"
                onPlay={() => { setStarted(true); setFailed(false); }} onEnded={() => setStarted(false)}
                onError={() => setFailed(true)} className="h-full w-full object-contain">
                Read the buyer film summary below or download the video.
              </video>
              {!started && !failed && <Button type="button" variant="ghost" onClick={play} aria-label={`Play video: ${buyerVsl.title}`}
                className="group absolute inset-0 h-full w-full whitespace-normal rounded-none p-0 focus-visible:ring-inset focus-visible:ring-4">
                <img src={buyerVsl.cover} alt="Illustrated cemetery map in the Texas Cemetery Brokers buyer film, showing a plot location and the words ‘We walk the grounds with you, before you decide.’" width={1920} height={1080} className="absolute inset-0 h-full w-full object-cover" />
                <span aria-hidden className="absolute inset-0 bg-foreground/70 transition-colors duration-500 group-hover:bg-foreground/60" />
                <span className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-primary-foreground">
                  <span className="grid h-16 w-16 place-items-center rounded-full border border-primary-foreground/70 transition-colors duration-500 group-hover:bg-background group-hover:text-foreground md:h-24 md:w-24"><Play className="h-6 w-6 translate-x-0.5 fill-current md:h-8 md:w-8" aria-hidden="true" /></span>
                  <span className="mt-5 font-display text-2xl leading-tight sm:text-4xl lg:text-5xl">How buying a resold plot works</span>
                  <span className="mt-3 text-[10px] font-medium uppercase tracking-[0.16em] text-primary-foreground/85 sm:text-xs">Watch the film · 1 min 46 sec</span>
                </span>
              </Button>}
            </div>
            {failed && <p role="status" className="mt-3 text-sm text-muted-foreground">The film could not start. <a href={buyerVsl.video} className="text-primary underline">Open the video</a> or read the summary below.</p>}
            <figcaption className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-5 border-b border-border pb-5">
                <ul className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-muted-foreground md:text-sm" aria-label="What the buyer film covers">
                  {["Private resale savings", "In-person guidance", "Transfer paperwork handled"].map(item => <li key={item} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{item}</li>)}
                </ul>
                <Button asChild variant="link" className="h-auto whitespace-normal p-0 text-sm"><a href={ctaHref}>Find your cemetery space <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a></Button>
              </div>
              <details className="mt-4 text-sm text-muted-foreground">
                <summary className="cursor-pointer text-primary">Read the film summary</summary>
                <p id="buyer-vsl-summary" className="mt-3 max-w-3xl leading-relaxed">{buyerVsl.summary}</p>
              </details>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
};

export default BuyerVsl;