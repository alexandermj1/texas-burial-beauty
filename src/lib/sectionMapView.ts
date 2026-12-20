// Pan, zoom and highlight for one drawn cemetery map (an SVG placed inside `view`).
// Browser-only: create it from an effect, and call destroy() when the page leaves.

export type MapItem = {
  id: string;
  name: string;
  kind: "garden" | "place";
  bbox: [number, number, number, number];
  pin: [number, number];
  r: number;
};
type MapData = { svg: string; items: MapItem[]; W: number; H: number; minw: number; dotted: boolean };
type Box = { x: number; y: number; w: number; h: number };

export type MapViewEvents = {
  onState: (state: "loading" | "error" | "ready", dotted?: boolean) => void;
  onHover: (id: string | null) => void;
  onPick: (id: string) => void;
};

const cache = new Map<string, MapData>();

export function createMapView(view: HTMLElement, ev: MapViewEvents) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const narrow = () => window.matchMedia("(max-width: 900px)").matches;
  let map: MapData | null = null;
  let by: Record<string, MapItem> = {};
  let svg: SVGSVGElement | null = null;
  let vb: Box | null = null;
  let raf = 0;
  let token = 0;
  let sel: string | null = null;
  let moved = false;
  let pinch = 0;
  const pts = new Map<number, [number, number]>();
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  };

  const aspect = () => view.clientWidth / Math.max(1, view.clientHeight);
  const homeBox = (m: MapData): Box => {
    const a = aspect();
    const pad = 1.04;
    let w = m.W * pad;
    let h = w / a;
    if (h < m.H * pad) {
      h = m.H * pad;
      w = h * a;
    }
    return { x: (m.W - w) / 2, y: (m.H - h) / 2, w, h };
  };
  const clamp = (m: MapData, v: Box): Box => {
    const hm = homeBox(m);
    const w = Math.min(Math.max(v.w, m.minw), hm.w);
    const h = w / aspect();
    let cx = Math.min(Math.max(v.x + v.w / 2, 0), m.W);
    let cy = Math.min(Math.max(v.y + v.h / 2, 0), m.H);
    if (w >= hm.w - 1) {
      cx = m.W / 2;
      cy = m.H / 2;
    }
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  };
  const paint = (v: Box) => {
    if (!svg || !Number.isFinite(v.w + v.h + v.x + v.y) || v.w <= 0) return;
    vb = v;
    svg.setAttribute("viewBox", `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}`);
  };
  const fly = (to: Box, ms: number) => {
    if (!map) return;
    const target = clamp(map, to);
    cancelAnimationFrame(raf);
    const from = vb;
    if (!ms || reduce || !from) return paint(target);
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      paint({
        x: from.x + (target.x - from.x) * e,
        y: from.y + (target.y - from.y) * e,
        w: from.w + (target.w - from.w) * e,
        h: from.h + (target.h - from.h) * e,
      });
      if (k < 1) raf = requestAnimationFrame(step);
    };
    step(t0);
  };
  const zoomBy = (f: number, px: number | null, py: number | null, ms: number) => {
    if (!vb) return;
    const x = px ?? vb.x + vb.w / 2;
    const y = py ?? vb.y + vb.h / 2;
    fly({ x: x - (x - vb.x) * f, y: y - (y - vb.y) * f, w: vb.w * f, h: vb.h * f }, ms);
  };
  // A gentle zoom: the section plus plenty of its surroundings, never closer than a third of the map.
  const zoomTo = (it: MapItem) => {
    if (!map) return;
    const a = aspect();
    const [bx, byy, bw, bh] = it.bbox;
    const hm = homeBox(map);
    const w = Math.min(Math.max(bw * 3.2, bh * 3.2 * a, hm.w * 0.34), hm.w);
    fly({ x: bx + bw / 2 - w / 2, y: byy + bh / 2 - w / a / 2, w, h: w / a }, 900);
  };
  const inView = (it: MapItem) =>
    !!vb &&
    it.bbox[0] >= vb.x &&
    it.bbox[1] >= vb.y &&
    it.bbox[0] + it.bbox[2] <= vb.x + vb.w &&
    it.bbox[1] + it.bbox[3] <= vb.y + vb.h;
  const toMap = (cx: number, cy: number): [number, number] => {
    const r = view.getBoundingClientRect();
    const b = vb ?? { x: 0, y: 0, w: 1, h: 1 };
    return [b.x + ((cx - r.left) / r.width) * b.w, b.y + ((cy - r.top) / r.height) * b.h];
  };
  // On a phone a one-finger drag over the whole map scrolls the page; once zoomed in it moves the map.
  const touchMode = () => {
    view.style.touchAction = map && vb && narrow() && vb.w >= homeBox(map).w * 0.98 ? "pan-y" : "none";
  };
  const classes = (id: string, cls: string, on: boolean) => {
    if (!svg) return;
    const el = svg.getElementById(id);
    if (!el) return;
    el.classList.toggle(cls, on);
    svg.querySelectorAll(`text[data-s="${CSS.escape(id)}"]`).forEach((t) => t.classList.toggle(cls, on));
  };

  const onWheel = (e: WheelEvent) => {
    if (!vb || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    const [mx, my] = toMap(e.clientX, e.clientY);
    zoomBy(Math.exp(e.deltaY * 0.01), mx, my, 0);
  };
  const onDbl = (e: MouseEvent) => {
    if (!vb) return;
    const [mx, my] = toMap(e.clientX, e.clientY);
    zoomBy(1 / 1.6, mx, my, 350);
  };
  const onDown = (e: PointerEvent) => {
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) moved = false;
    pinch = 0;
  };
  const onMove = (e: PointerEvent) => {
    const prev = pts.get(e.pointerId);
    if (!prev || !vb || !map) return;
    const s = vb.w / view.getBoundingClientRect().width;
    if (pts.size === 1) {
      const dx = e.clientX - prev[0];
      const dy = e.clientY - prev[1];
      if (!moved && Math.hypot(dx, dy) < 6) return;
      moved = true;
      view.classList.add("drag");
      cancelAnimationFrame(raf);
      paint(clamp(map, { x: vb.x - dx * s, y: vb.y - dy * s, w: vb.w, h: vb.h }));
      pts.set(e.pointerId, [e.clientX, e.clientY]);
    } else if (pts.size === 2) {
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      const [a, b] = [...pts.values()];
      if (!a || !b) return;
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) {
        const [mx, my] = toMap((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        zoomBy(pinch / d, mx, my, 0);
      }
      pinch = d;
      moved = true;
    }
  };
  const onLift = (e: PointerEvent) => {
    pts.delete(e.pointerId);
    pinch = 0;
    if (!pts.size) view.classList.remove("drag");
  };
  const onViewUp = () => later(touchMode, 0);

  view.addEventListener("wheel", onWheel, { passive: false });
  view.addEventListener("dblclick", onDbl);
  view.addEventListener("pointerdown", onDown);
  view.addEventListener("pointerup", onViewUp);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onLift);
  window.addEventListener("pointercancel", onLift);
  const ro = new ResizeObserver(() => {
    if (!map || !vb || view.clientWidth <= 0 || view.clientHeight <= 0) return;
    const hm = homeBox(map);
    paint(clamp(map, vb.w >= hm.w * 0.9 ? hm : { x: vb.x, y: vb.y + vb.h / 2 - vb.w / aspect() / 2, w: vb.w, h: vb.w / aspect() }));
  });
  ro.observe(view);

  const select = (wanted: string | null) => {
    if (!map || !svg) return;
    const id = wanted && by[wanted] ? wanted : null;
    if (sel) classes(sel, "sel", false);
    sel = id;
    svg.classList.toggle("has-sel", !!id);
    const ring = svg.getElementById("ring") as SVGGraphicsElement | null;
    const out = svg.getElementById("selout");
    if (ring) ring.classList.remove("go");
    const shape = id ? svg.getElementById(id) : null;
    if (out) out.setAttribute("d", shape && shape.classList.contains("sec") ? (shape.getAttribute("d") ?? "") : "");
    touchMode();
    const it = id ? by[id] : undefined;
    if (!id || !it) return;
    classes(id, "sel", true);
    if (ring) {
      ring.setAttribute("cx", String(it.pin[0]));
      ring.setAttribute("cy", String(it.pin[1]));
      ring.setAttribute("r", String(Math.max(it.r, homeBox(map).w * 0.03)));
      void ring.getBBox();
      ring.classList.add("go");
    }
    // Never jump in: show the whole map with the section lit.
    if (!inView(it)) fly(homeBox(map), 600);
  };

  const load = async (url: string) => {
    const mine = ++token;
    cancelAnimationFrame(raf);
    map = null;
    svg = null;
    vb = null;
    sel = null;
    by = {};
    view.innerHTML = "";
    ev.onState("loading");
    let data = cache.get(url);
    try {
      if (!data) {
        const r = await fetch(url);
        if (!r.ok) throw new Error(String(r.status));
        data = (await r.json()) as MapData;
        cache.set(url, data);
      }
    } catch {
      if (mine === token) ev.onState("error");
      return;
    }
    if (mine !== token) return;
    map = data;
    by = Object.fromEntries(data.items.map((i) => [i.id, i]));
    view.innerHTML = data.svg;
    svg = view.querySelector("svg");
    if (!svg) {
      ev.onState("error");
      return;
    }
    svg.removeAttribute("role");
    svg.removeAttribute("id");
    paint(homeBox(data));
    const drawn = svg;
    data.items.forEach((it) => {
      const el = drawn.getElementById(it.id);
      if (!el) return;
      el.addEventListener("pointerenter", (e) => {
        if ((e as PointerEvent).pointerType !== "touch") ev.onHover(it.id);
      });
      el.addEventListener("pointerleave", () => ev.onHover(null));
      el.addEventListener("focus", () => ev.onHover(it.id));
      el.addEventListener("blur", () => ev.onHover(null));
      el.addEventListener("click", () => {
        if (!moved) ev.onPick(it.id);
      });
      el.addEventListener("keydown", (e) => {
        const k = (e as KeyboardEvent).key;
        if (k === "Enter" || k === " ") {
          e.preventDefault();
          ev.onPick(it.id);
        }
      });
    });
    ev.onState("ready", data.dotted);
  };

  return {
    load,
    select,
    hover: (id: string, on: boolean) => classes(id, "hov", on),
    zoomIn: () => {
      zoomBy(1 / 1.5, null, null, 350);
      later(touchMode, 950);
    },
    zoomOut: () => {
      zoomBy(1.5, null, null, 350);
      later(touchMode, 950);
    },
    home: () => {
      if (map) fly(homeBox(map), 600);
      later(touchMode, 950);
    },
    zoomToSelected: () => {
      const it = sel ? by[sel] : undefined;
      if (it) zoomTo(it);
      later(touchMode, 950);
    },
    destroy: () => {
      token++;
      cancelAnimationFrame(raf);
      timers.forEach((t) => window.clearTimeout(t));
      ro.disconnect();
      view.removeEventListener("wheel", onWheel);
      view.removeEventListener("dblclick", onDbl);
      view.removeEventListener("pointerdown", onDown);
      view.removeEventListener("pointerup", onViewUp);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onLift);
      window.removeEventListener("pointercancel", onLift);
      view.innerHTML = "";
    },
  };
}

export type MapView = ReturnType<typeof createMapView>;
