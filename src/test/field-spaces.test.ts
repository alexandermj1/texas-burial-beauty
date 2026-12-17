import { describe, expect, it } from "vitest";
import { describeProperty, spaceLabels } from "@/lib/fieldSpaces";

describe("phone app: named spaces", () => {
  it("names each space of a listing", () => {
    expect(spaceLabels("1, 2, 3, 4", 4)).toEqual(["1", "2", "3", "4"]);
    expect(spaceLabels("3 & 4", 2)).toEqual(["3", "4"]);
    expect(spaceLabels("3G and 3F", 2)).toEqual(["3G", "3F"]);
    expect(spaceLabels("1–6", 6)).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(spaceLabels("Lot 54: 1, 2, 7, 8; Lot 55: 6, 12", 6)).toEqual(["1 (Lot 54)", "2 (Lot 54)", "7 (Lot 54)", "8 (Lot 54)", "6 (Lot 55)", "12 (Lot 55)"]);
    expect(spaceLabels("Lot 399 Space 6; Lot 400 Spaces 1, 2, 3, 4, 5 & 6", 7)).toHaveLength(7);
    expect(spaceLabels("3 (DD)", 1)).toEqual(["3 (DD)"]);
  });
  it("names nothing when the text and the count disagree", () => {
    expect(spaceLabels("3, 4, 5, 8, 9, 10", 10)).toEqual([]);
    expect(spaceLabels("North Half (N 1/2) of Lot 1100 - six spaces", 6)).toEqual([]);
    expect(spaceLabels("", 2)).toEqual([]);
  });
  it("says exactly which spaces an agreement covers when it is part of a listing", () => {
    const seller = { section: "Fountain of Life", lawn: "Fountain of Life", space_numbers: "1, 2, 3, 4", plot_description: "Fountain of Life, Lot 43, Spaces 1, 2, 3, 4" };
    expect(describeProperty(seller, ["1", "2", "3", "4"], 4)).toBe("Fountain of Life, Lot 43, Spaces 1, 2, 3, 4");
    expect(describeProperty(seller, ["3", "4"], 4)).toBe("Spaces 3 and 4 only, being 2 of the 4 spaces at: Fountain of Life, Lot 43, Spaces 1, 2, 3, 4");
    expect(describeProperty({ section: "405", space_numbers: "11" }, [], 1)).toBe("Section 405, Space(s) 11");
  });
});
