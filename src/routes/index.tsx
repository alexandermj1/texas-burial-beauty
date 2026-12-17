import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import Index from "@/pages/Index";

export const Route = createFileRoute("/")({
  head: () => headFor("/"),
  component: Index,
});
