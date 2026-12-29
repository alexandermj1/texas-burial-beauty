import type { PartnerSheet, PartnerListing, PartnerCemetery } from "./partnerPriceSheet";

/**
 * Draws the mortuary price sheet as one self-contained HTML document (11 x 8.5 in landscape pages).
 * A page-for-page port of the owner's design; the styles live in public/partner-price-sheet/sheet.css.
 */
export type SheetAssets = { base: string; logo: string; cover: string; back: string };

const SETTINGS = {
  company: "Texas Cemetery Brokers",
  partnerLine: "In partnership with Bayer Cemetery Brokers",
  title: "Property Price Sheet",
  coverBlurb: "Privately owned cemetery property across Texas. Partner price, cemetery retail and availability for every listing.",
  phone: "(214) 230-4740",
  phoneLink: "+12142304740",
  email: "info@texascemeterybrokers.com",
  website: "texascemeterybrokers.com",
  directContact: "Simon James",
  directPhone: "310 804 9586",
  coverPhotoAlt: "Cemetery lawn and trees with mountains beyond",
  backPhotoCaption: "Bluebonnet Hills Memorial Park, Colleyville",
  goodToKnow: [
    ["Transfer fee included", "Every price includes the cemetery’s transfer fee, shown beside each cemetery name. It is charged once per purchase."],
    ["Cemetery charges are separate", "Opening and closing, outer burial container, marker and installation are paid to the cemetery."],
    ["Availability", "Ready now can sell today. Allow at least one week for 7+ days and two weeks for 14+ days."],
    ["Buying the whole listing", "All spaces is the price for every space together. It can be lower per space, as the transfer fee is paid once."],
    ["Exact locations", "Tap a Map link to open the cemetery map; “Section” opens it with that section highlighted. Lot, space and crypt numbers are shared when you place an order."],
    ["Eligibility", "Veterans and Masonic sections may require proof of eligibility by the cemetery."],
  ],
};

// Layout rules, in CSS px.
const AREA_H = 664, SPLIT_H = 620, REGION_H = 58, COLHEAD_H = 30, CEM_H = 44, ROW_H = 32, GAP_H = 24, MIN_SPLIT = 2, MAX_EMPTY = 200;
const AVAILABILITY: Record<string, { cls: string; say: string }> = {
  "Ready now": { cls: "ready", say: "Can sell today." },
  "7+ days": { cls: "d7", say: "Allow at least one week." },
  "14+ days": { cls: "d14", say: "Allow at least two weeks." },
};
const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, c => ESCAPES[c]!);
const SEP = '<span class="sep">|</span>';
const DASH = '<span class="dash">—</span>';
const refNum = (ref: string) => parseInt(String(ref).split("-").pop() || "", 10) || 0;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const range = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`);

// Whole dollars only: buyer prices end in 95, so cents carry no information.
function money(v: number | null | undefined) {
  if (v == null || isNaN(v)) return DASH;
  return "$" + Math.round(v).toLocaleString("en-US");
}
function pill(av: string) {
  const a = AVAILABILITY[av] || AVAILABILITY["7+ days"];
  if (a!.cls === "ready") return `<span class="pill ready"><span class="dot"></span>${esc(av)}</span>`;
  const ink = a!.cls === "d7" ? "var(--terra)" : "var(--sand-ink)";
  return `<span class="pill ${a!.cls}"><svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">` +
    `<circle cx="6" cy="6" r="4.9" fill="none" stroke="${ink}" stroke-width="1.4"/>` +
    `<path d="M6 3.4V6l1.8 1.2" fill="none" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/></svg>${esc(av)}</span>`;
}

type Row = PartnerListing & { order: number; total: number | null; save: number | null };
type Cem = PartnerCemetery & { rows: Row[]; sameName?: boolean; page?: number };
type Region = { code: string; name: string; cems: Cem[]; count: number; ready: number; first: number; last: number };
type Block = { t: "gap" } | { t: "colhead" } | { t: "region"; region: Region; continued: boolean } | { t: "cem"; cem: Cem; continued: boolean } | { t: "row"; l: Row; last: boolean };

