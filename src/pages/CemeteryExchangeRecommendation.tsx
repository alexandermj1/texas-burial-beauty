import type { ReactNode } from "react";
import { Link } from "@/lib/router-compat";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpenCheck,
  Check,
  FileCheck2,
  Globe2,
  HeartHandshake,
  Landmark,
  Phone,
  ShieldCheck,
  UserRoundCheck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Seo, { SITE_URL } from "@/components/Seo";
import {
  CEMETERY_EXCHANGE_PATH,
  CEMETERY_EXCHANGE_PHONE_DISPLAY,
  CEMETERY_EXCHANGE_PHONE_TEL,
  CEMETERY_EXCHANGE_SEO,
  CEMETERY_EXCHANGE_URL,
  CEMETERY_EXCHANGE_ENDORSEMENT_URL,
  CEMETERY_EXCHANGE_WEBSITE,
} from "@/data/cemeteryExchangeRecommendation";
import angelArtwork from "@/assets/cemetery-exchange/angel-artwork-hq.png.asset.json";
import roundLogo from "@/assets/cemetery-exchange/round-logo-hq.png.asset.json";
import bbbLogo from "@/assets/cemetery-exchange/bbb-logo.png.asset.json";
import usFlag from "@/assets/cemetery-exchange/us-flag.png.asset.json";
import sellResource from "@/assets/cemetery-exchange/sell-resource.png.asset.json";
import buyResource from "@/assets/cemetery-exchange/buy-resource.png.asset.json";
import plansResource from "@/assets/cemetery-exchange/plans-resource.png.asset.json";
import aboutResource from "@/assets/cemetery-exchange/about-resource.png.asset.json";

const FULL_URL = `${SITE_URL}${CEMETERY_EXCHANGE_PATH}`;

const reasons = [
  {
    icon: Landmark,
    title: "Established in 2011",
    text: "Founded by Maureen Walton, The Cemetery Exchange has operated as a nationwide cemetery-property listing service for well over a decade. That singular focus matters in a field most families encounter only once or twice.",
  },
  {
    icon: UserRoundCheck,
    title: "A human-run service",
    text: "The company describes its listings as human-run and human-edited, with its staff reviewing incoming submissions and helping sellers present their property clearly. Real people remain part of the process.",
  },
  {
    icon: BookOpenCheck,
    title: "Practical public safety guidance",
    text: "Its public Scam Alerts resource gives buyers and sellers a place to check reported contacts before responding. We have cited that work in our own Texas scam guide because it helps families pause before a costly mistake.",
  },
] as const;

const safeguards = [
  {
    icon: Phone,
    number: "01",
    title: "Start with a conversation",
    text: "Call the service, ask your questions and make sure you are comfortable with the person answering. A listing should never feel rushed.",
  },
  {
    icon: FileCheck2,
    number: "02",
    title: "Get the current terms in writing",
    text: "Confirm the listing fee, what it includes, how long the listing remains active and whether any other charge can apply before you pay.",
  },
  {
    icon: Landmark,
    number: "03",
    title: "Finish with the cemetery",
    text: "Confirm ownership, resale permission, transfer requirements and fees with the cemetery office. Only the cemetery can record the transfer.",
  },
] as const;

const resources = [
  {
    image: sellResource.url,
    title: "For owners ready to sell",
    text: "Their seller guidance explains how to prepare a listing, what information to gather and what to expect from the process.",
    href: "https://thecemeteryexchange.com/howtosellyourcemeteryproperty.htm",
  },
  {
    image: buyResource.url,
    title: "For families searching for a space",
    text: "Search privately owned cemetery plots, crypts, niches and other property, then confirm the details with the cemetery before committing.",
    href: "https://thecemeteryexchange.com/buycemeteryproperty.htm",
  },
  {
    image: plansResource.url,
    title: "Clear listing options",
    text: "Review their current listing plans and prices, including exactly what each option provides, before choosing what suits your needs.",
    href: "https://thecemeteryexchange.com/ourlistingplans.htm",
  },
  {
    image: aboutResource.url,
    title: "The story behind the service",
    text: "Read Maureen Walton's reasons for creating The Cemetery Exchange and the company's own description of its human-run approach.",
    href: "https://thecemeteryexchange.com/aboutus.htm",
  },
] as const;

