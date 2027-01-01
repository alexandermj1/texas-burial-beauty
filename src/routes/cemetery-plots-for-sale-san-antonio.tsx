import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import { getPublicListings } from "@/lib/publicListings.functions";
import CityPlotsPage from "@/pages/CityPlotsPage";

export const Route = createFileRoute("/cemetery-plots-for-sale-san-antonio")({
  // A few of the properties we hold in this area today, sent with the page so search engines read them.
  loader: async () => ({ listings: await getPublicListings({ data: { city: "san-antonio" } }) }),
  head: () => headFor("/cemetery-plots-for-sale-san-antonio"),
  component: CityPlotsPage,
});
