import { describe, it, expect } from "vitest";
import { BLANK_BY_DESIGN, missingFromPdf, missingInputs, sameParty, staleReasons } from "../../supabase/functions/_shared/preparedCheck";
import { preparedPoaFor } from "../../supabase/functions/_shared/paperworkCore";
import { syncLegalNames } from "../../supabase/functions/seller-agent/familyTree";

const record = { names: ["Joe Daniel Kennedy", "Kathyriya Hazel Kennedy"], plot: "Section 31, Lot 121, Space 9", cemetery: "Forest Park Lawndale" };

describe("prepared seller documents must match the record", () => {
  it("a saved POA with an old spelling is stale", () => {
    const fill = { joint_names: ["Joe Daniel Kenendy", "Kathyriya Hazel Kennedy"], seller_name: "Joe Daniel Kenendy & Kathyriya Hazel Kennedy", plot_description: "Section 31 · Lot 121 · Space 9", cemetery: "Forest Park Lawndale" };
    expect(staleReasons("poa", fill, record)).toHaveLength(1);
    expect(staleReasons("poa", { ...fill, joint_names: record.names }, record)).toEqual([]);
  });

  it("a saved POA listing a space that is no longer being sold is stale", () => {
    const fill = { seller_name: "Sheila Sharp", plot_description: "Section 36 · Lot 41 · Space 14, 15, 16", cemetery: "Laurel Land" };
    const now = { names: ["Sheila Sharp"], plot: "Garden of Peace, Section 36, Lot 41, Spaces 15 and 16", cemetery: "Laurel Land" };
    expect(staleReasons("poa", fill, now)[0]).toContain("property");
  });

  it("staff-typed names are kept, but old property wording is still stale", () => {
    const fill = { manual_edit: true, seller_name: "L. Gerald Bryant", plot_description: "Lot Row J, Spaces AB", cemetery: "Restland" };
    const now = { names: ["Lewis Gerald Bryant"], plot: "Row J, Crypt 17, Spaces A and B", cemetery: "Restland" };
    const reasons = staleReasons("poa", fill, now);
    expect(reasons).toHaveLength(1);
    expect(reasons[0]).toContain("property");
  });

  it("staff-typed names give way once the checklist names someone else", () => {
    const fill = { manual_edit: true, joint_names: ["Michael Wayne Watson", "Tammy Ann Watson"], plot_description: "Lot 428", cemetery: "Rosewood" };
    const now = { names: ["Michael Wayne Watson", "Tammy Shelton Watson"], plot: "Lot 428", cemetery: "Rosewood" };
    expect(staleReasons("poa", fill, now, ["Michael Wayne Watson", "Tammy Shelton Watson"])).toHaveLength(1);
    expect(staleReasons("poa", fill, now, ["Michael W. Watson", "Tammy Watson"])).toEqual([]);
  });

  it("the heirship affidavit is a blank form by design and never stale", () => {
    expect(BLANK_BY_DESIGN["affidavit_heirship"]).toMatch(/blank/i);
    expect(staleReasons("affidavit_heirship", {}, record)).toEqual([]);
    expect(missingInputs("affidavit_heirship", { names: [], plot: "", cemetery: "" })).toEqual([]);
  });

  it("a POA cannot be prepared without a signer, cemetery and property", () => {
    expect(missingInputs("poa", { names: ["Ann Lee"], plot: "", cemetery: "Restland" })).toHaveLength(1);
    expect(missingInputs("poa", { names: [""], plot: "", cemetery: "" })).toHaveLength(3);
    expect(missingInputs("poa", record)).toEqual([]);
  });

  it("the PDF read-back fails when a recorded detail is not printed", () => {
    const text = "LIMITED POWER OF ATTORNEY I, Joe Daniel Kenendy and Kathyriya Hazel Kennedy ... Forest Park Lawndale ... Section 31 · Lot 121 · Space 9";
    expect(missingFromPdf(text, record)[0]).toContain("Joe Daniel Kennedy");
    expect(missingFromPdf(text.replace("Kenendy", "Kennedy"), record)).toEqual([]);
  });

  it("a seller is not printed again as their own co-owner", () => {
    expect(sameParty("Linda P. Barns", "Linda Barns")).toBe(true);
    expect(sameParty("Jack and Adele Badgero", "Thomas Wesley Sharp")).toBe(false);
    expect(sameParty("Linda Barns", "Linda Brown")).toBe(false);
  });

  it("picks each couple's own joint POA", () => {
    const contracts: any[] = [
      { id: "a", kind: "poa", status: "sent", fill_data: { seller_name: "Jennifer Rene Reid & James Reid" } },
      { id: "b", kind: "poa", status: "sent", fill_data: { seller_name: "Stuart Lyn Bigley & Dyena Bigley" } },
    ];
    expect(preparedPoaFor({ jointNames: ["Stuart Lynn Bigley", "Dyena Bigley"] } as any, contracts)?.id).toBe("b");
    expect(preparedPoaFor({ jointNames: ["Jennifer Renee Reid", "James Reid"] } as any, contracts)?.id).toBe("a");
  });

  it("a corrected name replaces the old saved legal spelling, but a fuller legal name is kept", () => {
    const current = { deed: [{ id: "1", n: "Jennifer Rene Reid", st: "living" }, { id: "2", n: "Darla Goolishian", st: "living" }],
      contacts: { "jennifer reid": { legal: "Jennifer Rene Reid", phone: "1" }, "darla goolishian": { legal: "Darla Jo Goolishian" } } };
    const next = { ...current, deed: [{ id: "1", n: "Jennifer Renee Reid", st: "living" }, { id: "2", n: "Darla Goolishian", st: "living" }] };
    const out = syncLegalNames(current, next);
    expect(out["contacts"]["jennifer reid"]).toEqual({ legal: "Jennifer Renee Reid", phone: "1" });
    expect(out["contacts"]["darla goolishian"].legal).toBe("Darla Jo Goolishian");
  });
});

import { otherOwners } from "../../supabase/functions/_shared/preparedCheck";
import { repairedUnsignedAgreement } from "../../supabase/functions/_shared/agreementContactCorrection";

describe("the co-owner line never repeats the seller", () => {
  it("a deed naming only the seller has no co-owner", () => {
    expect(otherOwners("Linda Barns", "Linda K. Barns")).toBe("");
  });
  it("a deed naming the seller and a sister lists only the sister", () => {
    expect(otherOwners("Alexander Maclaren James and Emily Rose James", "Alexander Maclaren James")).toBe("Emily Rose James");
    expect(otherOwners("John E. Laffity, Loreda R. Laffity", "Loreda Laffity")).toBe("John E. Laffity");
  });
  it("other owners and lists that cannot be split safely are left exactly as recorded", () => {
    expect(otherOwners("Simon James", "Alexander James")).toBe("Simon James");
    expect(otherOwners("Smith, John", "John Smith")).toBe("Smith, John");
  });
  it("an unsigned agreement's co-owner can be corrected or cleared without touching its price", () => {
    const c = { kind: "listing_agreement", status: "sent", fill_data: { email: "a@example.com", seller_name: "Old Name", co_owner_name: "Simon James", authorized_min_total: 11000 } };
    expect(repairedUnsignedAgreement(c, { seller_name: "Alexander Maclaren James", co_owner_name: "Emily Rose James" })).toMatchObject({ seller_name: "Alexander Maclaren James", co_owner_name: "Emily Rose James", authorized_min_total: 11000 });
    expect(repairedUnsignedAgreement(c, { co_owner_name: "" })["co_owner_name"]).toBe("");
  });
});
