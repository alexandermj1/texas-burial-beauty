import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import SignPurchaseAgreement from "@/pages/SignPurchaseAgreement";

export const Route = createFileRoute("/purchase-agreement/$token")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: SignPurchaseAgreement,
});
