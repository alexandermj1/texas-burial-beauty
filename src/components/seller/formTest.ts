// Four orders and groupings of the seller valuation form, split evenly and remembered
// per browser. Every version collects the same answers into the same record fields.
export type SellerFormVersion = "A" | "B" | "C" | "D";
export type SellerFormTest = { version: SellerFormVersion; measured: boolean };
/** One screen of the form. The same key means the same question group whatever its position. */
export type SellerScreen = "name" | "contact" | "cemetery" | "kind" | "type" | "model" | "place" | "ownership" | "deed" | "finish";
const key = "tcb:seller-form:v1";
let fallback: SellerFormVersion | undefined;

const valid = (v: string | null): v is SellerFormVersion => v === "A" || v === "B" || v === "C" || v === "D";

/** A: who you are first (the original). B: the property first, one question a screen. C: the property first, in four screens. D: C opening on the 3D property chooser. */
export const sellerFormOrder: Record<SellerFormVersion, SellerScreen[]> = {
  A: ["name", "contact", "cemetery", "kind", "ownership", "deed"],
  B: ["type", "cemetery", "place", "ownership", "name", "contact", "deed"],
  C: ["type", "place", "ownership", "finish"],
  D: ["model", "place", "ownership", "finish"],
};

// ?sellform=A, B, C or D previews a version without counting the visit.
export function sellerFormTest(preview: string | null): SellerFormTest {
  if (valid(preview)) return { version: preview, measured: false };
  if (typeof window === "undefined") return { version: "A", measured: false };
  const draw = (): SellerFormVersion => (["A", "B", "C", "D"] as const)[Math.floor(Math.random() * 4)]!;
  let version: SellerFormVersion;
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

export function trackSellerForm(test: SellerFormTest, stage: "shown" | "started" | "screen" | "saved", extra: { screen?: SellerScreen; deed?: boolean } = {}) {
  if (!test.measured) return;
  window.__lovableEvents?.track?.("project.seller_form_test", { version: test.version, stage, ...extra });
}
