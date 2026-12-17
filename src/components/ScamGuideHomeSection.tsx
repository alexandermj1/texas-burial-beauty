import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, ShieldAlert } from "lucide-react";
import { Link, useLocation } from "@/lib/router-compat";
import { SCAM_GUIDE_PATH } from "@/data/scamGuide";
import { Button } from "@/components/ui/button";
import { ScamGuideBody } from "@/pages/GuideCemeteryPlotScams";

/** Links to any of these open the compartment, so a shared link always shows the whole guide. */
export const GUIDE_ANCHORS = ["scam-guide", "patterns", "fees", "checklist", "help", "share"];

/**
 * The scam guide as a compartment of the homepage. Closed, it is the guide's
 * compact external-alert summary. Opened by its
 * button, or by arriving on /#scam-guide, it holds the complete guide.
 */
const ScamGuideHomeSection = () => {
  const { hash } = useLocation();
  const [open, setOpen] = useState(() => GUIDE_ANCHORS.includes(decodeURIComponent(hash.slice(1))));

  useEffect(() => {
    if (GUIDE_ANCHORS.includes(decodeURIComponent(hash.slice(1)))) setOpen(true);
  }, [hash]);

  // The close button floats only while the opened guide is on screen.
  const fullRef = useRef<HTMLDivElement>(null);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    const el = fullRef.current;
    if (!open || !el) { setReading(false); return; }
    const observer = new IntersectionObserver(([entry]) => setReading(entry!.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, [open]);

  const close = () => {
    setOpen(false);
    document.getElementById("scam-guide")?.scrollIntoView();
  };
  const expand = () => {
    setOpen(true);
    requestAnimationFrame(() => document.getElementById("scam-guide")?.scrollIntoView({ behavior: "instant", block: "start" }));
  };

  return (
    <section id="scam-guide" aria-labelledby="scam-guide-title" className="scroll-mt-16">
      {!open && (
        <div className="border-t border-border bg-muted/30 px-6 py-8 md:py-10">
          <div className="mx-auto max-w-4xl">
            <div className="flex items-center gap-3">
              <ShieldAlert aria-hidden className="h-6 w-6 shrink-0 text-primary" />
              <h2 id="scam-guide-title" className="font-serif text-2xl md:text-3xl">External scam alerts</h2>
            </div>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">Scams reported to us by customers and our partners, outside Texas Cemetery Brokers. Read the warning signs and find out who to contact before replying or paying.</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button type="button" variant="outline" onClick={expand} aria-expanded={false} aria-controls="scam-guide-full">Read the alerts <ChevronDown aria-hidden className="ml-2 h-4 w-4" /></Button>
              <Link className="text-sm text-primary underline underline-offset-4" to={SCAM_GUIDE_PATH}>Open the full guide</Link>
            </div>
          </div>
        </div>
      )}

      {open && (
        <div id="scam-guide-full" ref={fullRef}>
          {reading && (
            <Button type="button" onClick={close} aria-controls="scam-guide-full" aria-expanded className="sg-clean sg-noprint fixed bottom-5 left-1/2 z-40 flex min-h-12 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-foreground px-6 text-base font-semibold text-background shadow-lg">
              Close the guide <ChevronUp aria-hidden className="h-5 w-5" />
            </Button>
          )}
          <ScamGuideBody embedded />
        </div>
      )}
    </section>
  );
};

export default ScamGuideHomeSection;
