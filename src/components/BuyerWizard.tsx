import { reportLeadConversion } from "@/lib/adsConversions";
import PropertyPicker from "./buyer/PropertyPicker";
import type { MetroTrial } from "./buyer/metroTrial";
import { assignOpening, measure, type Opening } from "./buyer/opening";
import BundleQuestion from "./buyer/BundleQuestion";
import { bundleTest, bundleTitles, trackBundle, type BundleAnswer, type BundleTest } from "./buyer/bundleTest";
import { contactTest, lastStepTest, lastStepWording, reachLine, trackContact, trackLastStep, type LastStepVersion, type Reach } from "./buyer/lastStepTests";
import { progressLabel, progressTest, trackProgress, type ProgressTest } from "@/lib/progressTest";
import { splitStart, type Split } from "@/lib/splitTest";
import { properties, describeChoice, type Choice } from "./buyer/properties";
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { formPage, useFormTimer } from "@/lib/formTimer";
import { useHydrated } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, MapPin, Phone, CheckCircle, CreditCard, Navigation, Loader2, Search, X } from "lucide-react";
import singlePlotImg from "@/assets/property-types/single-plot.png";
import { averageSavings } from "./buyer/savings";
import nicheImg from "@/assets/property-types/cremation-niche.png";
import cryptImg from "@/assets/property-types/mausoleum.png";
import familyEstateImg from "@/assets/property-types/family-estate.png";
import { useSearchParams, useNavigate } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { useCemeteryRegistry, REGISTRY_REGIONS, type RegistryCemetery } from "@/hooks/useCemeteryRegistry";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { MAX_BUYER_CEMETERIES } from "../../supabase/functions/_shared/cemeteryMatching";
import { METROS } from "./MetroShortcuts";
import { cemeteryThumb } from "@/data/cemeteryThumbs";

// The map library only loads when a buyer reaches the location step.
const LocationMap = lazy(() => import("./buyer/LocationMap"));

type Step = 1 | 2 | 3 | 4 | 5;

const propertyTypes = [
  { id: "plot", label: "Burial Plot", desc: "Traditional in-ground burial", image: singlePlotImg },
  { id: "niche", label: "Niche", desc: "Cremated remains in a columbarium", image: nicheImg },
  { id: "crypt", label: "Crypt / Mausoleum", desc: "Above-ground entombment", image: cryptImg },
  { id: "unsure", label: "Not Sure Yet", desc: "We'll help you decide", image: familyEstateImg },
];

const timelines = [
  { id: "immediate", label: "At-Need (Now)", desc: "I need a property right away" },
  { id: "soon", label: "Within 6 Months", desc: "Planning for the near future" },
  { id: "preneed", label: "Pre-Need (Future)", desc: "No rush — best deal possible" },
];

// Asked of buyers who are planning ahead or buying within six months. Staff always see these
// labels, whichever of the three test wordings the buyer was shown (buyer/BundleQuestion).
const insuranceOptions = [
  { id: "yes", label: "Yes, burial and funeral together", desc: "Save approx. $4,000–$12,000 by bundling" },
  { id: "no", label: "Just the property", desc: "My funeral is already taken care of" },
];

// Region anchor coordinates for "Nearest to me" matching
const regionCenters: Record<string, { lat: number; lng: number }> = {
  "Dallas–Fort Worth": { lat: 32.7767, lng: -96.7970 },
  "Greater Houston":   { lat: 29.7604, lng: -95.3698 },
  "Austin":            { lat: 30.2672, lng: -97.7431 },
  "San Antonio":       { lat: 29.4241, lng: -98.4936 },
  "El Paso & West Texas": { lat: 31.7619, lng: -106.4850 },
  "Central Texas":     { lat: 31.5493, lng: -97.1467 },
  "East Texas":        { lat: 32.3513, lng: -95.3011 },
  "South Texas":       { lat: 27.8006, lng: -97.3964 },
  "West & North Texas":{ lat: 33.5779, lng: -101.8552 },
};

