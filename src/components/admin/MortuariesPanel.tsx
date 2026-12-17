// Mortuaries tab: a map of every Texas funeral home we track, by metro area, coloured by how
// each conversation went, with a clean profile per mortuary. Rules come from src/lib/mortuaryOutreach.
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Loader2, Plus, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { MORTUARY_BRANDS, TONE_ORDER, groupNames, groupSiblings, lastVisitByMortuary, mortuaryVisitUrl, outreachTone, sortForOutreach, type MortuaryBrand, type Tone } from "@/lib/mortuaryOutreach";
import MortuaryMap, { type MapItem } from "./mortuaries/MortuaryMap";
import MortuaryDetail, { niceDate, toneDot } from "./mortuaries/MortuaryDetail";

type Row = Record<string, any>;
const db = (t: string) => supabase.from(t as any) as any;
const FILTERS: { key: string; label: string; test: (t: Tone) => boolean }[] = [
  { key: "all", label: "All", test: () => true },
  { key: "spoken", label: "Spoken to", test: (t) => t !== "none" },
  { key: "partner", label: "Working with", test: (t) => t === "partner" },
  { key: "positive", label: "Positive", test: (t) => t === "positive" },
  { key: "neutral", label: "Neutral", test: (t) => t === "neutral" },
  { key: "negative", label: "Negative", test: (t) => t === "negative" },
];
const chip = (on: boolean) => `shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border/70 bg-card text-foreground/70 hover:border-primary/50"}`;
const field = "w-full rounded-xl bg-muted/60 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30";

