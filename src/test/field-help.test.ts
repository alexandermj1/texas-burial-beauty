import { describe, expect, it, vi } from "vitest";

vi.mock("@lovable.dev/ai-gateway", () => ({ streamChatCompletion: vi.fn() }));
vi.mock("@/lib/fieldApp.server", () => ({ MAX_HOLD_DAYS: 3 }));

import { helpTopicFor } from "@/lib/fieldAssistant.server";

describe("what an agent means by selling a plot", () => {
  it("an agent asking how to sell means selling one of our plots in the app", () => {
    for (const q of ["How do I sell a plot?", "how do i sell a cemetery plot", "How to sell a burial plot", "how can we sell a plot to a customer"]) expect(helpTopicFor(q)).toBe("sell");
  });
  it("a customer wanting to sell their own plot gets the seller form", () => {
    for (const q of ["A customer wants to sell their plot", "someone is looking to sell 2 spaces at Restland", "send me the link to sell a burial plot", "someone asked how to list their mothers plot with us", "A customer wants to sell their plot at Restland"]) expect(helpTopicFor(q)).toBe("list");
  });
  it("other questions go to the assistant as usual", () => {
    for (const q of ["Which plots are cheapest in Dallas?", "How many did we sell this month?", "Start a purchase agreement for DFW-56", "the family wants the cheapest listing at Restland", "She likes the Veterans section, what is the listing price?", "The family wants DFW-56, how do I sell it to them?", "My client is ready to buy, how do I sell him the plot?"]) expect(helpTopicFor(q)).toBeNull();
  });
});

import { webLookupAllowed } from "@/lib/fieldAssistant.server";
describe("what the assistant may search the web for", () => {
  it.each(["which is the largest cemetery in the Dallas area", "who is buried at Sparkman-Hillcrest in Dallas", "when was Restland Memorial Park in Dallas founded", "what are the opening hours of Forest Park Lawndale in Houston"])("allows a general fact: %s", q => expect(webLookupAllowed(q)).toBe(true));
  it.each(["is Texas Cemetery Brokers legit", "reviews of Bayer Cemetery Brokers", "what are our fees", "how much does a plot cost at Restland", "plots for sale at Laurel Land Dallas", "best cemetery plot broker in Texas", "what is the transfer fee at Sparkman-Hillcrest", "how do I sell a burial plot in Texas"])("keeps it off the web: %s", q => expect(webLookupAllowed(q)).toBe(false));
});
