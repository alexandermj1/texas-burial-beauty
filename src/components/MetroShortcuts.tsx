import { Link } from "@/lib/router-compat";
import { ArrowUpRight } from "lucide-react";
import dallasPhoto from "@/assets/dallas-skyline.png.asset.json";
import houstonPhoto from "@/assets/houston-skyline.png.asset.json";
import austinPhoto from "@/assets/austin-skyline.webp.asset.json";
import sanAntonioPhoto from "@/assets/san-antonio-riverwalk.webp.asset.json";

/**
 * The four metro areas with their own city page, shown as photo thumbnails.
 * Shared by the home page and the buy page so both stay identical.
 */
export const METROS = [
  { name: "Dallas–Fort Worth", short: "Dallas", slug: "dallas", desc: "Restland, Hillcrest, Sparkman/Hillcrest, Laurel Land", photo: dallasPhoto.url, alt: "Downtown Dallas skyline at dusk with Reunion Tower reflected in the Trinity River", position: "62% center" },
  { name: "Greater Houston", short: "Houston", slug: "houston", desc: "Forest Park, Memorial Oaks, Earthman, Brookside", photo: houstonPhoto.url, alt: "Downtown Houston skyline at night above Buffalo Bayou", position: "50% center" },
  { name: "Austin", short: "Austin", slug: "austin", desc: "Cook-Walden, Capital Memorial Gardens", photo: austinPhoto.url, alt: "Downtown Austin skyline reflected in Lady Bird Lake at dusk", position: "50% center" },
  { name: "San Antonio", short: "San Antonio", slug: "san-antonio", desc: "Mission Burial Park, Sunset Memorial Park", photo: sanAntonioPhoto.url, alt: "The San Antonio River Walk with its arched stone bridges and cypress trees", position: "50% center" },
];

export const metroHref = (slug: string) => `/cemetery-plots-for-sale-${slug}`;
export const regionHref = (base: string, name: string) => `${base}?region=${encodeURIComponent(name)}`;

const MetroShortcuts = ({ links = "both", className = "" }: { links?: "both" | "buy"; className?: string }) => (
  <ul className={`grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 ${className}`}>
    {METROS.map((m) => (
      <li key={m.slug}>
        <Link to={metroHref(m.slug)} className="group block" aria-label={`Cemetery plots for sale in ${m.name}`}>
          <div className="overflow-hidden bg-muted">
            <img
              src={m.photo}
              alt={m.alt}
              loading="lazy"
              width={600}
              height={450}
              style={{ objectPosition: m.position }}
              className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
          </div>
          <p className="mt-4 flex items-center justify-between gap-2 font-display text-lg leading-tight text-foreground sm:text-xl">
            {m.name}
            <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
          </p>
        </Link>
        <p className="mt-1.5 text-sm leading-snug text-muted-foreground">{m.desc}</p>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link to={regionHref("/cemeteries", m.name)} className="text-foreground underline underline-offset-4 hover:text-primary">{links === "buy" ? `Cemeteries in ${m.short}` : `Buy in ${m.short}`}</Link>
          {links === "both" && (
            <Link to={regionHref("/sell", m.name)} className="text-foreground underline underline-offset-4 hover:text-primary">Sell in {m.short}</Link>
          )}
        </p>
      </li>
    ))}
  </ul>
);

export default MetroShortcuts;
