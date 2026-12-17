import { describe, expect, it } from "vitest";
import { postsAsStaff, slugFor, staffForumName, statusForPost, questionError } from "../../supabase/functions/community-forum/rules";

describe("Community Forum posting rules", () => {
  it("shows an ordinary visitor post straight away", () => {
    expect(statusForPost(false, "How long does a transfer take in Houston?", "We own Lot 43, spaces 1-4, bought for $12,900 in 1998.")).toBe("published");
  });
  it("holds a visitor post with a link for approval", () => {
    expect(statusForPost(false, "Sell fast", "Visit www.example.com today")).toBe("pending");
    expect(statusForPost(false, "Sell fast", "see plotbuyers.net")).toBe("pending");
  });
  it("holds a visitor post with a phone number for approval", () => {
    expect(statusForPost(false, "I buy plots", "Call (214) 555-0199")).toBe("pending");
    expect(statusForPost(false, "I buy plots", "text 214.555.0199")).toBe("pending");
  });
  it("holds a visitor post with an email address for approval", () => {
    expect(statusForPost(false, "Question", "write to buyer@example.com")).toBe("pending");
  });
  it("never holds a staff reply", () => {
    expect(statusForPost(true, "Call us on (214) 230-4740 or see texascemeterybrokers.com")).toBe("published");
  });
  it("shows a staff member's saved forum name, else first name and last initial", () => {
    expect(staffForumName("Alex M", "Alexander Maclaren James")).toBe("Alex M");
    expect(staffForumName(null, "Simon James")).toBe("Simon J");
    expect(staffForumName("", "Cici")).toBe("Cici");
  });
  it("gives each question a readable address", () => {
    expect(slugFor("How long does it take to transfer a plot in Houston?")).toBe("how-long-does-it-take-to-transfer-a-plot-in-houston");
  });
  it("asks for a real question", () => {
    expect(questionError("Help", "")).not.toBeNull();
    expect(questionError("What is my plot worth?", "")).toBeNull();
  });
  it("lets staff switch the staff mark off, and never gives it to a visitor", () => {
    expect(postsAsStaff(true, undefined)).toBe(true);
    expect(postsAsStaff(true, false)).toBe(false);
    expect(postsAsStaff(false, true)).toBe(false);
  });
});
