import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { STATS_EDITION, STATS_PATH } from "@/data/texasPlotStatistics";
import simonPhoto from "@/assets/simon-james-portrait.jpg.asset.json";
import waldenPhoto from "@/assets/michael-walden-portrait.jpg.asset.json";
import millerPhoto from "@/assets/norman-miller-portrait.png.asset.json";
import harveyPhoto from "@/assets/campbell-harvey-portrait.jpg.asset.json";

const contributors = [
  { name: "Simon James", field: "Cemetery brokerage", affiliation: "CEO, Bayer Cemetery Brokers", photo: simonPhoto.url, position: "object-center" },
  { name: "Michael L. Walden", field: "Economics", affiliation: "NC State University", photo: waldenPhoto.url, position: "object-center" },
  { name: "Norman Miller", field: "Real estate finance", affiliation: "University of San Diego", photo: millerPhoto.url, position: "object-top" },
  { name: "Campbell Harvey", field: "Finance", affiliation: "Duke University", photo: harveyPhoto.url, position: "object-top" },
];

const ReportContributorsStrip = () => (
  <section aria-labelledby="report-contributors-title" className="bg-background px-4 py-6 sm:px-8 sm:py-8">
    <div className="mx-auto grid max-w-[1240px] gap-6 border border-foreground/20 bg-valuation-paper px-5 py-7 shadow-soft sm:px-8 lg:grid-cols-[minmax(240px,0.8fr)_2fr] lg:items-center lg:gap-10 lg:px-10 lg:py-8">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{STATS_EDITION} Texas burial plot market report</p>
        <h2 id="report-contributors-title" className="mt-2 font-display text-xl leading-snug text-foreground sm:text-2xl">Industry experience. Academic perspective.</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">With comments from cemetery industry specialists and professors of economics, finance and real estate.</p>
        <Button asChild variant="link" className="mt-1 h-auto justify-start px-0 py-1 text-xs text-report-navy">
          <Link to={STATS_PATH}>Read the report <ArrowUpRight className="h-3.5 w-3.5" /></Link>
        </Button>
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4 sm:gap-5">
        {contributors.map((person) => (
          <li key={person.name} className="flex min-w-0 items-center gap-3 sm:block">
            <img src={person.photo} alt={person.name} width={48} height={48} className={`h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-border ring-offset-2 ring-offset-valuation-paper ${person.position}`} />
            <div className="min-w-0 sm:mt-3">
              <p className="text-xs font-semibold leading-snug text-foreground sm:text-sm">{person.name}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-report-navy">{person.field}</p>
              <p className="mt-1 text-[10px] leading-snug text-muted-foreground sm:text-[11px]">{person.affiliation}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default ReportContributorsStrip;