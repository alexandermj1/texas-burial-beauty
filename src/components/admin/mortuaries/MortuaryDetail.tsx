// One mortuary's profile in the Mortuaries tab: how it went, visits, people, photos and contact details.
import { useEffect, useState } from "react";
import { ChevronLeft, Globe, Loader2, Mail, Navigation, Phone, Plus, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";
import { softDelete } from "@/lib/softDelete";
import { PHOTO_KINDS, TONE_CHOICES, outreachTone, standingAfterVisit, type Tone } from "@/lib/mortuaryOutreach";

export const BUCKET = "mortuary-files";
type Row = Record<string, any>;
const db = (t: string) => supabase.from(t as any) as any;
const field = "w-full rounded-xl bg-muted/60 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30";
const heading = "mb-2 flex items-center justify-between px-1 text-[13px] font-medium text-muted-foreground";
const group = "divide-y divide-border/60 overflow-hidden rounded-2xl bg-muted/40";
const textButton = "inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:opacity-80";
const today = () => new Date().toLocaleDateString("en-CA");
export const niceDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export const toneDot: Record<Tone, string> = {
  partner: "bg-accent",
  positive: "bg-primary",
  negative: "bg-destructive",
  neutral: "bg-muted-foreground",
  none: "border-2 border-muted-foreground/60 bg-card",
};

/** Re-encode a photo as a web-friendly JPEG (also shrinks phone photos). */
export async function toJpeg(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("encode"))), "image/jpeg", 0.88));
}

