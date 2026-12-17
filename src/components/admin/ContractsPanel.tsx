import { formatPlotDescription } from "@/lib/plotDescription";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { openFileViewer } from "@/lib/fileViewer";
import {
  FileSignature, Loader2, ExternalLink, Copy, CheckCircle2, Upload,
  ScrollText, Shield, Mail, PenLine, Send, X,
} from "lucide-react";

/** Seller-facing links must always point at the live site, never the admin's
 *  preview origin (those return "access denied" for the seller). */
const PUBLIC_LINK_ORIGIN = /localhost|127\.0\.0\.1|texascemeterybrokers\.com/.test(window.location.origin)
  ? window.location.origin
  : "https://www.texascemeterybrokers.com";


type Contract = {
  id: string;
  kind: "listing_agreement" | "poa";
  status: string;
  sign_token: string | null;
  filled_pdf_path: string | null;
  signed_pdf_path: string | null;
  notarized_pdf_path: string | null;
  countersigned_pdf_path: string | null;
  sent_at: string | null;
  viewed_at: string | null;
  signed_at: string | null;
  countersigned_at: string | null;
  countersigner_name: string | null;
  notarized_at: string | null;
  signed_copy_emailed_at: string | null;
  bluenotary_session_url: string | null;
  bluenotary_sent_at: string | null;
};


type Props = {
  submissionId: string;
  sellerEmail?: string | null | undefined;
  sellerName?: string | null | undefined;
  /** Which contract kinds this instance owns. Lets the ownership panel show the
   *  Listing Agreement on its own, and fold the POA in with the documents. */
  kinds?: Contract["kind"][] | undefined;
  /** Hide the little "Contracts" eyebrow when embedded inside another section. */
  hideHeader?: boolean | undefined;
};

const KIND_LABEL: Record<Contract["kind"], string> = {
  listing_agreement: "Listing Agreement",
  poa: "Power of Attorney",
};

const KIND_ICON = {
  listing_agreement: ScrollText,
  poa: Shield,
};

const contractPdfPath = (contract: Contract) =>
  contract.countersigned_pdf_path
  ?? contract.signed_pdf_path
  ?? contract.notarized_pdf_path
  ?? contract.filled_pdf_path;

