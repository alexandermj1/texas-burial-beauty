// Which individual spaces a listing holds, read from the office's free-text "space numbers", so the phone app
// can sell named spaces (3F and 3G) instead of a bare count. Shared by the app's sheet, agreements and assistant.

/** One label per space ("3", "6 (Lot 55)"), or an empty list when the text does not name exactly `count` spaces. */
export function spaceLabels(raw: string | null | undefined, count: number): string[] {
  const text = String(raw || "").replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();
  if (!text || count < 1) return [];
  if (count === 1) return text.length <= 40 && !/[;&]|\band\b/i.test(text) ? [text.replace(/^(spaces?|graves?)\s+/i, "")] : [];
  const out: string[] = [];
  for (const group of text.split(";")) {
    let g = group.trim();
    if (!g) continue;
    let suffix = "";
    const lot = g.match(/^(lot\s+[\w-]+)\s*[:,]?\s*/i);
    if (lot) { suffix = ` (Lot ${lot[1]!.replace(/^lot\s+/i, "")})`; g = g.slice(lot[0].length); }
    g = g.replace(/^(spaces?|graves?|crypts?|niches?)\s+/i, "");
    for (const part of g.split(/\s*(?:,|&|\band\b)\s*/i)) {
      const p = part.trim();
      if (!p) continue;
      const range = p.match(/^(\d+)\s*-\s*(\d+)$/);
      const from = Number(range?.[1]), to = Number(range?.[2]);
      if (range && to > from && to - from < 20) for (let n = from; n <= to; n++) out.push(`${n}${suffix}`);
      else out.push(`${p}${suffix}`);
    }
  }
  return out.length === count && new Set(out).size === count && out.every(l => l.length <= 28) ? out : [];
}

const list = (items: string[]) => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

type Described = { section?: string | null; lawn?: string | null; space_numbers?: string | null; plot_description?: string | null };

/** The property wording for an agreement. A part of a listing names the chosen spaces first and says they are only part of it. */
export function describeProperty(seller: Described, chosen: string[], total: number): string {
  const full = String(seller.plot_description || "").trim();
  const has = (v: string) => full.toLowerCase().includes(v.toLowerCase());
  const base = [
    seller.section && !(full && has(String(seller.section))) ? `Section ${seller.section}` : "",
    seller.lawn && seller.lawn !== seller.section && !(full && has(String(seller.lawn))) ? `Lawn/Garden ${seller.lawn}` : "",
    full || (seller.space_numbers ? `Space(s) ${seller.space_numbers}` : ""),
  ].filter(Boolean).join(", ");
  if (!chosen.length || chosen.length >= total) return base;
  return `Space${chosen.length > 1 ? "s" : ""} ${list(chosen)} only, being ${chosen.length} of the ${total} spaces at: ${base}`.slice(0, 780);
}

/** Where exactly the property lies, as the record words it: section, block, lot and spaces. */
export function plotLocation(seller: Described): string {
  const clean = (v: unknown) => String(v || "").replace(/\s+/g, " ").replace(/^[\s·,;-]+|[\s·,;-]+$/g, "").trim();
  const full = clean(seller.plot_description);
  if (full) return full;
  const section = clean(seller.section), lawn = clean(seller.lawn), spaces = clean(seller.space_numbers);
  return [lawn && lawn !== section ? lawn : "", section ? (/^(section|block|lot|garden)/i.test(section) ? section : `Section ${section}`) : "", spaces ? (/^(lot|space|grave|crypt|niche|block)/i.test(spaces) ? spaces : `Space${/[,&-]|\band\b/i.test(spaces) ? "s" : ""} ${spaces}`) : ""].filter(Boolean).join(" · ");
}

/** The plot codes an answer names ("DFW-56", "dfw 56"), in the order they are first mentioned. */
export function mentionedRefs(text: string, refs: string[]): string[] {
  const found: { ref: string; at: number }[] = [];
  for (const ref of refs) {
    const pattern = ref.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[-\s]+/g, "[-\\s]?");
    const at = text.search(new RegExp(`(^|[^A-Za-z0-9])${pattern}(?![0-9])`, "i"));
    if (at >= 0) found.push({ ref, at });
  }
  return found.sort((a, b) => a.at - b.at).map(f => f.ref);
}

/**
 * Which of the plots on the cards an answer is talking about, best match first: a plot named by its code, then one whose
 * garden and price are both in the words, then one whose garden or price is. Those cards go first, so the words and the cards agree.
 */
export function plotsAnswerNames(text: string, plots: { id: string; ref: string; garden: string; prices: number[] }[]): string[] {
  const byRef = mentionedRefs(text, plots.map(p => p.ref)).map(ref => plots.find(p => p.ref === ref)!.id);
  const lower = text.toLowerCase();
  const prices = new Set([...text.matchAll(/\$\s?(\d[\d,]*)/g)].map(m => Number(m[1]!.replace(/,/g, ""))));
  const score = (p: { garden: string; prices: number[] }) => {
    const garden = p.garden.trim().toLowerCase();
    return (garden.length >= 4 && lower.includes(garden) ? 2 : 0) + (p.prices.some(v => prices.has(v)) ? 3 : 0);
  };
  const rest = plots.filter(p => !byRef.includes(p.id)).map(p => ({ id: p.id, s: score(p) })).filter(x => x.s > 0);
  const best = Math.max(0, ...rest.map(x => x.s));
  // With a code in the answer the code decides; otherwise the strongest match among the cards leads.
  const loose = byRef.length ? [] : rest.filter(x => x.s === best).map(x => x.id);
  return [...byRef, ...loose];
}
