import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import SellerPortal from "@/pages/SellerPortal";

export const Route = createFileRoute("/seller-portal/")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: SellerPortal,
});
