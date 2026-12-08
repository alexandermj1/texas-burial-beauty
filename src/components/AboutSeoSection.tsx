import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import simonPhoto from "@/assets/simon-james-headshot.jpg.asset.json";
import bayerLogo from "@/assets/partners/bayer-cemetery-brokers-logo-transparent.png";
import emmaPhoto from "@/assets/emma-maclaren-professional.jpg.asset.json";
import cathyPhoto from "@/assets/bayer-team-cathy.jpg.asset.json";
import yvonnePhoto from "@/assets/bayer-team-yvonne.jpg.asset.json";
import dallasPhoto from "@/assets/dallas-skyline.png.asset.json";
import houstonPhoto from "@/assets/houston-skyline.png.asset.json";
import austinPhoto from "@/assets/austin-skyline.webp.asset.json";
import sanAntonioPhoto from "@/assets/san-antonio-riverwalk.webp.asset.json";

/**
 * Home page "about" section: what Texas Cemetery Brokers does, in Simon
 * James's wording, the metro areas served (thumbnails of the city pages) and
 * the Bayer partnership with the people families deal with. One display face
 * for headings, one text face and one weight for everything else.
 */
const metros = [
  { name: "Dallas–Fort Worth", short: "Dallas", slug: "dallas", desc: "Restland, Hillcrest, Sparkman/Hillcrest, Laurel Land", photo: dallasPhoto.url, alt: "Downtown Dallas skyline at dusk with Reunion Tower reflected in the Trinity River", position: "62% center" },
  { name: "Greater Houston", short: "Houston", slug: "houston", desc: "Forest Park, Memorial Oaks, Earthman, Brookside", photo: houstonPhoto.url, alt: "Downtown Houston skyline at night above Buffalo Bayou", position: "50% center" },
  { name: "Austin", short: "Austin", slug: "austin", desc: "Cook-Walden, Capital Memorial Gardens", photo: austinPhoto.url, alt: "Downtown Austin skyline reflected in Lady Bird Lake at dusk", position: "50% center" },
  { name: "San Antonio", short: "San Antonio", slug: "san-antonio", desc: "Mission Burial Park, Sunset Memorial Park", photo: sanAntonioPhoto.url, alt: "The San Antonio River Walk with its arched stone bridges and cypress trees", position: "50% center" },
];
const EL_PASO = "El Paso & West Texas";

const team = [
  { name: "Simon James", role: "Chief Executive Officer", photo: simonPhoto.url, position: "object-top" },
  { name: "Emma Maclaren", role: "SoCal Portfolio Manager", photo: emmaPhoto.url, position: "object-top" },
  { name: "Cathy", role: "Head of Operations and Notary", photo: cathyPhoto.url, position: "object-top" },
  { name: "Yvonne", role: "Cemetery Broker and Notary", photo: yvonnePhoto.url, position: "object-top" },
];

const eyebrow = "text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground";
const body = "text-base leading-relaxed text-muted-foreground";
const textLink = "inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary";
const regionHref = (base: string, name: string) => `${base}?region=${encodeURIComponent(name)}`;

/**
 * Shows the opening lines and lets the reader open the rest. The full text is
 * always in the page, so search engines read all of it.
 */
