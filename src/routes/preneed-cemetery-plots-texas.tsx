import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import GuidePreneedCemeteryPlots from "@/pages/GuidePreneedCemeteryPlots";

export const Route = createFileRoute("/preneed-cemetery-plots-texas")({
  head: () => headFor("/preneed-cemetery-plots-texas"),
  component: GuidePreneedCemeteryPlots,
});
