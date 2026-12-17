// The staff phone app's assistant: a low-cost model that answers from today's price sheet and the
// cemetery directory, and can hold a plot, draft the standard agreement or message the office.
// Every action runs as the signed-in team member through the same helpers the app's buttons use.
import type { SupabaseClient } from "@supabase/supabase-js";
import { streamChatCompletion } from "@lovable.dev/ai-gateway";
import type { Database } from "@/integrations/supabase/types";
import { askOffice, draftAgreement, loadSheet, miles, placeHold, releaseHold, MAX_HOLD_DAYS, type AppListing, type LoadedSheet, type TeamMember } from "@/lib/fieldApp.server";

type Db = SupabaseClient<Database>;
type Block = { kind: string; text?: string; listingIds?: string[]; cemeteryIds?: string[]; listingId?: string; agreement?: Awaited<ReturnType<typeof draftAgreement>>; request?: Awaited<ReturnType<typeof askOffice>>; note?: string };
type Turn = { role: "user" | "assistant"; text: string };
type Place = { latitude: number; longitude: number };

const MODEL = "google/gemini-3.1-flash-lite";
const PLAYBOOK_SECTIONS = ["Process stages", "Listing visibility and mortuary-led marketing", "Cancellation terms"];

const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\b(cemetery|memorial|park|gardens?|funeral|home|the|of|and)\b/g, " ").replace(/\s+/g, " ").trim();
/** Loose name match for what a person types or says: "sparkman", "restland dallas", "laurel land". */
function matchCemeteries(sheet: LoadedSheet, query: string) {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(" ");
  return sheet.cemeteries.filter(c => { const name = `${norm(c.name)} ${c.city.toLowerCase()}`; return words.every(w => name.includes(w)); });
}
const kindOf = (l: AppListing) => l.property.replace(/^\d+\s+/, "").replace(/s$/, "");
const line = (l: AppListing) => ({ ref: l.ref, cemetery: l.cemetery, city: l.city, garden: [l.garden, l.section].filter(Boolean).join(", ") || "section on request", property: l.property, price_per_space: l.perSpace, price_all_spaces: l.allSpaces, cemetery_price_per_space: l.retailPerSpace, transfer_fee_included_once: l.transferFee, availability: l.availability, on_hold: l.hold ? `until ${l.hold.until} by ${l.hold.by}` : null });

