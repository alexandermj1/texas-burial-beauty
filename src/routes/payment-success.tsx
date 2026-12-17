import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import PaymentSuccess from "@/pages/PaymentSuccess";

export const Route = createFileRoute("/payment-success")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: PaymentSuccess,
});
