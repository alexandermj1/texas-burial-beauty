import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import CityPlotsPage from "@/pages/CityPlotsPage";

export const Route = createFileRoute("/cemetery-plots-for-sale-san-antonio")({
  head: () => headFor("/cemetery-plots-for-sale-san-antonio"),
  component: CityPlotsPage,
});
