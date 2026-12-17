import { Link } from "@/lib/router-compat";
import { ArrowUpRight } from "lucide-react";
import simonPhoto from "@/assets/simon-james-headshot.jpg.asset.json";
import emmaPhoto from "@/assets/emma-maclaren-professional.jpg.asset.json";
import cathyPhoto from "@/assets/bayer-team-cathy.jpg.asset.json";
import yvonnePhoto from "@/assets/bayer-team-yvonne.jpg.asset.json";

/** The Bayer Cemetery Brokers partnership card with the team's headshots, shared by the home and buy pages. */
const team = [
  { name: "Simon James", role: "Chief Executive Officer", photo: simonPhoto.url },
  { name: "Emma", role: "SoCal Portfolio Manager", photo: emmaPhoto.url },
  { name: "Cathy", role: "Head of Operations and Notary", photo: cathyPhoto.url },
  { name: "Yvonne", role: "Cemetery Broker and Notary", photo: yvonnePhoto.url },
];

const BayerTeamCard = ({ className = "" }: { className?: string }) => (
  <div className={`grid gap-6 border border-foreground/20 bg-valuation-paper px-5 py-6 shadow-soft sm:px-8 lg:grid-cols-[minmax(340px,2fr)_3fr] lg:items-center lg:gap-9 lg:py-8 ${className}`}>
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Our brokerage partners</p>
      <h3 className="mt-2 font-display text-3xl leading-tight text-foreground text-balance">Real people handle every transfer.</h3>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        We work with{" "}
        <a href="https://bayercemeterybrokers.com" target="_blank" rel="noopener noreferrer" className="text-foreground underline underline-offset-4">
          Bayer Cemetery Brokers
        </a>
        , a licensed California brokerage since 1996. The team answers your calls, checks the paperwork and sees your transfer through.
      </p>
      <Link to="/partners" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary">About the partnership <ArrowUpRight className="h-4 w-4" /></Link>
    </div>
    <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
      {team.map((person) => (
        <li key={person.name}>
          <div className="overflow-hidden bg-muted">
            <img src={person.photo} alt={`${person.name}, ${person.role}, Bayer Cemetery Brokers`} loading="lazy" width={300} height={400} className="aspect-[3/4] w-full object-cover object-top" />
          </div>
          <p className="mt-4 text-sm font-medium text-foreground">{person.name}</p>
          <p className="mt-1 text-xs leading-snug text-muted-foreground">{person.role}</p>
        </li>
      ))}
    </ul>
  </div>
);

export default BayerTeamCard;
