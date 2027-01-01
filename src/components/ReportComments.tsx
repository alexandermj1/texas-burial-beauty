import { Link } from "@/lib/router-compat";
import { STATS_EDITION, STATS_PATH } from "@/data/texasPlotStatistics";
import { GRUBB_PROFILE, GRUBB_QUOTE, MILLER_QUOTE, WALDEN_PROFILE, WALDEN_QUOTE } from "@/data/reportComments";
import waldenPhoto from "@/assets/michael-walden-portrait.jpg.asset.json";
import grubbPhoto from "@/assets/farley-grubb-profile-portrait.jpg.asset.json";
import millerPhoto from "@/assets/norman-miller-portrait.png.asset.json";

const COMMENTS = [
  { name: "Norman Miller", role: "Professor Emeritus of Real Estate Finance", school: "University of San Diego", photo: millerPhoto.url, pos: "object-top", quote: MILLER_QUOTE[1]!, cite: undefined as string | undefined },
  { name: "Farley Grubb", role: "Professor of Economics (Retired)", school: "University of Delaware", photo: grubbPhoto.url, pos: "object-center", quote: GRUBB_QUOTE, cite: GRUBB_PROFILE },
  { name: "Michael L. Walden, Ph.D.", role: "Distinguished Professor Emeritus", school: "North Carolina State University", photo: waldenPhoto.url, pos: "object-center", quote: WALDEN_QUOTE, cite: WALDEN_PROFILE },
];

/** Three academics' comments on the annual report, side by side with equal weight. They comment on the research, not on us. */
const ReportComments = ({ className = "" }: { className?: string }) => (
  <section aria-labelledby="report-comments-title" className={`border border-foreground/20 bg-valuation-paper px-5 py-7 shadow-soft sm:px-8 sm:py-9 ${className}`}>
    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Comments on our {STATS_EDITION} report</p>
    <h3 id="report-comments-title" className="mt-3 max-w-3xl font-body text-2xl font-semibold leading-tight text-foreground">What economists said about our Texas price research</h3>
    <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
      We sent our <Link to={STATS_PATH} className="font-semibold text-report-navy underline-offset-4 hover:underline">{STATS_EDITION} Texas cemetery plot price report</Link> to academic economists and asked what they made of it. These are their comments on the report's findings, not endorsements of Texas Cemetery Brokers.
    </p>
    <ul className="mt-7 grid gap-x-10 gap-y-8 border-t border-report-navy/25 pt-7 lg:grid-cols-3">
      {COMMENTS.map((c) => (
        <li key={c.name} className="flex min-w-0 flex-col">
          <figure className="m-0 flex flex-1 flex-col">
            <blockquote {...(c.cite ? { cite: c.cite } : {})} className="flex-1 text-base leading-relaxed text-foreground md:text-[17px]"><p>“{c.quote}”</p></blockquote>
            <figcaption className="mt-5 flex items-center gap-4 border-t border-foreground/10 pt-4">
              <span className="block h-14 w-14 shrink-0 overflow-hidden rounded-sm">
                <img src={c.photo} alt={`${c.name}, ${c.school}`} width={112} height={112} loading="lazy" className={`h-full w-full object-cover ${c.pos}`} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold leading-snug text-report-blue">{c.name}</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{c.role}</span>
                <span className="block text-xs leading-snug text-muted-foreground">{c.school}</span>
              </span>
            </figcaption>
          </figure>
        </li>
      ))}
    </ul>
    <p className="mt-6 text-xs leading-relaxed text-muted-foreground">Comments supplied to Texas Cemetery Brokers in response to the report. Professor Grubb's is edited for clarity from his written response.</p>
  </section>
);

export default ReportComments;
