// The staff phone app's assistant: a low-cost model that answers from today's price sheet and the
// cemetery directory, and can hold a plot, draft the standard agreement or message the office.
// Every action runs as the signed-in team member through the same helpers the app's buttons use.
import type { SupabaseClient } from "@supabase/supabase-js";
import { streamChatCompletion } from "@lovable.dev/ai-gateway";
import type { Database } from "@/integrations/supabase/types";
import { plotsAnswerNames } from "@/lib/fieldSpaces";
import { askOffice, draftAgreement, loadSheet, miles, myAgreements, myRequests, placeHold, releaseHold, MAX_HOLD_DAYS, type AppListing, type LoadedSheet, type TeamMember } from "@/lib/fieldApp.server";

type Db = SupabaseClient<Database>;
type Block = { kind: string; text?: string; listingIds?: string[]; cemeteryIds?: string[]; listingId?: string; agreement?: Awaited<ReturnType<typeof draftAgreement>>; request?: Awaited<ReturnType<typeof askOffice>>; note?: string; spaces?: number; spaceLabels?: string[]; buyerName?: string; buyerEmail?: string; steps?: string[]; action?: string; target?: string; url?: string; urlLabel?: string };
type Turn = { role: "user" | "assistant"; text: string };
type Place = { latitude: number; longitude: number };

const MODEL = "google/gemini-3.1-flash-lite";
const PLAYBOOK_SECTIONS = ["Process stages", "Listing visibility and mortuary-led marketing", "Cancellation terms"];

const norm = (v: string) => v.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\b(cemetery|memorial|park|gardens?|funeral|home|the|of|and|at|in)\b/g, " ").replace(/\s+/g, " ").trim();
/** Letters that differ between two words, so a slip of the thumb ("sparkmen", "resltand") still finds the cemetery. */
function slips(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length]!;
}
const near = (word: string, token: string) => token.startsWith(word) || (word.length >= 4 && slips(word, token.slice(0, Math.max(word.length, Math.min(token.length, word.length + 1)))) <= (word.length >= 7 ? 2 : 1));
/** Loose name match for what a person types or says: "sparkman", "restland dallas", "laurel land", a misspelling. */
function matchCemeteries(sheet: LoadedSheet, query: string) {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(" ");
  const tokens = (c: { name: string; city: string }) => `${norm(c.name)} ${c.city.toLowerCase()}`.split(/[\s-]+/).filter(Boolean);
  const exact = sheet.cemeteries.filter(c => { const name = tokens(c).join(" "); return words.every(w => name.includes(w)); });
  const found = exact.length ? exact : sheet.cemeteries.filter(c => { const t = tokens(c); return words.every(w => t.some(x => near(w, x))); });
  // The sheet's own cemeteries first: "Restland" means the one we sell at, not every directory entry with the word.
  return found.sort((a, b) => b.listingCount - a.listingCount).slice(0, 6);
}
const KINDS: [RegExp, RegExp][] = [
  [/niche|cremat|urn|columbar/i, /niche|cremat|urn|columbar/i], [/mausoleum|crypt(?!orium)/i, /mausoleum|crypt/i], [/lawn crypt|cryptorium|double|companion|dd\b/i, /lawn crypt|cryptorium|double|companion/i],
  [/plot|grave|burial|ground|space|lot/i, /plot|grave|burial|lot/i],
];
function kindMatches(l: AppListing, wanted: unknown) {
  const w = String(wanted || "").trim();
  if (!w) return true;
  const have = `${l.property} ${l.propertyType}`;
  const rule = KINDS.find(([ask]) => ask.test(w));
  return rule ? rule[1].test(have) : have.toLowerCase().includes(w.toLowerCase().replace(/s$/, ""));
}
const kindOf = (l: AppListing) => l.property.replace(/^\d+\s+/, "").replace(/s$/, "");
const line = (l: AppListing) => ({ ref: l.ref, spaces: l.spaces, space_numbers: l.spaceLabels.length ? l.spaceLabels : "not itemised on the record", cemetery: l.cemetery, city: l.city, garden: [l.garden, l.section].filter(Boolean).join(", ") || "section on request", property: l.property, price_for_one_space_bought_alone: l.perSpace, price_for_all_spaces_together: l.allSpaces, cemetery_price_per_space: l.retailPerSpace, percent_below_cemetery: l.savingsPercent, transfer_fee_included_once: l.transferFee, availability: l.availability, on_hold: l.hold ? `until ${l.hold.until} by ${l.hold.by}` : null, buyer_has_signed_awaiting_payment: l.underAgreement });

