import { useRef, useState } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { sellerFilmsEnabled } from "@/config/classifiedContent";
import { useFilmTracking } from "@/hooks/useFilmTracking";
import { pauseOtherFilms } from "@/lib/films";
import { Link } from "@/lib/router-compat";
import { buyerVsl } from "@/data/buyerVsl";
import sellerVideo from "@/assets/sell/tcb-seller-vsl-v5.mp4.asset.json";
import sellerCover from "@/assets/buy/buyer-film-cover-tudor-lawn.png.asset.json";
import buyerCover from "@/assets/buy/buyer-film-cover-mosaic-garden.jpg.asset.json";

interface Film {
  key: "seller" | "buyer";
  label: string;
  title: string;
  length: string;
  spoken: string;
  blurb: string;
  video: string;
  cover: string;
  coverAlt: string;
  cta: string;
  href: string;
}

const SELLER: Film = {
  key: "seller",
  label: "Selling",
  title: "How selling with us works",
  length: "2 min 39 sec",
  spoken: "2 minutes 39 seconds",
  blurb: "How we work with mortuaries and cemetery counselors, prepare the documents ahead of a sale and handle buyer inquiries. You approve every offer.",
  video: sellerVideo.url,
  cover: sellerCover.url,
  coverAlt: "A Tudor-style memorial park building behind a clipped hedge, a curving path and a wide lawn under a clear sky",
  cta: "Get a free valuation",
  href: "#valuation",
};

const BUYER: Film = {
  key: "buyer",
  label: "Buying",
  title: "Why buy from us",
  length: "1 min 46 sec",
  spoken: "1 minute 46 seconds",
  blurb: "How a privately resold space compares with the cemetery's price, how we verify ownership, and how we see the paperwork and transfer through.",
  video: buyerVsl.video,
  cover: buyerCover.url,
  coverAlt: "A large mosaic mural in a white arched wall above a memorial garden, framed by tall cypress trees",
  cta: "Ask about a space",
  href: "#buy",
};

type Tone = "dark" | "light";

/** Dark is the cemetery dossier palette; light follows the site's own colours. */
const TONES: Record<Tone, { card: string; eyebrow: string; title: string; text: string; link: string }> = {
  dark: {
    card: "border-[hsl(var(--gold)/0.3)] bg-[hsl(var(--ink-deep)/0.6)]",
    eyebrow: "text-[hsl(var(--gold))]",
    title: "text-[hsl(var(--parchment))]",
    text: "text-[hsl(var(--parchment)/0.78)]",
    link: "text-[hsl(var(--gold))]",
  },
  light: {
    card: "border-border bg-card shadow-soft",
    eyebrow: "text-accent",
    title: "text-foreground",
    text: "text-muted-foreground",
    link: "text-primary",
  },
};

const FilmTile = ({ film, tone, href }: { film: Film; tone: Tone; href: string }) => {
  const t = TONES[tone];
  const cta = `mt-auto inline-flex items-center gap-2 pt-5 text-sm font-medium underline-offset-4 hover:underline ${t.link}`;
  const videoRef = useRef<HTMLVideoElement>(null);
  useFilmTracking(videoRef, film.key);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const titleId = `film-${film.key}-title`;
  const blurbId = `film-${film.key}-blurb`;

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
    <figure className={`m-0 flex flex-col overflow-hidden rounded-[14px] border ${t.card}`}>
      <div className="relative aspect-video bg-[hsl(var(--ink-deep))]">
        <video ref={videoRef} src={film.video} poster={film.cover} controls={started} playsInline preload="none"
          title={film.title} aria-label={`${film.title}, ${film.spoken}`} aria-describedby={blurbId}
          onPlay={(e) => { setStarted(true); setFailed(false); pauseOtherFilms(e.currentTarget); }}
          onEnded={() => setStarted(false)} onError={() => setFailed(true)} className="h-full w-full object-contain" />
        {!started && !failed && (
          <button type="button" onClick={play} aria-label={`Play video: ${film.title}, ${film.spoken}`}
            className="group absolute inset-0 h-full w-full overflow-hidden focus-visible:outline-hidden focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-[hsl(var(--gold))]">
            <img src={film.cover} alt={film.coverAlt} width={1920} height={1080} loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
            <span className="absolute left-3 top-3 rounded-full bg-[hsl(var(--ink-deep))] px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.24em] text-[hsl(var(--gold))]">{film.label}</span>
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-3 rounded-full bg-[hsl(var(--parchment))] py-1.5 pl-1.5 pr-4 text-left text-[hsl(var(--ink))] shadow-soft">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[hsl(var(--gold))]"><Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden /></span>
              <span className="text-sm font-semibold">Play · {film.length}</span>
            </span>
          </button>
        )}
      </div>
      <figcaption className="flex flex-1 flex-col p-6">
        <p className={`text-[11px] font-medium uppercase tracking-[0.3em] ${t.eyebrow}`}>{film.label} · {film.length}</p>
        <h3 id={titleId} className={`mt-2 font-display text-2xl leading-tight ${t.title}`}>{film.title}</h3>
        <p id={blurbId} className={`mt-3 text-[15px] font-light leading-relaxed ${t.text}`}>{film.blurb}</p>
        {failed && <p role="status" className={`mt-3 text-sm ${t.text}`}>The film could not start. <a href={film.video} className={`underline ${t.link}`}>Open the video</a>.</p>}
        {href.startsWith("/")
          ? <Link to={href} className={cta}>{film.cta} <ArrowUpRight className="h-4 w-4" aria-hidden /></Link>
          : <a href={href} className={cta}>{film.cta} <ArrowUpRight className="h-4 w-4" aria-hidden /></a>}
      </figcaption>
    </figure>
  );
};

interface DossierFilmsProps {
  tone?: Tone;
  /** Where each film's link leads; defaults suit the cemetery pages. */
  sellerHref?: string;
  buyerHref?: string;
  heading?: string;
  className?: string;
  /** Width of the row, so it lines up with the page's other sections. */
  widthClass?: string;
}

/** The selling and buying films side by side, as small labelled players. */
const DossierFilms = ({ tone = "dark", sellerHref = SELLER.href, buyerHref = BUYER.href, heading, className = "px-6 md:px-10 pt-12", widthClass = "max-w-none" }: DossierFilmsProps) => {
  const films = sellerFilmsEnabled() ? [SELLER, BUYER] : [BUYER];
  const t = TONES[tone];
  return (
    <section id="films" aria-labelledby="films-title" className={`scroll-mt-28 ${className}`}>
      <div className={`mx-auto ${widthClass}`}>
        <p className={`text-[11px] font-medium uppercase tracking-[0.3em] ${t.eyebrow}`}>Short films</p>
        <h2 id="films-title" className={`mt-3 font-display text-[clamp(1.6rem,2.4vw,2.1rem)] leading-tight ${t.title}`}>
          {heading ?? (films.length > 1 ? "Selling a space, or buying one." : "Buying a space.")}
        </h2>
        <div className={films.length > 1 ? "mt-6 grid gap-6 sm:grid-cols-2" : "mt-6 max-w-xl"}>
          {films.map((f) => <FilmTile key={f.key} film={f} tone={tone} href={f.key === "seller" ? sellerHref : buyerHref} />)}
        </div>
      </div>
    </section>
  );
};

export default DossierFilms;
