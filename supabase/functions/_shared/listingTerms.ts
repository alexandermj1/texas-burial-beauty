// Which listing agreement wording a seller's agreement is built from. Kept free of PDF imports so tests can load it.
/** Listing agreement wording generations. A signed or sent agreement keeps the one it was made with. */
export type ListingTermsVersion = 'legacy' | 'current' | 'cancel299';
/** Quotes sent from this moment carry the $299 cancellation terms (Starter and Pro; none on Featured). */
export const CANCEL_FEE_FROM = '2026-12-15T02:30:00Z';
export const CURRENT_FEES_FROM = '2026-10-10T12:46:30Z';
export function listingTermsVersion(quoteSentAt?: string | null): ListingTermsVersion {
  if (!quoteSentAt) return 'cancel299';
  const t = Date.parse(quoteSentAt);
  if (t >= Date.parse(CANCEL_FEE_FROM)) return 'cancel299';
  return t >= Date.parse(CURRENT_FEES_FROM) ? 'current' : 'legacy';
}
export function listingAgreementTemplateFile(version?: unknown): string {
  if (version === 'cancel299') return 'listing-agreement-cancel299.pdf';
  return version === 'current' ? 'listing-agreement-current.pdf' : 'listing-agreement-template.pdf';
}