/** The list can exceed one page of results, so read it in pages. */
async function allMortuaries(brand: MortuaryBrand): Promise<Row[]> {
  const out: Row[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db("mortuaries").select("*").eq("brand", brand).is("deleted_at", null).order("name").order("id").range(from, from + 999);
    if (error) { toast({ title: "Could not load mortuaries", description: error.message, variant: "destructive" }); break; }
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export default function MortuariesPanel({ brand = "texas" }: { brand?: MortuaryBrand }) {
  const B = MORTUARY_BRANDS[brand];
  const ALL = B.all;
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [visits, setVisits] = useState<Row[]>([]);
  const [contacts, setContacts] = useState<Row[]>([]);
  const [photos, setPhotos] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [metro, setMetro] = useState<string>(B.metros[0]!);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<Row>({ name: "", address: "", city: "", zip: "", phone: "" });
  const panel = useRef<HTMLDivElement | null>(null);

  const load = async () => {
    const [m, v, c, p] = await Promise.all([
      allMortuaries(brand),
      db("mortuary_visits").select("*").is("deleted_at", null).order("visited_on", { ascending: false }),
      db("mortuary_contacts").select("*").is("deleted_at", null).order("created_at"),
      db("mortuary_photos").select("*").is("deleted_at", null).order("created_at"),
    ]);
    setRows(m); setVisits(v.data ?? []); setContacts(c.data ?? []); setPhotos(p.data ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const lastVisit = useMemo(() => lastVisitByMortuary(visits as any), [visits]);
  const inMetro = useMemo(() => rows.filter((r) => metro === ALL || r["metro"] === metro), [rows, metro]);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const test = FILTERS.find((f) => f.key === filter)!.test;
    const hit = inMetro.filter((r) => test(outreachTone(r["standing"])) &&
      (!needle || [r["name"], r["also_known_as"], r["group_name"], r["city"], r["address"], r["zip"], r["owner_contact"]].some((x) => (x ?? "").toLowerCase().includes(needle))));
    const sorted = sortForOutreach(hit as any, visits as any).sort((a: Row, b: Row) => TONE_ORDER[outreachTone(a["standing"])] - TONE_ORDER[outreachTone(b["standing"])]) as Row[];
    // "Working with" reads as businesses: every location of one group sits together.
    return filter === "partner" ? sorted.sort((a, b) => (a["group_name"] || a["name"]).localeCompare(b["group_name"] || b["name"])) : sorted;
  }, [inMetro, visits, q, filter]);
  const pins = useMemo<MapItem[]>(() => list.filter((r) => r["latitude"] != null && r["longitude"] != null)
    .map((r) => ({ id: r["id"], name: r["name"], city: r["city"], latitude: r["latitude"], longitude: r["longitude"], tone: outreachTone(r["standing"]) })), [list]);
  const spoken = inMetro.filter((r) => outreachTone(r["standing"]) !== "none");
  const positive = spoken.filter((r) => outreachTone(r["standing"]) === "positive").length;
  const working = spoken.filter((r) => outreachTone(r["standing"]) === "partner").length;
  const groups = useMemo(() => groupNames(rows as any), [rows]);
  const selected = rows.find((r) => r["id"] === selectedId) ?? null;

  const select = (id: string | null) => {
    setSelectedId(id);
    panel.current?.scrollTo({ top: 0 });
    if (id && window.innerWidth < 1024) panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const patch = async (id: string, changes: Row) => {
    const { error } = await db("mortuaries").update(changes).eq("id", id);
    if (error) return toast({ title: "Could not save", description: error.message, variant: "destructive" });
    setRows((prev) => prev.map((r) => (r["id"] === id ? { ...r, ...changes } : r)));
  return undefined;
};
  /** Tag every location of one business at once. */
  const patchMany = async (ids: string[], changes: Row) => {
    const { error } = await db("mortuaries").update(changes).in("id", ids);
    if (error) return toast({ title: "Could not save", description: error.message, variant: "destructive" });
    setRows((prev) => prev.map((r) => (ids.includes(r["id"]) ? { ...r, ...changes } : r)));
  return undefined;
};

  const addMortuary = async () => {
    if (!form["name"].trim()) return toast({ title: "Add the mortuary's name", variant: "destructive" });
    setBusy(true);
    const place = [form["address"], form["city"], `${B.state} ${form["zip"]}`].map((s: string) => s.trim()).filter(Boolean).join(", ");
    // Place the pin from the address once, when the record is saved.
    let spot: { lat: number; lng: number } | null = null;
    if (form["address"].trim() || form["city"].trim()) {
      const { data } = await supabase.functions.invoke("map-geocode", { body: { target: "query", query: place } });
      const loc = (data as any)?.location;
      if (loc && typeof loc.lat === "number") spot = loc;
    }
    const { data, error } = await db("mortuaries").insert({
      name: form["name"].trim(), address: form["address"].trim() || null, city: form["city"].trim() || null, zip: form["zip"].trim() || null,
      phone: form["phone"].trim() || null, metro: metro === ALL ? B.rest : metro, source: "Added by the team", brand,
      latitude: spot?.lat ?? null, longitude: spot?.lng ?? null, location_precision: spot ? "address" : null, created_by: user?.id ?? null,
    }).select("id").single();
    setBusy(false);
    if (error) return toast({ title: "Could not add", description: error.message, variant: "destructive" });
    if (!spot) toast({ title: "Saved without a map pin", description: "We could not place that address on the map." });
    setAdding(false); setForm({ name: "", address: "", city: "", zip: "", phone: "" });
    await load(); select(data.id);
  return undefined;
};

  if (loading) return <div className="flex justify-center py-20 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl tracking-tight text-foreground">Mortuaries</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {inMetro.length.toLocaleString("en-US")} in {metro} · {spoken.length} spoken to · {working} working with · {positive} positive
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => navigator.clipboard.writeText(mortuaryVisitUrl(brand)).then(() => toast({ title: "Link copied", description: "Send it to whoever is out visiting. They sign in with their team Google account." }))}
            className="rounded-full border border-border/70 bg-card px-4 py-2 text-sm font-medium text-foreground/80 hover:border-primary/50">Copy visit link</button>
          <a href={B.visitPath} target="_blank" rel="noreferrer" className="rounded-full border border-border/70 bg-card px-4 py-2 text-sm font-medium text-foreground/80 hover:border-primary/50">Log a visit</a>
          <button type="button" onClick={() => setAdding((v) => !v)} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            <Plus className="h-4 w-4" /> Add mortuary
          </button>
        </div>
      </div>

      {adding && (
        <div className="mb-5 grid gap-2 rounded-3xl border border-border/70 bg-card p-4 sm:grid-cols-2 lg:grid-cols-[2fr_2fr_1.2fr_.8fr_1.2fr_auto]">
          <input aria-label="Name" placeholder="Name" className={field} value={form["name"]} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input aria-label="Street address" placeholder="Street address" className={field} value={form["address"]} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <input aria-label="City" placeholder="City" className={field} value={form["city"]} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <input aria-label="ZIP" placeholder="ZIP" className={field} value={form["zip"]} onChange={(e) => setForm({ ...form, zip: e.target.value })} />
          <input aria-label="Phone" placeholder="Phone" className={field} value={form["phone"]} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <button type="button" disabled={busy} onClick={addMortuary} className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">{busy ? "Saving…" : "Save"}</button>
        </div>
      )}

      <div className="no-scrollbar -mx-3 mb-3 flex items-center gap-2 overflow-x-auto px-3 sm:mx-0 sm:px-0">
        {[...B.metros, ALL].map((m) => (
          <button key={m} type="button" aria-pressed={m === metro} onClick={() => { setMetro(m); setSelectedId(null); }} className={chip(m === metro)}>{m}</button>
        ))}
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[14rem] flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input aria-label="Search mortuaries" placeholder="Search by name, city or person" value={q} onChange={(e) => setQ(e.target.value)}
            className="w-full rounded-full border border-border/70 bg-background py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:outline-hidden" />
        </label>
        <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-full bg-muted/60 p-1">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" aria-pressed={f.key === filter} onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${f.key === filter ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}>{f.label}</button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.9fr)_minmax(22rem,1fr)] xl:gap-7">
        <MortuaryMap items={pins} activeId={selectedId} onSelect={select} label={metro} view={B.view} />

        <div ref={panel} className="no-scrollbar scroll-mt-24 overflow-y-auto rounded-3xl border border-border/70 bg-card lg:h-[46rem]">
          {selected ? (
            <MortuaryDetail m={selected} visits={visits.filter((v) => v["mortuary_id"] === selected["id"])} contacts={contacts.filter((c) => c["mortuary_id"] === selected["id"])}
              photos={photos.filter((p) => p["mortuary_id"] === selected["id"])} onBack={() => setSelectedId(null)} onPatch={patch} onReload={load}
              state={B.state} groups={groups} siblings={groupSiblings(selected as any, rows as any)} onSelect={select} onPatchMany={patchMany} />
          ) : (
            <ul className="m-0 max-h-[30rem] list-none divide-y divide-border/50 overflow-y-auto p-0 lg:max-h-none">
              {list.map((r) => {
                const tone = outreachTone(r["standing"]);
                return (
                  <li key={r["id"]} style={{ contentVisibility: "auto", containIntrinsicSize: "auto 62px" }}>
                    <button type="button" onClick={() => select(r["id"])} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50 sm:px-5">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${toneDot[tone]}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium text-foreground">{r["name"]}</span>
                        <span className="block truncate text-[13px] text-muted-foreground">
                          {r["city"] || "City not recorded"}{r["group_name"] ? ` · ${r["group_name"]}` : ""}{lastVisit[r["id"]] ? ` · visited ${niceDate(lastVisit[r["id"]]!)}` : ""}
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                    </button>
                  </li>
                );
              })}
              {!list.length && <li className="px-5 py-12 text-center text-sm text-muted-foreground">No mortuaries match.</li>}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
