# Builds the two-page, tagged PDF of each cemetery section map (map, then an A-Z list of its sections).
# Run with the map files from the owner's map set unpacked at S below: `python3 scripts/cemetery-map-pdfs.py <slug> ...`
# then upload each PDF with lovable-assets to src/assets/cemetery-maps/pdf/<slug>.pdf.asset.json and list it in public/sitemap.xml.
import asyncio, json, html, sys, re, datetime
from playwright.async_api import async_playwright
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject, DictionaryObject, BooleanObject, TextStringObject, StreamObject
S='/tmp/mapfinder2/texas-cemetery-map-finder/site'
SITE='https://texascemeterybrokers.com'
cems={c['slug']:c for c in json.load(open('/dev-server/src/data/cemeteryMaps.json'))}
slugs=sys.argv[1:] or list(cems)
e=html.escape
def source(c):
    fg='Find a Grave' in c['credit']; op=c['credit']=="the cemetery's operator"
    frm="a photo of the cemetery's printed map that a volunteer posted on Find a Grave" if fg else 'the cemetery map published by '+c['credit']
    who=c['name']+(', its operator or Find a Grave' if fg else ' or its operator' if op or c['credit']==c['name'] else ' or '+c['credit'])
    return ('Map source: redrawn by Texas Cemetery Brokers from %s. The original map and the section names belong to their owner and may be protected by copyright. This is an independent guide. Texas Cemetery Brokers is not affiliated with %s, and this is not the official map. Confirm a location with the cemetery office before relying on it.'%(frm,who))+(' No official map is published online for this cemetery, so shapes are approximate and it may be out of date.' if fg else ' '+c['note'] if c.get('note') else '')