/** Sort the listings and place them on pages. Exported so the page count and order can be tested. */
export function layoutPartnerSheet(sheet: Pick<PartnerSheet, "listings" | "cemeteries" | "regions">) {
  const cemById = new Map<string, Cem>(sheet.cemeteries.map(c => [c.id, { ...c, rows: [] }]));
  const regions: Region[] = sheet.regions.map(r => ({ ...r, cems: [], count: 0, ready: 0, first: 0, last: 0 }));
  const regionByCode = new Map(regions.map(r => [r.code, r]));
  sheet.listings.forEach((src, order) => {
    const c = cemById.get(src.cemetery);
    if (!c || !regionByCode.has(c.region)) return;
    const save = src.retailPerSpace && src.retailPerSpace > src.perSpace ? Math.round((src.retailPerSpace - src.perSpace) / src.retailPerSpace * 100) : null;
    c.rows.push({ ...src, order, total: src.allSpaces, save });
  });
  const byName = (a: Cem, b: Cem) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()) || a.city.localeCompare(b.city);
  const cems = [...cemById.values()].filter(c => c.rows.length && regionByCode.has(c.region));
  const nameCount = cems.reduce((m, c) => m.set(c.name, (m.get(c.name) || 0) + 1), new Map<string, number>());
  cems.sort(byName).forEach(c => {
    c.rows.sort((a, b) => refNum(a.ref) - refNum(b.ref) || a.order - b.order);
    c.sameName = (nameCount.get(c.name) || 0) > 1;
    regionByCode.get(c.region)!.cems.push(c);
  });
  const shown = regions.filter(r => r.cems.length);
  shown.forEach(r => {
    r.count = r.cems.reduce((n, c) => n + c.rows.length, 0);
    r.ready = r.cems.reduce((n, c) => n + c.rows.filter(l => l.availability === "Ready now").length, 0);
  });

  const FIRST = 3; // 1 = cover, 2 = guide
  const pages: { blocks: Block[] }[] = [];
  let page: { blocks: Block[] } | null = null, used = 0;
  const pageNo = () => FIRST + pages.length - 1;
  const put = (block: Block, h: number) => { page!.blocks.push(block); used += h; };
  const newPage = (region: Region, continued: boolean) => {
    page = { blocks: [] }; pages.push(page); used = 0;
    put({ t: "region", region, continued }, REGION_H);
    put({ t: "colhead" }, COLHEAD_H);
  };
  shown.forEach(region => {
    const regionH = region.cems.reduce((h, c) => h + CEM_H + ROW_H * c.rows.length, 0);
    if (page && used + GAP_H + REGION_H + regionH <= AREA_H) {
      put({ t: "gap" }, GAP_H);
      put({ t: "region", region, continued: false }, REGION_H);
    } else newPage(region, false);
    region.first = pageNo();
    region.cems.forEach(cem => {
      const n = cem.rows.length;
      const free = AREA_H - used;
      if (CEM_H + ROW_H * n > free) {
        const room = Math.floor((SPLIT_H - used - CEM_H) / ROW_H);
        const canSplit = Math.min(room, n - MIN_SPLIT) >= MIN_SPLIT;
        const fitsOnFreshPage = CEM_H + ROW_H * n <= AREA_H - REGION_H - COLHEAD_H;
        if (!canSplit || (fitsOnFreshPage && free < MAX_EMPTY)) newPage(region, true);
      }
      put({ t: "cem", cem, continued: false }, CEM_H);
      cem.page = pageNo();
      let i = 0;
      while (i < n) {
        const left = n - i;
        const take = used + ROW_H * left <= AREA_H ? left : Math.max(1, Math.min(Math.floor((SPLIT_H - used) / ROW_H), left - MIN_SPLIT));
        for (let k = 0; k < take; k++, i++) put({ t: "row", l: cem.rows[i]!, last: i === n - 1 || k === take - 1 }, ROW_H);
        if (i < n) { newPage(region, true); put({ t: "cem", cem, continued: true }, CEM_H); }
      }
    });
    region.last = pageNo();
  });
  return { shown, pages, total: pages.length + 3, first: FIRST };
}

