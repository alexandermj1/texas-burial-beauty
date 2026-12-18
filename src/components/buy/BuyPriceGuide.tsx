import { Link } from "@/lib/router-compat";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { flagshipByName } from "@/data/flagshipCemeteries";
import { bayCemeteries } from "@/data/cemeteries";
import type { CityPageData } from "@/pages/city-page-data";
import { RESTLAND_HERO } from "@/data/restlandDossierPhotos";
import { SPARKMAN_HERO } from "@/data/sparkmanPhotos";
import { BLUEBONNET_HERO } from "@/data/bluebonnetPhotos";
import { LAUREL_LAND_HERO } from "@/data/laurelLandPhotos";

/**
 * Buy page price guide. Figures come only from get_public_buy_price_guide:
 * a typical price per space for each cemetery, never a single listing.
 */
const PHOTOS: Record<string, { src: string; alt: string }> = {
  "Bluebonnet Hills Memorial Park": BLUEBONNET_HERO,
  "Sparkman-Hillcrest Memorial Park": SPARKMAN_HERO,
  "Restland Memorial Park": RESTLAND_HERO,
  "Laurel Land Memorial Park Dallas": LAUREL_LAND_HERO,
};
const PHOTO_ORDER = Object.keys(PHOTOS);

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
const priceLabel = (low: number, high: number) => (low === high ? `Around ${usd(low)}` : `${usd(low)}–${usd(high)}`);
const eyebrow = "text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground";

export const eligibleLocalPrice = (row: { cemetery: string; city: string; listings: number; typical_low: number; typical_high: number }, regions: string[]) =>
  row.listings >= 3 && row.typical_low > 0 && row.typical_high >= row.typical_low &&
  bayCemeteries.some(c => c.name === row.cemetery && c.city === row.city && regions.includes(c.region));

const BuyPriceGuide = ({ area }: { area?: CityPageData }) => {
  const { data } = useQuery({
    queryKey: ["buy-price-guide"],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_public_buy_price_guide");
      if (error) throw error;
      return data ?? [];
    },
  });
  const rows = (data ?? []).filter((r) => area ? eligibleLocalPrice(r, area.regions) : r.typical_low > 0);
  if (rows.length === 0) return null;

  // A cemetery only appears while it has enough listings, so the photo row
  // sizes itself to however many qualify instead of leaving an empty slot.
  const withPhoto = rows.filter((r) => PHOTOS[r.cemetery]).sort((a, b) => PHOTO_ORDER.indexOf(a.cemetery) - PHOTO_ORDER.indexOf(b.cemetery));
  const pictured = withPhoto.length >= 2 ? withPhoto : [];
  const listed = rows.filter((r) => !pictured.includes(r));
  const three = pictured.length === 3;
  const hrefFor = (name: string) => {
    const f = flagshipByName(name);
    return f ? `/cemeteries/${f.slug}` : "#buyer-inquiry";
  };
  const below = (pct: number | null) => (pct ? `About ${pct}% below the cemetery’s price` : "Below the cemetery’s price");

  return (
    <section aria-labelledby="buy-prices-heading" className="border-t border-foreground/15 bg-background">
      <div className={area ? "mx-auto max-w-[1280px] px-6 py-12 lg:px-10 lg:py-16" : "mx-auto w-full max-w-(--breakpoint-2xl) px-6 py-14 sm:py-20 lg:px-10"}>
        <div className="grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-7">
            <p className={eyebrow}>Typical resale prices · In-ground burial plots</p>
            <h2 id="buy-prices-heading" className="mt-3 font-display text-4xl leading-none text-foreground sm:text-5xl lg:text-6xl">
              {area ? <>Resale prices in <span className="text-primary">{area.metro}</span></> : <>What a space costs,<br className="hidden sm:block" /> <span className="italic text-primary">cemetery by cemetery.</span></>}
            </h2>
          </div>
          <p className="text-base leading-relaxed text-muted-foreground lg:col-span-5">
            <strong className="font-medium text-foreground">Less expensive plots may be available.</strong>{" "}
            Each range shows the middle 50% of our listed prices for one in-ground burial space at that cemetery, rounded to the nearest $250. Prices include the cemetery’s transfer fee and our fee.
          </p>
        </div>

        {pictured.length > 0 && (
          <ul className={`mt-10 grid gap-y-10 ${three ? "gap-x-4 sm:grid-cols-3 md:gap-x-6 lg:gap-x-8" : pictured.length === 2 ? "gap-x-6 sm:grid-cols-2" : "gap-x-6 sm:grid-cols-2 lg:grid-cols-4"}`}>
            {pictured.map((r) => (
              <li key={r.cemetery}>
                <Link to={hrefFor(r.cemetery)} className="group flex h-full flex-col">
                  <div className="overflow-hidden bg-muted">
                    <img src={PHOTOS[r.cemetery]!.src} alt={PHOTOS[r.cemetery]!.alt} loading="lazy" width={600} height={450} className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                  </div>
                  <p className={`${eyebrow} mt-4`}>{r.city}</p>
                  <p className="mt-1.5 flex flex-1 items-start justify-between gap-3 font-display text-xl leading-tight text-foreground">
                    {r.cemetery}
                    <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </p>
                  <p className={`mt-4 border-t border-foreground/15 pt-4 font-display leading-none text-foreground ${three ? "text-2xl sm:text-xl md:text-2xl lg:text-3xl" : "text-3xl"}`}>{priceLabel(r.typical_low, r.typical_high)}</p>
                  <p className="mt-2 text-sm text-muted-foreground">per space · {below(r.below_cemetery_percent).replace(/^A/, "a").replace(/^B/, "b")}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {listed.length > 0 && (
          <ul className="mt-12 border-t border-foreground/15">
            {listed.map((r) => (
              <li key={r.cemetery} className="border-b border-foreground/10">
                <Link to={hrefFor(r.cemetery)} className="group grid items-baseline gap-x-8 gap-y-1 py-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,1.3fr)_13.5rem] sm:gap-x-5 lg:gap-x-8">
                  <span className="font-display text-xl leading-tight text-foreground transition-colors group-hover:text-primary">{r.cemetery}</span>
                  <span className="text-sm text-muted-foreground">{r.city}</span>
                  <span className="text-sm text-muted-foreground">{below(r.below_cemetery_percent)}</span>
                  <span className="font-display text-xl text-foreground sm:whitespace-nowrap sm:text-right">{priceLabel(r.typical_low, r.typical_high)} <span className="font-sans text-sm text-muted-foreground">per space</span></span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Prices are a guide, not an offer on a particular space. The exact figure depends on the section and the space; crypts, niches and other cemeteries are quoted on request.{" "}
          <a href="#buyer-inquiry" className="text-foreground underline underline-offset-4 hover:text-primary">Ask about a cemetery</a>
        </p>
      </div>
    </section>
  );
};

export default BuyPriceGuide;
