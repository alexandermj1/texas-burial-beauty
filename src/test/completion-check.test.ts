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
  const open = (code: string, person: string) => ({ doc_code: code, label: "Power of attorney", person_name: person, needs_notary: true, status: "requested", manual_override: null });
  it("completes when the request shows an item received, even without an office receipt", () => {
    expect(completionVerdict([id, poa(null), deed("received")], {}).verdict).toBe("complete");
  });
  it("completes without the deed, sent or not", () => {
    const noDeed = { doc_code: "D1", label: "Deed", status: "requested", manual_override: null };
    expect(completionVerdict([id, poa("received"), noDeed], {}).verdict).toBe("complete");
  });
  it("an attached copy that nobody marked received does not complete the file", () => {
    const copy = { doc_code: "D21", label: "Power of attorney", person_name: "Ann", needs_notary: true, status: "pending", required_state: "issued", manual_override: null, file_url: "a.pdf" };
    expect(completionVerdict([id, id, copy], {}).verdict).toBe("close");
  });
  it("stays out of Complete while a non-deed item is neither received nor marked sent", () => {
    const v = completionVerdict([id, id, open("D21", "Ann"), deed("received")], {});
    expect(v.verdict).toBe("close");
    expect(v.outstanding).toEqual(["Power of attorney (Ann)"]);
  });
  it("lists files one or two items away, but not those further off", () => {
    expect(completionVerdict([id, id, id, id, open("D21", "Ann"), open("D21", "Bob")], {}).verdict).toBe("close");
    expect(completionVerdict([id, id, id, open("D21", "Ann"), open("D21", "Bob"), open("D21", "Cy")], {}).verdict).toBe("not_ready");
  });
  it("a deed alone is never completed paperwork", () => {
    expect(completionVerdict([deed("received")], {}).verdict).toBe("not_ready");
    expect(completionVerdict([], {}).verdict).toBe("not_ready");
  });
});