function haversine(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 3959;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

/**
 * The 5-step buyer inquiry wizard, shared by the /buy page and embedded
 * in guides. `variant="page"` renders the sticky footer bar used on /buy;
 * `variant="embedded"` renders a plain footer row suitable for mid-article
 * placement. Submissions are tagged with `source` / `inquiryChannel` so the
 * admin panel can tell where the inquiry came from.
 */
const BuyerWizard = ({
  metroTrial,
  variant = "page",
  alternateOpening = false,
  source = "buy_property_wizard",
  inquiryChannel = "texas_buy_wizard",
}: {
  metroTrial?: MetroTrial | undefined;
  variant?: "page" | "embedded" | undefined;
  alternateOpening?: boolean | undefined;
  source?: string | undefined;
  inquiryChannel?: string | undefined;
}) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<Step>(1);
  // The server always sends the classic opening; a visitor's own version is
  // read from their browser once the page is live, so both renders agree.
  const hydrated = useHydrated();
  const openingPreview = searchParams.get("opening");
  const opening = useMemo<Opening>(() => {
    if (metroTrial) return { version: metroTrial.arm === "C" ? "3d" : "classic" };
    if (!hydrated) return { version: "classic" };
    const assigned = assignOpening(variant === "page" || alternateOpening, openingPreview);
    // Embedded placements share the buyer's opening, but never inflate the /buy experiment.
    return variant === "page" ? assigned : { version: assigned.version };
    // Assigned once per mounted form, as before.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);
  // Which of the three burial-and-funeral wordings this browser sees.
  const bundle = useMemo<BundleTest>(
    () => (hydrated ? bundleTest(searchParams.get("bundle")) : { version: "A", measured: false }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hydrated],
  );
  const bundleSeen = useRef(new Set<string>());
  // Progress wording, contact layout and last-screen wording: three independent draws. The homepage form keeps the originals.
  const testsOn = hydrated && source !== "homepage_buy_wizard";
  const progress = useMemo<ProgressTest>(() => (testsOn ? progressTest(searchParams.get("progress")) : splitStart("A")), [testsOn, searchParams]);
  const contact = useMemo<Split<LastStepVersion>>(() => (testsOn ? contactTest(searchParams.get("contact")) : splitStart("A")), [testsOn, searchParams]);
  const lastStep = useMemo<Split<LastStepVersion>>(() => (testsOn ? lastStepTest(searchParams.get("laststep")) : splitStart("A")), [testsOn, searchParams]);
  const [reach, setReach] = useState<Reach>("email");
  const interactive = opening.version === "3d";
  const formTimer = useFormTimer();
  const [choice, setChoice] = useState<Choice | null>(null);
  const reached = useRef(new Set<number>());
  const previousStep = useRef(step);
  const heading = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if ((!opening.visitor && !metroTrial?.measured) || !heading.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        if (metroTrial?.measured && !reached.current.has(1)) {
          reached.current.add(1);
          window.__lovableEvents?.track?.("project.metro_trial", { arm: metroTrial.arm, metro: metroTrial.metro, stage: "form_seen" });
        }
        void measure(opening, "view");
      }
    }, { threshold: 0.5 });
    observer.observe(heading.current);
    return () => observer.disconnect();
  }, [opening, metroTrial]);
  useEffect(() => {
    if (metroTrial?.measured && (step === 2 || step === 5) && !reached.current.has(step)) {
      reached.current.add(step);
      window.__lovableEvents?.track?.("project.metro_trial", { arm: metroTrial.arm, metro: metroTrial.metro, stage: step === 2 ? "answered" : "contact" });
    }
    if (step === 2) void measure(opening, "answer");
    if (step === 2 && !bundleSeen.current.has("progress")) {
      bundleSeen.current.add("progress");
      trackProgress(progress, "buyer", "started");
    }
    if (step === 5 && !bundleSeen.current.has("last")) {
      bundleSeen.current.add("last");
      trackContact(contact, "shown");
      trackLastStep(lastStep, "shown");
    }
    // Burial-and-funeral test: count the question once when shown and once when answered.
    const asked = selections.timeline === "preneed" || selections.timeline === "soon";
    if (asked && step === 3 && !bundleSeen.current.has("shown")) {
      bundleSeen.current.add("shown");
      trackBundle(bundle, "shown");
    }
    if (asked && step === 5 && selections.insurance && !bundleSeen.current.has("answered")) {
      bundleSeen.current.add("answered");
      trackBundle(bundle, "answered", selections.insurance as BundleAnswer);
    }
    if (interactive && step !== 5 && previousStep.current !== step && (heading.current?.getBoundingClientRect().top ?? 0) < 75) {
      heading.current?.scrollIntoView?.({ block: "start" });
    }
    previousStep.current = step;
  }, [step, interactive, opening, metroTrial]);
  const [locating, setLocating] = useState(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [selections, setSelections] = useState({
    propertyType: "",
    timeline: "",
    insurance: "",
    quantity: "1",
    region: "",
    name: "",
    phone: "",
    email: "",
    note: "",
  });

  // The registry — identical to what the seller form and the admin panel show.
  const { cemeteries, loading: loadingCemeteries } = useCemeteryRegistry();
  const [cemeteryQuery, setCemeteryQuery] = useState("");
  // A buyer can ask about several cemeteries at once; the order they pick them in is kept.
  const [chosenCemeteries, setChosenCemeteries] = useState<string[]>([]);
  const atCemeteryLimit = chosenCemeteries.length >= MAX_BUYER_CEMETERIES;
  const toggleCemetery = (name: string) => setChosenCemeteries(prev =>
    prev.includes(name) ? prev.filter(n => n !== name) : prev.length >= MAX_BUYER_CEMETERIES ? prev : [...prev, name]);

  // Pre-fill from query params (e.g. ?cemetery=...&region=...) — set on first load.
  useEffect(() => {
    const cemParam = searchParams.get("cemetery") || "";
    const regionParam = searchParams.get("region") || "";
    if (cemParam || regionParam) {
      // If passed a cemetery, look up its region from the registry so both align.
      const match = cemParam ? cemeteries.find(c => c.name.toLowerCase() === cemParam.toLowerCase()) : null;
      if (cemParam) setChosenCemeteries(prev => (prev.includes(cemParam) ? prev : [cemParam, ...prev].slice(0, MAX_BUYER_CEMETERIES)));
      setSelections(prev => ({
        ...prev,
        region: match?.region || regionParam || prev.region,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cemeteries.length]);

  const update = (key: string, value: string) => setSelections(prev => ({ ...prev, [key]: value }));

  const pick = (key: string, value: string, nextStep?: Step) => {
    update(key, value);
    if (nextStep) setTimeout(() => setStep(nextStep), 180);
  };

  // Step 3 asks how many spaces (unless the 3D chooser already did) and, for buyers planning ahead, about insurance.
  const preneed = selections.timeline === "preneed" || selections.timeline === "soon";
  const needsDetails = !choice || preneed;
  // Order on screen: type, timeline, location, details, contact (owner moved location ahead of the funeral question, 30 Dec 2026).
  const afterLocation: Step = needsDetails ? 3 : 5;
  const back = () => {
    if (step === 1) return;
    setStep(step === 2 ? 1 : step === 4 ? 2 : step === 3 ? 4 : afterLocation === 3 ? 3 : 4);
  };

  // Region counts
  const regionCounts = useMemo(() => {
    const m: Record<string, number> = {};
    cemeteries.forEach(c => { m[c.region] = (m[c.region] || 0) + 1; });
    return m;
  }, [cemeteries]);

  // Ordered regions: by distance if we have coords, else Houston/Dallas first then by cemetery count
  const orderedRegions = useMemo(() => {
    const list = REGISTRY_REGIONS.filter(r => (regionCounts[r] || 0) > 0);
    if (userCoords) {
      return [...list].sort((a, b) => {
        const ca = regionCenters[a], cb = regionCenters[b];
        if (!ca || !cb) return 0;
        return haversine(userCoords.lat, userCoords.lng, ca.lat, ca.lng) -
               haversine(userCoords.lat, userCoords.lng, cb.lat, cb.lng);
      });
    }
    // Most Texas buyers come from Houston or Dallas — surface those first.
    const priority: Record<string, number> = { "Greater Houston": 0, "Dallas–Fort Worth": 1 };
    return [...list].sort((a, b) => {
      const pa = priority[a] ?? 99;
      const pb = priority[b] ?? 99;
      if (pa !== pb) return pa - pb;
      return (regionCounts[b] || 0) - (regionCounts[a] || 0);
    });
  }, [userCoords, regionCounts]);

  // Cemeteries in the chosen region, narrowed by the search box, nearest first
  // when we know where the buyer is.
  const filteredCemeteries: RegistryCemetery[] = useMemo(() => {
    if (!selections.region) return [];
    const q = cemeteryQuery.trim().toLowerCase();
    let inRegion = cemeteries.filter(c => c.region === selections.region);
    if (q) {
      inRegion = inRegion.filter(c => `${c.name} ${c.city}`.toLowerCase().includes(q));
    }
    if (userCoords) {
      return [...inRegion].sort((a, b) =>
        haversine(userCoords.lat, userCoords.lng, a.lat ?? 0, a.lng ?? 0) -
        haversine(userCoords.lat, userCoords.lng, b.lat ?? 0, b.lng ?? 0)
      );
    }
    return inRegion;
  }, [cemeteries, selections.region, userCoords, cemeteryQuery]);

  // Cemeteries we have our own photograph of lead the list.
  const photoCemeteries = useMemo(() => filteredCemeteries.filter(c => cemeteryThumb(c.name)), [filteredCemeteries]);

  // The rest, grouped by city so a long region reads as a short list of places.
  const cemeteriesByCity = useMemo(() => {
    const m = new Map<string, RegistryCemetery[]>();
    for (const c of filteredCemeteries) {
      if (cemeteryThumb(c.name)) continue;
      const key = c.city || "Elsewhere in Texas";
      m.set(key, [...(m.get(key) ?? []), c]);
    }
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  }, [filteredCemeteries]);


  const findNearest = () => {
    if (!navigator.geolocation) {
      toast({ title: "Location unavailable", description: "Your browser doesn't support geolocation." });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        // Auto-select nearest region
        const nearest = [...Object.entries(regionCenters)].sort(([, a], [, b]) =>
          haversine(coords.lat, coords.lng, a.lat, a.lng) - haversine(coords.lat, coords.lng, b.lat, b.lng)
        )[0]?.[0];
        if (nearest) update("region", nearest);
        setLocating(false);
        toast({ title: "Found you", description: nearest ? `Showing options nearest ${nearest}.` : "Showing nearest options." });
      },
      () => {
        setLocating(false);
        toast({ title: "Location blocked", description: "Allow location access or pick a region below.", variant: "destructive" });
      },
      { timeout: 8000 }
    );
  };

  const steps = [
    { num: 1, label: "Type" },
    { num: 2, label: "Timeline" },
    { num: 4, label: "Location" },
    { num: 3, label: "Details" },
    { num: 5, label: "Contact" },
  ].filter(s => s.num !== 3 || needsDetails);
  const position = steps.findIndex(s => s.num === step) + 1;

  // Only the layouts that offer a text or a call can make the phone number required; email is required in all of them.
  const wantsPhone = contact.version !== "A" && reach !== "email";
  const lastWording = lastStepWording(lastStep.version, chosenCemeteries.length === 1 ? chosenCemeteries[0]! : chosenCemeteries.length > 1 ? "your chosen cemeteries" : "");
  const titles: Record<Step, string> = {
    1: "What type of property are you looking for?",
    2: "When do you need it?",
    3: preneed
      ? bundleTitles[bundle.version]
      : "How many plots do you need?",
    4: "Where in Texas?",
    5: lastWording.title,
  };

  const subtitles: Record<Step, string> = {
    1: "Pick one — we'll tailor the options to suit.",
    2: "This helps us prioritize what to show you.",
    3: preneed
      ? ""
      : "Families often buy side-by-side spaces — we can hold adjacent plots together.",
    4: "Find your area, then choose one or more cemeteries.",
    5: "A member of our team will personally review your request and email them to you, with maps showing where each property is.",
  };

  // The map is for computers only (owner, 30 Dec 2026); decided after the page loads so the server render matches.
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const insuranceLabel = preneed ? insuranceOptions.find(o => o.id === selections.insurance)?.label ?? "" : "";
  // Pins for the chosen area; cemeteries without a saved position are simply left off the map.
  const mapPoints = useMemo(
    () => cemeteries.flatMap(c => c.region === selections.region && c.lat != null && c.lng != null ? [{ name: c.name, lat: c.lat, lng: c.lng }] : []),
    [cemeteries, selections.region],
  );

  const canSubmit = selections.name.trim() && selections.email.trim() && (!wantsPhone || selections.phone.trim());

  const typeLabel = propertyTypes.find(t => t.id === selections.propertyType)?.label
    || (choice ? properties[choice.index]!.name : selections.propertyType);
  const specifics = choice ? describeChoice(choice) : "";
  const submit = async () => {
    setSubmitting(true);
    const timelineLabel = timelines.find(t => t.id === selections.timeline)?.label || selections.timeline;
    const details = [
      `Property type: ${typeLabel}`,
      specifics ? `Configuration: ${specifics}` : null,
      `Timeline: ${timelineLabel}`,
      insuranceLabel ? `Funeral insurance for the rest of the service: ${insuranceLabel}` : null,
      `Plots wanted: ${selections.quantity || "1"}`,
      `Region: ${selections.region || "—"}`,
      chosenCemeteries.length ? `${chosenCemeteries.length > 1 ? "Cemeteries" : "Cemetery"}: ${chosenCemeteries.join("; ")}` : null,
      wantsPhone ? reachLine(reach) : null,
      selections.note.trim() ? `\nMessage from buyer:\n${selections.note.trim()}` : null,
    ].filter(Boolean).join("\n");

    const submissionId = crypto.randomUUID();
    const { error } = await supabase.from("contact_submissions" as any).insert({
      id: submissionId,
      source,
      inquiry_channel: inquiryChannel,
      customer_kind: "buyer",
      state: "TX",
      name: selections.name.trim(),
      email: selections.email.trim() || null,
      phone: (contact.version === "A" || wantsPhone ? selections.phone.trim() : "") || null,
      property_type: typeLabel,
      timeline: timelineLabel,
      region: selections.region,
      cemetery: chosenCemeteries[0] || null,
      other_cemeteries: chosenCemeteries.slice(1),
      details,
      message: details,
      form_seconds: formTimer.seconds(),
      form_page: formPage(),
      created_at: new Date().toISOString(),
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "Something went wrong", description: "Please call or email us directly.", variant: "destructive" });
      return;
    }
    if (metroTrial?.measured) {
      window.__lovableEvents?.track?.("project.metro_trial", { arm: metroTrial.arm, metro: metroTrial.metro, stage: "saved" });
    }
    if (preneed && selections.insurance) trackBundle(bundle, "saved", selections.insurance as BundleAnswer);
    void measure(opening, "complete");
    trackProgress(progress, "buyer", "saved");
    trackContact(contact, "saved", wantsPhone ? reach : "email");
    trackLastStep(lastStep, "saved");
    const { error: emailError } = await supabase.functions.invoke("inquiry-notification-email", { body: { submission_id: submissionId } });
    if (emailError) console.warn("inquiry email failed", emailError);
    toast({ title: "Request submitted!", description: "We'll be in touch within 24 hours. You can also call (214) 230-4740." });
    reportLeadConversion("buyer", submissionId);
    navigate("/thank-you/buyer");
  };

  const cardBase = "text-left rounded-xl border-2 transition-all duration-200 w-full";
  const cardIdle = "border-border bg-card hover:border-primary/40";
  const cardActive = "border-primary bg-primary/5 shadow-soft";

  return (
    <div {...formTimer.bind} className={metroTrial ? "flex flex-col [&>div]:max-w-none" : variant === "embedded" ? "flex flex-col" : "contents"}>
      <div ref={heading} className="scroll-mt-24 max-w-5xl mx-auto w-full border-t border-foreground/20 pt-6 sm:pt-8 text-center">
        <p className="text-xs text-accent font-medium mb-3">Find your property / {progressLabel(progress.version, position, steps.length)}</p>
        <h2 className={`font-display text-foreground leading-tight text-balance ${titles[step].length > 60 ? "text-2xl sm:text-3xl lg:text-4xl" : "text-3xl sm:text-4xl lg:text-5xl"}`}>
          {titles[step]}
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-2 max-w-3xl mx-auto text-pretty">{step === 1 && interactive ? "Choose a property type and tell us how many you need." : subtitles[step]}</p>
      </div>

      <div className="max-w-5xl mx-auto w-full flex items-center gap-2 mt-5">
        {steps.map((s, i) => (
          <Button
            variant="ghost"
            key={s.num}
            onClick={() => { if (i < position - 1) setStep(s.num as Step); }}
            disabled={i > position - 1}
            className="group h-auto min-w-0 flex-1 flex flex-col items-center gap-1.5 p-0 rounded-none hover:bg-transparent"
            aria-label={`Step ${steps.indexOf(s) + 1}: ${s.label}`}
          >
            <span className={`h-[3px] w-full rounded-full transition-all ${i <= position - 1 ? "bg-primary" : "bg-muted"}`} />
            <span className={`text-[10px] tracking-wide ${s.num === step ? "text-foreground font-medium" : "text-muted-foreground"} hidden sm:inline`}>
              {steps.indexOf(s) + 1}. {s.label}
            </span>
          </Button>
        ))}
      </div>

      <div className="w-full max-w-5xl mx-auto pt-4 sm:pt-6 pb-10 sm:pb-14">
        <AnimatePresence mode="wait">
          {/* STEP 1 — Type */}
          {step === 1 && interactive && (
            <motion.div key="model" exit={{opacity:0}} transition={{duration:0.18}}>
              <PropertyPicker saved={choice} onChoose={next => {
                setChoice(next);
                setSelections(prev => ({...prev, propertyType: next ? properties[next.index]!.type : "unsure", quantity: String(next?.count ?? 1)}));
                setStep(2);
              }} />
            </motion.div>
          )}
          {step === 1 && !interactive && (
            <motion.div key="s1" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}
              className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
            >
              {propertyTypes.map(t => {
                const isActive = selections.propertyType === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => pick("propertyType", t.id, 2)}
                    className={`${cardBase} group relative overflow-hidden ${isActive ? cardActive : cardIdle}`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                      <img
                        src={t.image}
                        alt={t.label}
                        loading="lazy"
                        className={`w-full h-full object-cover transition-transform duration-500 ${isActive ? "scale-105" : "group-hover:scale-105"}`}
                      />
                      {isActive && (
                        <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-soft">
                          <CheckCircle className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                    <div className="p-3 sm:p-4">
                      <h3 className="font-display text-base sm:text-lg text-foreground leading-tight">{t.label}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-snug">{t.desc}</p>
                      {averageSavings[t.id] && (
                        <p className="mt-2.5 inline-flex flex-wrap items-baseline gap-x-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">
                          <span>Approx. savings</span>
                          <strong className="text-sm font-semibold tabular-nums">{averageSavings[t.id]}</strong>
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </motion.div>
          )}

          {/* STEP 2 — Timeline (financing tip BEFORE choices) */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}
              className="w-full"
            >
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-start gap-3 mb-4">
                <CreditCard className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-foreground leading-snug">
                  <strong>Planning ahead?</strong> Pre-need buyers save <strong>around 40% off cemetery retail</strong> and can spread the cost over <strong>24 months at 0% interest</strong>.
                </p>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                {timelines.map(t => (
                  <button
                    key={t.id}
                    onClick={() => {
                      if (t.id === "immediate") update("insurance", "");
                      pick("timeline", t.id, 4);
                    }}
                    className={`${cardBase} p-4 sm:p-5 ${selections.timeline === t.id ? cardActive : cardIdle}`}
                  >
                    <h3 className="font-display text-base sm:text-lg text-foreground">{t.label}</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1">{t.desc}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* STEP 3 — How many, and insurance for buyers planning ahead */}
          {step === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}
              className="w-full"
            >
              {choice && <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-3 text-sm">
                <span>{choice.count} × {properties[choice.index]!.name}{specifics && ` · ${specifics}`}</span>
                <Button variant="link" onClick={() => setStep(1)}>Change</Button>
              </div>}

              {preneed && (
                <BundleQuestion
                  version={bundle.version}
                  value={selections.insurance}
                  onPick={(answer) => (choice ? pick("insurance", answer, 5) : update("insurance", answer))}
                />
              )}

              {!choice && <div className={`rounded-2xl border border-primary/15 bg-gradient-sage p-4 sm:p-5 ${preneed ? "mx-auto mt-4 max-w-3xl" : "mx-auto max-w-xl"}`}>
                <div className={`flex gap-3 ${preneed ? "flex-col sm:flex-row sm:items-center sm:justify-between" : "flex-col items-center"}`}>
                  {preneed && <div>
                    <h3 className="font-display text-lg sm:text-xl text-foreground leading-tight">How many plots do you need?</h3>
                    <p className="text-xs text-muted-foreground mt-1">Families often buy side-by-side spaces — we can hold adjacent plots together.</p>
                  </div>}
                  <div role="group" aria-label="How many plots" className="flex items-center gap-1.5 flex-wrap">
                    {["1", "2", "3", "4", "5+"].map(q => {
                      const active = selections.quantity === q;
                      return (
                        <button
                          key={q}
                          type="button"
                          onClick={() => update("quantity", q)}
                          aria-pressed={active}
                          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl font-display text-base transition-all border ${
                            active
                              ? "bg-primary text-primary-foreground border-primary shadow-soft scale-105"
                              : "bg-background/70 text-foreground border-border hover:border-primary/40 hover:bg-background"
                          }`}
                        >
                          {q}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {selections.quantity === "5+" && (
                  <input
                    type="number"
                    min={5}
                    aria-label="How many exactly"
                    placeholder="How many exactly?"
                    onChange={(e) => update("quantity", e.target.value ? `${e.target.value}` : "5+")}
                    className="mt-3 w-full sm:w-56 px-3 py-2 rounded-xl border border-border bg-background text-sm focus:outline-hidden focus:ring-2 focus:ring-primary/30"
                  />
                )}
              </div>}

              {!choice && (
                <div className="mt-5 flex flex-col items-center gap-2">
                  <Button
                    type="button"
                    onClick={() => setStep(5)}
                    disabled={preneed && !selections.insurance}
                    className="rounded-full px-8"
                  >
                    Continue
                  </Button>
                  {preneed && !selections.insurance && <p className="text-[11px] text-muted-foreground">Choose one of the two answers above to continue.</p>}
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 4 — Location (organized cards + nearest-to-me) */}
          {step === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              {!selections.region && (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                    <p className="text-[11px] text-muted-foreground uppercase tracking-wider">
                      {userCoords ? "Closest regions to you" : "Choose a region"}
                    </p>
                    <button
                      onClick={findNearest}
                      disabled={locating}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-medium hover:opacity-90 transition-all shadow-soft disabled:opacity-60 self-start sm:self-auto"
                    >
                      {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
                      {locating ? "Locating…" : userCoords ? "Re-sort by location" : "Find nearest to me"}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {orderedRegions.filter(r => METROS.some(m => m.name === r)).map(r => {
                      const metro = METROS.find(m => m.name === r)!;
                      return (
                        <button
                          key={r}
                          onClick={() => update("region", r)}
                          className={`${cardBase} group overflow-hidden text-left ${cardIdle}`}
                        >
                          <img
                            src={metro.photo}
                            alt=""
                            loading="lazy"
                            width={600}
                            height={450}
                            style={{ objectPosition: metro.position }}
                            className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                          />
                          <span className="block p-3 sm:p-4">
                            <span className="block font-display text-sm sm:text-base text-foreground leading-snug">{r}</span>
                            <span className="block text-[11px] text-muted-foreground mt-0.5">{regionCounts[r] || 0} cemeteries</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-5 mb-2 text-[11px] text-muted-foreground uppercase tracking-wider">Elsewhere in Texas</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
                    {orderedRegions.filter(r => !METROS.some(m => m.name === r)).map(r => {
                      const count = regionCounts[r] || 0;
                      return (
                        <button
                          key={r}
                          onClick={() => update("region", r)}
                          className={`${cardBase} p-3 sm:p-4 text-left ${cardIdle}`}
                        >
                          <h3 className="font-display text-[13px] sm:text-sm text-foreground leading-snug">{r}</h3>
                          <p className="text-[10px] sm:text-[11px] text-muted-foreground mt-0.5">{count} cemeteries</p>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {selections.region && (
                <div>
                  <div className="min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-4">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                      <input
                        value={cemeteryQuery}
                        onChange={(e) => setCemeteryQuery(e.target.value)}
                        placeholder={`Search ${selections.region} cemeteries or towns…`}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-border bg-card text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/25"
                      />
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span className="uppercase tracking-wider">{filteredCemeteries.length} options</span>
                      <button
                        onClick={() => { update("region", ""); setChosenCemeteries([]); setCemeteryQuery(""); }}
                        className="text-primary hover:underline"
                      >
                        Change region
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => { setChosenCemeteries([]); setTimeout(() => setStep(afterLocation), 180); }}
                    className={`${cardBase} w-full p-4 mb-4 text-left flex items-center justify-between gap-3 ${chosenCemeteries.length === 0 ? cardActive : cardIdle}`}
                  >
                    <span>
                      <span className="block font-display text-sm text-foreground">Any cemetery in {selections.region}</span>
                      <span className="block text-[11px] text-muted-foreground">We'll show you everything available nearby</span>
                    </span>
                    <span className="text-[11px] text-primary shrink-0">Continue →</span>
                  </button>

                  <p className="text-[11px] text-muted-foreground mb-3" aria-live="polite">
                    {atCemeteryLimit
                      ? `You've chosen ${MAX_BUYER_CEMETERIES} cemeteries — remove one to pick another.`
                      : `Or choose the cemeteries you'd like us to check — up to ${MAX_BUYER_CEMETERIES}.`}
                  </p>

                  {chosenCemeteries.length > 0 && (
                    <div className="mb-4 rounded-2xl border border-primary/20 bg-primary/5 p-3">
                      <div className="flex flex-wrap gap-1.5">
                        {chosenCemeteries.map(name => (
                          <button
                            key={name}
                            type="button"
                            onClick={() => toggleCemetery(name)}
                            aria-label={`Remove ${name}`}
                            className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-[11px] text-foreground hover:border-primary/50"
                          >
                            <span className="truncate">{name}</span>
                            <X className="h-3 w-3 shrink-0 text-muted-foreground" />
                          </button>
                        ))}
                      </div>
                      <Button
                        type="button"
                        onClick={() => setStep(afterLocation)}
                        className="mt-3 w-full rounded-full sm:w-auto"
                      >
                        Continue with {chosenCemeteries.length} {chosenCemeteries.length === 1 ? "cemetery" : "cemeteries"} →
                      </Button>
                    </div>
                  )}

                  {photoCemeteries.length > 0 && (
                    <div className="mb-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
                      {photoCemeteries.map(c => {
                        const chosen = chosenCemeteries.includes(c.name);
                        return (
                          <button
                            key={`${c.id ?? c.name}`}
                            type="button"
                            aria-pressed={chosen}
                            disabled={!chosen && atCemeteryLimit}
                            onClick={() => toggleCemetery(c.name)}
                            className={`${cardBase} group relative flex flex-col justify-start overflow-hidden disabled:opacity-50 disabled:cursor-not-allowed ${chosen ? cardActive : cardIdle}`}
                          >
                            <img src={cemeteryThumb(c.name)} alt="" width={400} height={260} className="aspect-[3/2] w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100" />
                            <span aria-hidden className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border ${chosen ? "border-primary bg-primary text-primary-foreground" : "border-white/80 bg-background/80"}`}>
                              {chosen && <CheckCircle className="h-4 w-4" />}
                            </span>
                            <span className="block p-3">
                              <span className="block font-display text-sm text-foreground leading-snug">{c.name}</span>
                              <span className="block text-[11px] text-muted-foreground mt-0.5">{c.city}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <div className="max-h-[52vh] overflow-y-auto pr-1 space-y-5">
                    {loadingCemeteries && (
                      <p className="text-xs text-muted-foreground">Loading cemeteries…</p>
                    )}
                    {!loadingCemeteries && filteredCemeteries.length === 0 && (
                      <p className="text-xs text-muted-foreground">
                        No match — try a different spelling, or choose “Any cemetery” above and we'll find it for you.
                      </p>
                    )}
                    {cemeteriesByCity.map(([city, list]) => (
                      <div key={city}>
                        <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground mb-2 flex items-center gap-1.5">
                          <MapPin className="w-3 h-3" /> {city} <span className="opacity-60">· {list.length}</span>
                        </p>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {list.map(c => {
                            const chosen = chosenCemeteries.includes(c.name);
                            return (
                              <button
                                key={`${c.id ?? c.name}`}
                                type="button"
                                aria-pressed={chosen}
                                disabled={!chosen && atCemeteryLimit}
                                onClick={() => toggleCemetery(c.name)}
                                className={`${cardBase} p-3 text-left flex items-start gap-3 disabled:opacity-50 disabled:cursor-not-allowed ${chosen ? cardActive : cardIdle}`}
                              >
                                <span className="min-w-0 flex-1">
                                  <span className="block font-display text-sm text-foreground leading-snug">{c.name}</span>
                                  {c.address && (
                                    <span className="block text-[11px] text-muted-foreground mt-0.5 line-clamp-2">{c.address}</span>
                                  )}
                                </span>
                                <span aria-hidden className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${chosen ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>
                                  {chosen && <CheckCircle className="h-3.5 w-3.5" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  </div>
                  {/* Computers only: the map sits under the list and is never loaded on a phone. */}
                  {wide && mapPoints.length > 0 && (
                    <div className="mt-6">
                      <p className="mb-2 text-[11px] uppercase tracking-wider text-muted-foreground">On the map — click a pin to choose that cemetery</p>
                      <div className="relative isolate h-[30rem] overflow-hidden rounded-2xl border border-border bg-muted">
                        <Suspense fallback={null}>
                          <LocationMap key={selections.region} points={mapPoints} chosen={chosenCemeteries} onToggle={toggleCemetery} />
                        </Suspense>
                      </div>
                    </div>
                  )}
                </div>
              )}

            </motion.div>
          )}

          {/* STEP 5 — Contact */}
          {step === 5 && (
            <motion.div key="s5" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}
              className="grid lg:grid-cols-[1fr_1.2fr] gap-6 lg:gap-10 items-start"
            >
              {/* Left column — summary + call */}
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-gradient-sage border border-primary/15">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-3">Your selections</p>
                  <div className="space-y-2.5 text-sm">
                    <div className="flex justify-between gap-3"><span className="text-muted-foreground">Type</span><span className="text-foreground font-medium text-right">{typeLabel}{specifics && ` · ${specifics}`}</span></div>
                    <div className="flex justify-between gap-3"><span className="text-muted-foreground">Timeline</span><span className="text-foreground font-medium text-right">{timelines.find(t => t.id === selections.timeline)?.label || "—"}</span></div>
                    {insuranceLabel && <div className="flex justify-between gap-3"><span className="text-muted-foreground">Insurance</span><span className="text-foreground font-medium text-right">{insuranceLabel}</span></div>}
                    <div className="flex justify-between gap-3"><span className="text-muted-foreground">{choice ? "Quantity" : "Plots"}</span><span className="text-foreground font-medium text-right">{selections.quantity || "1"}</span></div>
                    <div className="flex justify-between gap-3"><span className="text-muted-foreground">Location</span><span className="text-foreground font-medium text-right max-w-[60%]">{chosenCemeteries.length ? chosenCemeteries.join(", ") : selections.region || "—"}</span></div>
                  </div>
                </div>
                <a
                  href="tel:+12142304740"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-foreground text-background text-sm font-medium hover:opacity-90 transition-all shadow-soft"
                >
                  <Phone className="w-4 h-4" />
                  Or call us now — (214) 230-4740
                </a>
                <p className="text-[11px] text-muted-foreground text-center">Partnered with Bayer Cemetery Brokers (CA licensed) · We email your options within 20 minutes</p>
              </div>

              {/* Right column — form */}
              <form
                onSubmit={(e) => { e.preventDefault(); if (canSubmit && !submitting) submit(); }}
                className="space-y-3"
              >
                <input
                  autoFocus
                  aria-label="First name"
                  autoComplete="given-name"
                  required
                  type="text"
                  value={selections.name}
                  onChange={e => update("name", e.target.value)}
                  placeholder="First name *"
                  className="w-full px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30 focus:border-primary/40"
                />
                {contact.version === "B" && (
                  <fieldset>
                    <legend className="text-[11px] text-muted-foreground mb-1.5">How should we reach you?</legend>
                    <div className="grid grid-cols-3 gap-2">
                      {([["email", "Email"], ["text", "Text"], ["call", "Call"]] as const).map(([id, label]) => (
                        <button key={id} type="button" aria-pressed={reach === id} onClick={() => setReach(id)}
                          className={`min-h-11 rounded-xl border-2 text-sm font-medium transition-all ${reach === id ? cardActive : cardIdle}`}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}
                <div className={contact.version === "A" || wantsPhone ? "grid sm:grid-cols-2 gap-3" : "grid gap-3"}>
                  <input
                    type="email"
                    aria-label="Email"
                    required
                    autoComplete="email"
                    value={selections.email}
                    onChange={e => update("email", e.target.value)}
                    placeholder="Email *"
                    className="w-full px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30 focus:border-primary/40"
                  />
                  {(contact.version === "A" || wantsPhone) && (
                    <input
                      type="tel"
                      aria-label="Phone number"
                      autoComplete="tel"
                      required={wantsPhone}
                      value={selections.phone}
                      onChange={e => update("phone", e.target.value)}
                      placeholder={wantsPhone ? (reach === "text" ? "Mobile number *" : "Phone number *") : "Phone (optional)"}
                      className="w-full px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30 focus:border-primary/40"
                    />
                  )}
                </div>
                {contact.version === "C" && (
                  <label className="flex min-h-11 items-center gap-3 text-sm text-foreground cursor-pointer">
                    <input type="checkbox" checked={reach === "text"} onChange={e => setReach(e.target.checked ? "text" : "email")} className="h-5 w-5 shrink-0 accent-[hsl(var(--primary))]" />
                    Text me the options too
                  </label>
                )}

                <div>
                  <p className="text-[11px] text-muted-foreground mb-1.5">Anything you'd like us to know? <span className="text-muted-foreground/70">(optional)</span></p>
                  <textarea
                    value={selections.note}
                    onChange={e => update("note", e.target.value)}
                    placeholder="Share any details, questions, or specific requests…"
                    rows={3}
                    maxLength={1000}
                    className="w-full px-4 py-3 rounded-xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-primary/30 focus:border-primary/40 resize-none"
                  />
                </div>

                <p className="text-[11px] text-muted-foreground">
                  {contact.version === "A" ? "We'll send your options by email, not by phone."
                    : reach === "text" ? "We'll email your options and text them to this number."
                    : reach === "call" ? "We'll email your options first, then call you on this number."
                    : "We'll send your options by email."} We never share your info.
                </p>

                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Prefer to talk? Call us on{" "}
                  <a href="tel:+13108049586" className="text-primary hover:underline">(310) 804-9586</a>.
                </p>



                <Button
                  type="submit"
                  disabled={!canSubmit || submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-primary text-primary-foreground font-medium rounded-full text-sm hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-soft"
                >
                  {submitting ? "Sending..." : lastWording.button}
                </Button>
                {lastWording.note && <p className="text-xs text-muted-foreground text-center">{lastWording.note}</p>}
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {variant === "page" ? (
        /* Sticky footer — /buy page shell */
        <footer className="sticky bottom-0 border-t border-border bg-background/95 backdrop-blur z-20">
          <div className="w-full max-w-(--breakpoint-2xl) mx-auto px-6 lg:px-10 py-3 flex items-center justify-between gap-3">
            <button
              onClick={back}
              disabled={step === 1}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-card text-sm text-foreground font-medium hover:bg-muted hover:border-primary/40 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <span className="hidden sm:inline text-[11px] text-muted-foreground">Private · No spam · Partnered with Bayer Cemetery Brokers (CA licensed)</span>
            <a
              href="tel:+12142304740"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-primary font-medium hover:underline"
            >
              <Phone className="w-3.5 h-3.5" />
              (214) 230-4740
            </a>
          </div>
        </footer>
      ) : (
        /* Plain footer row — embedded in an article */
        <div className="max-w-5xl mx-auto w-full flex items-center justify-between gap-3 pb-2">
          <button
            onClick={back}
            disabled={step === 1}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-card text-sm text-foreground font-medium hover:bg-muted hover:border-primary/40 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <a
            href="tel:+12142304740"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-primary font-medium hover:underline"
          >
            <Phone className="w-3.5 h-3.5" />
            (214) 230-4740
          </a>
        </div>
      )}
    </div>
  );
};

export default BuyerWizard;
