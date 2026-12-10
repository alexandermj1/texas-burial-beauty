import { classifiedContentEnabled } from "@/config/classifiedContent";
import { MapPin, Building2, Layers, Sparkles, TrendingUp, Clock3, Eye, HeartHandshake, type LucideIcon } from "lucide-react";

export const PHONE = "+12142304740";
export const PHONE_DISPLAY = "(214) 230-4740";
export const EMAIL = "info@texascemeterybrokers.com";
const SLUG = "sell-cemetery-plot-texas";
const URL = `https://www.texascemeterybrokers.com/${SLUG}`;

export const faqs = [
  { q: "Can you sell a cemetery plot in Texas?", a: "Yes. If you own the right of sepulture in a plot, you can sell it. Check your contract for a right-of-first-refusal clause, confirm co-owners agree, then sell privately or through a broker who handles valuation, buyers, paperwork and the transfer." },
  { q: "How much is my cemetery plot worth in Texas?", a: "It depends on the cemetery, the section and current demand, so the best way to know is a valuation rather than a fixed figure. Resale plots typically sell below the cemetery's current retail price, which is what attracts buyers. We provide a free, plot-specific valuation." },
  { q: "What paperwork is needed to sell a cemetery plot in Texas?", a: "The cemetery needs a conveyance that identifies the seller and buyer, records the transfer and accounts for any cemetery fees. Co-owners or heirs may also need to sign, depending on the ownership record. We confirm the specific requirements with the cemetery." },
  ...(classifiedContentEnabled() ? [{ q: "How long does it take to sell a cemetery plot in Texas?", a: "It depends on the cemetery and your price. High-demand metro plots can sell in weeks through a broker; selling privately can take months or even years, and some plots never find a buyer that way. Accurate pricing and reaching active buyers shortens the timeline." }] : []),
  ...(classifiedContentEnabled() ? [{ q: "Should I use a broker or sell my cemetery plot on a marketplace?", a: "For most sellers, Texas Cemetery Brokers' view is that a broker is the better route. Selling alone means carrying the scam risk, learning a complicated process from scratch and trying to reach buyers who are hard for one person to find. A broker brings funeral-home and pre-need relationships, credibility, fair pricing and the paperwork." }] : []),
  { q: "Will the cemetery buy my plot back?", a: "Sometimes, but often only at the price you originally paid rather than today's value — and many will not buy back at all. An open-market resale usually recovers more of your plot's worth." },
];

export const jsonLd: Record<string, unknown>[] = [
  { "@context": "https://schema.org", "@type": "Article", headline: "How to Sell a Cemetery Plot in Texas", mainEntityOfPage: URL, author: { "@type": "Person", name: "Simon James", worksFor: { "@type": "Organization", name: "Texas Cemetery Brokers" } }, publisher: { "@type": "Organization", name: "Texas Cemetery Brokers" } },
  { "@context": "https://schema.org", "@type": "Service", name: "Cemetery Plot Resale Brokerage", areaServed: { "@type": "State", name: "Texas" }, provider: { "@type": "LocalBusiness", name: "Texas Cemetery Brokers", telephone: PHONE, email: EMAIL, sameAs: ["https://bayercemeterybrokers.com/"] } },
  { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.texascemeterybrokers.com/" },
    { "@type": "ListItem", position: 2, name: "Guides", item: "https://www.texascemeterybrokers.com/guides" },
    { "@type": "ListItem", position: 3, name: "How to Sell a Cemetery Plot in Texas", item: URL },
  ] },
];

export const resources = [
  { label: "Texas Department of Banking — Cemetery & Prepaid Funeral", href: "https://www.dob.texas.gov/cemetery-prepaid-funeral-services", note: "State regulator for perpetual care cemeteries." },
  { label: "Texas Health & Safety Code, Chapter 711", href: "https://statutes.capitol.texas.gov/Docs/HS/htm/HS.711.htm", note: "The official statute governing cemetery property." },
  { label: "How to file a cemetery complaint (TX Dept. of Banking)", href: "https://www.dob.texas.gov/cemetery-prepaid-funeral-services/how-file-complaint", note: "Official complaint process for perpetual care cemeteries." },
  { label: "Texas Funeral Service Commission — Consumer Information", href: "https://tfsc.texas.gov/ConsumerInformation.html", note: "Consumer-facing resources from the state funeral commission." },
  { label: "Texas Cemeteries & Crematories Association", href: "https://www.txcca.us/", note: "State industry association with its own review committee." },
  { label: "Bayer Cemetery Brokers", href: "https://bayercemeterybrokers.com/", note: "Our national partner — nationwide buyer reach." },
  { label: "Beyond the Grave Blog", href: "https://bayercemeterybrokers.com/beyond-the-grave-blog/", note: "Interesting stories and information about the funeral industry, burial traditions and cemeteries." },
];

interface IconItem { Icon: LucideIcon; t: string; d: string }

export const checks = [
  { t: "Read your original contract.", d: "Some cemeteries include a right of first refusal, meaning you must offer the plot back to them before selling to anyone else." },
  { t: "Confirm co-owner consent.", d: "Plots bought jointly with a spouse, sibling, or as a family group need written agreement from all owners under Texas community-property rules." },
  { t: "Check the cemetery's transfer policy.", d: "Each cemetery has its own conveyance forms, transfer fee, and procedure for recording a resale." },
];

export const valueFactors: IconItem[] = [
  { Icon: MapPin, t: "The cemetery & metro", d: "Established, in-demand parks in larger metros carry stronger resale value than rural or remote locations." },
  { Icon: Building2, t: "The section & position", d: "Spaces near trees, water, chapels, gardens or entrances, and plots in well-regarded sections, are more sought after." },
  { Icon: Layers, t: "The property type", d: "Single graves, companion or double-depth spaces, mausoleum crypts and cremation niches each have their own market." },
  { Icon: Sparkles, t: "What's included", d: "Vaults, markers, opening-and-closing rights and transfer fees all affect the net value to a buyer." },
  { Icon: TrendingUp, t: "Current demand", d: "What buyers are actively looking for in that exact cemetery, right now, sets the real ceiling on price." },
];

export { Clock3, Eye, HeartHandshake, TrendingUp };
