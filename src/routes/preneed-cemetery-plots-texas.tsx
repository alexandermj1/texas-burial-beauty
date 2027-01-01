import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import { ALL_TEXAS } from "@/lib/publicListings";
import { getPublicListings } from "@/lib/publicListings.functions";
import GuidePreneedCemeteryPlots from "@/pages/GuidePreneedCemeteryPlots";

export const Route = createFileRoute("/preneed-cemetery-plots-texas")({
  // A few of the properties we hold across Texas today, sent with the page so search engines read them.
  loader: async () => ({ listings: await getPublicListings({ data: { city: ALL_TEXAS } }) }),
  head: () => headFor("/preneed-cemetery-plots-texas"),
  component: GuidePreneedCemeteryPlots,
});
