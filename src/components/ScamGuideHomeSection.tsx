import { useEffect, useRef, useState } from "react";
import { ChevronUp } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { SCAM_GUIDE_PATH } from "@/data/scamGuide";
import ScamGuideIntro from "@/components/scam-guide/ScamGuideIntro";
import { Button } from "@/components/ui/button";
import { ScamGuideBody } from "@/pages/GuideCemeteryPlotScams";

/** Links to any of these open the compartment, so a shared link always shows the whole guide. */
export const GUIDE_ANCHORS = ["scam-guide", "patterns", "fees", "checklist", "help", "share"];

/**
 * The scam guide as a compartment of the homepage. Closed, it is the guide's
 * opening: title, key points and the three real examples. Opened by its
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
    const observer = new IntersectionObserver(([entry]) => setReading(entry.isIntersecting));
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
        <div className="sg-clean sg-guide">
          <ScamGuideIntro titleAs="h2" brief onOpen={expand} />
          <div className="sg-wrap" style={{ paddingBottom: "clamp(calc(var(--u) * 2.4), 6vw, calc(var(--u) * 4))" }}>
            <div className="sg-more">
              <Button type="button" onClick={expand} aria-expanded={false} aria-controls="scam-guide-full" className="sg-btn sg-btn-solid sg-btn-lg h-auto whitespace-normal">Read the full guide</Button>
              <Link to={SCAM_GUIDE_PATH}>Open it on its own page</Link>
              <span className="sg-sm sg-soft">Six scams and bad deals, how companies are paid, questions to ask, and who to call.</span>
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
