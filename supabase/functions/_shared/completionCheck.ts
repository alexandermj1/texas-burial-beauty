// Weekly paperwork completion check: decides, without any AI call, which sellers
// have every requested item in (so the file moves to Complete) and which are
// only one or two items away (so staff get one short list instead of a scan of everyone).
import { documentProgress, type ProgressAnswers, type ProgressContract, type ProgressDoc } from "./documentProgress.ts";

export const CLOSE_OUTSTANDING_MAX = 2;
const NOT_PAPERWORK = ["D1", "LA", "REVIEW", "NOTE"];

export type CompletionVerdict = { verdict: "complete" | "close" | "not_ready"; total: number; atGlendale: number; outstanding: string[]; sellerPostedOnly: number };

export function completionVerdict(docs: ProgressDoc[], sub: { la_signed_at?: string | null; ownership_answers?: ProgressAnswers }, contracts: ProgressContract[] = []): CompletionVerdict {
  const p = documentProgress(docs, sub, contracts);
  // Owner rule (15 Dec 2026): go with whichever side says the item is in — the office's receipt log, the
  // seller's "sent" tick, or the request itself marking it received (an attached copy alone is not that) — and a
  // missing deed never holds a file back. An uploaded copy counts once it has been checked and found correct
  // (copy_verified_at); an attached copy nobody has checked does not.
  const outstanding = p.items.filter(i => i.code !== "D1" && !i.atGlendale && !i.markedIn && !i.copyChecked).map(i => i.person && !String(i.label).includes(i.person) ? `${i.label} (${i.person})` : String(i.label));
  // A deed or signed agreement alone is not completed transfer paperwork.
  const hasPaperwork = p.items.some(i => !NOT_PAPERWORK.includes(i.code));
  const base = { total: p.total, atGlendale: p.atGlendale, outstanding, sellerPostedOnly: p.sellerPostedOnly };
  if (!p.total || !hasPaperwork) return { ...base, verdict: "not_ready" };
  if (!outstanding.length) return { ...base, verdict: "complete" };
  // "Close" needs most of the request back, so a two-item request with nothing in is not close.
  if (outstanding.length <= CLOSE_OUTSTANDING_MAX && p.total - outstanding.length > outstanding.length) return { ...base, verdict: "close" };
  return { ...base, verdict: "not_ready" };
}
