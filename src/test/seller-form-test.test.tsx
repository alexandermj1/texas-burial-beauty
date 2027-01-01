import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { withRouter } from "./router";
import { afterEach, describe, expect, it, vi } from "vitest";
import SellerQuoteForm from "@/components/SellerQuoteForm";
import { sellerFormOrder } from "@/components/seller/formTest";
import { initialChoice, properties } from "@/components/buyer/properties";

const { insert, invoke } = vi.hoisted(() => ({
  insert: vi.fn().mockResolvedValue({ error: null }),
  invoke: vi.fn().mockResolvedValue({ error: null }),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }), functions: { invoke }, storage: { from: () => ({}) } } }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/lib/adsConversions", () => ({ reportLeadConversion: vi.fn() }));
vi.mock("@/lib/sellerFiles", () => ({ listSellerFiles: vi.fn().mockResolvedValue([]) }));
vi.mock("@/components/PhoneUploadQR", () => ({ default: () => null }));
vi.mock("@/components/CemeteryPicker", () => ({
  default: ({ value, onChange }: { value: string; onChange: (name: string, custom: boolean) => void }) => (
    <input aria-label="Cemetery" value={value} onChange={(e) => onChange(e.target.value, false)} />
  ),
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); localStorage.clear(); });

const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const ok = () => fireEvent.click(screen.getByRole("button", { name: "OK" }));

// What each screen asks, answered the same way whichever version shows it.
const answer: Record<string, () => void> = {
  name: () => type("Your name", "Form Check"),
  contact: () => { type("Email", "form-check@example.com"); type(/^Phone/, "2145550100"); },
  cemetery: () => type("Cemetery", "Test Cemetery"),
  model: () => fireEvent.click(screen.getByRole("button", { name: /This is what I own/ })),
  type: () => fireEvent.click(screen.getByRole("button", { name: /^Burial Plot/ })),
  place: () => { if (screen.queryByLabelText("Cemetery")) type("Cemetery", "Test Cemetery"); type("Section / Garden name", "Garden of Peace"); type(/of spaces/, "2"); type(/^Lot/, "Lot 14"); },
  kind: () => { answer["type"]!(); type("Section / Garden name", "Garden of Peace"); type(/of spaces/, "2"); type(/^Lot/, "Lot 14"); },
  ownership: () => { type("Names on the deed", "John Smith"); type("Are owners living?", "All living"); type("Your relationship", "Son"); type(/^Deed records/, "Bought 1990"); },
  deed: () => type(/Anything else/, "No rush"),
  finish: () => { answer["name"]!(); answer["contact"]!(); answer["deed"]!(); },
};

async function walk(version: "A" | "B" | "C" | "D") {
  localStorage.setItem("tcb:seller-form:v1", version);
  render(await withRouter(<SellerQuoteForm editorial />));
  const order = sellerFormOrder[version];
  for (const [i, screenKey] of order.entries()) {
    await screen.findByText(`${String(i + 1).padStart(2, "0")}`, { exact: false, selector: "span" });
    await waitFor(() => answer[screenKey]!());
    if (i < order.length - 1 && screenKey !== "model") ok();
  }
  fireEvent.click(screen.getByRole("button", { name: "Send my valuation request" }));
  await waitFor(() => expect(insert).toHaveBeenCalledOnce());
  const { id, created_at, form_seconds, form_page, ...record } = insert.mock.calls[0]![0];
  expect(id).toBeTruthy();
  return record;
}

describe("Seller valuation form A/B/C test", () => {
  it("starts with the seller in A and with the property in B and C, closing B and C on a final step", () => {
    expect(sellerFormOrder.A[0]).toBe("name");
    expect(sellerFormOrder.B[0]).toBe("type");
    expect(sellerFormOrder.C[0]).toBe("type");
    expect(sellerFormOrder.B.at(-1)).toBe("deed");
    expect(sellerFormOrder.C).toHaveLength(4);
    expect(sellerFormOrder.D).toEqual(["model", ...sellerFormOrder.C.slice(1)]);
  });

  it("opens the 3D chooser on a burial plot, listed first", () => {
    expect(properties[0]!.type).toBe("plot");
    expect(initialChoice.index).toBe(0);
  });

  it.each(["A", "B", "C", "D"] as const)("version %s saves the same seller record", async (version) => {
    expect(await walk(version)).toEqual({
      source: "seller_quote", name: "Form Check", email: "form-check@example.com", phone: "2145550100",
      cemetery: "Test Cemetery", cemetery_original: null, property_type: "Burial Plot(s)", spaces: "2",
      section: "Garden of Peace · Lot/Space Lot 14",
      // The 3D version adds what was picked on the model (depth, arrangement) above the seller's own note.
      details: version === "D" ? "Chosen in the 3D view: Burial plot · Single depth\nNo rush" : "No rush", deed_owner_names: "John Smith",
      deed_owners_status: "All living", relationship_to_owner: "Son", purchase_info: "Bought 1990", seller_attachments: [],
    });
  });

  it("does not let a seller skip a required answer by reaching the last screen", async () => {
    localStorage.setItem("tcb:seller-form:v1", "C");
    render(await withRouter(<SellerQuoteForm editorial />));
    await waitFor(() => answer["type"]!());
    ok();
    await screen.findByLabelText("Section / Garden name");
    ok();
    expect(screen.getByLabelText("Section / Garden name")).toBeTruthy();
    expect(insert).not.toHaveBeenCalled();
  });
});
