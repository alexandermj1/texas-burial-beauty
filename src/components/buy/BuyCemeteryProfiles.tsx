import { Link } from "@/lib/router-compat";
import { ArrowUpRight } from "lucide-react";
import { FLAGSHIP_CEMETERIES } from "@/data/flagshipCemeteries";
import { RESTLAND_HERO } from "@/data/restlandDossierPhotos";
import { SPARKMAN_HERO } from "@/data/sparkmanPhotos";
import { BLUEBONNET_HERO } from "@/data/bluebonnetPhotos";
import { LAUREL_LAND_HERO } from "@/data/laurelLandPhotos";
import { RESTHAVEN_HERO } from "@/data/resthavenPhotos";

/**
 * Buy page: the cemetery profiles buyers ask about most. Only cemeteries with
 * our own photographs get a picture; the rest are listed as a plain index.
 */
const PHOTOS: Record<string, { src: string; alt: string }> = {
  "bluebonnet-hills-memorial-park": BLUEBONNET_HERO,
  "sparkman-hillcrest-memorial-park": SPARKMAN_HERO,
  "restland-memorial-park": RESTLAND_HERO,
  "laurel-land-memorial-park-dallas": LAUREL_LAND_HERO,
  "rest-haven-memorial-park": RESTHAVEN_HERO,
};

const pictured = Object.keys(PHOTOS)
  .map((slug) => FLAGSHIP_CEMETERIES.find((c) => c.slug === slug))
  .filter((c): c is (typeof FLAGSHIP_CEMETERIES)[number] => Boolean(c));
const listed = FLAGSHIP_CEMETERIES.filter((c) => !PHOTOS[c.slug]);

const groups = [
  { label: "Dallas–Fort Worth", items: listed.filter((c) => c.region === "Dallas–Fort Worth") },
  { label: "Houston, Austin and East Texas", items: listed.filter((c) => c.region !== "Dallas–Fort Worth") },
].filter((g) => g.items.length > 0);

const eyebrow = "text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground";

const BuyCemeteryProfiles = () => (
  <section aria-labelledby="buy-cemeteries-heading" className="border-t border-foreground/15 bg-background">
    <div className="mx-auto w-full max-w-(--breakpoint-2xl) px-6 py-14 sm:py-20 lg:px-10">
      <div className="grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-12">
        <div className="lg:col-span-7">
          <p className={eyebrow}>Cemetery profiles</p>
          <h2 id="buy-cemeteries-heading" className="mt-3 font-display text-4xl leading-none text-foreground sm:text-5xl lg:text-6xl">
            The cemeteries families<br className="hidden sm:block" /> <span className="italic text-primary">ask for most.</span>
          </h2>
        </div>
        <p className="text-base leading-relaxed text-muted-foreground lg:col-span-5">
          Each profile covers the sections, the property types and the cemetery’s transfer steps, so you can read about the grounds before you ask about a space.
        </p>
      </div>

      <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-12">
        {pictured.map((c, i) => (
          <li key={c.slug} className={i === 0 ? "sm:col-span-2 lg:col-span-6 lg:row-span-2" : "lg:col-span-3"}>
            <Link to={`/cemeteries/${c.slug}`} className="group flex h-full flex-col">
              <div className={`overflow-hidden bg-muted ${i === 0 ? "lg:flex-1" : ""}`}>
                <img
                  src={PHOTOS[c.slug]!.src}
                  alt={PHOTOS[c.slug]!.alt}
                  loading="lazy"
                  width={i === 0 ? 1200 : 600}
                  height={i === 0 ? 800 : 450}
                  className={`w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${i === 0 ? "aspect-[3/2] lg:aspect-auto lg:h-full" : "aspect-[4/3]"}`}
                />
              </div>
              <p className={`${eyebrow} mt-4`}>{c.city}</p>
              <p className={`mt-1.5 flex items-start justify-between gap-3 font-display leading-tight text-foreground ${i === 0 ? "text-2xl sm:text-3xl" : "text-xl"}`}>
                {c.name}
                <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
              </p>
              <p className="mt-1.5 text-sm leading-snug text-muted-foreground">{c.tagline}</p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-16 border-t border-foreground/15 pt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h3 className="font-display text-3xl text-foreground sm:text-4xl">More profiles, by area</h3>
          <Link to="/cemeteries" className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary">
            All Texas cemeteries <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-8 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {groups.map((g) => (
            <div key={g.label}>
              <p className={`${eyebrow} border-b border-foreground/20 pb-3`}>{g.label}</p>
              <ul>
                {g.items.map((c) => (
                  <li key={c.slug} className="border-b border-foreground/10">
                    <Link to={`/cemeteries/${c.slug}`} className="group grid grid-cols-[1fr_auto] items-center gap-x-6 py-4">
                      <span>
                        <span className="block font-display text-xl leading-tight text-foreground transition-colors group-hover:text-primary">{c.name}</span>
                        <span className="mt-1 block text-sm leading-snug text-muted-foreground">{c.city} · {c.tagline}</span>
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
);

export default BuyCemeteryProfiles;
