import { createFileRoute } from "@tanstack/react-router";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { FieldSheet } from "@/lib/api-schemas/field";
import { loadSheet, teamMember } from "@/lib/fieldApp.server";

export const Route = createFileRoute("/api/public/field/sheet")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getFieldSheet",
        summary: "Today's price sheet and the cemetery directory, for a signed-in team member.",
        output: FieldSheet,
        handler: async ({ supabase, userId }) => {
          const me = await teamMember(supabase, userId);
          const sheet = await loadSheet(supabase, me);
          return { me: sheet.me, contacts: sheet.contacts, pricesAsOf: sheet.pricesAsOf, listings: sheet.listings, cemeteries: sheet.cemeteries };
        },
      }),
    ),
  },
});
