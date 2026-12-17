// Test helper: renders a component inside a real in-memory router, so Link,
// useLocation, useSearchParams and friends work without a browser address bar.
import type { ReactNode } from "react";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

/** Resolves to an element that renders `ui` at `path`; await it before render(). */
export async function withRouter(ui: ReactNode, path = "/") {
  const rootRoute = createRootRoute({ component: () => <>{ui}</> });
  const anyPath = createRoute({ getParentRoute: () => rootRoute, path: "$", component: () => null });
  const router = createRouter({
    routeTree: rootRoute.addChildren([anyPath]),
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  return <RouterProvider router={router} />;
}