export default function ContractsPanel({ submissionId, sellerEmail, sellerName, kinds = ["listing_agreement", "poa"], hideHeader }: Props) {
  const shows = (k: Contract["kind"]) => kinds.includes(k);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [countersignFor, setCountersignFor] = useState<Contract | null>(null);
  const [csName, setCsName] = useState("");
  const [csSig, setCsSig] = useState<string | null>(null);

  type EditFields = {
    seller_name: string; address: string; city_state_zip: string;
    phone: string; email: string; cemetery: string; county_state: string;
    plot_description: string; plot_count: string;
    listing_option: string; authorized_min_total: string;
  };
  const [editKind, setEditKind] = useState<Contract["kind"] | null>(null);
  const [editFields, setEditFields] = useState<EditFields | null>(null);
  const [editLoading, setEditLoading] = useState(false);



  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("contracts").select("*").eq("submission_id", submissionId)
      .order("created_at", { ascending: false });
    setContracts((data ?? []) as Contract[]);
    // Use same-origin blob URLs rather than signed storage URLs — Chrome (and
    // some PDF extensions) block cross-origin storage links outright.
    const map: Record<string, string> = {};
    for (const c of data ?? []) {
      const path = contractPdfPath(c as Contract);
      if (path) {
        const { data: blob } = await supabase.storage.from("contracts").download(path);
        if (blob) map[c.id] = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
      }
    }
    setUrls((prev) => {
      for (const u of Object.values(prev)) URL.revokeObjectURL(u);
      return map;
    });
    setLoading(false);
  };


  useEffect(() => { void load(); }, [submissionId]);

  // Latest per kind drives the active workflow; older versions are kept as
  // an archive so admins can review previous drafts / signed copies.
  const la = contracts.find((c) => c.kind === "listing_agreement");
  const poa = contracts.find((c) => c.kind === "poa");
  const priorLa = contracts.filter((c) => c.kind === "listing_agreement" && c.id !== la?.id);
  const priorPoa = contracts.filter((c) => c.kind === "poa" && c.id !== poa?.id);

  const openContractPdf = (contract: Contract) => {
    const path = contractPdfPath(contract);
    if (!path) return;
    const label = KIND_LABEL[contract.kind];
    if (!openFileViewer({ bucket: "contracts", path, name: `${label}.pdf`, mime: "application/pdf" })) {
      toast.error("Pop-up blocked — allow pop-ups for this site and try again");
    }
  };


  const openGenerate = async (kind: Contract["kind"]) => {
    setEditKind(kind);
    setEditLoading(true);
    setEditFields(null);
    try {
      const { data: sub } = await supabase
        .from("contact_submissions").select("*").eq("id", submissionId).maybeSingle();
      if (!sub) throw new Error("Submission not found");
      // Merge duplicate submissions by email (same seller filled the form twice).
      // The visible "primary" row may lack the quote we sent on a sibling row;
      // fill any missing field from whichever duplicate has it.
      // NEVER merge the property description: a seller can list two different
      // plots, and borrowing the other row's section/lot put the wrong property
      // on the paperwork.
      const NEVER_MERGE = new Set([
        "plot_description", "section", "lawn", "spaces", "space_numbers",
        "plot_count", "cemetery", "cemetery_city",
      ]);
      let merged: any = { ...sub };
      const email = (sub as any).email;
      if (email) {
        const { data: sibs } = await supabase
          .from("contact_submissions").select("*").eq("email", email);
        for (const s of sibs ?? []) {
          if ((s as any).id === (sub as any).id) continue;
          for (const [k, v] of Object.entries(s as any)) {
            if (NEVER_MERGE.has(k)) continue;
            if (merged[k] == null || merged[k] === "") merged[k] = v;
          }
        }
      }
      const authTotal = merged.quote_amount ?? merged.list_price ?? merged.cemetery_retail ?? "";
      setEditFields({
        seller_name: merged.name ?? "",
        address: "",
        city_state_zip: "",
        phone: merged.phone ?? "",
        email: merged.email ?? "",
        cemetery: merged.cemetery ?? "",
        county_state: merged.cemetery_city ? `${merged.cemetery_city}, TX` : "",
        plot_description: String(merged.plot_description ?? "").trim() || formatPlotDescription({
          section: merged.section,
          lawn: (merged as any).lawn,
          spaces: merged.spaces,
          space_numbers: merged.space_numbers,
        }),
        plot_count: String(merged.plot_count ?? ""),
        listing_option: merged.listing_tier ?? merged.listing_option ?? "Starter",
        authorized_min_total: authTotal ? String(authTotal) : "",
      });
    } catch (e) {
      toast.error((e as Error).message);
      setEditKind(null);
    } finally {
      setEditLoading(false);
    }
  };

  const submitGenerate = async () => {
    if (!editKind || !editFields) return;
    setBusy(editKind);
    try {
      const overrides = {
        ...editFields,
        plot_count: editFields.plot_count ? Number(editFields.plot_count) : undefined,
        authorized_min_total: editFields.authorized_min_total
          ? Number(editFields.authorized_min_total) : undefined,
      };
      const { data, error } = await supabase.functions.invoke("generate-contract", {
        body: { submission_id: submissionId, kind: editKind, overrides },
      });
      if (error) throw error;
      toast.success(`${KIND_LABEL[editKind]} generated with your edits`);
      if (editKind === "listing_agreement" && data?.sign_token) {
        const link = `${PUBLIC_LINK_ORIGIN}/sign/${data.sign_token}`;
        await navigator.clipboard.writeText(link).catch(() => {});
        toast.message("Signing link copied to clipboard", { description: link });
      }
      setEditKind(null);
      setEditFields(null);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const copySignLink = async (c: Contract) => {
    if (!c.sign_token) return;
    const link = `${PUBLIC_LINK_ORIGIN}/sign/${c.sign_token}`;
    await navigator.clipboard.writeText(link);
    toast.success("Signing link copied");
  };

  const emailSignLink = async (c: Contract) => {
    if (!c.sign_token) return;
    setBusy(c.id);
    try {
      const link = `${PUBLIC_LINK_ORIGIN}/sign/${c.sign_token}`;
      const { data, error } = await supabase.functions.invoke("send-contract-link", {
        body: { contract_id: c.id, sign_url: link },
      });
      if (error) throw error;
      toast.success("Signing link emailed", { description: `Sent to ${data?.to ?? sellerEmail ?? "seller"}` });
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };


  const emailSignedCopy = async (c: Contract) => {
    setBusy(c.id);
    try {
      const { data, error } = await supabase.functions.invoke("email-signed-contract", {
        body: { contract_id: c.id },
      });
      if (error) throw error;
      toast.success("Signed copy emailed", { description: `Sent to ${data?.to ?? sellerEmail ?? "seller"}` });
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const submitCountersign = async () => {
    if (!countersignFor) return;
    if (!csName.trim()) return toast.error("Type your name");
    if (!csSig) return toast.error("Draw your signature");
    setBusy(countersignFor.id);
    try {
      const { error } = await supabase.functions.invoke("sign-contract", {
        body: {
          action: "countersign",
          contract_id: countersignFor.id,
          countersigner_name: csName.trim(),
          countersigner_signature: csSig,
        },
      });
      if (error) throw error;
      toast.success("Countersigned — fully executed copy emailed to seller");
      setCountersignFor(null);
      setCsName(""); setCsSig(null);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  return undefined;
};





  /** Manually mark a contract as signed when the seller returned a paper/scanned
   *  copy instead of using the e-sign page. Optionally attach the scan. */
  const markSignedManually = async (c: Contract, file?: File | null) => {
    setBusy(c.id);
    try {
      const now = new Date().toISOString();
      let signedPath = c.signed_pdf_path;
      if (file) {
        const path = `${submissionId}/${c.kind}-signed-manual-${Date.now()}.pdf`;
        const { error: upErr } = await supabase.storage.from("contracts")
          .upload(path, file, { contentType: file.type || "application/pdf", upsert: true });
        if (upErr) throw upErr;
        signedPath = path;
      }
      const { error } = await supabase.from("contracts").update({
        signed_at: now,
        status: "signed",
        ...(signedPath ? { signed_pdf_path: signedPath } : {}),
      }).eq("id", c.id);
      if (error) throw error;
      if (c.kind === "listing_agreement") {
        await supabase.from("contact_submissions").update({ la_signed_at: now }).eq("id", submissionId);
        // Same as an e-signature: kick the autopilot so the family tree
        // questionnaire is emailed next (it no-ops if already sent/done).
        const { error: apErr } = await supabase.functions.invoke("autopilot", {
          body: { submission_id: submissionId, step: "family_tree" },
        });
        if (apErr) {
          toast.success(`${KIND_LABEL[c.kind]} marked as signed — but the family tree email failed to send automatically`);
          await load();
          return;
        }
        toast.success(`${KIND_LABEL[c.kind]} marked as signed — family tree email sent`);
        await load();
        return;
      }
      toast.success(`${KIND_LABEL[c.kind]} marked as signed`);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const uploadNotarized = async (c: Contract, file: File) => {

    setBusy(c.id);
    try {
      const path = `${submissionId}/poa-notarized-${Date.now()}.pdf`;
      const { error } = await supabase.storage.from("contracts")
        .upload(path, file, { contentType: "application/pdf", upsert: true });
      if (error) throw error;
      const now = new Date().toISOString();
      await supabase.from("contracts").update({
        notarized_pdf_path: path,
        notarized_at: now,
        status: "notarized",
      }).eq("id", c.id);
      await supabase.from("contact_submissions").update({
        poa_notarized_at: now,
      }).eq("id", submissionId);
      // Completion check
      const laDone = !!la?.signed_at;
      if (laDone) {
        await supabase.from("contact_submissions").update({
          contracts_completed_at: now,
          texas_pipeline_stage: "completed",
        }).eq("id", submissionId);
        toast.success("Contracts complete — submission tagged as completed", {
          description: "Both documents are on file.",
        });
      } else {
        toast.success("Notarized POA saved");
      }
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const PriorVersions = ({ items, urls }: { items: Contract[]; urls: Record<string, string> }) => (
    <details className="border border-dashed rounded-lg px-3 py-2 bg-muted/20 text-xs">
      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
        {items.length} previous {KIND_LABEL[items[0]!.kind].toLowerCase()} version{items.length === 1 ? "" : "s"}
      </summary>
      <ul className="mt-2 space-y-1">
        {items.map((c) => {
          const url = urls[c.id];
          const label = c.countersigned_at ? "Countersigned"
            : c.notarized_at ? "Notarized"
            : c.signed_at ? "Signed"
            : c.sent_at ? "Sent"
            : "Draft";
          return (
            <li key={c.id} className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">
                {new Date(c.signed_at ?? c.sent_at ?? (c as any).created_at ?? Date.now()).toLocaleString()} · {label}
              </span>
              {url && (
                <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                  <ExternalLink className="w-3 h-3" /> View
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );

  const Row = ({ contract, kind }: { contract?: Contract | undefined; kind: Contract["kind"] }) => {

    const Icon = KIND_ICON[kind];
    const pending = busy === kind || busy === contract?.id;
    return (
      <div className="border rounded-lg p-3 bg-background/60 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <Icon className="w-4 h-4 text-muted-foreground" />
            <span className="font-medium text-sm">{KIND_LABEL[kind]}</span>
            {contract?.notarized_at ? (
              <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">Notarized</span>
            ) : contract?.signed_at ? (
              <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">Signed</span>
            ) : contract?.viewed_at ? (
              <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Viewed</span>
            ) : contract?.sent_at ? (
              <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                Sent {new Date(contract.sent_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              </span>
            ) : contract?.filled_pdf_path ? (
              <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-muted text-muted-foreground">Draft — not sent</span>
            ) : (
              <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-muted text-muted-foreground">Not generated</span>
            )}

          </div>
          <div className="flex items-center gap-1 flex-wrap shrink-0">
            {contract && urls[contract.id] && (
              <Button size="sm" variant="ghost" onClick={() => openContractPdf(contract)}>
                <ExternalLink className="w-3.5 h-3.5 mr-1" />
                {contract.signed_at ? "Signed PDF" : "PDF"}
              </Button>
            )}
            {contract?.signed_at && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => emailSignedCopy(contract)}
                disabled={pending}
                title={contract.signed_copy_emailed_at
                  ? `Last emailed ${new Date(contract.signed_copy_emailed_at).toLocaleString()}`
                  : "Email signed copy to seller"}
              >
                {pending ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <Mail className="w-3.5 h-3.5 mr-1" />}
                {contract.signed_copy_emailed_at ? "Re-email" : "Email copy"}
              </Button>
            )}
            {contract?.signed_at && kind === "listing_agreement" && !contract.countersigned_at && (
              <Button
                size="sm"
                variant="default"
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={() => { setCountersignFor(contract); setCsName(""); setCsSig(null); }}
                disabled={pending}
              >
                <PenLine className="w-3.5 h-3.5 mr-1" />Countersign
              </Button>
            )}
            {contract?.countersigned_at && (
              <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                Fully executed
              </span>
            )}
            <Button
              size="sm"
              variant={contract ? "outline" : "default"}
              onClick={() => openGenerate(kind)}
              disabled={pending}
            >
              {pending ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" /> : <FileSignature className="w-3.5 h-3.5 mr-1" />}
              {contract ? "Re-generate" : "Generate & fill"}
            </Button>
          </div>
        </div>

        {contract?.signed_at && (
          <div className="text-[11px] text-muted-foreground">
            Signed {new Date(contract.signed_at).toLocaleString()}
            {contract.signed_copy_emailed_at && ` · Copy emailed ${new Date(contract.signed_copy_emailed_at).toLocaleDateString()}`}
          </div>
        )}

        {contract && kind === "listing_agreement" && contract.sign_token && !contract.signed_at && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="default"
              className={contract.sent_at
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-[#1f2a37] hover:bg-[#111827] text-white"}
              onClick={() => emailSignLink(contract)}
              disabled={busy === contract.id}
              title={contract.sent_at ? `Sent ${new Date(contract.sent_at).toLocaleString()}` : undefined}
            >
              {busy === contract.id
                ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                : contract.sent_at
                  ? <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                  : <Send className="w-3.5 h-3.5 mr-1" />}
              {contract.sent_at
                ? `Sent ${new Date(contract.sent_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} — re-send`
                : "Email signing link to seller"}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => copySignLink(contract)}>
              <Copy className="w-3.5 h-3.5 mr-1" />Copy link
            </Button>
            <a
              href={`/sign/${contract.sign_token}`}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-primary underline"
            >
              Open signing page
            </a>
            {contract.sent_at && (
              <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Signing link sent {new Date(contract.sent_at).toLocaleString()}
              </span>
            )}
          </div>
        )}

        {contract && kind === "listing_agreement" && !contract.signed_at && (
          <div className="flex flex-wrap items-center gap-2 border-t pt-2">
            <span className="text-[11px] text-muted-foreground">Returned on paper?</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => markSignedManually(contract)}
              disabled={busy === contract.id}
            >
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />Mark signed manually
            </Button>
            <label className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-md border cursor-pointer hover:bg-muted/50">
              <Upload className="w-3.5 h-3.5" />
              Upload signed copy
              <input
                type="file"
                accept="application/pdf,image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) markSignedManually(contract, f);
                }}
              />
            </label>
          </div>
        )}




        {contract && kind === "poa" && (
          <div className="space-y-2">
            {contract.sign_token && !contract.notarized_at && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="default"
                  className="bg-[#1f2a37] hover:bg-[#111827] text-white"
                  onClick={() => emailSignLink(contract)}
                  disabled={busy === contract.id}
                >
                  {busy === contract.id
                    ? <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                    : <Send className="w-3.5 h-3.5 mr-1" />}
                  {contract.bluenotary_sent_at
                    ? "Re-send notary packet email"
                    : contract.sent_at
                      ? "Re-send address & notary email"
                      : "Email seller to confirm address & get notary packet"}
                </Button>
                <Button size="sm" variant="secondary" onClick={() => copySignLink(contract)}>
                  <Copy className="w-3.5 h-3.5 mr-1" />Copy link
                </Button>
                {contract.bluenotary_sent_at && (
                  <span className="text-[11px] text-emerald-700">
                    Notary packet emailed {new Date(contract.bluenotary_sent_at).toLocaleDateString()}
                  </span>
                )}
              </div>
            )}
            {!contract.notarized_at && (
              <div className="flex items-center gap-2 pt-1">
                <Label className="text-xs cursor-pointer inline-flex items-center gap-1 border rounded-md px-2 py-1 hover:bg-muted">
                  <Upload className="w-3.5 h-3.5" /> Upload notarized PDF once returned
                  <Input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void uploadNotarized(contract, f);
                    }}
                  />
                </Label>
                {busy === contract.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const bothDone = !!la?.signed_at && !!(poa?.notarized_at);

  return (
    <div className={hideHeader ? "" : "border-t border-border/40 pt-4"}>
      <div className={`flex items-center justify-between mb-3 ${hideHeader ? "hidden" : ""}`}>
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
          <FileSignature className="w-3 h-3" /> Contracts
        </p>
        {bothDone && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" /> Completed — both on file
          </span>
        )}
      </div>
      {loading ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading contracts…
        </div>
      ) : (
        <div className="space-y-2">
          {shows("listing_agreement") && <Row contract={la} kind="listing_agreement" />}
          {shows("listing_agreement") && priorLa.length > 0 && <PriorVersions items={priorLa} urls={urls} />}
          {shows("poa") && <Row contract={poa} kind="poa" />}
          {shows("poa") && priorPoa.length > 0 && <PriorVersions items={priorPoa} urls={urls} />}

          {editKind && (
            <div className="border-2 border-primary/40 rounded-lg p-4 bg-primary/5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold">Review {KIND_LABEL[editKind]} details</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Edit anything that needs correcting — the seller can still adjust their own info when they sign.
                  </p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => { setEditKind(null); setEditFields(null); }}>
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
              {editLoading || !editFields ? (
                <div className="py-6 flex items-center justify-center text-muted-foreground text-sm">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Loading submission…
                </div>
              ) : (
                <>
                  <div className="grid md:grid-cols-2 gap-3">
                    <div className="md:col-span-2">
                      <Label className="text-xs">Seller full legal name</Label>
                      <Input value={editFields.seller_name}
                        onChange={(e) => setEditFields({ ...editFields, seller_name: e.target.value })} />
                    </div>
                    <div className="md:col-span-2">
                      <Label className="text-xs">Mailing address</Label>
                      <Input value={editFields.address}
                        onChange={(e) => setEditFields({ ...editFields, address: e.target.value })} />
                    </div>
                    <div>
                      <Label className="text-xs">City, State, ZIP</Label>
                      <Input value={editFields.city_state_zip}
                        onChange={(e) => setEditFields({ ...editFields, city_state_zip: e.target.value })} />
                    </div>
                    <div>
                      <Label className="text-xs">Phone</Label>
                      <Input value={editFields.phone}
                        onChange={(e) => setEditFields({ ...editFields, phone: e.target.value })} />
                    </div>
                    <div className="md:col-span-2">
                      <Label className="text-xs">Email</Label>
                      <Input type="email" value={editFields.email}
                        onChange={(e) => setEditFields({ ...editFields, email: e.target.value })} />
                    </div>
                    <div className="md:col-span-2">
                      <Label className="text-xs">Cemetery</Label>
                      <Input value={editFields.cemetery}
                        onChange={(e) => setEditFields({ ...editFields, cemetery: e.target.value })} />
                    </div>
                    <div className="md:col-span-2">
                      <Label className="text-xs">Cemetery county / state <span className="text-muted-foreground text-[11px]">(POA only)</span></Label>
                      <Input value={editFields.county_state}
                        placeholder="e.g. Harris County, TX"
                        onChange={(e) => setEditFields({ ...editFields, county_state: e.target.value })} />
                    </div>
                    <div className="md:col-span-2">
                      <Label className="text-xs">Plot description (section / block / spaces)</Label>
                      <Textarea rows={2} value={editFields.plot_description}
                        onChange={(e) => setEditFields({ ...editFields, plot_description: e.target.value })} />
                    </div>
                    <div>
                      <Label className="text-xs">Plot count</Label>
                      <Input type="number" value={editFields.plot_count}
                        onChange={(e) => setEditFields({ ...editFields, plot_count: e.target.value })} />
                    </div>
                    <div>
                      <Label className="text-xs">Listing option</Label>
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={editFields.listing_option}
                        onChange={(e) => setEditFields({ ...editFields, listing_option: e.target.value })}
                      >
                        <option value="Starter">Starter</option>
                        <option value="Pro">Pro</option>
                        <option value="Featured">Featured</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <Label className="text-xs">Authorized minimum total sales price ($)</Label>
                      <Input type="number" value={editFields.authorized_min_total}
                        onChange={(e) => setEditFields({ ...editFields, authorized_min_total: e.target.value })} />
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Minimum total price you're authorized to accept. Leave blank to use the quote/retail on file.
                      </p>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <Button size="sm" variant="ghost" onClick={() => { setEditKind(null); setEditFields(null); }}>Cancel</Button>
                    <Button size="sm" onClick={submitGenerate} disabled={!editFields || busy === editKind}>
                      {busy === editKind && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                      Generate contract
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      <Dialog open={!!countersignFor} onOpenChange={(o) => !o && setCountersignFor(null)}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Countersign Listing Agreement</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Review the seller's signed contract below, then add your broker signature to fully execute it.
              A branded email with the fully-executed PDF attached will be sent to {sellerEmail ?? "the seller"} automatically.
            </p>
            {countersignFor && urls[countersignFor.id] && (
              <div className="border rounded-lg overflow-hidden bg-muted/30">
                <div className="flex items-center justify-between px-3 py-2 border-b bg-background">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Seller-signed copy</span>
                  <button
                    type="button"
                    onClick={() => openContractPdf(countersignFor)}
                    className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" /> Open in new tab
                  </button>
                </div>
                <iframe
                  src={urls[countersignFor.id]}
                  className="w-full h-[420px] bg-white"
                  title="Signed contract preview"
                />
              </div>
            )}
            <div>
              <Label>Your name</Label>
              <Input value={csName} onChange={(e) => setCsName(e.target.value)} placeholder="e.g. John Smith, Broker" />
            </div>
            <CountersignPad onChange={setCsSig} />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setCountersignFor(null)}>Cancel</Button>
              <Button onClick={submitCountersign} disabled={busy === countersignFor?.id}>
                {busy === countersignFor?.id && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Countersign & send
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CountersignPad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const has = useRef(false);

  useEffect(() => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2; ctx.lineCap = "round";
    const pos = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) * (c.width / r.width),
        y: (e.clientY - r.top) * (c.height / r.height),
      };
    };

    const down = (e: PointerEvent) => {
      drawing.current = true; has.current = true;
      const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y);
    };
    const move = (e: PointerEvent) => {
      if (!drawing.current) return;
      const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke();
    };
    const up = () => { drawing.current = false; onChange(has.current ? c.toDataURL("image/png") : null); };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [onChange]);

  const clear = () => {
    const c = ref.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    has.current = false;
    onChange(null);
  };

  return (
    <div className="space-y-2">
      <Label>Draw your signature</Label>
      <canvas ref={ref} width={460} height={140} className="w-full h-36 border-2 border-dashed rounded-md bg-background touch-none" />
      <button type="button" onClick={clear} className="text-xs text-muted-foreground underline">Clear</button>
    </div>
  );
}

