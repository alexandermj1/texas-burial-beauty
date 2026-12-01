import { ShieldCheck } from "lucide-react";
import { EVIDENCE, EVIDENCE_CREDIT, type EvidenceKey } from "@/data/scamGuide";
import textImg from "@/assets/scam-guide/evidence-text.jpg";
import checkImg from "@/assets/scam-guide/evidence-check.jpg";
import emailImg from "@/assets/scam-guide/evidence-email.jpg";

const IMAGES: Record<EvidenceKey, { src: string; width: number; height: number }> = {
  text: { src: textImg, width: 614, height: 1138 },
  check: { src: checkImg, width: 804, height: 284 },
  email: { src: emailImg, width: 972, height: 1425 },
};

/** States plainly that the reported scams did not take place on our own service. */
export const ScamPlatformNote = () => (
  <div className="mx-auto flex max-w-3xl flex-col items-center rounded-3xl bg-primary/10 px-6 py-8 text-center md:px-10">
    <ShieldCheck aria-hidden className="h-9 w-9 text-primary" />
    <p className="mt-3 font-display text-2xl leading-snug text-foreground md:text-3xl">These scams did not happen on Texas Cemetery Brokers.</p>
    <p className="mt-3 text-lg leading-relaxed text-foreground/80">Every example in this guide was reported by an owner who advertised a plot on their own and was then contacted directly by a stranger. When a plot is listed with us, buyers contact our office, not the owner.</p>
  </div>
);

/** Real scam screenshots, credited to The Cemetery Exchange. `only` limits which are shown. */
const ScamEvidence = ({ only, headingLevel = "h2" }: { only?: EvidenceKey[]; headingLevel?: "h2" | "h3" }) => {
  const items = EVIDENCE.filter((item) => !only || only.includes(item.key));
  const Heading = headingLevel;
  return (
    <section aria-label="Real examples of cemetery plot scams" className="text-center">
      <p className="text-sm font-semibold text-accent">Real examples</p>
      <Heading className="mx-auto mt-3 max-w-3xl font-display text-4xl leading-[1.05] text-foreground md:text-5xl">What these scams actually look like</Heading>
      <p className="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-foreground/75">Sent to people who were selling a plot themselves. {EVIDENCE_CREDIT}.</p>
      <div className={`mx-auto mt-10 grid gap-6 ${items.length === 2 ? "max-w-4xl md:grid-cols-2" : "lg:grid-cols-3"}`}>
        {items.map((item) => {
          const img = IMAGES[item.key];
          return (
            <figure key={item.key} className="flex flex-col items-center">
              <div className="flex w-full items-center justify-center rounded-3xl bg-muted p-6 md:h-[28rem]">
                <img src={img.src} alt={item.alt} width={img.width} height={img.height} loading="lazy" className="max-h-96 w-auto max-w-full rounded-xl object-contain shadow-md md:max-h-full" />
              </div>
              <figcaption className="mt-5 max-w-sm">
                <p className="font-display text-2xl text-foreground">{item.title}</p>
                <p className="mt-2 text-base leading-relaxed text-foreground/75">{item.note}</p>
              </figcaption>
            </figure>
          );
        })}
      </div>
      <p className="mx-auto mt-8 max-w-2xl text-sm leading-relaxed text-muted-foreground">Source: The Cemetery Exchange, “Current Scam Alerts”. Names, telephone numbers and account details have been covered by us.</p>
    </section>
  );
};

export default ScamEvidence;
