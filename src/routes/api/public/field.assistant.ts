import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiHandlers, apiPost } from "@/lib/api-route";
import { FieldAnswer } from "@/lib/api-schemas/field";
import { teamMember } from "@/lib/fieldApp.server";
import { answer } from "@/lib/fieldAssistant.server";

export const Route = createFileRoute("/api/public/field/assistant")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "askFieldAssistant",
        summary: "Ask the team assistant about the price sheet, cemeteries, holds, agreements or the office.",
        input: z.object({
          messages: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(4000) })).min(1).max(30),
          latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional(),
        }),
        output: FieldAnswer,
        handler: async ({ input, supabase, userId, request }) => {
          const me = await teamMember(supabase, userId);
          const place = input.latitude != null && input.longitude != null ? { latitude: input.latitude, longitude: input.longitude } : null;
          return answer(supabase, request, me, input.messages, place);
        },
      }),
    ),
  },
});
