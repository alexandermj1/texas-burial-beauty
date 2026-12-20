import { createElement, useEffect, useMemo, useRef } from "react";

import { MAP_PAPER, readMapMessage, type SectionMapData, sectionMapPage } from "@/lib/sectionMap";

export const sectionMapAvailable = true;
export type SectionMapHandle = { whole: () => void };

/** Quick view: the same drawn map, inside the app's own screen. */
export function SectionMapView({ data, selected, live, onPick, handle }: { data: SectionMapData; selected?: string | null; live?: boolean; onPick?: (id: string | null, name?: string) => void; handle?: { current: SectionMapHandle | null } }) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const picked = useRef(onPick);
  picked.current = onPick;
  const html = useMemo(() => sectionMapPage(data, { selected: selected ?? null, live: !!live, paper: MAP_PAPER }), [data, selected, live]);
  if (handle) handle.current = { whole: () => frame.current?.contentWindow?.postMessage(JSON.stringify({ whole: true }), "*") };
  useEffect(() => {
    const hear = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      const m = readMapMessage(e.data);
      if (m) picked.current?.(m.pick, m.name);
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, []);
  return createElement("iframe", { ref: frame, srcDoc: html, title: "Cemetery section map", sandbox: "allow-scripts", style: { flex: 1, width: "100%", height: "100%", border: 0, display: "block", backgroundColor: MAP_PAPER, pointerEvents: live ? "auto" : "none" } });
}
