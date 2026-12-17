import { describe, expect, it } from "vitest";
import { CAMPAIGN_EXCLUDED, campaignParticipants, excludeOutboundCampaign } from "../../supabase/functions/sync-inbox/outboundCampaign";

const outbound = { from: "info@texascemeterybrokers.com", at: Date.parse("2026-11-28T12:00:00Z") };
const reply = { from: "sarit@kavodvnichum.org", at: Date.parse("2026-11-29T15:24:06Z") };

describe("outbound marketing enquiry exclusion", () => {
  it("checks customers, not staff copied on later forwards", () => {
    expect(campaignParticipants([
      { ...outbound, to: "hello@kavodvnichum.org" },
      { ...reply, to: "info@texascemeterybrokers.com" },
      { ...outbound, at: reply.at + 1, to: "simonjamesphd@gmail.com, emmamaclaren@gmail.com" },
    ])).toEqual(["hello@kavodvnichum.org", "sarit@kavodvnichum.org"]);
  });
  it("excludes a chain started by us regardless of message order", () => {
    expect(excludeOutboundCampaign([reply, outbound])).toBe(true);
    expect(CAMPAIGN_EXCLUDED).toBe("excluded_outbound_campaign");
  });
  it("does not exclude an inbound enquiry just because we replied to it", () => {
    expect(excludeOutboundCampaign([{ ...reply, at: outbound.at - 1 }, outbound])).toBe(false);
  });
  it("keeps genuine existing enquiries", () => {
    expect(excludeOutboundCampaign([outbound, reply], [outbound.at - 1])).toBe(false);
    expect(excludeOutboundCampaign([outbound, reply], [reply.at])).toBe(true);
  });
  it("excludes every chain we started, whenever it was sent", () => {
    expect(excludeOutboundCampaign([{ ...outbound, at: Date.parse("2026-12-01T18:00:00Z") }, { ...reply, at: Date.parse("2026-12-01T18:14:04Z") }])).toBe(true);
    expect(excludeOutboundCampaign([{ ...outbound, at: Date.parse("2026-09-01T12:00:00Z") }])).toBe(true);
    expect(excludeOutboundCampaign([{ ...outbound, at: Date.parse("2027-03-01T12:00:00Z") }])).toBe(true);
  });
  it("still excludes late replies to the same campaign", () => {
    expect(excludeOutboundCampaign([outbound, { ...reply, at: Date.parse("2026-12-10T12:00:00Z") }])).toBe(true);
  });
  it("does not guess with missing dates or an empty thread", () => {
    expect(excludeOutboundCampaign([])).toBe(false);
    expect(excludeOutboundCampaign([{ ...outbound, at: NaN }, reply])).toBe(false);
  });
});
describe("email-made records for new senders", () => {
  it("opens a record when a new sender writes first, from 4 Dec 2026 21:00 UTC on", async () => {
    const { emailCreatesRecord } = await import("../../supabase/functions/sync-inbox/outboundCampaign");
    expect(emailCreatesRecord("2026-12-04T21:00:00.000Z", false)).toBe(true);
    expect(emailCreatesRecord("2026-12-10T09:00:00.000Z", false)).toBe(true);
  });
  it("leaves earlier mail, outreach replies and unknown threads in the Inbox", async () => {
    const { emailCreatesRecord } = await import("../../supabase/functions/sync-inbox/outboundCampaign");
    expect(emailCreatesRecord("2026-12-04T20:59:59.000Z", false)).toBe(false);
    expect(emailCreatesRecord("2026-12-10T09:00:00.000Z", true)).toBe(false);
    expect(emailCreatesRecord("2026-12-10T09:00:00.000Z", null)).toBe(false);
  });
});
