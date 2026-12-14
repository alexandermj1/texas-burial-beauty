// Mortuaries tab: every Texas funeral home we track, with each visit, who we met,
// their business cards and where they stand. Figures come from src/lib/mortuaryOutreach.
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Camera, ExternalLink, Globe, Loader2, Mail, MapPin, Phone, Plus, Search, Trash2, UserRound, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { softDelete } from "@/lib/softDelete";
import { STANDINGS, lastVisitByMortuary, outreachSummary, sortForOutreach, standingAfterVisit, standingLabel } from "@/lib/mortuaryOutreach";

const BUCKET = "mortuary-files";
type Row = Record<string, any>;
const db = (t: string) => supabase.from(t as any) as any;
const input = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30";
const label = "mb-1 block text-xs font-medium text-muted-foreground";
const today = () => new Date().toLocaleDateString("en-CA");
const niceDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });

const standingTone: Record<string, string> = {
  not_visited: "bg-muted text-muted-foreground",
  contacted: "bg-secondary text-secondary-foreground",
  visited: "bg-accent/15 text-accent-foreground",
  interested: "bg-primary/15 text-primary",
  partner: "bg-primary text-primary-foreground",
  declined: "bg-destructive/10 text-destructive",
};

/** Re-encode a photo as a web-friendly JPEG (also shrinks phone photos). */
async function toJpeg(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("encode"))), "image/jpeg", 0.88));
}

