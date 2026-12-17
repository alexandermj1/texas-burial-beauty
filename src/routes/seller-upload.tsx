import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import SellerIntakeUpload from "@/pages/SellerIntakeUpload";

export const Route = createFileRoute("/seller-upload")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: SellerIntakeUpload,
});
