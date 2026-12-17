import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import PropertyTypes from "@/pages/PropertyTypes";

export const Route = createFileRoute("/property-types")({
  head: () => headFor("/property-types"),
  component: PropertyTypes,
});
