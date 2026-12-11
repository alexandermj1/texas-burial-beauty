import { describe, expect, it } from "vitest";
import { automaticSendError, retryableAutomaticSendDraft, resumableAutomaticSendDraft, AUTOMATIC_SEND_PENDING } from "../../supabase/functions/buyer-agent/sendRecovery";

describe("Buyer AI automatic send recovery", () => {
  it("resumes only marked automatic work before delivery, never manual or ambiguous sends", () => {
    expect(resumableAutomaticSendDraft({ status: "proposed", error: AUTOMATIC_SEND_PENDING })).toBe(true);
    expect(resumableAutomaticSendDraft({ status: "proposed", error: null })).toBe(false);
    expect(resumableAutomaticSendDraft({ status: "sending", error: AUTOMATIC_SEND_PENDING })).toBe(false);
    expect(resumableAutomaticSendDraft({ status: "send_failed", error: AUTOMATIC_SEND_PENDING })).toBe(false);
    expect(automaticSendError(AUTOMATIC_SEND_PENDING, "Inventory changed. Draft again before approving.")).toBe("Inventory changed. Draft again before approving.");
  });
  it("redrafts once when unchanged saved inventory was rejected by the old comparison", () => {
    expect(retryableAutomaticSendDraft({ status: "proposed", error: "Inventory changed. Draft again before approving." })).toBe(true);
  });

  it("does not keep retrying after the automatic retry fails", () => {
    const error = automaticSendError("Inventory changed. Draft again before approving.", "Inventory changed. Draft again before approving.");
    expect(error).toBe("Retry failed: Inventory changed. Draft again before approving.");
    expect(retryableAutomaticSendDraft({ status: "proposed", error })).toBe(false);
  });

  it("never automatically retries a duplicate-address block or an ambiguous email send", () => {
    expect(retryableAutomaticSendDraft({ status: "proposed", error: "We have already emailed this address since this draft was made" })).toBe(false);
    expect(retryableAutomaticSendDraft({ status: "send_failed", error: "Email failed: Gmail timed out" })).toBe(false);
  });
});
