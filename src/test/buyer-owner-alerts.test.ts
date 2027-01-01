import { describe, expect, it } from "vitest";
import { OWNER_COPY_TO, BUYER_FORWARD_TO, buyerAlertReason, buyerAlertSubject, buyerAlertHtml, buyerAlertText, buyerForwardHtml } from "../../supabase/functions/_shared/buyerForward";

const now = Date.parse("2027-01-01T20:00:00Z");
const recent = "2027-01-01T19:50:00Z", old = "2027-01-01T19:00:00Z";

describe("Owner copies of buyer emails and 'AI did not reply' notices", () => {
  it("go to Simon and Alexander only", () => {
    expect(OWNER_COPY_TO).toEqual(["simonjamesphd@gmail.com", "alexandermaclarenjames@gmail.com"]);
    expect(BUYER_FORWARD_TO).toBe("simonjamesphd@gmail.com, alexandermaclarenjames@gmail.com");
  });

  it("reports a reply the AI could not write, could not send, or held for a person", () => {
    expect(buyerAlertReason({ status: "failed", error: "Cemetery name is unrecognised.", updated_at: recent }, now)).toContain("could not write a reply");
    expect(buyerAlertReason({ status: "send_failed", error: "Send failed (500)", updated_at: recent }, now)).toContain("could not be sent");
    expect(buyerAlertReason({ status: "held", reason: "Staff review needed before replying.", updated_at: recent }, now)).toContain("held its reply back");
    expect(buyerAlertReason({ status: "proposed", error: "Retry failed: Inventory changed. Draft again before approving.", updated_at: recent }, now)).toContain("stopped it from being sent");
  });

  it("reports work that has been stuck for over half an hour, not work still in progress", () => {
    expect(buyerAlertReason({ status: "processing", updated_at: recent }, now)).toBeNull();
    expect(buyerAlertReason({ status: "processing", updated_at: old }, now)).toContain("never finished");
    expect(buyerAlertReason({ status: "proposed", error: "Automatic pre-send check pending.", updated_at: recent }, now)).toBeNull();
    expect(buyerAlertReason({ status: "proposed", error: "Automatic pre-send check pending.", updated_at: old }, now)).toContain("has not been sent");
  });

  it("stays quiet when the AI replied, will try once more, or stopped on purpose", () => {
    expect(buyerAlertReason({ status: "sent", updated_at: old }, now)).toBeNull();
    expect(buyerAlertReason({ status: "rejected", updated_at: old }, now)).toBeNull();
    expect(buyerAlertReason({ status: "proposed", error: null, updated_at: old }, now)).toBeNull();
    expect(buyerAlertReason({ status: "proposed", error: "Inventory changed. Draft again before approving.", updated_at: old }, now)).toBeNull();
    expect(buyerAlertReason({ status: "held", reason: "Already contacted by our team and no new matching space has come up since, so no email was drafted.", updated_at: old }, now)).toBeNull();
    expect(buyerAlertReason({ status: "proposed", error: "Automatic AI replies are off or the preference could not be verified", updated_at: old }, now)).toBeNull();
    expect(buyerAlertReason({ status: "proposed", error: "We have already emailed this address since this draft was made (they may have another inquiry on file). Not sent, to avoid a duplicate.", updated_at: old }, now)).toBeNull();
  });

  it("names the buyer and escapes what they typed", () => {
    const buyer = { id: "abc", name: "Karen <b>Nguyen</b>", email: "k@example.com", cemetery: "Moore Memorial Gardens", phone: "555" };
    expect(buyerAlertSubject(buyer)).toBe("AI DID NOT REPLY — Karen <b>Nguyen</b> (Moore Memorial Gardens)");
    expect(buyerAlertHtml("Reason <script>", buyer)).not.toContain("<script>");
    expect(buyerAlertHtml("Reason", buyer)).toContain("Karen &lt;b&gt;Nguyen&lt;/b&gt;");
    expect(buyerAlertText("Reason", buyer)).toContain("admin?submission=abc");
    expect(buyerForwardHtml({ from_email: "k@example.com", body_text: "Hello <i>there</i>" }, buyer)).toContain("Hello &lt;i&gt;there&lt;/i&gt;");
  });
});
