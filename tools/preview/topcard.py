#!/usr/bin/env python3
"""Alkyon · εικόνες πριν/μετά για τον χάρτη με άνεμο/κύμα (m-topcard, 16/12/2026). Όχι μέρος της εφαρμογής.
Χρήση: python3 tools/preview/topcard.py OUTDIR [--root DIR] [--tag before|after] [--scenes wx,plain,trip,left,fut]
Καθαρός χάρτης (ποτέ το classic), ψεύτικος καιρός (tests/fakeom.py), πλακίδια μπλοκαρισμένα, φόντο ακτής από coast_cy.geojson.
Μεγέθη 384×832 και 360×780, ελληνικά και αγγλικά, με «κουμπιά Android» 48 px στο κάτω μέρος (--safe-area-inset-bottom + μαύρη λωρίδα)."""
import sys, os, json, argparse, socket, threading, functools, http.server
HERE=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.dirname(os.path.dirname(HERE))
ap=argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--root',default=REPO); ap.add_argument('--tag',default='after')
ap.add_argument('--scenes',default='wx,plain'); ap.add_argument('--sizes',default='384x832,360x780'); ap.add_argument('--langs',default='el,en'); ap.add_argument('--probe',default=''); ap.add_argument('--theme',default='dark')
A=ap.parse_args(); ROOT=os.path.abspath(A.root); os.makedirs(A.out,exist_ok=True)
sys.path.insert(0,os.path.join(REPO,'tests')); from fakeom import respond
from playwright.sync_api import sync_playwright
s=socket.socket(); s.bind(('127.0.0.1',0)); port=s.getsockname()[1]; s.close()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE='http://127.0.0.1:%d'%port
COAST=open(os.path.join(REPO,'coast_cy.geojson')).read()
def init(lang, extra):
    return ("if(!sessionStorage.__t){sessionStorage.__t=1;localStorage.clear();"
      "localStorage.setItem('alkyon-lang',%s);localStorage.setItem('alkyon-onboard','1');localStorage.setItem('alkyon-contrib-asked','1');localStorage.setItem('alkyon-askfp','0');"
      "localStorage.setItem('alkyon-fprof-done','1');localStorage.setItem('alkyon-fprof','boat');localStorage.setItem('alkyon-theme',JSON.stringify(%s));"
      "localStorage.setItem('alkyon-hc-off',new Date().toISOString().slice(0,10));localStorage.setItem('alkyon-pin-hint','true');"
      "localStorage.setItem('alkyon-v4-news',JSON.stringify(window.ALKYON_VERSION||'9.9.9'));%s}"
      "document.addEventListener('DOMContentLoaded',function(){ var st=document.createElement('style'); st.textContent=':root{--safe-area-inset-bottom:48px}'; document.head.append(st);"
      " var nb=document.createElement('div'); nb.id='__andnav'; nb.style.cssText='position:fixed;left:0;right:0;bottom:0;height:48px;background:#000;z-index:99999;display:flex;justify-content:space-around;align-items:center;color:#bbb;font:20px system-ui;pointer-events:none'; nb.innerHTML='<span>◁</span><span>○</span><span>▢</span>'; document.body.append(nb); });"
      "(function(){ var _L; Object.defineProperty(window,'L',{configurable:true,get:function(){return _L;},set:function(v){ _L=v; try{ v.Map.addInitHook(function(){ window.__map=this; var m=this; setTimeout(function(){ try{ v.geoJSON(%s,{style:{color:'#9fb4c8',weight:1,fillColor:'#2a3a48',fillOpacity:1}}).addTo(m); }catch(e){} },300); }); }catch(e){} }}); })();"
      )%(json.dumps(lang),json.dumps(A.theme),extra,COAST)
