import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { NO_LISTINGS, type PublicListings } from "./publicListings";
import { loadPublicListings, selectFor } from "./publicListings.server";

/** A few of the properties we hold at one cemetery, or across one city page's area. Anyone may read it. */
export const getPublicListings = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().max(120).optional(), city: z.string().max(40).optional() }).parse(d))
  .handler(async ({ data }): Promise<PublicListings> => {
    try {
      const chosen = selectFor(await loadPublicListings(), { slug: data.slug, city: data.city });
      // How many properties we hold is company information: it never leaves the server.
      return { ...chosen, more: 0 };
    } catch (error) {
      // The page is worth more than this block: show it without listings rather than fail.
      console.error("public listings unavailable", error instanceof Error ? error.message : error);
      return NO_LISTINGS;
    }
  });
