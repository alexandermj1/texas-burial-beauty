import { createFileRoute, redirect } from "@tanstack/react-router";

// Retired address: visitors and search engines are sent on to the current page.
export const Route = createFileRoute("/cemetery-plot-value-calculator")({
  beforeLoad: () => {
    throw redirect({ to: "/cemetery-plot-cost-texas", hash: "plot-value-calculator", replace: true, statusCode: 301 });
  },
});
