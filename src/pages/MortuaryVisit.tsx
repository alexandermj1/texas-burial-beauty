// Field page for logging a mortuary visit: pick (or add) the mortuary, say how it went, add notes
// and photos — straight from the camera on a phone, or from a laptop with a private QR code for the phone.
// One page serves both companies' lists; team sign-in required.
import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Camera, Check, ChevronRight, Loader2, LocateFixed, Plus, Search, Smartphone } from "lucide-react";
import Seo from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useStaff } from "@/hooks/useStaff";
import { toast } from "@/hooks/use-toast";
import { uploadPhoto } from "@/components/admin/mortuaries/MortuaryDetail";
import { MORTUARY_BRANDS, PHOTO_KINDS, TONE_CHOICES, isHandheld, metroFor, mortuaryPhotoUrl, nearestMortuaries, outreachTone, type MortuaryBrand, type Tone } from "@/lib/mortuaryOutreach";

type Row = Record<string, any>;
const db = (t: string) => supabase.from(t as any) as any;
const field = "w-full rounded-xl bg-muted/60 px-3.5 py-3 text-base text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30";
const card = "rounded-3xl border border-border/70 bg-card p-5 sm:p-6";
const step = "mb-3 text-[13px] font-medium text-muted-foreground";
const primary = "rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground disabled:opacity-50";
const today = () => new Date().toLocaleDateString("en-CA");
const OUTCOMES = TONE_CHOICES.filter((c) => c.tone !== "none");
const outcomeStyle: Record<string, string> = { partner: "bg-accent text-accent-foreground", positive: "bg-primary text-primary-foreground", neutral: "bg-muted-foreground text-background", negative: "bg-destructive text-destructive-foreground" };
const blank = { name: "", address: "", city: "", zip: "", phone: "" };

const GoogleMark = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

