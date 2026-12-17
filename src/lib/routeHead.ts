// Builds the <head> tags a route sends in its server-rendered HTML, so search
// engines, social previews and AI readers get each page's own title,
// description and canonical address without running JavaScript.
import { STATIC_ROUTES, type RouteMeta } from "@/lib/routeMeta";

export const SITE_URL = "https://texascemeterybrokers.com";
const DEFAULT_OG = `${SITE_URL}/images/og-default.jpg`;

export type RouteHead = {
  meta: Array<Record<string, string>>;
  links: Array<Record<string, string>>;
};

export function routeHead(meta: RouteMeta): RouteHead {
  const url = SITE_URL + meta.path;
  const title = !meta.preserveTitle && meta.title.length > 60 ? meta.title.slice(0, 57) + "..." : meta.title;
  const description = meta.description.length > 160 ? meta.description.slice(0, 157) + "..." : meta.description;
  const image = meta.ogImage ?? DEFAULT_OG;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:url", content: url },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:image", content: image },
      { property: "og:type", content: meta.type ?? "website" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

/** Head tags for a public page listed in STATIC_ROUTES. */
export function headFor(path: string): RouteHead {
  const meta = STATIC_ROUTES.find((r) => r.path === path);
  if (!meta) throw new Error(`No SEO metadata for ${path} in src/lib/routeMeta.ts`);
  return routeHead(meta);
}

/** Private pages (dashboards, signing links, uploads) stay out of search results. */
export const NOINDEX_HEAD: RouteHead = {
  meta: [{ name: "robots", content: "noindex,nofollow" }],
  links: [],
};
