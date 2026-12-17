import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiHandlers, apiPost } from "@/lib/api-route";
import { FieldOfficeRequest } from "@/lib/api-schemas/field";
import { askOffice, teamMember } from "@/lib/fieldApp.server";

export const Route = createFileRoute("/api/public/field/office")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "askFieldOffice",
        summary: "Send a request to the office task list.",
        input: z.object({ title: z.string().trim().min(2).max(200), detail: z.string().trim().max(4000).optional(), dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() }),
        output: FieldOfficeRequest,
        handler: async ({ input, supabase, userId }) => askOffice(supabase, await teamMember(supabase, userId), input.title, input.detail ?? "", input.dueDate),
      }),
    ),
  },
});
