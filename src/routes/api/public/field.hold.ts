import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";
import { apiDelete, apiHandlers, apiPost } from "@/lib/api-route";
import { askOffice, MAX_HOLD_DAYS, placeHold, releaseHold, teamMember } from "@/lib/fieldApp.server";

export const Route = createFileRoute("/api/public/field/hold")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "placeFieldHold",
        summary: "Hold a plot for up to three days, optionally asking the office to arrange a showing.",
        input: z.object({ listingId: z.uuid(), days: z.number().int().min(1).max(MAX_HOLD_DAYS), buyerName: z.string().trim().max(120).optional(), showing: z.string().trim().max(300).optional() }),
        output: z.object({ until: z.iso.datetime({ offset: true }) }),
        handler: async ({ input, supabase, userId }) => {
          const me = await teamMember(supabase, userId);
          const held = await placeHold(supabase, me, input.listingId, input.days, input.buyerName ?? "");
          if (input.showing) await askOffice(supabase, me, `Showing: ${input.showing}`.slice(0, 200), `Booked from the phone app${input.buyerName ? ` for ${input.buyerName}` : ""}. The plot is on hold until ${held.until}.`);
          return held;
        },
      }),
      apiDelete({
        name: "releaseFieldHold",
        input: z.object({ listingId: z.uuid() }),
        output: z.object({ released: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          await releaseHold(supabase, await teamMember(supabase, userId), input.listingId);
          return { released: true };
        },
      }),
    ),
  },
});
