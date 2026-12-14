import { describe, expect, it } from "vitest";
import { completionVerdict } from "../../supabase/functions/_shared/completionCheck";

const id = { doc_code: "D2P", label: "Photo ID", status: "received" };
const poa = (override: string | null, person = "Ann") => ({ doc_code: "D21", label: "Power of attorney", person_name: person, needs_notary: true, status: "received", manual_override: override });
const deed = (override: string | null) => ({ doc_code: "D1", label: "Deed", status: "received", manual_override: override });

describe("Monday paperwork completion check", () => {
  it("moves a file to Complete when every item is in", () => {
    expect(completionVerdict([id, poa("received"), deed("received")], {}).verdict).toBe("complete");
  });
  it("counts the seller's posted tick as the original being in", () => {
    expect(completionVerdict([id, poa(null), deed("received")], { ownership_answers: { mailedConfirmed: { "D21::Ann": "2026-12-01" } } }).verdict).toBe("complete");
  });
  it("an uploaded copy of a notarised original does not complete the file", () => {
    const v = completionVerdict([id, poa(null), deed("received")], {});
    expect(v.verdict).toBe("close");
    expect(v.outstanding).toEqual(["Power of attorney (Ann)"]);
  });
  it("lists files one or two items away, but not those further off", () => {
    expect(completionVerdict([id, id, id, poa(null), deed(null)], {}).verdict).toBe("close");
    expect(completionVerdict([id, id, id, poa(null), poa(null, "Bob"), deed(null)], {}).verdict).toBe("not_ready");
  });
  it("a deed alone is never completed paperwork", () => {
    expect(completionVerdict([deed("received")], {}).verdict).toBe("not_ready");
    expect(completionVerdict([], {}).verdict).toBe("not_ready");
  });
});
