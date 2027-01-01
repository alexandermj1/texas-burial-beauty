import { listSellerFiles } from "@/lib/sellerFiles";
import { reportLeadConversion } from "@/lib/adsConversions";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ArrowLeft, Check, Upload, Lock, X, FileText, User, MapPin, FileSignature, Paperclip } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { trackSellerHeadlineSaved } from "@/components/seller/headlineTest";
import { sellerFormOrder, sellerFormTest, trackSellerForm, type SellerFormTest, type SellerScreen } from "@/components/seller/formTest";
import { trackSellPageForm } from "@/components/seller/pageTests";
import { progressLabel, progressTest, trackProgress, type ProgressTest } from "@/lib/progressTest";
import { splitStart } from "@/lib/splitTest";
import { formPage, useFormTimer } from "@/lib/formTimer";
import CemeteryPicker from "@/components/CemeteryPicker";
import PropertyPicker from "@/components/buyer/PropertyPicker";
import { properties, describeChoice, type Choice } from "@/components/buyer/properties";
import PhoneUploadQR from "@/components/PhoneUploadQR";

import { useNavigate, useSearchParams } from "@/lib/router-compat";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { validateEmail } from "@/lib/emailValidation";
import singlePlotImg from "@/assets/property-types/single-plot.png";
import nicheImg from "@/assets/property-types/cremation-niche.png";
import cryptImg from "@/assets/property-types/mausoleum.png";
import familyEstateImg from "@/assets/property-types/family-estate.png";


interface UploadedFile {
  path: string;
  name: string;
  size: number;
  type: string;
}

const MAX_FILE_MB = 20;
const ALLOWED = /\.(pdf|png|jpe?g|webp|heic|tiff?|gif|docx?|txt)$/i;

const propertyTypeOptions = [
  { value: "Burial Plot(s)", label: "Burial Plot", desc: "Traditional in-ground burial", image: singlePlotImg },
  { value: "Niche(s)", label: "Niche", desc: "Cremated remains in a columbarium", image: nicheImg },
  { value: "Crypt / Mausoleum", label: "Crypt / Mausoleum", desc: "Above-ground entombment", image: cryptImg },
  { value: "Family Estate", label: "Family Estate", desc: "Larger multi-space property", image: familyEstateImg },
  { value: "Other", label: "Other", desc: "Tell us what you have", image: null as string | null },
];

/** How the 3D chooser's types are saved: the form's own categories where one fits, otherwise "Other" with the type's name. */
const SELLER_TYPE: Record<string, string> = { plot: "Burial Plot(s)", niche: "Niche(s)", crypt: "Crypt / Mausoleum", estate: "Family Estate" };

const guarantees = [
  "100% free, no obligation",
  "Response within 24 hours",
  "You stay in control",
];

const steps = [
  { id: 0, label: "About you", icon: User },
  { id: 1, label: "Property", icon: MapPin },
  { id: 2, label: "Ownership", icon: FileSignature },
  { id: 3, label: "Documents", icon: Paperclip },
] as const;

