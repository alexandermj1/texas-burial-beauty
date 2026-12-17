import { createFileRoute, notFound } from "@tanstack/react-router";
import { FORUM_PUBLIC_ENABLED } from "@/lib/forumAvailability";
import ForumThread from "@/pages/ForumThread";

export const Route = createFileRoute("/community/$slug")({
  // The forum stays off the public site until launch: its addresses are "not found".
  beforeLoad: () => {
    if (!FORUM_PUBLIC_ENABLED) throw notFound();
  },
  component: ForumThread,
});
