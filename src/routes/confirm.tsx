import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import OwnershipConfirm from "@/pages/OwnershipConfirm";

export const Route = createFileRoute("/confirm")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: OwnershipConfirm,
});
