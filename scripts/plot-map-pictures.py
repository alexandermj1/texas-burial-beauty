# Draws every section of every cemetery map as its own picture, with that section highlighted.
import asyncio, json, sys, os, io, glob
from playwright.async_api import async_playwright
from PIL import Image
S='/tmp/mapfinder2/texas-cemetery-map-finder/site/maps'; OUT='/tmp/secimg/out'
only=sys.argv[1:]
JS='''(it)=>{const svg=document.querySelector('svg');
svg.querySelectorAll('.sel').forEach(e=>e.classList.remove('sel'));
svg.classList.add('has-sel');
const el=svg.getElementById(it.id); if(el) el.classList.add('sel');
svg.querySelectorAll('text[data-s="'+CSS.escape(it.id)+'"]').forEach(t=>t.classList.add('sel'));
const out=svg.getElementById('selout'); if(out) out.setAttribute('d', el&&el.classList.contains('sec')?(el.getAttribute('d')||''):'');
const ring=svg.getElementById('ring'); if(ring){const bx=it.bbox, big=Math.max(bx[2],bx[3]), small=!el||big<W*0.045;
ring.setAttribute('cx',small&&el?bx[0]+bx[2]/2:it.pin[0]);ring.setAttribute('cy',small&&el?bx[1]+bx[3]/2:it.pin[1]);ring.setAttribute('r',Math.max(Math.hypot(bx[2],bx[3])/2*1.35,W*0.03));
ring.style.opacity=small?1:0;ring.style.animation='none';ring.style.strokeWidth=Math.max(6,W/280);}
return !!el;}'''
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(headless=True)
        for f in sorted(glob.glob(S+'/*.json')):
            slug=os.path.basename(f)[:-5]
            if only and slug not in only: continue
            m=json.load(open(f)); os.makedirs(f'{OUT}/{slug}',exist_ok=True)
            w=1400 if m['W']>=m['H'] else max(900,round(1400*m['W']/m['H'])); h=round(w*m['H']/m['W'])
            pg=await b.new_page(viewport={'width':w+40,'height':h+40})
            await pg.set_content(f'''<!doctype html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&display=swap"><style>html,body{{margin:0;background:#F6F4EE}}svg{{display:block;margin:20px;width:{w}px;height:{h}px}}*{{transition:none!important}}</style>{m['svg']}<script>const W={m['W']}</script>''', wait_until='load')
            await pg.evaluate('document.fonts.ready')
            for it in m['items']:
                dst=f"{OUT}/{slug}/{it['id']}.png"
                if os.path.exists(dst): continue
                await pg.evaluate(JS, it)
                raw=await pg.screenshot(type='png')
                im=Image.open(io.BytesIO(raw)).convert('RGB').quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
                im.save(dst, optimize=True)
            await pg.close(); print('done',slug,len(m['items']),flush=True)
        await b.close()
asyncio.run(main())
