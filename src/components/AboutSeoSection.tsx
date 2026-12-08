import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import simonPhoto from "@/assets/simon-james-portrait.jpg.asset.json";
import emmaPhoto from "@/assets/emma-maclaren-professional.jpg.asset.json";
import cathyPhoto from "@/assets/bayer-team-cathy.jpg.asset.json";
import yvonnePhoto from "@/assets/bayer-team-yvonne.jpg.asset.json";

/**
 * Home page "about" section: what Texas Cemetery Brokers does, in Simon
 * James's wording, the regions served, and the Bayer partnership with the
 * people families deal with. One display face for headings, one text face
 * for everything else.
 */
const regions = [
  { name: "Dallas–Fort Worth", short: "Dallas", desc: "Restland, Hillcrest, Sparkman/Hillcrest, Laurel Land" },
  { name: "Greater Houston", short: "Houston", desc: "Forest Park, Memorial Oaks, Earthman, Brookside" },
  { name: "Austin", short: "Austin", desc: "Cook-Walden, Capital Memorial Gardens" },
  { name: "San Antonio", short: "San Antonio", desc: "Mission Burial Park, Sunset Memorial Park" },
  { name: "El Paso & West Texas", short: "El Paso", desc: "Restlawn, Evergreen, Mt. Carmel" },
];

const team = [
  { name: "Simon James", role: "Chief Executive Officer", photo: simonPhoto.url, position: "object-center scale-[1.14]" },
  { name: "Emma Maclaren", role: "SoCal Portfolio Manager", photo: emmaPhoto.url, position: "object-top" },
  { name: "Cathy", role: "Head of Operations and Notary", photo: cathyPhoto.url, position: "object-top" },
  { name: "Yvonne", role: "Cemetery Broker and Notary", photo: yvonnePhoto.url, position: "object-top" },
];

const eyebrow = "text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground";

const AboutSeoSection = () => (
  <section className="bg-background px-4 py-20 sm:px-8 sm:py-28" aria-labelledby="about-seo-heading">
    <div className="mx-auto max-w-[1240px]">
      <header className="max-w-3xl">
        <p className={eyebrow}>Texas Cemetery Brokers · All of Texas</p>
        <h2 id="about-seo-heading" className="mt-5 font-display text-4xl leading-[1.08] text-foreground sm:text-5xl lg:text-6xl">
          A Texas brokerage for cemetery plots, niches and crypts.
        </h2>
      </header>

      <div className="mt-12 grid items-start gap-12 border-t border-foreground/15 pt-12 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
        <div className="space-y-6 text-base leading-relaxed text-muted-foreground sm:text-lg">
            <p data-simon-review className="text-lg leading-relaxed text-foreground sm:text-xl">
              People buy plots thinking they’ll be in one location, and ten or twenty years later they’re in a different state. Their connection back to the original location and the original cemetery is pretty weak. Others are looking through a relative’s paperwork, and suddenly there’s the deed. If that property is no longer needed, there may be a way to get some value from it.
            </p>
            <p data-simon-review>
              That’s where <strong className="text-foreground font-medium">Texas Cemetery Brokers</strong> can help. For most people coming into this, it’s brand new. Most people just don’t know how the system works, and neither should they. We explain the role of a broker, the role of a cemetery and the role of a funeral director, and how these different people can help.
            </p>
            <p data-simon-review>
              Whether a plot is sold to a relative, to a third party or through a broker, there’s a lot of paperwork to get through. Cemeteries want to be very precise, making sure the person selling has the full and complete authority and that any other co-owners give the required consent. We help organize that work across <strong className="text-foreground font-medium">Dallas–Fort Worth, Greater Houston, Austin, San Antonio and El Paso</strong>. Seller listing packages start at $299; valuations are free.
            </p>
            <p data-simon-review>
              For buyers, it’s a deeply personal decision. Some want to be near a tree, others want to be as far away as possible. Some would like a slope with a view, others want it as flat as possible. There’s a great deal about relatives visiting and the ease of getting to the plot. We help you find a space that fits, with resale prices typically 30–50% below cemetery retail and interest-free financing available for pre-need buyers.
            </p>
            <p data-simon-review data-emma-editorial="broker-role">A cemetery broker works for families buying or selling property within a cemetery—not selling the cemetery itself. The cemetery maintains the grounds and its ownership records; the funeral director handles the service. Texas Cemetery Brokers helps bring the buyer and seller together, checks the ownership and organizes the transfer paperwork.</p>
            <p><Link to="/guides/what-does-a-cemetery-broker-do" className="font-medium text-foreground underline underline-offset-4">What a cemetery broker actually does →</Link></p>
          <div className="flex flex-wrap gap-3 pt-4">
            <Button asChild className="h-auto rounded-sm px-6 py-3">
              <Link to="/cemeteries">Browse Texas cemeteries <ArrowUpRight className="h-4 w-4" /></Link>
            </Button>
            <Button asChild variant="outline" className="h-auto rounded-sm px-6 py-3">
              <Link to="/sell">List a plot you own</Link>
            </Button>
          </div>
        </div>

        <aside aria-label="Texas regions we serve">
          <p className={eyebrow}>Where we work</p>
          <ul className="mt-5 border-t border-foreground/15">
            {regions.map((r) => (
              <li key={r.name} className="border-b border-foreground/15 py-5">
                <p className="text-base font-semibold text-foreground">{r.name}</p>
                <p className="mt-1 text-sm leading-snug text-muted-foreground">{r.desc}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <Link to={`/cemeteries?region=${encodeURIComponent(r.name)}`} className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
                    Buy in {r.short}
                  </Link>
                  <Link to={`/sell?region=${encodeURIComponent(r.name)}`} className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
                    Sell in {r.short}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {/* Bayer Cemetery Brokers partnership — framed like the annual report */}
      <div className="mt-20 grid gap-10 border border-foreground/20 bg-valuation-paper px-5 py-9 shadow-soft sm:mt-24 sm:px-8 lg:grid-cols-[minmax(280px,0.9fr)_2fr] lg:items-center lg:gap-14 lg:px-12 lg:py-12">
        <div>
          <p className={eyebrow}>In partnership with</p>
          <h3 className="mt-3 font-display text-3xl leading-tight text-foreground sm:text-4xl">Bayer Cemetery Brokers</h3>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Every transaction is handled in partnership with{" "}
            <a href="https://bayercemeterybrokers.com" target="_blank" rel="noopener noreferrer" className="font-medium text-foreground underline underline-offset-4">
              Bayer Cemetery Brokers
            </a>
            , a licensed California brokerage that has closed thousands of cemetery property transfers since 1996. These are some of the people Texas families work with.
          </p>
          <Button asChild variant="link" className="mt-3 h-auto justify-start px-0 py-1 text-sm text-foreground">
            <Link to="/partners">About the partnership <ArrowUpRight className="h-4 w-4" /></Link>
          </Button>
        </div>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
          {team.map((person) => (
            <li key={person.name}>
              <div className="overflow-hidden">
              <img
                src={person.photo}
                alt={`${person.name}, ${person.role}, Bayer Cemetery Brokers`}
                loading="lazy"
                width={300}
                height={400}
                className={`aspect-[3/4] w-full object-cover ${person.position}`}
              />
              </div>
              <p className="mt-4 text-sm font-semibold text-foreground">{person.name}</p>
              <p className="mt-1 text-xs leading-snug text-muted-foreground">{person.role}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

export default AboutSeoSection;
