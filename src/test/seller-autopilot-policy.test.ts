import { describe, expect, it } from "vitest";
import { routeWake, replySendAt, isQuietTime, quietReason, holidayOn, clampCheckBackDays, diffFingerprint, type Fingerprint } from "../../supabase/functions/_shared/autopilotPolicy";

const fp: Fingerprint = { seller_email: "a", our_email: "b", staff_note: "c", files: "d", payments: "e", contracts: "f", documents: "g", family_tree: "h", record: "i" };
const now = Date.parse("2026-11-10T18:00:00Z"); // Tue 12:00 Texas
const mem = (o: Partial<any> = {}) => ({ due_at: null, suspect_problem: false, reminder_count: 0, last_full_review_at: new Date(now - 86400_000).toISOString(), fingerprint: fp, ...o });

describe("autopilot wake routing", () => {
  it("reviews new seller context even when an unrelated staff task remains open", () => {
    expect(routeWake({ memory: mem(), now: { ...fp, seller_email: "x" }, at: now, humanOpen: true }).kind).toBe("full");
  });
  it("uses staff call outcomes for a full review despite other open staff tasks", () => {
    expect(routeWake({ memory: mem(), now: { ...fp, staff_note: "Call confirmed two owners" }, at: now, humanOpen: true })).toMatchObject({ kind: "full", changed: ["staff_note"] });
  });
  it("does not loop over an unchanged record while awaiting staff", () => {
    expect(routeWake({ memory: mem({ due_at: new Date(now - 1).toISOString() }), now: fp, at: now, humanOpen: true }).kind).toBe("human");
  });
  it("waits when nothing changed and the check-back isn't due", () => {
    expect(routeWake({ memory: mem({ due_at: new Date(now + 3600_000).toISOString() }), now: fp, at: now, humanOpen: false }).kind).toBe("wait");
  });
  it("reviews a new unanswered email even when the silent follow-up is days away", () => {
    expect(routeWake({ memory: mem({ due_at: "2026-11-13T18:00:00Z" }), now: { ...fp, seller_email: "unanswered" }, at: now, humanOpen: false }).kind).toBe("catch_up");
  });
  it("checks back when due and nothing changed", () => {
    expect(routeWake({ memory: mem({ due_at: new Date(now - 1).toISOString() }), now: fp, at: now, humanOpen: false }).kind).toBe("checkback");
  });
  it("hands to a person after 3 unanswered reminders", () => {
    expect(routeWake({ memory: mem({ due_at: new Date(now - 1).toISOString(), reminder_count: 3 }), now: fp, at: now, humanOpen: false }).kind).toBe("escalate_reminders");
  });
  it("only a staff note or seller email → quick catch-up", () => {
    expect(routeWake({ memory: mem(), now: { ...fp, staff_note: "z" }, at: now, humanOpen: false }).kind).toBe("catch_up");
    expect(routeWake({ memory: mem(), now: { ...fp, seller_email: "z" }, at: now, humanOpen: false }).kind).toBe("catch_up");
  });
  it("uploads, signatures, payments and paperwork changes → full review", () => {
    for (const k of ["files", "contracts", "payments", "documents", "family_tree"] as const) {
      expect(routeWake({ memory: mem(), now: { ...fp, [k]: "z" }, at: now, humanOpen: false }).kind).toBe("full");
    }
  });
  it("a lot changed, a suspected problem, or 14+ days since a full review → full review", () => {
    expect(routeWake({ memory: mem(), now: { ...fp, seller_email: "1", staff_note: "2", record: "3" }, at: now, humanOpen: false }).kind).toBe("full");
    expect(routeWake({ memory: mem({ suspect_problem: true }), now: { ...fp, staff_note: "z" }, at: now, humanOpen: false }).kind).toBe("full");
    expect(routeWake({ memory: mem({ last_full_review_at: new Date(now - 15 * 86400_000).toISOString() }), now: { ...fp, staff_note: "z" }, at: now, humanOpen: false }).kind).toBe("full");
  });
  it("no memory yet → full review", () => {
    expect(routeWake({ memory: null, now: fp, at: now, humanOpen: false }).kind).toBe("full");
    expect(diffFingerprint(null, fp).length).toBe(9);
  });
});

