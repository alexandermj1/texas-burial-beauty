// Two independent layout tests on the sell page: where the form sits on a phone, and when listing fees are shown.
import { drawSplit, type Split } from "@/lib/splitTest";
export type PageVersion = "A" | "B" | "C";
export type SellPageTestName = "phone_layout" | "fees";
export const PHONE_LAYOUT_KEY = "tcb:sell-phone-layout:v1";
export const FEES_KEY = "tcb:sell-fees:v1";
let shown: { test: SellPageTestName; split: Split<PageVersion> }[] = [];

// ?phonelayout=A, B or C and ?fees=A, B or C preview a version without counting the visit.
/** Phones only. A: the original order. B: the form directly under the headline. C: the original plus a bar pinned to the bottom. */
export const phoneLayoutTest = (preview: string | null): Split<PageVersion> => drawSplit(PHONE_LAYOUT_KEY, ["A", "B", "C"], preview);
/** A: the full packages on the page. B: the same, with a line by the form saying the valuation is free. C: one "from" line in place of the packages. */
export const feesTest = (preview: string | null): Split<PageVersion> => drawSplit(FEES_KEY, ["A", "B", "C"], preview);

const send = (test: SellPageTestName, split: Split<PageVersion>, stage: "shown" | "started" | "saved") => {
  if (split.measured) window.__lovableEvents?.track?.("project.sell_page_test", { test, version: split.version, stage });
};

/** The sell page calls this once a test's version is on screen. */
export function trackSellPageShown(test: SellPageTestName, split: Split<PageVersion>) {
  shown = [...shown.filter((s) => s.test !== test), { test, split }];
  send(test, split, "shown");
}
/** The seller form calls this when the visitor leaves its first screen and when a request is saved. */
export function trackSellPageForm(stage: "started" | "saved") {
  for (const s of shown) send(s.test, s.split, stage);
}
/** Leaving the sell page ends the visit's claim on a later form elsewhere. */
export function forgetSellPageTests() {
  shown = [];
}
