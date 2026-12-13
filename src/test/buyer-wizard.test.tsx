import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import BuyerWizard from "@/components/BuyerWizard";

const { insert, invoke } = vi.hoisted(() => ({
  insert: vi.fn().mockResolvedValue({ error: null }),
  invoke: vi.fn().mockResolvedValue({ error: null }),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }), functions: { invoke } } }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/lib/adsConversions", () => ({ reportLeadConversion: vi.fn() }));
vi.mock("@/hooks/useCemeteryRegistry", () => ({
  REGISTRY_REGIONS: ["Greater Houston"],
  useCemeteryRegistry: () => ({ loading: false, cemeteries: [
    { id: "a", name: "Test Cemetery", city: "Houston", region: "Greater Houston" },
    { id: "b", name: "Second Cemetery", city: "Houston", region: "Greater Houston" },
    { id: "c", name: "Third Cemetery", city: "Katy", region: "Greater Houston" },
  ] }),
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("Embedded buyer enquiries", () => {
  it("submits a complete enquiry as a buyer and preserves the article attribution", async () => {
    render(<MemoryRouter><BuyerWizard variant="embedded" source="cost_guide_wizard" inquiryChannel="texas_cost_guide" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: /Burial Plot Traditional/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Pre-Need \(Future\)/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Flexible \/ Not Sure/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Greater Houston 3 cemeteries/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Any cemetery in Greater Houston/ }));
    const submit = await screen.findByRole("button", { name: "Submit Request" });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "Full name" }), { target: { value: "Form Check" } });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "Email" }), { target: { value: "form-check@example.invalid" } });
    fireEvent.click(submit);
    await waitFor(() => expect(insert).toHaveBeenCalledOnce());
    expect(insert.mock.calls[0][0]).toMatchObject({
      customer_kind: "buyer", source: "cost_guide_wizard", inquiry_channel: "texas_cost_guide",
      name: "Form Check", email: "form-check@example.invalid", region: "Greater Houston",
      property_type: "Burial Plot", timeline: "Pre-Need (Future)", budget: "Flexible / Not Sure", state: "TX",
      cemetery: null, other_cemeteries: [],
    });
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("inquiry-notification-email", { body: { submission_id: insert.mock.calls[0][0].id } }));
  });

  it("lets a buyer choose several cemeteries and records every one in the order chosen", async () => {
    render(<MemoryRouter><BuyerWizard variant="embedded" /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: /Burial Plot Traditional/ }));
    fireEvent.click(await screen.findByRole("button", { name: /At-Need \(Now\)/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Flexible \/ Not Sure/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Greater Houston 3 cemeteries/ }));
    fireEvent.click(await screen.findByRole("button", { name: /^Third Cemetery/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Test Cemetery/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Second Cemetery/ }));
    // Changing their mind removes a cemetery without losing the others.
    fireEvent.click(screen.getByRole("button", { name: "Remove Second Cemetery" }));
    fireEvent.click(screen.getByRole("button", { name: /Continue with 2 cemeteries/ }));
    fireEvent.change(await screen.findByRole("textbox", { name: "Full name" }), { target: { value: "Multi Check" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Email" }), { target: { value: "multi-check@example.invalid" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit Request" }));
    await waitFor(() => expect(insert).toHaveBeenCalledOnce());
    const row = insert.mock.calls[0][0];
    expect(row.cemetery).toBe("Third Cemetery");
    expect(row.other_cemeteries).toEqual(["Test Cemetery"]);
    expect(row.details).toContain("Cemeteries: Third Cemetery; Test Cemetery");
  });
});

it('saves the chosen 3D configuration and quantity through the buyer flow', async () => {
  render(<MemoryRouter initialEntries={['/buy?opening=3d']}><BuyerWizard /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button',{name:'All property types'}));
  fireEvent.click(screen.getByRole('button',{name:'Cremation niche'}));
  fireEvent.click(screen.getByRole('button',{name:'Two urns'}));
  fireEvent.click(screen.getByRole('button',{name:'Add one'}));
  fireEvent.change(screen.getByRole('combobox'),{target:{value:'separate'}});
  fireEvent.click(screen.getByRole('button',{name:'Choose this type'}));
  fireEvent.click(await screen.findByRole('button',{name:/At-Need \(Now\)/}));
  fireEvent.click(await screen.findByRole('button',{name:/Flexible \/ Not Sure/}));
  fireEvent.click(await screen.findByRole('button',{name:/Greater Houston 3 cemeteries/}));
  fireEvent.click(await screen.findByRole('button',{name:/Any cemetery in Greater Houston/}));
  fireEvent.change(await screen.findByRole('textbox',{name:'Full name'}),{target:{value:'Test Buyer'}});
  fireEvent.change(screen.getByRole('textbox',{name:'Email'}),{target:{value:'test@example.invalid'}});
  fireEvent.click(screen.getByRole('button',{name:'Submit Request'}));
  await waitFor(()=>expect(insert).toHaveBeenCalledOnce());
  const row=insert.mock.calls[0][0];
  expect(row.property_type).toBe('Niche');
  expect(row.details).toContain('Configuration: Two urns · Separate');
  expect(row.details).toContain('Plots wanted: 2');
});
