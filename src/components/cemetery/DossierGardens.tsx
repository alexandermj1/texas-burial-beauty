import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, Search, X } from "lucide-react";
import { gardenDirectory, gardenSearchKey, type GardenEntry, type GardenKind, type GardenTier } from "@/data/cemeteryGardens";
import { askAbout, type DossierAsk } from "@/lib/dossierAsk";

const KINDS: { key: GardenKind; label: string; short: string }[] = [
  { key: "gardens", label: "Named gardens", short: "Gardens" },
  { key: "sections", label: "Numbered sections", short: "Sections" },
  { key: "veterans", label: "Veterans sections", short: "Veterans" },
  { key: "mausoleums", label: "Mausoleums, crypts and niches", short: "Mausoleums" },
];

const TIERS: { key: GardenTier; label: string; note: string }[] = [
  { key: "high", label: "Highly likely", note: "Where owners ask us to sell most often." },
  { key: "likely", label: "Likely", note: "Where resale spaces come up from time to time." },
];

/** Long lists stay in the page for search engines; this only limits how much shows before "Show all". */
const FOLD_AFTER = 30;

const Mark = ({ tier }: { tier: GardenTier }) => (
  <span
    aria-hidden
    className={`inline-block h-2 w-2 shrink-0 rotate-45 border border-[hsl(var(--gold))] ${tier === "high" ? "bg-[hsl(var(--gold))]" : ""}`}
  />
);

interface Props {
  slug: string;
  cemeteryName: string;
  /** Property types from the cemetery's price table, used to offer only the kinds of space sold here. */
  propertyTypes?: string[];
}

/**
 * Searchable list of a cemetery's gardens and sections, each rated by how likely we are to find a resale
 * space there. Every name is in the server-rendered page. Never states what is for sale today.
 */
