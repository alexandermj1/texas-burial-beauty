import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { testLoginOpen, testLoginSession } from "@/lib/fieldTestLogin.server";

export const Route = createFileRoute("/api/public/field/test-login")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "fieldTestLogin",
        summary: "Preview-only test sign-in for the unpublished phone app; never answers on the published site.",
        public: true,
        output: z.object({ accessToken: z.string(), refreshToken: z.string() }),
        handler: async ({ request }) => {
          if (!testLoginOpen(request)) throw apiError(404, "Not found");
          return testLoginSession();
        },
      }),
    ),
  },
});
