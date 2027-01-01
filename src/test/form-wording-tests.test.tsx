import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { withRouter } from "./router";
import { afterEach, describe, expect, it, vi } from "vitest";
import BuyerWizard from "@/components/BuyerWizard";
import SellerQuoteForm from "@/components/SellerQuoteForm";
import { progressLabel } from "@/lib/progressTest";
import { lastStepWording } from "@/components/buyer/lastStepTests";
import { cemeteryButtons } from "@/lib/cemeteryButtonsTest";

const { insert, invoke } = vi.hoisted(() => ({
  insert: vi.fn().mockResolvedValue({ error: null }),
  invoke: vi.fn().mockResolvedValue({ error: null }),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }), functions: { invoke }, rpc: vi.fn().mockResolvedValue({ error: null }), storage: { from: () => ({}) } } }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/lib/adsConversions", () => ({ reportLeadConversion: vi.fn() }));
vi.mock("@/lib/sellerFiles", () => ({ listSellerFiles: vi.fn().mockResolvedValue([]) }));
vi.mock("@/components/PhoneUploadQR", () => ({ default: () => null }));
vi.mock("@/components/CemeteryPicker", () => ({ default: () => null }));
vi.mock("@/hooks/useCemeteryRegistry", () => ({
  REGISTRY_REGIONS: ["Greater Houston"],
  useCemeteryRegistry: () => ({ loading: false, cemeteries: [{ id: "a", name: "Test Cemetery", city: "Houston", region: "Greater Houston" }] }),
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

/** Walks the buyer form to its last screen. */
async function toLastScreen() {
  render(await withRouter(<BuyerWizard variant="embedded" />));
  fireEvent.click(await screen.findByRole("button", { name: /Burial Plot Traditional/ }));
  fireEvent.click(await screen.findByRole("button", { name: /At-Need \(Now\)/ }));
  fireEvent.click(await screen.findByRole("button", { name: /Greater Houston/ }));
  fireEvent.click(await screen.findByRole("button", { name: /Any cemetery/ }));
  fireEvent.click(await screen.findByRole("button", { name: "Continue" }));
  fireEvent.change(await screen.findByLabelText(/First name/), { target: { value: "Ann" } });
  fireEvent.change(screen.getByLabelText(/Email/), { target: { value: "ann@example.com" } });
}
const send = async (name: RegExp) => {
  fireEvent.click(screen.getByRole("button", { name }));
  await waitFor(() => expect(insert).toHaveBeenCalledOnce());
  const { id, created_at, form_seconds, form_page, ...record } = insert.mock.calls[0]![0];
  return record;
};

describe("progress wording", () => {
  it("keeps the original counter as A, marks the end in B and counts down in C", () => {
    expect(progressLabel("A", 1, 6)).toBe("01 of 06");
    expect(progressLabel("B", 1, 6)).toBe("Step 1 of 6 · about a minute");
    expect(progressLabel("B", 3, 6)).toBe("Step 3 of 6");
    expect(progressLabel("B", 6, 6)).toBe("Last step");
    expect(progressLabel("C", 4, 6)).toBe("2 quick steps left");
    expect(progressLabel("C", 5, 6)).toBe("1 quick step left");
    expect(progressLabel("C", 6, 6)).toBe("Last step");
  });

  it("shows the chosen wording on the sell form", async () => {
    localStorage.setItem("tcb:seller-form:v1", "A");
    localStorage.setItem("tcb:form-progress:v1", "B");
    render(await withRouter(<SellerQuoteForm editorial />));
    expect(await screen.findByText("Step 1 of 6 · about 2 minutes")).toBeTruthy();
  });
});

describe("buyer last screen: how we reach the buyer", () => {
  it("saves the same record in every layout when the buyer wants email only", async () => {
    const records = [];
    for (const version of ["A", "B", "C"]) {
      localStorage.setItem("tcb:buyer-contact:v1", version);
      await toLastScreen();
      records.push(await send(/Get options/));
      cleanup(); vi.clearAllMocks();
    }
    expect(records[0].email).toBe("ann@example.com");
    expect(records[0].phone).toBeNull();
    expect(records[0].details).not.toContain("Preferred contact");
    expect(records[1]).toEqual(records[0]);
    expect(records[2]).toEqual(records[0]);
  }, 20000);

  it("B needs a phone number once the buyer asks for a call, still needs the email, and tells staff", async () => {
    localStorage.setItem("tcb:buyer-contact:v1", "B");
    await toLastScreen();
    expect(screen.queryByLabelText("Phone number")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Call" }));
    expect(screen.getByRole("button", { name: /Get options/ })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Phone number"), { target: { value: "2145550100" } });
    const record = await send(/Get options/);
    expect(record).toMatchObject({ email: "ann@example.com", phone: "2145550100" });
    expect(record.details).toContain("Preferred contact: Email and phone call");
  });

  it("C reveals the phone field only when the buyer ticks the text box", async () => {
    localStorage.setItem("tcb:buyer-contact:v1", "C");
    await toLastScreen();
    expect(screen.queryByLabelText("Phone number")).toBeNull();
    fireEvent.click(screen.getByLabelText("Text me the options too"));
    fireEvent.change(screen.getByLabelText("Phone number"), { target: { value: "2145550100" } });
    const record = await send(/Get options/);
    expect(record.phone).toBe("2145550100");
    expect(record.details).toContain("Preferred contact: Email and text message");
  });
});

describe("buyer last screen: headline and button", () => {
  it("names the buyer's cemetery in B and C and keeps the original in A", () => {
    expect(lastStepWording("A", "Restland")).toMatchObject({ title: "We'll email you the best options within 20 minutes", button: "Get options" });
    expect(lastStepWording("B", "Restland")).toMatchObject({ title: "Last step: where should we send your options for Restland?", button: "Email me my options" });
    expect(lastStepWording("B", "").title).toBe("Last step: where should we send your options?");
    expect(lastStepWording("C", "Restland")).toMatchObject({ title: "Get prices and plot options for Restland", button: "Send me my options" });
  });

  it("changes only the wording: the saved record is the same as the original's", async () => {
    await toLastScreen();
    const original = await send(/Get options/);
    cleanup(); vi.clearAllMocks();
    localStorage.setItem("tcb:buyer-last-step:v1", "B");
    await toLastScreen();
    expect(screen.getByRole("heading", { name: /^Last step: where should we send your options/ })).toBeTruthy();
    expect(await send(/Email me my options/)).toEqual(original);
  });
});

describe("cemetery page buttons", () => {
  it("never uses the availability wording the owner rejected", () => {
    const words = Object.values(cemeteryButtons).flatMap((v) => [...v.buy, ...v.sell]).join(" ").toLowerCase();
    expect(words).not.toContain("availab");
    expect(cemeteryButtons.A.buy[1]).toBe("Buy a plot here");
  });
});
