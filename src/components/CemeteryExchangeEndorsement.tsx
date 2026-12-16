import { ArrowRight } from "lucide-react";
import { CEMETERY_EXCHANGE_ENDORSEMENT_URL } from "@/data/cemeteryExchangeRecommendation";

/**
 * The Cemetery Exchange's own endorsement of us.
 * One copy of the wording and link for every trust placement (home page, sell page,
 * the dedicated recommendation page) so a change lands everywhere at once.
 */
export default function CemeteryExchangeEndorsement() {
  return (
    <section aria-label="The Cemetery Exchange endorsement" className="bg-background px-4 py-10 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-[1240px] rounded-2xl border border-foreground/20 bg-background p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Recommended by The Cemetery Exchange
        </p>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-foreground/80">
          The Cemetery Exchange recommends Texas Cemetery Brokers as a trusted cemetery broker for Texas
          families, highlighting our personal service and help with the paperwork.
        </p>
        <a
          href={CEMETERY_EXCHANGE_ENDORSEMENT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4"
        >
          Read their endorsement of Texas Cemetery Brokers
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </a>
      </div>
    </section>
  );
}
