import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import SellerPortalMobileUpload from "@/pages/SellerPortalMobileUpload";

export const Route = createFileRoute("/seller-portal/upload/mobile")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: SellerPortalMobileUpload,
});
