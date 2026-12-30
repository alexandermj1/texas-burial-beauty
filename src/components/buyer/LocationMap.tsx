import { useEffect, useRef } from "react";
import L from "@/lib/leaflet";
import "leaflet/dist/leaflet.css";

export type MapPoint = { name: string; lat: number; lng: number };

const pin = (chosen: boolean) => {
  const w = chosen ? 34 : 26;
  const h = chosen ? 44 : 34;
  return L.divIcon({
    className: "cemetery-map-marker",
    html: `<svg viewBox="0 0 34 44" width="${w}" height="${h}" aria-hidden="true"><path d="M17 43C17 43 32 27.2 32 16.5 32 8 25.3 1 17 1S2 8 2 16.5C2 27.2 17 43 17 43Z" style="fill:hsl(var(--${chosen ? "primary" : "accent"}))" stroke="#fff" stroke-width="2.2"/><circle cx="17" cy="16.5" r="5.2" fill="#fff" opacity=".95"/></svg>`,
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
    tooltipAnchor: [0, -h + 4],
  });
};

/** The buyer form's map of one area: tap a pin to choose or un-choose that cemetery. */
const LocationMap = ({ points, chosen, onToggle }: { points: MapPoint[]; chosen: string[]; onToggle: (name: string) => void }) => {
  const el = useRef<HTMLDivElement | null>(null);
  const markers = useRef<Record<string, L.Marker>>({});
  const toggle = useRef(onToggle);
  toggle.current = onToggle;

  // Drawn once; the form remounts the map when the buyer changes area.
  useEffect(() => {
    if (!el.current || !points.length) return;
    const map = L.map(el.current, { zoomControl: true, scrollWheelZoom: false });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);
    for (const p of points) {
      const marker = L.marker([p.lat, p.lng], { title: p.name, icon: pin(false), riseOnHover: true }).addTo(map);
      marker.bindTooltip(p.name, { direction: "top" });
      marker.on("click", () => toggle.current(p.name));
      markers.current[p.name] = marker;
    }
    if (points.length === 1) map.setView([points[0]!.lat, points[0]!.lng], 12);
    else {
      // Open on where most cemeteries are: a few far-off ones would otherwise squeeze every pin into the middle.
      const trim = points.length >= 10 ? Math.floor(points.length * 0.12) : 0;
      const span = (values: number[]): [number, number] => {
        const sorted = [...values].sort((x, y) => x - y);
        return [sorted[trim] ?? sorted[0]!, sorted[sorted.length - 1 - trim] ?? sorted[sorted.length - 1]!];
      };
      const [south, north] = span(points.map((p) => p.lat));
      const [west, east] = span(points.map((p) => p.lng));
      map.fitBounds(L.latLngBounds([south, west], [north, east]), { padding: [36, 36] });
    }
    return () => {
      map.remove();
      markers.current = {};
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    for (const [name, marker] of Object.entries(markers.current)) {
      const on = chosen.includes(name);
      marker.setIcon(pin(on));
      marker.setZIndexOffset(on ? 999 : 0);
    }
  }, [chosen]);

  return <div ref={el} role="application" aria-label="Map of cemeteries in this area" className="h-full w-full bg-muted" />;
};

export default LocationMap;
