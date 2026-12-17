import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import PaymentCancelled from "@/pages/PaymentCancelled";

export const Route = createFileRoute("/payment-cancelled")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: PaymentCancelled,
});
