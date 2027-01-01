// Two independent tests on the buyer form's last screen: how we ask to reach the buyer, and its headline and button.
import { drawSplit, type Split } from "@/lib/splitTest";
export type LastStepVersion = "A" | "B" | "C";
export type Reach = "email" | "text" | "call";
export const CONTACT_KEY = "tcb:buyer-contact:v1";
export const LAST_STEP_KEY = "tcb:buyer-last-step:v1";

// ?contact=A, B or C and ?laststep=A, B or C preview a version without counting the visit.
/** A: email and optional phone side by side. B: tap Email, Text or Call. C: email with a "Text me the options too" tick-box. Email is always required. */
export const contactTest = (preview: string | null): Split<LastStepVersion> => drawSplit(CONTACT_KEY, ["A", "B", "C"], preview);
export const lastStepTest = (preview: string | null): Split<LastStepVersion> => drawSplit(LAST_STEP_KEY, ["A", "B", "C"], preview);

/** The one line staff read, whichever layout was shown; nothing is added when the buyer wants email only. */
export const reachLine = (reach: Reach): string | null =>
  reach === "text" ? "Preferred contact: Email and text message" : reach === "call" ? "Preferred contact: Email and phone call" : null;

/** Headline, button and the note under the button for the last screen. `where` is one cemetery's name, "your chosen cemeteries" or "". */
export function lastStepWording(version: LastStepVersion, where: string): { title: string; button: string; note: string } {
  if (version === "B") return { title: `Last step: where should we send your options${where ? ` for ${where}` : ""}?`, button: "Email me my options", note: "" };
  if (version === "C") return { title: `Get prices and plot options ${where ? `for ${where}` : "by email"}`, button: "Send me my options", note: "No obligation. We never share your details." };
  return { title: "We'll email you the best options within 20 minutes", button: "Get options", note: "" };
}

export function trackContact(test: Split<LastStepVersion>, stage: "shown" | "saved", reach?: Reach) {
  if (test.measured) window.__lovableEvents?.track?.("project.buyer_contact_test", { version: test.version, stage, ...(reach ? { reach } : {}) });
}
export function trackLastStep(test: Split<LastStepVersion>, stage: "shown" | "saved") {
  if (test.measured) window.__lovableEvents?.track?.("project.buyer_last_step_test", { version: test.version, stage });
}