export function renderPartnerSheet(sheet: PartnerSheet, assets: SheetAssets, options: { blackAndWhite?: boolean; web?: boolean } = {}): string {
  const S = SETTINGS;
  const { shown, pages, total: TOTAL, first: FIRST } = layoutPartnerSheet(sheet);
  const head = () => `<div class="head"><div class="brand"><img src="${esc(assets.logo)}" alt=""><span>${esc(S.company)}</span></div>
    <div class="meta">${esc(S.title)}${SEP}${esc(sheet.edition)}</div></div>`;
  const foot = (n: number) => `<div class="foot"><div><span class="phone">${esc(S.phone)}</span>${SEP}${esc(S.email)}</div>
    <div>Prices as of ${esc(sheet.pricesAsOf)}, subject to prior sale${SEP}Page ${n} of ${TOTAL}</div></div>`;

  const coverPage = () => {
    const rows = shown.map(r => `<div class="r"><div class="name">${esc(r.name)}</div><div>${r.count}</div>
      <div class="ready">${r.ready}</div><div class="pages">${range(r.first, r.last)}</div></div>`).join("");
    const all = shown.reduce((a, r) => ({ n: a.n + r.count, ready: a.ready + r.ready }), { n: 0, ready: 0 });
    return `<section class="page cover">
      <div class="cover-head">
        <div class="brand"><img src="${esc(assets.logo)}" alt="${esc(S.company)} hibiscus mark">
          <div><div class="name">${esc(S.company)}</div><div class="partner">${esc(S.partnerLine)}</div></div></div>
        <div class="edition">${esc(sheet.edition)}</div>
      </div>
      <img class="cover-photo" src="${esc(assets.cover)}" alt="${esc(S.coverPhotoAlt)}">
      <div class="cover-body">
        <div class="left"><h1>${esc(S.title).replace(" ", "<br>")}</h1><div class="blurb">${esc(S.coverBlurb)}</div></div>
        <div class="summary">
          <div class="r th"><div>Region</div><div>Properties</div><div class="ready">Ready now</div><div>Pages</div></div>
          ${rows}
          <div class="r total"><div class="name">${shown.length === 1 ? "Total" : "All Texas"}</div><div>${all.n}</div><div class="ready">${all.ready}</div><div></div></div>
        </div>
      </div>
      <div class="foot"><div><span class="phone">${esc(S.phone)}</span>${SEP}${esc(S.email)}${SEP}${esc(S.website)}</div>
        <div>Prices as of ${esc(sheet.pricesAsOf)}, subject to prior sale</div></div>
    </section>`;
  };

  const guidePage = () => {
    const allRefs = shown.flatMap(r => r.cems.flatMap(c => c.rows.map(l => l.ref)));
    const example = allRefs.includes("DFW-14") ? "DFW-14" : allRefs[0] || "DFW-01";
    const h = shown.map(r => 24 + 20 * r.cems.length);
    let best: { score: number; cols: number[][] } | null = null;
    for (let a = 1; a <= shown.length; a++) for (let b = a; b <= shown.length; b++) {
      const cols = [[0, a], [a, b], [b, shown.length]];
      const heights = cols.map(([s, e]) => h.slice(s, e).reduce((x, y, k) => x + y + (k ? 16 : 0), 0));
      const score = Math.max(...heights);
      if (!best || score < best.score) best = { score, cols };
    }
    const col = ([s, e]: number[]) => `<div class="col">${shown.slice(s, e).map(r => `
      <div class="rh"><span>${esc(r.name)}</span><span>${r.first === r.last ? "Page " + r.first : "Pages " + range(r.first, r.last)}</span></div>
      ${r.cems.map(c => `<div class="ce"><span class="nm">${esc(c.name)}${c.sameName ? `<i>, ${esc(c.city)}</i>` : ""}</span><span class="dots"></span><span class="pg">${c.page}</span></div>`).join("")}`).join("")}</div>`;
    const legend = Object.entries(AVAILABILITY).map(([k, v]) => `<div>${pill(k)}<span class="say">${v.say}</span></div>`).join("");
    return `<section class="page guide">${head()}
      <div class="content">
        <h2 class="title">How to use this price sheet</h2>
        <div class="steps">
          <div class="step"><div class="n">1</div><div><b>Find a property</b><p>Listings run by region, then cemetery, then garden or section.</p></div></div>
          <div class="step"><div class="n">2</div><div><b>Call or email us</b><p>Quote the reference code, such as <span class="nowrap">${esc(example)}</span>, and we confirm it is available.</p></div></div>
          <div class="step"><div class="n">3</div><div><b>We handle the transfer</b><p>We prepare the paperwork and complete the transfer with the cemetery.</p></div></div>
        </div>
        <div style="margin-top:36px"><div class="kicker">Availability</div><div class="legend">${legend}</div></div>
        <div class="index-wrap"><div class="kicker">Cemetery index</div><div class="index">${(best?.cols || []).map(col).join("")}</div></div>
      </div>${foot(2)}</section>`;
  };

  const listingPage = (p: { blocks: Block[] }, i: number) => {
    const html = p.blocks.map(b => {
      switch (b.t) {
        case "gap": return '<div class="gap"></div>';
        case "colhead": return `<div class="colhead"><div>Ref</div><div>Garden / section</div><div>Property</div><div>Availability</div>
          <div class="r">Per space</div><div class="r">All spaces</div><div class="r">Retail / space</div><div class="r">Save</div><div class="r">Map</div></div>`;
        case "region": {
          const r = b.region;
          return `<div class="region"><div class="nm">${esc(r.name)}${b.continued ? "<small>continued</small>" : ""}</div>` +
            (b.continued ? "" : `<div class="stats">${plural(r.count, "property", "properties")}${SEP}${plural(r.cems.length, "cemetery", "cemeteries")}${SEP}<b>${r.ready} ready now</b></div>`) + "</div>";
        }
        case "cem": {
          const c = b.cem;
          return `<div class="cem"><div class="nm">${esc(c.name)}</div><div class="city">${esc(c.city)}</div>` +
            (b.continued ? '<span class="cont">continued</span>' : "") +
            `<div class="grow"></div><div class="fee">Transfer fee <b>${money(c.transferFee)}</b>, included</div></div>`;
        }
        case "row": {
          const l = b.l;
          const garden = l.garden ? `${esc(l.garden)}${l.section ? `<span> · ${esc(l.section)}</span>` : ""}` : `<span>${esc(l.section || "Section on request")}</span>`;
          return `<div class="row${b.last ? " last" : ""}"><div class="ref">${esc(l.ref)}</div><div class="garden">${garden}</div>
            <div class="prop">${esc(l.property)}</div><div>${pill(l.availability)}</div>
            <div class="r per">${money(l.perSpace)}</div><div class="r all">${l.total == null ? DASH : money(l.total)}</div>
            <div class="r retail">${money(l.retailPerSpace)}</div><div class="r save">${l.save == null ? DASH : l.save + "%"}</div>
            <div class="r map">${l.mapUrl ? `<a class="${l.mapExact ? "exact" : "plain"}" href="${esc(l.mapUrl)}" target="_blank" rel="noopener" title="${l.mapExact ? "Cemetery map with this section highlighted" : "Cemetery map"}">${l.mapExact ? "Section" : "Map"}&nbsp;↗</a>` : DASH}</div></div>`;
        }
      }
    }).join("");
    return `<section class="page listings">${head()}<div class="content">${html}</div>${foot(FIRST + i)}</section>`;
  };

  const backPage = () => {
    const facts = S.goodToKnow.map(([t, d]) => `<div><b>${esc(t)}</b><p>${esc(d)}</p></div>`).join("");
    return `<section class="page back">${head()}
      <div class="content">
        <div class="back-photo"><img src="${esc(assets.back)}" alt="${esc(S.backPhotoCaption)}"><span>${esc(S.backPhotoCaption)}</span></div>
        <div class="back-body">
          <div><h2 class="title">Good to know</h2><div class="facts">${facts}</div></div>
          <div class="contact">
            <div><div class="big">Here when you<br><em>need us.</em></div><p>Call or email with a reference code and we will take it from there.</p></div>
            <div class="links">
              <a class="tel" href="tel:${esc(S.phoneLink)}">${esc(S.phone)}</a>
              <a class="mail" href="mailto:${esc(S.email)}">${esc(S.email)}</a>
              <div class="direct">${esc(S.directContact)}, direct: <b>${esc(S.directPhone)}</b></div>
            </div>
          </div>
        </div>
      </div>${foot(TOTAL)}</section>`;
  };

  // Shrinks the index or cover summary slightly when a long list would overflow, once the fonts have loaded.
  const fit = `(function(){function fit(){var i=document.querySelector('.index');if(i){i.style.setProperty('--ix-row','20px');for(var h=20;h>14&&i.scrollHeight>i.clientHeight;h--)i.style.setProperty('--ix-row',h-1+'px');}var s=document.querySelector('.summary');if(s){s.style.setProperty('--sum-row','30px');for(var k=30;k>20&&s.scrollHeight>256;k--)s.style.setProperty('--sum-row',k-1+'px');}}window.addEventListener('load',function(){(document.fonts?document.fonts.ready:Promise.resolve()).then(fit);});})();`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">${options.web ? '<meta name="viewport" content="width=1100"><meta name="robots" content="noindex, nofollow, noarchive"><meta name="referrer" content="no-referrer">' : '<meta name="viewport" content="width=device-width, initial-scale=1">'}
<title>${esc(S.company)} — ${esc(S.title)}${shown.length === 1 && sheet.regions.length === 1 ? " · " + esc(shown[0]!.name) : ""} · ${esc(sheet.edition)}</title><base href="${esc(assets.base)}/partner-price-sheet/">
<link rel="stylesheet" href="sheet.css"></head><body${options.blackAndWhite ? ' class="bw"' : ""}><main id="sheet">${coverPage()}${guidePage()}${pages.map(listingPage).join("")}${backPage()}</main><script>${fit}</script></body></html>`;
}
