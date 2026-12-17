import { createFileRoute, redirect } from "@tanstack/react-router";

// Retired address: visitors and search engines are sent on to the current page.
export const Route = createFileRoute("/properties-2")({
  beforeLoad: () => {
    throw redirect({ to: "/buy", hash: "buyer-inquiry", replace: true, statusCode: 301 });
  },
});
