import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import BuyProperty from "@/pages/BuyProperty";

export const Route = createFileRoute("/buy")({
  head: () => headFor("/buy"),
  component: BuyProperty,
});
