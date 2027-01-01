import { ArrowRight, MapPin } from "lucide-react";
import { useLoaderData } from "@tanstack/react-router";
import { Link } from "@/lib/router-compat";
import { listingPhoto } from "@/data/cemeteryListingPhotos";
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
  /** On a city page each card names and links its cemetery. */
  showCemetery?: boolean;
  /** Where "Ask about this property" goes; defaults to the buyer form with the cemetery filled in. */
  askHref?: (listing: PublicListing) => string;
  /** Plain-text links shown under the listings (the city guide, prices, selling). */
  links?: { to: string; label: string }[];
  className?: string;
};

function Card({ listing, position, photoPosition, showCemetery, askHref }: { listing: PublicListing; position: number; photoPosition: number; showCemetery: boolean; askHref: string }) {
  const photo = listingPhoto(listing.slug, listing.garden, photoPosition);
  const art = ART[position % ART.length]!;
  const together = listing.allSpaces != null ? `${listing.spaces === 2 ? "Both" : `All ${listing.spaces}`} together ${money(listing.allSpaces)}` : null;
  const ask = `Ask about ${listing.property} in ${where(listing)} at ${listing.cemetery}`;
  return (
    <li className="flex">
      <article className="group flex w-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground transition-shadow hover:shadow-lg">
        <div className="relative aspect-[16/10] overflow-hidden bg-muted">
          <img src={photo?.src ?? art.url} alt={photo?.alt ?? ""} loading="lazy" decoding="async" width={640} height={400}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" aria-hidden="true" />
          {listing.featured && <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-900">Featured</span>}
          <p className="absolute inset-x-4 bottom-3 flex items-end gap-1.5 text-white">
            <MapPin className="mb-0.5 h-4 w-4 shrink-0 opacity-90" aria-hidden="true" />
            <span className="font-display text-xl leading-tight">{where(listing)}</span>
          </p>
        </div>
        <div className="flex flex-1 flex-col p-5">
          <h3 className="font-display text-xl leading-snug text-foreground first-letter:uppercase">{listing.property}</h3>
          {showCemetery && (
            <p className="mt-1 text-sm text-muted-foreground">
              {listing.slug ? <Link to={`/cemeteries/${listing.slug}`} className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-primary">{listing.cemetery}</Link> : <span className="font-medium text-foreground">{listing.cemetery}</span>}
              {listing.city ? `, ${listing.city}` : ""}
            </p>
          )}
          <p className="mt-4 flex items-baseline gap-2">
            <span className="font-display text-3xl text-foreground">{money(listing.perSpace)}</span>
            <span className="text-sm text-muted-foreground">{listing.spaces > 1 ? "per space" : "transfer fee included"}</span>
          </p>
          {together && <p className="mt-1 text-sm text-muted-foreground">{together}, transfer fee included</p>}
          {listing.belowPercent != null && (
            <p className="mt-3 inline-flex w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">About {listing.belowPercent}% below the cemetery's price</p>
          )}
          <div className="mt-auto flex items-center justify-between gap-3 pt-5">
            <span className="text-xs tabular-nums text-muted-foreground">{listing.ref ? `Ref ${listing.ref}` : ""}</span>
            <a href={askHref} aria-label={ask} className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
              Ask about this <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </article>
    </li>
  );
}

/** A few of the properties we hold right now, each with its garden and price. Renders nothing when there are none. */
export default function CurrentListings({ data, heading, intro, showCemetery = false, askHref, links, className = "" }: Props) {
  if (!data.listings.length) return null;
  const count = data.listings.length;
  return (
    <section id="listings" aria-labelledby="listings-heading" className={`scroll-mt-28 ${className}`}>
      <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-primary">Listed now</p>
      <h2 id="listings-heading" className="mt-3 max-w-3xl font-display text-3xl leading-[1.1] text-foreground md:text-4xl">{heading}</h2>
      <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">{intro}</p>
      <ul className={`mt-8 grid gap-5 sm:grid-cols-2 ${count >= 3 ? "lg:grid-cols-3" : ""}`}>
        {data.listings.map((listing, index) => (
          // A cemetery's first card on the page carries its best photograph; artwork still alternates by card.
          <Card key={listing.key} listing={listing} position={index} photoPosition={data.listings.slice(0, index).filter(l => l.slug === listing.slug).length} showCemetery={showCemetery}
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
