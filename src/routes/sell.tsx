import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import SellProperty from "@/pages/SellProperty";

export const Route = createFileRoute("/sell")({
  head: () => headFor("/sell"),
  component: SellProperty,
});