export async function uploadPhoto(mortuaryId: string, file: File): Promise<string | null> {
  let blob: Blob;
  try { blob = await toJpeg(file); }
  catch { toast({ title: "That photo could not be read", description: "Please save it as a JPG or PNG and try again.", variant: "destructive" }); return null; }
  const path = `${mortuaryId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
  if (error) { toast({ title: "Photo upload failed", description: error.message, variant: "destructive" }); return null; }
  return path;
}

interface Props {
  m: Row; visits: Row[]; contacts: Row[]; photos: Row[];
  onBack: () => void; onPatch: (id: string, changes: Row) => Promise<unknown>; onReload: () => void;
  /** Two-letter state for addresses, the group names already in use, and this mortuary's sister locations. */
  state?: string; groups?: string[]; siblings?: Row[];
  onSelect?: (id: string) => void; onPatchMany?: (ids: string[], changes: Row) => Promise<unknown>;
}

export default function MortuaryDetail({ m, visits, contacts, photos, onBack, onPatch, onReload, state = "TX", groups = [], siblings = [], onSelect, onPatchMany }: Props) {
  const { user } = useAuth();
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [zoom, setZoom] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [visitForm, setVisitForm] = useState<Row | null>(null);
  const [cardForm, setCardForm] = useState<Row | null>(null);
  useEffect(() => { setVisitForm(null); setCardForm(null); }, [m["id"]]);

  // Private photos: short-lived links, fetched for this mortuary only.
  useEffect(() => {
    const paths = [...contacts.map((c) => c["card_path"]), ...photos.map((p) => p["storage_path"])].filter((p) => p && !urls[p]);
    if (!paths.length) return;
    supabase.storage.from(BUCKET).createSignedUrls(paths, 3600).then(({ data }) => {
      if (data) setUrls((prev) => ({ ...prev, ...Object.fromEntries(data.filter((d) => d.signedUrl).map((d) => [d.path!, d.signedUrl!])) }));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m["id"], contacts, photos]);

  const tone = outreachTone(m["standing"]);
  const place = [m["address"], m["city"], `${state} ${m["zip"] ?? ""}`.trim()].filter(Boolean).join(", ");
  const site = m["website"] ? `https://${String(m["website"]).replace(/^https?:\/\//, "")}` : null;
  const people = String(m["owner_contact"] ?? "").split(";").map((s: string) => s.trim()).filter(Boolean);
  const flag = m["flags"] && !String(m["flags"]).startsWith("MET ") ? String(m["flags"]) : null;

  const saveVisit = async () => {
    if (!visitForm) return;
    if (!visitForm["visited_on"] || !visitForm["met_by"]?.trim() || !visitForm["summary"]?.trim())
      return toast({ title: "Add the date, who went and what happened", variant: "destructive" });
    setBusy(true);
    const { error } = await db("mortuary_visits").insert({
      mortuary_id: m["id"], visited_on: visitForm["visited_on"], met_by: visitForm["met_by"].trim(),
      people_met: visitForm["people_met"]?.trim() || null, summary: visitForm["summary"].trim(),
      next_step: visitForm["next_step"]?.trim() || null, created_by: user?.id ?? null,
    });
    setBusy(false);
    if (error) return toast({ title: "Could not save the visit", description: error.message, variant: "destructive" });
    const next = standingAfterVisit(m["standing"]);
    if (next !== m["standing"]) await onPatch(m["id"], { standing: next });
    setVisitForm(null);
    onReload();
  return undefined;
};

  const saveCard = async () => {
    if (!cardForm) return;
    if (!cardForm["name"]?.trim()) return toast({ title: "Add the person's name", variant: "destructive" });
    setBusy(true);
    const card_path = cardForm["file"] ? await uploadPhoto(m["id"], cardForm["file"]) : null;
    if (cardForm["file"] && !card_path) return setBusy(false);
    const { error } = await db("mortuary_contacts").insert({
      mortuary_id: m["id"], name: cardForm["name"].trim(), title: cardForm["title"]?.trim() || null,
      phone: cardForm["phone"]?.trim() || null, email: cardForm["email"]?.trim() || null,
      notes: cardForm["notes"]?.trim() || null, card_path, created_by: user?.id ?? null,
    });
    setBusy(false);
    if (error) return toast({ title: "Could not save the card", description: error.message, variant: "destructive" });
    setCardForm(null);
    onReload();
  };

  const addPhoto = async (file: File, caption: string) => {
    setBusy(true);
    const storage_path = await uploadPhoto(m["id"], file);
    if (storage_path) {
      const { error } = await db("mortuary_photos").insert({ mortuary_id: m["id"], storage_path, caption, created_by: user?.id ?? null });
      if (error) toast({ title: "Could not save the photo", description: error.message, variant: "destructive" });
    }
    setBusy(false);
    onReload();
  };

  const hide = async (table: string, id: string, what: string) => {
    if (!window.confirm(`Remove this ${what}? It is hidden, not permanently deleted.`)) return;
    const { error } = await softDelete(table, id, user?.id);
    if (error) return toast({ title: "Could not remove", description: error.message, variant: "destructive" });
    onReload();
  return undefined;
};

  const actions: [string, typeof Phone, string | null, boolean][] = [
    ["Call", Phone, m["phone"] ? `tel:${m["phone"]}` : null, false],
    ["Email", Mail, m["email"] ? `mailto:${m["email"]}` : null, false],
    ["Website", Globe, site, true],
    ["Directions", Navigation, place ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${m["name"]}, ${place}`)}` : null, true],
  ];
  const details: [string, React.ReactNode][] = ([
    ["Address", place || null],
    ["Phone", m["phone"] ? <a href={`tel:${m["phone"]}`} className="text-primary">{m["phone"]}</a> : null],
    ["Fax", m["fax"]],
    ["Email", m["email"] ? <a href={`mailto:${m["email"]}`} className="break-all text-primary">{m["email"]}</a> : null],
    ["Second email", m["email2"] ? <a href={`mailto:${m["email2"]}`} className="break-all text-primary">{m["email2"]}</a> : null],
    ["Website", site ? <a href={site} target="_blank" rel="noreferrer" className="break-all text-primary">{String(m["website"]).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a> : null],
    ["Area", m["region"]],
    ["Also known as", m["also_known_as"]],
  ] as [string, React.ReactNode][]).filter(([, v]) => v);

  return (
    <div className="space-y-6 p-4 sm:p-5">
      <button type="button" onClick={onBack} className={textButton}><ChevronLeft className="h-4 w-4" /> All mortuaries</button>

      <header>
        <h3 className="font-display text-2xl leading-tight text-foreground [text-wrap:balance]">{m["name"]}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{[m["city"], m["metro"]].filter(Boolean).join(" · ")}</p>
      </header>

      <div className="grid grid-cols-4 gap-2">
        {actions.map(([label, Icon, href, blank]) => href ? (
          <a key={label} href={href} {...(blank ? { target: "_blank", rel: "noreferrer" } : {})} className="flex flex-col items-center gap-1.5 rounded-2xl bg-muted/50 py-3 text-[11px] font-medium text-primary transition-colors hover:bg-muted">
            <Icon className="h-[18px] w-[18px]" />{label}
          </a>
        ) : (
          <span key={label} className="flex flex-col items-center gap-1.5 rounded-2xl bg-muted/30 py-3 text-[11px] font-medium text-muted-foreground/50">
            <Icon className="h-[18px] w-[18px]" />{label}
          </span>
        ))}
      </div>

      <section>
        <p className={heading}>How it went</p>
        <div role="radiogroup" aria-label="How it went" className="grid grid-cols-4 gap-1 rounded-2xl bg-muted/60 p-1">
          {TONE_CHOICES.filter((c) => c.tone !== "partner").map((c) => (
            <button key={c.tone} type="button" role="radio" aria-checked={tone === c.tone} onClick={() => tone !== c.tone && onPatch(m["id"], { standing: c.standing })}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-1 py-2 text-[12px] font-medium transition-all ${tone === c.tone ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}>
              <span className={`h-2 w-2 shrink-0 rounded-full ${toneDot[c.tone]}`} />{c.label}
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={tone === "partner"} onClick={() => onPatch(m["id"], { standing: tone === "partner" ? "interested" : "partner" })}
          className={`mt-2 flex w-full items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-[13px] font-medium transition-colors ${tone === "partner" ? "bg-accent text-accent-foreground" : "bg-muted/60 text-muted-foreground hover:text-foreground"}`}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${tone === "partner" ? "bg-accent-foreground" : "bg-accent"}`} />Currently working with
        </button>
        {flag && <p className="mt-2 rounded-xl bg-accent/10 px-3.5 py-2.5 text-[13px] text-foreground">{flag}</p>}
      </section>

      <section>
        <p className={heading}>Group</p>
        <input key={`${m["id"]}-group`} aria-label="Group" list="mortuary-groups" className={field} defaultValue={m["group_name"] ?? ""} placeholder="Part of a group? e.g. the family name"
          onBlur={(e) => { const v = e.target.value.trim(); if (v !== (m["group_name"] ?? "")) onPatch(m["id"], { group_name: v || null }); }} />
        <datalist id="mortuary-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
        {siblings.length > 0 && (
          <>
            <ul className={`${group} m-0 mt-2 list-none p-0`}>
              {siblings.map((s) => (
                <li key={s["id"]}>
                  <button type="button" onClick={() => onSelect?.(s["id"])} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-muted/60">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${toneDot[outreachTone(s["standing"])]}`} />
                    <span className="min-w-0 flex-1 truncate text-foreground">{s["name"]}</span>
                    <span className="shrink-0 text-[13px] text-muted-foreground">{s["city"]}</span>
                  </button>
                </li>
              ))}
            </ul>
            {tone === "partner" && onPatchMany && siblings.some((s) => s["standing"] !== "partner") && (
              <button type="button" className={`${textButton} mt-2 px-1`} onClick={() => onPatchMany(siblings.filter((s) => s["standing"] !== "partner").map((s) => s["id"]), { standing: "partner" })}>
                Mark all {siblings.length + 1} locations as working with
              </button>
            )}
          </>
        )}
      </section>

      <section>
        <p className={heading}>Visits
          {!visitForm && <button type="button" className={textButton} onClick={() => setVisitForm({ visited_on: today(), met_by: "", people_met: "", summary: "", next_step: "" })}><Plus className="h-3.5 w-3.5" /> Log a visit</button>}
        </p>
        {visitForm && (
          <div className="mb-3 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input type="date" aria-label="Date" className={field} value={visitForm["visited_on"]} onChange={(e) => setVisitForm({ ...visitForm, visited_on: e.target.value })} />
              <input aria-label="Who went" placeholder="Who went" className={field} value={visitForm["met_by"]} onChange={(e) => setVisitForm({ ...visitForm, met_by: e.target.value })} />
            </div>
            <input aria-label="Who they met" placeholder="Who they met" className={field} value={visitForm["people_met"]} onChange={(e) => setVisitForm({ ...visitForm, people_met: e.target.value })} />
            <textarea aria-label="What happened" placeholder="What happened and what they said" rows={3} className={field} value={visitForm["summary"]} onChange={(e) => setVisitForm({ ...visitForm, summary: e.target.value })} />
            <input aria-label="Next step" placeholder="Next step (optional)" className={field} value={visitForm["next_step"]} onChange={(e) => setVisitForm({ ...visitForm, next_step: e.target.value })} />
            <div className="flex items-center gap-3 pt-1">
              <button type="button" disabled={busy} onClick={saveVisit} className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">Save visit</button>
              <button type="button" onClick={() => setVisitForm(null)} className="text-sm text-muted-foreground">Cancel</button>
            </div>
          </div>
        )}
        {visits.length ? (
          <ul className={`${group} m-0 list-none p-0`}>
            {visits.map((v) => (
              <li key={v["id"]} className="group px-4 py-3.5">
                <p className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="font-medium text-foreground">{niceDate(v["visited_on"])}</span>
                  <button type="button" aria-label="Remove visit" onClick={() => hide("mortuary_visits", v["id"], "visit")} className="text-xs text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus:opacity-100 group-hover:opacity-100">Remove</button>
                </p>
                <p className="text-[13px] text-muted-foreground">{v["met_by"]}{v["people_met"] ? ` met ${v["people_met"]}` : ""}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">{v["summary"]}</p>
                {v["next_step"] && <p className="mt-2 text-[13px] text-foreground"><span className="text-muted-foreground">Next </span>{v["next_step"]}</p>}
              </li>
            ))}
          </ul>
        ) : !visitForm && <p className="px-1 text-sm text-muted-foreground">No visits yet.</p>}
      </section>

      <section>
        <p className={heading}>People
          {!cardForm && <button type="button" className={textButton} onClick={() => setCardForm({ name: "", title: "", phone: "", email: "", notes: "", file: null })}><Plus className="h-3.5 w-3.5" /> Add a card</button>}
        </p>
        {cardForm && (
          <div className="mb-3 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input aria-label="Name" placeholder="Name" className={field} value={cardForm["name"]} onChange={(e) => setCardForm({ ...cardForm, name: e.target.value })} />
              <input aria-label="Title" placeholder="Title" className={field} value={cardForm["title"]} onChange={(e) => setCardForm({ ...cardForm, title: e.target.value })} />
              <input aria-label="Phone" placeholder="Phone" className={field} value={cardForm["phone"]} onChange={(e) => setCardForm({ ...cardForm, phone: e.target.value })} />
              <input aria-label="Email" placeholder="Email" className={field} value={cardForm["email"]} onChange={(e) => setCardForm({ ...cardForm, email: e.target.value })} />
            </div>
            <input aria-label="Notes" placeholder="Notes (optional)" className={field} value={cardForm["notes"]} onChange={(e) => setCardForm({ ...cardForm, notes: e.target.value })} />
            <label className="block rounded-xl bg-muted/60 px-3.5 py-2.5 text-sm text-muted-foreground">
              <span className="mr-2">{cardForm["file"] ? cardForm["file"].name : "Photo of the card"}</span>
              <input type="file" accept="image/*" aria-label="Photo of the card" className="sr-only" onChange={(e) => setCardForm({ ...cardForm, file: e.target.files?.[0] ?? null })} />
              <span className="font-medium text-primary">{cardForm["file"] ? "Change" : "Choose"}</span>
            </label>
            <div className="flex items-center gap-3 pt-1">
              <button type="button" disabled={busy} onClick={saveCard} className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60">{busy ? "Saving…" : "Save card"}</button>
              <button type="button" onClick={() => setCardForm(null)} className="text-sm text-muted-foreground">Cancel</button>
            </div>
          </div>
        )}
        {contacts.length > 0 && (
          <ul className="m-0 list-none space-y-3 p-0">
            {contacts.map((c) => (
              <li key={c["id"]} className="group overflow-hidden rounded-2xl bg-muted/40">
                {c["card_path"] && (
                  <button type="button" aria-label={`Enlarge ${c["name"]}'s card`} onClick={() => urls[c["card_path"]] && setZoom(urls[c["card_path"]]!)} className="block aspect-[7/4] w-full bg-muted/60">
                    {urls[c["card_path"]] && <img src={urls[c["card_path"]]} alt={`Business card of ${c["name"]}`} className="h-full w-full object-contain" />}
                  </button>
                )}
                <div className="px-4 py-3.5">
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="text-[15px] font-medium text-foreground">{c["name"]}</span>
                    <button type="button" aria-label={`Remove ${c["name"]}`} onClick={() => hide("mortuary_contacts", c["id"], "card")} className="text-xs text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus:opacity-100 group-hover:opacity-100">Remove</button>
                  </p>
                  {c["title"] && <p className="text-[13px] text-muted-foreground">{c["title"]}</p>}
                  {c["phone"] && <p className="mt-2 text-sm text-foreground">{c["phone"]}</p>}
                  {c["email"] && <a className="block break-all text-sm text-primary" href={`mailto:${c["email"]}`}>{c["email"]}</a>}
                  {c["notes"] && <p className="mt-2 text-[13px] text-muted-foreground">{c["notes"]}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
        {people.length > 0 && (
          <ul className={`${group} m-0 list-none p-0 ${contacts.length ? "mt-3" : ""}`}>
            {people.map((p) => {
              const open = p.endsWith(")") ? p.indexOf("(") : -1;
              const name = (open >= 0 ? p.slice(0, open) : p).trim();
              const role = open >= 0 ? p.slice(open + 1, -1) : "";
              return <li key={p} className="flex items-baseline justify-between gap-3 px-4 py-3 text-sm"><span className="text-foreground">{name || p}</span>{role && <span className="shrink-0 text-[13px] text-muted-foreground">{role}</span>}</li>;
            })}
          </ul>
        )}
        {!contacts.length && !people.length && !cardForm && <p className="px-1 text-sm text-muted-foreground">No one recorded yet.</p>}
      </section>

      <section>
        <p className={heading}>Photos
          <span className="flex items-center gap-3">
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {PHOTO_KINDS.filter((k) => k.kind !== "card").map((k) => (
              <label key={k.kind} className={`${textButton} cursor-pointer`}>
                <Plus className="h-3.5 w-3.5" /> {k.kind === "mortuary" ? "Of the mortuary" : "Other"}
                <input type="file" accept="image/*" aria-label={k.ask} className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) addPhoto(f, k.caption); }} />
              </label>
            ))}
          </span>
        </p>
        {photos.length ? (
          <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0">
            {photos.map((p) => (
              <li key={p["id"]} className="group relative overflow-hidden rounded-2xl bg-muted/60">
                <button type="button" aria-label="Enlarge photo" onClick={() => urls[p["storage_path"]] && setZoom(urls[p["storage_path"]]!)} className="block aspect-[4/3] w-full">
                  {urls[p["storage_path"]] && <img src={urls[p["storage_path"]]} alt={p["caption"] || `${m["name"]} premises`} className="h-full w-full object-cover" />}
                  {p["caption"] && <span className="absolute inset-x-0 bottom-0 bg-foreground/55 px-2.5 py-1 text-left text-[11px] text-background">{p["caption"]}</span>}
                </button>
                <button type="button" aria-label="Remove photo" onClick={() => hide("mortuary_photos", p["id"], "photo")} className="absolute right-2 top-2 rounded-full bg-background/90 p-1.5 text-foreground opacity-0 shadow-xs transition-opacity focus:opacity-100 group-hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
              </li>
            ))}
          </ul>
        ) : <p className="px-1 text-sm text-muted-foreground">No photos yet.</p>}
      </section>

      {details.length > 0 && (
        <section>
          <p className={heading}>Details</p>
          <dl className={`${group} m-0`}>
            {details.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm">
                <dt className="shrink-0 text-muted-foreground">{k}</dt>
                <dd className="m-0 text-right text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          {m["location_precision"] && m["location_precision"] !== "address" && <p className="mt-2 px-1 text-xs text-muted-foreground">The pin shows the general area, not the exact building.</p>}
        </section>
      )}

      <section>
        <p className={heading}>Notes</p>
        <textarea key={m["id"]} rows={3} aria-label="Notes" className={field} defaultValue={m["notes"] ?? ""} placeholder="Anything worth remembering"
          onBlur={(e) => { if (e.target.value !== (m["notes"] ?? "")) onPatch(m["id"], { notes: e.target.value || null }); }} />
      </section>

      {(m["research_notes"] || m["contact_note"] || m["email_status"] || m["source"]) && (
        <details className="rounded-2xl bg-muted/40 px-4 py-3 text-[13px] text-muted-foreground">
          <summary className="cursor-pointer select-none font-medium">Background research</summary>
          <div className="mt-3 space-y-2 leading-relaxed">
            {m["research_notes"] && <p>{m["research_notes"]}</p>}
            {m["contact_note"] && <p>{m["contact_note"]}</p>}
            {m["email_status"] && <p>Email: {m["email_status"]}</p>}
            {m["source"] && <p>Source: {m["source"]}</p>}
          </div>
        </details>
      )}

      {zoom && (
        <div role="dialog" aria-label="Photo" className="fixed inset-0 z-[2000] flex items-center justify-center bg-foreground/80 p-6" onClick={() => setZoom(null)}>
          <button type="button" aria-label="Close" className="absolute right-5 top-5 rounded-full bg-background p-2 text-foreground"><X className="h-5 w-5" /></button>
          <img src={zoom} alt="" className="max-h-full max-w-full rounded-2xl" />
        </div>
      )}
    </div>
  );
}
