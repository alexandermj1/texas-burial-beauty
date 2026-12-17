import { describe, expect, it } from "vitest";
import { HOME_HERO_VARIANT_KEY, selectHomeHeroVariant } from "@/lib/homeHeroVariant";

describe("homepage design visits", () => {
  it("alternates the reference layout and panel on successive visits", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
    };
    expect(selectHomeHeroVariant(storage)).toBe("classic");
    expect(values.get(HOME_HERO_VARIANT_KEY)).toBe("classic");
    expect(selectHomeHeroVariant(storage)).toBe("panel");
    expect(selectHomeHeroVariant(storage)).toBe("classic");
    expect(selectHomeHeroVariant(storage)).toBe("panel");
  });

  it("still provides a layout when browser storage is unavailable", () => {
    expect(selectHomeHeroVariant({
      getItem: () => { throw new Error("storage blocked"); },
      setItem: () => { throw new Error("storage blocked"); },
    })).toBe("classic");
  });
});