async function uploadPhoto(mortuaryId: string, file: File): Promise<string | null> {
  let blob: Blob;
  try { blob = await toJpeg(file); }
  catch { toast({ title: "That photo could not be read", description: "Please save it as a JPG or PNG and try again.", variant: "destructive" }); return null; }
  const path = `${mortuaryId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
  if (error) { toast({ title: "Photo upload failed", description: error.message, variant: "destructive" }); return null; }
  return path;
}

export default function MortuariesPanel() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [visits, setVisits] = useState<Row[]>([]);
  const [contacts, setContacts] = useState<Row[]>([]);
  const [photos, setPhotos] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("");
  const [standing, setStanding] = useState("");
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [zoom, setZoom] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [visitForm, setVisitForm] = useState<Row | null>(null);
  const [cardForm, setCardForm] = useState<Row | null>(null);
  const [newForm, setNewForm] = useState<Row>({ name: "", city: "", region: "", address: "", phone: "" });

  const load = async () => {
    const [m, v, c, p] = await Promise.all([
      db("mortuaries").select("*").is("deleted_at", null).order("name"),
      db("mortuary_visits").select("*").is("deleted_at", null).order("visited_on", { ascending: false }),
      db("mortuary_contacts").select("*").is("deleted_at", null).order("created_at"),
      db("mortuary_photos").select("*").is("deleted_at", null).order("created_at"),
    ]);
    if (m.error) toast({ title: "Could not load mortuaries", description: m.error.message, variant: "destructive" });
    setRows(m.data ?? []); setVisits(v.data ?? []); setContacts(c.data ?? []); setPhotos(p.data ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const lastVisit = useMemo(() => lastVisitByMortuary(visits as any), [visits]);
  const summary = useMemo(() => outreachSummary(rows as any, visits as any), [rows, visits]);
  const regions = useMemo(() => [...new Set(rows.map((r) => r.region).filter(Boolean))].sort(), [rows]);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return sortForOutreach(rows as any, visits as any).filter((r: Row) =>
      (!region || r.region === region) &&
      (!standing || (standing === "has_visit" ? !!lastVisit[r.id] : r.standing === standing)) &&
      (!needle || [r.name, r.also_known_as, r.city, r.address, r.zip].some((x) => (x ?? "").toLowerCase().includes(needle))));
  }, [rows, visits, q, region, standing, lastVisit]);

  const selected = rows.find((r) => r.id === selectedId) ?? null;
  useEffect(() => { if (!selectedId && list.length) setSelectedId(list[0].id); }, [list, selectedId]);
  const myVisits = visits.filter((v) => v.mortuary_id === selectedId);
  const myContacts = contacts.filter((c) => c.mortuary_id === selectedId);
  const myPhotos = photos.filter((p) => p.mortuary_id === selectedId);

  // Private photos: fetch short-lived links for the selected mortuary only.
  useEffect(() => {
    const paths = [...myContacts.map((c) => c.card_path), ...myPhotos.map((p) => p.storage_path)].filter((p) => p && !urls[p]);
    if (!paths.length) return;
    supabase.storage.from(BUCKET).createSignedUrls(paths, 3600).then(({ data }) => {
      if (!data) return;
      setUrls((prev) => ({ ...prev, ...Object.fromEntries(data.filter((d) => d.signedUrl).map((d) => [d.path!, d.signedUrl])) }));
    });
  }, [selectedId, contacts, photos]);

  const patch = async (id: string, changes: Row) => {
    const { error } = await db("mortuaries").update(changes).eq("id", id);
    if (error) return toast({ title: "Could not save", description: error.message, variant: "destructive" });
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...changes } : r)));
  };

  const saveVisit = async () => {
    if (!selected || !visitForm) return;
    if (!visitForm.visited_on || !visitForm.met_by?.trim() || !visitForm.summary?.trim())
      return toast({ title: "Add the date, who went and what happened", variant: "destructive" });
    setBusy(true);
    const { error } = await db("mortuary_visits").insert({
      mortuary_id: selected.id, visited_on: visitForm.visited_on, met_by: visitForm.met_by.trim(),
      people_met: visitForm.people_met?.trim() || null, summary: visitForm.summary.trim(),
      next_step: visitForm.next_step?.trim() || null, created_by: user?.id ?? null,
    });
    setBusy(false);
    if (error) return toast({ title: "Could not save the visit", description: error.message, variant: "destructive" });
    const next = standingAfterVisit(selected.standing);
    if (next !== selected.standing) await patch(selected.id, { standing: next });
    setVisitForm(null);
    load();
  };

  const saveCard = async () => {
    if (!selected || !cardForm) return;
    if (!cardForm.name?.trim()) return toast({ title: "Add the person's name", variant: "destructive" });
    setBusy(true);
    const card_path = cardForm.file ? await uploadPhoto(selected.id, cardForm.file) : null;
    if (cardForm.file && !card_path) return setBusy(false);
    const { error } = await db("mortuary_contacts").insert({
      mortuary_id: selected.id, name: cardForm.name.trim(), title: cardForm.title?.trim() || null,
      phone: cardForm.phone?.trim() || null, email: cardForm.email?.trim() || null,
      notes: cardForm.notes?.trim() || null, card_path, created_by: user?.id ?? null,
    });
    setBusy(false);
    if (error) return toast({ title: "Could not save the card", description: error.message, variant: "destructive" });
    setCardForm(null);
    load();
  };

  const addPhoto = async (file: File) => {
    if (!selected) return;
    setBusy(true);
    const storage_path = await uploadPhoto(selected.id, file);
    if (storage_path) {
      const { error } = await db("mortuary_photos").insert({ mortuary_id: selected.id, storage_path, created_by: user?.id ?? null });
      if (error) toast({ title: "Could not save the photo", description: error.message, variant: "destructive" });
    }
    setBusy(false);
    load();
  };

  const hide = async (table: string, id: string, what: string) => {
    if (!window.confirm(`Remove this ${what}? It is hidden, not permanently deleted.`)) return;
    const { error } = await softDelete(table, id, user?.id);
    if (error) return toast({ title: "Could not remove", description: error.message, variant: "destructive" });
    load();
  };

  const addMortuary = async () => {
    if (!newForm.name.trim()) return toast({ title: "Add the mortuary's name", variant: "destructive" });
    setBusy(true);
    const { data, error } = await db("mortuaries").insert({
      name: newForm.name.trim(), city: newForm.city.trim() || null, region: newForm.region || null,
      address: newForm.address.trim() || null, phone: newForm.phone.trim() || null, created_by: user?.id ?? null,
    }).select("id").single();
    setBusy(false);
    if (error) return toast({ title: "Could not add", description: error.message, variant: "destructive" });
    setAdding(false); setNewForm({ name: "", city: "", region: "", address: "", phone: "" });
    await load(); setSelectedId(data.id);
  };

  if (loading) return <div className="flex justify-center py-20 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>;

  const fullAddress = selected ? [selected.address, selected.city, selected.address ? `TX ${selected.zip ?? ""}`.trim() : null].filter(Boolean).join(", ") : "";

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-foreground">Mortuaries</h2>
          <p className="text-sm text-muted-foreground">Who we have visited, what they said and where each one stands.</p>
        </div>
        <button onClick={() => setAdding((v) => !v)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">
          <Plus className="h-4 w-4" /> Add mortuary
        </button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Mortuaries tracked", summary.total], ["Visited", summary.visited], ["Interested or working with us", summary.keen], ["Not yet visited", summary.notVisited]].map(([t, n]) => (
          <div key={t as string} className="rounded-xl border border-border/60 bg-card p-4">
            <p className="text-xs text-muted-foreground">{t}</p>
            <p className="font-display text-2xl text-foreground">{n}</p>
          </div>
        ))}
      </div>

      {adding && (
        <div className="mb-5 grid gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-5">
          <div className="md:col-span-2"><label className={label}>Name</label><input className={input} value={newForm.name} onChange={(e) => setNewForm({ ...newForm, name: e.target.value })} /></div>
          <div><label className={label}>City</label><input className={input} value={newForm.city} onChange={(e) => setNewForm({ ...newForm, city: e.target.value })} /></div>
          <div><label className={label}>Area</label><select className={input} value={newForm.region} onChange={(e) => setNewForm({ ...newForm, region: e.target.value })}><option value="">—</option>{regions.map((r) => <option key={r}>{r}</option>)}</select></div>
          <div><label className={label}>Phone</label><input className={input} value={newForm.phone} onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })} /></div>
          <div className="md:col-span-4"><label className={label}>Street address</label><input className={input} value={newForm.address} onChange={(e) => setNewForm({ ...newForm, address: e.target.value })} /></div>
          <div className="flex items-end"><button disabled={busy} onClick={addMortuary} className="w-full rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">Save</button></div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
        {/* List */}
        <div className="rounded-xl border border-border/60 bg-card">
          <div className="space-y-2 border-b border-border/60 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input aria-label="Search mortuaries" placeholder="Search name or city…" className={`${input} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select aria-label="Area" className={input} value={region} onChange={(e) => setRegion(e.target.value)}><option value="">All areas</option>{regions.map((r) => <option key={r}>{r}</option>)}</select>
              <select aria-label="Standing" className={input} value={standing} onChange={(e) => setStanding(e.target.value)}>
                <option value="">Any standing</option><option value="has_visit">Has a logged visit</option>
                {STANDINGS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>
          </div>
          <ul className="max-h-[70vh] divide-y divide-border/50 overflow-y-auto">
            {list.map((r: Row) => (
              <li key={r.id}>
                <button onClick={() => setSelectedId(r.id)} className={`block w-full px-4 py-3 text-left transition-colors hover:bg-muted/50 ${r.id === selectedId ? "bg-primary/5 shadow-[inset_3px_0_0_hsl(var(--primary))]" : ""}`}>
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">{r.name}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${standingTone[r.standing]}`}>{standingLabel(r.standing)}</span>
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {r.city || "City not recorded"}{lastVisit[r.id] ? ` · visited ${niceDate(lastVisit[r.id])}` : ""}
                  </span>
                </button>
              </li>
            ))}
            {!list.length && <li className="px-4 py-10 text-center text-sm text-muted-foreground">No mortuaries match.</li>}
          </ul>
          <p className="border-t border-border/60 px-4 py-2 text-xs text-muted-foreground">Showing {list.length} of {rows.length}</p>
        </div>

        {/* Detail */}
        {selected && (
          <div className="space-y-5">
            <section className="rounded-xl border border-border/60 bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl text-foreground">{selected.name}</h3>
                  {selected.also_known_as && <p className="text-sm text-muted-foreground">{selected.also_known_as}</p>}
                </div>
                <div>
                  <label className={label}>Where they stand</label>
                  <select aria-label="Where they stand" className={input} value={selected.standing} onChange={(e) => patch(selected.id, { standing: e.target.value })}>
                    {STANDINGS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </select>
                </div>
              </div>
              <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                <div className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><span>
                  {fullAddress || "Address not recorded"}{selected.region ? <span className="block text-xs text-muted-foreground">{selected.region}</span> : null}
                  {selected.address && <a className="inline-flex items-center gap-1 text-xs text-primary hover:underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selected.name}, ${fullAddress}`)}`}>Open in Maps <ExternalLink className="h-3 w-3" /></a>}
                </span></div>
                <div className="space-y-1">
                  {selected.phone && <p className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><a className="hover:underline" href={`tel:${selected.phone}`}>{selected.phone}</a>{selected.fax ? <span className="text-muted-foreground">· fax {selected.fax}</span> : null}</p>}
                  {selected.email && <p className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><a className="break-all hover:underline" href={`mailto:${selected.email}`}>{selected.email}</a></p>}
                  {selected.website && <p className="flex gap-2"><Globe className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><a className="break-all hover:underline" target="_blank" rel="noreferrer" href={`https://${String(selected.website).replace(/^https?:\/\//, "")}`}>{selected.website}</a></p>}
                </div>
              </dl>
              <div className="mt-4">
                <label className={label}>Notes about this mortuary</label>
                <textarea key={selected.id} rows={2} className={input} defaultValue={selected.notes ?? ""} placeholder="Facility, community served, anything worth knowing…"
                  onBlur={(e) => { if (e.target.value !== (selected.notes ?? "")) patch(selected.id, { notes: e.target.value || null }); }} />
                {selected.contact_note && <p className="mt-1 text-xs text-muted-foreground">Directory note: {selected.contact_note}</p>}
              </div>
            </section>

            <section className="rounded-xl border border-border/60 bg-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="font-display text-lg text-foreground">Visits <span className="text-sm text-muted-foreground">({myVisits.length})</span></h4>
                {!visitForm && <button onClick={() => setVisitForm({ visited_on: today(), met_by: "", people_met: "", summary: "", next_step: "" })} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-muted"><Plus className="h-4 w-4" /> Log a visit</button>}
              </div>
              {visitForm && (
                <div className="mb-4 grid gap-3 rounded-lg border border-border bg-muted/30 p-4 sm:grid-cols-3">
                  <div><label className={label}>Date</label><input type="date" className={input} value={visitForm.visited_on} onChange={(e) => setVisitForm({ ...visitForm, visited_on: e.target.value })} /></div>
                  <div><label className={label}>Who went (our team)</label><input className={input} value={visitForm.met_by} onChange={(e) => setVisitForm({ ...visitForm, met_by: e.target.value })} /></div>
                  <div><label className={label}>Who they met</label><input className={input} value={visitForm.people_met} onChange={(e) => setVisitForm({ ...visitForm, people_met: e.target.value })} /></div>
                  <div className="sm:col-span-3"><label className={label}>What happened and what they said</label><textarea rows={3} className={input} value={visitForm.summary} onChange={(e) => setVisitForm({ ...visitForm, summary: e.target.value })} /></div>
                  <div className="sm:col-span-3"><label className={label}>Next step (optional)</label><input className={input} value={visitForm.next_step} onChange={(e) => setVisitForm({ ...visitForm, next_step: e.target.value })} /></div>
                  <div className="flex gap-2 sm:col-span-3"><button disabled={busy} onClick={saveVisit} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">Save visit</button><button onClick={() => setVisitForm(null)} className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted">Cancel</button></div>
                </div>
              )}
              {!myVisits.length && !visitForm && <p className="text-sm text-muted-foreground">No visits logged yet.</p>}
              <ol className="space-y-4 border-l border-border pl-5">
                {myVisits.map((v) => (
                  <li key={v.id} className="relative">
                    <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary" />
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-medium text-foreground"><CalendarDays className="h-3.5 w-3.5" /> {niceDate(v.visited_on)}</span>
                      <span className="inline-flex items-center gap-1"><UserRound className="h-3.5 w-3.5" /> {v.met_by}{v.people_met ? ` met ${v.people_met}` : ""}</span>
                      <button aria-label="Remove visit" onClick={() => hide("mortuary_visits", v.id, "visit")} className="ml-auto text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{v.summary}</p>
                    {v.next_step && <p className="mt-1.5 rounded-md bg-accent/10 px-3 py-1.5 text-sm text-foreground"><span className="font-medium">Next step:</span> {v.next_step}</p>}
                  </li>
                ))}
              </ol>
            </section>

            <section className="rounded-xl border border-border/60 bg-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="font-display text-lg text-foreground">Business cards <span className="text-sm text-muted-foreground">({myContacts.length})</span></h4>
                {!cardForm && <button onClick={() => setCardForm({ name: "", title: "", phone: "", email: "", notes: "", file: null })} className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-muted"><Plus className="h-4 w-4" /> Add a card</button>}
              </div>
              {cardForm && (
                <div className="mb-4 grid gap-3 rounded-lg border border-border bg-muted/30 p-4 sm:grid-cols-2">
                  <div><label className={label}>Name</label><input className={input} value={cardForm.name} onChange={(e) => setCardForm({ ...cardForm, name: e.target.value })} /></div>
                  <div><label className={label}>Title</label><input className={input} value={cardForm.title} onChange={(e) => setCardForm({ ...cardForm, title: e.target.value })} /></div>
                  <div><label className={label}>Phone</label><input className={input} value={cardForm.phone} onChange={(e) => setCardForm({ ...cardForm, phone: e.target.value })} /></div>
                  <div><label className={label}>Email</label><input className={input} value={cardForm.email} onChange={(e) => setCardForm({ ...cardForm, email: e.target.value })} /></div>
                  <div className="sm:col-span-2"><label className={label}>Notes</label><input className={input} value={cardForm.notes} onChange={(e) => setCardForm({ ...cardForm, notes: e.target.value })} /></div>
                  <div className="sm:col-span-2"><label className={label}>Photo of the card</label><input type="file" accept="image/*" className="text-sm" onChange={(e) => setCardForm({ ...cardForm, file: e.target.files?.[0] ?? null })} /></div>
                  <div className="flex gap-2 sm:col-span-2"><button disabled={busy} onClick={saveCard} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">{busy ? "Saving…" : "Save card"}</button><button onClick={() => setCardForm(null)} className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted">Cancel</button></div>
                </div>
              )}
              {!myContacts.length && !cardForm && <p className="text-sm text-muted-foreground">No cards saved yet.</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                {myContacts.map((c) => (
                  <article key={c.id} className="overflow-hidden rounded-lg border border-border/70 bg-background">
                    {c.card_path && (
                      <button onClick={() => urls[c.card_path] && setZoom(urls[c.card_path])} className="block aspect-[7/4] w-full bg-muted/60">
                        {urls[c.card_path] && <img src={urls[c.card_path]} alt={`Business card of ${c.name}`} className="h-full w-full object-contain" />}
                      </button>
                    )}
                    <div className="p-3 text-sm">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium text-foreground">{c.name}{c.title ? <span className="block text-xs font-normal text-muted-foreground">{c.title}</span> : null}</p>
                        <button aria-label={`Remove ${c.name}`} onClick={() => hide("mortuary_contacts", c.id, "card")} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                      {c.phone && <p className="mt-1.5 text-foreground">{c.phone}</p>}
                      {c.email && <a className="block break-all text-primary hover:underline" href={`mailto:${c.email}`}>{c.email}</a>}
                      {c.notes && <p className="mt-1.5 text-xs text-muted-foreground">{c.notes}</p>}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-border/60 bg-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="font-display text-lg text-foreground">Photos <span className="text-sm text-muted-foreground">({myPhotos.length})</span></h4>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-sm hover:bg-muted">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />} Add a photo
                  <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) addPhoto(f); }} />
                </label>
              </div>
              {!myPhotos.length && <p className="text-sm text-muted-foreground">No photos of the premises yet.</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                {myPhotos.map((p) => (
                  <figure key={p.id} className="overflow-hidden rounded-lg border border-border/70 bg-background">
                    <button onClick={() => urls[p.storage_path] && setZoom(urls[p.storage_path])} className="block aspect-[16/9] w-full bg-muted">
                      {urls[p.storage_path] && <img src={urls[p.storage_path]} alt={p.caption || `${selected.name} premises`} className="h-full w-full object-cover" />}
                    </button>
                    <figcaption className="flex items-center justify-between gap-2 px-3 py-2 text-xs text-muted-foreground">
                      <span>{p.caption || "Photo"}</span>
                      <button aria-label="Remove photo" onClick={() => hide("mortuary_photos", p.id, "photo")} className="hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>

      {zoom && (
        <div role="dialog" aria-label="Photo" className="fixed inset-0 z-[100] flex items-center justify-center bg-foreground/80 p-6" onClick={() => setZoom(null)}>
          <button aria-label="Close" className="absolute right-5 top-5 rounded-full bg-background p-2 text-foreground"><X className="h-5 w-5" /></button>
          <img src={zoom} alt="" className="max-h-full max-w-full rounded-lg" />
        </div>
      )}
    </div>
  );
}
