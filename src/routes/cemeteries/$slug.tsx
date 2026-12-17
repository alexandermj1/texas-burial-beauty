import { createFileRoute, redirect } from "@tanstack/react-router";
import { routeHead } from "@/lib/routeHead";
import CemeteryDetail from "@/pages/CemeteryDetail";

export const Route = createFileRoute("/cemeteries/$slug")({
  loader: async ({ params }) => {
    // Duplicate registry name for the Rockwall park: one canonical page.
    if (params.slug === "rest-haven-cemetery-rockwall") {
      throw redirect({ to: "/cemeteries/$slug", params: { slug: "rest-haven-memorial-park" }, replace: true, statusCode: 301 });
    }
    const { cemeteryRouteMeta } = await import("@/lib/cemeteryRouteMeta");
    const meta = cemeteryRouteMeta(params.slug);
    // Unknown cemetery: back to the directory, as the page itself does.
    if (!meta) throw redirect({ to: "/cemeteries", replace: true });
    return routeHead(meta);
  },
  head: ({ loaderData }) => loaderData ?? {},
  component: CemeteryDetail,
});
