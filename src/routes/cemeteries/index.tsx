import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import CemeteryDirectory from "@/pages/CemeteryDirectory";

export const Route = createFileRoute("/cemeteries/")({
  head: () => headFor("/cemeteries"),
  component: CemeteryDirectory,
});
