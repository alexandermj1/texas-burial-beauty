import { useEffect, useState, type ReactNode } from "react";
import { Maximize2, X } from "lucide-react";

/**
 * Wraps a chart with an "Expand" button that reopens it large in an overlay.
 * `children` receives the height to draw at when expanded, or null in place.
 */
const ExpandableChart = ({ title, note, children }: { title: string; note?: ReactNode; children: (expandedHeight: number | null) => ReactNode }) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {children(null)}
      <div className="flex justify-end mt-1">
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-border text-xs text-muted-foreground hover:text-foreground hover:border-primary/40"
        >
          <Maximize2 className="w-3.5 h-3.5" /> Expand
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 bg-foreground/50 flex items-center justify-center p-3 sm:p-6" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(e) => e.stopPropagation()}
            className="bg-card rounded-2xl shadow-xl w-full max-w-[1500px] max-h-full overflow-y-auto p-5 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="font-display text-2xl text-foreground">{title}</h3>
                {note && <p className="text-sm text-muted-foreground mt-1">{note}</p>}
              </div>
              <button
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border text-sm text-foreground hover:border-primary/40 flex-shrink-0"
              >
                <X className="w-4 h-4" /> Close
              </button>
            </div>
            {children(Math.max(380, window.innerHeight - 230))}
          </div>
        </div>
      )}
    </>
  );
};

export default ExpandableChart;