const DossierGardens = ({ slug, cemeteryName, propertyTypes = [] }: Props) => {
  const all = useMemo(() => gardenDirectory(slug), [slug]);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<GardenKind | "all">("all");
  const [open, setOpen] = useState(false);
  if (!all.length) return null;

  const key = gardenSearchKey(query);
  const shown = all.filter((e) => (kind === "all" || e.kind === kind) && (!key || gardenSearchKey(e.name).includes(key)));
  const kinds = KINDS.filter((k) => all.some((e) => e.kind === k.key));
  const high = all.filter((e) => e.tier === "high").length;
  const filtering = Boolean(key) || kind !== "all";

  const ask = (e: GardenEntry) =>
    askAbout({
      note: `I'm interested in ${e.name} at ${cemeteryName}.`,
      propertyType: e.kind !== "mausoleums" ? "plot" : /columbarium|urn|cremation|niche/i.test(e.name) ? "niche" : "crypt",
    });

  const has = (re: RegExp) => propertyTypes.some((t) => re.test(t));
  const requests: { label: string; ask: DossierAsk }[] = [
    { label: "Two plots side by side", ask: { note: "Two plots side by side.", quantity: "2", propertyType: "plot" } },
    { label: "A single space", ask: { note: "A single burial space.", quantity: "1", propertyType: "plot" } },
    { label: "A space near family", ask: { note: "A space near family already buried here. Their garden or section: ", propertyType: "plot" } },
    ...(has(/lawn crypt/i)
      ? [{ label: "A double-depth lawn crypt", ask: { note: "A double-depth lawn crypt.", propertyType: "plot" as const } }]
      : []),
    ...(has(/mausoleum/i) ? [{ label: "A mausoleum crypt", ask: { note: "A mausoleum crypt.", propertyType: "crypt" as const } }] : []),
    ...(has(/niche/i) ? [{ label: "A cremation niche", ask: { note: "A cremation niche.", propertyType: "niche" as const } }] : []),
  ];

  const chip = (active: boolean) =>
    `rounded-full border px-4 py-2 text-sm transition-colors ${
      active
        ? "border-[hsl(var(--gold))] bg-[hsl(var(--gold)/0.14)] text-[hsl(var(--parchment))]"
        : "border-[hsl(var(--gold)/0.25)] text-[hsl(var(--parchment)/0.75)] hover:border-[hsl(var(--gold)/0.6)]"
    }`;

  return (
    <section id="gardens" aria-labelledby="gardens-title" className="scroll-mt-28 px-6 md:px-10 pt-16">
      <div className="overflow-hidden rounded-[20px] border border-[hsl(var(--gold)/0.3)] bg-[hsl(var(--ink-deep)/0.6)]">
        <div className="grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)]">
          <div className="border-b border-[hsl(var(--gold)/0.22)] p-7 md:p-10 lg:border-b-0 lg:border-r">
            <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-[hsl(var(--gold))]">Gardens &amp; sections</p>
            <h2 id="gardens-title" className="mt-4 font-display text-[clamp(1.8rem,2.8vw,2.5rem)] leading-tight text-[hsl(var(--parchment))]">
              Gardens and sections at {cemeteryName}.
            </h2>
            <p className="mt-4 font-light leading-relaxed text-[hsl(var(--parchment)/0.8)]">
              Every space we sell at {cemeteryName} belongs to a private owner, not the cemetery, so what is open
              changes from week to week. Each area is marked by how likely we are to find you a space there. Choose
              one and we will check it for you.
            </p>

            <dl className="mt-7 border-t border-[hsl(var(--gold)/0.22)]">
              {TIERS.filter((t) => all.some((e) => e.tier === t.key)).map((t) => (
                <div key={t.key} className="flex items-baseline gap-4 border-b border-[hsl(var(--gold)/0.22)] py-4">
                  <span className="translate-y-[-1px]"><Mark tier={t.key} /></span>
                  <div>
                    <dt className="font-display text-xl text-[hsl(var(--parchment))]">{t.label}</dt>
                    <dd className="mt-0.5 text-[15px] text-[hsl(var(--parchment)/0.65)]">{t.note}</dd>
                  </div>
                </div>
              ))}
            </dl>

            <p className="mt-7 flex items-baseline gap-3">
              <b className="font-display text-5xl font-normal text-[hsl(var(--gold))]">{all.length}</b>
              <span className="text-[15px] text-[hsl(var(--parchment)/0.7)]">
                {all.length === 1 ? "area" : "areas"} listed{high && high < all.length ? `, ${high} of them highly likely` : ""}
              </span>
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

          <div className="grid content-start gap-8 p-7 md:p-10">
            {all.length > 8 && (
              <div className="grid gap-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[hsl(var(--gold))]" aria-hidden />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label={`Search gardens and sections at ${cemeteryName}`}
                    placeholder="Search a garden name or section number"
                    className="w-full rounded-[12px] border border-[hsl(var(--gold)/0.3)] bg-[hsl(var(--ink))] py-3.5 pl-11 pr-11 text-[hsl(var(--parchment))] placeholder:text-[hsl(var(--parchment)/0.4)] focus:border-[hsl(var(--gold))] focus:outline-hidden [&::-webkit-search-cancel-button]:hidden"
                  />
                  {query && (
                    <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[hsl(var(--parchment)/0.6)] hover:text-[hsl(var(--parchment))]">
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  )}
                </div>
                {kinds.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => setKind("all")} aria-pressed={kind === "all"} className={chip(kind === "all")}>All</button>
                    {kinds.map((k) => (
                      <button key={k.key} type="button" onClick={() => setKind(k.key)} aria-pressed={kind === k.key} className={chip(kind === k.key)}>
                        {k.short}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {TIERS.map((t) => {
              const inTier = shown.filter((e) => e.tier === t.key);
              if (!inTier.length) return null;
              const fold = t.key === "likely" && !filtering && !open && inTier.length > FOLD_AFTER;
              return (
                <div key={t.key}>
                  <h3 className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.3em] text-[hsl(var(--gold))]">
                    <Mark tier={t.key} />
                    {t.label}
                    <span aria-hidden className="h-px flex-1 bg-[hsl(var(--gold)/0.22)]" />
                    <span className="tracking-normal text-[hsl(var(--parchment)/0.5)]">{inTier.length}</span>
                  </h3>
                  <div className={`relative ${fold ? "max-h-[420px] overflow-hidden" : ""}`}>
                    {KINDS.map((k) => {
                      const names = inTier.filter((e) => e.kind === k.key);
                      if (!names.length) return null;
                      return (
                        <div key={k.key} className="mt-5">
                          {kinds.length > 1 && <h4 className="text-[13px] text-[hsl(var(--parchment)/0.55)]">{k.label}</h4>}
                          <ul className="mt-1 grid gap-x-8 sm:grid-cols-2 xl:grid-cols-3">
                            {names.map((e) => (
                              <li key={e.name} className="border-b border-[hsl(var(--gold)/0.12)]">
                                <button
                                  type="button"
                                  onClick={() => ask(e)}
                                  title={`Ask about ${e.name}`}
                                  className="group flex w-full items-baseline gap-3 py-2.5 text-left"
                                >
                                  <span className="-translate-y-0.5"><Mark tier={e.tier} /></span>
                                  <span
                                    className={`min-w-0 flex-1 font-display leading-snug transition-colors group-hover:text-[hsl(var(--gold))] ${
                                      e.tier === "high" ? "text-[18px] text-[hsl(var(--parchment))]" : "text-[16px] text-[hsl(var(--parchment)/0.82)]"
                                    }`}
                                  >
                                    {e.name}
                                  </span>
                                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 self-center text-[hsl(var(--gold)/0.45)] transition-colors group-hover:text-[hsl(var(--gold))]" aria-hidden />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                    {fold && <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-[hsl(var(--ink-deep))] to-transparent" />}
                  </div>
                  {fold && (
                    <button
                      type="button"
                      onClick={() => setOpen(true)}
                      className="mt-4 inline-flex items-center gap-2 rounded-full border border-[hsl(var(--gold)/0.45)] px-5 py-2.5 text-sm text-[hsl(var(--parchment))] transition-colors hover:bg-[hsl(var(--gold)/0.14)]"
                    >
                      Show all {inTier.length} <ChevronDown className="h-4 w-4 text-[hsl(var(--gold))]" aria-hidden />
                    </button>
                  )}
                </div>
              );
            })}

            {!shown.length && (
              <div className="rounded-[14px] border border-[hsl(var(--gold)/0.25)] p-6">
                <p className="font-display text-xl text-[hsl(var(--parchment))]">
                  {query.trim() ? `“${query.trim()}” is not on this list yet.` : "Nothing listed under this heading yet."}
                </p>
                <p className="mt-2 text-[15px] text-[hsl(var(--parchment)/0.7)]">
                  We sell spaces in every part of {cemeteryName}, including areas not named here.
                </p>
                <button
                  type="button"
                  onClick={() => askAbout({ note: query.trim() ? `I'm interested in ${query.trim()} at ${cemeteryName}.` : "" })}
                  className="mt-4 inline-flex items-center gap-2.5 rounded-[10px] bg-[hsl(var(--gold))] px-5 py-3 text-[15px] font-medium text-[hsl(var(--ink))] transition-colors hover:bg-[hsl(var(--parchment))]"
                >
                  {query.trim() ? `Ask us about ${query.trim()}` : "Ask us about it"} <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            )}

            <p className="text-sm leading-relaxed text-[hsl(var(--parchment)/0.6)]">
              Not on the list? We value and sell spaces in every part of {cemeteryName}, including gardens not named
              here. A rating is our best guide, not a promise that a space is for sale there today.
            </p>
          </div>
        </div>

        <div className="border-t border-[hsl(var(--gold)/0.22)] px-7 py-7 md:px-10">
          <h3 className="text-[11px] font-medium uppercase tracking-[0.3em] text-[hsl(var(--gold))]">What buyers ask us for here</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {requests.map((r) => (
              <button key={r.label} type="button" onClick={() => askAbout(r.ask)} className={chip(false)}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default DossierGardens;
