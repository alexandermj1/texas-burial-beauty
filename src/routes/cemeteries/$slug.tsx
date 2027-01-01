import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { CEMETERY_REDIRECTS } from "@/data/cemeteryRedirects";
import { routeHead } from "@/lib/routeHead";
import CemeteryDetail from "@/pages/CemeteryDetail";

export const Route = createFileRoute("/cemeteries/$slug")({
  loader: async ({ params }) => {
    // An old address for a cemetery we still have: straight to its page today.
    const successor = CEMETERY_REDIRECTS[params.slug];
    if (successor) {
      throw redirect({ to: "/cemeteries/$slug", params: { slug: successor }, replace: true, statusCode: 301 });
    }
    const { cemeteryRouteMeta } = await import("@/lib/cemeteryRouteMeta");
    const meta = cemeteryRouteMeta(params.slug);
    // No such cemetery and no successor: an honest "page not found", not the directory.
    if (!meta) throw notFound();
    return routeHead(meta);
  },
  head: ({ loaderData }) => loaderData ?? { meta: [{ title: "Page not found" }, { name: "robots", content: "noindex,nofollow" }] },
  component: CemeteryDetail,
});
