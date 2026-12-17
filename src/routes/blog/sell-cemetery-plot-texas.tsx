import { createFileRoute, redirect } from "@tanstack/react-router";

// Retired address: visitors and search engines are sent on to the current page.
export const Route = createFileRoute("/blog/sell-cemetery-plot-texas")({
  beforeLoad: () => {
    throw redirect({ to: "/sell-cemetery-plot-texas", replace: true, statusCode: 301 });
  },
});
