import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import GuideCemeteryBroker from "@/pages/GuideCemeteryBroker";

export const Route = createFileRoute("/guides/what-does-a-cemetery-broker-do")({
  head: () => headFor("/guides/what-does-a-cemetery-broker-do"),
  component: GuideCemeteryBroker,
});
