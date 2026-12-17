// SEO metadata for /cemeteries/:slug, loaded on demand by that route so the
// cemetery registry and flagship write-ups stay out of the first page load.
import { bayCemeteries } from "@/data/cemeteries";
import { FLAGSHIP_CEMETERIES } from "@/data/flagshipCemeteries";
import type { RouteMeta } from "@/lib/routeMeta";

export const cemeterySlug = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function cemeteryRouteMeta(slug: string): RouteMeta | null {
  const path = `/cemeteries/${slug}`;
  const flagship = FLAGSHIP_CEMETERIES.find((f) => f.slug === slug);
  if (flagship) return { path, title: flagship.seo.title, description: flagship.seo.description };
  const c = bayCemeteries.find((b) => cemeterySlug(b.name) === slug);
  if (!c) return null;
  return {
    path,
    title: `${c.name} | Cemetery Plots in ${c.city}, TX`,
    description: `Cemetery plots, niches and crypts available at ${c.name} in ${c.city}, Texas. Below-market resale through trusted brokers.`,
  };
}
