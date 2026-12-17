import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import GlendaleScan from "@/pages/GlendaleScan";

export const Route = createFileRoute("/admin/glendale-scan")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: GlendaleScan,
});
