import { describe, expect, it } from "vitest";
import { resolveBuyerCemetery, buyerCemeteryNames, pinBuyerCemetery, MAX_BUYER_CEMETERIES } from "../../supabase/functions/buyer-agent/cemeteryMatching";

const bluebonnet = { name: "Bluebonnet Hills Memorial Park", city: "Colleyville", region: "Dallas–Fort Worth" };
const directory = [bluebonnet, { name: "Forest Park East", city: "Houston" }, { name: "Forest Park West", city: "Houston" }];
describe("buyer cemetery identity", () => {
  it("keeps Hector's San Antonio Sunset Memorial Park identified through the stock check", () => {
    const sunset = [{ name: "Sunset Memorial Gardens", city: "Odessa", region: "El Paso & West Texas" }, { name: "Sunset Memorial Park", city: "San Antonio", region: "San Antonio" }];
    const found = resolveBuyerCemetery("Sunset Memorial Park", sunset, "San Antonio");
    expect(found?.city).toBe("San Antonio");
    // The inquiry itself has no cemetery city; the identified cemetery must supply it.
    const pinned = pinBuyerCemetery({ cemetery: "Chapel Hill Memorial Gardens", cemetery_city: null }, found!);
    expect(resolveBuyerCemetery(pinned.cemetery, sunset, pinned.cemetery_city)).toEqual(found);
    expect(resolveBuyerCemetery("Sunset Memorial Park", sunset)).toBeNull();
  });
  it("indexes exact inventory names once instead of rescanning the registry for each listing", () => {
    let reads = 0;
    const registry = Array.from({ length: 2000 }, (_, i) => ({ get name() { reads++; return `Meadow ${i} Cemetery`; }, city: "Houston" }));
    expect(resolveBuyerCemetery("Meadow 500 Cemetery", registry)?.city).toBe("Houston");
    const initial = reads;
    for (let i = 0; i < 100; i++) expect(resolveBuyerCemetery("Meadow 500 Cemetery", registry)?.city).toBe("Houston");
    expect(reads).toBe(initial);
    expect(resolveBuyerCemetery("Meadow 501 Cemetery", registry)?.city).toBe("Houston");
    expect(reads - initial).toBeLessThan(20);
  });
  it("resolves Bruce's typed Bluebonnet Memorial Park to the inventory cemetery", () => {
    expect(resolveBuyerCemetery("Bluebonnet Memorial Park", directory, "Dallas–Fort Worth")).toEqual(bluebonnet);
  });
  it("resolves Bluebonnet shortened to one word", () => {
    expect(resolveBuyerCemetery("Bluebonnet", directory)).toEqual(bluebonnet);
  });
  it("recognises a small typing error", () => {
    expect(resolveBuyerCemetery("Bluebonet Hills cemetery", directory)).toEqual(bluebonnet);
  });
  it("does not guess an ambiguous shortened cemetery", () => {
    expect(resolveBuyerCemetery("Forest Park", directory)).toBeNull();
  });
  it("keeps East and West separate", () => {
    expect(resolveBuyerCemetery("Forest Park West", directory)?.name).toBe("Forest Park West");
    expect(resolveBuyerCemetery("Forest Park North", directory)).toBeNull();
  });
  it("does not treat a genuinely unknown cemetery as Bluebonnet", () => {
    expect(resolveBuyerCemetery("New Meadow Cemetery", directory)).toBeNull();
  });
  it("requires a city for identical names in different cities", () => {
    const sameNames = [{ name: "Oak Hill Cemetery", city: "Austin" }, { name: "Oak Hill Cemetery", city: "Dallas" }];
    expect(resolveBuyerCemetery("Oak Hill Cemetery", sameNames)).toBeNull();
    expect(resolveBuyerCemetery("Oak Hill Cemetery", sameNames, "Dallas")?.city).toBe("Dallas");
  });
  it("reads every cemetery a buyer chose, first choice first, without repeats", () => {
    expect(buyerCemeteryNames({ cemetery: "Restland Memorial Park", other_cemeteries: ["Sparkman-Hillcrest Memorial Park", "restland memorial park", " "] }))
      .toEqual(["Restland Memorial Park", "Sparkman-Hillcrest Memorial Park"]);
    expect(buyerCemeteryNames({ cemetery: "Restland Memorial Park" })).toEqual(["Restland Memorial Park"]);
    expect(buyerCemeteryNames({ cemetery: null, other_cemeteries: null })).toEqual([]);
  });
  it("considers at most five cemeteries per buyer", () => {
    expect(MAX_BUYER_CEMETERIES).toBe(5);
    expect(buyerCemeteryNames({ cemetery: "A1", other_cemeteries: ["B2", "C3", "D4", "E5", "F6", "G7"] })).toEqual(["A1", "B2", "C3", "D4", "E5"]);
  });
});
