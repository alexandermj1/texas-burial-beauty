import { useEffect } from "react";
import { STATIC_ROUTES } from "@/lib/routeMeta";
import { seoDescription } from "@/lib/routeHead";

const SITE_URL = "https://texascemeterybrokers.com";
const DEFAULT_OG = `${SITE_URL}/images/og-default.jpg`;
const SITE_NAME = "Texas Cemetery Brokers";

export interface SeoProps {
  title: string;
  /** Keep an intentional long editorial title intact rather than cutting a word. */
  preserveTitle?: boolean;
  description: string;
  /** Canonical path beginning with "/" — full URL is built from SITE_URL. */
  path?: string;
  image?: string;
  /** Either "website" or "article". */
  type?: "website" | "article";
  /** Optional structured data objects (JSON-LD). */
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
  /** Set true for auth/dashboard pages so search engines do not index them. */
  noindex?: boolean;
}

const upsertMeta = (
  attr: "name" | "property",
  key: string,
  content: string,
) => {
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  );
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
};

const upsertLink = (rel: string, href: string) => {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
};

/** JSON-LD is written into the page itself so it is present in the build-time HTML. */
const jsonLdText = (d: Record<string, unknown>) => JSON.stringify(d).replace(/</g, "\\u003c");

/**
 * Per-route SEO. Mutates document.head to set title, description, canonical,
 * Open Graph, Twitter Card, robots, and optional JSON-LD structured data.
 *
 * Use one <Seo /> per page near the top of the returned tree.
 */
const Seo = ({
  title,
  description,
  path = "/",
  image = DEFAULT_OG,
  type = "website",
  jsonLd,
  noindex = false,
}: SeoProps) => {
  useEffect(() => {
    // A page listed in routeMeta keeps the title and description the server sent,
    // so the browser tab and the search result never disagree.
    const served = STATIC_ROUTES.find((r) => r.path === path);
    const fullTitle = served?.title ?? title;
    const desc = seoDescription(served?.description ?? description);
    const url = SITE_URL + (path.startsWith("/") ? path : "/" + path);

    document.title = fullTitle;

    upsertMeta("name", "description", desc);
    upsertMeta("name", "robots", noindex ? "noindex,nofollow" : "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1");

    upsertLink("canonical", url);

    upsertMeta("property", "og:title", fullTitle);
    upsertMeta("property", "og:description", desc);
    upsertMeta("property", "og:type", type);
    upsertMeta("property", "og:url", url);
    upsertMeta("property", "og:image", image);
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:locale", "en_US");

    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", fullTitle);
    upsertMeta("name", "twitter:description", desc);
    upsertMeta("name", "twitter:image", image);
  }, [title, description, path, image, type, noindex]);

  if (!jsonLd) return null;
  return (
    <>
      {(Array.isArray(jsonLd) ? jsonLd : [jsonLd]).map((d, i) => (
        <script key={i} type="application/ld+json" data-seo="page" dangerouslySetInnerHTML={{ __html: jsonLdText(d) }} />
      ))}
    </>
  );
};

export default Seo;
export { SITE_URL, SITE_NAME };
