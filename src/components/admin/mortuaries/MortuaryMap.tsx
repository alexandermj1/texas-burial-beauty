// Map for the admin Mortuaries tab — the homepage cemetery map's look, with pins coloured by how each conversation went.
import { useEffect, useRef, useState } from "react";
import L from "@/lib/leaflet";
import "leaflet/dist/leaflet.css";
import { Maximize2 } from "lucide-react";
import type { Tone } from "@/lib/mortuaryOutreach";

export interface MapItem { id: string; name: string; city: string | null; latitude: number; longitude: number; tone: Tone }

const fill: Record<Tone, string> = {
  partner: "hsl(var(--accent))",
  positive: "hsl(var(--primary))",
  negative: "hsl(var(--destructive))",
  neutral: "hsl(var(--muted-foreground))",
  none: "hsl(var(--card))",
};

const pin = (tone: Tone, active = false) => {
  const w = active ? 40 : tone === "none" ? 20 : 30;
  const h = Math.round(w * 1.3);
  const hollow = tone === "none";
  return L.divIcon({
    className: "mortuary-map-marker",
    html: `<svg viewBox="0 0 34 44" width="${w}" height="${h}" aria-hidden="true" style="filter:drop-shadow(0 2px 3px hsl(var(--foreground)/.22))"><path d="M17 43C17 43 32 27.2 32 16.5 32 8 25.3 1 17 1S2 8 2 16.5C2 27.2 17 43 17 43Z" fill="${fill[tone]}" stroke="${hollow ? "hsl(var(--muted-foreground))" : "hsl(var(--card))"}" stroke-width="${hollow ? 2.6 : 2.2}"/><circle cx="17" cy="16.5" r="5.2" fill="${hollow ? "hsl(var(--muted-foreground))" : "hsl(var(--card))"}" opacity="${hollow ? 0.55 : 0.95}"/></svg>`,
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
    tooltipAnchor: [0, -h + 4],
  });
};

interface Props { items: MapItem[]; activeId: string | null; onSelect: (id: string) => void; label: string; view?: [number, number, number] }

export default function MortuaryMap({ items, activeId, onSelect, label, view = [31.3, -99.2, 6] }: Props) {
  const el = useRef<HTMLDivElement | null>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const markers = useRef<Record<string, { marker: L.Marker; tone: Tone }>>({});
  const lastActive = useRef<string | null>(null);
  const select = useRef(onSelect);
  select.current = onSelect;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!el.current || map.current) return;
    try {
      const m = L.map(el.current, { center: [view[0], view[1]], zoom: view[2], zoomControl: true, scrollWheelZoom: false });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19,
      }).addTo(m);
      layer.current = L.layerGroup().addTo(m);
      map.current = m;
    } catch { setFailed(true); }
    return () => { map.current?.remove(); map.current = null; };
  }, []);

  const fit = () => {
    const m = map.current;
    if (!m || !items.length) return;
    if (items.length === 1) m.setView([items[0]!.latitude, items[0]!.longitude], 14);
    else m.fitBounds(L.latLngBounds(items.map((i) => [i.latitude, i.longitude] as [number, number])), { padding: [48, 48] });
  };

  // Redraw pins whenever the visible set (or a colour) changes; refit only when the set of places changes.
  const setKey = items.map((i) => i.id).join(",");
  const toneKey = items.map((i) => i.tone[0]).join("");
  useEffect(() => {
    if (!map.current || !layer.current) return;
    layer.current.clearLayers();
    markers.current = {};
    for (const i of items) {
      const on = i.id === activeId;
      const marker = L.marker([i.latitude, i.longitude], {
        icon: pin(i.tone, on), title: i.name, riseOnHover: true,
        zIndexOffset: on ? 2000 : i.tone === "none" ? 0 : 1000,
      }).bindTooltip(`${i.name}${i.city ? ` · ${i.city}` : ""}`, { direction: "top" });
      marker.on("click", () => select.current(i.id));
      marker.addTo(layer.current);
      markers.current[i.id] = { marker, tone: i.tone };
    }
    lastActive.current = activeId;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setKey, toneKey]);
  useEffect(() => { fit(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [setKey]);

  useEffect(() => {
    const prev = lastActive.current && markers.current[lastActive.current];
    if (prev) { prev.marker.setIcon(pin(prev.tone)); prev.marker.setZIndexOffset(prev.tone === "none" ? 0 : 1000); }
    const now = activeId ? markers.current[activeId] : null;
    if (now && map.current) {
      now.marker.setIcon(pin(now.tone, true));
      now.marker.setZIndexOffset(2000);
      map.current.setView(now.marker.getLatLng(), Math.max(map.current.getZoom(), 12), { animate: true });
    }
    lastActive.current = activeId;
  }, [activeId]);

  return (
    <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card shadow-soft">
      <div ref={el} className="h-[22rem] w-full bg-muted sm:h-[30rem] lg:h-[46rem]" />
      {failed && <div className="absolute inset-0 grid place-items-center bg-muted px-8 text-center text-sm text-muted-foreground">Map unavailable right now — the list alongside still works.</div>}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[500] flex items-start justify-between gap-2 p-3 sm:p-4">
        <span className="rounded-full border border-border/60 bg-background/90 px-3.5 py-2 text-[11px] uppercase tracking-[0.2em] text-foreground/70 shadow-xs backdrop-blur">
          {items.length} {items.length === 1 ? "mortuary" : "mortuaries"}<span className="hidden sm:inline"> · {label}</span>
        </span>
        <button type="button" onClick={fit} aria-label="Reset view" className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/90 px-3.5 py-2 text-xs font-medium text-foreground/80 shadow-xs backdrop-blur transition-colors hover:text-primary">
          <Maximize2 className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Reset view</span>
        </button>
      </div>
      <ul className="pointer-events-none absolute bottom-3 left-3 z-[500] m-0 flex list-none flex-wrap gap-x-4 gap-y-1 rounded-2xl border border-border/60 bg-background/90 px-4 py-2 text-[11px] text-foreground/80 shadow-xs backdrop-blur sm:bottom-4 sm:left-4 sm:rounded-full mr-3">
        <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-accent" />Working with</li>
        <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-primary" />Positive</li>
        <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-muted-foreground" />Neutral</li>
        <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-destructive" />Negative</li>
        <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-muted-foreground bg-card" />Not spoken yet</li>
      </ul>
    </div>
  );
}
