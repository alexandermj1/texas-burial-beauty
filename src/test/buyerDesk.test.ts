import { describe, expect, it } from "vitest";
import { emailLine, type Plot, plotMatches } from "@/lib/buyerDesk";

const plot: Plot = {
  id: "00000000-0000-4000-8000-000000000001", ref: "DFW-30", cemeteryId: "c1", cemetery: "Restland Memorial Park", city: "Dallas", regionCode: "DFW",
  garden: "Garden of Faith", section: "Section 12", property: "2 burial plots", propertyType: "Burial plot", spaces: 2, spaceLabels: ["3F", "3G"],
  availability: "Ready now", perSpace: 9495, allSpaces: 18895, totals: [9495, 18895], retailPerSpace: 13495, transferFee: 595, savingsPercent: 29,
  hold: null, photo: null, location: "Section 12, Lot 44, Spaces 3F and 3G", underAgreement: false, mapSection: null,
};

describe("the line staff copy into a buyer email", () => {
  it("gives the garden, both prices and the transfer fee", () => {
    expect(emailLine(plot)).toBe("Garden of Faith (2 burial plots): $9,495 for one space, or $18,895 for all 2 together, including the $595 cemetery transfer fee.");
  });
  it("never carries lot or space numbers, or our sheet code", () => {
    const line = emailLine(plot);
    for (const secret of ["Lot 44", "3F", "3G", "DFW-30"]) expect(line).not.toContain(secret);
  });
});

describe("searching the price sheet", () => {
  it("needs every typed word to match", () => {
    expect(plotMatches(plot, "restland faith")).toBe(true);
    expect(plotMatches(plot, "restland niche")).toBe(false);
  });
});
