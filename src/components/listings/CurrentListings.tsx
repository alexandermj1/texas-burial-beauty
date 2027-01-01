import { ArrowRight, MapPin } from "lucide-react";
import { useLoaderData } from "@tanstack/react-router";
import { Link } from "@/lib/router-compat";
import { listingPhoto, type ListingPhoto } from "@/data/cemeteryListingPhotos";
import { NO_LISTINGS, type PublicListing, type PublicListings } from "@/lib/publicListings";
import sageArt from "@/assets/plumeria-sage-tall.png.asset.json";
import blushArt from "@/assets/plumeria-blush-tall.png.asset.json";
import verdantArt from "@/assets/plumeria-verdant-tall.png.asset.json";
import clayArt from "@/assets/plumeria-clay-tall.png.asset.json";

const ART = [sageArt, clayArt, verdantArt, blushArt];
const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const where = (l: PublicListing) => [l.garden, l.section].filter(Boolean).join(", ") || "Section on request";

/** The listings the page's address loaded on the server, so they are in the page search engines read. */
export function usePageListings(): PublicListings {
  const data = useLoaderData({ strict: false }) as { listings?: PublicListings } | undefined;
  return data?.listings ?? NO_LISTINGS;
}

type Props = {
  data: PublicListings;
  heading: string;
  intro: string;
  /** Lay nine listings out as a mosaic led by the first; any other number keeps the even grid. */
  mosaic?: boolean;
  /** On a city page each card names and links its cemetery. */
  showCemetery?: boolean;
  /** Where "Ask about this property" goes; defaults to the buyer form with the cemetery filled in. */
  askHref?: (listing: PublicListing) => string;
  /** Plain-text links shown under the listings (the city guide, prices, selling). */
  links?: { to: string; label: string }[];
  className?: string;
};

type Size = "lead" | "wide" | "standard" | "small";
// Where each of nine cards sits in the large-screen mosaic: one lead picture, two beside it, two wide, four small.
const MOSAIC: { size: Size; cell: string }[] = [
  { size: "lead", cell: "sm:col-span-2 lg:col-span-8 lg:row-span-2" },
  { size: "standard", cell: "lg:col-span-4" }, { size: "standard", cell: "lg:col-span-4" },
  { size: "wide", cell: "sm:col-span-2 lg:col-span-6" }, { size: "wide", cell: "sm:col-span-2 lg:col-span-6" },
  { size: "small", cell: "lg:col-span-3" }, { size: "small", cell: "lg:col-span-3" }, { size: "small", cell: "lg:col-span-3" }, { size: "small", cell: "lg:col-span-3" },
];
// Listings arrive lead cemetery first; its second and third take the wide cards under the lead picture.
const MOSAIC_ORDER = [0, 3, 4, 1, 2, 5, 6, 7, 8];

type CardProps = { listing: PublicListing; position: number; photo: ListingPhoto | undefined; showCemetery: boolean; askHref: string; size?: Size; cell?: string };

function CemeteryLine({ listing, className, linkClass }: { listing: PublicListing; className: string; linkClass: string }) {
  return (
    <p className={className}>
      {listing.slug ? <Link to={`/cemeteries/${listing.slug}`} className={linkClass}>{listing.cemetery}</Link> : <span className={linkClass}>{listing.cemetery}</span>}
      {listing.city ? `, ${listing.city}` : ""}
    </p>
  );
}

