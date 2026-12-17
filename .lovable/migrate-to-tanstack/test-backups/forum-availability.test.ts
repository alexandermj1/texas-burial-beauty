import { describe, expect, it } from "vitest";
import { FORUM_PUBLIC_ENABLED } from "../lib/forumAvailability";
import { STATIC_ROUTES } from "../../scripts/route-meta";
import { loadForum } from "../../scripts/prerender-plugin";

describe("forum launch hold", () => {
  it("keeps the community forum off the public site for now", async () => {
    expect(FORUM_PUBLIC_ENABLED).toBe(false);
    expect(STATIC_ROUTES.some((route) => route.path.startsWith("/community"))).toBe(false);
    expect(await loadForum(process.cwd())).toBeNull();
  });
});