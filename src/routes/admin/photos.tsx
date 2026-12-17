import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import PhotoLibrary from "@/pages/admin/PhotoLibrary";

export const Route = createFileRoute("/admin/photos")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: PhotoLibrary,
});