export default function MortuaryVisit({ brand = "texas" }: { brand?: MortuaryBrand }) {
  const B = MORTUARY_BRANDS[brand];
  const [handheld] = useState(() => isHandheld(navigator.userAgent, window.matchMedia("(pointer: coarse)").matches, window.innerWidth));
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: adminLoading } = useAdmin();
  const { isStaff, loading: staffLoading } = useStaff();
  const allowed = !!user && (isAdmin || isStaff);

  const [rows, setRows] = useState<Row[]>([]);
  const [picked, setPicked] = useState<Row | null>(null);
  const [q, setQ] = useState("");
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(blank);
  const [outcome, setOutcome] = useState<Tone | null>(null);
  const [visit, setVisit] = useState({ visited_on: today(), people_met: "", summary: "", next_step: "" });
  const [me, setMe] = useState(() => localStorage.getItem("mortuary-visit-name") || "");
  const [since, setSince] = useState(() => new Date().toISOString());
  const [photos, setPhotos] = useState<Row[]>([]);
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => { if (user && !me) setMe(user.user_metadata?.["full_name"] || user.user_metadata?.["name"] || ""); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [user?.id]);

  useEffect(() => {
    if (!allowed) return;
    (async () => {
      const out: Row[] = [];
      for (let from = 0; ; from += 1000) {
        const { data } = await db("mortuaries").select("id,name,city,address,zip,latitude,longitude,standing").eq("brand", brand).is("deleted_at", null).order("name").order("id").range(from, from + 999);
        out.push(...(data ?? []));
        if (!data || data.length < 1000) break;
      }
      setRows(out);
    })();
  }, [allowed, brand]);

  // Photos added for this mortuary since the page opened — including ones arriving from the phone.
  useEffect(() => {
    if (!picked) { setPhotos([]); return; }
    const read = async () => {
      const { data } = await db("mortuary_photos").select("id,caption").eq("mortuary_id", picked["id"]).is("deleted_at", null).gte("created_at", since).order("created_at");
      if (data) setPhotos(data);
    };
    read();
    const timer = setInterval(read, 4000);
    return () => clearInterval(timer);
  }, [picked?.["id"], since]);

  const matches = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (needle.length < 2) return [];
    return rows.filter((r) => [r["name"], r["city"], r["address"]].some((x) => (x ?? "").toLowerCase().includes(needle))).slice(0, 8);
  }, [rows, q]);
  const near = useMemo(() => (here ? nearestMortuaries(here, rows as any, 5) : []), [here, rows]);

  const locate = () => {
    if (!navigator.geolocation) return toast({ title: "Location isn't available here", description: "Search by name instead." });
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocating(false); setHere({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      () => { setLocating(false); toast({ title: "We couldn't get your location", description: "Allow location for this site, or search by name." }); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  return undefined;
};

  // Start from how the mortuary already stands, so a routine visit never drops a "working with" tag by accident.
  const choose = (m: Row) => { const t = outreachTone(m["standing"]); setOutcome(t === "none" ? null : t); setPicked(m); setQr(""); setAdding(false); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const addMortuary = async () => {
    if (!form.name.trim()) return toast({ title: "Add the mortuary's name", variant: "destructive" });
    setBusy(true);
    let spot: { lat: number; lng: number } | null = null, precision: string | null = null;
    if (form.address.trim() || form.city.trim()) {
      const place = [form.address, form.city, `${B.state} ${form.zip}`].map((s) => s.trim()).filter(Boolean).join(", ");
      const { data } = await supabase.functions.invoke("map-geocode", { body: { target: "query", query: place } });
      const loc = (data as any)?.location;
      if (loc && typeof loc.lat === "number") { spot = loc; precision = "address"; }
    }
    // Standing in the car park counts: use where we are when the address can't be placed.
    if (!spot && here) { spot = here; precision = "visit"; }
    const { data, error } = await db("mortuaries").insert({
      name: form.name.trim(), address: form.address.trim() || null, city: form.city.trim() || null, zip: form.zip.trim() || null, phone: form.phone.trim() || null,
      metro: metroFor(spot, brand), brand, source: "Added during a visit", latitude: spot?.lat ?? null, longitude: spot?.lng ?? null, location_precision: precision, created_by: user?.id ?? null,
    }).select("id,name,city,address,zip,latitude,longitude,standing").single();
    setBusy(false);
    if (error) return toast({ title: "Could not add it", description: error.message, variant: "destructive" });
    setRows((r) => [...r, data]); setForm(blank); choose(data);
  return undefined;
};

  const addFiles = async (files: FileList | null, caption: string) => {
    if (!picked || !files?.length) return;
    setBusy(true);
    for (const file of Array.from(files)) {
      const storage_path = await uploadPhoto(picked["id"], file);
      if (!storage_path) continue;
      const { data, error } = await db("mortuary_photos").insert({ mortuary_id: picked["id"], storage_path, caption, created_by: user?.id ?? null }).select("id,caption").single();
      if (error) toast({ title: "Could not save the photo", description: error.message, variant: "destructive" });
      else setPhotos((p) => [...p, data]);
    }
    setBusy(false);
  };

  const showQr = async () => {
    if (!picked) return;
    setBusy(true);
    const { data, error } = await supabase.functions.invoke("mortuary-scan", { body: { action: "create_link", mortuaryId: picked["id"] } });
    setBusy(false);
    if (error || !data?.token) return toast({ title: "Could not make the phone code", description: "Please try again.", variant: "destructive" });
    setQr(await QRCode.toDataURL(mortuaryPhotoUrl(data.token, brand), { width: 240, margin: 2 }));
  return undefined;
};

  const save = async () => {
    if (!picked || !outcome) return toast({ title: "Choose how it went", variant: "destructive" });
    if (!me.trim() || !visit.summary.trim()) return toast({ title: "Add your name and a note about the visit", variant: "destructive" });
    setBusy(true);
    localStorage.setItem("mortuary-visit-name", me.trim());
    const { error } = await db("mortuary_visits").insert({
      mortuary_id: picked["id"], visited_on: visit.visited_on, met_by: me.trim(), people_met: visit.people_met.trim() || null,
      summary: visit.summary.trim(), next_step: visit.next_step.trim() || null, created_by: user?.id ?? null,
    });
    if (error) { setBusy(false); return toast({ title: "Could not save the visit", description: error.message, variant: "destructive" }); }
    const standing = TONE_CHOICES.find((c) => c.tone === outcome)!.standing;
    const { error: e2 } = await db("mortuaries").update({ standing }).eq("id", picked["id"]);
    setBusy(false);
    if (e2) toast({ title: "Visit saved, but the colour did not update", description: e2.message, variant: "destructive" });
    setRows((r) => r.map((x) => (x["id"] === picked["id"] ? { ...x, standing } : x)));
    setDone(picked["name"]);
  return undefined;
};

  const another = () => {
    setDone(null); setPicked(null); setOutcome(null); setQr(""); setQ(""); setHere(null);
    setVisit({ visited_on: today(), people_met: "", summary: "", next_step: "" }); setSince(new Date().toISOString());
  };

  const signIn = async () => {
    const { lovable } = await import("@/integrations/lovable/index");
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}${B.visitPath}`, extraParams: { prompt: "select_account" } });
    if (result.error) toast({ title: "Sign-in failed", description: String((result.error as any)?.message || result.error), variant: "destructive" });
  };

  const shell = (body: React.ReactNode) => (
    <main className={`min-h-svh bg-background px-4 py-6 text-foreground sm:py-8 ${brand === "bayer" ? "bayer-performance" : ""}`}>
      <Seo title={`Log a mortuary visit | ${B.company}`} description="Private team page." noindex />
      <div className="mx-auto max-w-xl">
        <p className="mb-6 text-[11px] font-medium uppercase tracking-[0.28em] text-primary">{B.company}</p>
        {body}
      </div>
    </main>
  );
  const row = (m: Row, extra?: string) => (
    <li key={m["id"]}>
      <button type="button" onClick={() => choose(m)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-muted/50">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-foreground">{m["name"]}</span>
          <span className="block truncate text-[13px] text-muted-foreground">{[m["address"], m["city"]].filter(Boolean).join(", ") || "Address not recorded"}</span>
        </span>
        {extra && <span className="shrink-0 text-[13px] font-medium text-primary">{extra}</span>}
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/50" />
      </button>
    </li>
  );

  if (authLoading || (user && (adminLoading || staffLoading))) return shell(<p role="status" className="text-muted-foreground">Opening…</p>);
  if (!user) return shell(
    <div className={card}>
      <h1 className="font-display text-3xl tracking-tight">Log a mortuary visit</h1>
      <p className="mt-2 text-sm text-muted-foreground">Sign in with your team Google account to continue.</p>
      <button type="button" onClick={signIn} className="mt-6 inline-flex items-center rounded-full border py-2.5 pl-3 pr-3 text-sm font-medium" style={{ background: "#FFFFFF", borderColor: "#747775", color: "#1F1F1F", gap: 10 }}>
        <GoogleMark /> Sign in with Google
      </button>
    </div>,
  );
  if (!allowed) return shell(<div className={card}><p>This page is for the {B.company} team. The account {user.email} doesn't have access.</p></div>);

  if (done) return shell(
    <div className={`${card} text-center`}>
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-7 w-7" /></span>
      <h1 className="mt-5 font-display text-3xl tracking-tight">Visit saved</h1>
      <p className="mt-2 text-sm text-muted-foreground">{done} is updated on the team's map.</p>
      <button type="button" onClick={another} className={`${primary} mt-6`}>Add another visit</button>
    </div>,
  );

  if (!picked) return shell(
    <>
      <h1 className="font-display text-3xl tracking-tight">Log a mortuary visit</h1>
      <p className="mb-6 mt-1 text-sm text-muted-foreground">Which mortuary did you visit?</p>
      <div className="space-y-4">
        <button type="button" onClick={locate} disabled={locating} className={`${primary} inline-flex w-full items-center justify-center gap-2`}>
          {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />} Nearest mortuary to me
        </button>
        {near.length > 0 && (
          <div className="overflow-hidden rounded-3xl border border-border/70 bg-card">
            <p className="px-4 pt-4 text-[13px] font-medium text-muted-foreground">Closest to you</p>
            <ul className="m-0 list-none divide-y divide-border/50 p-0">{near.map((m) => row(m, `${m.miles < 10 ? m.miles.toFixed(1) : Math.round(m.miles)} mi`))}</ul>
            <p className="px-4 pb-3 pt-1 text-xs text-muted-foreground">Distances are approximate — check the name.</p>
          </div>
        )}
        <label className="relative block">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input aria-label="Search mortuaries" placeholder="Or search by name, street or city" value={q} onChange={(e) => setQ(e.target.value)} className={`${field} pl-11`} />
        </label>
        {q.trim().length >= 2 && (
          <div className="overflow-hidden rounded-3xl border border-border/70 bg-card">
            <ul className="m-0 list-none divide-y divide-border/50 p-0">
              {matches.map((m) => row(m))}
              {!matches.length && <li className="px-4 py-4 text-sm text-muted-foreground">Nothing matches "{q.trim()}".</li>}
            </ul>
          </div>
        )}
        {!adding ? (
          <button type="button" onClick={() => { setAdding(true); setForm({ ...blank, name: q.trim() }); }} className="inline-flex items-center gap-1 text-sm font-medium text-primary"><Plus className="h-4 w-4" /> It's not in the list — add it</button>
        ) : (
          <div className={`${card} space-y-2`}>
            <p className={step}>New mortuary</p>
            <input aria-label="Name" placeholder="Name" className={field} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input aria-label="Street address" placeholder="Street address" className={field} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            <div className="grid grid-cols-[1fr_7rem] gap-2">
              <input aria-label="City" placeholder="City" className={field} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              <input aria-label="ZIP" placeholder="ZIP" inputMode="numeric" className={field} value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} />
            </div>
            <input aria-label="Phone" placeholder="Phone" inputMode="tel" className={field} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <div className="flex items-center gap-4 pt-2">
              <button type="button" disabled={busy} onClick={addMortuary} className={primary}>{busy ? "Adding…" : "Add and continue"}</button>
              <button type="button" onClick={() => setAdding(false)} className="text-sm text-muted-foreground">Cancel</button>
            </div>
          </div>
        )}
      </div>
    </>,
  );

  return shell(
    <div className="space-y-4">
      <div>
        <button type="button" onClick={() => setPicked(null)} className="text-[13px] font-medium text-primary">Change mortuary</button>
        <h1 className="mt-1 font-display text-3xl leading-tight tracking-tight [text-wrap:balance]">{picked["name"]}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{[picked["address"], picked["city"]].filter(Boolean).join(", ")}</p>
      </div>

      <section className={card}>
        <p className={step}>How did it go?</p>
        <div role="radiogroup" aria-label="How did it go?" className="grid grid-cols-3 gap-2">
          {OUTCOMES.filter((o) => o.tone !== "partner").map((o) => (
            <button key={o.tone} type="button" role="radio" aria-checked={outcome === o.tone} onClick={() => setOutcome(o.tone)}
              className={`rounded-2xl py-4 text-sm font-medium transition-colors ${outcome === o.tone ? outcomeStyle[o.tone] : "bg-muted/60 text-foreground hover:bg-muted"}`}>{o.label}</button>
          ))}
        </div>
        <button type="button" role="radio" aria-checked={outcome === "partner"} onClick={() => setOutcome("partner")}
          className={`mt-2 w-full rounded-2xl py-4 text-sm font-medium transition-colors ${outcome === "partner" ? outcomeStyle["partner"] : "bg-muted/60 text-foreground hover:bg-muted"}`}>Currently working with</button>
      </section>

      <section className={`${card} space-y-2`}>
        <p className={step}>The visit</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <input type="date" aria-label="Date" className={field} value={visit.visited_on} onChange={(e) => setVisit({ ...visit, visited_on: e.target.value })} />
          <input aria-label="Your name" placeholder="Your name" className={field} value={me} onChange={(e) => setMe(e.target.value)} />
        </div>
        <input aria-label="Who you met" placeholder="Who you met" className={field} value={visit.people_met} onChange={(e) => setVisit({ ...visit, people_met: e.target.value })} />
        <textarea aria-label="Notes" placeholder="What happened and what they said" rows={5} className={field} value={visit.summary} onChange={(e) => setVisit({ ...visit, summary: e.target.value })} />
        <input aria-label="Next step" placeholder="Next step (optional)" className={field} value={visit.next_step} onChange={(e) => setVisit({ ...visit, next_step: e.target.value })} />
      </section>

      <section className={card}>
        <p className={step}>Business cards and photos{photos.length ? ` · ${photos.length} added` : ""}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {PHOTO_KINDS.map((k) => (
            <label key={k.kind} className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-muted/60 px-3 py-4 text-center text-sm font-medium text-foreground hover:bg-muted">
              <Camera className="h-4 w-4 shrink-0 text-primary" /> {k.ask}
              <input type="file" accept="image/*" multiple aria-label={k.ask} className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files; addFiles(f, k.caption).then(() => { e.target.value = ""; }); }} />
            </label>
          ))}
        </div>
        {busy && <p role="status" className="mt-3 inline-flex items-center gap-2 text-[13px] text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…</p>}
        {handheld ? (
          <p className="mt-3 text-[13px] text-muted-foreground">Each button opens your camera or your photo library.</p>
        ) : qr ? (
          <div className="mt-4 flex items-center gap-4 rounded-2xl bg-muted/40 p-4">
            <img src={qr} alt="QR code to add photos from your phone" className="h-32 w-32 rounded-xl" />
            <p className="text-sm text-muted-foreground">Point your phone's camera at this code, then take the pictures. They appear here as they arrive. The code works for 24 hours and only for this mortuary.</p>
          </div>
        ) : (
          <button type="button" disabled={busy} onClick={showQr} className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary"><Smartphone className="h-4 w-4" /> Use my phone's camera instead</button>
        )}
        {photos.length > 0 && <p className="mt-3 text-[13px] text-muted-foreground">{photos.map((p) => p["caption"] || "Photo").join(" · ")}</p>}
      </section>

      <button type="button" disabled={busy} onClick={save} className={`${primary} w-full`}>{busy ? "Working…" : "Save visit"}</button>
    </div>,
  );
}
