import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import simonPhoto from "@/assets/simon-james-headshot.jpg.asset.json";
import emmaPhoto from "@/assets/emma-maclaren-professional.jpg.asset.json";
import cathyPhoto from "@/assets/bayer-team-cathy.jpg.asset.json";
import yvonnePhoto from "@/assets/bayer-team-yvonne.jpg.asset.json";

/** The Bayer Cemetery Brokers partnership card with the team's headshots, shared by the home and buy pages. */
const team = [
  { name: "Simon James", role: "Chief Executive Officer", photo: simonPhoto.url },
  { name: "Emma Maclaren", role: "SoCal Portfolio Manager", photo: emmaPhoto.url },
  { name: "Cathy", role: "Head of Operations and Notary", photo: cathyPhoto.url },
  { name: "Yvonne", role: "Cemetery Broker and Notary", photo: yvonnePhoto.url },
];

const BayerTeamCard = ({ className = "" }: { className?: string }) => (
  <div className={`grid gap-10 border border-foreground/20 bg-valuation-paper px-5 py-9 shadow-soft sm:px-8 lg:grid-cols-[minmax(280px,0.9fr)_2fr] lg:items-center lg:gap-14 lg:px-12 lg:py-12 ${className}`}>
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">In partnership with Bayer Cemetery Brokers</p>
      <h3 className="mt-3 font-display text-3xl leading-tight text-foreground sm:text-4xl">Real people handle every transfer.</h3>
      <p className="mt-4 text-base leading-relaxed text-muted-foreground">
        Every transaction is handled in partnership with{" "}
        <a href="https://bayercemeterybrokers.com" target="_blank" rel="noopener noreferrer" className="text-foreground underline underline-offset-4">
          Bayer Cemetery Brokers
        </a>
        , a licensed California brokerage that has closed thousands of cemetery property transfers since 1996. Real people answer the phone, read the paperwork and see each transfer through. These are some of them.
      </p>
      <Link to="/partners" className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary">About the partnership <ArrowUpRight className="h-4 w-4" /></Link>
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