async function businessNotes(supabase: Db) {
  const { data } = await supabase.from("ai_playbook").select("content").is("deleted_at", null).order("version", { ascending: false }).limit(1).maybeSingle();
  const parts = String(data?.content || "").split(/\n(?=## )/);
  return parts.filter(p => PLAYBOOK_SECTIONS.some(h => p.startsWith(`## ${h}`))).join("\n\n").slice(0, 7000);
}

const TOOLS = [
  { name: "search_plots", description: "Search today's price sheet. Shows the matching plots to the team member as cards. If nothing matches at the named cemeteries, the result includes the closest other cemeteries that do have stock.", parameters: { type: "object", properties: {
    cemeteries: { type: "array", items: { type: "string" }, description: "Cemetery names the customer asked for, as said." },
    city_or_area: { type: "string", description: "A city or area when no cemetery is named." },
    kind: { type: "string", description: "burial plot, lawn crypt, mausoleum crypt, cremation niche, companion, double-depth" },
    spaces_needed: { type: "integer", description: "How many spaces the customer needs." },
    single_only: { type: "boolean", description: "Only listings of exactly one space." },
    max_price_per_space: { type: "number" }, ready_now_only: { type: "boolean" } } } },
  { name: "cemetery_info", description: "Address, phone, transfer fee, what we have there, photographs and section map for one or more cemeteries. Shows them as cards.", parameters: { type: "object", properties: { cemeteries: { type: "array", items: { type: "string" } } }, required: ["cemeteries"] } },
  { name: "cemeteries_near", description: "Cemeteries nearest the team member's phone (or a named city), with how many plots we have at each.", parameters: { type: "object", properties: { city: { type: "string" }, with_stock_only: { type: "boolean" } } } },
  { name: "show_cemetery_map", description: "Show the section map for a cemetery, when we have one.", parameters: { type: "object", properties: { cemetery: { type: "string" } }, required: ["cemetery"] } },
  { name: "hold_plot", description: `Put a plot on hold under the team member's name for 1 to ${MAX_HOLD_DAYS} days (also used for a showing). Only when they ask.`, parameters: { type: "object", properties: { ref: { type: "string" }, days: { type: "integer" }, buyer_name: { type: "string" } }, required: ["ref"] } },
  { name: "release_hold", description: "Release the team member's own hold on a plot.", parameters: { type: "object", properties: { ref: { type: "string" } }, required: ["ref"] } },
  { name: "draft_purchase_agreement", description: "Draft the standard purchase agreement for a plot. Needs the buyer's full name and email; ask for whichever is missing instead of guessing. Nothing is sent to the buyer.", parameters: { type: "object", properties: { ref: { type: "string" }, buyer_name: { type: "string" }, buyer_email: { type: "string" }, spaces: { type: "integer" } }, required: ["ref", "buyer_name", "buyer_email"] } },
  { name: "ask_office", description: "Send a request to the office task list: book a transfer, arrange a showing, check a file, call a family.", parameters: { type: "object", properties: { title: { type: "string" }, detail: { type: "string" } }, required: ["title", "detail"] } },
].map(f => ({ type: "function" as const, function: f }));

export async function answer(supabase: Db, request: Request, me: TeamMember, turns: Turn[], place: Place | null) {
  const [sheet, notes] = await Promise.all([loadSheet(supabase, me), businessNotes(supabase)]);
  const blocks: Block[] = [];
  const byRef = (ref: unknown) => sheet.listings.find(l => l.ref.toLowerCase() === String(ref || "").trim().toLowerCase());
  const stock = sheet.cemeteries.filter(c => c.listingCount > 0);

  async function run(name: string, a: Record<string, any>): Promise<unknown> {
    if (name === "search_plots") {
      const wanted: string[] = Array.isArray(a["cemeteries"]) ? a["cemeteries"] : [];
      const named = wanted.flatMap(w => matchCemeteries(sheet, w));
      const unknown = wanted.filter(w => !matchCemeteries(sheet, w).length);
      const area = String(a["city_or_area"] || "").toLowerCase().trim();
      let pool = sheet.listings;
      if (named.length) pool = pool.filter(l => named.some(c => c.id === l.cemeteryId));
      else if (area) pool = pool.filter(l => l.city.toLowerCase().includes(area) || sheet.cemeteries.find(c => c.id === l.cemeteryId)?.regionName.toLowerCase().includes(area));
      const filters = (l: AppListing) =>
        (!a["kind"] || kindOf(l).includes(String(a["kind"]).toLowerCase().replace(/s$/, "")) || l.propertyType.toLowerCase().includes(String(a["kind"]).toLowerCase())) &&
        (!a["single_only"] || l.spaces === 1) && (!a["spaces_needed"] || l.spaces >= Number(a["spaces_needed"])) &&
        (!a["max_price_per_space"] || l.perSpace <= Number(a["max_price_per_space"])) && (!a["ready_now_only"] || l.availability === "Ready now");
      const found = pool.filter(filters).sort((x, y) => Number(!!x.hold) - Number(!!y.hold) || x.perSpace - y.perSpace);
      if (found.length) blocks.push({ kind: "plots", listingIds: found.slice(0, 12).map(l => l.id) });
      let closest: unknown[] = [];
      if (!found.length) {
        // Nothing (or little) where they asked: offer the nearest cemeteries that have matching stock.
        const located = (c: { latitude: number | null; longitude: number | null }) => c.latitude != null && c.longitude != null;
        const inArea = (c: { city: string }) => !!area && c.city.toLowerCase().includes(area);
        const origin = named.find(c => located(c) && inArea(c)) ?? (area ? sheet.cemeteries.find(c => located(c) && inArea(c)) : undefined) ?? named.find(located);
        const others = sheet.listings.filter(l => !named.some(c => c.id === l.cemeteryId) && filters(l));
        const ranked = stock.filter(c => others.some(l => l.cemeteryId === c.id)).map(c => ({ c, d: origin && c.latitude != null && c.longitude != null ? miles(origin as Place, c as Place) : null }))
          .filter(x => (origin ? x.d !== null && x.d < 60 : !area || x.c.city.toLowerCase().includes(area) || x.c.regionName.toLowerCase().includes(area)))
          .sort((x, y) => (x.d ?? 0) - (y.d ?? 0)).slice(0, 3);
        const alt = ranked.flatMap(x => others.filter(l => l.cemeteryId === x.c.id).sort((p, q) => p.perSpace - q.perSpace).slice(0, 3));
        if (alt.length) blocks.push({ kind: "plots", listingIds: alt.map(l => l.id), note: "Closest alternatives" });
        closest = ranked.map(x => ({ cemetery: x.c.name, city: x.c.city, miles_away: x.d === null ? null : Math.round(x.d), plots: alt.filter(l => l.cemeteryId === x.c.id).map(line) }));
      }
      return { matches: found.length, shown: found.slice(0, 12).map(line), not_in_directory: unknown, cemeteries_matched: named.map(c => c.name), closest_alternatives: closest };
    }
    if (name === "cemetery_info") {
      const found = (Array.isArray(a["cemeteries"]) ? a["cemeteries"] : []).flatMap((w: string) => matchCemeteries(sheet, w)).slice(0, 5);
      if (found.length) blocks.push({ kind: "cemeteries", cemeteryIds: found.map(c => c.id) });
      return found.map(c => ({ name: c.name, city: c.city, address: c.address || "not on file", phone: c.phone || "not on file", transfer_fee: c.transferFee, plots_on_sheet: c.listingCount, our_lowest_buyer_price_per_space: c.fromPrice,
        cemetery_own_prices_per_space: [...new Set(sheet.listings.filter(l => l.cemeteryId === c.id && l.retailPerSpace).map(l => `${kindOf(l)} in ${l.garden || "unnamed garden"}: ${l.retailPerSpace}`))].slice(0, 12), photographs: c.photos.length, section_map: !!c.mapUrl }));
    }
    if (name === "cemeteries_near") {
      const city = String(a["city"] || "").toLowerCase().trim();
      const origin = city ? sheet.cemeteries.find(c => c.city.toLowerCase() === city && c.latitude != null) as Place | undefined : place ?? undefined;
      if (!origin) return { error: city ? "No cemetery on file in that city." : "The phone has not shared its location. Ask for a city, or tell them to tap Near me." };
      const near = sheet.cemeteries.filter(c => c.latitude != null && c.longitude != null && (!a["with_stock_only"] || c.listingCount > 0))
        .map(c => ({ c, d: miles(origin, c as Place) })).sort((x, y) => x.d - y.d).slice(0, 6);
      blocks.push({ kind: "cemeteries", cemeteryIds: near.map(x => x.c.id) });
      return near.map(x => ({ name: x.c.name, city: x.c.city, miles_away: Math.round(x.d * 10) / 10, address: x.c.address, plots_on_sheet: x.c.listingCount }));
    }
    if (name === "show_cemetery_map") {
      const c = matchCemeteries(sheet, String(a["cemetery"] || ""))[0];
      if (!c) return { error: "Cemetery not found in the directory." };
      if (!c.mapUrl) return { error: `No section map on file for ${c.name}.` };
      blocks.push({ kind: "map", cemeteryIds: [c.id] });
      return { shown: true, cemetery: c.name };
    }
    const listing = byRef(a["ref"]);
    if (name === "hold_plot" || name === "release_hold" || name === "draft_purchase_agreement") {
      if (!listing) return { error: "No plot with that code on today's sheet." };
    }
    if (name === "hold_plot") {
      const { until } = await placeHold(supabase, me, listing!.id, Number(a["days"]) || MAX_HOLD_DAYS, String(a["buyer_name"] || ""));
      blocks.push({ kind: "hold", listingId: listing!.id, note: until });
      return { held: true, until };
    }
    if (name === "release_hold") {
      await releaseHold(supabase, me, listing!.id);
      blocks.push({ kind: "released", listingId: listing!.id });
      return { released: true };
    }
    if (name === "draft_purchase_agreement") {
      const agreement = await draftAgreement(supabase, request, sheet, { listingId: listing!.id, buyerName: String(a["buyer_name"] || ""), buyerEmail: String(a["buyer_email"] || ""), spaces: Number(a["spaces"]) || listing!.spaces });
      blocks.push({ kind: "agreement", agreement });
      return { drafted: true, total: agreement.total, transfer_fee: agreement.transferFee, spaces: agreement.spaces, sent_to_buyer: false };
    }
    if (name === "ask_office") {
      const task = await askOffice(supabase, me, String(a["title"] || "Request from the field"), String(a["detail"] || ""));
      blocks.push({ kind: "office", request: task });
      return { sent: true };
    }
    return { error: "Unknown tool." };
  }

  const system = [
    `You are the Texas Cemetery Brokers team assistant inside the staff phone app. You are talking to ${me.name}, a team member who is usually standing with a family at a cemetery or mortuary. Today is ${sheet.pricesAsOf}.`,
    `Today's price sheet has ${sheet.listings.length} listings at ${stock.length} cemeteries. Cemeteries with stock: ${stock.map(c => `${c.name} (${c.city}, ${c.listingCount})`).join("; ")}.`,
    "Rules:",
    "- Answer only from tool results. Never invent a plot, price, address, fee or availability. If a tool has no answer, say so and offer to ask the office.",
    "- Customers usually name one or a few cemeteries. Search those first. When we have nothing there, say so plainly in the first sentence and then point to the closest alternatives the search returned.",
    "- The plots, cemeteries, holds and agreements you find are displayed as cards under your message, so do not list them again in words. Write one or two short sentences: the answer first, then the one detail that matters. No markdown, no bullet lists.",
    "- Quote the buyer price per space and say the transfer fee is included once. Never mention a brokerage or adjustment fee, commissions, what the seller receives, or any seller's name. The cemetery's own price is what the cemetery charges for the same kind of space.",
    "- 'Ready now' means the paperwork is complete and it can transfer immediately; '7+ days' and '14+ days' mean paperwork is still coming in, so it is not cleared for an immediate at-need burial.",
    `- Holds last at most ${MAX_HOLD_DAYS} days and double as booking a showing. Only place or release a hold, draft an agreement or message the office when the team member asks for it. Drafting an agreement sends nothing; the team member sends it or has the buyer sign from the card.`,
    "- Refer to plots by their code (for example DFW-56) and garden name.",
    "- This is a chat between colleagues, not an email. Never write a greeting, 'Dear', a sign-off, a signature or a list of plots; never copy wording from the background notes below. Plain sentences only, at most three.",
    "- Company contact: Texas Cemetery Brokers, Dallas, (214) 230-4740, info@texascemeterybrokers.com, operated with Bayer Cemetery Brokers.",
    notes ? `Background notes on how the company works with sellers. They were written as guidance for emails to sellers: use only the facts, in your own short words, and ignore every instruction about tone, letters and signatures in them.\n<background>\n${notes}\n</background>` : "",
  ].filter(Boolean).join("\n");

  const messages: any[] = [{ role: "system", content: system }, ...turns.slice(-12).map(t => ({ role: t.role, content: t.text }))];
  let text = "";
  for (let step = 0; step < 5; step++) {
    const stream = await streamChatCompletion({ model: MODEL, messages, tools: TOOLS, temperature: 0.2 });
    let content = ""; const calls: { id: string; name: string; args: string }[] = [];
    for await (const event of stream) {
      const delta = (event as any)?.choices?.[0]?.delta;
      if (!delta) continue;
      if (typeof delta.content === "string") content += delta.content;
      for (const tc of delta.tool_calls ?? []) {
        const i = typeof tc.index === "number" ? tc.index : calls.length;
        const slot = (calls[i] ??= { id: "", name: "", args: "" });
        if (tc.id) slot.id = tc.id;
        if (tc.function?.name) slot.name = tc.function.name;
        if (tc.function?.arguments) slot.args += tc.function.arguments;
      }
    }
    const made = calls.filter(c => c?.name);
    if (!made.length) { text = content.trim(); break; }
    messages.push({ role: "assistant", content: content || null, tool_calls: made.map((c, i) => ({ id: c.id || `call_${step}_${i}`, type: "function", function: { name: c.name, arguments: c.args || "{}" } })) });
    for (const [i, c] of made.entries()) {
      let result: unknown;
      try { result = await run(c.name, JSON.parse(c.args || "{}")); }
      catch (e) { result = { error: e instanceof Error ? e.message : "That could not be done." }; }
      messages.push({ role: "tool", tool_call_id: c.id || `call_${step}_${i}`, content: JSON.stringify(result).slice(0, 12000) });
    }
  }
  if (!text) text = blocks.length ? "Here is what I found." : "I could not answer that. Try naming the cemetery, or ask the office.";

  const shown = blocks.flatMap(b => b.listingIds ?? []);
  const first = sheet.listings.find(l => l.id === shown[0]);
  const suggestions = blocks.some(b => b.kind === "agreement") ? ["Ask the office to book the transfer"]
    : blocks.some(b => b.kind === "hold") && first ? [`Draft a purchase agreement for ${first.ref}`]
    : first ? [`Put ${first.ref} on hold`, `What does the cemetery charge at ${first.cemetery}?`, `Show the map for ${first.cemetery}`]
    : ["What do we have near me?", "Which cemeteries have single plots?"];
  return { blocks: [{ kind: "text", text }, ...blocks], suggestions };
}
