import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import ThankYouBuyer from "@/pages/ThankYouBuyer";

export const Route = createFileRoute("/thank-you/buyer")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: ThankYouBuyer,
});
