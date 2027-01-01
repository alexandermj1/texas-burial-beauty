import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { routeHead } from "@/lib/routeHead";
import { cemeteryMapMeta } from "@/data/cemeteryMaps";
import { MAP_PAGES_LIVE } from "@/data/mapPagesLive";
import { MAP_REDIRECTS } from "@/data/cemeteryRedirects";
import CemeteryMapPage from "@/pages/CemeteryMapPage";

export const Route = createFileRoute("/cemetery-maps/$slug")({
  // ?section=<id> opens the map with that section lit up.
  validateSearch: (search: Record<string, unknown>): { section?: string } => {
    const s = search["section"];
    return typeof s === "string" && s ? { section: s } : {};
  },
  loader: ({ params }) => {
    // Map pages are switched off for now (MAP_PAGES_LIVE).
    if (!MAP_PAGES_LIVE) {
      // A map people still search for: show them that cemetery's page meanwhile.
      const cemetery = MAP_REDIRECTS[params.slug];
      if (cemetery) throw redirect({ to: "/cemeteries/$slug", params: { slug: cemetery }, replace: true, statusCode: 302 });
      throw notFound();
    }
    const meta = cemeteryMapMeta(params.slug);
    // Unknown cemetery: back to the list of maps.
    if (!meta) throw redirect({ to: "/cemetery-maps", replace: true });
    const head = routeHead(meta);
    // Points search engines from the page to its printable PDF.
    return {
      ...head,
      links: [...head.links, { rel: "alternate", type: "application/pdf", href: meta.pdf, title: `${meta.name} section map (PDF)` }],
    };
  },
  head: ({ loaderData }) => loaderData ?? { meta: [{ title: "Page not found" }, { name: "robots", content: "noindex,nofollow" }] },
  component: CemeteryMapPage,
});
