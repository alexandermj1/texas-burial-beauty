import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import TexasCemeteryPlotStatistics from "@/pages/TexasCemeteryPlotStatistics";

export const Route = createFileRoute("/texas-cemetery-plot-statistics")({
  head: () => headFor("/texas-cemetery-plot-statistics"),
  component: TexasCemeteryPlotStatistics,
});
