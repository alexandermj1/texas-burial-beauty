import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import Team from "@/pages/Team";

export const Route = createFileRoute("/team")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: Team,
});
