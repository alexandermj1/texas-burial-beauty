// Three wordings and layouts of the burial-and-funeral question, split evenly and
// remembered per browser. Independent of the Buy opening and regional layout tests.
export type BundleVersion = "A" | "B" | "C";
export type BundleTest = { version: BundleVersion; measured: boolean };
export type BundleAnswer = "yes" | "no";
const key = "tcb:buyer-bundle:v1";
let fallback: BundleVersion | undefined;

const valid = (v: string | null): v is BundleVersion => v === "A" || v === "B" || v === "C";

export const bundleTitles: Record<BundleVersion, string> = {
  A: "Would you like to take care of the burial and the funeral together?",
  B: "Is the funeral itself already taken care of?",
  C: "Cover the funeral too and save approx. $4,000–$12,000?",
};

// ?bundle=A, B or C previews a version without counting the visit.
export function bundleTest(preview: string | null): BundleTest {
  if (valid(preview)) return { version: preview, measured: false };
  if (typeof window === "undefined") return { version: "A", measured: false };
  const draw = (): BundleVersion => (["A", "B", "C"] as const)[Math.floor(Math.random() * 3)]!;
  let version: BundleVersion;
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

export function trackBundle(test: BundleTest, stage: "shown" | "answered" | "saved", answer?: BundleAnswer) {
  if (!test.measured) return;
  window.__lovableEvents?.track?.("project.buyer_bundle_question", { version: test.version, stage, ...(answer ? { answer } : {}) });
}
