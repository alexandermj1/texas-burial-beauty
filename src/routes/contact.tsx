import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import Contact from "@/pages/Contact";

export const Route = createFileRoute("/contact")({
  head: () => headFor("/contact"),
  component: Contact,
});
