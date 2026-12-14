import { describe, expect, it } from "vitest";
import { nearestMortuaries, outreachSummary, outreachTone, sortForOutreach, standingAfterVisit } from "@/lib/mortuaryOutreach";

const rows = [
  { id: "a", name: "Alpha Funeral Home", standing: "not_visited" },
  { id: "b", name: "Beta Mortuary", standing: "interested" },
  { id: "c", name: "Gamma Chapel", standing: "interested" },
  { id: "d", name: "Delta Funerals", standing: "interested" },
];
const visits = [
  { mortuary_id: "b", visited_on: "2026-12-14" },
  { mortuary_id: "c", visited_on: "2026-12-10" },
  { mortuary_id: "c", visited_on: "2026-12-15" },
  { mortuary_id: "d", visited_on: "2026-12-14" },
];

describe("mortuary outreach", () => {
  it("counts a mortuary as visited once, however many visits it has", () => {
    expect(outreachSummary(rows, visits)).toMatchObject({ total: 4, visited: 3, notVisited: 1, visits: 4 });
  });
  it("lists visited mortuaries first, most recent visit on top", () => {
    expect(sortForOutreach(rows, visits).map((r) => r.id)).toEqual(["c", "b", "d", "a"]);
  });
  it("a visit moves an unvisited mortuary to Visited but never downgrades a later standing", () => {
    expect(standingAfterVisit("not_visited")).toBe("visited");
    expect(standingAfterVisit("partner")).toBe("partner");
    expect(standingAfterVisit("declined")).toBe("declined");
  });
  it("colours pins green for positive, red for negative, grey for neutral, and none before we have spoken", () => {
    expect(outreachTone("interested")).toBe("positive");
    expect(outreachTone("partner")).toBe("positive");
    expect(outreachTone("declined")).toBe("negative");
    expect(outreachTone("visited")).toBe("neutral");
    expect(outreachTone("contacted")).toBe("neutral");
    expect(outreachTone("not_visited")).toBe("none");
  });
  it("finds the nearest mortuaries first and skips ones with no map position", () => {
    const garland = { lat: 32.9126, lng: -96.6389 };
    const places = [
      { id: "houston", latitude: 29.76, longitude: -95.37 },
      { id: "richardson", latitude: 32.948, longitude: -96.73 },
      { id: "nowhere", latitude: null, longitude: null },
      { id: "garland", latitude: 32.913, longitude: -96.64 },
    ];
    const near = nearestMortuaries(garland, places, 2);
    expect(near.map((p) => p.id)).toEqual(["garland", "richardson"]);
    expect(near[0].miles).toBeLessThan(1);
  });
});
