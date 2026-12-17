import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import AgentDashboard from "@/pages/AgentDashboard";

export const Route = createFileRoute("/agent")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: AgentDashboard,
});
