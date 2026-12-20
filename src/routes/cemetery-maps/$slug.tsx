import { createFileRoute, redirect } from "@tanstack/react-router";
import { routeHead } from "@/lib/routeHead";
import { cemeteryMapMeta } from "@/data/cemeteryMaps";
import CemeteryMapPage from "@/pages/CemeteryMapPage";

export const Route = createFileRoute("/cemetery-maps/$slug")({
  // ?section=<id> opens the map with that section lit up.
  validateSearch: (search: Record<string, unknown>): { section?: string } => {
    const s = search["section"];
    return typeof s === "string" && s ? { section: s } : {};
  },
  loader: ({ params }) => {
    const meta = cemeteryMapMeta(params.slug);
    // Unknown cemetery: back to the list of maps.
    if (!meta) throw redirect({ to: "/cemetery-maps", replace: true });
    return routeHead(meta);
  },
  head: ({ loaderData }) => loaderData ?? {},
  component: CemeteryMapPage,
});