describe("natural reply timing", () => {
  it("seller reply varies five to nine minutes around seven", () => {
    expect(replySendAt({ now, inConversation: false, words: 0, rand: 0 }) - now).toBe(5 * 60_000);
    expect(replySendAt({ now, inConversation: false, words: 0, rand: 1 }) - now).toBe(9 * 60_000);
    expect(replySendAt({ now, inConversation: false, words: 0, rand: 0.5 }) - now).toBe(7 * 60_000);
  });
  it("conversation uses the same five to nine minute seller timing", () => {
    expect(replySendAt({ now, inConversation: true, words: 0, rand: 0 }) - now).toBe(5 * 60_000);
    expect(replySendAt({ now, inConversation: true, words: 0, rand: 1 }) - now).toBe(9 * 60_000);
  });
  it("delay starts at incoming mail rather than the completed review", () => {
    expect(replySendAt({ now, receivedAt: now - 4 * 60_000, inConversation: false, words: 400, rand: 0.5 }) - now).toBe(3 * 60_000);
    expect(replySendAt({ now, receivedAt: now - 20 * 60_000, inConversation: false, words: 5000, rand: 0.5 })).toBe(now);
  });
  it("never sends in the evening, early morning or at the weekend (Texas time)", () => {
    expect(isQuietTime(Date.parse("2026-11-11T04:00:00Z"))).toBe(true); // 10pm Tue
    expect(isQuietTime(Date.parse("2026-11-11T01:00:00Z"))).toBe(true); // 7pm Tue
    expect(isQuietTime(Date.parse("2026-11-11T14:00:00Z"))).toBe(true); // 8am Wed
    expect(isQuietTime(Date.parse("2026-11-14T18:00:00Z"))).toBe(true); // Saturday noon
    expect(isQuietTime(Date.parse("2026-11-15T18:00:00Z"))).toBe(true); // Sunday noon
    expect(isQuietTime(Date.parse("2026-11-11T16:00:00Z"))).toBe(false); // 10am Wed
    expect(isQuietTime(Date.parse("2026-11-11T23:59:00Z"))).toBe(false); // 5:59pm Wed
    const late = Date.parse("2026-11-11T02:55:00Z"); // 8:55pm Tue
    const at = replySendAt({ now: late, inConversation: false, words: 0, rand: 1, rand2: 0 });
    expect(new Date(at).toISOString()).toBe("2026-11-11T14:30:00.000Z"); // 8:30am Wed
  });
  it("never sends on a holiday", () => {
    expect(quietReason(Date.parse("2027-01-01T18:00:00Z"))).toBe("New Year's Day"); // Friday noon
    expect(quietReason(Date.parse("2026-11-26T18:00:00Z"))).toBe("Thanksgiving");
    expect(quietReason(Date.parse("2026-11-27T18:00:00Z"))).toBe("Day after Thanksgiving");
    expect(quietReason(Date.parse("2026-05-25T17:00:00Z"))).toBe("Memorial Day");
    expect(quietReason(Date.parse("2026-09-07T17:00:00Z"))).toBe("Labor Day");
    expect(quietReason(Date.parse("2026-07-03T17:00:00Z"))).toBe("Independence Day (observed)"); // the 4th is a Saturday
    expect(quietReason(Date.parse("2026-12-24T18:00:00Z"))).toBe("Christmas Eve");
    expect(quietReason(Date.parse("2026-12-25T18:00:00Z"))).toBe("Christmas Day");
    expect(quietReason(Date.parse("2026-12-31T18:00:00Z"))).toBe("New Year's Eve");
    expect(holidayOn(2026, 11, 25)).toBeNull();
    expect(quietReason(Date.parse("2026-12-23T18:00:00Z"))).toBeNull(); // ordinary Wednesday noon
  });
  it("a reply written before a holiday weekend waits for the next working morning", () => {
    const wed = Date.parse("2026-11-26T01:00:00Z"); // 7pm Wed before Thanksgiving
    const at = replySendAt({ now: wed, inConversation: false, words: 0, rand: 1, rand2: 0 });
    expect(new Date(at).toISOString()).toBe("2026-11-30T14:30:00.000Z"); // 8:30am Monday
    const nye = Date.parse("2026-12-31T16:00:00Z"); // New Year's Eve, Thursday
    expect(new Date(replySendAt({ now: nye, inConversation: false, words: 0, rand: 0, rand2: 0 })).toISOString()).toBe("2027-01-04T14:30:00.000Z");
  });
  it("check-back days are kept between 1 and 14", () => {
    expect(clampCheckBackDays(0)).toBe(1);
    expect(clampCheckBackDays(30)).toBe(14);
    expect(clampCheckBackDays("x")).toBe(3);
  });
});
