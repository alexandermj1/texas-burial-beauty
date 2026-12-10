type DraftState = { status?: string | null; error?: string | null } | null | undefined;

const RETRYABLE_PREFIXES = [
  "Inventory changed. Draft again before approving.",
  "Pricing policy changed.",
  "The email contains an unverified price.",
  "The email is missing a verified total",
];

/** Only pre-delivery validation failures are safe to redraft; never retry an ambiguous Gmail send. */
export function retryableAutomaticSendDraft(draft: DraftState): boolean {
  const error = String(draft?.error ?? "");
  return draft?.status === "proposed" && !error.startsWith("Retry failed:") && RETRYABLE_PREFIXES.some((prefix) => error.startsWith(prefix));
}

export function automaticSendError(previous: string | null | undefined, error: unknown): string {
  const message = String(error ?? "Unknown automatic send error").slice(0, 500);
  return previous ? `Retry failed: ${message}` : message;
}
