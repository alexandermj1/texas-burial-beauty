import { describe, expect, it } from "vitest";
import { salesAgentKey, sellerDisplayName } from "@/data/mortuaryPartners";

describe("confirmed sales identities", () => {
  it("combines Joe and joe with Joe Negrete without changing other agents", () => {
    const rows = [
      { name: "Joe", profit: 10 },
      { name: "joe", profit: 20 },
      { name: "Joe Negrete", profit: 30 },
      { name: "Joel Rodriguez", profit: 40 },
    ];
    const joes = rows.filter((r) => salesAgentKey(r.name) === "Joe Negrete");
    expect(joes).toHaveLength(3);
    expect(joes.reduce((sum, r) => sum + r.profit, 0)).toBe(60);
    expect(salesAgentKey("Joel Rodriguez")).toBe("Joel Rodriguez");
  });

  it("shows Billy Pratt as Affordable Mortuary and SCFDI as Armando", () => {
    expect(sellerDisplayName("Billy Pratt")).toBe("Affordable Mortuary · San Bernardino");
    expect(sellerDisplayName("SCFDI")).toBe("SCFDI (Armando)");
  });
});
