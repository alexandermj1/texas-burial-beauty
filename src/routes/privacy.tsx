import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import Privacy from "@/pages/Privacy";

export const Route = createFileRoute("/privacy")({
  head: () => headFor("/privacy"),
  component: Privacy,
});
