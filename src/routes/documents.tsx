import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import SellerDocuments from "@/pages/SellerDocuments";

export const Route = createFileRoute("/documents")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: SellerDocuments,
});
