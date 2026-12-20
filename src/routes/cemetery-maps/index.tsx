import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import CemeteryMapFinder from "@/pages/CemeteryMapFinder";

export const Route = createFileRoute("/cemetery-maps/")({
  head: () => headFor("/cemetery-maps"),
  component: CemeteryMapFinder,
});
