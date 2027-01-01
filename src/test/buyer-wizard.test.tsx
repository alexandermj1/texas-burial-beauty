import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { withRouter } from "./router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

// These walks use the original wording; the three test wordings are covered at the end.
beforeEach(() => { localStorage.setItem("tcb:buyer-bundle:v1", "A"); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe("Embedded buyer enquiries", () => {
  it("submits a complete enquiry as a buyer and preserves the article attribution", async () => {
    render(await withRouter(<BuyerWizard variant="embedded" source="cost_guide_wizard" inquiryChannel="texas_cost_guide" />));
    fireEvent.click(screen.getByRole("button", { name: /Burial Plot Traditional/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Pre-Need \(Future\)/ }));
    // Location comes first; the burial-and-funeral question follows it.
    expect(screen.queryByRole("button", { name: /burial and funeral together/ })).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: /Greater Houston 3 cemeteries/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Any cemetery in Greater Houston/ }));
    // Buyers planning ahead are asked about insurance and must answer before moving on.
    const onward = await screen.findByRole("button", { name: "Continue" });
    expect(onward).toBeDisabled();
    expect(screen.queryByText(/budget/i)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Yes, burial and funeral together/ }));
    fireEvent.click(onward);
    const submit = await screen.findByRole("button", { name: "Get options" });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "First name" }), { target: { value: "Form Check" } });
    expect(submit).toBeDisabled();
    // We reply by email, so a phone number alone is not enough.
    fireEvent.change(screen.getByRole("textbox", { name: "Phone number" }), { target: { value: "2145550100" } });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "Email" }), { target: { value: "form-check@example.invalid" } });
    fireEvent.click(submit);
    await waitFor(() => expect(insert).toHaveBeenCalledOnce());
    expect(insert.mock.calls[0]![0]).toMatchObject({
      customer_kind: "buyer", source: "cost_guide_wizard", inquiry_channel: "texas_cost_guide",
      name: "Form Check", email: "form-check@example.invalid", region: "Greater Houston",
      property_type: "Burial Plot", timeline: "Pre-Need (Future)", state: "TX",
      cemetery: null, other_cemeteries: [],
    });
    expect(insert.mock.calls[0]![0]).not.toHaveProperty("budget");
    expect(insert.mock.calls[0]![0].details).toContain("Funeral insurance for the rest of the service: Yes, burial and funeral together");
    expect(insert.mock.calls[0]![0].details).not.toContain("Budget");
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("inquiry-notification-email", { body: { submission_id: insert.mock.calls[0]![0].id } }));
  });

  it("asks buyers who need a property within six months about covering the rest of the service", async () => {
    render(await withRouter(<BuyerWizard variant="embedded" />));
    fireEvent.click(screen.getByRole("button", { name: /Burial Plot Traditional/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Within 6 Months/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Greater Houston 3 cemeteries/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Any cemetery in Greater Houston/ }));
    expect(await screen.findByRole("button", { name: /Yes, burial and funeral together/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  it("lets a buyer choose several cemeteries and records every one in the order chosen", async () => {
    render(await withRouter(<BuyerWizard variant="embedded" />));
    fireEvent.click(screen.getByRole("button", { name: /Burial Plot Traditional/ }));
    fireEvent.click(await screen.findByRole("button", { name: /At-Need \(Now\)/ }));
    // Needed right away: no insurance question, only how many plots.
    fireEvent.click(await screen.findByRole("button", { name: /Greater Houston 3 cemeteries/ }));
    fireEvent.click(await screen.findByRole("button", { name: /^Third Cemetery/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Test Cemetery/ }));
    fireEvent.click(screen.getByRole("button", { name: /^Second Cemetery/ }));
    // Changing their mind removes a cemetery without losing the others.
    fireEvent.click(screen.getByRole("button", { name: "Remove Second Cemetery" }));
    fireEvent.click(screen.getByRole("button", { name: /Continue with 2 cemeteries/ }));
    expect(screen.queryByRole("button", { name: /burial and funeral together/ })).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "Continue" }));
    fireEvent.change(await screen.findByRole("textbox", { name: "First name" }), { target: { value: "Multi Check" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Email" }), { target: { value: "multi-check@example.invalid" } });
    fireEvent.click(screen.getByRole("button", { name: "Get options" }));
    await waitFor(() => expect(insert).toHaveBeenCalledOnce());
    const row = insert.mock.calls[0]![0];
    expect(row.cemetery).toBe("Third Cemetery");
    expect(row.other_cemeteries).toEqual(["Test Cemetery"]);
    expect(row.details).toContain("Cemeteries: Third Cemetery; Test Cemetery");
  });
});

it('saves the chosen 3D configuration and quantity through the buyer flow', async () => {
  render(await withRouter(<BuyerWizard />, '/buy?opening=3d'));
  fireEvent.click(screen.getByRole('button',{name:'View all 8'}));
  fireEvent.click(screen.getByRole('button',{name:/^Cremation niche/}));
  fireEvent.click(screen.getByRole('button',{name:'Two urns'}));
  fireEvent.click(screen.getByRole('button',{name:'Add one'}));
  fireEvent.change(screen.getByRole('combobox'),{target:{value:'separate'}});
  fireEvent.click(screen.getByRole('button',{name:'Choose this type'}));
  fireEvent.click(await screen.findByRole('button',{name:/At-Need \(Now\)/}));
  fireEvent.click(await screen.findByRole('button',{name:/Greater Houston 3 cemeteries/}));
  fireEvent.click(await screen.findByRole('button',{name:/Any cemetery in Greater Houston/}));
  fireEvent.change(await screen.findByRole('textbox',{name:'First name'}),{target:{value:'Test Buyer'}});
  fireEvent.change(screen.getByRole('textbox',{name:'Email'}),{target:{value:'test@example.invalid'}});
  fireEvent.click(screen.getByRole('button',{name:'Get options'}));
  await waitFor(()=>expect(insert).toHaveBeenCalledOnce());
  const row=insert.mock.calls[0]![0];
  expect(row.property_type).toBe('Niche');
  expect(row.details).toContain('Configuration: Two urns · Separate');
  expect(row.details).toContain('Plots wanted: 2');
});

it.each([
  ['0', 'classic', 'Burial Plot'],
  ['8', '3d', 'Burial Plot'],
])('uses the shared %s opening on the homepage without counting it in the Buy-page test', async (digit, version, expected) => {
  localStorage.setItem('tcb:buyer-opening:v1', `${digit}0000000-0000-4000-8000-000000000000`);
  const rpc = vi.fn().mockResolvedValue({error:null});
  const {supabase} = await import('@/integrations/supabase/client');
  Object.assign(supabase, {rpc});
  vi.stubGlobal('location', {hostname:'texascemeterybrokers.com', pathname:'/buy'});
  try {
    render(await withRouter(<BuyerWizard variant="embedded" alternateOpening source="homepage_buy_wizard" inquiryChannel="texas_home_buy_wizard" />, '/'));
    const click = async (name: RegExp) => fireEvent.click(await screen.findByRole('button', {name}));
    await click(version === '3d' ? /Choose this type/ : /Burial Plot Traditional/);
    await click(/At-Need \(Now\)/);
    await click(/Greater Houston 3 cemeteries/);
    await click(/Any cemetery in Greater Houston/);
    if (version === 'classic') await click(/^Continue$/);
    fireEvent.change(await screen.findByRole('textbox', {name:'First name'}), {target:{value:'Homepage Check'}});
    fireEvent.change(screen.getByRole('textbox', {name:'Email'}), {target:{value:'homepage-check@example.invalid'}});
    await click(/Get options/);
    await waitFor(() => expect(insert).toHaveBeenCalledOnce());
    expect(insert.mock.calls[0]![0]).toMatchObject({property_type:expected, source:'homepage_buy_wizard', inquiry_channel:'texas_home_buy_wizard', customer_kind:'buyer'});
    expect(rpc).not.toHaveBeenCalled();
  } finally {localStorage.clear(); vi.unstubAllGlobals();}
}, 10000);

it.each([
  ['0', 'classic', 'Burial Plot'],
  ['8', '3d', 'Burial Plot'],
])('tracks the %s assignment through a successful buyer submission only', async (digit, version, expected) => {
  const visitor = `${digit}0000000-0000-4000-8000-000000000000`;
  localStorage.setItem('tcb:buyer-opening:v1',visitor);
  const rpc = vi.fn().mockResolvedValue({error:null});
  const {supabase} = await import('@/integrations/supabase/client');
  Object.assign(supabase, {rpc});
  vi.stubGlobal('location',{hostname:'texascemeterybrokers.com', pathname:'/buy'});
  vi.stubGlobal('IntersectionObserver',class {
    constructor(private cb: (entries: {isIntersecting:boolean}[])=>void) {}
    observe(){this.cb([{isIntersecting:true}]);}
    disconnect(){}
  });
  try {
    render(await withRouter(<BuyerWizard />, '/buy'));
    const click = async (name:RegExp) => fireEvent.click(await screen.findByRole('button',{name}));
    await click(version==='3d'? /Choose this type/:/Burial Plot Traditional/);
    await click(/At-Need \(Now\)/);
    await click(/Greater Houston 3 cemeteries/);
    await click(/Any cemetery in Greater Houston/);
    if (version === 'classic') await click(/^Continue$/);
    fireEvent.change(await screen.findByRole('textbox',{name:'First name'}),{target:{value:'Test Buyer'}});
    fireEvent.change(screen.getByRole('textbox',{name:'Email'}),{target:{value:'test@example.invalid'}});
    insert.mockResolvedValueOnce({error:{message:'test failure'}});
    await click(/Get options/);
    await waitFor(()=>expect(insert).toHaveBeenCalledTimes(1));
    expect(rpc).toHaveBeenCalledTimes(2);
    await click(/Get options/);
    await waitFor(()=>expect(rpc).toHaveBeenCalledTimes(3));
    expect(insert.mock.calls[1]![0]).toMatchObject({property_type:expected,customer_kind:'buyer',source:'buy_property_wizard'});
    expect(rpc.mock.calls).toEqual(['view','answer','complete'].map(p_milestone=>['record_buyer_opening',{p_visitor:visitor,p_version:version,p_milestone}]));
  } finally {localStorage.clear();vi.unstubAllGlobals();}
},10000);


describe("Burial-and-funeral wording test", () => {
  it.each([
    ["A", /take care of the burial and the funeral together/, /Yes, burial and funeral together/, /Just the property/],
    ["B", /Is the funeral itself already taken care of/, /Not yet, include it with my property/, /Yes, it's already taken care of/],
    ["C", /Cover the funeral too and save approx\. \$4,000–\$12,000/, /Yes, show me my bundled savings/, /No thanks, just the property/],
  ])("version %s asks its own question and records the same answer for staff", async (version, title, yes, no) => {
    localStorage.setItem("tcb:buyer-bundle:v1", version);
    render(await withRouter(<BuyerWizard variant="embedded" />));
    fireEvent.click(screen.getByRole("button", { name: /Burial Plot Traditional/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Pre-Need \(Future\)/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Greater Houston/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Any cemetery/ }));
    expect(await screen.findByRole("heading", { name: title })).toBeTruthy();
    expect(await screen.findByRole("button", { name: no })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: yes }));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    fireEvent.change(await screen.findByLabelText(/First name/), { target: { value: "Ann" } });
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: "ann@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: /Get options/ }));
    await waitFor(() => expect(insert).toHaveBeenCalled());
    expect(insert.mock.calls[0]![0].details).toContain("Funeral insurance for the rest of the service: Yes, burial and funeral together");
  });
});
