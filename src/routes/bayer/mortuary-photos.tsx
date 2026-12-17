import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import MortuaryPhotos from "@/pages/MortuaryPhotos";

export const Route = createFileRoute("/bayer/mortuary-photos")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: MortuaryPhotos,
});
