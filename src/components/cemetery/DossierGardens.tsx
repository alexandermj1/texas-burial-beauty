import { ArrowRight } from "lucide-react";
import { cemeteryGardens } from "@/data/cemeteryGardens";

const GROUPS = [
  { key: "gardens", label: "Named gardens" },
  { key: "sections", label: "Numbered sections" },
  { key: "veterans", label: "Veterans sections" },
  { key: "mausoleums", label: "Mausoleums, crypts and niches" },
] as const;

/** The gardens and sections we see most often at a cemetery, on the dark dossier page. Never worded as a complete list. */
const DossierGardens = ({ slug, cemeteryName }: { slug: string; cemeteryName: string }) => {
  const data = cemeteryGardens[slug];
  if (!data) return null;
  const groups = GROUPS.flatMap((g) => (data[g.key]?.length ? [{ ...g, names: data[g.key]! }] : []));
  const total = groups.reduce((n, g) => n + g.names.length, 0);
  if (!total) return null;

  return (
    <section id="gardens" aria-labelledby="gardens-title" className="scroll-mt-28 px-6 md:px-10 pt-16">
      <div className="overflow-hidden rounded-[20px] border border-[hsl(var(--gold)/0.3)] bg-[hsl(var(--ink-deep)/0.6)]">
        <div className="grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)]">
          <div className="border-b border-[hsl(var(--gold)/0.22)] p-7 md:p-10 lg:border-b-0 lg:border-r">
            <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-[hsl(var(--gold))]">Gardens &amp; sections</p>
            <h2 id="gardens-title" className="mt-4 font-display text-[clamp(1.8rem,2.8vw,2.5rem)] leading-tight text-[hsl(var(--parchment))]">
              Gardens we see most often at {cemeteryName}.
            </h2>
            <p className="mt-4 font-light leading-relaxed text-[hsl(var(--parchment)/0.8)]">
              These are the gardens, sections and mausoleums that come up most often in our work at {cemeteryName}. It
              is not the full list: we value and sell property throughout the grounds, and what is open changes from
              week to week. Tell us the garden you have in mind and we will check it for you.
            </p>
            <p className="mt-7 flex items-baseline gap-3">
              <b className="font-display text-5xl font-normal text-[hsl(var(--gold))]">{total}</b>
              <span className="text-[15px] text-[hsl(var(--parchment)/0.7)]">{total === 1 ? "area" : "areas"} we see often, among many more across the grounds</span>
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#buy" className="inline-flex items-center gap-2.5 rounded-[10px] bg-[hsl(var(--gold))] px-5 py-3 text-[15px] font-medium text-[hsl(var(--ink))] transition-colors hover:bg-[hsl(var(--parchment))]">
                Ask about a garden <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
              <a href="#valuation" className="inline-flex items-center rounded-[10px] border border-[hsl(var(--gold)/0.55)] px-5 py-3 text-[15px] text-[hsl(var(--parchment))] transition-colors hover:bg-[hsl(var(--gold)/0.14)]">
                Value a space I own
              </a>
            </div>
          </div>

          <div className="grid content-start gap-9 p-7 md:p-10">
            {groups.map((g) => (
              <div key={g.key}>
                <h3 className="flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.3em] text-[hsl(var(--gold))]">
                  {g.label}
                  <span aria-hidden className="h-px flex-1 bg-[hsl(var(--gold)/0.22)]" />
                  <span className="tracking-normal text-[hsl(var(--parchment)/0.5)]">{g.names.length}</span>
                </h3>
                <ul className="mt-4 grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
                  {g.names.map((n) => (
                    <li key={n} className="flex items-baseline gap-3 border-b border-[hsl(var(--gold)/0.12)] py-2.5">
                      <span aria-hidden className="h-1.5 w-1.5 shrink-0 -translate-y-0.5 rotate-45 bg-[hsl(var(--gold)/0.7)]" />
                      <span className="font-display text-[18px] leading-snug text-[hsl(var(--parchment))]">{n}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="text-sm leading-relaxed text-[hsl(var(--parchment)/0.6)]">
              Not on the list? We value and sell spaces in every part of {cemeteryName}, including gardens not named
              here. A name on this list is not a promise that a space is for sale there today.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default DossierGardens;
