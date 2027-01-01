import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import { getPublicListings } from "@/lib/publicListings.functions";
import CityPlotsPage from "@/pages/CityPlotsPage";

export const Route = createFileRoute("/cemetery-plots-for-sale-houston")({
  // A few of the properties we hold in this area today, sent with the page so search engines read them.
  loader: async () => ({ listings: await getPublicListings({ data: { city: "houston" } }) }),
  head: () => headFor("/cemetery-plots-for-sale-houston"),
  component: CityPlotsPage,
});
