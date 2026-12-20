// The website's drawn cemetery section maps, for the phone: one file per cemetery holding the drawing and where each
// section lies. The app draws it itself, so it can light the section a plot is in.
import { useCallback, useEffect, useState } from "react";

export type MapSection = { id: string; name: string; kind: "garden" | "place"; bbox: [number, number, number, number]; pin: [number, number]; r: number };
export type SectionMapData = { svg: string; items: MapSection[]; W: number; H: number; minw: number };

const kept = new Map<string, SectionMapData>();

/** Reads a map once and keeps it for the rest of the session. */
export function useSectionMap(url: string | null | undefined) {
  const [data, setData] = useState<SectionMapData | null>(url ? kept.get(url) ?? null : null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!url) return;
    const ready = kept.get(url);
    if (ready) { setData(ready); setFailed(false); return; }
    let live = true;
    setData(null); setFailed(false);
    fetch(url).then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((d: SectionMapData) => {
      if (!d?.svg || !Array.isArray(d.items)) throw new Error("not a map");
      kept.set(url, d);
      if (live) setData(d);
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [url, attempt]);
  return { data, failed, retry: useCallback(() => setAttempt(n => n + 1), []) };
}

/** The shape a card should take for a map: the drawing's own, kept within sensible bounds. */
export const mapAspect = (d: SectionMapData | null) => (d ? Math.min(1.5, Math.max(0.85, d.W / d.H)) : 1.2);

const inScript = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

/** The page the map is drawn in. `live` lets it be moved, zoomed and tapped; otherwise it is a still picture of the whole grounds. */
export function sectionMapPage(d: SectionMapData, opts: { selected?: string | null; live: boolean; paper: string }): string {
  const meta = { W: d.W, H: d.H, minw: d.minw, items: d.items };
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body{margin:0;height:100%;overflow:hidden;background:${opts.paper};-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
body{touch-action:${opts.live ? "none" : "auto"}}svg{display:block;width:100%;height:100%}text{font-family:-apple-system,system-ui,Roboto,sans-serif!important}</style></head>
<body>${d.svg}<script>(function(){
var D=${inScript(meta)},start=${inScript(opts.selected ?? null)},live=${opts.live ? "true" : "false"};
var svg=document.querySelector('svg'),view=document.body,by={},vb=null,raf=0,sel=null,moved=false,pinch=0,pts={};
if(!svg)return;svg.removeAttribute('role');
D.items.forEach(function(i){by[i.id]=i});
var calm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function say(m){var s=JSON.stringify(m);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else if(window.parent!==window)window.parent.postMessage(s,'*')}
function asp(){return view.clientWidth/Math.max(1,view.clientHeight)}
function home(){var a=asp(),w=D.W*1.04,h=w/a;if(h<D.H*1.04){h=D.H*1.04;w=h*a}return{x:(D.W-w)/2,y:(D.H-h)/2,w:w,h:h}}
function clamp(v){var hm=home(),w=Math.min(Math.max(v.w,D.minw),hm.w),h=w/asp(),cx=Math.min(Math.max(v.x+v.w/2,0),D.W),cy=Math.min(Math.max(v.y+v.h/2,0),D.H);if(w>=hm.w-1){cx=D.W/2;cy=D.H/2}return{x:cx-w/2,y:cy-h/2,w:w,h:h}}
function paint(v){if(!isFinite(v.w+v.h+v.x+v.y)||v.w<=0)return;vb=v;svg.setAttribute('viewBox',v.x.toFixed(1)+' '+v.y.toFixed(1)+' '+v.w.toFixed(1)+' '+v.h.toFixed(1))}
function fly(to,ms){var t=clamp(to),f=vb;cancelAnimationFrame(raf);if(!ms||calm||!f)return paint(t);var t0=performance.now();(function step(now){var k=Math.min(1,(now-t0)/ms),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;paint({x:f.x+(t.x-f.x)*e,y:f.y+(t.y-f.y)*e,w:f.w+(t.w-f.w)*e,h:f.h+(t.h-f.h)*e});if(k<1)raf=requestAnimationFrame(step)})(t0)}
function zoomBy(f,x,y,ms){if(!vb)return;fly({x:x-(x-vb.x)*f,y:y-(y-vb.y)*f,w:vb.w*f,h:vb.h*f},ms)}
function near(it){var a=asp(),b=it.bbox,hm=home(),w=Math.min(Math.max(b[2]*2.2,b[3]*2.2*a,hm.w*(a<.8?.3:.42)),hm.w);fly({x:b[0]+b[2]/2-w/2,y:b[1]+b[3]/2-w/a/2,w:w,h:w/a},900)}
function at(cx,cy){var r=view.getBoundingClientRect(),b=vb||{x:0,y:0,w:1,h:1};return[b.x+(cx-r.left)/r.width*b.w,b.y+(cy-r.top)/r.height*b.h]}
function mark(id,on){var el=svg.getElementById(id);if(!el)return;el.classList.toggle('sel',on);var t=svg.querySelectorAll('text[data-s="'+id+'"]');for(var i=0;i<t.length;i++)t[i].classList.toggle('sel',on)}
function select(id,told){id=id&&by[id]?id:null;if(sel)mark(sel,false);sel=id;svg.classList.toggle('has-sel',!!id);
var ring=svg.getElementById('ring'),out=svg.getElementById('selout'),shape=id?svg.getElementById(id):null;
if(ring)ring.classList.remove('go');if(out)out.setAttribute('d',shape&&shape.classList.contains('sec')?(shape.getAttribute('d')||''):'');
if(!id){if(told)say({pick:null});return}var it=by[id];mark(id,true);
if(ring){ring.setAttribute('cx',it.pin[0]);ring.setAttribute('cy',it.pin[1]);ring.setAttribute('r',Math.max(it.r,home().w*.03));try{ring.getBBox()}catch(e){}ring.classList.add('go')}
if(told)say({pick:id,name:it.name})}
paint(home());
if(start&&by[start]){select(start,false);if(live)setTimeout(function(){near(by[start])},350)}
window.addEventListener('resize',function(){if(view.clientWidth>0&&view.clientHeight>0)paint(clamp(vb&&live&&vb.w<home().w*.9?{x:vb.x,y:vb.y+vb.h/2-vb.w/asp()/2,w:vb.w,h:vb.w/asp()}:home()))});
say({ready:true});
if(!live)return;
D.items.forEach(function(it){var el=svg.getElementById(it.id);if(el)el.addEventListener('click',function(){if(!moved)select(it.id,true)})});
var lastTap=0;
view.addEventListener('pointerdown',function(e){pts[e.pointerId]=[e.clientX,e.clientY];if(Object.keys(pts).length===1)moved=false;pinch=0});
window.addEventListener('pointermove',function(e){var p=pts[e.pointerId];if(!p||!vb)return;var ids=Object.keys(pts),s=vb.w/view.getBoundingClientRect().width;
if(ids.length===1){var dx=e.clientX-p[0],dy=e.clientY-p[1];if(!moved&&Math.sqrt(dx*dx+dy*dy)<6)return;moved=true;cancelAnimationFrame(raf);paint(clamp({x:vb.x-dx*s,y:vb.y-dy*s,w:vb.w,h:vb.h}));pts[e.pointerId]=[e.clientX,e.clientY]}
else if(ids.length===2){pts[e.pointerId]=[e.clientX,e.clientY];var a=pts[ids[0]],b=pts[ids[1]],d=Math.sqrt(Math.pow(a[0]-b[0],2)+Math.pow(a[1]-b[1],2));if(pinch&&d>0){var m=at((a[0]+b[0])/2,(a[1]+b[1])/2);zoomBy(pinch/d,m[0],m[1],0)}pinch=d;moved=true}});
function lift(e){var was=Object.keys(pts).length;delete pts[e.pointerId];pinch=0;
if(was===1&&!moved&&e.type==='pointerup'){var now=Date.now();if(now-lastTap<300){var m=at(e.clientX,e.clientY);zoomBy(1/1.8,m[0],m[1],350);lastTap=0}else lastTap=now}}
window.addEventListener('pointerup',lift);window.addEventListener('pointercancel',lift);
view.addEventListener('wheel',function(e){if(!vb)return;e.preventDefault();var m=at(e.clientX,e.clientY);zoomBy(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.01),m[0],m[1],0)},{passive:false});
window.addEventListener('message',function(e){var m=e.data;try{if(typeof m==='string')m=JSON.parse(m)}catch(x){return}if(m&&m.whole)fly(home(),600)});
window.__whole=function(){fly(home(),600)};
})();</script></body></html>`;
}

/** What the drawn map tells the app: a section was tapped (or cleared). */
export function readMapMessage(raw: unknown): { pick: string | null; name?: string } | null {
  try {
    const m = typeof raw === "string" ? JSON.parse(raw) : raw;
    return m && typeof m === "object" && "pick" in m ? (m as { pick: string | null; name?: string }) : null;
  } catch { return null; }
}

/** The paper colour the drawings sit on. */
export const MAP_PAPER = "#F6F4EE";
