import { useEffect, useMemo, useRef, useState } from "react";
import { Link, getRouteApi } from "@tanstack/react-router";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { MapCard, MapFaqs, MapNotice, SearchIcon, mapFaqJsonLd, type MapFaq } from "@/components/maps/MapFinderParts";
import { CEMETERY_MAPS, MAP_COUNT, MAPS_PATH, cemeteryMapBySlug, cemeteryMapMeta, mapTextHit, normMapText, type CemeteryMap } from "@/data/cemeteryMaps";
import { createMapView, type MapView } from "@/lib/sectionMapView";
import "@/styles/map-finder.css";

const route = getRouteApi("/cemetery-maps/$slug");
const SITE = "https://texascemeterybrokers.com";

const MapWorkspace = ({ c, section }: { c: CemeteryMap; section: string | undefined }) => {
  const navigate = route.useNavigate();
  const viewRef = useRef<HTMLDivElement>(null);
  const colRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const api = useRef<MapView | null>(null);
  const [state, setState] = useState<"loading" | "error" | "ready">("loading");
  const [dotted, setDotted] = useState(false);
  const [hot, setHot] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [attempt, setAttempt] = useState(0);

  const picked = c.items.find((i) => i.id === section);
  const sel = picked?.id ?? null;
  const selRef = useRef(sel);
  selRef.current = sel;

  const pick = (id: string | null) => void navigate({ search: id ? { section: id } : {}, replace: true, resetScroll: false });
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const view = createMapView(el, {
      onState: (s, d) => {
        setState(s);
        if (s === "ready") setDotted(!!d);
      },
      onHover: setHot,
      // Tapping the lit section again clears it.
      onPick: (id) => pickRef.current(selRef.current === id ? null : id),
    });
    api.current = view;
    void view.load(c.mapUrl);
    return () => {
      api.current = null;
      view.destroy();
    };
  }, [c.mapUrl, attempt]);

  useEffect(() => {
    if (state !== "ready") return;
    api.current?.select(sel);
    if (sel && !window.matchMedia("(max-width: 900px)").matches) {
      listRef.current?.querySelector(`button[data-id="${CSS.escape(sel)}"]`)?.scrollIntoView({ block: "nearest" });
    }
  }, [sel, state]);

  const k = normMapText(typed);
  const rows = useMemo(
    () => c.items.filter((i) => mapTextHit(i.key, i.tight, k)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    [c, k],
  );
  const choose = (id: string) => {
    pick(id);
    if (window.matchMedia("(max-width: 900px)").matches) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      colRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    }
  };
  const hover = (id: string, on: boolean) => {
    api.current?.hover(id, on);
    setHot(on ? id : null);
  };
  const hotName = hot ? c.items.find((i) => i.id === hot)?.name : undefined;

  return (
    <div className="work">
      <aside className="side" aria-label="Sections">
        <div className="side-h">
          <label htmlFor="map-section-search">Find a section at {c.name}</label>
          <div className="secfind">
            <SearchIcon size={18} />
            <input
              id="map-section-search"
              type="search"
              spellCheck={false}
              autoComplete="off"
              placeholder="Type a section name"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                const first = rows[0];
                if (e.key !== "Enter" || !first) return;
                e.preventDefault();
                e.currentTarget.blur();
                choose(first.id);
              }}
            />
          </div>
          <small>
            {k
              ? `${rows.length} of ${c.items.length} match. Press Enter to show the first.`
              : `${c.sections} sections${c.places ? ` and ${c.places} landmarks` : ""}, A to Z`}
          </small>
        </div>
        <ul className="list" ref={listRef}>
          {rows.length === 0 && <li className="none">No section called “{typed.trim()}” here. Check the spelling against the deed.</li>}
          {rows.map((i) => (
            <li key={i.id}>
              <button
                type="button"
                data-id={i.id}
                className={i.id === sel ? "on" : i.id === hot ? "hot" : undefined}
                onClick={() => choose(i.id)}
                onPointerEnter={(e) => {
                  if (e.pointerType !== "touch") hover(i.id, true);
                }}
                onPointerLeave={() => hover(i.id, false)}
              >
                {i.name}
                {!i.section && <small>Landmark</small>}
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <div className="mapcol" ref={colRef}>
        <div className="status" aria-live="polite">
          <span className="what">
            {picked ? (
              <>
                <i /> Showing {picked.section ? "section" : "landmark"} <b>{picked.name}</b>
              </>
            ) : hotName ? (
              <>
                Tap to select <b>{hotName}</b>
              </>
            ) : (
              `Whole map of ${c.name}. Pick a section from the list, or tap one on the map.`
            )}
          </span>
          {picked && (
            <>
              <button type="button" className="btn" onClick={() => api.current?.zoomToSelected()}>
                Zoom to it
              </button>
              <button type="button" className="btn" onClick={() => pick(null)}>
                Clear
              </button>
            </>
          )}
        </div>
        <div className="stage">
          <div ref={viewRef} className="view" role="application" aria-label="Cemetery map. Drag to move, use the buttons to zoom." />
          {state === "loading" && <div className="msg">Loading the map…</div>}
          {state === "error" && (
            <div className="msg">
              <span>The map did not load. Check your connection and try again.</span>
              <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </button>
            </div>
          )}
          <div className="tools">
            <button type="button" aria-label="Zoom in" onClick={() => api.current?.zoomIn()}>
              +
            </button>
            <button type="button" aria-label="Zoom out" onClick={() => api.current?.zoomOut()}>
              −
            </button>
            <button type="button" className="fit" aria-label="Show the whole map" onClick={() => api.current?.home()}>
              Whole map
            </button>
          </div>
        </div>
        <div className="key">
          <span>
            <i style={{ background: "#D2EAC8" }} />
            Section
          </span>
          <span>
            <i style={{ background: "#8D6E63" }} />
            Building
          </span>
          {dotted && (
            <span>
              <i style={{ height: 0, borderTop: "3px dotted #4E9A51", borderRadius: 0 }} />
              Approximate boundary
            </span>
          )}
          <span>Not to scale</span>
        </div>
      </div>
    </div>
  );
};

const CemeteryMapPage = () => {
  const { slug } = route.useParams();
  const { section } = route.useSearch();
  const c = cemeteryMapBySlug(slug);
  const meta = cemeteryMapMeta(slug);
  if (!c || !meta) return null;

  const faq: MapFaq[] = [
    [`How do I find a section at ${c.name}?`, "Type the section name in the Find a section box beside the map, or pick it from the list. The section is highlighted on the map, and Zoom to it takes you closer."],
    [`Can I download the ${c.name} map?`, `Yes. Download map (PDF) saves our redrawn map on one page. Official map opens the original published by ${c.credit}.`],
    [`Where is ${c.name}?`, `${c.name} is at ${c.address}. The Directions button opens the route to the cemetery.`],
    ["Is this the cemetery's official map?", `No. It is an independent guide redrawn from the map published by ${c.credit}, which owns the original. Texas Cemetery Brokers is not affiliated with the cemetery or its operator. The map is not to scale.`],
  ];
  const near = CEMETERY_MAPS.filter((o) => o.slug !== c.slug)
    .sort((a, b) => Number(b.city === c.city) - Number(a.city === c.city) || a.name.localeCompare(b.name))
    .slice(0, 4);
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Texas cemetery section maps", item: SITE + MAPS_PATH },
        { "@type": "ListItem", position: 2, name: `${c.name} map`, item: SITE + meta.path },
      ],
    },
    mapFaqJsonLd(faq),
  ];

  return (
    <div className="mapfinder min-h-screen">
      <Seo title={meta.title} preserveTitle description={meta.description} path={meta.path} jsonLd={jsonLd} />
      <Navbar forceScrolled />
      <main className="wrap">
        <div className="cem-top">
          <div>
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link to="/cemetery-maps">All cemeteries</Link>
              <span aria-hidden="true">›</span>
              <span>{c.city}</span>
              <span aria-hidden="true">›</span>
              <span>{c.name}</span>
            </nav>
            <h1>{c.name} map</h1>
            <p className="addr">
              {c.address} · {c.sections} sections
            </p>
          </div>
          <div className="acts">
            <a className="btn primary" href={c.pdf} download={`${c.slug}.pdf`}>
              <span>
                Download<span className="long"> map as</span> PDF
              </span>
            </a>
            <a className="btn" href={c.official} target="_blank" rel="noopener noreferrer">
              <span>
                Official map<span className="long"> ({c.credit.replace(/^the /, "")})</span> ↗
              </span>
            </a>
            <a className="btn" href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${c.name}, ${c.address}`)}`} target="_blank" rel="noopener noreferrer">
              Directions ↗
            </a>
          </div>
        </div>
        <MapWorkspace key={c.slug} c={c} section={section} />
        <p className="src">
          Map source: redrawn by Texas Cemetery Brokers from the cemetery map published by {c.credit}. The original map and the section names belong to
          their owner and may be protected by copyright. This is an independent guide. Texas Cemetery Brokers is not affiliated with {c.name} or{" "}
          {c.credit}, and this is not the official map. Use the Official map button to see the original, and confirm a location with the cemetery
          office before relying on it.
        </p>
        <MapFaqs heading={`Questions about the ${c.name} map`} items={faq} />
        <section className="block" aria-labelledby="more-maps-h">
          <div className="block-h">
            <h2 id="more-maps-h">More cemetery maps</h2>
            <Link to="/cemetery-maps">See all {MAP_COUNT}</Link>
          </div>
          <div className="more">
            {near.map((o) => (
              <MapCard key={o.slug} c={o} />
            ))}
          </div>
        </section>
      </main>
      <MapNotice />
      <Footer />
    </div>
  );
};

export default CemeteryMapPage;
