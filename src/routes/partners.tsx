import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import Partners from "@/pages/Partners";

export const Route = createFileRoute("/partners")({
  head: () => headFor("/partners"),
  component: Partners,
});
