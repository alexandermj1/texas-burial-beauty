/** Only the email changes; exact existing terms, seller-supplied markers and token remain intact. */
export function correctedAgreementEmail(c: { kind: string; status: string; signed_at?: string | null; countersigned_at?: string | null; notarized_at?: string | null; completed_at?: string | null; fill_data?: Record<string, any> | null }, email: unknown): Record<string, any> {
  if (c.kind !== 'listing_agreement' || !['draft', 'sent', 'viewed'].includes(c.status) || c.signed_at || c.countersigned_at || c.notarized_at || c.completed_at) throw new Error('Signed or inactive agreements cannot be rewritten');
  const next = String(email ?? '').trim().toLowerCase();
  if (!/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(next)) throw new Error('Valid seller contact email required');
  if (!c.fill_data || !Object.keys(c.fill_data).length) throw new Error('Existing agreement terms are missing');
  return { ...c.fill_data, email: next };
}

/** Evidence-backed descriptive repair only; financial and seller-entered terms stay exact. */
export function repairedUnsignedAgreement(c: Parameters<typeof correctedAgreementEmail>[0], patch: Record<string, unknown>): Record<string, any> {
  const fill = correctedAgreementEmail(c, patch["email"] ?? c.fill_data?.["email"]);
  for (const key of ["seller_name", "plot_description", "cemetery"] as const) {
    if (patch[key] == null) continue;
    const value = String(patch[key]).trim();
    if (!value || value.length > 500) throw new Error(`Invalid ${key}`);
    fill[key] = value;
  }
  // The co-owner line may be corrected or cleared (a seller is never their own co-owner).
  if (patch["co_owner_name"] != null) {
    const value = String(patch["co_owner_name"]).trim();
    if (value.length > 500) throw new Error("Invalid co_owner_name");
    fill["co_owner_name"] = value;
  }
  return fill;
}