// Cemetery page for national, state veterans and Texas State cemeteries, where burial
// depends on eligibility and no private plots are resold: directions and the official
// programme only, with no buying, selling or listing-package sections.
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin, Navigation, ShieldCheck } from "lucide-react";
import { Link } from "@/lib/router-compat";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";
import { bayCemeteries, type CemeteryInfo } from "@/data/cemeteries";
import { ELIGIBILITY_ONLY, type EligibilityProgramme } from "@/data/cemeteryRedirects";
import { cemeteryRouteMeta } from "@/lib/cemeteryRouteMeta";
import { slugify } from "@/lib/cemeterySlug";
import imgMountains from "@/assets/hero/cemetery-mountains.jpg";

const EligibilityCemeteryPage = ({ cemetery, programme }: { cemetery: CemeteryInfo; programme: EligibilityProgramme }) => {
  const slug = slugify(cemetery.name);
  const meta = cemeteryRouteMeta(slug);
  const directions = `https://maps.google.com/?q=${encodeURIComponent(`${cemetery.name}, ${cemetery.address}`)}`;
  const nearby = bayCemeteries
    .filter((c) => c.region === cemetery.region && !ELIGIBILITY_ONLY[slugify(c.name)])
    .slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Cemetery",
    name: cemetery.name,
    address: { "@type": "PostalAddress", streetAddress: cemetery.address, addressLocality: cemetery.city, addressRegion: "TX", addressCountry: "US" },
    url: `https://texascemeterybrokers.com/cemeteries/${slug}`,
  };

  return (
    <div className="min-h-screen bg-background flex flex-col [&>footer]:mt-auto">
      <Seo title={meta?.title ?? cemetery.name} description={meta?.description ?? ""} path={`/cemeteries/${slug}`} jsonLd={jsonLd} />
      <Navbar forceScrolled />

      <section className="relative pt-28 md:pt-32 pb-14 md:pb-20 overflow-hidden border-b border-border/60">
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <img src={imgMountains} alt="" className="absolute inset-0 w-full h-full object-cover opacity-[0.18]" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/60 to-background" />
          <div className="absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-sage-light/55 via-sand-light/30 to-transparent" />
        </div>

        <div className="container mx-auto px-6 relative">
          <Link to="/cemeteries" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8">
            <ArrowLeft className="w-4 h-4" /> All Texas cemeteries
          </Link>

          <div className="grid lg:grid-cols-[1.15fr_1fr] gap-10 lg:gap-14 items-start">
            <div>
              <p className="text-[11px] tracking-[0.28em] uppercase text-primary font-medium mb-4">
                {cemetery.region} · Burial by eligibility
              </p>
              <h1 className="font-display text-4xl md:text-6xl lg:text-[64px] text-foreground leading-[1.02] mb-5 tracking-tight">
                {cemetery.name}
              </h1>
              <p className="text-muted-foreground text-base md:text-lg leading-relaxed max-w-xl flex items-start gap-2 mb-7">
                <MapPin className="w-4 h-4 mt-1.5 text-primary shrink-0" />
                {cemetery.address}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 max-w-xl">
                <a
                  href={programme.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex-1 inline-flex items-center justify-between gap-3 px-6 py-4 bg-primary text-primary-foreground font-medium rounded-2xl hover:bg-primary/90 transition-all"
                >
                  <span className="flex flex-col items-start text-left">
                    <span className="text-[10px] tracking-[0.2em] uppercase opacity-70">Official source</span>
                    <span className="text-base">{programme.label}</span>
                  </span>
                  <ArrowUpRight className="w-5 h-5 shrink-0 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-transform" />
                </a>
                <a
                  href={directions}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-4 bg-background border border-border text-foreground font-medium rounded-2xl hover:border-primary transition-colors"
                >
                  <Navigation className="w-4 h-4 text-primary" /> Directions
                </a>
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card/80 p-7 md:p-8">
              <ShieldCheck className="w-6 h-6 text-primary mb-4" />
              <h2 className="font-display text-2xl md:text-3xl text-foreground leading-tight mb-3">
                Burial here depends on eligibility.
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                We do not list private plots at this cemetery, and spaces here are not bought or sold. {programme.line}
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                Eligibility is decided by the {programme.authority}, not by us. Please confirm your own case with them directly.
              </p>
            </div>
          </div>
        </div>
      </section>

      {nearby.length > 0 && (
        <section className="py-14 md:py-16">
          <div className="container mx-auto px-6">
            <div className="flex items-end justify-between gap-6 mb-8">
              <div>
                <p className="text-[11px] tracking-[0.28em] uppercase text-primary font-medium mb-3">Looking for a private cemetery instead?</p>
                <h2 className="font-display text-2xl md:text-3xl text-foreground">Private cemeteries in {cemetery.region}</h2>
              </div>
              <Link to="/cemeteries" className="text-sm text-primary hover:underline inline-flex items-center gap-1 whitespace-nowrap">
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {nearby.map((c) => (
                <Link
                  key={c.name}
                  to={`/cemeteries/${slugify(c.name)}`}
                  className="group block bg-background rounded-2xl p-5 border border-border hover:border-primary/40 hover:-translate-y-0.5 transition-all"
                >
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-sage-light text-primary text-[11px] font-medium mb-2">{c.city}</span>
                  <h3 className="font-display text-base text-foreground mb-2 group-hover:text-primary transition-colors line-clamp-2">{c.name}</h3>
                  <span className="inline-flex items-center gap-1.5 text-primary text-sm font-medium group-hover:gap-2.5 transition-all">
                    Learn more <ArrowRight className="w-4 h-4" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
};

export default EligibilityCemeteryPage;
