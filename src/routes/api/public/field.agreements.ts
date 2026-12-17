import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiHandlers, apiPost, apiPut } from "@/lib/api-route";
import { FieldAgreement } from "@/lib/api-schemas/field";
import { draftAgreement, loadSheet, sendAgreement, teamMember } from "@/lib/fieldApp.server";

export const Route = createFileRoute("/api/public/field/agreements")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "draftFieldAgreement",
        summary: "Draft the standard purchase agreement for a plot on the sheet. Nothing is sent to the buyer.",
        input: z.object({ listingId: z.uuid(), buyerName: z.string().trim().min(2).max(200), buyerEmail: z.email().max(200), buyerPhone: z.string().trim().max(60).optional(), spaces: z.number().int().min(1).max(50).optional(), spaceLabels: z.array(z.string().trim().min(1).max(60)).max(50).optional() }),
        output: FieldAgreement,
        handler: async ({ input, supabase, userId, request }) => {
          const me = await teamMember(supabase, userId);
          return draftAgreement(supabase, request, await loadSheet(supabase, me), me, input);
        },
      }),
      apiPut({
        name: "issueFieldAgreement",
        summary: "Open an agreement for signing: email it to the buyer, or only issue the signing link for signing on this phone.",
        input: z.object({ id: z.uuid(), email: z.boolean() }),
        output: FieldAgreement,
        handler: async ({ input, supabase, userId, request }) => {
          const me = await teamMember(supabase, userId);
          return sendAgreement(supabase, request, await loadSheet(supabase, me), me, input.id, input.email);
        },
      }),
    ),
  },
});
