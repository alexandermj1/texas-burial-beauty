import { createFileRoute } from "@tanstack/react-router";
import { NOINDEX_HEAD } from "@/lib/routeHead";
import FileViewer from "@/pages/FileViewer";

export const Route = createFileRoute("/file-viewer")({
  // Private page: drawn in the browser only, as before the move to server rendering.
  ssr: false,
  head: () => NOINDEX_HEAD,
  component: FileViewer,
});
