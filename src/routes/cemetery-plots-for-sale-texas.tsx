import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import GuideBuyingCemeteryPlot from "@/pages/GuideBuyingCemeteryPlot";

export const Route = createFileRoute("/cemetery-plots-for-sale-texas")({
  head: () => headFor("/cemetery-plots-for-sale-texas"),
  component: GuideBuyingCemeteryPlot,
});
