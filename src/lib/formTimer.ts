import { useMemo, useRef } from "react";

/** Longest time worth recording: someone who left the tab open overnight is not "filling in". */
const MAX_SECONDS = 6 * 60 * 60;

/** Seconds between two moments, or null when the form was never touched. */
export function secondsBetween(startedAt: number | null, now: number): number | null {
  if (startedAt === null) return null;
  const s = Math.round((now - startedAt) / 1000);
  if (!Number.isFinite(s) || s < 0) return null;
  return Math.min(s, MAX_SECONDS);
}

/**
 * Times how long a visitor takes over a form, from the first click, tap or
 * keystroke inside it until it is sent. Spread `bind` on the form's outer element.
 */
export function useFormTimer() {
  const startedAt = useRef<number | null>(null);
  return useMemo(() => {
    const start = () => { if (startedAt.current === null) startedAt.current = Date.now(); };
    return {
      bind: { onPointerDownCapture: start, onKeyDownCapture: start, onFocusCapture: start },
      seconds: () => secondsBetween(startedAt.current, Date.now()),
    };
  }, []);
}

/** The page a form was sent from: its path only, never the query string. */
export function formPage(): string | null {
  if (typeof window === "undefined") return null;
  return window.location.pathname.slice(0, 300) || "/";
}
