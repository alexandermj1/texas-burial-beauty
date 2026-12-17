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
      <div className={cn("mx-auto w-full max-w-(--breakpoint-2xl) px-6 lg:px-10", embedded && "max-w-none px-0 lg:px-0")}>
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
                <img src={buyerVsl.cover} alt="A Tudor-style memorial park building behind a clipped hedge, a curving path and a wide lawn under a clear sky" width={1168} height={660} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                <span aria-hidden className="absolute inset-0 bg-foreground/25" />
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-4/5 bg-gradient-to-t from-foreground via-foreground/70 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-5 text-left text-primary-foreground sm:gap-7 sm:p-9 lg:p-14">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-background text-foreground shadow-soft transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none sm:h-20 sm:w-20 lg:h-24 lg:w-24"><Play className="h-5 w-5 translate-x-0.5 fill-current sm:h-7 sm:w-7" aria-hidden="true" /></span>
                  <span className="min-w-0">
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-primary-foreground/90 sm:text-xs">Watch the film · 1 min 46 sec</span>
                    <span className={cn("mt-2 block font-display text-2xl leading-[1.05] sm:mt-3 sm:text-5xl", !embedded && "lg:text-7xl")}>How buying a <span className="italic font-light">resold plot</span> works</span>
                  </span>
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