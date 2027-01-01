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

/**
 * Keeps a description within the length search results show, ending on a whole
 * sentence or clause instead of cutting a word off with three dots.
 */
export function seoDescription(text: string): string {
  if (text.length <= 160) return text;
  const head = text.slice(0, 160);
  const sentence = Math.max(head.lastIndexOf(". "), head.lastIndexOf("? "));
  if (sentence >= 90) return head.slice(0, sentence + 1);
  const clause = Math.max(head.lastIndexOf(", "), head.lastIndexOf("; "), head.lastIndexOf(" — "));
  const cut = clause >= 90 ? clause : head.lastIndexOf(" ");
  return head.slice(0, cut).replace(/[\s,;:—–-]+$/, "") + ".";
}

export function routeHead(meta: RouteMeta): RouteHead {
  const url = SITE_URL + meta.path;
  const title = meta.title;
  const description = seoDescription(meta.description);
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
