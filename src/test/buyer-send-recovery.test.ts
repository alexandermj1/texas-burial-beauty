import { describe, expect, it } from "vitest";
import { automaticSendError, retryableAutomaticSendDraft } from "../../supabase/functions/buyer-agent/sendRecovery";

describe("Buyer AI automatic send recovery", () => {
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
