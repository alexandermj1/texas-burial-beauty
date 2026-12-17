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