def page(c,m):
    url='texascemeterybrokers.com/cemetery-maps/'+c['slug']; wide=m['W']/m['H']>1.25
    secs=[n for _,n,k in c['items'] if k==1]; places=[n for _,n,k in c['items'] if k==0]
    svg=m['svg'].replace('<svg id="mapsvg"','<svg id="mapsvg" preserveAspectRatio="xMidYMid meet"',1)
    desc='Section map of %s, %s, drawn by Texas Cemetery Brokers, showing its %d named sections%s. Not to scale.'%(c['name'],c['address'],c['sections'],(' and %d landmarks'%c['places']) if c['places'] else '')
    svg=re.sub(r'(<svg[^>]*>)', lambda g: g.group(1)+'<title>'+e(desc)+'</title>', svg, 1)
    cols=4 if len(secs)<=80 else 5 if len(secs)<=125 else 6
    lis=lambda a:''.join('<li>%s</li>'%e(n) for n in a)
    pl=('<h3>Landmarks and buildings at %s</h3><ul class="l" style="columns:4">%s</ul>'%(e(c['name']),lis(places))) if places else ''
    dot='<span><i class="dot"></i>Approximate boundary</span>' if m.get('dotted') else ''
    return f'''<!doctype html><html lang="en-US"><head><meta charset="utf-8"><title>{e(c['name'])} Section Map, {e(c['city'])}, Texas</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600&family=DM+Serif+Display&display=swap">
<style>
@page{{size:letter portrait;margin:0}} @page wide{{size:letter landscape;margin:0}}
*{{box-sizing:border-box}} html,body{{margin:0}} body{{font-family:'DM Sans',system-ui,sans-serif;color:#22301f;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
section{{padding:.42in .45in;display:flex;flex-direction:column;overflow:hidden}}
.p1{{{'page:wide;width:11in;height:8.5in' if wide else 'width:8.5in;height:11in'};break-after:page}}
.p2{{width:8.5in;min-height:10.9in}}
header{{display:flex;align-items:baseline;justify-content:space-between;gap:.3in;border-bottom:1.5px solid #22301f;padding-bottom:.09in}}
h1,h2{{font-family:'DM Serif Display',Georgia,serif;font-weight:400;font-size:17pt;margin:0;letter-spacing:.005em}}
header span{{font-size:8.5pt;white-space:nowrap}}
figure{{margin:.14in 0 0;flex:1;min-height:0;background:#F6F4EE;border-radius:10px;padding:.1in;display:flex}}
figure svg{{width:100%;height:100%;display:block}} figure svg text{{stroke:none!important;paint-order:normal!important}}
.key{{display:flex;gap:.28in;font-size:8pt;margin:.11in 0 .07in;align-items:center}} .key i{{display:inline-block;width:22px;height:9px;border-radius:2px;margin-right:6px;vertical-align:middle}} .key i.dot{{height:0;border-top:2px dotted #4E9A51;border-radius:0}}
.src{{font-size:6.7pt;line-height:1.5;margin:0;color:#3a4636}} a{{color:#2f6b3a}}
.lead{{font-size:9.5pt;line-height:1.6;margin:.2in 0 .22in}}
h3{{font-size:8pt;letter-spacing:.14em;text-transform:uppercase;color:#2f6b3a;margin:0 0 .13in;font-weight:600}}
ul.l{{list-style:none;margin:0 0 .28in;padding:0;font-size:{'8.6' if len(secs)<=80 else '7.6'}pt;line-height:1.72;column-gap:.25in}} ul.l li{{break-inside:avoid}}
.p2 .src{{border-top:1px solid #c9cfc3;padding-top:.1in;margin-top:auto}}
</style></head><body><main>
<section class="p1"><header><h1>{e(c['name'])} section map</h1><span>{e(c['address'])}</span></header>
<figure role="img" aria-label="{e(desc)}">{svg}</figure>
<div class="key"><span><i style="background:#D2EAC8"></i>Section</span><span><i style="background:#8D6E63"></i>Building</span>{dot}<span>{c['sections']} named sections</span><span>Not to scale</span></div>
<p class="src">Interactive map with section search: <a href="{SITE}/cemetery-maps/{c['slug']}">{url}</a>. {e(source(c))}</p></section>
<section class="p2"><header><h2>Sections at {e(c['name'])}</h2><span>{e(c['city'])}, Texas</span></header>
<p class="lead">{e(c['name'])} is a cemetery at {e(c['address'])}. The map on the first page shows its {c['sections']} named sections, gardens and lawns, listed here in order so a grave, plot or family space can be found by its section name. To see one section highlighted on the map, use the interactive map at <a href="{SITE}/cemetery-maps/{c['slug']}">{url}</a>.</p>
<h3>Sections, gardens and lawns at {e(c['name'])}</h3><ul class="l" style="columns:{cols}">{lis(secs)}</ul>{pl}
<p class="src">{e(source(c))} Texas Cemetery Brokers · <a href="{SITE}/cemetery-maps">texascemeterybrokers.com/cemetery-maps</a></p></section>
</main></body></html>'''
def finish(c,raw,out):
    r=PdfReader(raw); w=PdfWriter(clone_from=r)
    secs=[n for _,n,k in c['items'] if k==1]
    title='%s Section Map, %s, Texas'%(c['name'],c['city'])
    subj='Printable section map of %s, %s, with an index of its %d named sections.'%(c['name'],c['address'],c['sections'])
    kws=['%s map'%c['name'],'%s section map'%c['name'],'%s map PDF'%c['name'],'%s cemetery map'%c['city']]+secs[:40]
    now=datetime.datetime.now(datetime.timezone.utc); d=now.strftime("D:%Y%m%d%H%M%S+00'00'"); iso=now.strftime('%Y-%m-%dT%H:%M:%SZ')
    w.add_metadata({'/Title':title,'/Author':'Texas Cemetery Brokers','/Subject':subj,'/Keywords':', '.join(kws),'/Creator':'Texas Cemetery Brokers, texascemeterybrokers.com','/Producer':'Texas Cemetery Brokers','/CreationDate':d,'/ModDate':d})
    root=w._root_object; root[NameObject('/Lang')]=TextStringObject('en-US')
    root[NameObject('/ViewerPreferences')]=DictionaryObject({NameObject('/DisplayDocTitle'):BooleanObject(True)})
    u='%s/cemetery-maps/%s'%(SITE,c['slug']); x=e
    xmp=f'''<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:pdf="http://ns.adobe.com/pdf/1.3/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/">
<dc:format>application/pdf</dc:format>
<dc:title><rdf:Alt><rdf:li xml:lang="x-default">{x(title)}</rdf:li></rdf:Alt></dc:title>
<dc:description><rdf:Alt><rdf:li xml:lang="x-default">{x(subj)}</rdf:li></rdf:Alt></dc:description>
<dc:creator><rdf:Seq><rdf:li>Texas Cemetery Brokers</rdf:li></rdf:Seq></dc:creator>
<dc:publisher><rdf:Bag><rdf:li>Texas Cemetery Brokers</rdf:li></rdf:Bag></dc:publisher>
<dc:language><rdf:Bag><rdf:li>en-US</rdf:li></rdf:Bag></dc:language>
<dc:subject><rdf:Bag>{''.join('<rdf:li>%s</rdf:li>'%x(k) for k in kws)}</rdf:Bag></dc:subject>
<dc:source>{u}</dc:source>
<dc:identifier>{u}</dc:identifier>
<pdf:Keywords>{x(', '.join(kws))}</pdf:Keywords>
<pdf:Producer>Texas Cemetery Brokers</pdf:Producer>
<xmp:CreatorTool>Texas Cemetery Brokers, texascemeterybrokers.com</xmp:CreatorTool>
<xmp:CreateDate>{iso}</xmp:CreateDate><xmp:ModifyDate>{iso}</xmp:ModifyDate><xmp:MetadataDate>{iso}</xmp:MetadataDate>
<xmpRights:WebStatement>{u}</xmpRights:WebStatement>
</rdf:Description></rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>'''
    st=StreamObject(); st._data=xmp.encode('utf-8'); st[NameObject('/Type')]=NameObject('/Metadata'); st[NameObject('/Subtype')]=NameObject('/XML')
    root[NameObject('/Metadata')]=w._add_object(st)
    w.write(out)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(headless=True); pg=await b.new_page()
        for s in slugs:
            c=cems[s]; m=json.load(open(f'{S}/maps/{s}.json'))
            await pg.set_content(page(c,m), wait_until='load'); await pg.evaluate('document.fonts.ready')
            await pg.pdf(path=f'/tmp/pdfgen/out/{s}.raw.pdf', prefer_css_page_size=True, print_background=True, tagged=True, outline=True)
            finish(c, f'/tmp/pdfgen/out/{s}.raw.pdf', f'/tmp/pdfgen/out/{s}.pdf'); print('ok',s)
        await b.close()
asyncio.run(main())
