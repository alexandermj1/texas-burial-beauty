import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import GuideCemeteryPlotScams from "@/pages/GuideCemeteryPlotScams";

export const Route = createFileRoute("/cemetery-plot-scams")({
  head: () => headFor("/cemetery-plot-scams"),
  component: GuideCemeteryPlotScams,
});