/** The opening card of a mosaic: the photograph fills it and the details sit over its lower half. */
function LeadCard({ listing, position, photo, showCemetery, askHref, cell = "" }: CardProps) {
  const art = ART[position % ART.length]!;
  const together = listing.allSpaces != null ? `${listing.spaces === 2 ? "Both" : `All ${listing.spaces}`} together ${money(listing.allSpaces)}` : null;
  return (
    <li className={`flex ${cell}`}>
      <article className="group relative flex min-h-[440px] w-full flex-col justify-end overflow-hidden rounded-2xl bg-muted text-white sm:min-h-[520px] lg:min-h-[600px]">
        <img src={photo?.src ?? art.url} alt={photo?.alt ?? ""} loading="lazy" decoding="async" width={1280} height={900}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.02]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" aria-hidden="true" />
        {listing.featured && <span className="absolute left-5 top-5 rounded-full bg-white/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-900">Featured</span>}
        <div className="relative p-6 md:p-9">
          <p className="flex items-center gap-1.5 text-sm text-white/85"><MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />{where(listing)}</p>
          {showCemetery && <CemeteryLine listing={listing} className="mt-2 font-display text-3xl leading-[1.1] md:text-5xl" linkClass="underline decoration-white/30 underline-offset-[6px] hover:decoration-white" />}
          <h3 className="mt-3 text-base text-white/90 first-letter:uppercase md:text-lg">{listing.property}</h3>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <div>
              <p className="flex items-baseline gap-2">
                <span className="font-display text-4xl md:text-5xl">{money(listing.perSpace)}</span>
                <span className="text-sm text-white/80">{listing.spaces > 1 ? "per space" : "transfer fee included"}</span>
              </p>
              {together && <p className="mt-1 text-sm text-white/80">{together}, transfer fee included</p>}
              {listing.belowPercent != null && <p className="mt-3 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">About {listing.belowPercent}% below the cemetery's price</p>}
            </div>
            <div className="flex items-center gap-4">
              {listing.ref && <span className="text-xs tabular-nums text-white/70">Ref {listing.ref}</span>}
              <a href={askHref} aria-label={`Ask about ${listing.property} in ${where(listing)} at ${listing.cemetery}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-white/90">
                Ask about this <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </article>
    </li>
  );
}

function Card(props: CardProps) {
  const { listing, position, photo, showCemetery, askHref, size = "standard", cell = "" } = props;
  if (size === "lead") return <LeadCard {...props} />;
  const art = ART[position % ART.length]!;
  const together = listing.allSpaces != null ? `${listing.spaces === 2 ? "Both" : `All ${listing.spaces}`} together ${money(listing.allSpaces)}` : null;
  const ask = `Ask about ${listing.property} in ${where(listing)} at ${listing.cemetery}`;
  const wide = size === "wide", small = size === "small";
  return (
    <li className={`flex ${cell}`}>
      <article className={`group flex w-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground transition-shadow hover:shadow-lg ${wide ? "sm:flex-row" : ""}`}>
        <div className={`relative overflow-hidden bg-muted ${wide ? "aspect-[16/10] sm:aspect-auto sm:w-[46%] sm:shrink-0" : small ? "aspect-[4/3]" : "aspect-[16/10]"}`}>
          <img src={photo?.src ?? art.url} alt={photo?.alt ?? ""} loading="lazy" decoding="async" width={640} height={400}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" aria-hidden="true" />
          {listing.featured && <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-900">Featured</span>}
          <p className="absolute inset-x-4 bottom-3 flex items-end gap-1.5 text-white">
            <MapPin className="mb-0.5 h-4 w-4 shrink-0 opacity-90" aria-hidden="true" />
            <span className={`font-display leading-tight ${small ? "text-lg" : "text-xl"}`}>{where(listing)}</span>
          </p>
        </div>
        <div className={`flex min-w-0 flex-1 flex-col ${small ? "p-4" : wide ? "p-5 sm:p-6" : "p-5"}`}>
          <h3 className={`font-display leading-snug text-foreground first-letter:uppercase ${small ? "text-lg" : "text-xl"}`}>{listing.property}</h3>
          {showCemetery && <CemeteryLine listing={listing} className="mt-1 text-sm text-muted-foreground" linkClass="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-primary" />}
          <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
            <span className={`font-display text-foreground ${small ? "text-2xl" : "text-3xl"}`}>{money(listing.perSpace)}</span>
            <span className="text-sm text-muted-foreground">{listing.spaces > 1 ? "per space" : "transfer fee included"}</span>
          </p>
          {together && <p className="mt-1 text-sm text-muted-foreground">{together}, transfer fee included</p>}
          {listing.belowPercent != null && (
            <p className="mt-3 inline-flex w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">About {listing.belowPercent}% below the cemetery's price</p>
          )}
          <div className="mt-auto flex items-center justify-between gap-3 pt-5">
            <span className="text-xs tabular-nums text-muted-foreground">{listing.ref ? `Ref ${listing.ref}` : ""}</span>
            <a href={askHref} aria-label={ask} className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-primary hover:underline">
              Ask about this <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </article>
    </li>
  );
}

/** A few of the properties we hold right now, each with its garden and price. Renders nothing when there are none. */
export default function CurrentListings({ data, heading, intro, showCemetery = false, mosaic = false, askHref, links, className = "" }: Props) {
  if (!data.listings.length) return null;
  const count = data.listings.length;
  const asMosaic = mosaic && count === MOSAIC.length;
  const shown = asMosaic ? MOSAIC_ORDER.map(i => data.listings[i]!) : data.listings;
  // A cemetery's first card on the page carries its best photograph, and no two cards share a picture.
  const taken = new Set<string>();
  const photos = shown.map((listing, index) => {
    const photo = listingPhoto(listing.slug, listing.garden, shown.slice(0, index).filter(l => l.slug === listing.slug).length, taken);
    if (photo) taken.add(photo.src);
    return photo;
  });
  return (
    <section id="listings" aria-labelledby="listings-heading" className={`scroll-mt-28 ${className}`}>
      <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-primary">Listed now</p>
      <h2 id="listings-heading" className="mt-3 max-w-3xl font-display text-3xl leading-[1.1] text-foreground md:text-4xl">{heading}</h2>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">{intro}</p>
      <ul className={`mt-8 grid gap-5 sm:grid-cols-2 ${asMosaic ? "lg:grid-cols-12" : count >= 3 ? "lg:grid-cols-3" : ""}`}>
        {shown.map((listing, index) => (
          <Card key={listing.key} listing={listing} position={index} photo={photos[index]} showCemetery={showCemetery}
            {...(asMosaic ? { size: MOSAIC[index]!.size, cell: MOSAIC[index]!.cell } : {})}
            askHref={askHref ? askHref(listing) : `/buy?cemetery=${encodeURIComponent(listing.cemetery)}`} />
        ))}
      </ul>
      <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted-foreground">
        {data.more > 0 ? `We hold ${data.more} more ${data.more === 1 ? "property" : "properties"} here that ${data.more === 1 ? "is" : "are"} not shown. ` : ""}
        Prices checked {data.checked}. Each is the full price to the buyer with the cemetery's transfer fee included; opening and closing and the marker are separate.
        Exact lot and space numbers are shared when you enquire, and a property is confirmed with the cemetery before any payment.
      </p>
      {links && links.length > 0 && (
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {links.map(link => <Link key={link.to} to={link.to} className="text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary">{link.label}</Link>)}
        </p>
      )}
    </section>
  );
}
