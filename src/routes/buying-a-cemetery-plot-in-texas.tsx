import { createFileRoute, redirect } from "@tanstack/react-router";

// Retired address: visitors and search engines are sent on to the current page.
export const Route = createFileRoute("/buying-a-cemetery-plot-in-texas")({
  beforeLoad: () => {
    throw redirect({ to: "/cemetery-plots-for-sale-texas", replace: true, statusCode: 301 });
  },
});
