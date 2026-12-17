import { describe, expect, it } from "vitest";
import { groupSiblings, isHandheld, metroFor, mortuaryVisitUrl, nearestMortuaries, outreachSummary, outreachTone, sortForOutreach, standingAfterVisit } from "@/lib/mortuaryOutreach";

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
    expect(near[0]!.miles).toBeLessThan(1);
  });
  it("gives mortuaries we are currently working with their own tag, separate from positive", () => {
    expect(outreachTone("partner")).toBe("partner");
  });
  it("groups every location of one business together, whatever the capitals", () => {
    const all = [
      { id: "1", group_name: "McKay's" }, { id: "2", group_name: "mckay's " }, { id: "3", group_name: "Guerra Gutierrez" }, { id: "4", group_name: null },
    ];
    expect(groupSiblings(all[0]!, all).map((r) => r.id)).toEqual(["2"]);
    expect(groupSiblings(all[3]!, all)).toEqual([]);
  });
  it("gives Bayer its own link and California areas, leaving the Texas link unchanged", () => {
    expect(mortuaryVisitUrl("bayer")).toBe("https://texascemeterybrokers.com/bayer/mortuary-visit");
    expect(mortuaryVisitUrl("texas")).toBe("https://texascemeterybrokers.com/admin/mortuary-visit");
    expect(metroFor({ lat: 34.05, lng: -118.24 }, "bayer")).toBe("Los Angeles");
    expect(metroFor({ lat: 32.78, lng: -96.8 }, "texas")).toBe("Dallas–Fort Worth");
  });
  it("offers no QR code on a phone, but still does on a laptop", () => {
    expect(isHandheld("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148", true, 390)).toBe(true);
    expect(isHandheld("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", false, 1440)).toBe(false);
  });
});