TRIP=("localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-prev',start:Date.now()-55*60000,due:Date.now()+3*3600000,route:'Λεμεσός',fish:0}));")
SC={
 'menu1':('', "()=>{ document.querySelector('.mclay').click(); setTimeout(()=>{ [...document.querySelectorAll('.mcpan details.mcacc')].forEach(d=>{ if(/Καιρός|Weather|Θάλασσα|Sea/.test(d.querySelector('.mcst').textContent)) d.open=true; }); const w=[...document.querySelectorAll('.mcpan details.mcacc')].find(d=>/Καιρός|Weather/.test(d.querySelector('.mcst').textContent)); w&&w.scrollIntoView(); },900); }", 2200),
 'menu2':('', "()=>{ document.querySelector('.mclay').click(); setTimeout(()=>{ [...document.querySelectorAll('.mcpan details.mcacc')].forEach(d=>{ if(/Βυθός|Seabed|Εργαλεία|Tools/.test(d.querySelector('.mcst').textContent)) d.open=true; }); const w=[...document.querySelectorAll('.mcpan details.mcacc')].find(d=>/Βυθός|Seabed/.test(d.querySelector('.mcst').textContent)); w&&w.scrollIntoView(); },900); }", 2200),
 'plain':('', "()=>{}", 1500),
 'wx':('', "()=>{ const b=[...document.querySelectorAll('.mchips .mchip')]; b[0]&&b[0].click(); setTimeout(()=>b[1]&&b[1].click(),400); }", 6500),
 'fut':('', "()=>{ const b=[...document.querySelectorAll('.mchips .mchip')]; b[0]&&b[0].click(); setTimeout(()=>b[1]&&b[1].click(),400); setTimeout(()=>{ if(window.AK&&AK.wxTrack&&AK.wxTrack.go) AK.wxTrack.go(18); else { const s=document.getElementById('ndWindSl'); if(s){ s.value=String(+s.value+18); s.dispatchEvent(new Event('input',{bubbles:true})); } } },5000); }", 7500),
 'left':("localStorage.setItem('alkyon-v4-lefty','true');", "()=>{ const b=[...document.querySelectorAll('.mchips .mchip')]; b[0]&&b[0].click(); setTimeout(()=>b[1]&&b[1].click(),400); }", 6500),
 'point':('', "()=>{ const b=[...document.querySelectorAll('.mchips .mchip')]; b[0]&&b[0].click(); setTimeout(()=>b[1]&&b[1].click(),400); setTimeout(()=>{ const m=AlkyonCore.map(), c=m.getCenter(); window.dispatchEvent(new CustomEvent('alkyon-wxtap',{detail:{lat:c.lat,lng:c.lng}})); },5000); }", 8000),
 'col':("localStorage.setItem('alkyon-v4-wxtopc','true');", "()=>{ const b=[...document.querySelectorAll('.mchips .mchip')]; b[0]&&b[0].click(); setTimeout(()=>b[1]&&b[1].click(),400); setTimeout(()=>{ const s=document.getElementById('ndWindSl'); if(s){ s.value=String(+s.value+18); s.dispatchEvent(new Event('input',{bubbles:true})); } else if(window.AlkyonWindMap) AlkyonWindMap.goto(AlkyonWindMap.idx()+18); },5000); }", 7500),
 'trip':(TRIP, "()=>{}", 3000),
 'tripopen':(TRIP, "()=>{ AlkyonWindMap.start(); setTimeout(()=>{ const e=document.querySelector('div.wxtop'); e.querySelector('.wtopen').click(); setTimeout(()=>{ const z=e.querySelector('.wtzone'); for(let k=0;k<6;k++) z.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true})); },300); },5000); }", 6500),
 'mob':(TRIP, "()=>{ document.querySelector('.seabar .mobbtn').click(); }", 1800),
 'tripwx':(TRIP, "()=>{ const b=[...document.querySelectorAll('.mchips .mchip')]; if(b[0]) { b[0].click(); setTimeout(()=>b[1]&&b[1].click(),400); } else if(window.AlkyonWindMap) AlkyonWindMap.start(); }", 6500),
}
with sync_playwright() as p:
    b=p.chromium.launch()
    for name in A.scenes.split(','):
        extra,js,ms=SC[name]
        for size in A.sizes.split(','):
            vw,vh=map(int,size.split('x'))
            for lang in A.langs.split(','):
                c=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2,service_workers='block',color_scheme='light' if A.theme=='light' else 'dark',timezone_id='Asia/Nicosia',has_touch=True)
                c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':34.67,'longitude':33.04})
                c.add_init_script(init(lang,extra))
                c.route('**/*open-meteo.com/**',respond)
                c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
                pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
                pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
                pg.evaluate(js); pg.wait_for_timeout(ms)
                f=os.path.join(A.out,'%s-%s-%s-%s-%s.png'%(A.tag,name,size,lang,A.theme)); pg.screenshot(path=f); print(f,'errs',errs)
                if A.probe: print(pg.evaluate(A.probe))
                c.close()
    b.close()
