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

import { SELLER_RECORD_ACTIONS } from "../../supabase/functions/_shared/sellerAutopilotState.ts";
describe("seller AI can move a file to Complete", () => {
  it("has the move-to-Complete action as a record action", () => {
    expect(SELLER_RECORD_ACTIONS.has("mark_documents_complete")).toBe(true);
  });
  it("is not held back by an original deed that was never posted or ticked as sent", () => {
    const docs = [
      { doc_code: "D1", label: "Original deed", status: "pending", needs_notary: false },
      { doc_code: "D21", label: "Limited POA", person_name: "Jane Doe", status: "received", needs_notary: true },
    ];
    expect(completionVerdict(docs, { ownership_answers: {} }, []).verdict).toBe("complete");
  });
});

describe("uploaded copies and Complete", () => {
  const poaCopy = (checked: boolean) => ({ doc_code: "D21", label: "Limited POA", person_name: "Jane Doe", status: "pending", needs_notary: true, file_urls: ["x/poa.pdf"], copy_verified_at: checked ? "2026-12-15T00:00:00Z" : null });
  it("counts an uploaded copy that was checked and found correct, with no sent tick or office receipt", () => {
    expect(completionVerdict([id, poaCopy(true)], { ownership_answers: {} }, []).verdict).toBe("complete");
  });
  it("does not count an uploaded copy nobody has checked", () => {
    expect(completionVerdict([id, poaCopy(false)], { ownership_answers: {} }, []).verdict).not.toBe("complete");
  });
  it("does not count a checked mark with no file attached", () => {
    expect(completionVerdict([id, { ...poaCopy(true), file_urls: [] }], { ownership_answers: {} }, []).verdict).not.toBe("complete");
  });
});
