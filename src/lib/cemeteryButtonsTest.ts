// Three wordings of the two main buttons on a standard cemetery page.
import { drawSplit, type Split } from "./splitTest";
export type CemeteryButtonsVersion = "A" | "B" | "C";
export type CemeteryButtonsTest = Split<CemeteryButtonsVersion>;
export const CEMETERY_BUTTONS_KEY = "tcb:cemetery-buttons:v1";

/** A: the original. B and C name what the visitor gets. None says what is or is not available. */
export const cemeteryButtons: Record<CemeteryButtonsVersion, { buy: [string, string]; sell: [string, string] }> = {
  A: { buy: ["I want to", "Buy a plot here"], sell: ["I want to", "Sell my plot here"] },
  B: { buy: ["Buying", "Get prices here"], sell: ["Selling", "What's my plot worth?"] },
  C: { buy: ["Buying", "Get plot options here"], sell: ["Selling", "Get my free valuation"] },
};

// ?buttons=A, B or C previews a wording without counting the visit.
export const cemeteryButtonsTest = (preview: string | null): CemeteryButtonsTest => drawSplit(CEMETERY_BUTTONS_KEY, ["A", "B", "C"], preview);

export function trackCemeteryButtons(test: CemeteryButtonsTest, stage: "shown" | "clicked", side?: "buy" | "sell") {
  if (test.measured) window.__lovableEvents?.track?.("project.cemetery_buttons_test", { version: test.version, stage, ...(side ? { side } : {}) });
}
