import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import CreateListing from "@/pages/CreateListing";

export const Route = createFileRoute("/edit-listing/$id")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: CreateListing,
});
