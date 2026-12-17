import { describe, expect, it } from "vitest";
import { agreementIsCurrent, holdBuyerFor } from "@/lib/fieldDeals";
import { plotLocation } from "@/lib/fieldSpaces";

const now = Date.parse("2026-12-17T12:00:00Z");
const daysAgo = (n: number) => new Date(now - n * 86_400_000).toISOString();

describe("which agreements the phone app still lists", () => {
  it("drops old drafts and keeps recent ones", () => {
    expect(agreementIsCurrent({ status: "draft", created_at: daysAgo(2) }, true, now)).toBe(true);
    expect(agreementIsCurrent({ status: "draft", created_at: daysAgo(20) }, true, now)).toBe(false);
  });
  it("drops unsigned paperwork once the plot has sold or left the sheet", () => {
    expect(agreementIsCurrent({ status: "viewed", created_at: daysAgo(1), sent_at: daysAgo(1) }, false, now)).toBe(false);
  });
  it("drops one sent more than a month ago and never signed", () => {
    expect(agreementIsCurrent({ status: "sent", created_at: daysAgo(40), sent_at: daysAgo(35) }, true, now)).toBe(false);
  });
  it("always keeps a signed agreement that awaits payment", () => {
    expect(agreementIsCurrent({ status: "countersigned", created_at: daysAgo(90) }, false, now)).toBe(true);
  });
  it("keeps a sale for a month after it is paid, and never a withdrawn one", () => {
    expect(agreementIsCurrent({ status: "paid", created_at: daysAgo(60), paid_at: daysAgo(3) }, false, now)).toBe(true);
    expect(agreementIsCurrent({ status: "paid", created_at: daysAgo(90), paid_at: daysAgo(45) }, false, now)).toBe(false);
    expect(agreementIsCurrent({ status: "void", created_at: daysAgo(1) }, true, now)).toBe(false);
  });
});

describe("who sees the family a plot is held for", () => {
  it("shows it to the holder and the owner's account only", () => {
    expect(holdBuyerFor("Maria Delgado", { holder: true, admin: false })).toBe("Maria Delgado");
    expect(holdBuyerFor("Maria Delgado", { holder: false, admin: true })).toBe("Maria Delgado");
    expect(holdBuyerFor("Maria Delgado", { holder: false, admin: false })).toBe("");
  });
});

describe("exact plot location", () => {
  it("uses the record's own wording, without stray separators", () => {
    expect(plotLocation({ plot_description: "Section H · Block 8 · Lot 21 · Space 8 · " })).toBe("Section H · Block 8 · Lot 21 · Space 8");
  });
  it("builds it from garden, section and spaces when there is no wording", () => {
    expect(plotLocation({ lawn: "Garden of Devotion", section: "H", space_numbers: "3, 4" })).toBe("Garden of Devotion · Section H · Spaces 3, 4");
  });
});
