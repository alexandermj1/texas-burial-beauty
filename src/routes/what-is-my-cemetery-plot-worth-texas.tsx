import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import GuideCemeteryPlotWorth from "@/pages/GuideCemeteryPlotWorth";

export const Route = createFileRoute("/what-is-my-cemetery-plot-worth-texas")({
  head: () => headFor("/what-is-my-cemetery-plot-worth-texas"),
  component: GuideCemeteryPlotWorth,
});
