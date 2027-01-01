// Per-route SEO metadata: the title, description, canonical address and sharing
// tags each public page sends in its server-rendered HTML (see src/lib/routeHead.ts).

import { COST_GUIDE_SEO, DIRECTORY_SEO, TRANSFER_GUIDE_SEO } from "@/data/publicSeoUpgrades";
import { SCAM_GUIDE_PATH, SCAM_GUIDE_SEO } from "@/data/scamGuide";
import { FORUM_PATH, FORUM_SEO } from "@/lib/forumMeta";
import { FORUM_PUBLIC_ENABLED } from "@/lib/forumAvailability";
import { STATS_PATH, STATS_SEO } from "@/data/texasPlotStatistics";
import { CEMETERY_EXCHANGE_PATH, CEMETERY_EXCHANGE_SEO } from "@/data/cemeteryExchangeRecommendation";

export interface RouteMeta {
  path: string; // url path, e.g. "/buy"
  title: string; // <= 60 chars
  preserveTitle?: boolean;
  description: string; // <= 160 chars
  ogImage?: string;
  type?: "website" | "article";
}

export const STATIC_ROUTES: RouteMeta[] = [
  {
    path: "/",
    title: "Texas Cemetery Brokers | Buy and Sell Cemetery Plots in TX",
    description:
      "Texas Cemetery Brokers is a Texas cemetery plot broker, helping families buy and sell grave plots, mausoleum crypts and cremation niches across the state.",
  },
  {
    path: "/buy",
    title: "Buy a Cemetery Plot in Texas | Texas Cemetery Brokers",
    description:
      "Find below-market cemetery plots, niches, crypts and mausoleums across Texas. Concierge buyer matching in Dallas, Houston, Austin, San Antonio.",
  },
  {
    path: "/sell",
    title: "Sell Your Cemetery Plot in Texas | Texas Cemetery Brokers",
    description:
      "Sell a Texas cemetery plot, niche or crypt. Free valuation within 24 hours, listing packages from $299, and we handle the cemetery paperwork for you.",
  },
  {
    path: "/property-types",
    title: "Cemetery Property Types | Plots, Niches, Crypts in Texas",
    description:
      "Compare cemetery plots, columbarium niches, mausoleum crypts and family estates across Texas — find the option that fits your family.",
  },
  {
    path: "/partners",
    title: "Bayer Cemetery Brokers — Our Texas Partnership",
    description:
      "Our partner brokerage Bayer Cemetery Brokers is licensed in California (CEB 1512) with 30+ years of cemetery resale experience, now serving Texas.",
  },
  {
    path: "/cemeteries",
    ...DIRECTORY_SEO,
    preserveTitle: true,
  },
  {
    path: "/cemetery-maps",
    title: "Texas Cemetery Section Maps | Find a Section by Name",
    description:
      "Section maps for Texas cemeteries. Choose a cemetery to see its map, download it as a PDF, open the official map, or find a section by name.",
  },
  {
    path: "/contact",
    title: "Contact Texas Cemetery Brokers",
    description:
      "Get in touch with Texas Cemetery Brokers. Request a free valuation, ask a buying question, or send a general inquiry — we respond within 24 hours.",
  },
  {
    path: "/guides",
    title: "Cemetery Property Guides | Texas Cemetery Brokers",
    description:
      "Guides and family resources for buying and selling cemetery plots, niches and crypts across Texas — pricing, transfers and paperwork explained.",
  },
  {
    path: "/guides/what-does-a-cemetery-broker-do",
    title: "What Does a Cemetery Broker Do? | Texas Family Guide",
    description: "How a cemetery broker helps families buy and sell plots, checks ownership, finds buyers and coordinates paperwork—and how that differs from a funeral director.",
    type: "article",
  },
  {
    path: "/preneed-cemetery-plots-texas",
    title: "Preneed Cemetery Plots in Texas | Buy Before You Need To",
    description:
      "Buy cemetery plots in Texas ahead of time at today's price — verified by-owner resale spaces, in-person showings and 0% interest over 24 months.",
    type: "article",
  },
  {
    path: "/sell-cemetery-plot-texas",
    title: "How to Sell a Cemetery Plot in Texas (2026 Guide)",
    description:
      "What your plot is worth today, the transfer steps Texas cemeteries require, and listing packages from $299. Free valuation in 24 hours.",
    type: "article",
  },
  {
    path: "/cemetery-plots-for-sale-texas",
    title: "Cemetery Plots for Sale in Texas | Buyer's Guide",
    description:
      "Guide to buying cemetery plots in Texas — typical prices by city, plot types, transfer process and how to save 30–50% versus cemetery retail.",
    type: "article",
  },
  {
    path: "/cemetery-plots-for-sale-by-owner-texas",
    title: "Burial & Cemetery Plots for Sale by Owner in Texas | Broker",
    description:
      "Burial plots, crypts and niches owned by Texas families and sold through a full-service broker. See prices by area. We handle the owner, cemetery and transfer.",
    type: "article",
  },
  {
    path: "/cemetery-plots-for-sale-houston",
    title: "Cemetery Plots for Sale in Houston, TX | Below Retail",
    description:
      "Buy or sell cemetery plots in Houston, TX. Resale spaces at Forest Park, Memorial Oaks, Earthman and Brookside — typically 30–50% below cemetery retail.",
    type: "article",
  },
  {
    path: "/cemetery-plots-for-sale-dallas",
    title: "Cemetery Plots for Sale in Dallas–Fort Worth, TX",
    description:
      "Buy or sell cemetery plots across Dallas–Fort Worth. Resale spaces at Restland, Sparkman/Hillcrest, Laurel Land and Greenwood — below cemetery retail.",
    type: "article",
  },
  {
    path: "/cemetery-plots-for-sale-san-antonio",
    title: "Cemetery Plots for Sale in San Antonio, TX",
    description:
      "Buy or sell cemetery plots in San Antonio. Resale spaces at Mission Burial Park, Sunset Memorial, San Jose Burial Park and Roselawn — below retail.",
    type: "article",
  },
  {
    path: "/cemetery-plots-for-sale-austin",
    title: "Cemetery Plots for Sale in Austin, TX | Central Texas",
    description:
      "Buy or sell cemetery plots in Austin and Central Texas. Resale spaces at Cook-Walden, Austin Memorial Park, Capital Parks and Oakwood — below retail.",
    type: "article",
  },
  {
    path: "/cemetery-plot-cost-texas",
    ...COST_GUIDE_SEO,
    type: "article",
  },
  {
    path: "/cemetery-transfer-process-texas",
    ...TRANSFER_GUIDE_SEO,
    type: "article",
  },
  {
    path: "/what-is-my-cemetery-plot-worth-texas",
    title: "What Is My Cemetery Plot Worth in Texas? Free Estimate",
    description:
      "Use our free calculator to estimate what your Texas cemetery plot could resell for, then compare selling through a broker with selling it yourself.",
    type: "article",
  },
  {
    path: "/guides/planning-a-funeral-in-texas",
    title: "Planning a Funeral in Texas: Where to Start | TCB",
    description:
      "Just lost someone and don't know what to do first? A plain-English Texas guide: your rights, real DFW prices, phone scripts, and where families overspend.",
    type: "article",
  },
  {
    path: STATS_PATH,
    ...STATS_SEO,
    type: "article",
  },
  {
    path: SCAM_GUIDE_PATH,
    ...SCAM_GUIDE_SEO,
    type: "article",
  },
  {
    path: CEMETERY_EXCHANGE_PATH,
    ...CEMETERY_EXCHANGE_SEO,
    type: "article",
  },
  ...(FORUM_PUBLIC_ENABLED ? [{ path: FORUM_PATH, ...FORUM_SEO }] : []),
  {
    path: "/privacy",
    title: "Privacy Policy | Texas Cemetery Brokers",
    description:
      "How Texas Cemetery Brokers collects, uses and protects personal information from buyers, sellers and website visitors.",
  },
];
