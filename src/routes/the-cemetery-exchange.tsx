import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import CemeteryExchangeRecommendation from "@/pages/CemeteryExchangeRecommendation";

export const Route = createFileRoute("/the-cemetery-exchange")({
  head: () => headFor("/the-cemetery-exchange"),
  component: CemeteryExchangeRecommendation,
});
