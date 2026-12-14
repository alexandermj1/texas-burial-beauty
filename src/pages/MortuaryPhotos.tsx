// Phone page opened from the visit page's QR code: add photos to one mortuary. Upload only — it shows nothing back.
import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import Seo from "@/components/Seo";
import { supabase } from "@/integrations/supabase/client";
import { toJpeg } from "@/components/admin/mortuaries/MortuaryDetail";
import { MORTUARY_BRANDS, PHOTO_KINDS, type MortuaryBrand, type PhotoKind } from "@/lib/mortuaryOutreach";

const BUCKET = "mortuary-files";
type Item = { id: string; label: string; state: "sending" | "saved" | "failed" };

async function call(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("mortuary-scan", { body });
  if (error) {
    let message = "That did not go through. Please try again.";
    try { message = (await (error as any).context.json()).error || message; } catch { /* keep the default */ }
    throw new Error(message);
  }
  return data as any;
}

export default function MortuaryPhotos() {
  const [token] = useState(() => window.location.hash.slice(1));
  const [place, setPlace] = useState<{ name: string; city: string | null; brand: MortuaryBrand } | null>(null);
  const [problem, setProblem] = useState("");
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    if (!/^[a-f0-9]{64}$/.test(token)) { setProblem("Scan the QR code on the visit page to add photos."); return; }
    call({ action: "validate", token }).then((d) => setPlace({ name: d.name, city: d.city, brand: d.brand === "bayer" ? "bayer" : "texas" })).catch((e) => setProblem(e.message));
  }, [token]);

  const send = async (files: FileList | null, kind: PhotoKind) => {
    for (const file of Array.from(files ?? [])) {
      const id = crypto.randomUUID();
      const label = PHOTO_KINDS.find((k) => k.kind === kind)!.caption;
      const mark = (state: Item["state"]) => setItems((list) => list.map((i) => (i.id === id ? { ...i, state } : i)));
      setItems((list) => [...list, { id, label, state: "sending" }]);
      try {
        const blob = await toJpeg(file);
        const { path, uploadToken } = await call({ action: "prepare", token, photoId: id });
        const { error } = await supabase.storage.from(BUCKET).uploadToSignedUrl(path, uploadToken, blob, { contentType: "image/jpeg" });
        if (error) throw error;
        await call({ action: "complete", token, photoId: id, kind });
        mark("saved");
      } catch { mark("failed"); }
    }
  };

  // The link itself says which company's list the mortuary is on; until it is read, go by the address.
  const company = MORTUARY_BRANDS[place?.brand ?? (window.location.pathname.startsWith("/bayer") ? "bayer" : "texas")].company;
  const bayer = company === MORTUARY_BRANDS.bayer.company;
  const big = "block cursor-pointer rounded-3xl py-7 text-center text-lg font-medium";
  return (
    <main className={`min-h-svh bg-background px-5 py-8 text-foreground ${bayer ? "bayer-performance" : ""}`}>
      <Seo title={`Add mortuary photos | ${company}`} description="Private upload page." noindex />
      <div className="mx-auto max-w-md">
        <p className="mb-6 text-[11px] font-medium uppercase tracking-[0.28em] text-primary">{company}</p>
        {!place ? (
          <p role={problem ? "alert" : "status"} className="text-muted-foreground">{problem || "Opening…"}</p>
        ) : (
          <>
            <h1 className="font-display text-3xl leading-tight tracking-tight [text-wrap:balance]">{place.name}</h1>
            <p className="mb-6 mt-1 text-sm text-muted-foreground">{place.city ? `${place.city} · ` : ""}Add photos for this visit</p>
            <div className="space-y-3">
              <label className={`${big} bg-primary text-primary-foreground`}>
                Photograph a business card
                <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { send(e.target.files, "card"); e.target.value = ""; }} />
              </label>
              <label className={`${big} bg-muted/70 text-foreground`}>
                Photograph the mortuary
                <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { send(e.target.files, "mortuary"); e.target.value = ""; }} />
              </label>
              <label className={`${big} bg-muted/70 text-foreground`}>
                Take another photo
                <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { send(e.target.files, "photo"); e.target.value = ""; }} />
              </label>
              <label className="block cursor-pointer py-2 text-center text-sm font-medium text-primary">
                Choose from my photo library
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { send(e.target.files, "photo"); e.target.value = ""; }} />
              </label>
            </div>
            {items.length > 0 && (
              <ul className="m-0 mt-6 list-none divide-y divide-border/60 overflow-hidden rounded-2xl bg-muted/40 p-0">
                {items.map((i, n) => (
                  <li key={i.id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <span>{i.label} {n + 1}</span>
                    {i.state === "sending" ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : i.state === "saved" ? <Check className="h-4 w-4 text-primary" /> : <span className="text-destructive">Failed — try again</span>}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </main>
  );
}
