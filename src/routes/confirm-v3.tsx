import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import OwnershipConfirmV3 from "@/pages/OwnershipConfirmV3";

export const Route = createFileRoute("/confirm-v3")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: OwnershipConfirmV3,
});