// Sections of the playbook that are instructions to the seller AI about its own records and screens, not facts about the business.
const NOT_FOR_STAFF = /^(Scope|Identity|Tone|Hand to a human|Respect staff notes|Operating the admin panel|Genuine uncertainty|Clear staff tasks|Independent work|Do the work yourself|AI-controlled|Owner-enabled automatic|Conversation-closing|Repeated|Evidence-led|Ad copy|Record completeness|Paperwork loop|Demand lists)/i;
async function playbook(supabase: Db) {
  const { data } = await supabase.from("ai_playbook").select("content").is("deleted_at", null).order("version", { ascending: false }).limit(1).maybeSingle();
  return String(data?.content || "").split(/\n(?=## )/).map(p => ({ title: p.match(/^## ([^\n]+)/)?.[1]?.trim() ?? "", body: p })).filter(p => p.title && !NOT_FOR_STAFF.test(p.title));
}
const STOP = new Set("the a an and or of to for in on at is are was do does we our us it this that what how when why can i you with about from have has be if".split(" "));
function lookUp(sections: { title: string; body: string }[], question: string) {
  const words = [...new Set(question.toLowerCase().match(/[a-z]{3,}/g) ?? [])].filter(w => !STOP.has(w)).map(w => w.replace(/(ies|es|s|ing|ed)$/, ""));
  if (!words.length) return [];
  return sections.map(sec => { const body = sec.body.toLowerCase(), title = sec.title.toLowerCase(); return { sec, score: words.reduce((n, w) => n + (title.includes(w) ? 4 : 0) + Math.min(3, body.split(w).length - 1), 0) }; })
    .filter(x => x.score > 2).sort((a, b) => b.score - a.score).slice(0, 3).map(x => ({ section: x.sec.title, notes: x.sec.body.slice(0, 3200) }));
}

const TOOLS = [
  { name: "search_plots", description: "Search today's price sheet and show the matching plots to the team member as cards. Use it for any question about what we have, cheapest, most spaces, a garden or section name, or a plot code. If nothing matches at the named cemeteries, the result includes the closest other cemeteries that do have stock.", parameters: { type: "object", properties: {
    cemeteries: { type: "array", items: { type: "string" }, description: "Cemetery names the customer asked for, as said." },
    city_or_area: { type: "string", description: "A city or area when no cemetery is named: Dallas, Fort Worth, Houston, Austin, San Antonio…" },
    text: { type: "string", description: "A garden, lawn or section name, or part of one (Garden of Devotion, Block 14)." },
    kind: { type: "string", description: "burial plot, lawn crypt, mausoleum crypt, cremation niche, companion, double-depth" },
    spaces_needed: { type: "integer", description: "How many spaces the customer needs; listings with at least this many are returned." },
    single_only: { type: "boolean", description: "Only listings of exactly one space." },
    max_price_per_space: { type: "number" }, min_price_per_space: { type: "number" }, ready_now_only: { type: "boolean" }, exclude_on_hold: { type: "boolean" },
    sort: { type: "string", enum: ["lowest_price", "highest_price", "biggest_saving", "most_spaces"] } } } },
  { name: "plot_details", description: "Everything about one plot by its code: which numbered spaces it holds, the buyer total for one, two, three… spaces, the cemetery's own price, paperwork and hold. Shows the plot's card. Use before quoting a total for part of a listing.", parameters: { type: "object", properties: { ref: { type: "string" } }, required: ["ref"] } },
  { name: "sheet_overview", description: "Counts and price ranges across today's whole sheet, grouped by cemetery, by kind of property or by area. Use for 'how many', 'which cemeteries', 'what kinds', 'what is the range' questions.", parameters: { type: "object", properties: { group_by: { type: "string", enum: ["cemetery", "kind", "area"] }, city_or_area: { type: "string" } }, required: ["group_by"] } },
  { name: "cemetery_info", description: "Address, phone, transfer fee, what the cemetery itself charges, what we have there, photographs and section map for one or more cemeteries. Shows them as cards. Works for any cemetery in the Texas directory, with or without stock.", parameters: { type: "object", properties: { cemeteries: { type: "array", items: { type: "string" } } }, required: ["cemeteries"] } },
  { name: "cemeteries_near", description: "Cemeteries nearest the team member's phone, a named city, or another cemetery, with how many plots we have at each.", parameters: { type: "object", properties: { city: { type: "string" }, near_cemetery: { type: "string" }, with_stock_only: { type: "boolean" } } } },
  { name: "show_cemetery_map", description: "Show a map of a cemetery: its section map when we have one, otherwise a street map of where it is. Use it whenever the agent asks for a map, where a cemetery is, or where a plot or section is.", parameters: { type: "object", properties: { cemetery: { type: "string" } }, required: ["cemetery"] } },
  { name: "my_work", description: "The team member's own holds, purchase agreements and requests to the office, shown as cards.", parameters: { type: "object", properties: {} } },
  { name: "company_knowledge", description: "Look up how the company works: fees, the selling and buying process, paperwork and why it is needed, transfers, cancellation, listing visibility, standard answers to families. Use for any question that is not about a particular plot or cemetery.", parameters: { type: "object", properties: { question: { type: "string" } }, required: ["question"] } },
  { name: "app_help", description: "How to do something in this app, as numbered steps with a button that takes the team member there. Use it for 'how do I sell a plot', 'how do I make a sale', 'how does this work', 'what do I do next', 'how do I hold / show / write up / sign / get paid'. The team member is the selling agent: 'sell a plot' means selling one of OUR listed plots to a customer with this app.", parameters: { type: "object", properties: { topic: { type: "string", enum: ["sell", "list", "hold", "agreement", "sign", "office"], description: "sell: the whole sale from finding a plot to payment. list: a customer or family owns a plot and wants to sell it; gives the link to the seller form on our website. hold: holding a plot or booking a showing. agreement: writing up a purchase agreement. sign: getting the buyer's signature. office: reaching Simon or the office." }, ref: { type: "string", description: "The plot code already being discussed, if any." } }, required: ["topic"] } },
  { name: "hold_plot", description: `Put a plot on hold under the team member's name for 1 to ${MAX_HOLD_DAYS} days. A hold and a showing are the same step. Only when they ask.`, parameters: { type: "object", properties: { ref: { type: "string" }, days: { type: "integer" }, buyer_name: { type: "string" }, showing: { type: "string", description: "When the showing is and who meets the family, if they said." } }, required: ["ref"] } },
  { name: "release_hold", description: "Release the team member's own hold on a plot.", parameters: { type: "object", properties: { ref: { type: "string" } }, required: ["ref"] } },
  { name: "purchase_agreement", description: "Prepare the standard purchase agreement for a plot. Call it as soon as an agreement is asked for, with whatever is known: it shows the agreement's outline as a card the team member can open and finish. When the buyer's full name and email are both given it drafts the agreement itself. Nothing is ever sent to the buyer from here. Never guess a name, an email or which spaces.", parameters: { type: "object", properties: { ref: { type: "string" }, buyer_name: { type: "string" }, buyer_email: { type: "string" }, space_numbers: { type: "array", items: { type: "string" }, description: "The exact spaces the buyer is taking, as named on the listing (for example 3F and 3G). Leave out for the whole listing." }, spaces: { type: "integer", description: "How many spaces, only when the listing's spaces are not itemised." } }, required: ["ref"] } },
  { name: "look_up_online", description: "A quick web search for a general fact that is NOT in our own records: which cemetery in an area is the largest or oldest, a cemetery's history, size, faith or opening hours, who is buried there, a funeral home near it, a general term. Never for our company, our plots, prices, fees, availability, paperwork or process; those come only from the other tools. Write the question in full, naming the city or cemetery meant.", parameters: { type: "object", properties: { question: { type: "string" } }, required: ["question"] } },
  { name: "ask_office", description: "Send a request to the office task list: book a transfer, arrange a showing, check a file, call a family, or any question you could not answer.", parameters: { type: "object", properties: { title: { type: "string" }, detail: { type: "string" } }, required: ["title", "detail"] } },
].map(f => ({ type: "function" as const, function: f }));

// Where a plot owner starts when they want to sell through us: the seller form on the website.
const SELLER_FORM = "https://texascemeterybrokers.com/sell";

// How the app itself is used, as the assistant explains it. The agent sells our listed plots; these are the steps on their phone.
const GUIDES = {
  sell: { title: "Selling a plot with this app", target: "agreement", action: "Choose a plot to write up", steps: [
    "Find the plot. Open Browse and pick the cemetery the family asked for, or ask me, for example: single plots at Sparkman-Hillcrest ready now.",
    "Open it to see the buyer price, the exact location and the cemetery map. Ready now means it can transfer immediately.",
    "Hold it. A hold keeps it for up to three days and is also how you book a showing.",
    "Start the purchase agreement: the buyer's legal name and email, and exactly which spaces they are taking.",
    "The buyer signs on your phone, or from the link you email them. The office then takes payment and books the transfer, and the plot is marked sold.",
  ], url: SELLER_FORM, urlLabel: "Seller form, for plot owners" },
  list: { title: "When someone wants to sell their own plot", target: "office", action: "Tell the office about them", steps: [
    "Send them to the seller form on our website: texascemeterybrokers.com/sell",
    "They fill in the form there with their cemetery and plot details.",
    "The office takes it from there and contacts them. Nothing is listed from this app.",
  ], url: SELLER_FORM, urlLabel: "Open the seller form" },
  hold: { title: "Holding a plot or booking a showing", target: "browse", action: "Find a plot to hold", steps: [
    "Open the plot from Browse or from one of my answers.",
    "Tap Hold. Choose one to three days and add the family's name.",
    "Add when the showing is, if there is one; the office is told at the same time.",
    "Your holds stay under Deals with the time left. Release one there when the family decides against it.",
  ] },
  agreement: { title: "Writing up a purchase agreement", target: "agreement", action: "Choose a plot to write up", steps: [
    "Open the plot and tap Agreement, or tell me: start a purchase agreement for DFW-56.",
    "Enter the buyer's full legal name and email, and choose the exact spaces they are taking.",
    "Check the buyer total, then tap Draft. Nothing reaches the buyer yet.",
    "Email it to the buyer, or have them sign on your phone.",
  ] },
  sign: { title: "Getting the buyer's signature", target: "deals", action: "Open my agreements", steps: [
    "Open the agreement from Deals.",
    "Tap Sign on this phone and hand it to the buyer: they fill in their details, read the agreement and sign with a finger.",
    "Or tap Email to buyer; they sign from the link in their own time.",
    "Once signed, the office takes payment and books the transfer with the cemetery.",
  ] },
  office: { title: "Reaching Simon or the office", target: "office", action: "Open the Office tab", steps: [
    "For a quick question, call Simon on (310) 804-0986.",
    "The office line is (214) 230-4740.",
    "For anything that can wait, send a request from the Office tab; it lands on the office task list and shows as done when handled.",
  ] },
} as const;

/** "How do I sell a plot?" from an agent means selling ours in the app; a customer wanting to sell their own plot gets the seller form. */
/** What may go to a web search: general facts only. Anything about us, or about money, is answered from our own records or not at all. */
export function webLookupAllowed(question: string) {
  const q = question.toLowerCase();
  if (q.trim().length < 8) return false;
  if (/texas cemetery brokers|bayer|\b(we|us|our|ours|my|i)\b|broker|resale|re-sale|for sale|\bsell|\bbuy|\blist(ing|ed)?\b|commission|\bfees?\b|\bpric|\bcosts?\b|how much|cheap|expensive|discount|\$|available|availability|in stock|\bhold\b|agreement|contract|paperwork|deed|refund|cancel/.test(q)) return false;
  return true;
}
async function webAnswer(question: string) {
  // The same low-cost model, with Google Search switched on, for one short factual answer.
  const stream = await streamChatCompletion({
    model: MODEL, temperature: 0.2,
    messages: [
      { role: "system", content: "Answer the question from a web search in one or two short plain sentences, under 40 words, about Texas unless another place is named. Facts only: no prices, no advice on buying or selling, and never mention a broker, a resale website or any company that sells cemetery plots. No markdown, no links. Commit to the best-supported answer and give the figure behind it (acres, burials, year); for largest or oldest in an area, count the whole metro area and name one cemetery. Only if the search finds nothing at all, say so." },
      { role: "user", content: question.slice(0, 300) },
    ],
    tools: [{ type: "google_search" }],
  } as Parameters<typeof streamChatCompletion>[0]);
  let out = "";
  for await (const event of stream) { const d = (event as any)?.choices?.[0]?.delta; if (typeof d?.content === "string") out += d.content; }
  return out.trim().slice(0, 600);
}

export function helpTopicFor(question: string): "sell" | "list" | null {
  const q = question.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
  if (q.length > 110) return null;
  // Only an owner plainly wanting to sell their own plot gets the seller form; a person word beside "listing" is usually a buyer question.
  const who = "(customer|family|someone|somebody|owner|caller|client|person|lady|man|woman|they|he|she)";
  const owner = new RegExp(`\\b${who}\\b.*\\b(wants?|wanting|looking|trying|hoping|needs?|asked how|asking how|would like) to (sell|list)\\b(?! (it|this|that|one|them) to\\b)`).test(q)
    || /\b(sell|selling|list|listing) (their|his|her) (own )?(\w+ ){0,2}(plots?|spaces?|graves?|lots?|crypts?|niches?|property)\b/.test(q)
    || /\bseller form\b|\blink to sell\b/.test(q);
  if (owner) return "list";
  if (/^(so )?how (do|can|should|would|could) (i|we|you|an agent|agents) (go about )?(sell|make a sale|close a sale)\b|^how to sell\b|^how does (selling|a sale) work\b/.test(q) && !/\b(dfw|hou|aus|sat)[ -]?\d/.test(q)) return "sell";
  return null;
}

export async function answer(supabase: Db, request: Request, me: TeamMember, turns: Turn[], place: Place | null) {
  const [sheet, sections] = await Promise.all([loadSheet(supabase, me), playbook(supabase).catch(() => [])]);
  const blocks: Block[] = [];
  const code = (v: unknown) => String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const byRef = (ref: unknown) => sheet.listings.find(l => code(l.ref) === code(ref));
  const stock = sheet.cemeteries.filter(c => c.listingCount > 0);

  let lookups = 0;
  async function run(name: string, a: Record<string, any>): Promise<unknown> {
    if (name === "search_plots") {
      const wanted: string[] = Array.isArray(a["cemeteries"]) ? a["cemeteries"] : [];
      const named = wanted.flatMap(w => matchCemeteries(sheet, w));
      const unknown = wanted.filter(w => !matchCemeteries(sheet, w).length);
      const area = String(a["city_or_area"] || "").toLowerCase().trim();
      let pool = sheet.listings;
      if (named.length) pool = pool.filter(l => named.some(c => c.id === l.cemeteryId));
      else if (area) pool = pool.filter(l => l.city.toLowerCase().includes(area) || sheet.cemeteries.find(c => c.id === l.cemeteryId)?.regionName.toLowerCase().includes(area));
      const text = norm(String(a["text"] || ""));
      const filters = (l: AppListing) => kindMatches(l, a["kind"]) &&
        (!text || text.split(" ").every(w => norm(`${l.garden} ${l.section} ${l.ref}`).includes(w) || code(l.ref) === code(a["text"]))) &&
        (!a["single_only"] || l.spaces === 1) && (!a["spaces_needed"] || l.spaces >= Number(a["spaces_needed"])) &&
        (!a["max_price_per_space"] || l.perSpace <= Number(a["max_price_per_space"])) && (!a["min_price_per_space"] || l.perSpace >= Number(a["min_price_per_space"])) &&
        (!a["ready_now_only"] || l.availability === "Ready now") && (!a["exclude_on_hold"] || !l.hold);
      const order: Record<string, (x: AppListing, y: AppListing) => number> = { highest_price: (x, y) => y.perSpace - x.perSpace, biggest_saving: (x, y) => (y.savingsPercent ?? 0) - (x.savingsPercent ?? 0), most_spaces: (x, y) => y.spaces - x.spaces || x.perSpace - y.perSpace };
      // "In Dallas" means the city first; the rest of the area follows, and the answer is told which is which.
      const inCity = (l: AppListing) => !named.length && !!area && l.city.toLowerCase().includes(area);
      const anyInCity = pool.some(inCity);
      const wantedSpaces = Math.max(0, Math.round(Number(a["spaces_needed"]) || 0));
      const forWanted = (l: AppListing) => (wantedSpaces > 1 ? l.totals[wantedSpaces - 1] ?? l.perSpace * wantedSpaces : l.perSpace);
      const found = pool.filter(filters).sort((x, y) => Number(inCity(y)) - Number(inCity(x)) || Number(!!x.hold) - Number(!!y.hold) || (order[String(a["sort"])] ?? ((p, q) => forWanted(p) - forWanted(q)))(x, y));
      const tell = (l: AppListing) => ({ ...line(l), ...(wantedSpaces > 1 ? { [`buyer_total_for_${wantedSpaces}_spaces_together`]: forWanted(l) } : {}), ...(anyInCity ? { in_the_city_asked_for: inCity(l) } : {}) });
      if (found.length) {
        // Two searches in one answer become one shelf of cards, not the same plot twice.
        const shelf = blocks.find(b => b.kind === "plots" && !b.note);
        const ids = found.slice(0, 20).map(l => l.id);
        // The latest search is the one the answer is written from, so its plots lead the shelf.
        if (shelf) shelf.listingIds = [...new Set([...ids, ...(shelf.listingIds ?? [])])].slice(0, 24);
        else blocks.push({ kind: "plots", listingIds: ids });
      }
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
      const perCemetery = named.map(c => ({ cemetery: c.name, city: c.city, matching_plots: found.filter(l => l.cemeteryId === c.id).length }));
      return { matches: found.length, cards_shown_in_this_order: found.slice(0, 12).map(tell), ...(anyInCity ? { note: `The first ${found.filter(inCity).length} are in the city itself; the rest are elsewhere in the same area. Answer for the city, and say the wider area is shown after.` } : {}), more_cards_after_these: Math.max(0, Math.min(found.length, 20) - 12), matches_not_on_cards: Math.max(0, found.length - 20), not_in_directory: unknown, cemeteries_matched: perCemetery, closest_alternatives: closest };
    }
    if (name === "plot_details") {
      const l = byRef(a["ref"]);
      if (!l) return { error: "No plot with that code on today's sheet. Search by cemetery or garden instead." };
      if (!blocks.some(b => b.kind === "plots" && b.listingIds?.includes(l.id))) blocks.push({ kind: "plots", listingIds: [l.id] });
      const c = sheet.cemeteries.find(x => x.id === l.cemeteryId);
      return { ...line(l), exact_location: l.location || "not on the record", buyer_total_by_number_of_spaces: l.totals.map((t, i) => ({ spaces: i + 1, buyer_total_including_transfer_fee: t })), cemetery_address: c?.address || "not on file", cemetery_phone: c?.phone || "not on file", held_by_you: !!l.hold?.mine, held_for: l.hold?.buyer || null };
    }
    if (name === "sheet_overview") {
      const area = String(a["city_or_area"] || "").toLowerCase().trim();
      const regionOf = (l: AppListing) => sheet.cemeteries.find(c => c.id === l.cemeteryId)?.regionName ?? "";
      const pool = area ? sheet.listings.filter(l => l.city.toLowerCase().includes(area) || regionOf(l).toLowerCase().includes(area)) : sheet.listings;
      const key = a["group_by"] === "kind" ? (l: AppListing) => kindOf(l) : a["group_by"] === "area" ? regionOf : (l: AppListing) => `${l.cemetery}, ${l.city}`;
      const groups = new Map<string, AppListing[]>();
      for (const l of pool) groups.set(key(l), [...(groups.get(key(l)) ?? []), l]);
      return { listings: pool.length, spaces_in_total: pool.reduce((n, l) => n + l.spaces, 0), ready_now: pool.filter(l => l.availability === "Ready now").length, on_hold: pool.filter(l => l.hold).length,
        groups: [...groups].map(([group, ls]) => ({ group, listings: ls.length, single_space_listings: ls.filter(l => l.spaces === 1).length, lowest_price_per_space: Math.min(...ls.map(l => l.perSpace)), highest_price_per_space: Math.max(...ls.map(l => l.perSpace)), ready_now: ls.filter(l => l.availability === "Ready now").length })).sort((x, y) => y.listings - x.listings).slice(0, 60) };
    }
    if (name === "my_work") {
      const [all, requests] = await Promise.all([myAgreements(supabase, me, sheet), myRequests(supabase, me)]);
      const agreements = all.filter(g => g.mine);
      const holds = sheet.listings.filter(l => l.hold?.mine);
      if (holds.length) blocks.push({ kind: "plots", listingIds: holds.map(l => l.id), note: "Your holds" });
      for (const g of agreements.slice(0, 3)) blocks.push({ kind: "agreement", agreement: g });
      return { holds: holds.map(l => ({ ...line(l), held_for: l.hold?.buyer || null })), agreements: agreements.slice(0, 10).map(g => ({ ref: g.ref, cemetery: g.cemetery, buyer: g.buyerName, status: g.status, total: g.total, property: g.description })), office_requests: requests.slice(0, 10).map(r => ({ title: r.title, done: r.done, sent: r.createdAt })) };
    }
    if (name === "app_help") {
      const topic = String(a["topic"] || "sell") as keyof typeof GUIDES;
      const guide = GUIDES[topic] ?? GUIDES.sell;
      const l = byRef(a["ref"]);
      const target = guide.target === "agreement" && !l ? "browse" : guide.target;
      blocks.push({ kind: "guide", text: guide.title, steps: [...guide.steps], action: guide.target === "agreement" && l ? `Start the agreement for ${l.ref}` : guide.action, target, ...(l && target === "agreement" ? { listingId: l.id } : {}), ...("url" in guide ? { url: guide.url, urlLabel: guide.urlLabel } : {}) });
      return { shown_as_card: true, title: guide.title, steps: guide.steps, button: guide.action, say: "One short sentence introducing the steps on the card. Do not repeat the steps." };
    }
    if (name === "company_knowledge") {
      const found = lookUp(sections, String(a["question"] || ""));
      return found.length ? { notes: found, how_to_use: "These notes were written as guidance for emails to sellers. Use only their facts, in your own short words." } : { notes: [], advice: "Nothing on file about that. Say so and offer to ask the office." };
    }
    if (name === "cemetery_info") {
      const found = (Array.isArray(a["cemeteries"]) ? a["cemeteries"] : []).flatMap((w: string) => matchCemeteries(sheet, w)).slice(0, 5);
      if (found.length) blocks.push({ kind: "cemeteries", cemeteryIds: found.map(c => c.id) });
      return found.map(c => ({ name: c.name, city: c.city, address: c.address || "not on file", phone: c.phone || "not on file", transfer_fee: c.transferFee, plots_on_sheet: c.listingCount, our_lowest_buyer_price_per_space: c.fromPrice,
        cemetery_own_prices_per_space: [...new Set(sheet.listings.filter(l => l.cemeteryId === c.id && l.retailPerSpace).map(l => `${kindOf(l)} in ${l.garden || "unnamed garden"}: ${l.retailPerSpace}`))].slice(0, 12), photographs: c.photos.length, section_map: !!c.mapUrl }));
    }
    if (name === "cemeteries_near") {
      const city = String(a["city"] || "").toLowerCase().trim();
      const from = a["near_cemetery"] ? matchCemeteries(sheet, String(a["near_cemetery"])).find(c => c.latitude != null) : undefined;
      const origin = (from ?? (city ? sheet.cemeteries.find(c => c.city.toLowerCase().includes(city) && c.latitude != null) : undefined) ?? (city || a["near_cemetery"] ? undefined : place ?? undefined)) as Place | undefined;
      if (!origin) return { error: city || a["near_cemetery"] ? "That place is not in the cemetery directory. Ask which city it is in." : "The phone has not shared its location. Ask which city they are in." };
      const near = sheet.cemeteries.filter(c => c.id !== from?.id && c.latitude != null && c.longitude != null && (!a["with_stock_only"] || c.listingCount > 0))
        .map(c => ({ c, d: miles(origin, c as Place) })).sort((x, y) => x.d - y.d).slice(0, 6);
      blocks.push({ kind: "cemeteries", cemeteryIds: near.map(x => x.c.id) });
      return near.map(x => ({ name: x.c.name, city: x.c.city, miles_away: Math.round(x.d * 10) / 10, address: x.c.address, plots_on_sheet: x.c.listingCount }));
    }
    if (name === "show_cemetery_map") {
      const c = matchCemeteries(sheet, String(a["cemetery"] || ""))[0];
      if (!c) return { error: "Cemetery not found in the directory." };
      if (!c.mapUrl && (c.latitude == null || c.longitude == null)) return { error: `No map on file for ${c.name}.` };
      blocks.push({ kind: "map", cemeteryIds: [c.id] });
      // Without a section plan the card draws a street map of where the cemetery is; say which one was shown.
      return { shown: c.mapUrl ? "section map" : "street map of the cemetery's location (we hold no section map for it)", cemetery: c.name, address: c.address };
    }
    const listing = byRef(a["ref"]);
    if (name === "hold_plot" || name === "release_hold" || name === "purchase_agreement") {
      if (!listing) return { error: "No plot with that code on today's sheet. Search for it first, then use the code from the result." };
    }
    if (name === "hold_plot") {
      // A hold takes a plot off the sheet for everyone, so it is only placed when the team member's own words ask for one.
      const mineTurns = turns.filter(t => t.role === "user");
      const latest = mineTurns[mineTurns.length - 1]?.text ?? "";
      const lastReply = [...turns].reverse().find(t => t.role === "assistant")?.text ?? "";
      const asksHow = /^\s*(how|what|can|could|where|when|why|do|does|is|are)\b/i.test(latest) && !/\b(please|can you|could you)\b.*\b(hold|reserve)\b/i.test(latest);
      const direct = /\b(hold|reserve|book a showing|keep)\b/i.test(latest) && !asksHow;
      const confirmed = /^\s*(yes|yep|yeah|ok|okay|go ahead|do it|please do|sure)\b/i.test(latest) && /\b(hold|held|reserve)\b/i.test(lastReply);
      if (!direct && !confirmed) return { error: "The team member has not asked for a hold. Ask whether they want this plot held before placing one." };
      // The family's name comes from the team member, word for word; one they never typed is dropped.
      const said = mineTurns.map(t => t.text.toLowerCase()).join(" \n ");
      const typedName = String(a["buyer_name"] || "").trim();
      a["buyer_name"] = typedName && typedName.toLowerCase().split(/\s+/).every(w => said.includes(w)) ? typedName : "";
      const { until } = await placeHold(supabase, me, listing!.id, Number(a["days"]) || MAX_HOLD_DAYS, String(a["buyer_name"] || ""));
      blocks.push({ kind: "hold", listingId: listing!.id, note: until });
      const showing = String(a["showing"] || "").trim();
      if (showing) blocks.push({ kind: "office", request: await askOffice(supabase, me, `Showing: ${listing!.ref} at ${listing!.cemetery}`, `${listing!.ref} ${listing!.garden}, ${listing!.cemetery} — ${showing}${a["buyer_name"] ? ` — for ${a["buyer_name"]}` : ""}`) });
      return { held: true, until, office_told_about_showing: !!showing };
    }
    if (name === "release_hold") {
      await releaseHold(supabase, me, listing!.id);
      blocks.push({ kind: "released", listingId: listing!.id });
      return { released: true };
    }
    if (name === "purchase_agreement") {
      const l = listing!;
      const asked: string[] = (Array.isArray(a["space_numbers"]) ? a["space_numbers"] : []).map((x: unknown) => String(x).replace(/^(spaces?|graves?)\s+/i, "").trim()).filter(Boolean);
      const chosen = asked.map(x => l.spaceLabels.find(s => s.toLowerCase() === x.toLowerCase()) ?? l.spaceLabels.find(s => s.toLowerCase().startsWith(`${x.toLowerCase()} `)) ?? "");
      if (asked.length && l.spaceLabels.length && chosen.some(x => !x)) return { error: `That is not one of this listing's spaces. ${l.ref} holds spaces ${l.spaceLabels.join(", ")}. Ask which of those the buyer is taking.` };
      // Which spaces is the team member's to say: a number they never typed is the model's guess, so it is dropped and asked for.
      const said = turns.filter(t => t.role === "user").map(t => t.text.toLowerCase()).join(" \n ");
      const typed = (label: string) => new RegExp(`(^|[^a-z0-9])${label.split(" (")[0]!.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`).test(said);
      const guessed = chosen.length > 0 && chosen.length < l.spaces && chosen.some(x => !typed(x));
      const picked = guessed ? [] : l.spaceLabels.length ? chosen : asked;
      const count = picked.length || Math.min(l.spaces, Math.max(1, Number(a["spaces"]) || (guessed ? chosen.length : l.spaces)));
      if (count < l.spaces && !picked.length && l.spaceLabels.length) blocks.push({ kind: "outline", listingId: l.id, spaces: count, spaceLabels: [] });
      if (count < l.spaces && !picked.length && l.spaceLabels.length) return { outline_shown: true, drafted: false, error: `Ask which ${count === 1 ? "space" : `${count} spaces`} of ${l.spaceLabels.join(", ")} the buyer is taking. An agreement names the exact spaces.` };
      const spaceLabels = picked.length ? picked : count === l.spaces ? l.spaceLabels : [];
      // A buyer's name and email come from the team member, word for word. One they never typed is the model's invention and is dropped.
      const askedName = String(a["buyer_name"] || "").trim(), askedEmail = String(a["buyer_email"] || "").trim();
      const buyerEmail = askedEmail && said.includes(askedEmail.toLowerCase()) ? askedEmail : "";
      const buyerName = askedName && askedName.toLowerCase().split(/\s+/).every(w => said.includes(w)) ? askedName : "";
      const total = l.totals[count - 1] ?? l.perSpace * count;
      if (buyerName.length < 2 || !/^\S+@\S+\.\S+$/.test(buyerEmail)) {
        blocks.push({ kind: "outline", listingId: l.id, spaces: count, spaceLabels, ...(buyerName ? { buyerName } : {}), ...(buyerEmail ? { buyerEmail } : {}) });
        return { outline_shown: true, drafted: false, still_needed: [buyerName.length < 2 ? "buyer's full legal name" : "", !/^\S+@\S+\.\S+$/.test(buyerEmail) ? "buyer's email" : ""].filter(Boolean), spaces: count, which_spaces: spaceLabels, buyer_total: total, transfer_fee_included: l.transferFee, note: "The team member can open the card to fill in the buyer, or tell you the missing details." };
      }
      const agreement = await draftAgreement(supabase, request, sheet, me, { listingId: l.id, buyerName, buyerEmail, spaces: count, ...(picked.length ? { spaceLabels: picked } : {}) });
      blocks.push({ kind: "agreement", agreement });
      return { drafted: true, total: agreement.total, transfer_fee: agreement.transferFee, spaces: agreement.spaces, property_as_written: agreement.description, sent_to_buyer: false };
    }
    if (name === "ask_office") {
      const task = await askOffice(supabase, me, String(a["title"] || "Request from the field"), String(a["detail"] || ""));
      blocks.push({ kind: "office", request: task });
      return { sent: true };
    }
    if (name === "look_up_online") {
      const question = String(a["question"] || "").trim();
      if (!webLookupAllowed(question)) return { refused: "Not something to search the web for. Anything about our company, plots, prices, fees or process comes only from our own records: use the other tools, or offer to ask the office." };
      if (lookups++ >= 1) return { refused: "One web search per answer. Answer with what you have." };
      const found = await webAnswer(question);
      if (!found) return { found: null, note: "The web search gave nothing. Say you could not find it." };
      return { from_a_web_search_not_our_records: found, note: "Give this in one short sentence and make clear it is from a quick web search. If it names a cemetery, you may call cemetery_info to show its card and whether we have plots there." };
    }
    return { error: "Unknown tool." };
  }

  const system = [
    `You are the Texas Cemetery Brokers team assistant inside the staff phone app. You are talking to ${me.name}, a team member who is usually standing with a family at a cemetery or mortuary. Today is ${sheet.pricesAsOf}.`,
    `Today's price sheet has ${sheet.listings.length} listings at ${stock.length} cemeteries. Cemeteries with stock: ${stock.map(c => `${c.name} (${c.city}, ${c.listingCount})`).join("; ")}.`,
    "How to work:",
    "- The person asking is one of our selling agents, never a plot owner. 'How do I sell a plot', 'how do I make a sale', 'how does this work', 'what next' and similar mean: how do I sell one of our listed plots to a customer using this app. Call app_help for these; it shows the steps and a button to the purchase agreement form. Never ask the agent for a plot's details in reply to these.",
    "- Always use a tool before answering anything about plots, prices, cemeteries, holds, agreements or how the company works. You have a tool for nearly every question: search_plots, plot_details, sheet_overview, cemetery_info, cemeteries_near, show_cemetery_map, my_work, company_knowledge. If the first tool does not settle it, try another, or the same one with looser words, before giving up.",
    "- Work out what 'it', 'that one', 'the first one' or 'there' means from the conversation, and use the plot code or cemetery already mentioned.",
    "- For a general fact that our records do not hold (the largest or oldest cemetery in an area, a cemetery's history, size, faith or opening hours, who is buried there, a nearby funeral home), call look_up_online and give its answer in one short sentence, saying it is from a quick web search. Never use it for anything about our company, our plots, prices, fees, availability, paperwork or process, and never to second-guess what our own tools say; our records always win.",
    "- Never mention your tools, searches of the sheet or 'company knowledge' by name; just give the answer.",
    "- Never invent a plot, price, address, fee, space number or availability. If the tools truly have no answer, say what you do know in one sentence and offer to send the question to the office.",
    "- Customers usually name one or a few cemeteries. Search those first. When we have nothing there, say so plainly in the first sentence and then point to the closest alternatives the search returned.",
    "- The plots, cemeteries, holds and agreements you find are displayed as cards under your message, so do not list them again in words. Write one or two short sentences, under 45 words in all: the answer first, then the one detail that matters. Do not name each cemetery or plot on the cards. No markdown, no bullet lists.",
    "- A listing has a price for one space bought alone and a lower total when several are bought together. Quote the one-space price, or the total for the number wanted, exactly as the tools give them; never multiply or divide a price yourself. For part of a listing, take the total for that many spaces from plot_details. Say the transfer fee is included once. Never mention a brokerage or adjustment fee, commissions, what the seller receives, or any seller's name. The cemetery's own price is what the cemetery charges for the same kind of space.",
    "- Write money with a dollar sign and commas ($17,595). The transfer fee is the cemetery's own charge for recording the new owner; it is included once in our buyer price, whatever the number of spaces.",
    "- For questions about how the company works (fees, process, paperwork, timing, cancellation, what to tell a family), call company_knowledge and state only what its notes say. If the notes do not give a figure or a length of time, say it is not on file rather than estimating.",
    "- 'Ready now' means the paperwork is complete and it can transfer immediately; '7+ days' and '14+ days' mean paperwork is still coming in, so it is not cleared for an immediate at-need burial.",
    `- A hold lasts at most ${MAX_HOLD_DAYS} days and is also how a showing is booked. Only place or release a hold or message the office when the team member asks for it.`,
    "- When asked to generate, draft, write up or start a purchase agreement, call purchase_agreement straight away with what you know. An agreement names the exact spaces being bought: if the buyer is taking only some of a listing's spaces, find out which ones (by their numbers) before calling it. It shows an outline card; if the buyer's name or email is missing, ask for it in one sentence. Nothing is sent to the buyer until the team member emails it or the buyer signs from the card.",
    "- A buyer may cancel a purchase agreement before midnight of the fifth calendar day after signing. After the buyer signs, the office countersigns, takes payment and books the transfer with the cemetery.",
    "- Refer to plots by their code (for example DFW-56) and garden name. Whenever you single out a plot (the cheapest, the best match, the one you suggest), give its code: that plot is then shown as the first card, so your words and the cards always agree. Only single out a plot that a tool returned in this answer.",
    "- When a customer, family or owner wants to sell a plot they own, call app_help with topic list: it gives the link to the seller form on our website, texascemeterybrokers.com/sell. Do not ask for the plot's details yourself.",
    "- This is a chat between colleagues, not an email. Never write a greeting, 'Dear', a sign-off, a signature or a list of plots; never copy wording from company notes. Plain sentences only, at most three.",
    "- For a question you cannot settle, the team member can ring Simon on (310) 804-0986, or the office on (214) 230-4740; both are buttons on the Office tab. Never share another team member's buyers or agreements.",
    "- Company contact: Texas Cemetery Brokers, Dallas, (214) 230-4740, info@texascemeterybrokers.com, operated with Bayer Cemetery Brokers.",
  ].join("\n");

  // Only the recent part of a conversation goes to the model, and long messages are shortened: older turns add cost, not answers.
  const messages: any[] = [{ role: "system", content: system }, ...turns.slice(-8).map(t => ({ role: t.role, content: t.text.slice(0, 700) }))];
  let text = "";
  // The two questions agents ask most are answered from the guide itself, the same way every time, without a model call.
  const latest = (turns[turns.length - 1]?.text ?? "").trim();
  const quick = helpTopicFor(latest);
  if (quick) {
    await run("app_help", { topic: quick });
    text = quick === "list" ? "Send them to the seller form on our website; the office takes it from there." : "Here is how to sell one of our plots with this app, start to finish.";
  }
  for (let step = 0; step < 7 && !quick; step++) {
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
      try { result = await run(c.name, JSON.parse(c.args || "{}")); if (process.env["FIELD_ASSISTANT_TRACE"]) console.log("[field-assistant]", c.name, c.args); }
      catch (e) { result = { error: e instanceof Error ? e.message : "That could not be done." }; }
      messages.push({ role: "tool", tool_call_id: c.id || `call_${step}_${i}`, content: JSON.stringify(result).slice(0, 12000) });
    }
  }
  const stuck = !text && !blocks.length;
  if (!text) text = blocks.length ? "Here is what I found." : "I could not find that on the sheet or in our notes. I can send the question to the office for you.";

  // The plots the answer names by code lead the cards, so what is said and what is shown never disagree.
  const onCards = new Set(blocks.filter(b => b.kind === "plots").flatMap(b => b.listingIds ?? []));
  const named = plotsAnswerNames(text, sheet.listings.map(l => ({ id: l.id, ref: l.ref, garden: onCards.has(l.id) ? l.garden || l.section : "", prices: onCards.has(l.id) ? [l.perSpace, ...l.totals] : [] })));
  if (named.length) {
    // A labelled shelf ("Your holds") keeps exactly what it was given; named plots only join an unlabelled one.
    let shelf = blocks.find(b => b.kind === "plots" && !b.note);
    if (shelf) shelf.listingIds = [...new Set([...named, ...(shelf.listingIds ?? [])])];
    else if (!blocks.some(b => ["hold", "released", "agreement", "outline"].includes(b.kind) || (b.kind === "plots" && b.note))) { shelf = { kind: "plots", listingIds: named }; blocks.unshift(shelf); }
    // A named plot sits on one shelf only.
    for (const b of blocks) if (b.kind === "plots" && !b.note && b !== shelf && shelf) b.listingIds = (b.listingIds ?? []).filter(id => !named.includes(id));
  }
  const shown = blocks.filter(b => b.kind !== "plots" || b.listingIds?.length).flatMap(b => b.listingIds ?? []);
  const first = sheet.listings.find(l => l.id === shown[0]);
  const outline = blocks.find(b => b.kind === "outline");
  const asked = turns[turns.length - 1]?.text ?? "";
  const suggestions = stuck ? [`Ask the office: ${asked}`.slice(0, 90), "What do we have near me?"]
    : blocks.some(b => b.kind === "agreement") ? ["Ask the office to book the transfer", "Show my holds and agreements"]
    : outline ? []
    : blocks.some(b => b.kind === "guide") ? ["What is ready now at Sparkman-Hillcrest?", "Show my holds and agreements"]
    : blocks.some(b => b.kind === "hold") && first ? [`Start a purchase agreement for ${first.ref}`, "Show my holds and agreements"]
    : blocks.some(b => b.kind === "hold") ? ["Show my holds and agreements"]
    : first ? [`Put ${first.ref} on hold`, `Start a purchase agreement for ${first.ref}`, `What does the cemetery charge at ${first.cemetery}?`, `Show the map for ${first.cemetery}`]
    : blocks.some(b => b.kind === "cemeteries") ? ["What do we have there?", "Which cemeteries nearby have plots?"]
    : ["What do we have near me?", "Which cemeteries have single plots?", "Show my holds and agreements"];
  return { blocks: [{ kind: "text", text }, ...blocks.filter(b => b.kind !== "plots" || b.listingIds?.length)], suggestions };
}