const SellerQuoteForm = ({
  defaultCemetery = "",
  compact = false,
  editorial = false,
  onEngage,
}: {
  defaultCemetery?: string;
  compact?: boolean;
  editorial?: boolean;
  /** Fires once the visitor moves past the first step, so hosts can give the form more room. */
  onEngage?: (started: boolean) => void;
} = {}) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [step, setStep] = useState(0);
  // The chapter form draws one of three orders per browser; the server and first paint hold the original.
  const hydrated = useHydrated();
  const [searchParams] = useSearchParams();
  const test = useMemo<SellerFormTest>(
    () => (hydrated ? sellerFormTest(searchParams.get("sellform")) : { version: "A", measured: false }),
    [hydrated, searchParams],
  );
  const order = sellerFormOrder[test.version];
  // How progress is worded is its own draw, shared with the buyer form.
  const progressWording = useMemo<ProgressTest>(
    () => (hydrated && editorial ? progressTest(searchParams.get("progress")) : splitStart("A")),
    [hydrated, editorial, searchParams],
  );
  // C and D share the four grouped screens; D opens on the 3D chooser.
  const grouped = test.version === "C" || test.version === "D";
  const [choice, setChoice] = useState<Choice | null>(null);
  const [plainTypes, setPlainTypes] = useState(false);
  useEffect(() => { if (editorial) trackSellerForm(test, "shown"); }, [editorial, test]);

  useEffect(() => {
    onEngage?.(step > 0);
  }, [step, onEngage]);
  const formTimer = useFormTimer();
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Stable id so all uploads land under one submission folder even before save.
  const [intakeId] = useState(() => crypto.randomUUID());
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    cemetery: defaultCemetery,
    cemeteryIsCustom: false,
    propertyType: "",
    propertyTypeOther: "",
    spaces: "",
    section: "",
    lotNumber: "",
    details: "",
    deedOwnerNames: "",
    deedOwnersStatus: "",
    relationshipToOwner: "",
    purchaseInfo: "",
  });


  const handleFiles = async (picked: FileList | null) => {
    if (!picked || picked.length === 0) return;
    setUploading(true);
    const next: UploadedFile[] = [];
    for (const f of Array.from(picked)) {
      if (f.size > MAX_FILE_MB * 1024 * 1024) {
        toast({ title: `${f.name} is too large`, description: `Max ${MAX_FILE_MB}MB per file.`, variant: "destructive" });
        continue;
      }
      if (!ALLOWED.test(f.name)) {
        toast({ title: `${f.name} type not allowed`, description: "PDF, image, or document files only.", variant: "destructive" });
        continue;
      }
      const safeName = f.name.replace(/[^\w.\-]+/g, "_");
      const path = `public-intake/${intakeId}/${Date.now()}-${safeName}`;
      const { error: upErr } = await supabase.storage.from("customer-files").upload(path, f, { contentType: f.type || undefined, upsert: false });
      if (upErr) {
        toast({ title: `Couldn't upload ${f.name}`, description: upErr.message, variant: "destructive" });
        continue;
      }
      next.push({ path, name: f.name, size: f.size, type: f.type });
    }
    setFiles(prev => [...prev, ...next]);
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeFile = async (path: string) => {
    await supabase.storage.from("customer-files").remove([path]);
    setFiles(prev => prev.filter(f => f.path !== path));
  };

  // Pick up anything the seller sent from their phone via the QR code.
  useEffect(() => {
    let cancelled = false;
    const poll = async () => {
      const data = await listSellerFiles("customer-files", `public-intake/${intakeId}`);
      if (cancelled || !data) return;
      setFiles(prev => {
        const known = new Set(prev.map(f => f.path));
        const incoming = data
          .filter(o => o.name && !known.has(`public-intake/${intakeId}/${o.name}`))
          .map(o => ({
            path: `public-intake/${intakeId}/${o.name}`,
            name: o.name.replace(/^\d{10,}-/, ""),
            size: o.size,
            type: "",
          }));
        return incoming.length ? [...prev, ...incoming] : prev;
      });
    };
    const t = setInterval(poll, 5000);
    return () => { cancelled = true; clearInterval(t); };
  }, [intakeId]);

  const validateStep = (s: number): string | null => {
    if (s === 0) {
      if (!form.name.trim()) return "Please enter your name.";
      if (!form.email.trim()) return "Please enter your email.";
      const check = validateEmail(form.email);
      if (check.ok !== true) return check.error;
    }
    if (s === 1) {
      if (!form.cemetery.trim()) return form.cemeteryIsCustom
        ? "Please type your cemetery name."
        : "Please select your cemetery from the list.";
      if (!form.propertyType) return "Please choose a property type.";
      if (!form.section.trim()) return "Please enter the section or garden name.";
    }

    return null;
  };

  const next = () => {
    const err = validateStep(step);
    if (err) { toast({ title: err, variant: "destructive" }); return; }
    if (step < steps.length - 1) window.__lovableEvents?.track?.("project.seller_form_step_reached", { step: step + 2, layout: "standard" });
    setStep(s => Math.min(s + 1, steps.length - 1));
  };
  const back = () => setStep(s => Math.max(s - 1, 0));

  const composedSection = () => {
    const sec = form.section.trim();
    const lot = form.lotNumber.trim();
    if (sec && lot) return `${sec} · Lot/Space ${lot}`;
    return sec || lot || "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Guard: only submit from the final step.
    // Note: editorial mode uses a different step count, so don't gate on steps.length here.
    // Re-validate the gated steps before final send.
    for (const s of [0, 1]) {
      const err = validateStep(s);
      if (err) { if (!editorial) setStep(s); toast({ title: err, variant: "destructive" }); return; }
    }
    setLoading(true);
    const { error } = await supabase.from("contact_submissions" as any).insert({
      id: intakeId,
      source: "seller_quote",
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      cemetery: form.cemetery.trim(),
      // Keep the customer's exact wording when they typed their own cemetery —
      // staff match it to a directory profile from the CRM (no auto-matching).
      cemetery_original: form.cemeteryIsCustom ? form.cemetery.trim() : null,
      property_type: form.propertyType === "Other" && form.propertyTypeOther.trim() ? form.propertyTypeOther.trim() : form.propertyType,
      spaces: form.spaces || null,
      section: composedSection() || null,
      // The 3D chooser's extra specifics (depth, arrangement) ride along with the seller's own note.
      details: [choice && describeChoice(choice) && `Chosen in the 3D view: ${properties[choice.index]!.name} · ${describeChoice(choice)}`, form.details.trim()].filter(Boolean).join("\n") || null,
      deed_owner_names: form.deedOwnerNames.trim() || null,
      deed_owners_status: form.deedOwnersStatus || null,
      relationship_to_owner: form.relationshipToOwner.trim() || null,
      purchase_info: form.purchaseInfo.trim() || null,
      seller_attachments: files,
      form_seconds: formTimer.seconds(),
      form_page: formPage(),
      created_at: new Date().toISOString(),
    });
    if (error) {
      toast({ title: "Something went wrong", description: "Please call or email us directly.", variant: "destructive" });
      setLoading(false);
      return;
    }
    const { error: emailError } = await supabase.functions.invoke("inquiry-notification-email", { body: { submission_id: intakeId } });
    if (emailError) console.warn("inquiry email failed", emailError);
    // Branded thank-you to the customer (asks for the deed if none uploaded).
    const { error: thankYouError } = await supabase.functions.invoke("seller-thankyou-email", { body: { submission_id: intakeId } });
    if (thankYouError) console.warn("thank-you email failed", thankYouError);
    if (files.length > 0) {
      const { error: attachError } = await supabase.functions.invoke("attach-seller-files", { body: { submission_id: intakeId } });
      if (attachError) console.warn("attach-seller-files failed", attachError);
    }
    setForm({ name: "", email: "", phone: "", cemetery: "", cemeteryIsCustom: false, propertyType: "", propertyTypeOther: "", spaces: "", section: "", lotNumber: "", details: "", deedOwnerNames: "", deedOwnersStatus: "", relationshipToOwner: "", purchaseInfo: "" });
    setFiles([]);
    setLoading(false);
    reportLeadConversion("seller", intakeId);
    window.__lovableEvents?.track?.("project.seller_form_sent", { layout: editorial ? "editorial" : "standard" });
    if (editorial) trackSellerForm(test, "saved", { deed: files.length > 0 });
    trackSellerHeadlineSaved();
    if (editorial) { trackProgress(progressWording, "seller", "saved"); trackSellPageForm("saved"); }
    navigate("/thank-you");
  };

  const inputCls =
    "w-full h-12 px-4 rounded-xl bg-background border border-border/60 text-foreground text-[15px] " +
    "placeholder:text-muted-foreground transition-all " +
    "focus:outline-hidden focus:ring-2 focus:ring-primary/30 focus:border-primary/40";

  const textareaCls =
    "w-full px-4 py-3 rounded-xl bg-background border border-border/60 text-foreground text-[15px] " +
    "placeholder:text-muted-foreground transition-all resize-none " +
    "focus:outline-hidden focus:ring-2 focus:ring-primary/30 focus:border-primary/40";

  const labelCls = "block text-[11px] font-medium tracking-[0.12em] uppercase text-muted-foreground mb-2";

  const progress = ((step + 1) / steps.length) * 100;
  const isLast = step === steps.length - 1;

  // ============================================================
  // EDITORIAL MODE — one chapter at a time, magazine-style.
  // Reuses all state/handlers above; just a different presentation.
  // ============================================================
  if (editorial) {
    const line = "w-full bg-transparent border-0 border-b border-foreground/25 focus:border-primary focus:ring-0 focus:outline-hidden font-display text-foreground placeholder:text-foreground/25 placeholder:italic";
    const tag = "block text-[10px] tracking-[0.3em] uppercase text-foreground/55 font-bold mb-3";
    const optional = <span className="normal-case tracking-normal italic text-foreground/45">— optional</span>;
    const accent = (text: string) => <span className="italic font-medium text-primary">{text}</span>;

    const nameInput = (big: boolean) => (
      <input
        id="seller-name"
        aria-label="Your name"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        placeholder="Maria Alvarez"
        maxLength={100}
        className={`${line} ${big ? "text-3xl md:text-5xl py-3" : "text-2xl md:text-3xl py-2"}`}
      />
    );
    const contactInputs = (focus: boolean) => (
      <div className="space-y-8">
        <div>
          <label htmlFor="seller-email" className={tag}>Email</label>
          <input
            id="seller-email" autoFocus={focus} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com" maxLength={255}
            className={`${line} text-2xl md:text-3xl py-2`}
          />
        </div>
        <div>
          <label htmlFor="seller-phone" className={tag}>Phone {optional}</label>
          <input
            id="seller-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="(555) 123-4567" maxLength={20}
            className={`${line} text-2xl md:text-3xl py-2`}
          />
        </div>
      </div>
    );
    const cemeteryInput = (focus: boolean) => (
      <CemeteryPicker
        variant="editorial"
        autoFocus={focus}
        value={form.cemetery}
        isCustom={form.cemeteryIsCustom}
        onChange={(name, isCustom) => setForm({ ...form, cemetery: name, cemeteryIsCustom: isCustom })}
      />
    );
    const typeCards = (
      <>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {propertyTypeOptions.map((t) => {
            const active = form.propertyType === t.value;
            return (
              <button type="button" key={t.value} aria-pressed={active} onClick={() => setForm({ ...form, propertyType: t.value })}
                className={`group relative text-left rounded-2xl border overflow-hidden transition-all ${
                  active
                    ? "border-primary bg-primary/5 shadow-md ring-1 ring-primary/30"
                    : "border-border/60 bg-background hover:border-primary/50 hover:bg-primary/[0.03]"
                }`}>
                <div className="aspect-[4/3] w-full flex items-center justify-center bg-[hsl(var(--sand-light))]/60 overflow-hidden">
                  {t.image ? (
                    <img src={t.image} alt="" className="w-full h-full object-contain p-3 mix-blend-multiply transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <span className="font-display italic text-4xl text-foreground/40">?</span>
                  )}
                </div>
                <div className="px-3 py-2.5 border-t border-border/40">
                  <div className={`text-sm font-medium leading-tight ${active ? "text-primary" : "text-foreground"}`}>{t.label}</div>
                  <div className="text-[11px] text-foreground/55 leading-snug mt-0.5">{t.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
        {form.propertyType === "Other" && (
          <div>
            <label htmlFor="seller-type-other" className={tag}>Tell us what you have</label>
            <input id="seller-type-other" autoFocus value={form.propertyTypeOther} onChange={(e) => setForm({ ...form, propertyTypeOther: e.target.value })}
              placeholder="e.g. Lawn crypt, veterans niche, scattering garden…" maxLength={150}
              className={`${line} text-2xl py-2`} />
          </div>
        )}
      </>
    );
    const placeInputs = (
      <>
        <div>
          <label htmlFor="seller-section" className={tag}>Section / Garden name</label>
          <input id="seller-section" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}
            placeholder="e.g. Garden of Peace" maxLength={100}
            className={`${line} text-2xl py-2`} />
        </div>
        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="seller-spaces" className={tag}># of spaces {optional}</label>
            <input id="seller-spaces" type="number" min={1} max={20} value={form.spaces} onChange={(e) => setForm({ ...form, spaces: e.target.value })}
              placeholder="2"
              className={`${line} text-2xl py-2`} />
          </div>
          <div>
            <label htmlFor="seller-lot" className={tag}>Lot / Space # {optional}</label>
            <input id="seller-lot" value={form.lotNumber} onChange={(e) => setForm({ ...form, lotNumber: e.target.value })}
              placeholder="e.g. Lot 14, Space 2" maxLength={100}
              className={`${line} text-2xl py-2`} />
          </div>
        </div>
      </>
    );
    const ownershipInputs = (
      <div className="space-y-7">
        <div>
          <label htmlFor="seller-deed-names" className={tag}>Names on the deed</label>
          <input id="seller-deed-names" value={form.deedOwnerNames} onChange={(e) => setForm({ ...form, deedOwnerNames: e.target.value })}
            placeholder="e.g. John A. Smith and Mary B. Smith" maxLength={300}
            className={`${line} text-xl md:text-2xl py-2`} />
        </div>
        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <label htmlFor="seller-owners-living" className={tag}>Are owners living?</label>
            <select id="seller-owners-living" value={form.deedOwnersStatus} onChange={(e) => setForm({ ...form, deedOwnersStatus: e.target.value })}
              className="w-full bg-transparent border-0 border-b border-foreground/25 focus:border-primary focus:ring-0 focus:outline-hidden font-display text-xl text-foreground py-2 cursor-pointer">
              <option value="">Select…</option>
              <option value="All living">All living</option>
              <option value="Some living, some deceased">Some living, some deceased</option>
              <option value="All deceased">All deceased</option>
              <option value="Unsure">Unsure</option>
            </select>
          </div>
          <div>
            <label htmlFor="seller-relationship" className={tag}>Your relationship</label>
            <input id="seller-relationship" value={form.relationshipToOwner} onChange={(e) => setForm({ ...form, relationshipToOwner: e.target.value })}
              placeholder="Daughter, Spouse, Executor" maxLength={150}
              className={`${line} text-xl py-2`} />
          </div>
        </div>
        <div>
          <label htmlFor="seller-purchase-info" className={tag}>Deed records {optional}</label>
          <textarea id="seller-purchase-info" value={form.purchaseInfo} onChange={(e) => setForm({ ...form, purchaseInfo: e.target.value })}
            placeholder="When was it purchased, for what amount, and what records do you have?" rows={2} maxLength={1000}
            className="w-full bg-transparent border-b border-foreground/25 focus:border-primary focus:ring-0 focus:outline-hidden text-base text-foreground placeholder:text-foreground/40 italic resize-none py-2" />
        </div>
      </div>
    );
    const detailsInput = (
      <div>
        <label htmlFor="seller-details" className={tag}>Anything else we should know {grouped && optional}</label>
        <textarea id="seller-details" value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })}
          placeholder="Reason for selling, preferred timeline, questions…" rows={grouped ? 2 : 3} maxLength={1000}
          className="w-full bg-transparent border-b border-foreground/25 focus:border-primary focus:ring-0 focus:outline-hidden text-base text-foreground placeholder:text-foreground/40 italic resize-none py-2" />
      </div>
    );
    // `later` is the shorter box on the closing screen of version C: the deed can follow by email.
    const uploadBox = (later: boolean) => (
      <div className="rounded-2xl border border-primary/25 bg-primary/[0.04] p-5">
        <div className="flex items-center gap-2 mb-3">
          <Lock className="w-4 h-4 text-primary shrink-0" />
          <span className="text-[11px] tracking-[0.25em] uppercase font-bold text-primary">{later ? "Your deed or proof of purchase" : "Secure broker portal"}</span>
        </div>
        {later ? (
          <p className="text-[13px] text-foreground/70 leading-relaxed mb-4">
            A clear photo or scan of the deed, certificate of ownership or original purchase records lets us prepare your valuation sooner. Don't have it to hand? Send your request now and we'll email you how to send it later.
          </p>
        ) : (
          <>
            <p className="text-[13px] text-foreground/70 leading-relaxed mb-4">
              Please upload a clear copy of the deed, certificate of ownership, or original purchase records. This is the only document we need right now — it helps us prepare your valuation and we'll need it from you to move forward.
            </p>
            <p className="text-[13px] text-foreground/70 leading-relaxed mb-4">
              If you do not have the deed, please contact your cemetery and they can provide you with an alternative or a copy of the document.
            </p>
          </>
        )}
        <label htmlFor="seller-attachments-ed"
          className="flex items-center gap-3 w-full px-4 py-4 rounded-xl border border-dashed border-primary/40 bg-background hover:border-primary hover:bg-primary/5 transition-colors cursor-pointer">
          <Upload className="w-4 h-4 text-primary" />
          <span className="text-sm text-foreground">
            {uploading ? "Uploading securely…" : "Upload deed or proof of purchase"}
            {!later && <span className="italic text-foreground/55"> — required</span>}
          </span>
          <input ref={fileInputRef} id="seller-attachments-ed" type="file" multiple
            accept=".pdf,.png,.jpg,.jpeg,.webp,.heic,.tif,.tiff,.gif,.doc,.docx,.txt,image/*,application/pdf"
            className="hidden" onChange={(e) => handleFiles(e.target.files)} disabled={uploading} />
        </label>
        <div className="hidden sm:block"><PhoneUploadQR intakeId={intakeId} /></div>
        {files.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {files.map((f) => (
              <li key={f.path} className="flex items-center gap-2 text-xs text-foreground/70">
                <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
                <span className="truncate flex-1">{f.name}</span>
                <span className="text-[10px] uppercase tracking-wider text-primary/70 font-bold">Encrypted</span>
                <button type="button" onClick={() => removeFile(f.path)} className="hover:text-destructive" aria-label={`Remove ${f.name}`}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );

    const needName = () => (!form.name.trim() ? "Please enter your name." : null);
    const needEmail = () => {
      if (!form.email.trim()) return "Please enter your email.";
      const check = validateEmail(form.email);
      return check.ok === true ? null : check.error;
    };
    const needCemetery = () => (!form.cemetery.trim()
      ? (form.cemeteryIsCustom ? "Please type your cemetery name." : "Please select your cemetery from the list.")
      : null);
    const needType = () => {
      if (!form.propertyType) return "Please choose a property type.";
      if (form.propertyType === "Other" && !form.propertyTypeOther.trim()) return "Please tell us what kind of property.";
      return null;
    };
    const needSection = () => (!form.section.trim() ? "Please enter the section or garden name." : null);

    type Screen = { chapter: string; title: React.ReactNode; helper: string; body: React.ReactNode; validate?: () => string | null };
    const first = order[0];
    const screens: Record<SellerScreen, Screen> = {
      name: test.version === "B"
        ? { chapter: "About you", title: <>Who should we send your {accent("valuation")} to?</>, helper: "Just your name for now.", validate: needName, body: nameInput(true) }
        : { chapter: "About you", title: <>Let's start with your {accent("name.")}</>, helper: "Just your name for now — we'll ask about the plot in a moment.", validate: needName, body: nameInput(true) },
      contact: {
        chapter: "About you", title: <>Where should we send your {accent("valuation?")}</>,
        helper: "Email is required. A phone number helps but isn't mandatory.", validate: needEmail, body: contactInputs(true),
      },
      cemetery: {
        chapter: "The property", title: <>Which {accent("cemetery")} is it in?</>,
        helper: "Pick from the list so we can match it to our records. If yours isn't shown, tap \"My cemetery isn't listed\".",
        validate: needCemetery, body: cemeteryInput(first !== "cemetery"),
      },
      kind: {
        chapter: "The property", title: <>And what {accent("kind")} of property?</>,
        helper: "Pick a type, tell us the section or garden name, and how many spaces.",
        validate: () => needType() ?? needSection(), body: <div className="space-y-7">{typeCards}{placeInputs}</div>,
      },
      type: {
        chapter: "The property", title: <>What {accent("kind")} of property are you selling?</>,
        helper: "Pick the closest match. Your valuation is free, and nothing is listed until you say so.",
        validate: needType, body: <div className="space-y-7">{typeCards}</div>,
      },
      model: plainTypes
        ? { chapter: "The property", title: <>What {accent("kind")} of property are you selling?</>, helper: "Pick the closest match, or choose Other and tell us what you have.", validate: needType, body: <div className="space-y-7">{typeCards}</div> }
        : { chapter: "The property", title: <>What {accent("kind")} of property are you selling?</>, helper: "Turn the model to look around it, browse the other types, and set how many spaces you own.", validate: needType,
            body: (
              <PropertyPicker seller saved={choice} onChoose={(next) => {
                if (!next) { setPlainTypes(true); return; }
                const picked = properties[next.index]!;
                const known = SELLER_TYPE[picked.type];
                setChoice(next);
                setForm({ ...form, propertyType: known ?? "Other", propertyTypeOther: known ? "" : picked.name, spaces: String(next.count) });
                advance();
              }} />
            ) },
      place: grouped
        ? { chapter: "The property", title: <>Where is {accent("it?")}</>, helper: "The cemetery and the section or garden name are all we need here. Add the rest if you have it.",
            validate: () => needCemetery() ?? needSection(), body: <div className="space-y-7">{cemeteryInput(false)}{placeInputs}</div> }
        : { chapter: "The property", title: <>Which {accent("section")} or garden is it in?</>, helper: "The section or garden name is on your deed. The number of spaces and the lot number help if you have them.",
            validate: needSection, body: <div className="space-y-7">{placeInputs}</div> },
      ownership: {
        chapter: "Ownership", title: <>Who is on the {accent("deed?")}</>,
        helper: "These help us confirm ownership. Leave blank if you're not sure — we'll follow up.", body: ownershipInputs,
      },
      deed: {
        chapter: test.version === "B" ? "Final step" : "Your deed",
        title: test.version === "B" ? <>Last step: upload your {accent("deed")} or proof of purchase</> : <>Upload your {accent("deed")} or proof of purchase</>,
        helper: "The only document we need at this stage is a copy of the deed or proof of purchase for the cemetery plot. This helps us put together an accurate valuation, and we'll need it from you to move forward.",
        body: <div className="space-y-7">{detailsInput}{uploadBox(false)}</div>,
      },
      finish: {
        chapter: "Final step", title: <>Where should we send your {accent("valuation?")}</>,
        helper: "Your valuation is free, and we reply by email within 24 hours.",
        validate: () => needName() ?? needEmail(),
        body: (
          <div className="space-y-8">
            <div>
              <label htmlFor="seller-name" className={tag}>Your name</label>
              {nameInput(false)}
            </div>
            {contactInputs(false)}
            {uploadBox(true)}
            {detailsInput}
          </div>
        ),
      },
    };
    const sections = order.map((k) => screens[k]);

    const totalEd = sections.length;
    const current = sections[step] ?? sections[0];
    const isLastEd = step === totalEd - 1;

    const onModel = order[step] === "model" && !plainTypes;
    const advance = () => {
      if (step < totalEd - 1) {
        window.__lovableEvents?.track?.("project.seller_form_step_reached", { step: step + 2, layout: "editorial" });
        if (step === 0) { trackSellerForm(test, "started"); trackProgress(progressWording, "seller", "started"); trackSellPageForm("started"); }
        trackSellerForm(test, "screen", { screen: order[step + 1]! });
      }
      setStep((s) => Math.min(s + 1, totalEd - 1));
    };
    const goNext = () => {
      const err = current!.validate?.();
      if (err) { toast({ title: err, variant: "destructive" }); return; }
      advance();
    };
    const goBack = () => setStep((s) => Math.max(s - 1, 0));

    const onKeyDown: React.KeyboardEventHandler = (e) => {
      // Never auto-submit on Enter anywhere in the form.
      if (e.key === "Enter" && !e.shiftKey && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        e.stopPropagation();
        if (!isLastEd && !onModel) goNext();
        // On the last step, do nothing — user must explicitly click Send.
      }
    };

    const triggerSubmit = (e: React.MouseEvent<HTMLButtonElement>) => {
      // Explicit click only — bypass any form-level submit pathway.
      // Send the visitor back to the first screen that still needs an answer, whatever the order.
      const missing = sections.findIndex((sec) => sec.validate?.());
      if (missing >= 0) { setStep(missing); toast({ title: sections[missing]!.validate!()!, variant: "destructive" }); return; }
      handleSubmit(e as unknown as React.FormEvent);
    };

    return (
      <form
        id="quote-form"
        {...formTimer.bind}
        onSubmit={(e) => e.preventDefault()}
        onKeyDown={onKeyDown}
        className={hydrated ? "relative" : "relative invisible"}
      >
        {/* Chapter tag */}
        <div className="flex items-center gap-3 mb-7">
          <span className="w-9 h-9 rounded-full bg-primary text-primary-foreground font-display italic text-base flex items-center justify-center shadow-xs">
            {step + 1}
          </span>
          <span className="text-[10px] tracking-[0.3em] uppercase font-bold text-accent">{current!.chapter}</span>
          <span className="ml-auto text-[10px] tracking-[0.25em] uppercase font-bold text-foreground/40">
            {progressWording.version === "A"
              ? <>{String(step + 1).padStart(2, "0")} <span className="italic font-normal">of</span> {String(totalEd).padStart(2, "0")}</>
              : isLastEd && current!.chapter === "Final step" ? "Almost done" : progressLabel(progressWording.version, step + 1, totalEd, "about 2 minutes")}
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="font-display text-4xl md:text-5xl lg:text-6xl text-foreground leading-[1.05] tracking-tight mb-4">
              {current!.title}
            </h2>
            <p className="text-sm md:text-base text-foreground/65 leading-relaxed mb-10 max-w-xl">{current!.helper}</p>

            <div className="mb-10">{current!.body}</div>
          </motion.div>
        </AnimatePresence>

        {/* Footer: OK button + thin progress */}
        <div className="flex items-center gap-5 flex-wrap">
          {isLastEd ? (
            <button type="button" onClick={triggerSubmit} disabled={loading}
              className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-primary text-primary-foreground font-medium text-sm tracking-wide hover:opacity-90 transition-all disabled:opacity-50 shadow-md shadow-primary/30">
              {loading ? "Submitting…" : "Send my valuation request"}
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          ) : onModel ? null : (
            <button type="button" onClick={goNext}
              className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-primary text-primary-foreground font-medium text-sm tracking-wide hover:opacity-90 transition-all shadow-md shadow-primary/20">
              OK <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          )}
          {!isLastEd && !onModel && (
            <span className="text-xs text-foreground/55">
              press <kbd className="font-mono font-bold text-foreground/80">Enter</kbd> ↵
            </span>
          )}
          {step > 0 && (
            <button type="button" onClick={goBack}
              className="ml-auto text-xs text-foreground/55 hover:text-foreground transition-colors inline-flex items-center gap-1">
              <ArrowLeft className="w-3 h-3" /> Back
            </button>
          )}
        </div>

        {/* Thin progress line */}
        <div className="mt-8 h-px w-full bg-foreground/10 relative overflow-hidden">
          <motion.div
            className="absolute inset-y-0 left-0 bg-primary"
            initial={false}
            animate={{ width: `${((step + 1) / totalEd) * 100}%` }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />
        </div>
      </form>
    );
  }


  return (
    <section
      className={
        compact
          ? ""
          : "relative py-20 md:py-28 overflow-hidden bg-[hsl(var(--sand-light))]"
      }
      id="quote-form"
    >
      {!compact && (
        <>
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-[hsl(var(--sage-light))]/50 to-transparent pointer-events-none"
          />
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-[hsl(var(--terracotta-light))]/20 to-transparent pointer-events-none"
          />
        </>
      )}



      <div className={compact ? "" : "relative container mx-auto px-6"}>
        {/* Centered intro */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-2xl mx-auto text-center mb-12"
        >
          <div className="inline-flex items-center gap-3 mb-5">
            <span className="h-px w-8 bg-primary/40" />
            <p className="text-primary font-semibold text-[10px] tracking-[0.3em] uppercase">
              Free Valuation
            </p>
            <span className="h-px w-8 bg-primary/40" />
          </div>
          <h2 className="font-display text-4xl md:text-6xl text-foreground leading-[1.05] mb-5 tracking-tight">
            Get your{" "}
            <span className="italic text-primary">free valuation.</span>
          </h2>
          <p className="text-muted-foreground text-base md:text-lg font-light leading-relaxed">
            Four quick steps. Takes about two minutes — we'll respond within 24 hours.
          </p>

          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2 mt-6">
            {guarantees.map((g) => (
              <li key={g} className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                <Check className="w-3.5 h-3.5 text-primary" strokeWidth={2.5} />
                {g}
              </li>
            ))}
          </ul>
        </motion.div>

        {/* Card wrapper with offset decorative layer for stand-out */}
        <div className="max-w-4xl mx-auto relative">
          {/* Decorative offset glows */}
          <div aria-hidden className="hidden md:block absolute -inset-3 rounded-[2.25rem] border border-primary/15 -z-10" />

          <motion.form
            {...formTimer.bind}
            onSubmit={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              // Prevent Enter from auto-submitting or advancing — user must click.
              if (e.key === "Enter" && !(e.target instanceof HTMLTextAreaElement)) {
                e.preventDefault();
              }
            }}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative bg-background/95 backdrop-blur-md rounded-[2rem] border border-border/70 shadow-xl shadow-foreground/5 overflow-hidden ring-1 ring-foreground/5"
          >


            {/* Stepper header */}
            <div className="px-6 md:px-10 pt-7 pb-5 border-b border-border/40">
              <div className="flex items-center justify-between mb-4">
                <ol className="flex items-center gap-2 sm:gap-4 flex-1">
                  {steps.map((s, i) => {
                    const Icon = s.icon;
                    const active = i === step;
                    const done = i < step;
                    return (
                      <li key={s.id} className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                        <button
                          type="button"
                          onClick={() => i < step && setStep(i)}
                          disabled={i > step}
                          className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-semibold transition-all border ${
                            active
                              ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/30 scale-110"
                              : done
                              ? "bg-primary/15 text-primary border-primary/30 cursor-pointer hover:bg-primary/25"
                              : "bg-muted text-muted-foreground border-border/60"
                          }`}
                          aria-label={`Step ${i + 1}: ${s.label}`}
                        >
                          {done ? <Check className="w-4 h-4" strokeWidth={3} /> : <Icon className="w-4 h-4" />}
                        </button>
                        <div className="hidden sm:flex flex-col min-w-0">
                          <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Step {i + 1}</span>
                          <span className={`text-xs font-medium truncate ${active ? "text-foreground" : "text-muted-foreground"}`}>{s.label}</span>
                        </div>
                        {i < steps.length - 1 && (
                          <div className="hidden sm:block flex-1 h-px bg-border/60 mx-1" />
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>
              {/* Progress bar (mobile + universal) */}
              <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-primary to-accent"
                  initial={false}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />
              </div>
            </div>

            {/* Step body */}
            <div className="px-6 md:px-10 py-8 md:py-10 min-h-[360px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.25 }}
                >
                  {step === 0 && (
                    <div>
                      <h3 className="font-display text-2xl text-foreground mb-1">A bit about you</h3>
                      <p className="text-sm text-muted-foreground mb-6">So we know who to reach out to with your valuation.</p>
                      <div className="grid sm:grid-cols-2 gap-5">
                        <div>
                          <label className={labelCls}>Full name</label>
                          <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Maria Alvarez" maxLength={100} />
                        </div>
                        <div>
                          <label className={labelCls}>Email</label>
                          <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" maxLength={255} />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Phone <span className="text-muted-foreground normal-case tracking-normal text-[10px]">— optional</span></label>
                          <input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(555) 123-4567" maxLength={20} />
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 1 && (
                    <div>
                      <h3 className="font-display text-2xl text-foreground mb-1">Your property</h3>
                      <p className="text-sm text-muted-foreground mb-6">Where is it and what kind of property is it?</p>
                      <div className="grid sm:grid-cols-2 gap-5">
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Cemetery</label>
                          <CemeteryPicker
                            value={form.cemetery}
                            isCustom={form.cemeteryIsCustom}
                            onChange={(name, isCustom) => setForm({ ...form, cemetery: name, cemeteryIsCustom: isCustom })}
                          />
                        </div>

                        <div>
                          <label className={labelCls}>Property type</label>
                          <select value={form.propertyType} onChange={(e) => setForm({ ...form, propertyType: e.target.value })} className={inputCls + " cursor-pointer"}>
                            <option value="">Select...</option>
                            {propertyTypeOptions.map((t) => (<option key={t.value} value={t.value}>{t.label}</option>))}
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Number of spaces <span className="text-muted-foreground normal-case tracking-normal text-[10px]">— optional</span></label>
                          <input type="number" min={1} max={20} className={inputCls} value={form.spaces} onChange={(e) => setForm({ ...form, spaces: e.target.value })} placeholder="e.g. 2" />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Section / Garden name</label>
                          <input className={inputCls} value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })} placeholder="e.g. Garden of Peace" maxLength={100} />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Lot # / Space # <span className="text-muted-foreground normal-case tracking-normal text-[10px]">— optional</span></label>
                          <input className={inputCls} value={form.lotNumber} onChange={(e) => setForm({ ...form, lotNumber: e.target.value })} placeholder="e.g. Lot 14, Space 2" maxLength={100} />
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div>
                      <h3 className="font-display text-2xl text-foreground mb-1">Ownership &amp; deed</h3>
                      <p className="text-sm text-muted-foreground mb-6">
                        These help us confirm ownership and prepare an accurate valuation. Leave blank if you're not sure — we'll follow up.
                      </p>
                      <div className="grid sm:grid-cols-2 gap-5">
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Names of all owners listed on the deed</label>
                          <input className={inputCls} value={form.deedOwnerNames} onChange={(e) => setForm({ ...form, deedOwnerNames: e.target.value })} placeholder="e.g. John A. Smith and Mary B. Smith" maxLength={300} />
                        </div>
                        <div>
                          <label className={labelCls}>Are the plot owners currently living?</label>
                          <select value={form.deedOwnersStatus} onChange={(e) => setForm({ ...form, deedOwnersStatus: e.target.value })} className={inputCls + " cursor-pointer"}>
                            <option value="">Select...</option>
                            <option value="All living">All living</option>
                            <option value="Some living, some deceased">Some living, some deceased</option>
                            <option value="All deceased">All deceased</option>
                            <option value="Unsure">Unsure</option>
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Your relationship to the owner(s)</label>
                          <input className={inputCls} value={form.relationshipToOwner} onChange={(e) => setForm({ ...form, relationshipToOwner: e.target.value })} placeholder="e.g. Daughter, Spouse, Executor" maxLength={150} />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Deed / ownership records<span className="text-muted-foreground normal-case tracking-normal text-[10px]"> — describe what you have</span></label>
                          <textarea value={form.purchaseInfo} onChange={(e) => setForm({ ...form, purchaseInfo: e.target.value })} placeholder="When was it purchased, for what amount, and what records do you have?" rows={3} maxLength={1000} className={textareaCls} />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelCls}>Additional details</label>
                          <textarea value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} placeholder="Reason for selling, preferred timeline, anything else we should know…" rows={3} maxLength={1000} className={textareaCls} />
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div>
                      <h3 className="font-display text-2xl text-foreground mb-1">Upload your deed or proof of purchase</h3>
                      <p className="text-sm text-muted-foreground mb-5">The only document we need at this stage is a copy of the deed or proof of purchase for the cemetery plot. This helps us put together an accurate valuation, and we'll need it from you to move forward.</p>

                      <div className="flex items-start gap-2 mb-4 text-xs text-muted-foreground bg-primary/5 border border-primary/15 rounded-xl p-3">
                        <Lock className="w-3.5 h-3.5 mt-0.5 text-primary shrink-0" />
                        <p className="leading-relaxed">
                          <span className="font-medium text-foreground">Confidential &amp; secure.</span>{" "}
                          Files upload directly to our private broker portal. Only our team can see them — never shared, indexed, or sent over email. PDF, JPG, PNG, HEIC, or DOC up to {MAX_FILE_MB}MB each.
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                        A clear photo or scan of the deed, certificate of ownership, or original purchase paperwork is perfect.
                      </p>
                      <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
                        If you do not have the deed, please contact your cemetery and they can provide you with an alternative or a copy of the document.
                      </p>

                      <label
                        htmlFor="seller-attachments"
                        className="flex flex-col items-center justify-center gap-2 w-full py-8 rounded-xl border-2 border-dashed border-border/70 hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer text-center"
                      >
                        <Upload className="w-5 h-5 text-primary" />
                        <span className="text-sm font-medium text-foreground">
                          {uploading ? "Uploading…" : "Upload deed or proof of purchase"}
                        </span>
                        <span className="text-[11px] text-muted-foreground">Click to choose files or drop here — multiple files are fine</span>
                        <input
                          ref={fileInputRef}
                          id="seller-attachments"
                          type="file"
                          multiple
                          accept=".pdf,.png,.jpg,.jpeg,.webp,.heic,.tif,.tiff,.gif,.doc,.docx,.txt,image/*,application/pdf"
                          className="hidden"
                          onChange={(e) => handleFiles(e.target.files)}
                          disabled={uploading}
                        />
                      </label>
                      <div className="hidden sm:block"><PhoneUploadQR intakeId={intakeId} /></div>

                      {files.length > 0 && (
                        <ul className="mt-4 space-y-2">
                          {files.map((f) => (
                            <li key={f.path} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-muted/40 border border-border/40">
                              <FileText className="w-4 h-4 text-primary shrink-0" />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm text-foreground truncate">{f.name}</p>
                                <p className="text-[11px] text-muted-foreground">{(f.size / 1024).toFixed(0)} KB · uploaded</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeFile(f.path)}
                                className="text-muted-foreground hover:text-destructive p-1"
                                aria-label={`Remove ${f.name}`}
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      {/* Mini review */}
                      <div className="mt-6 rounded-xl bg-muted/30 border border-border/50 p-4">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-2">Quick review</p>
                        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
                          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Name</dt><dd className="text-foreground truncate">{form.name || "—"}</dd></div>
                          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Email</dt><dd className="text-foreground truncate">{form.email || "—"}</dd></div>
                          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Cemetery</dt><dd className="text-foreground truncate">{form.cemetery || "—"}</dd></div>
                          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Type</dt><dd className="text-foreground truncate">{form.propertyType || "—"}</dd></div>
                        </dl>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer nav */}
            <div className="px-6 md:px-10 py-5 bg-muted/30 border-t border-border/50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={back}
                disabled={step === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>

              <span className="text-[11px] text-muted-foreground hidden sm:block">
                Step {step + 1} of {steps.length}
              </span>

              {isLast ? (
                <button
                  key="final-submit"
                  type="button"
                  onClick={(e) => handleSubmit(e as unknown as React.FormEvent)}
                  disabled={loading}
                  className="group inline-flex items-center justify-center gap-2 px-7 py-3 bg-primary text-primary-foreground font-medium rounded-full text-sm tracking-wide hover:opacity-90 transition-all disabled:opacity-50 shadow-md shadow-primary/30"
                >
                  {loading ? "Submitting…" : "Request my free valuation"}
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              ) : (
                <button
                  key="continue"
                  type="button"
                  onClick={next}
                  className="group inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground font-medium rounded-full text-sm tracking-wide hover:opacity-90 transition-all shadow-md shadow-primary/20"
                >
                  Continue
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              )}
            </div>
          </motion.form>

          <p className="text-[11px] text-muted-foreground/70 text-center mt-4">
            No spam. No pressure. We'll be in touch once we've reviewed your details.
          </p>
        </div>
      </div>
    </section>
  );
};

export default SellerQuoteForm;
