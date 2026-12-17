import { describe, expect, it } from "vitest";
import { isWaitingReply, lastHumanTouch, waitingLoop, WAITING_REPLY_LIMIT } from "../../supabase/functions/_shared/waitingLoop";

// Real wording the AI sent Jay Johnston on December 2–4, 2026 while Simon's confirmation was outstanding.
const jay = [
  "We are still waiting for Simon’s confirmation of the reported $499 Set Your Own Price arrangement and the matching payment route.",
  "Your reported $499 Set Your Own Price arrangement still needs Simon’s confirmation and a matching payment route, so please hold off.",
  "The current delay is on our side. Simon’s confirmation of the arrangement, the matching payment route and the updated agreement are still outstanding.",
  "We are asking Simon to confirm that arrangement so your agreement matches what was promised.",
  "There is no need to keep trying to complete the current agreement while we await confirmation that its package wording matches Simon’s arrangement.",
  "There is no need to keep trying the current agreement while we confirm Simon’s package terms, and we’ll let you know which agreement to use once those are settled.",
];
const at = (h: number) => new Date(Date.parse("2026-12-04T00:00:00Z") + h * 3600_000).toISOString();

describe("seller AI waiting-loop guard", () => {
  it("recognises every 'waiting on Simon' email sent to Jay", () => {
    for (const body of jay) expect(isWaitingReply(body)).toBe(true);
  });
  it("does not treat ordinary replies or waiting on the seller as an internal wait", () => {
    expect(isWaitingReply("Thank you for sending your Colorado address. I’ve recorded it exactly as provided.")).toBe(false);
    expect(isWaitingReply("We are still waiting for your notarized originals to arrive in Glendale.")).toBe(false);
  });
  it("lets the AI say it twice, then stops the third and hands it to a person", () => {
    expect(WAITING_REPLY_LIMIT).toBe(2);
    expect(waitingLoop({ draft: jay[2], sent: [{ body: jay[0]!, at: at(1) }], lastHumanAt: 0 }).stop).toBe(false);
    expect(waitingLoop({ draft: jay[2], sent: [{ body: jay[0]!, at: at(1) }, { body: jay[1]!, at: at(2) }], lastHumanAt: 0 })).toEqual({ stop: true, already: 2 });
  });
  it("still sends a reply that is not about waiting", () => {
    expect(waitingLoop({ draft: "Here is how the notary step works.", sent: [{ body: jay[0]!, at: at(1) }, { body: jay[1]!, at: at(2) }], lastHumanAt: 0 }).stop).toBe(false);
  });
  it("starts counting again after a person emails the seller or adds a note", () => {
    const sent = [{ body: jay[0]!, at: at(1) }, { body: jay[1]!, at: at(2) }];
    const staffEmail = lastHumanTouch({ staffNoteAts: [], ourEmailAts: [at(1), at(2), at(3)], autopilotSendAts: [at(1), at(2)] });
    expect(staffEmail).toBe(Date.parse(at(3)));
    expect(waitingLoop({ draft: jay[2], sent, lastHumanAt: staffEmail }).stop).toBe(false);
    expect(waitingLoop({ draft: jay[2], sent, lastHumanAt: lastHumanTouch({ staffNoteAts: [at(4)], ourEmailAts: [], autopilotSendAts: [] }) }).stop).toBe(false);
  });
  it("does not mistake the autopilot's own sent email for a person stepping in", () => {
    expect(lastHumanTouch({ staffNoteAts: [], ourEmailAts: [at(1), at(2)], autopilotSendAts: [at(1), at(2)] })).toBe(0);
  });
});