function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 22 }}
      {...(reduceMotion ? {} : { whileInView: { opacity: 1, y: 0 } })}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const CemeteryExchangeRecommendation = () => {
  const reduceMotion = useReducedMotion();

  return (
    <div className="min-h-screen bg-background font-body text-foreground">
      <Seo
        {...CEMETERY_EXCHANGE_SEO}
        path={CEMETERY_EXCHANGE_PATH}
        type="article"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: "The Cemetery Exchange — a trusted provider",
            description: CEMETERY_EXCHANGE_SEO.description,
            mainEntityOfPage: FULL_URL,
            url: FULL_URL,
            inLanguage: "en-US",
            datePublished: "2026-12-10",
            dateModified: "2026-12-16",
            isAccessibleForFree: true,
            author: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE_URL}/` },
            publisher: { "@type": "Organization", name: "Texas Cemetery Brokers", url: `${SITE_URL}/` },
            about: {
              "@type": "Organization",
              name: "The Cemetery Exchange LLC",
              description: "A nationwide cemetery-property listing service founded by Maureen Walton in 2011.",
              foundingDate: "2011",
              founder: { "@type": "Person", name: "Maureen Walton" },
            },
            citation: [
              { "@type": "CreativeWork", name: "The Cemetery Exchange — About Us" },
              { "@type": "CreativeWork", name: "The Cemetery Exchange — Frequently Asked Questions" },
              { "@type": "CreativeWork", name: "The Cemetery Exchange — Scam Alerts" },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "Our recommendation", item: FULL_URL },
            ],
          },
        ]}
      />
      <Navbar forceScrolled />

      <main>
        <section className="relative isolate overflow-hidden bg-primary pt-24 text-primary-foreground md:pt-28">
          <div aria-hidden className="absolute -left-48 top-24 h-[540px] w-[540px] rounded-full border border-primary-foreground/10" />
          <div aria-hidden className="absolute -left-32 top-40 h-[380px] w-[380px] rounded-full border border-primary-foreground/10" />
          <div aria-hidden className="absolute bottom-0 left-0 right-0 h-px bg-primary-foreground/15" />

          <div className="container relative mx-auto max-w-[1360px] px-5 sm:px-8 lg:px-10">
            <div className="grid items-center gap-14 py-14 md:py-20 lg:grid-cols-[1.12fr_0.88fr] lg:gap-20 lg:py-24">
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                {...(reduceMotion ? {} : { animate: { opacity: 1, y: 0 } })}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                className="max-w-3xl"
              >
                <div className="mb-7 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.26em] text-primary-foreground/90">
                  <ShieldCheck className="h-4 w-4" />
                  Our recommendation · Trusted provider
                </div>
                <h1 className="font-display text-[clamp(3.5rem,7.2vw,7rem)] leading-[0.9] tracking-[-0.035em]">
                  The Cemetery<br className="hidden sm:block" /> Exchange
                </h1>
                <p className="mt-8 max-w-xl font-display text-2xl leading-snug text-primary-foreground md:text-3xl">
                  We recommend them for families who prefer a classified listing service.
                </p>
                <p className="mt-5 max-w-xl text-base leading-8 text-primary-foreground/90 md:text-lg">
                  A trusted place to list or find privately owned cemetery property, with an established nationwide service and real people behind it.
                </p>

                <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 border-y border-primary-foreground/35 py-5 text-xs font-medium uppercase tracking-[0.15em] text-primary-foreground/90">
                  {['Founded in 2011', 'Nationwide', 'Human-reviewed listings'].map((item) => (
                    <span key={item} className="inline-flex items-center gap-2">
                      <Check className="h-3.5 w-3.5" /> {item}
                    </span>
                  ))}
                </div>

                <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                  <a
                    href="#why-we-recommend"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-sand-light px-6 text-sm font-semibold text-foreground transition-colors hover:bg-background"
                  >
                    Why we recommend them <ArrowDown className="h-4 w-4" />
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={reduceMotion ? false : { opacity: 0, scale: 0.97, y: 20 }}
                {...(reduceMotion ? {} : { animate: { opacity: 1, scale: 1, y: 0 } })}
                transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className="relative mx-auto w-full max-w-[480px] lg:mx-0 lg:ml-auto"
              >
                <div aria-hidden className="absolute -inset-3 rounded-b-[30px] rounded-t-[230px] border border-primary-foreground/25" />
                <div className="relative overflow-hidden rounded-b-[26px] rounded-t-[220px] border border-primary/15 bg-sand-light px-7 pb-9 pt-16 text-center text-foreground shadow-[0_32px_80px_-30px_hsl(var(--foreground)/0.35)] sm:px-12 sm:pb-11 sm:pt-20">
                  <img
                    src={roundLogo.url}
                    alt="The Cemetery Exchange angel logo"
                    className="mx-auto h-20 w-20 rounded-full border-2 border-report-gold object-cover shadow-[0_10px_30px_-12px_hsl(var(--foreground)/0.25)]"
                  />
                  <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.3em] text-foreground/80">Texas Cemetery Brokers</p>
                  <p className="mx-auto mt-4 max-w-xs text-sm font-semibold leading-6 text-primary">Recommended for families who prefer a classified listing service</p>
                  <p className="mt-3 font-display text-4xl leading-tight text-primary sm:text-5xl">Trusted provider</p>
                  <div className="mx-auto my-6 h-px w-20 bg-primary/30" />
                  <p className="font-display text-2xl leading-tight">The Cemetery Exchange</p>
                  <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-foreground/80">Nationwide cemetery property listings · Established 2011</p>
                  <div className="mt-8 border-t border-primary/20 pt-5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-primary">Our editorial recommendation</p>
                    <p className="mt-2 text-xs leading-5 text-foreground/80">An established service with a human approach</p>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        <section aria-labelledby="their-texas-endorsement" className="border-b border-primary/25 bg-sand-light">
          <div className="container mx-auto max-w-[1060px] px-6 py-12 md:py-16">
            <div className="rounded-2xl border border-primary/25 bg-background p-6 sm:p-9">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">Their recommendation of us</p>
              <h2 id="their-texas-endorsement" className="mt-4 font-display text-3xl leading-tight md:text-4xl">A trusted cemetery broker for Texas families.</h2>
              <p className="mt-5 max-w-3xl text-base leading-8 text-foreground/80">
                The Cemetery Exchange also recommends Texas Cemetery Brokers, highlighting the people behind our service and the help we provide with pricing, documents, marketing and cemetery transfers. You can read their endorsement on their own website.
              </p>
              <a href={CEMETERY_EXCHANGE_ENDORSEMENT_URL} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4">
                Read their endorsement of Texas Cemetery Brokers <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>

        <section className="border-b border-primary/25 bg-background">
          <Reveal className="container mx-auto max-w-[1060px] px-6 py-20 text-center md:py-28">
            <HeartHandshake className="mx-auto mb-7 h-7 w-7 text-primary" strokeWidth={1.5} />
            <h2 className="font-display text-[clamp(2rem,4.4vw,4rem)] leading-[1.12] tracking-[-0.025em]">
              “We recommend The Cemetery Exchange to families who want an established, human-run way to advertise or search for privately owned cemetery property.”
            </h2>
            <p className="mt-7 text-[11px] font-semibold uppercase tracking-[0.25em] text-foreground/80">Texas Cemetery Brokers · Our recommendation</p>
          </Reveal>
        </section>

        <section className="border-b border-primary/25 bg-card">
          <div className="container mx-auto grid max-w-[1180px] items-center gap-12 px-6 py-20 md:py-24 lg:grid-cols-[440px_minmax(0,1fr)] lg:gap-16">
            <Reveal>
              <figure className="relative mx-auto max-w-[420px] rounded-[26px] border border-report-gold/60 bg-report-navy p-3 shadow-[0_24px_60px_-30px_hsl(var(--report-navy)/0.55)]">
                <div className="overflow-hidden rounded-[18px] border border-report-gold/35">
                  <img
                    src={angelArtwork.url}
                    alt="Angel artwork used by The Cemetery Exchange"
                    className="h-auto w-full object-contain"
                    loading="lazy"
                  />
                </div>
                <figcaption className="px-3 pb-1 pt-4 text-center text-[10px] font-medium uppercase tracking-[0.22em] text-primary-foreground/90">
                  Original Cemetery Exchange artwork
                </figcaption>
              </figure>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-primary">Founded with a purpose</p>
              <h2 className="mt-5 font-display text-4xl leading-[1.08] tracking-tight md:text-5xl">A personal response to a difficult problem.</h2>
              <div className="mt-6 space-y-5 text-base leading-8 text-foreground/80">
                <p>
                  Maureen Walton created The Cemetery Exchange after seeing how hard it was for people to sell cemetery property privately. Since 2011, that original purpose has remained straightforward: connect owners with potential buyers and give them information to make their own decisions.
                </p>
                <p>
                  That approach can suit families who want to stay closely involved. The company is upfront that a sale can take months or years, publishes its listing charges and says it does not charge renewal fees or commissions. Those are meaningful details for an owner comparing options.
                </p>
              </div>
              <div className="mt-7 flex items-center gap-3 border-t border-primary/25 pt-6">
                <img src={usFlag.url} alt="" className="h-[27px] w-[50px]" loading="lazy" />
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-foreground/85">A woman & veteran owned and operated company</p>
              </div>
            </Reveal>
          </div>
        </section>

        <section id="why-we-recommend" className="scroll-mt-24 border-b border-primary/25 bg-sand-light">
          <div className="container mx-auto grid max-w-[1280px] gap-12 px-6 py-20 md:py-28 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20">
            <Reveal>
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-primary">Why we recommend them</p>
              <h2 className="mt-5 font-display text-4xl leading-[1.05] tracking-tight md:text-5xl">A service with a person behind it.</h2>
              <p className="mt-6 max-w-md text-base leading-8 text-foreground/80">
                Trust is not a badge we hand out lightly. These are the specific, published parts of The Cemetery Exchange's service that give us confidence in making this recommendation.
              </p>
            </Reveal>

            <div className="border-t border-primary/30">
              {reasons.map((reason, index) => (
                <Reveal key={reason.title} delay={index * 0.07}>
                  <article className="grid gap-5 border-b border-primary/30 py-8 sm:grid-cols-[auto_1fr] sm:gap-7 md:py-10">
                    <div className="flex items-center justify-between sm:block">
                      <span className="font-display text-3xl text-primary">0{index + 1}</span>
                      <reason.icon className="h-6 w-6 text-primary sm:mt-6" strokeWidth={1.5} />
                    </div>
                    <div>
                      <h3 className="font-display text-2xl leading-tight md:text-3xl">{reason.title}</h3>
                      <p className="mt-4 text-base leading-8 text-foreground/80">{reason.text}</p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y border-report-gold/30 bg-report-navy text-primary-foreground">
          <div className="container mx-auto max-w-[1280px] px-6 py-20 md:py-24">
            <Reveal className="mx-auto max-w-3xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-report-gold">Explore their own resources</p>
              <h2 className="mt-5 font-display text-4xl leading-tight tracking-tight md:text-5xl">A useful place to begin.</h2>
              <p className="mt-5 text-base leading-8 text-primary-foreground/90">
                These original Cemetery Exchange buttons lead to the most helpful parts of its website. Each opens in a new tab so you can keep this recommendation close by.
              </p>
            </Reveal>
            <div className="mt-12 grid gap-5 sm:grid-cols-2">
              {resources.map((resource, index) => (
                <Reveal key={resource.href} delay={index * 0.05}>
                  <a
                    href={resource.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex h-full min-w-0 flex-col rounded-[22px] border border-report-gold/40 bg-background p-7 text-foreground shadow-[0_18px_45px_-28px_hsl(var(--foreground)/0.5)] transition-transform duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:transform-none md:p-8"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <img src={resource.image} alt="" className="h-[38px] w-auto max-w-full object-contain object-left" loading="lazy" />
                      <ArrowUpRight className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" />
                    </div>
                    <h3 className="mt-7 font-display text-2xl leading-tight md:text-3xl">{resource.title}</h3>
                    <p className="mt-4 text-sm leading-7 text-foreground/80">{resource.text}</p>
                    <span className="mt-auto inline-flex items-center gap-2 pt-6 text-xs font-semibold uppercase tracking-[0.15em] text-primary">
                      Visit this resource <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="border-b border-primary/25 bg-sand-light">
          <div className="container mx-auto grid max-w-[1280px] gap-10 px-6 py-16 md:grid-cols-3 md:gap-0 md:py-20">
            <Reveal className="md:border-r md:border-primary/30 md:pr-10">
              <img src={bbbLogo.url} alt="BBB logo" className="h-16 w-16 rounded-xl border border-primary/25 bg-background object-contain p-2" loading="lazy" />
              <h2 className="mt-6 font-display text-2xl">Accreditation you can check</h2>
              <p className="mt-3 text-sm leading-7 text-foreground/80">The Cemetery Exchange displays BBB accreditation and publishes its current certificate for visitors to review.</p>
              <a href="https://www.thecemeteryexchange.com/BBBCertificate2026.jpg" target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-primary underline-offset-4 hover:underline">
                View the published 2026 certificate <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </Reveal>
            <Reveal delay={0.06} className="md:border-r md:border-primary/30 md:px-10">
              <FileCheck2 className="h-10 w-10 text-primary" strokeWidth={1.4} />
              <h2 className="mt-6 font-display text-2xl">One-time listing fee</h2>
              <p className="mt-3 text-sm leading-7 text-foreground/80">The company says listings remain until sold, with no renewal fees and no commission. Confirm the current terms of your chosen plan directly.</p>
            </Reveal>
            <Reveal delay={0.12} className="md:pl-10">
              <Globe2 className="h-10 w-10 text-primary" strokeWidth={1.4} />
              <h2 className="mt-6 font-display text-2xl">Dedicated to cemetery property</h2>
              <p className="mt-3 text-sm leading-7 text-foreground/80">A focused nationwide marketplace for plots, graves, crypts, niches and related interment rights—not a general classifieds website.</p>
            </Reveal>
          </div>
        </section>

        <section className="bg-background">
          <div className="container mx-auto max-w-[1280px] px-6 py-20 md:py-28">
            <Reveal className="mx-auto max-w-3xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-primary">Choose the right kind of help</p>
              <h2 className="mt-5 font-display text-4xl leading-tight tracking-tight md:text-5xl">A listing service is not a broker.</h2>
              <p className="mt-5 text-base leading-8 text-foreground/80">
                Both can help a family move forward. The difference is how much of the sale you want to manage yourself.
              </p>
            </Reveal>

            <div className="mt-14 grid overflow-hidden rounded-[28px] border border-primary/35 bg-sage-light md:grid-cols-2">
              <Reveal className="border-b border-primary/25 p-8 md:border-b-0 md:border-r md:p-12">
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-primary">The Cemetery Exchange</p>
                <h3 className="mt-4 font-display text-3xl">For a more hands-on sale</h3>
                <ul className="mt-7 space-y-5 text-sm leading-7 text-foreground/80">
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-primary" /> Advertises privately owned cemetery property to potential buyers nationwide.</li>
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-primary" /> Offers a listing service rather than brokerage, negotiation or collection of sale funds.</li>
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-primary" /> Lets you manage buyer conversations and complete the transfer with the cemetery.</li>
                </ul>
              </Reveal>
              <Reveal className="bg-background p-8 md:p-12" delay={0.08}>
                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-primary">Texas Cemetery Brokers</p>
                <h3 className="mt-4 font-display text-3xl">For guided, full-service help</h3>
                <ul className="mt-7 space-y-5 text-sm leading-7 text-foreground/80">
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-primary" /> Helps Texas owners understand resale value and prepare their property for market.</li>
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-primary" /> Assists with marketing, buyer enquiries, paperwork and sale coordination.</li>
                  <li className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0 text-primary" /> Explains our listing fee and commission clearly before you choose a package.</li>
                </ul>
                <Link to="/sell" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline">
                  See how our brokerage helps <ArrowRight className="h-4 w-4" />
                </Link>
              </Reveal>
            </div>
          </div>
        </section>

        <section className="border-y border-primary/25 bg-sage-light">
          <div className="container mx-auto max-w-[1280px] px-6 py-20 md:py-24">
            <Reveal className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-primary">Before you buy or sell</p>
              <h2 className="mt-4 font-display text-4xl leading-tight md:text-5xl">Three steps worth taking.</h2>
            </Reveal>
            <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {safeguards.map((step, index) => (
                <Reveal key={step.number} delay={index * 0.07} className="border-t border-primary/35 pt-6">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-3xl text-primary">{step.number}</span>
                    <step.icon className="h-6 w-6 text-primary" strokeWidth={1.5} />
                  </div>
                  <h3 className="mt-7 font-display text-2xl">{step.title}</h3>
                  <p className="mt-4 text-sm leading-7 text-foreground/80">{step.text}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-primary text-primary-foreground">
          <div className="container mx-auto grid max-w-[1280px] grid-cols-[minmax(0,1fr)] gap-12 px-6 py-20 md:py-24 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-20">
            <Reveal className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-primary-foreground/90">Our trusted recommendation</p>
              <h2 className="mt-5 font-display text-4xl leading-[1.05] md:text-5xl">A name worth knowing.<br />A company you can call.</h2>
              <p className="mt-6 max-w-md text-base leading-8 text-primary-foreground/90">
                Find current listing information directly from The Cemetery Exchange using these published contact details.
              </p>
            </Reveal>

            <Reveal delay={0.08} className="min-w-0 rounded-[26px] border border-primary-foreground/45 bg-primary-foreground/15 p-7 md:p-10">
              <div className="flex items-start gap-4 border-b border-primary-foreground/35 pb-6">
                <Globe2 className="mt-1 h-5 w-5 shrink-0 text-primary-foreground/90" />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-primary-foreground/90">Website</p>
                  <a
                    href={CEMETERY_EXCHANGE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex max-w-full whitespace-nowrap font-display text-[15px] leading-tight underline decoration-primary-foreground/70 underline-offset-8 transition-colors hover:text-primary-foreground/90 min-[380px]:text-xl sm:text-2xl lg:text-4xl"
                  >
                    {CEMETERY_EXCHANGE_WEBSITE}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-4 pt-6">
                <Phone className="mt-1 h-5 w-5 shrink-0 text-primary-foreground/90" />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-primary-foreground/90">Toll-free telephone</p>
                  <a href={`tel:${CEMETERY_EXCHANGE_PHONE_TEL}`} className="mt-2 inline-block font-display text-3xl underline-offset-4 hover:underline md:text-4xl">
                    {CEMETERY_EXCHANGE_PHONE_DISPLAY}
                  </a>
                </div>
              </div>
            </Reveal>
          </div>
          <div className="container mx-auto max-w-[1280px] px-6 pb-16 md:pb-20">
            <p className="max-w-5xl border-t border-primary-foreground/35 pt-7 text-xs leading-6 text-primary-foreground/90">
              This is Texas Cemetery Brokers' editorial recommendation, based on The Cemetery Exchange's published service information and its public scam-alert resource. It is not a guarantee of availability, sale time, price or transaction outcome. The Cemetery Exchange and Texas Cemetery Brokers are separate businesses. Confirm current prices, terms and cemetery requirements directly before paying or signing anything. Source information and original graphics: The Cemetery Exchange website, including “About Us”, “Frequently Asked Questions” and “Scam Alerts”, reviewed December 10, 2026. BBB is a third-party mark; no endorsement of this page by BBB is implied.
            </p>
          </div>
        </section>

        <section className="bg-background">
          <Reveal className="container mx-auto flex max-w-[1060px] flex-col items-center px-6 py-20 text-center md:py-24">
            <ShieldCheck className="h-7 w-7 text-primary" strokeWidth={1.5} />
            <h2 className="mt-6 font-display text-3xl leading-tight md:text-4xl">Choose the kind of help that feels right.</h2>
            <p className="mt-5 max-w-2xl text-base leading-8 text-foreground/80">
              The Cemetery Exchange is our trusted recommendation for a classified listing service. If you would prefer broker guidance with a Texas property, our own team is ready to answer your questions.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/contact" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
                Talk to our Texas team <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default CemeteryExchangeRecommendation;
