import { describe, expect, it } from "vitest";
import { fmtFormTime, formName, inquiryHtml, inquiryKind, inquirySections, inquirySubject, splitAnswers } from "../../supabase/functions/_shared/inquiryNotification";
import { buyerForwardHtml, buyerForwardSubject, BUYER_FORWARD_TO, isBuyerRecord } from "../../supabase/functions/_shared/buyerForward";

const buyer = {
  id: "b1", source: "buy_property_wizard", inquiry_channel: "texas_buy_wizard", customer_kind: "buyer",
  name: "James Stanley", email: "j@example.com", phone: "8323982860", budget: "Under $5,000",
  cemetery: "Brookside Memorial Park", other_cemeteries: ["Hollywood Cemetery", "Memorial Oaks Cemetery"],
  property_type: "Burial Plot", region: "Greater Houston", timeline: "Pre-Need (Future)", handled: false, docusign_status: "not_sent",
  details: "Property type: Burial Plot\nConfiguration: Single depth · Two rows\nTimeline: Pre-Need (Future)\nBudget: Under $5,000\nPlots wanted: 6\nRegion: Greater Houston\nCemeteries: Brookside Memorial Park; Hollywood Cemetery; Memorial Oaks Cemetery\n\nMessage from buyer:\nCash offer. Best deals.",
};
buyer satisfies object;
const seller = {
  id: "s1", source: "seller_quote", name: "Michael Tindall", email: "m@example.com", cemetery: "Forest Park East",
  property_type: "Burial Plot(s)", spaces: "1", section: "214", plot_description: "Lot 181, Space 1, Section 214",
  deed_owner_names: "Edwin B. Tindall and wife, Mary R. Tindall", deed_owners_status: "All deceased", relationship_to_owner: "Son",
  purchase_info: "August 20, 1979 $895", details: "Four plots were originally purchased. Only three used.",
  seller_attachments: [{ name: "image.jpg", size: 4236609 }],
};

describe("new inquiry email to the owners", () => {
  it("says how long the form took to fill in, and stays quiet when it was not timed", () => {
    expect(fmtFormTime(134)).toBe("2 min 14 sec");
    expect(fmtFormTime(45)).toBe("45 sec");
    expect(fmtFormTime(120)).toBe("2 min");
    expect(fmtFormTime(3900)).toBe("1 hr 5 min");
    const page = (v: unknown) => Object.fromEntries(inquirySections({ ...buyer, form_page: v }).contact)["Page the form was on"];
    expect(page("/cemeteries/restland-memorial-park?x=1")).toBe("texascemeterybrokers.com/cemeteries/restland-memorial-park");
    expect(page("/")).toBe("texascemeterybrokers.com (home page)");
    expect(page("//evil.example")).toBeUndefined();
    expect(page(null)).toBeUndefined();
    expect(Object.fromEntries(inquirySections({ ...buyer, form_seconds: 134 }).contact)["Time to fill in the form"]).toBe("2 min 14 sec");
    expect(Object.fromEntries(inquirySections(buyer).contact)["Time to fill in the form"]).toBeUndefined();
  });
  it("shows every answer a buyer gave, including ones packed into the form text", () => {
    const v = inquirySections({ ...buyer, message: buyer.details });
    const asked = Object.fromEntries(v.asked);
    expect(v.kind).toBe("BUYER");
    expect(asked["Cemeteries chosen"]).toContain("3. Memorial Oaks Cemetery");
    expect(asked["Configuration"]).toBe("Single depth · Two rows");
    expect(asked["Plots wanted"]).toBe("6");
    expect(asked["Budget"]).toBe("Under $5,000");
    expect(v.own).toBe("Cash offer. Best deals.");
    // Each answer once, and no internal record fields.
    expect(v.asked.filter(([k]) => /budget/i.test(k))).toHaveLength(1);
    const html = inquiryHtml({ ...buyer, message: buyer.details });
    expect(html).not.toMatch(/not_sent|Docusign|Handled/i);
  });

  it("shows a seller's property, ownership answers, own words and uploaded files", () => {
    const v = inquirySections(seller, { earlier: [{ created_at: "2026-11-01T10:00:00Z", source: "seller_quote", cemetery: "Restland" }] });
    expect(v.kind).toBe("SELLER");
    expect(Object.fromEntries(v.ownership)["Names on the deed"]).toContain("Mary R. Tindall");
    expect(Object.fromEntries(v.ownership)["Their relationship to the owner"]).toBe("Son");
    expect(v.files).toEqual([["image.jpg", "4.0 MB"]]);
    expect(v.own).toContain("Four plots were originally purchased");
    expect(v.earlier[0]![1]).toBe("Seller — Restland");
    expect(v.summary).toContain("1 file uploaded");
  });

  it("shows a general message in full and escapes what the public typed", () => {
    const s = { id: "g1", source: "contact", inquiry_channel: "texas_contact", name: "<b>Ann</b>", email: "a@example.com", message: "Do you cover <script>El Paso</script>?" };
    expect(inquiryKind(s)).toBe("GENERAL INQUIRY");
    expect(formName(s)).toBe("Contact form");
    const html = inquiryHtml(s);
    expect(html).toContain("Do you cover &lt;script&gt;El Paso&lt;/script&gt;?");
    expect(html).not.toContain("<script>");
    expect(inquirySubject(s)).toBe("GENERAL INQUIRY — Customer inquiry — Texas: <b>Ann</b>");
  });

  it("keeps free text that merely contains a colon as the person's own words", () => {
    expect(splitAnswers("hello there: I would like two plots").own).toBe("hello there: I would like two plots");
  });
});

describe("buyer emails copied to Simon", () => {
  it("goes to the two owners only, for buyer records only", () => {
    expect(BUYER_FORWARD_TO).toBe("simonjamesphd@gmail.com, alexandermaclarenjames@gmail.com");
    expect(isBuyerRecord({ customer_kind: "buyer", source: "contact" })).toBe(true);
    expect(isBuyerRecord({ customer_kind: null, source: "cemetery_page_buyer" })).toBe(true);
    expect(isBuyerRecord({ customer_kind: "seller", source: "buy_inquiry" })).toBe(false);
    expect(isBuyerRecord({ customer_kind: null, source: "seller_quote" })).toBe(false);
    expect(isBuyerRecord({ customer_kind: null, source: "contact" })).toBe(false);
  });
  it("carries the buyer's whole message, escaped", () => {
    const em = { from_email: "j@example.com", subject: "Re: plots", body_text: "Yes please <call me>", received_at: "2026-12-23T18:00:00Z" };
    expect(buyerForwardSubject(em, { id: "b1", name: "James Stanley" })).toBe("BUYER REPLY — James Stanley: Re: plots");
    expect(buyerForwardHtml(em, { id: "b1", name: "James Stanley" })).toContain("Yes please &lt;call me&gt;");
  });
});
