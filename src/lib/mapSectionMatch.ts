// Which drawn section of a cemetery map a plot lies in, from the garden and section words on its record.
// Cautious on purpose: a plot is shown on the map only when one section fits; a doubtful fit shows no highlight.

export type NamedSection = { id: string; name: string };

// Words that say nothing about which section it is.
const FILLER = new Set(["garden", "gardens", "of", "the", "section", "sec", "lawn", "and", "at", "block", "area"]);
// Words that point to a different place than the plain name does ("Roses Extension" is not "Roses").
const QUALIFIER = new Set(["extension", "annex", "north", "south", "east", "west", "i", "ii", "iii", "iv", "mausoleum", "columbarium", "niche", "niches", "crypt", "crypts", "estate", "estates", "court", "courts", "patio", "terrace", "chapel"]);

/** The telling words of a name: "Garden of Prayer 32A" gives prayer, 32, a. */
export function sectionWords(text: string | null | undefined): string[] {
  return String(text || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\bsaint\b/g, "st")
    .replace(/\bext\b\.?/g, "extension")
    // "Veteran's II" on a map is "Veterans 2" on a record. A lone "I" stays a letter: it is also a section name.
    .replace(/['’]s\b/g, "s")
    .replace(/\biv\b/g, "4")
    .replace(/\biii\b/g, "3")
    .replace(/\bii\b/g, "2")
    .replace(/(\d)([a-z])/g, "$1 $2")
    .replace(/([a-z])(\d)/g, "$1 $2")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(w => w && !FILLER.has(w));
}

const isCode = (w: string) => /^\d+$/.test(w) || w.length === 1;
const isWord = (w: string) => /^[a-z]{3,}$/.test(w);

// Long words may differ by one letter, as records and maps spell "Gethsemani" and "Gethsemane".
function sameWord(a: string, b: string) {
  if (a === b) return true;
  if (a.length < 6 || b.length < 6 || Math.abs(a.length - b.length) > 1 || !isWord(a) || !isWord(b)) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1);
}
const has = (set: string[], w: string) => set.some(x => sameWord(x, w));
const within = (small: string[], big: string[]) => small.length > 0 && small.every(w => has(big, w));
const same = (a: string[], b: string[]) => within(a, b) && within(b, a);
const one = <T,>(found: T[]) => (found.length === 1 ? found[0]! : null);

/** The section a plot lies in, or null when the record does not settle on one. */
export function matchMapSection(garden: string | null | undefined, section: string | null | undefined, sections: NamedSection[]): NamedSection | null {
  const names = new Set(sections.map(s => s.name));
  // "Love (2)" is a second piece of "Love" on the drawing, not another section.
  const items = sections
    .filter(s => { const m = s.name.match(/^(.*) \(\d+\)$/); return !(m && names.has(m[1]!)); })
    .map(s => ({ s, words: sectionWords(s.name) }))
    .filter(i => i.words.length);
  const g = sectionWords(garden), sec = sectionWords(section);
  const both = [...new Set([...g, ...sec])];
  const tries = [both, sec, g].filter((t, i, all) => t.length && all.findIndex(x => same(x, t)) === i);

  // 1. The record names the section outright.
  for (const t of tries) {
    const exact = items.filter(i => same(i.words, t));
    if (exact.length) return one(exact)?.s ?? null;
  }
  // 2. The record gives part of the map's name ("28" for "Peace 28"), and only one section carries it.
  for (const t of tries) {
    const holding = items.filter(i => within(t, i.words));
    if (!holding.length) continue;
    if (holding.length === 1) return holding[0]!.s;
    const codes = t.filter(isCode);
    const byCode = holding.filter(i => same(i.words.filter(isCode), codes));
    return codes.length ? one(byCode)?.s ?? null : null;
  }
  // 3. The map's name sits inside a longer record ("2-A (Masonic)"), with nothing left over that points elsewhere.
  const inside = items
    // A bare code ("2-A") only counts when the record opens with it; "Patio A" is not section A.
    .filter(i => (i.words.some(isWord) || i.words.every((w, n) => both[n] === w)) && within(i.words, both) && !both.some(w => !has(i.words, w) && (isCode(w) || QUALIFIER.has(w))))
    .sort((a, b) => b.words.length - a.words.length);
  if (!inside.length || (inside[1] && inside[1].words.length === inside[0]!.words.length)) return null;
  return inside[0]!.s;
}
