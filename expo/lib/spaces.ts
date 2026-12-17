import { useState } from "react";

import { andList } from "@/lib/format";
import type { Listing } from "@/lib/store";

export type SpaceChoice = {
  /** How many spaces are chosen. */
  n: number;
  /** True when the listing names each space, so exact spaces are chosen rather than a count. */
  named: boolean;
  picked: number[];
  /** The chosen spaces by name; empty when the listing does not name them. */
  labels: string[];
  toggle: (index: number) => void;
  setCount: (n: number) => void;
  all: () => void;
  /** "Spaces 3F and 3G", or "2 spaces" when they are not named. */
  phrase: string;
  params: { spaces: string; picked: string };
};

/** Which spaces of a listing a buyer is taking. It starts on the whole listing; a screen can be opened on a choice made earlier. */
export function useSpaceChoice(l: Listing | undefined, start?: { spaces?: string | undefined; picked?: string | undefined }): SpaceChoice {
  const names = l?.spaceLabels ?? [];
  const max = l?.spaces ?? 1;
  const named = max > 1 && names.length === max;
  const [chosen, setChosen] = useState<number[] | null>(() => (start?.picked ? start.picked.split(",").map(Number).filter(i => Number.isInteger(i) && i >= 0) : null));
  const [count, setCount] = useState<number | null>(() => Number(start?.spaces) || null);
  const wanted = Math.min(max, Math.max(1, count ?? max));
  // Opened for "two of the four" before anyone said which two: nothing is chosen yet.
  const picked = named ? (chosen ?? (wanted < max ? [] : names.map((_, i) => i))).filter(i => i < max).sort((a, b) => a - b) : [];
  const n = named ? picked.length : wanted;
  const labels = named ? picked.map(i => names[i]!) : n === max ? names : [];
  return {
    n, named, picked, labels,
    toggle: i => setChosen(picked.includes(i) ? picked.filter(x => x !== i) : [...picked, i]),
    setCount: v => setCount(v),
    all: () => setChosen(names.map((_, i) => i)),
    phrase: labels.length ? `Space${labels.length > 1 ? "s" : ""} ${andList(labels)}` : `${n} ${n === 1 ? "space" : "spaces"}`,
    params: { spaces: String(n), picked: picked.join(",") },
  };
}

/** Buyer total for the chosen spaces, transfer fee included once; null while nothing is chosen. */
export const totalFor = (l: Listing, n: number) => (n < 1 ? null : l.totals[n - 1] ?? l.perSpace * n);
