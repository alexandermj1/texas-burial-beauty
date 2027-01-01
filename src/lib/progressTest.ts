// Three ways of telling a visitor how far through a form they are, shared by the sell and buy forms.
import { drawSplit, type Split } from "./splitTest";
export type ProgressVersion = "A" | "B" | "C";
export type ProgressTest = Split<ProgressVersion>;
export const PROGRESS_KEY = "tcb:form-progress:v1";

// ?progress=A, B or C previews a wording without counting the visit.
export const progressTest = (preview: string | null): ProgressTest => drawSplit(PROGRESS_KEY, ["A", "B", "C"], preview);

/** A: "01 of 06" (the original). B: "Step 1 of 6 · about a minute", then "Last step". C: a countdown, then "Last step". */
export function progressLabel(version: ProgressVersion, position: number, total: number, time = "about a minute"): string {
  if (version === "A") return `${String(position).padStart(2, "0")} of ${String(total).padStart(2, "0")}`;
  if (position >= total) return "Last step";
  if (version === "B") return position === 1 ? `Step 1 of ${total} · ${time}` : `Step ${position} of ${total}`;
  const left = total - position;
  return left === 1 ? "1 quick step left" : `${left} quick steps left`;
}

export function trackProgress(test: ProgressTest, form: "seller" | "buyer", stage: "started" | "saved") {
  if (test.measured) window.__lovableEvents?.track?.("project.form_progress_test", { version: test.version, form, stage });
}
