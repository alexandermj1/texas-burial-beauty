import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import GuidePlanningFuneralTexas from "@/pages/GuidePlanningFuneralTexas";

export const Route = createFileRoute("/guides/planning-a-funeral-in-texas")({
  head: () => headFor("/guides/planning-a-funeral-in-texas"),
  component: GuidePlanningFuneralTexas,
});
