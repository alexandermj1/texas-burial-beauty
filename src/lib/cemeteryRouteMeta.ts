// SEO metadata for /cemeteries/:slug, loaded on demand by that route so the
// cemetery registry and flagship write-ups stay out of the first page load.
import { bayCemeteries } from "@/data/cemeteries";
import { FLAGSHIP_CEMETERIES } from "@/data/flagshipCemeteries";
import { ELIGIBILITY_ONLY } from "@/data/cemeteryRedirects";
import type { RouteMeta } from "@/lib/routeMeta";

export const cemeterySlug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** The fullest title that fits a search result, so none is cut off mid-word. */
const fitTitle = (options: string[]): string => options.find((t) => t.length <= 60) ?? options[options.length - 1] ?? "";

/** `forSale`: we hold listed property there today, so the standard title may say "Plots for Sale". */
export function cemeteryRouteMeta(slug: string, forSale = false): RouteMeta | null {
  const path = `/cemeteries/${slug}`;
  const flagship = FLAGSHIP_CEMETERIES.find((f) => f.slug === slug);
  if (flagship) return { path, title: flagship.seo.title, description: flagship.seo.description };
  const c = bayCemeteries.find((b) => cemeterySlug(b.name) === slug);
  if (!c) return null;
  const programme = ELIGIBILITY_ONLY[slug];
  if (programme) {
    return {
      path,
      title: fitTitle([`${c.name} | Burial Eligibility`, `${c.name} | Eligibility`, c.name]),
      description: `${c.name} in ${c.city}, Texas: address, directions and where to check burial eligibility. Burial here is by eligibility; no private plots are resold.`,
    };
  }
  return {
    path,
    title: fitTitle([
      ...(forSale ? [`${c.name} Plots for Sale | ${c.city}, TX`, `${c.name} Plots for Sale`] : []),
      `${c.name} | Cemetery Plots in ${c.city}, TX`,
      `${c.name} | Plots in ${c.city}, TX`,
      `${c.name} | ${c.city}, TX`,
      c.name,
    ]),
    description: `Cemetery plots, niches and crypts available at ${c.name} in ${c.city}, Texas. Below-market resale through trusted brokers.`,
  };
}
