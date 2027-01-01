import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import { ALL_TEXAS, BY_OWNER_PATH } from "@/lib/publicListings";
import { getPublicListings } from "@/lib/publicListings.functions";
import ByOwnerPlotsPage from "@/pages/ByOwnerPlotsPage";

export const Route = createFileRoute("/cemetery-plots-for-sale-by-owner-texas")({
  // A few of the properties owners have listed with us across Texas, sent with the page so search engines read them.
  loader: async () => ({ listings: await getPublicListings({ data: { city: ALL_TEXAS } }) }),
  head: () => headFor(BY_OWNER_PATH),
  component: ByOwnerPlotsPage,
});
