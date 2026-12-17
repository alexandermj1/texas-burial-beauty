import { describe, it, expect } from "vitest";
import { afterReviewFailure, failureStreak, failureText, mayResumeAfterStop, MAX_REVIEW_FAILURES, REVIEW_STOPPED } from "../../supabase/functions/_shared/autopilotPolicy";

const at = "2026-12-14T10:00:00Z";

describe("repeated seller AI review failures", () => {
  it("retries twice and stops on the third failure in a row", () => {
    expect(MAX_REVIEW_FAILURES).toBe(3);
    const one = afterReviewFailure([], "error 546", at);
    expect(one.stop).toBe(false);
    const two = afterReviewFailure(one.history, "error 546", at);
    expect(two.stop).toBe(false);
    const three = afterReviewFailure(two.history, "error 546", at);
    expect(three.streak).toBe(3);
    expect(three.stop).toBe(true);
  });

  it("a finished review in between starts the count again", () => {
    const history = [{ at, error: "error 504" }, { at, error: "error 504" }, { at, ok: true }];
    expect(failureStreak(history)).toBe(0);
    expect(afterReviewFailure(history, "error 504", at).stop).toBe(false);
  });

  it("stays stopped until a person acts after the stop, and dismissing nothing restarts it", () => {
    const stoppedAt = "2026-12-14T10:00:00Z";
    expect(mayResumeAfterStop({ lastRoute: REVIEW_STOPPED, stoppedAt, lastHumanAt: Date.parse("2026-12-13T09:00:00Z") })).toBe(false);
    expect(mayResumeAfterStop({ lastRoute: REVIEW_STOPPED, stoppedAt, lastHumanAt: 0 })).toBe(false);
    expect(mayResumeAfterStop({ lastRoute: REVIEW_STOPPED, stoppedAt, lastHumanAt: Date.parse("2026-12-14T11:00:00Z") })).toBe(true);
    expect(mayResumeAfterStop({ lastRoute: "error", stoppedAt, lastHumanAt: 0 })).toBe(true);
  });

  it("keeps the real technical error for staff", () => {
    const text = failureText(546, { code: "WORKER_RESOURCE_LIMIT", message: "Function failed due to not having enough compute resources" });
    expect(text).toContain("546");
    expect(text).toContain("ran out of memory");
    expect(text).toContain("not having enough compute resources");
  });
});
