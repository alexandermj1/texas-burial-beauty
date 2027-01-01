import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { CEMETERY_REDIRECTS, ELIGIBILITY_ONLY } from "@/data/cemeteryRedirects";
import { routeHead } from "@/lib/routeHead";
import { NO_LISTINGS } from "@/lib/publicListings";
import { getPublicListings } from "@/lib/publicListings.functions";
import CemeteryDetail from "@/pages/CemeteryDetail";

export const Route = createFileRoute("/cemeteries/$slug")({
  loader: async ({ params }) => {
    // An old address for a cemetery we still have: straight to its page today.
    const successor = CEMETERY_REDIRECTS[params.slug];
    if (successor) {
      throw redirect({ to: "/cemeteries/$slug", params: { slug: successor }, replace: true, statusCode: 301 });
    }
    const { cemeteryRouteMeta } = await import("@/lib/cemeteryRouteMeta");
    // No such cemetery and no successor: an honest "page not found", not the directory.
    if (!cemeteryRouteMeta(params.slug)) throw notFound();
    // A few of the properties we hold here today, sent with the page so search engines read them.
    const listings = ELIGIBILITY_ONLY[params.slug] ? NO_LISTINGS : await getPublicListings({ data: { slug: params.slug } });
    return { head: routeHead(cemeteryRouteMeta(params.slug, listings.listings.length > 0)!), listings };
  },
  head: ({ loaderData }) => loaderData?.head ?? { meta: [{ title: "Page not found" }, { name: "robots", content: "noindex,nofollow" }] },
  component: CemeteryDetail,
});
