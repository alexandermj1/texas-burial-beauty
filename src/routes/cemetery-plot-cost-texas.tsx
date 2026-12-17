import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import GuideCemeteryPlotCost from "@/pages/GuideCemeteryPlotCost";

export const Route = createFileRoute("/cemetery-plot-cost-texas")({
  head: () => headFor("/cemetery-plot-cost-texas"),
  component: GuideCemeteryPlotCost,
});
