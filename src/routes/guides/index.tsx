import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import Guides from "@/pages/Guides";

export const Route = createFileRoute("/guides/")({
  head: () => headFor("/guides"),
  component: Guides,
});
