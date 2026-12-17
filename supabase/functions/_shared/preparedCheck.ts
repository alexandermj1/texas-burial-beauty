// Checks that a prepared seller document says what the record says, before
// anyone is told it is ready or it is emailed. Pure helpers (no database) so
// the same rules run in generate-contract, the Seller AI paperwork steps and tests.

/** Blanks that are deliberate. The Seller AI must never report these as a failed or unfilled document. */
export const BLANK_BY_DESIGN: Record<string, string> = {
  affidavit_heirship: "The Affidavit of Heirship is ALWAYS a blank form (owner decision, Sept 2026): the family writes in the affiant, decedent, heirs, marital history and property by hand, then signs before a notary. A blank affidavit is correct and ready to send. Never call it unfilled, failed or in need of repair, never tell the seller not to sign it for that reason, and never rebuild it to 'fill it in'.",
  poa: "On a Limited Power of Attorney these are left blank on purpose: each signer's residential address (written at signing), the county and notary block (completed by the notary), every signature and date, and the broker's Acceptance of Appointment (signed by us after it arrives). Only the signer name(s), the cemetery and the property description are printed. Phone and email appear only on the internal data sheet.",
  spousal_consent: "Signature, date, county and notary block are completed at signing.",
  listing_agreement: "Signature lines and dates are completed when the seller signs online.",
};

const strip = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Lower-case words and numbers only, so punctuation, bullets and line breaks never cause a false mismatch. */
export const words = (s: unknown): string[] => strip(s).replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
export const sameWording = (a: unknown, b: unknown) => words(a).join(" ") === words(b).join(" ");

/** True when the "co-owner" is just the seller again (e.g. the deed names only the seller). */
export function sameParty(a: unknown, b: unknown): boolean {
  const x = words(a), y = words(b);
  if (!x.length || !y.length) return false;
  const [small, big] = x.length <= y.length ? [x, y] : [y, x];
  return small.length >= 2 && small[0] === big[0] && small[small.length - 1] === big[big.length - 1] && small.every((t) => big.includes(t));
}

/** Two spellings of one person's name: every word of the shorter appears in the longer (an initial matches its full word). */
export function compatibleNames(a: unknown, b: unknown): boolean {
  const x = words(a), y = words(b);
  if (!x.length || !y.length) return false;
  const [small, big] = x.length <= y.length ? [x, y] : [y, x];
  return small.every((w) => big.includes(w) || (w.length === 1 && big.some((h) => h.startsWith(w))) || big.some((h) => h.length === 1 && w.startsWith(h)));
}

/**
 * The deed owners other than the signer, for the "co-owner" line. A deed that names only the
 * seller gives "", and a deed naming the seller and others gives just the others — the seller
 * is never printed as their own co-owner. A list we cannot split safely is returned unchanged.
 */
export function otherOwners(deedOwners: unknown, seller: unknown): string {
  const raw = String(deedOwners ?? "").trim();
  if (!raw) return "";
  const parts = raw.split(/\s*(?:,|;|&|\band\b)\s*/i).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return sameParty(raw, seller) ? "" : raw;
  if (parts.some((p) => words(p).length < 2)) return raw;
  const others = parts.filter((p) => !sameParty(p, seller));
  return others.length === parts.length ? raw : others.join(" and ");
}

export type ExpectedFill = { names: string[]; plot: string; cemetery: string };

/** Names printed on a prepared contract, from its saved fill data. */
export function printedNames(fill: Record<string, unknown> | null | undefined): string[] {
  const f = fill ?? {};
  const joint = Array.isArray(f["joint_names"]) ? (f["joint_names"] as unknown[]).map(String).filter((n) => n.trim()) : [];
  return joint.length > 1 ? joint : [String(f["seller_name"] ?? "")].filter((n) => n.trim());
}

/**
 * Why an unsigned prepared document no longer matches the record ([] = current).
 * Staff-typed names (manual_edit) are final while they are still a spelling of the people the
 * checklist asks for; once the checklist names someone else (a corrected name), they are stale too.
 */
