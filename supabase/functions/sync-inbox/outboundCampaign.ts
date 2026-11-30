// The owner's November 29 request covers the preceding three days of outreach.
// Fixed dates ensure late replies to those campaigns never become new enquiries.
export const CAMPAIGN_START = "2026-11-26T23:52:00.000Z";
export const CAMPAIGN_END = "2026-11-29T23:52:00.000Z";
export const CAMPAIGN_EXCLUDED = "excluded_outbound_campaign";

export function isOurAddress(email: string): boolean {
  const address = email.trim().toLowerCase();
  return ["texascemeterybrokers.com", "bayercemeterybrokers.com", "bayerbrokers.com"]
    .some(domain => address.endsWith(`@${domain}`)) || address === "texascemeterybrokers@gmail.com";
}

export function campaignParticipants(messages: { from: string; to: string; at: number }[]): string[] {
  const first = [...messages].sort((a, b) => a.at - b.at)[0];
  const addresses = new Set<string>();
  const values = [first?.to ?? "", ...messages.filter(message => !isOurAddress(message.from)).map(message => message.from)];
  for (const value of values) {
    for (const address of value.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? []) {
      if (!isOurAddress(address)) addresses.add(address.toLowerCase());
    }
  }
  return [...addresses];
}

export function excludeOutboundCampaign(
  messages: { from: string; at: number }[],
  existingEnquiryDates: number[] = [],
): boolean {
  if (!messages.length || messages.some(message => !Number.isFinite(message.at))) return false;
  const first = [...messages].sort((a, b) => a.at - b.at)[0];
  if (!first || !isOurAddress(first.from)) return false;
  // A reply to an existing customer's enquiry is not a new marketing lead.
  if (existingEnquiryDates.some(at => Number.isFinite(at) && at <= first.at)) return false;
  return first.at >= Date.parse(CAMPAIGN_START) && first.at <= Date.parse(CAMPAIGN_END);
}