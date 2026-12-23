import { createFileRoute, notFound } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import { MAP_PAGES_LIVE } from "@/data/mapPagesLive";
import CemeteryMapFinder from "@/pages/CemeteryMapFinder";

const HIDDEN_HEAD = { meta: [{ title: "Page not found" }, { name: "robots", content: "noindex,nofollow" }] };

export const Route = createFileRoute("/cemetery-maps/")({
  loader: () => {
    // Map pages are switched off for now (MAP_PAGES_LIVE).
    if (!MAP_PAGES_LIVE) throw notFound();
    return null;
  },
  head: () => (MAP_PAGES_LIVE ? headFor("/cemetery-maps") : HIDDEN_HEAD),
  component: CemeteryMapFinder,
});
