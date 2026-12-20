import { describe, expect, it } from "vitest";
import { matchMapSection } from "@/lib/mapSectionMatch";

const map = (...names: string[]) => names.map((name, i) => ({ id: `s${i}`, name }));
const found = (garden: string | null, section: string | null, names: string[]) => matchMapSection(garden, section, map(...names))?.name ?? null;

describe("which map section a plot is in", () => {
  const brookside = ["Easter 42", "Faith 16", "Peace 28", "Haven of Peace 8", "Masters Lawn 26", "19-A", "Azalea Terrace 19"];
  it("joins a garden name and its section number", () => {
    expect(found("The Easter Garden", "42", brookside)).toBe("Easter 42");
    expect(found("Garden of Faith", "16", brookside)).toBe("Faith 16");
  });
  it("finds a section from its number alone", () => {
    expect(found(null, "28", brookside)).toBe("Peace 28");
    expect(found(null, "19", brookside)).toBe("Azalea Terrace 19");
  });
  it("keeps lettered sections apart from the plain number", () => {
    const oaks = ["2", "2-A", "8", "8-A", "15", "15-A", "15-E", "18 (1)", "18 (3)"];
    expect(found(null, "Section 8", oaks)).toBe("8");
    expect(found(null, "15E", oaks)).toBe("15-E");
    expect(found(null, "2-A (Masonic)", oaks)).toBe("2-A");
    expect(found(null, "18", oaks)).toBeNull();
  });
  it("shows nothing when two sections fit", () => {
    expect(found("Garden of Faith", null, ["Faith Ground", "Faith Lawn Crypts", "Hope"])).toBeNull();
    expect(found("Oak Hill (Section 22); Shadow Lawn (Section 26)", "22; 26", ["Oak Hill 22", "Shadow Lawn 26"])).toBeNull();
  });
  it("does not take a letter out of a longer description", () => {
    expect(found("Chapel Mausoleum", "Patio A", ["A", "B", "Patio Mausoleum"])).toBeNull();
    expect(found(null, "Section A", ["A", "B"])).toBe("A");
  });
  it("does not show the plain garden for its extension", () => {
    expect(found(null, "Garden of Roses Ext.", ["Roses", "Love", "Love Extension"])).toBeNull();
    expect(found(null, "Garden of Love Ext.", ["Roses", "Love", "Love Extension"])).toBe("Love Extension");
  });
  it("allows a one-letter spelling difference and a second piece of the same section", () => {
    expect(found(null, "Divine Mercy", ["Garden of Devine Mercy", "Sacred Heart"])).toBe("Garden of Devine Mercy");
    expect(found(null, "Pioneer gardens", ["Pioneer", "Pioneer (2)", "Pioneer Estate Lots"])).toBe("Pioneer");
  });
  it("reads a numeral either way, and keeps the letter I a letter", () => {
    const vets = ["Veteran's I", "Veteran's II", "Veteran's III"];
    expect(found("Veterans 2 Garden", null, vets)).toBe("Veteran's II");
    expect(found("Veterans Garden II", null, vets)).toBe("Veteran's II");
    expect(found("Veterans Section", null, vets)).toBeNull();
    expect(found("Section I", null, ["Section 1", "I", "H"])).toBe("I");
  });

  it("does not take a court, patio or chapel for the garden of the same name", () => {
    expect(found("Court of Inspiration", null, ["Garden of Inspiration", "Court of Faith"])).toBeNull();
    expect(found("Court of Prayer", null, ["Court of Prayer", "Garden of Prayer"])).toBe("Court of Prayer");
  });
});
