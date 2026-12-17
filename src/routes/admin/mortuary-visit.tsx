import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import MortuaryVisit from "@/pages/MortuaryVisit";

export const Route = createFileRoute("/admin/mortuary-visit")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: MortuaryVisit,
});
