import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, isNotFound } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { FORUM_PUBLIC_ENABLED } from "../lib/forumAvailability";
import { STATIC_ROUTES } from "@/lib/routeMeta";
import { routeTree } from "@/routeTree.gen";

describe("forum launch hold", () => {
  it("keeps the community forum off the public site for now", async () => {
    expect(FORUM_PUBLIC_ENABLED).toBe(false);
    expect(STATIC_ROUTES.some((route) => route.path.startsWith("/community"))).toBe(false);
    for (const path of ["/community", "/community/some-question"]) {
      const router = createRouter({
        routeTree,
        context: { queryClient: new QueryClient() },
        history: createMemoryHistory({ initialEntries: [path] }),
      });
      await router.load();
      expect(router.state.matches.some((m) => isNotFound(m.error))).toBe(true);
    }
  });
});
