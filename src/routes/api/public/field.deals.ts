import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { FieldAgreement, FieldOfficeRequest } from "@/lib/api-schemas/field";
import { loadSheet, myAgreements, myRequests, teamMember } from "@/lib/fieldApp.server";

export const Route = createFileRoute("/api/public/field/deals")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getFieldDeals",
        summary: "The team member's own purchase agreements and requests to the office.",
        output: z.object({ agreements: z.array(FieldAgreement), requests: z.array(FieldOfficeRequest) }),
        handler: async ({ supabase, userId }) => {
          const me = await teamMember(supabase, userId);
          const sheet = await loadSheet(supabase, me);
          const [agreements, requests] = await Promise.all([myAgreements(supabase, me, sheet), myRequests(supabase, me)]);
          return { agreements, requests };
        },
      }),
    ),
  },
});