export function staleReasons(kind: string, fill: Record<string, unknown> | null | undefined, expected: ExpectedFill, requested: string[] = []): string[] {
  const f = fill ?? {};
  const out: string[] = [];
  if (kind === "affidavit_heirship") return out; // a blank form prints none of these, so it cannot go stale
  {
    if (f["manual_edit"] === true) {
      const have = printedNames(f), want = requested.filter((n) => n.trim());
      if (want.length && (have.length !== want.length || want.some((n, i) => !compatibleNames(n, have[i]))))
        out.push(`name typed as "${have.join(" & ") || "nothing"}" but the checklist now asks for "${want.join(" & ")}"`);
    } else {
      const have = printedNames(f), want = expected.names.filter((n) => n.trim());
      if (want.length && (have.length !== want.length || want.some((n, i) => !sameWording(n, have[i]))))
        out.push(`name printed as "${have.join(" & ") || "nothing"}" but the record now says "${want.join(" & ")}"`);
    }
    if (expected.plot.trim() && !sameWording(f["plot_description"], expected.plot))
      out.push(`property printed as "${String(f["plot_description"] ?? "").trim() || "nothing"}" but the record now says "${expected.plot.trim()}"`);
  }
  // A shorter or longer form of the same cemetery name ("Sunset Memorial" / "Sunset Memorial Park") is not a change.
  const shortForm = (a: unknown, b: unknown) => { const x = words(a), y = words(b); const [sm, bg] = x.length <= y.length ? [x, y] : [y, x]; return sm.length > 0 && sm.every((w, i) => bg[i] === w); };
  if (expected.cemetery.trim() && String(f["cemetery"] ?? "").trim() && !shortForm(f["cemetery"], expected.cemetery))
    out.push(`cemetery printed as "${String(f["cemetery"]).trim()}" but the record now says "${expected.cemetery.trim()}"`);
  return out;
}

/** What a document cannot be prepared without. */
export function missingInputs(kind: string, expected: ExpectedFill): string[] {
  if (kind === "affidavit_heirship") return [];
  const out: string[] = [];
  if (!expected.names.some((n) => words(n).length)) out.push("the signer's name");
  if (!words(expected.cemetery).length) out.push("the cemetery");
  if (!words(expected.plot).length) out.push("the property description (section, lot and space numbers)");
  return out;
}

async function inflate(bytes: Uint8Array): Promise<Uint8Array | null> {
  try {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch { return null; }
}

const latin1 = (b: Uint8Array) => { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return s; };

/** Text a typeset (pdf-lib) document actually prints. Scanned or image-only PDFs return "". */
export async function pdfText(bytes: Uint8Array): Promise<string> {
  const raw = latin1(bytes);
  const out: string[] = [];
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) {
    const start = m.index + m[0].length;
    const end = raw.indexOf("endstream", start);
    if (end < 0) break;
    let body = bytes.subarray(start, end);
    while (body.length && (body[body.length - 1] === 10 || body[body.length - 1] === 13)) body = body.subarray(0, body.length - 1);
    const text = latin1((await inflate(body)) ?? body);
    re.lastIndex = end;
    if (!/\bT[jJ]\b/.test(text)) continue;
    for (const t of text.matchAll(/<([0-9A-Fa-f\s]+)>\s*Tj|\(((?:\\.|[^\\)])*)\)\s*Tj|\[((?:[^\]\\]|\\.)*)\]\s*TJ/g)) {
      const hex = (h: string) => (h.replace(/\s+/g, "").match(/../g) ?? []).map((x) => String.fromCharCode(parseInt(x, 16))).join("");
      const lit = (l: string) => l.replace(/\\([nrtbf()\\])/g, (_, c) => (c === "n" || c === "r" || c === "t" ? " " : c));
      if (t[1] != null) out.push(hex(t[1]));
      else if (t[2] != null) out.push(lit(t[2]));
      else if (t[3] != null) out.push([...t[3].matchAll(/<([0-9A-Fa-f\s]+)>|\(((?:\\.|[^\\)])*)\)/g)].map((p) => (p[1] != null ? hex(p[1]) : lit(p[2]!))).join(""));
    }
  }
  return out.join(" ");
}

/** What the record says should be printed but the PDF does not show ([] = all present). */
export function missingFromPdf(text: string, expected: ExpectedFill): string[] {
  // Each value must appear as its own run of words, in order — so a surname shared with another
  // signer, or a number that appears elsewhere on the page, cannot hide a wrong spelling.
  const page = ` ${words(text).join(" ")} `;
  const absent = (s: string) => { const w = words(s).join(" "); return !!w && !page.includes(` ${w} `); };
  const out: string[] = [];
  for (const n of expected.names) if (absent(n)) out.push(`signer name "${n}"`);
  if (absent(expected.plot)) out.push(`property description "${expected.plot}"`);
  if (absent(expected.cemetery)) out.push(`cemetery "${expected.cemetery}"`);
  return out;
}
