import { Link } from "@tanstack/react-router";
import type { CemeteryMap } from "@/data/cemeteryMaps";
import { MAP_COUNT, MAP_SECTION_COUNT } from "@/data/cemeteryMaps";

export const SearchIcon = ({ size = 20 }: { size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <circle cx="7" cy="7" r="4.6" />
    <path d="M10.6 10.6 14 14" />
  </svg>
);

export const MapCard = ({ c, eager = false }: { c: CemeteryMap; eager?: boolean }) => (
  <Link className="card" to="/cemetery-maps/$slug" params={{ slug: c.slug }}>
    <img src={c.thumb} alt={`Section map of ${c.name}, ${c.city}, Texas`} width={480} height={300} loading={eager ? "eager" : "lazy"} />
    <span className="card-t">
      <strong>{c.name}</strong>
      <span>
        {c.city} · {c.sections} sections
      </span>
      <em>View map</em>
    </span>
  </Link>
);

export type MapFaq = [question: string, answer: string];

export const MapFaqs = ({ heading, items }: { heading: string; items: MapFaq[] }) => (
  <section className="block" aria-labelledby="map-faq-h">
    <div className="block-h">
      <h2 id="map-faq-h">{heading}</h2>
    </div>
    <div className="faq">
      {items.map(([q, a]) => (
        <div key={q}>
          <h3>{q}</h3>
          <p>{a}</p>
        </div>
      ))}
    </div>
  </section>
);

export const mapFaqJsonLd = (items: MapFaq[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});

export const MapNotice = () => (
  <div className="notice">
    <div className="wrap">
      <p>
        Maps are redrawn from the map each cemetery's operator publishes and are not to scale. The original maps, cemetery names and section names
        belong to their owners and may be protected by copyright or trademark; each map page names its source and links to the official map. Texas
        Cemetery Brokers is an independent broker and is not affiliated with, endorsed by or sponsored by any cemetery or operator shown here. These
        are not official maps. Confirm any location with the cemetery office.
      </p>
      <p>
        {MAP_COUNT} cemeteries · {MAP_SECTION_COUNT} sections
      </p>
    </div>
  </div>
);
