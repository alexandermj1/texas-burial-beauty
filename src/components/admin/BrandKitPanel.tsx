import { useState } from "react";
import JSZip from "jszip";
import { Check, Copy, Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import docCover from "@/assets/documents/tcb-documents-walkthrough-first-item-cover.jpg.asset.json";
import sparkmanFavourite from "@/assets/sparkman/sparkman-fountain-garden.jpg.asset.json";
import hibiscus from "@/assets/flowers/originals/hibiscus-coral.png.asset.json";
import bayerNavy from "@/assets/bayer-logo-navy.png.asset.json";
import bayerWhite from "@/assets/bayer-logo-white-v2.png.asset.json";
import bayerTransparent from "@/assets/partners/bayer-cemetery-brokers-logo-transparent.png";
import simonPortrait from "@/assets/simon-james-portrait.jpg.asset.json";
import alexanderPortrait from "@/assets/alexander-james.jpg.asset.json";
import emmaPortrait from "@/assets/emma-maclaren-professional.jpg.asset.json";
import cathyPortrait from "@/assets/bayer-team-cathy.jpg.asset.json";
import yvonnePortrait from "@/assets/bayer-team-yvonne.jpg.asset.json";
import waldenPortrait from "@/assets/michael-walden-portrait.jpg.asset.json";
import grubbPortrait from "@/assets/farley-grubb-profile-portrait.jpg.asset.json";
import millerPortrait from "@/assets/norman-miller-portrait.png.asset.json";
import harveyPortrait from "@/assets/campbell-harvey-portrait.jpg.asset.json";
import bruecknerPortrait from "@/assets/jan-brueckner-campus.png.asset.json";
import yahooFinanceLogo from "@/assets/press/yahoo-finance-logo.svg.asset.json";
import moneywiseLogo from "@/assets/press/moneywise-logo-yellow.svg.asset.json";
import aolLogo from "@/assets/press/aol-logo.svg.asset.json";
import njLogo from "@/assets/press/nj-logo.png.asset.json";
import clevelandLogo from "@/assets/press/cleveland-logo.png.asset.json";

type Pointer = { url: string; original_filename?: string };
const glob = (m: Record<string, unknown>) => Object.entries(m).map(([path, mod]) => {
  const p = ((mod as { default?: Pointer }).default ?? mod) as Pointer;
  return { url: p.url, name: (path.split("/").pop() ?? "photo").replace(".asset.json", "") };
});

const CEMETERIES = [
  { name: "Sparkman-Hillcrest Memorial Park", city: "Dallas", photos: glob(import.meta.glob("@/assets/sparkman/*.jpg.asset.json", { eager: true })) },
  { name: "Restland Funeral Home & Cemetery", city: "Dallas", photos: glob(import.meta.glob("@/assets/restland/*.{jpg,png}.asset.json", { eager: true })) },
  { name: "Bluebonnet Hills Memorial Park", city: "Colleyville", photos: glob(import.meta.glob("@/assets/bluebonnet/*.jpg.asset.json", { eager: true })) },
  { name: "Rest Haven Memorial Park", city: "Rockwall", photos: glob(import.meta.glob("@/assets/resthaven/*.jpg.asset.json", { eager: true })) },
  { name: "Laurel Land Memorial Park", city: "Dallas", photos: glob(import.meta.glob("@/assets/laurelland/*.jpg.asset.json", { eager: true })) },
].filter(c => c.photos.length);

const FAVOURITES = [
  { url: docCover.url, name: "favourite-document-request-page.jpg", label: "Document request page photo" },
  { url: sparkmanFavourite.url, name: "favourite-sparkman-hillcrest.jpg", label: "Sparkman-Hillcrest · fountain garden" },
];
const LOGOS = [
  { url: hibiscus.url, name: "texas-cemetery-brokers-hibiscus-mark.png", label: "Texas Cemetery Brokers mark" },
  { url: bayerTransparent, name: "bayer-cemetery-brokers-logo-transparent.png", label: "Bayer logo (transparent)" },
  { url: bayerNavy.url, name: "bayer-logo-navy.png", label: "Bayer logo (navy)" },
  { url: bayerWhite.url, name: "bayer-logo-white.png", label: "Bayer logo (white)", dark: true },
];
const PEOPLE = [
  { group: "Team", name: "Simon James", role: "Chief Executive Officer, Bayer Cemetery Brokers", url: simonPortrait.url, file: "team-simon-james.jpg", note: "Buyer contact. His comment in the 2026 report says Texas trends largely reflect what Bayer has seen in California, particularly the gap between major city metros and more rural areas." },
  { group: "Team", name: "Alexander James", role: "Texas Cemetery Brokers — data analysis for the 2026 report", url: alexanderPortrait.url, file: "team-alexander-james.jpg", note: "Credited publicly in the report as Alexander M, with Texas Cemetery Brokers only and no job title. Wrote the report's introduction and section openings." },
  { group: "Team", name: "Emma", role: "SoCal Portfolio Manager, Bayer Cemetery Brokers", url: emmaPortrait.url, file: "team-emma.jpg", note: "Shown publicly by first name. Supplied the report's commentary on transfer fees and endowment care, drawn from California experience." },
  { group: "Team", name: "Cathy", role: "Head of Operations and Notary, Bayer Cemetery Brokers", url: cathyPortrait.url, file: "team-cathy.jpg", note: "Shown publicly by first name." },
  { group: "Team", name: "Yvonne", role: "Cemetery Broker and Notary, Bayer Cemetery Brokers", url: yvonnePortrait.url, file: "team-yvonne.jpg", note: "Shown publicly by first name." },
  { group: "Academic commentators", name: "Michael L. Walden", role: "William Neal Reynolds Distinguished Professor Emeritus, North Carolina State University", url: waldenPortrait.url, file: "academic-michael-walden.jpg", note: "Supplied an economist's perspective on plot price inflation for the 2026 report." },
  { group: "Academic commentators", name: "Farley Grubb", role: "Professor of Economics (Retired), University of Delaware", url: grubbPortrait.url, file: "academic-farley-grubb.jpg", note: "Supplied a supply-and-demand reading of rising plot prices for the 2026 report." },
  { group: "Academic commentators", name: "Norman Miller", role: "Professor Emeritus of Real Estate Finance, University of San Diego", url: millerPortrait.url, file: "academic-norman-miller.png", note: "Commented on the report and raised the research question of buying a plot in advance." },
  { group: "Academic commentators", name: "Campbell Harvey", role: "Professor of Finance, Duke University", url: harveyPortrait.url, file: "academic-campbell-harvey.jpg", note: "Gave a cautious critique of burial plots as inflation protection: a longer sample is needed and the asset is niche and highly illiquid." },
  { group: "Academic commentators", name: "Jan Brueckner", role: "Distinguished Professor of Economics, Emeritus, University of California, Irvine", url: bruecknerPortrait.url, file: "academic-jan-brueckner.png", note: "Agreed with the supply-and-demand diagnosis; doubts a shift from cremation to burial is happening and notes rising household incomes may raise demand. Shown in his own section of the report, added 9 Dec 2026." },
];
const PRESS = [
  { name: "Moneywise", url: moneywiseLogo.url, file: "moneywise-logo.svg", href: "https://moneywise.com/investing/real-estate/cemetery-plot-flipping-investment" },
  { name: "AOL", url: aolLogo.url, file: "aol-logo.svg", href: "https://www.aol.com/articles/forget-flipping-houses-people-now-113500000.html" },
  { name: "Yahoo Finance", url: yahooFinanceLogo.url, file: "yahoo-finance-logo.svg", href: "https://finance.yahoo.com/real-estate/articles/cemetery-plot-prices-jumped-65-113500939.html" },
  { name: "NJ.com", url: njLogo.url, file: "nj-logo.png", href: "https://www.nj.com/news/2026/09/even-dying-has-gotten-more-expensive-in-the-us.html" },
  { name: "Cleveland.com", url: clevelandLogo.url, file: "cleveland-logo.png", href: "https://www.cleveland.com/news/2026/09/even-dying-has-gotten-more-expensive-in-the-us.html" },
];
const PEOPLE_GROUPS = Array.from(new Set(PEOPLE.map(p => p.group)));
const COLOURS = [
  { name: "Sage", hex: "#457358", hsl: "145 25% 36%", token: "bg-primary", use: "Primary identity, buttons and botanical details", group: "Core" },
  { name: "Terracotta", hex: "#C97B5E", hsl: "16 50% 58%", token: "bg-accent", use: "Warm accents; use sparingly", group: "Core" },
  { name: "Warm sand", hex: "#E4DBCD", hsl: "35 30% 85%", token: "bg-sand", use: "Stationery and supporting backgrounds", group: "Core" },
  { name: "Ivory", hex: "#FAF8F5", hsl: "40 30% 97%", token: "bg-background", use: "Main page background", group: "Core" },
  { name: "Warm ink", hex: "#2E251F", hsl: "25 20% 15%", token: "bg-foreground", use: "Headings and body text", group: "Core" },
  { name: "Sage wash", hex: "#E7EFEA", hsl: "145 20% 92%", token: "bg-sage-light", use: "Quiet botanical backgrounds", group: "Supporting" },
  { name: "Terracotta wash", hex: "#F3E7E2", hsl: "16 40% 92%", token: "bg-terracotta-light", use: "Soft warm highlights", group: "Supporting" },
  { name: "Sand wash", hex: "#F7F3EE", hsl: "38 35% 95%", token: "bg-sand-light", use: "Light editorial surfaces", group: "Supporting" },
  { name: "Warm neutral", hex: "#F0E5DB", hsl: "28 40% 90%", token: "bg-secondary", use: "Secondary surfaces", group: "Supporting" },
  { name: "Stone", hex: "#756657", hsl: "30 15% 40%", token: "bg-stone", use: "Supporting earthy details, not a dominant background", group: "Supporting" },
  { name: "Soft gold", hex: "#D9C5A1", hsl: "39 42% 74%", token: "bg-gold", use: "Fine borders and editorial accents", group: "Supporting" },
  { name: "Valuation blue", hex: "#26537E", hsl: "209 54% 32%", token: "bg-valuation-blue", use: "Calculator graphics and strong accents", group: "Calculator & graphics" },
  { name: "Valuation teal", hex: "#39A28A", hsl: "166 48% 43%", token: "bg-valuation-teal", use: "Calculator results and contrasting graphics", group: "Calculator & graphics" },
  { name: "Valuation coral", hex: "#E1826B", hsl: "12 66% 65%", token: "bg-valuation-coral", use: "Bright supporting data accents", group: "Calculator & graphics" },
  { name: "Cool surface", hex: "#F2F5F8", hsl: "208 32% 96%", token: "bg-valuation-surface", use: "Light calculator background", group: "Calculator & graphics" },
  { name: "Deep graphic ink", hex: "#1C2E3F", hsl: "210 38% 18%", token: "bg-valuation-ink", use: "High-contrast graphic text", group: "Calculator & graphics" },
  { name: "Paper white", hex: "#FFFFFF", hsl: "0 0% 100%", token: "bg-valuation-paper", use: "Clean graphic surfaces", group: "Calculator & graphics" },
];
const INFO: [string, string][] = [
  ["Company", "Texas Cemetery Brokers"],
  ["Partner", "Bayer Cemetery Brokers (est. 1996), licensed California brokerage CEB 1512"],
  ["Headquarters", "Dallas, Texas"],
  ["Phone", "(214) 230-4740"],
  ["Email", "info@texascemeterybrokers.com"],
  ["Website", "texascemeterybrokers.com"],
  ["Service", "Resale of privately owned cemetery property across Texas — Dallas–Fort Worth, Houston, Austin, San Antonio and more"],
  ["Contact for buyers", "Simon James · 310 804 9586"],
  ["Style", "Modern, minimalist, light earthy tones — sage, terracotta and warm sand"],
  ["Fonts", "DM Serif Display (headings) · DM Sans (body text)"],
];

const CONTEXT = [
  { title: "Company & customers", points: [
    "Texas Cemetery Brokers helps people buy and sell privately owned cemetery property in Texas. It works with Bayer Cemetery Brokers, established in 1996. Bayer is a licensed California brokerage (CEB 1512); do not describe that as a Texas licence or claim Texas Cemetery Brokers itself was founded in 1996.",
    "The service covers Dallas–Fort Worth, Houston, Austin, San Antonio and other Texas areas. It is a resale brokerage, not a cemetery owner or operator.",
    "Sellers may have unused family property, have moved away or changed their plans. Buyers include families with an immediate need and people planning ahead. Keep communication calm, practical and sensitive to bereavement.",
  ] },
  { title: "What the company handles", points: [
    "For sellers: valuation, listing and marketing, direct mortuary relationships, cemetery-specific paperwork preparation, document collection, cemetery coordination and buyer interaction.",
    "Sellers still provide ownership information, sign required documents and approve offers. A listing is not a guarantee of a sale, a higher price or payment.",
    "For buyers: locating suitable privately owned spaces, checking availability, explaining the purchase and coordinating the transfer. Some privately owned spaces may be in sections the cemetery no longer sells; confirm availability before making a claim.",
    "Transactions can involve many individually prepared documents, depending on ownership and cemetery rules. Do not give a universal document count or promise a fixed completion time.",
  ] },
  { title: "Company voice", points: [
    "Use ordinary, confident company language: Texas Cemetery Brokers or the company. Be reassuring without being sentimental, pushy or sales-heavy. Prefer concrete explanations of what the company does to generic promotional claims.",
    "Simon James is the buyer contact. Preserve his supplied wording and genuine anecdotes with only light grammar edits. Do not invent quotes, personal experiences, reviews or team credentials.",
    "Explain the next step clearly. Avoid urgency that is not real, guaranteed outcomes, unsupported market statistics and language that pressures grieving families.",
  ] },
  { title: "Visual direction & photographs", points: [
    "Modern, minimalist botanical stationery with refined editorial typography: DM Serif Display headings and DM Sans body text. Use generous space, clear hierarchy, fine borders and restrained botanical details.",
    "Use the core sage, terracotta, sand and ivory palette as the identity. Supporting washes and soft gold add depth; blue, teal and coral belong primarily to calculators and graphics, not a replacement brand theme. Check text contrast; pale swatches are backgrounds, not body-text colours.",
    "Use authentic cemetery photographs labelled with the correct cemetery. The preferred images are the document-request walkthrough cover and the Sparkman-Hillcrest fountain garden. Do not invent a cemetery scene or imply a general grounds photo shows the exact property for sale.",
    "Seller illustrations must relate to the seller's journey: valuation, paperwork, keys and payment. Do not put the buyer property-type illustrations on seller pages. Do not add company branding to cemetery maps; use the caption 'Redrawn from the cemetery’s published plan'.",
  ] },
  { title: "Accuracy, privacy & promises", points: [
    "Never publish specific asking prices, private quote figures, owner details or exact lot, grave and space identifiers. Public directory figures should be broad, rounded approximate ranges. Only use approved, current pricing supplied for the particular task.",
    "Any buyer savings claim must reflect the actual property and verified comparison. Do not promise a fixed discount, investment return, sale timeline or net proceeds. Distinguish illustrative estimates from measured results.",
    "Listing fees exist and seller commission is separate; do not claim selling has no upfront fees. Verify current fees, financing terms and any offer deadline before including them. Do not rewrite historical signed terms.",
    "An uploaded photograph or scan is a copy, not proof that a physical original has arrived at Glendale. Keep upload status and physical-original receipt separate in customer-facing explanations.",
  ] },
  { title: "Recent developments (to 10 December 2026)", points: [
    "2026 Annual Report: the company published its Texas cemetery plot market report at texascemeterybrokers.com/texas-cemetery-plot-statistics, shown in the menu as 2026 Market Report. It is free to cite with a link. Texas burial plot prices have risen about 8% a year since 2021 (6% in 2022, 8% in 2023–24, 9% in 2025–26), set against official core inflation and against Bayer Cemetery Brokers' published California analysis.",
    "The report looks like a research paper: white background, numbered sections and figures, plain headings, navy, blue, teal and gold charts. No botanical backgrounds, gradients or italic accent words there. Give area-level rounded figures only, never one cemetery's prices.",
    "Five academics supplied comments on the report: Michael L. Walden, Farley Grubb, Norman Miller, Campbell Harvey and Jan Brueckner. Say 'comments by' and never 'reviewed by' or 'endorsed by'. Use their words only as published, with their caveats, and do not write new quotes for them.",
    "Research in the press: Moneywise (Becky Robertson, 16 September 2026), carried by Yahoo Finance and AOL, and a separate NJ.com and Cleveland.com story cite Bayer Cemetery Brokers' research. Describe this as coverage of Bayer's research, not as an endorsement of Texas Cemetery Brokers.",
    "The homepage now opens with a full-screen film split into Buy and Sell, a menu that changes as the page scrolls, a row of the report's contributors, team portraits with Simon's and Emma's own wording, and a report feature styled like the report cover. That feature must not reveal findings: no percentages, prices or 'the most' claims.",
    "The Buy page was redesigned with a Sparkman-Hillcrest photo opening and the single word 'Save', a framed enquiry form, city shortcuts, a per-cemetery price guide and major cemetery profiles. Film covers across the site now use real cemetery photographs with a bottom-left title.",
    "Content criticising classified listing sites, including the seller film and the broker-against-private-sale comparisons, is switched off for now and may return. Until told otherwise, do not write copy that criticises classified listings or named listing sites.",
    "The Cemetery Exchange is preparing a page describing Texas Cemetery Brokers as a trusted provider. Treat it as a friendly listing service, not a competitor to attack; it is not a broker.",
    "A Community Forum is built but not yet public; do not announce or link to it. New login accounts are closed.",
  ] },
];

function brandText() {
  return [
    "TEXAS CEMETERY BROKERS — BRAND KIT & COMPANY CONTEXT", "",
    "Reference brief for Claude or another creative collaborator. Use these facts and preferences for the requested work; do not invent missing details. Confirm time-sensitive commercial terms before publication.", "",
    ...INFO.map(([k, v]) => `${k}: ${v}`), "", "COLOURS",
    "Colour codes match the website's light-theme design tokens; dark-mode surfaces may differ.",
    ...COLOURS.map(c => `${c.group} / ${c.name}: ${c.hex} (HSL ${c.hsl}) — ${c.use}`), "",
    "Fonts are free from Google Fonts: https://fonts.google.com/specimen/DM+Serif+Display and https://fonts.google.com/specimen/DM+Sans", "",
    ...CONTEXT.flatMap(section => [section.title.toUpperCase(), ...section.points.map(point => `- ${point}`), ""]),
    "PEOPLE", "Portraits are in 04-people. Use a portrait only beside that person's own name and published role; do not imply the academics or press outlets endorse the company.",
    ...PEOPLE_GROUPS.flatMap(group => [`${group}:`, ...PEOPLE.filter(p => p.group === group).map(p => `- ${p.name} — ${p.role}. ${p.note} Photo: 04-people/${p.file}`)]), "",
    "RESEARCH IN THE PRESS", "Outlet logos are in 05-press-logos. They belong only beside a link to the article.",
    ...PRESS.map(o => `- ${o.name}: ${o.href} — 05-press-logos/${o.file}`), "",
    "PHOTO COLLECTION", ...FAVOURITES.map(f => `Favourite: ${f.label} — 01-favourites/${f.name}`),
    ...CEMETERIES.map(c => `${c.name}, ${c.city}: ${c.photos.length} photos in 03-cemetery-photos/${c.name}`), "",
    "The hibiscus mark represents Texas Cemetery Brokers; Bayer logo files represent the partner brokerage. Keep logo proportions and transparent backgrounds intact.",
  ].join("\n");
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export default function BrandKitPanel() {
  const [ready, setReady] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyContext = async () => {
    try {
      await navigator.clipboard.writeText(brandText());
      setCopied(true);
      setTimeout(() => setCopied(false), 3_000);
      toast.success("Brand and company context copied");
    } catch {
      toast.error("Couldn't copy — download the company brief instead");
    }
  };

  const build = async () => {
    setBusy(true);
    try {
      const zip = new JSZip();
      zip.file("brand-info.txt", brandText());
      zip.file("company-context-for-claude.md", brandText());
      const add = async (folder: string, url: string, name: string) => {
        const r = await fetch(url); if (!r.ok || (r.headers.get("content-type") ?? "").includes("text/html")) throw new Error(name);
        zip.file(`${folder}/${name}`, await r.blob());
      };
      await Promise.all([
        ...FAVOURITES.map(f => add("01-favourites", f.url, f.name)),
        ...LOGOS.map(l => add("02-logos", l.url, l.name)),
        ...CEMETERIES.flatMap(c => c.photos.map(p => add(`03-cemetery-photos/${c.name}`, p.url, p.name))),
        ...PEOPLE.map(p => add("04-people", p.url, p.file)),
        ...PRESS.map(o => add("05-press-logos", o.url, o.file)),
      ]);
      setReady(await zip.generateAsync({ type: "blob", compression: "STORE" }));
      toast.success("Brand kit ready — click Download");
    } catch (e) {
      toast.error(`Couldn't bundle a file: ${(e as Error).message}`);
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">Brand kit</h2>
          <p className="text-sm text-muted-foreground">Our details, colours, logos, people and the photos we use — all in one download.</p>
        </div>
        {ready
          ? <Button onClick={() => saveBlob(ready, "texas-cemetery-brokers-brand-kit.zip")}><Download className="h-4 w-4 mr-2" />Download brand kit</Button>
          : <Button onClick={build} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Download className="h-4 w-4 mr-2" />}{busy ? "Preparing…" : "Prepare brand kit download"}</Button>}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={copyContext}>{copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}{copied ? "Copied" : "Copy context for Claude"}</Button>
        <Button variant="outline" onClick={() => saveBlob(new Blob([brandText()], { type: "text/plain;charset=utf-8" }), "texas-cemetery-brokers-company-brief.txt")}><Download className="h-4 w-4 mr-2" />Download company brief</Button>
      </div>

      <section className="grid gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          <h3 className="font-display text-lg mb-3">Our information</h3>
          <dl className="space-y-2 text-sm">
            {INFO.map(([k, v]) => <div key={k} className="grid grid-cols-[100px_minmax(0,1fr)] sm:grid-cols-[130px_minmax(0,1fr)] gap-2"><dt className="text-muted-foreground">{k}</dt><dd className="break-words">{v}</dd></div>)}
          </dl>
        </div>
        <div className="min-w-0">
          <h3 className="font-display text-lg mb-3">Colours</h3>
          {Array.from(new Set(COLOURS.map(c => c.group))).map(group => <div key={group} className="mb-5">
            <h4 className="text-xs font-medium text-muted-foreground mb-3">{group}</h4>
            <div className="space-y-3">
              {COLOURS.filter(c => c.group === group).map(c => <div key={c.hex} className="flex items-center gap-3 text-sm"><span className={`h-9 w-9 shrink-0 rounded-md border ${c.token}`} /><div className="min-w-0 flex-1"><span>{c.name}</span><p className="text-xs text-muted-foreground">{c.use}</p></div><code className="shrink-0 text-xs text-muted-foreground">{c.hex}</code></div>)}
            </div>
          </div>)}
          <h3 className="font-display text-lg mt-5 mb-1">Fonts</h3>
          <p className="font-display text-2xl">DM Serif Display</p>
          <p className="font-body">DM Sans — used for all body text</p>
        </div>
      </section>

      <section className="border-t pt-6">
        <h3 className="font-display text-xl mb-5">Company context</h3>
        <div className="grid gap-6 md:grid-cols-2">
          {CONTEXT.map(section => <div key={section.title} className="min-w-0">
            <h4 className="font-medium mb-2">{section.title}</h4>
            <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">{section.points.map(point => <li key={point}>{point}</li>)}</ul>
          </div>)}
        </div>
      </section>

      <section>
        <h3 className="font-display text-lg mb-3">Logos</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {LOGOS.map(l => <a key={l.name} href={l.url} download={l.name} className={`rounded-xl border p-4 flex flex-col items-center gap-2 text-xs ${l.dark ? "bg-foreground text-background" : "bg-card"}`}><img src={l.url} alt={l.label} className="h-16 object-contain" />{l.label}</a>)}
        </div>
      </section>

      {PEOPLE_GROUPS.map(group => (
        <section key={group}>
          <h3 className="font-display text-lg mb-3">{group}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {PEOPLE.filter(p => p.group === group).map(p => <a key={p.file} href={p.url} download={p.file} className="group min-w-0 rounded-xl overflow-hidden border bg-card"><img src={p.url} alt={`${p.name}, ${p.role}`} loading="lazy" className="w-full aspect-[3/4] object-cover object-top group-hover:opacity-90" /><div className="p-3"><p className="text-sm font-medium">{p.name}</p><p className="mt-1 text-xs leading-snug text-muted-foreground">{p.role}</p></div></a>)}
          </div>
        </section>
      ))}

      <section>
        <h3 className="font-display text-lg">Research in the press</h3>
        <p className="text-xs text-muted-foreground mb-3">Coverage of Bayer Cemetery Brokers' research — each logo opens the article.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {PRESS.map(o => <a key={o.file} href={o.href} target="_blank" rel="noopener noreferrer" className="rounded-xl border bg-card p-4 flex flex-col items-center justify-center gap-2 text-xs"><img src={o.url} alt={`${o.name} logo`} loading="lazy" className="h-10 max-w-full object-contain" />{o.name}</a>)}
        </div>
      </section>

      <section>
        <h3 className="font-display text-lg mb-3">Favourite photos</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          {FAVOURITES.map(f => <a key={f.name} href={f.url} download={f.name} className="group rounded-xl overflow-hidden border bg-card"><img src={f.url} alt={f.label} className="w-full aspect-[16/10] object-cover group-hover:opacity-90" /><p className="p-3 text-sm">{f.label}</p></a>)}
        </div>
      </section>

      {CEMETERIES.map(c => (
        <section key={c.name}>
          <h3 className="font-display text-lg">{c.name}</h3>
          <p className="text-xs text-muted-foreground mb-3">{c.city} · {c.photos.length} photos</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {c.photos.map(p => <a key={p.url} href={p.url} download={p.name} title={p.name}><img src={p.url} alt={`${c.name} — ${p.name}`} loading="lazy" className="w-full aspect-[4/3] object-cover rounded-lg border hover:opacity-90" /></a>)}
          </div>
        </section>
      ))}
    </div>
  );
}
