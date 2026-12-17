import { createFileRoute, notFound } from "@tanstack/react-router";
import { FORUM_PUBLIC_ENABLED } from "@/lib/forumAvailability";
import CommunityForum from "@/pages/CommunityForum";

export const Route = createFileRoute("/community/")({
  // The forum stays off the public site until launch: its addresses are "not found".
  beforeLoad: () => {
    if (!FORUM_PUBLIC_ENABLED) throw notFound();
  },
  component: CommunityForum,
});
