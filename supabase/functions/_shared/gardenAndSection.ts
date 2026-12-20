// How a plot's garden and section are printed from the lawn and section typed on its record.
// Shared by the price sheets, the phone app and the emails that place a plot on its cemetery map.

// Anything from a lot, space, tier or crypt number onwards identifies the exact property and is never printed.
const IDENTIFIER = /(^|[\s,;(])(lot|spaces?|spc|sp|graves?|plots?|tier|row|crypt|niche|level|number|no\.?|#)(?:\s*[#:/-]?\s*\d|\s*[#/]|\s+(?!of\b|in\b|at\b|on\b|to\b|by\b|or\b)[a-z]{1,2}\d*\b)/i;
const UNKNOWN = /don.?t know|do not know|unknown|not sure|^n\/?a$|^none$|^tbd$/i;
const tidy = (v: string) => v.replace(/\s+/g, " ").replace(/^[\s,;:./-]+|[\s,;:./-]+$/g, "");
const titled = (v: string) => /[a-z]/.test(v) || v.length < 3 ? v : v.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\b(Of|The|And)\b/g, w => w.toLowerCase()).replace(/^./, c => c.toUpperCase()).replace(/\b(Ii|Iii|Iv)\b/g, w => w.toUpperCase());
const named = (v: string) => /^(\d[\w-]*|[a-z])$/i.test(v) ? `Section ${v.toUpperCase()}` : titled(v);
const same = (a: string, b: string) => a.toLowerCase().replace(/^the\s+/, "") === b.toLowerCase().replace(/^the\s+/, "");

function parts(value: string | null | undefined): string[] {
  const text = String(value || "").split("·")[0]!.replace(/\([^)]*\)/g, " ");
  const kept: string[] = []; let fallback = "";
  let open = true;
  for (const raw of text.split(/[,;]/)) {
    const part = tidy(raw);
    if (!part) continue;
    if (IDENTIFIER.test(` ${part}`)) {
      // Keep any plain name written before the identifier in the same phrase, e.g. "Pioneer Gardens Lot 6A".
      const before = tidy(` ${part}`.replace(new RegExp(IDENTIFIER.source + ".*$", "i"), ""));
      if (open && before && !UNKNOWN.test(before)) kept.push(before);
      open = false; continue;
    }
    if (UNKNOWN.test(part)) continue;
    if (open) kept.push(part);
    else if (!fallback && /^(block|section)\s+[\w-]+$/i.test(part)) fallback = part;
  }
  if (!kept.length && fallback) kept.push(fallback);
  return kept.flatMap(p => { const m = p.match(/^(.+?)\s+(Section\s+[\w-]+)$/i); return m ? [m[1]!, m[2]!] : [p]; }).map(named).filter(p => p.length <= 60);
}

/** Garden and section as printed: names and section codes only, never a lot, space, tier or crypt number. */
export function gardenAndSection(lawn: string | null | undefined, section: string | null | undefined) {
  const lawnParts = parts(lawn), sectionParts = parts(section);
  const first = lawnParts[0] || sectionParts[0] || "";
  const garden = tidy(first.split("/")[0]!) || first;
  if (!garden) return { garden: "", section: "" };
  const rest = (lawnParts[0] ? sectionParts : sectionParts.slice(1))
    .map(p => named(tidy(p.replace(new RegExp(garden.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), ""))))
    .filter(p => p && !same(p, garden) && !/^block\b/i.test(p));
  return { garden, section: rest[0] || "" };
}
