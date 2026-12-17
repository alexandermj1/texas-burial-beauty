// Which purchase agreements the staff phone app still lists under Deals. Kept apart from the data code so the rule can be tested.
const DAY = 86_400_000;

export type DealAgreement = { status: string; created_at: string; sent_at?: string | null; paid_at?: string | null };

/**
 * Still worth showing: a draft from the last two weeks, one out for signature in the last month, anything signed and
 * awaiting payment, or a sale paid in the last month. Unsigned paperwork for a plot that has left the sheet is finished business.
 */
export function agreementIsCurrent(a: DealAgreement, plotOnSheet: boolean, now: number): boolean {
  const age = (v: string | null | undefined) => (v ? now - Date.parse(v) : Infinity);
  if (a.status === "void") return false;
  if (a.status === "paid") return age(a.paid_at) < 30 * DAY;
  if (a.status === "buyer_signed" || a.status === "countersigned") return true;
  if (!plotOnSheet) return false;
  return a.status === "draft" ? age(a.created_at) < 14 * DAY : age(a.sent_at || a.created_at) < 30 * DAY;
}

/** The family a colleague is holding a plot for is shown only to that colleague and to the owner's account. */
export const holdBuyerFor = (buyer: string, viewer: { holder: boolean; admin: boolean }) => (viewer.holder || viewer.admin ? buyer : "");

/**
 * One purchase agreement at a time for a plot: the unsigned agreement still in play for it, if there is one.
 * A new one can only be written after that one is cancelled (or has gone stale and dropped off Deals).
 */
export function openAgreementFor<T extends DealAgreement & { id: string }>(rows: T[], now: number): T | undefined {
  return rows.find(a => ["draft", "sent", "viewed"].includes(a.status) && agreementIsCurrent(a, true, now));
}
