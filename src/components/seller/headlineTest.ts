// Five wordings of the sell page's main headline (run 2: "safe way" retired, two added), split evenly and remembered per browser.
// The server and crawlers always get A, the approved original; only the two headline lines change.
export type SellerHeadlineVersion = "A" | "B" | "D" | "E" | "F";
export type SellerHeadlineTest = { version: SellerHeadlineVersion; measured: boolean };
/** Two short lines each, with one emphasised word, so every wording fits the same masthead. */
export type SellerHeadline = { first: string; before: string; accent: string; after: string };
const key = "tcb:seller-headline:v2";
const RUN = 2;
const versions = ["A", "B", "D", "E", "F"] as const;
let fallback: SellerHeadlineVersion | undefined;
let shown: SellerHeadlineTest | undefined;

const valid = (v: string | null): v is SellerHeadlineVersion => !!v && (versions as readonly string[]).includes(v);

/** A: the original. B: leads with the valuation. D: leads with the work we take on. E: an invitation to act now. F: leads with the price. C ("the safe way") was retired by the owner and its letter is not reused. */
export const sellerHeadlines: Record<SellerHeadlineVersion, SellerHeadline> = {
  A: { first: "Sell your plot", before: "the ", accent: "right", after: " way." },
  B: { first: "What is your", before: "plot ", accent: "worth", after: "?" },
  D: { first: "Sell your plot.", before: "We do the ", accent: "rest", after: "." },
  E: { first: "Sell with us", before: "", accent: "today", after: "." },
  F: { first: "Get the most", before: "for your ", accent: "plot", after: "." },
};

// ?headline=A, B, D, E or F previews a wording without counting the visit.
export function sellerHeadlineTest(preview: string | null): SellerHeadlineTest {
  if (valid(preview)) return { version: preview, measured: false };
  if (typeof window === "undefined") return { version: "A", measured: false };
  const draw = (): SellerHeadlineVersion => versions[Math.floor(Math.random() * versions.length)]!;
  let version: SellerHeadlineVersion;
  try {
    const saved = localStorage.getItem(key);
    if (valid(saved)) version = saved;
    else {
      fallback ??= draw();
      localStorage.setItem(key, fallback);
      version = fallback;
    }
  } catch {
    // Private browsing: keep this draw for the current visit.
    fallback ??= draw();
    version = fallback;
  }
  const live = ["texascemeterybrokers.com", "www.texascemeterybrokers.com", "texas-burial-beauty.lovable.app"].includes(location.hostname);
  return { version, measured: live };
}

const send = (test: SellerHeadlineTest, stage: "shown" | "saved") => {
  if (test.measured) window.__lovableEvents?.track?.("project.seller_headline_test", { version: test.version, stage, run: RUN });
};

/** The sell page calls this once its headline is on screen. */
export function trackSellerHeadlineShown(test: SellerHeadlineTest) {
  shown = test;
  send(test, "shown");
}

/** The seller form calls this when a request is saved; it counts only if this visit saw the headline. */
export function trackSellerHeadlineSaved() {
  if (shown) send(shown, "saved");
}

/** Leaving the sell page ends the visit's claim on a later save elsewhere. */
export function forgetSellerHeadline() {
  shown = undefined;
}
