import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import GuideSellingCemeteryPlot from "@/pages/GuideSellingCemeteryPlot";

export const Route = createFileRoute("/sell-cemetery-plot-texas")({
  head: () => headFor("/sell-cemetery-plot-texas"),
  component: GuideSellingCemeteryPlot,
});
