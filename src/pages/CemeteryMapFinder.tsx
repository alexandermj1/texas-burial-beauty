import { useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { MapCard, MapFaqs, MapNotice, SearchIcon, mapFaqJsonLd, type MapFaq } from "@/components/maps/MapFinderParts";
import { CEMETERY_MAPS, MAPS_PATH, MAP_COUNT, MAP_HERO, MAP_SECTION_COUNT, mapTextHit, normMapText } from "@/data/cemeteryMaps";
import { STATIC_ROUTES } from "@/lib/routeMeta";
import "@/styles/map-finder.css";

const SITE = "https://texascemeterybrokers.com";

const FAQ: MapFaq[] = [
  ["How do I find a section in a cemetery?", "Choose the cemetery, then type the section name in the Find a section box beside the map, or pick it from the list. The section is highlighted on the map."],
  ["Can I download a map?", "Yes. Every cemetery page has an Open map as PDF button that shows our redrawn map in your browser, where you can save or print it, with a list of its sections, and a link to the official map from the cemetery's operator."],
  ["Which cemeteries are covered?", `There are ${MAP_COUNT} Texas cemeteries so far, with ${MAP_SECTION_COUNT} named sections between them.`],
  ["Who owns these maps?", "Each map is redrawn from the map published by the cemetery's operator, named under the map. The original maps and section names belong to those owners and may be protected by copyright. Texas Cemetery Brokers is independent and is not affiliated with the cemeteries or their operators."],
];

// Cities with more than one mapped cemetery become filter chips, busiest first.
const CITIES = (() => {
  const count = new Map<string, number>();
  CEMETERY_MAPS.forEach((c) => count.set(c.city, (count.get(c.city) ?? 0) + 1));
  return [...count.entries()]
    .filter(([, n]) => n > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([city]) => city);
})();

const JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Texas cemetery section maps",
    numberOfItems: MAP_COUNT,
    itemListElement: CEMETERY_MAPS.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE}${MAPS_PATH}/${c.slug}`,
      name: `${c.name} section map, ${c.city}, TX`,
    })),
  },
  mapFaqJsonLd(FAQ),
];

const CemeteryMapFinder = () => {
  const meta = STATIC_ROUTES.find((r) => r.path === MAPS_PATH);
  const navigate = useNavigate();
  const [typed, setTyped] = useState("");
  const [city, setCity] = useState("");
  const k = normMapText(typed);
  const shown = useMemo(() => CEMETERY_MAPS.filter((c) => mapTextHit(c.key, null, k) && (!city || c.city === city)), [k, city]);
  const sections = useMemo(() => {
    if (k.length < 3) return [];
    const tight = k.replace(/ /g, "");
    return CEMETERY_MAPS.flatMap((c) => c.items.filter((i) => i.key.includes(k) || i.tight.includes(tight)).map((i) => ({ c, i })));
  }, [k]);
  const said = typed.trim();
  const heading =
    k || city
      ? `${shown.length} ${shown.length === 1 ? "cemetery" : "cemeteries"}${k ? ` matching “${said}”` : ` in ${city}`}`
      : "Step 1: choose a cemetery";

  return (
    <div className="min-h-screen bg-background">
      <Seo title={meta?.title ?? "Texas Cemetery Section Maps"} description={meta?.description ?? ""} path={MAPS_PATH} jsonLd={JSON_LD} />
      <Navbar />
      <div className="mapfinder">
      <div className="hero">
        <img src={MAP_HERO} alt="" width={2200} height={1036} fetchPriority="high" decoding="async" />
        <div className="wrap">
          <h1>Texas cemetery section maps</h1>
          <p>Choose a cemetery to see its map, download it, or find a section by name.</p>
          <form
            className="cemsearch"
            role="search"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              const first = shown[0];
              if (first) void navigate({ to: "/cemetery-maps/$slug", params: { slug: first.slug } });
            }}
          >
            <SearchIcon />
            <label className="vh" htmlFor="map-cemetery-search">
              Search a cemetery or city
            </label>
            <input id="map-cemetery-search" type="search" spellCheck={false} placeholder="Search a cemetery or city" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </form>
        </div>
      </div>
      <main className="wrap">
        <div className="home-h">
          <h2 aria-live="polite">{heading}</h2>
          <div className="chips" role="group" aria-label="Filter by city">
            {["", ...CITIES].map((name) => (
              <button key={name} type="button" aria-pressed={city === name} onClick={() => setCity(name)}>
                {name || "All"}
              </button>
            ))}
          </div>
        </div>
        <div className="grid">
          {shown.map((c, i) => (
            <MapCard key={c.slug} c={c} eager={i < 5} />
          ))}
        </div>
        {shown.length === 0 && (
          <p className="nores">
            No cemetery or city called “{said}”.{" "}
            {sections.length ? "These sections match:" : `Check the spelling, or clear the search to see all ${MAP_COUNT}.`}
          </p>
        )}
        {sections.length > 0 && (
          <div className="secmatch">
            <h3>Sections called “{said}”</h3>
            {sections.slice(0, 14).map(({ c, i }) => (
              <Link key={`${c.slug}-${i.id}`} to="/cemetery-maps/$slug" params={{ slug: c.slug }} search={{ section: i.id }}>
                <span>{i.name}</span>
                <span>
                  {c.name}, {c.city}
                </span>
              </Link>
            ))}
            {sections.length > 14 && <p className="nores">{sections.length - 14} more. Choose the cemetery first to narrow it down.</p>}
          </div>
        )}
        <section className="block" aria-labelledby="map-pdf-h">
          <div className="block-h">
            <h2 id="map-pdf-h">Printable PDF maps</h2>
          </div>
          <p className="pdf-lead">Each PDF has the map on the first page and a list of every section on the second.</p>
          <ul className="pdfs">
            {CEMETERY_MAPS.map((c) => (
              <li key={c.slug}>
                <a href={c.pdf} target="_blank" rel="noopener">
                  {c.name} section map (PDF)
                  <span>{c.city}, TX</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <MapFaqs heading="Questions about these maps" items={FAQ} />
      </main>
      <MapNotice />
      </div>
      <Footer />
    </div>
  );
};

export default CemeteryMapFinder;
