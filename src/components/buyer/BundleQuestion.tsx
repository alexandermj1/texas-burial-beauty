import { motion } from "framer-motion";
import { Check, CheckCircle, Plus } from "lucide-react";
import singlePlotImg from "@/assets/property-types/single-plot.png";
import restOfServiceImg from "@/assets/property-types/rest-of-service.png.asset.json";
import type { BundleAnswer, BundleVersion } from "./bundleTest";

type Props = { version: BundleVersion; value: string; onPick: (answer: BundleAnswer) => void };
const covered = ["Property", "Casket", "Funeral service", "Fees"];
const SAVING = "$4,000–$12,000";

const Art = ({ both, size }: { both: boolean; size: string }) => (
  <span aria-hidden className="flex shrink-0 items-center justify-center gap-1">
    <img src={singlePlotImg} alt="" width={160} height={160} className={`${size} object-contain scale-[1.45]`} />
    {both && <>
      <Plus className="h-4 w-4 shrink-0 text-primary" />
      <img src={restOfServiceImg.url} alt="" width={160} height={160} className={`${size} object-contain`} />
    </>}
  </span>
);

/** A — the owner's original: two equal illustrated cards side by side. */
function Cards({ value, onPick }: Omit<Props, "version">) {
  const options = [
    { id: "yes" as const, label: "Yes, burial and funeral together", desc: `Save approx. ${SAVING} by bundling` },
    { id: "no" as const, label: "Just the property", desc: "My funeral is already taken care of" },
  ];
  return (
    <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
      {options.map(o => {
        const active = value === o.id;
        const both = o.id === "yes";
        return (
          <motion.button key={o.id} type="button" aria-pressed={active} onClick={() => onPick(o.id)} whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }}
            className={`relative flex h-full flex-col items-center rounded-2xl border-2 px-4 pb-5 pt-9 sm:px-6 text-center transition-colors ${both ? "bg-gradient-sage shadow-soft" : "bg-card"} ${active ? "border-primary" : both ? "border-primary/25 hover:border-primary/60" : "border-border hover:border-primary/40"}`}
          >
            {both && <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-primary px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-primary-foreground">Everything covered</span>}
            {active && <CheckCircle className="absolute right-3 top-3 h-5 w-5 text-primary" />}
            <span className="flex h-28 sm:h-32 items-center"><Art both={both} size="h-24 w-24 sm:h-28 sm:w-28" /></span>
            <span className="mt-3 block font-display text-lg sm:text-xl text-foreground leading-tight">{o.label}</span>
            <span className="mt-1.5 block text-xs sm:text-sm text-muted-foreground">{o.desc}</span>
            <span className="mt-auto flex flex-wrap justify-center gap-1.5 pt-4">
              {(both ? covered : ["Property"]).map(t => (
                <span key={t} className="rounded-full border border-primary/20 bg-background/70 px-2.5 py-1 text-[11px] text-foreground">{t}</span>
              ))}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

/** B — asks whether the funeral is sorted; two calm rows, one under the other. */
function Rows({ value, onPick }: Omit<Props, "version">) {
  const options = [
    { id: "yes" as const, label: "Not yet, include it with my property", desc: `Casket, service and fees covered. Save approx. ${SAVING}.` },
    { id: "no" as const, label: "Yes, it's already taken care of", desc: "Just the property, please." },
  ];
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-3">
      {options.map(o => {
        const active = value === o.id;
        const both = o.id === "yes";
        return (
          <motion.button key={o.id} type="button" aria-pressed={active} onClick={() => onPick(o.id)} whileHover={{ x: 3 }} whileTap={{ scale: 0.99 }}
            className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 sm:gap-5 rounded-2xl border-2 px-4 py-4 sm:px-6 text-left transition-colors ${active ? "border-primary bg-gradient-sage shadow-soft" : "border-border bg-card hover:border-primary/40"}`}
          >
            <span className="flex w-24 sm:w-36 justify-center"><Art both={both} size="h-12 w-12 sm:h-16 sm:w-16" /></span>
            <span className="min-w-0">
              <span className="block font-display text-base sm:text-xl text-foreground leading-tight">{o.label}</span>
              <span className="mt-1 block text-xs sm:text-sm text-muted-foreground">{o.desc}</span>
            </span>
            <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${active ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
              {active && <Check className="h-3.5 w-3.5" />}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

/** C — leads with the saving: one offer panel, with a quiet way to decline. */
function Offer({ value, onPick }: Omit<Props, "version">) {
  const yes = value === "yes";
  return (
    <div className="mx-auto max-w-2xl">
      <div className={`rounded-3xl border-2 bg-gradient-sage p-5 sm:p-7 shadow-soft transition-colors ${yes ? "border-primary" : "border-primary/25"}`}>
        <div className="grid items-center gap-5 sm:grid-cols-[auto_minmax(0,1fr)]">
          <span className="flex justify-center sm:px-2"><Art both size="h-20 w-20 sm:h-24 sm:w-24" /></span>
          <div className="text-center sm:text-left">
            <p className="text-[11px] font-medium uppercase tracking-wider text-primary">Approx. saving when bundled</p>
            <p className="mt-1 font-display text-3xl sm:text-4xl text-foreground leading-none">{SAVING}</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-left text-sm text-foreground">
              {covered.map(t => (
                <li key={t} className="flex items-center gap-1.5"><Check className="h-4 w-4 shrink-0 text-primary" />{t}</li>
              ))}
            </ul>
          </div>
        </div>
        <motion.button type="button" aria-pressed={yes} onClick={() => onPick("yes")} whileTap={{ scale: 0.98 }}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm sm:text-base font-medium text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5"
        >
          {yes && <CheckCircle className="h-5 w-5" />} Yes, show me my bundled savings
        </motion.button>
      </div>
      <div className="mt-4 text-center">
        <button type="button" aria-pressed={value === "no"} onClick={() => onPick("no")}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm underline-offset-4 transition-colors hover:underline ${value === "no" ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          {value === "no" && <Check className="h-4 w-4 text-primary" />} No thanks, just the property
        </button>
      </div>
    </div>
  );
}

export default function BundleQuestion({ version, ...rest }: Props) {
  return version === "B" ? <Rows {...rest} /> : version === "C" ? <Offer {...rest} /> : <Cards {...rest} />;
}