const Expandable = ({ children, label, className = "", clamp = "line-clamp-6" }: { children: ReactNode; label: string; className?: string; clamp?: string }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={className}>
      <div className={open ? "" : clamp}>{children}</div>
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${open ? "Show less" : "Read more"} about ${label}`}
        onClick={() => setOpen((v) => !v)}
        className="mt-3 inline-flex items-center gap-1 text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
      >
        {open ? "Show less" : "Read more"}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
    </div>
  );
};

const AboutSeoSection = () => (
  <section className="bg-background px-4 py-20 sm:px-8 sm:py-28" aria-labelledby="about-seo-heading">
    <div className="mx-auto max-w-[1240px]">
      {/* Opening: headline beside Simon's introduction */}
      <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <header>
          <p className={eyebrow}>Texas Cemetery Brokers · All of Texas</p>
          <h2 id="about-seo-heading" className="mt-5 font-display text-4xl leading-[1.12] text-foreground sm:text-[2.6rem]">
            Cemetery brokers help people buy and sell cemetery property: graves, niches, mausoleum crypts and urn spaces.
          </h2>
        </header>
        <div className={`space-y-5 lg:pt-9 ${body}`}>
          <p data-simon-review>
            People buy plots thinking they’ll be in one location, and ten or twenty years later they’re in a different state. Their connection back to the original location and the original cemetery is pretty weak. Others are going through the records of a recently deceased relative, maybe as the executor of a will, and suddenly there’s the deed. If that property is no longer needed, there may be a way to get some value from it.
          </p>
          <Expandable label="how Texas Cemetery Brokers helps" clamp="line-clamp-3">
            <p data-simon-review>
              That’s where Texas Cemetery Brokers can help. For most people coming into this, it’s brand new. It’s not a business you experience multiple times in a lifetime, and most people just don’t know how the system works. Neither should they. We explain the role of a broker, the role of a cemetery and the role of a funeral director, and how these different people can help. We’re real people, and we care about the people we serve. We’ve all suffered losses ourselves, so we understand how this feels.
            </p>
          </Expandable>
        </div>
      </div>

      {/* Three plain columns: selling, buying, the broker's role */}
      <div className="mt-14 grid border-t border-foreground/15 md:grid-cols-3 md:divide-x md:divide-foreground/15 sm:mt-16">
        <article className="flex flex-col border-b border-foreground/15 py-8 md:border-b-0 md:py-10 md:pr-10">
          <p className={eyebrow}>01 · Selling</p>
          <Expandable label="selling" className="mt-5">
            <p data-simon-review className={body}>
            Whether a plot is sold to a relative, to a third party or through a broker, there’s a lot of paperwork to get through. The first thing is the deed. You have to prove that you, or whoever you’re representing, actually has the right to sell it. If the original owner has passed away, there may be co-owners (a brother, a sister, nieces and nephews, a spouse), and the cemetery will need to see in writing that they all agree. They’re not trying to be difficult. They’re being precise for a reason. You can’t transfer a space to the wrong person, ever, because that would be a disaster. We organize the paperwork, gather the signatures, check with the cemetery that they’ll allow the transfer, and value the property on the resale market. We help organize that work across Dallas–Fort Worth, Greater Houston, Austin, San Antonio and El Paso. Seller listing packages start at $299; valuations are free.
          </p>
          </Expandable>
          <Link to="/sell" className={`mt-6 self-start md:mt-auto md:pt-6 ${textLink}`}>List a plot you own <ArrowUpRight className="h-4 w-4" /></Link>
        </article>
        <article className="flex flex-col border-b border-foreground/15 py-8 md:border-b-0 md:px-10 md:py-10">
          <p className={eyebrow}>02 · Buying</p>
          <Expandable label="buying" className="mt-5">
            <p data-simon-review className={body}>
            For buyers, it’s a deeply personal decision. Some want to be near a tree, others want to be as far away as possible. Some would like a slope with a view, others want it as flat as possible. There’s a great deal about relatives visiting and the ease of getting to the plot. People look at where the plot is positioned, how it’s being kept and looked after, and whether it’s a place they feel some sort of bond with. We help people trying to locate specific plots. Somebody might have had a family member buried in a particular location and they’re looking for something nearby, or they’re pre-planning and they know what they want. Buying ahead, you can choose in your own time and be calm about it, and you’re locking in today’s price. Resale prices are typically 30–50% below cemetery retail, and interest-free financing is available for pre-need buyers.
          </p>
          </Expandable>
          <Link to="/cemeteries" className={`mt-6 self-start md:mt-auto md:pt-6 ${textLink}`}>Browse Texas cemeteries <ArrowUpRight className="h-4 w-4" /></Link>
        </article>
        <article className="flex flex-col py-8 md:py-10 md:pl-10">
          <p className={eyebrow}>03 · The broker’s role</p>
          <Expandable label="the broker’s role" className="mt-5">
            <p data-simon-review data-emma-editorial="broker-role" className={body}>A cemetery broker works for families buying or selling property within a cemetery, not selling the cemetery itself. The cemetery sells plots itself, maintains the grounds, and is responsible for the actual place. The funeral director handles the service. The broker is the person who finds a buyer and a seller and makes a deal happen. What you actually have is the right to have your remains interred in that plot, and we check the ownership, explain the process and organize the transfer paperwork. There’s no script and no rush. We help people at their own pace.</p>
          </Expandable>
          <Link to="/guides/what-does-a-cemetery-broker-do" className={`mt-6 self-start md:mt-auto md:pt-6 ${textLink}`}>What a cemetery broker actually does <ArrowUpRight className="h-4 w-4" /></Link>
        </article>
      </div>

      {/* Where we work: thumbnails of the city pages */}
      <div className="border-t border-foreground/15 pt-10 sm:pt-12" aria-labelledby="where-we-work-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h3 id="where-we-work-heading" className="font-display text-2xl text-foreground sm:text-3xl">Where we work</h3>
          <p className="text-sm text-muted-foreground">
            Also {EL_PASO} — Restlawn, Evergreen, Mt. Carmel.{" "}
            <Link to={regionHref("/cemeteries", EL_PASO)} className="text-foreground underline underline-offset-4 hover:text-primary">Buy</Link>
            {" · "}
            <Link to={regionHref("/sell", EL_PASO)} className="text-foreground underline underline-offset-4 hover:text-primary">Sell</Link>
          </p>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
          {metros.map((m) => (
            <li key={m.slug}>
              <Link to={`/cemetery-plots-for-sale-${m.slug}`} className="group block" aria-label={`Cemetery plots for sale in ${m.name}`}>
                <div className="overflow-hidden bg-muted">
                  <img
                    src={m.photo}
                    alt={m.alt}
                    loading="lazy"
                    width={600}
                    height={450}
                    style={{ objectPosition: m.position }}
                    className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                </div>
                <p className="mt-4 flex items-center justify-between gap-2 font-display text-lg leading-tight text-foreground sm:text-xl">
                  {m.name}
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                </p>
              </Link>
              <p className="mt-1.5 text-sm leading-snug text-muted-foreground">{m.desc}</p>
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <Link to={regionHref("/cemeteries", m.name)} className="text-foreground underline underline-offset-4 hover:text-primary">Buy in {m.short}</Link>
                <Link to={regionHref("/sell", m.name)} className="text-foreground underline underline-offset-4 hover:text-primary">Sell in {m.short}</Link>
              </p>
            </li>
          ))}
        </ul>
      </div>

      {/* Bayer Cemetery Brokers partnership — framed like the annual report */}
      <div className="mt-20 grid gap-10 border border-foreground/20 bg-valuation-paper px-5 py-9 shadow-soft sm:mt-24 sm:px-8 lg:grid-cols-[minmax(280px,0.9fr)_2fr] lg:items-center lg:gap-14 lg:px-12 lg:py-12">
        <div>
          <p className={eyebrow}>In partnership with Bayer Cemetery Brokers</p>
          <h3 className="mt-3 font-display text-3xl leading-tight text-foreground sm:text-4xl">Real people handle every transfer.</h3>
          <p className={`mt-4 ${body}`}>
            Every transaction is handled in partnership with{" "}
            <a href="https://bayercemeterybrokers.com" target="_blank" rel="noopener noreferrer" className="text-foreground underline underline-offset-4">
              Bayer Cemetery Brokers
            </a>
            , a licensed California brokerage that has closed thousands of cemetery property transfers since 1996. Real people answer the phone, read the paperwork and see each transfer through. These are some of them.
          </p>
          <Link to="/partners" className={`mt-5 ${textLink}`}>About the partnership <ArrowUpRight className="h-4 w-4" /></Link>
        </div>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-4">
          {team.map((person) => (
            <li key={person.name}>
              <div className="overflow-hidden bg-muted">
                <img
                  src={person.photo}
                  alt={`${person.name}, ${person.role}, Bayer Cemetery Brokers`}
                  loading="lazy"
                  width={300}
                  height={400}
                  className={`aspect-[3/4] w-full object-cover ${person.position}`}
                />
              </div>
              <p className="mt-4 text-sm font-medium text-foreground">{person.name}</p>
              <p className="mt-1 text-xs leading-snug text-muted-foreground">{person.role}</p>
            </li>
          ))}
        </ul>
      </div>

      <a href="https://bayercemeterybrokers.com" target="_blank" rel="noopener noreferrer" className="group mx-auto mt-10 flex w-fit items-center gap-4">
        <img src={bayerLogo} alt="Bayer Cemetery Brokers logo" loading="lazy" width={67} height={56} className="h-14 w-auto shrink-0" />
        <span className={`${eyebrow} transition-colors group-hover:text-foreground`}>Bayer Cemetery Brokers<br />Licensed California brokerage · Est. 1996</span>
      </a>
    </div>
  </section>
);

export default AboutSeoSection;
