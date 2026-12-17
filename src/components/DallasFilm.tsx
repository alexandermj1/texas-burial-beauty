import { useFilmTracking } from "@/hooks/useFilmTracking";
import { useRef, useState } from "react";
import { ArrowUpRight, Check, Clock3, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { dallasFilm } from "@/data/dallasFilm";

interface DallasFilmProps {
  embedded?: boolean;
  ctaHref?: string;
}

const DallasFilm = ({ embedded = false, ctaHref = "/cemetery-plots-for-sale-dallas#cemeteries" }: DallasFilmProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  useFilmTracking(videoRef, "dallas-cemeteries");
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
    <section id="dallas-film" aria-labelledby="dallas-film-title" className={cn("border-y border-border bg-secondary/25 py-7 md:py-12 scroll-mt-24", embedded && "bg-transparent")}>
      <div className={cn("mx-auto w-full max-w-(--breakpoint-2xl) px-6 lg:px-10", embedded && "max-w-none px-0 lg:px-0")}>
        <div className="mx-auto max-w-5xl">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
            <span className="font-medium uppercase text-accent">The Dallas–Fort Worth film</span>
            <span className="inline-flex items-center gap-2"><Clock3 className="h-3.5 w-3.5" aria-hidden="true" />2 min 55 sec</span>
          </div>
          <h2 id="dallas-film-title" className={cn("mb-4 font-display text-3xl leading-tight text-foreground md:text-5xl", embedded && "md:text-4xl")}>
            Dallas–Fort Worth cemeteries.<br /><span className="italic text-primary">A guided tour of the memorial parks.</span>
          </h2>
          <p className="mb-6 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">See where each memorial park sits, the gardens families ask about most, and what sets each one apart.</p>
          <figure className="m-0">
            <div className="relative aspect-video overflow-hidden border border-border bg-secondary shadow-soft">
              <video ref={videoRef} src={dallasFilm.video} poster={dallasFilm.cover} controls={started} playsInline preload="none"
                title={dallasFilm.title} aria-label={`${dallasFilm.title}, 2 minutes 55 seconds`} aria-describedby="dallas-film-summary"
                onPlay={() => { setStarted(true); setFailed(false); }} onEnded={() => setStarted(false)}
                onError={() => setFailed(true)} className="h-full w-full object-contain">
                Read the Dallas–Fort Worth film summary below or download the video.
              </video>
              {!started && !failed && <Button type="button" variant="ghost" onClick={play} aria-label={`Play video: ${dallasFilm.title}`}
                className="group absolute inset-0 h-full w-full whitespace-normal rounded-none p-0 focus-visible:ring-inset focus-visible:ring-4">
                <img src={dallasFilm.cover} alt={dallasFilm.coverAlt} width={1920} height={1080} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                <span aria-hidden className="absolute inset-0 bg-foreground/25" />
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-4/5 bg-gradient-to-t from-foreground via-foreground/70 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex items-end gap-4 p-5 text-left text-primary-foreground sm:gap-7 sm:p-9 lg:p-14">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-background text-foreground shadow-soft transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none sm:h-20 sm:w-20 lg:h-24 lg:w-24"><Play className="h-5 w-5 translate-x-0.5 fill-current sm:h-7 sm:w-7" aria-hidden="true" /></span>
                  <span className="min-w-0">
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-primary-foreground/90 sm:text-xs">Watch the film · 2 min 55 sec</span>
                    <span className={cn("mt-2 block font-display text-2xl leading-[1.05] sm:mt-3 sm:text-5xl", !embedded && "lg:text-7xl")}>Dallas–Fort Worth cemeteries</span>
                  </span>
                </span>
              </Button>}
            </div>
            {failed && <p role="status" className="mt-3 text-sm text-muted-foreground">The film could not start. <a href={dallasFilm.video} className="text-primary underline">Open the video</a> or read the summary below.</p>}
            <figcaption className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-5 border-b border-border pb-5">
                <ul className="flex flex-wrap gap-x-6 gap-y-3 text-xs text-muted-foreground md:text-sm" aria-label="What the Dallas–Fort Worth film covers">
                  {["Where each cemetery sits", "Gardens families ask about", "History and notable features"].map(item => <li key={item} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{item}</li>)}
                </ul>
                <Button asChild variant="link" className="h-auto whitespace-normal p-0 text-sm"><a href={ctaHref}>See Dallas–Fort Worth cemeteries <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></a></Button>
              </div>
              <details className="mt-4 text-sm text-muted-foreground">
                <summary className="cursor-pointer text-primary">Read the film summary</summary>
                <p id="dallas-film-summary" className="mt-3 max-w-3xl leading-relaxed">{dallasFilm.summary}</p>
              </details>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
};

export default DallasFilm;