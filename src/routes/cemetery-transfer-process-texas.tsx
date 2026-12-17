import { createFileRoute } from "@tanstack/react-router";
import { headFor } from "@/lib/routeHead";
import GuideCemeteryTransferProcess from "@/pages/GuideCemeteryTransferProcess";

export const Route = createFileRoute("/cemetery-transfer-process-texas")({
  head: () => headFor("/cemetery-transfer-process-texas"),
  component: GuideCemeteryTransferProcess,
});
