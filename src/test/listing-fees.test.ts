import { describe, expect, it, vi } from "vitest";
const invoke = vi.hoisted(() => vi.fn(async () => ({data: {url: "https://example.test/pay", free: false}, error: null})));
vi.mock("@/integrations/supabase/client", () => ({supabase: {functions: {invoke}}}));
import { TIERS, buildListingOptionsBlock } from "@/lib/buildListingOptionsBlock";
import { TIERS as ADMIN_TIERS } from "@/components/admin/SendListingOptionsDialog";
import { listingAgreementTemplateFile, listingTermsVersion } from "../../supabase/functions/_shared/listingTerms";

describe("current listing fees", () => {
  it("keeps all four stable tier IDs and new paid prices", () => {
    expect(TIERS.map(t => [t.id, t.price])).toEqual([
      ["starter",299], ["pro",399], ["custom_plus",499], ["set_your_price",799],
    ]);
  });
  it("keeps the admin listing-options dialog on the same four fees", () => {
    expect(ADMIN_TIERS.map(t => [t.id, t.price])).toEqual([
      ["starter",299], ["pro",399], ["custom_plus",499], ["set_your_price",799],
    ]);
  });
  it("generates the correct paid buttons without changing seller commission", async () => {
    invoke.mockClear();
    const html = await buildListingOptionsBlock({ seller: {id:"test",name:"Test Seller",email:"test@example.test",cemetery:"Restland",section:null,property_type:null,spaces:"2"}, netPerPlot: 1000, plotCount: 2, transferFee: 100, environment: "sandbox" });
    expect(invoke.mock.calls.map(call => (call as unknown as [string, {body: {amountCents: number}}])[1].body.amountCents)).toEqual([29900,39900,49900,79900]);
    expect(invoke.mock.calls.map(call => (call as unknown as [string, {body: {listingTier: string}}])[1].body.listingTier)).toEqual(["starter", "pro", "custom_plus", "set_your_price"]);
    for (const price of ["$299","$399","$499","$799"]) expect(html).toContain(price);
    expect(html).not.toContain("zero out-of-pocket");
    expect(html).toContain("$1,700");
  });
});

describe("cancellation terms from 15 Dec 2026", () => {
  const blurb = (id: string) => { const t = TIERS.find(x => x.id === id) as any; return t.blurb ?? t.blurbTemplate("Restland"); };
  it("charges a $299 cancellation fee on Starter and Pro", () => {
    for (const id of ["starter", "pro"]) expect(blurb(id)).toContain("$299 cancellation fee");
    for (const id of ["starter", "pro"]) expect(ADMIN_TIERS.find(t => t.id === id)!.blurb).toContain("$299 cancellation fee");
  });
  it("charges no cancellation fee on Featured or Set Your Own Price, and does not refund the listing fee", () => {
    for (const id of ["custom_plus", "set_your_price"]) {
      expect(blurb(id)).not.toContain("$299 cancellation fee");
      expect(blurb(id)).toContain("No cancellation fee applies; the listing fee is not refunded");
    }
  });
  it("gives new quotes the $299 cancellation agreement and leaves earlier quotes on the agreement they were offered", () => {
    expect(listingTermsVersion("2026-12-15T02:30:00Z")).toBe("cancel299");
    expect(listingTermsVersion(null)).toBe("cancel299");
    expect(listingTermsVersion("2026-12-14T20:00:00Z")).toBe("current");
    expect(listingTermsVersion("2026-10-01T00:00:00Z")).toBe("legacy");
    expect(listingAgreementTemplateFile("cancel299")).toBe("listing-agreement-cancel299.pdf");
    expect(listingAgreementTemplateFile("current")).toBe("listing-agreement-current.pdf");
    expect(listingAgreementTemplateFile("legacy")).toBe("listing-agreement-template.pdf");
    expect(listingAgreementTemplateFile(undefined)).toBe("listing-agreement-template.pdf");
  });
});
