#!/usr/bin/env python3
"""Alkyon · εικόνες πριν/μετά για βροχή/σύννεφα στην ταινία ώρας (m-timeline, 16/12/2026). Όχι μέρος της εφαρμογής.
Χρήση: python3 tools/preview/timeline.py OUTDIR [--root DIR] [--tag before|after] [--scenes rain,rainfc,rainwx,cloud,tripr]
Ψεύτικο ραντάρ ΤΜ (12 εικόνες ανά 10′), ψεύτικος δορυφόρος EUMETSAT, ψεύτικη βροχή με μια μπόρα και καταιγίδα.
Καθαρός χάρτης (ποτέ το classic), ψεύτικος καιρός (tests/fakeom.py), πλακίδια μπλοκαρισμένα, φόντο ακτής από coast_cy.geojson.
Μεγέθη 384×832 και 360×780, ελληνικά και αγγλικά, με «κουμπιά Android» 48 px στο κάτω μέρος (--safe-area-inset-bottom + μαύρη λωρίδα)."""
import sys, os, json, argparse, socket, threading, functools, http.server
HERE=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.dirname(os.path.dirname(HERE))
ap=argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('--root',default=REPO); ap.add_argument('--tag',default='after')
ap.add_argument('--scenes',default='wx,plain'); ap.add_argument('--sizes',default='384x832,360x780'); ap.add_argument('--langs',default='el,en'); ap.add_argument('--probe',default='')
A=ap.parse_args(); ROOT=os.path.abspath(A.root); os.makedirs(A.out,exist_ok=True)
sys.path.insert(0,os.path.join(REPO,'tests')); import fakeom, math, datetime, struct, zlib; from fakeom import respond
_v0=fakeom.val
def _val(v,i,j):
    lv=v.lower()
    if 'precip' in lv and 'prob' not in lv: return round(max(0,3.2*math.sin((j-3)/4.0))*(0.6+0.08*(i%9)),2) if 3<=j<=16 or 30<=j<=38 else 0
    if 'code' in lv: return 95 if j in (8,9,33) else (61 if (3<=j<=16 or 30<=j<=38) else 2)
    if 'cloud' in lv: return int(25+70*abs(math.sin((j+i%5)/7.0)))
    return _v0(v,i,j)
fakeom.val=_val
def _png(w,h,rgba):
    raw=b''.join(b'\x00'+bytes(rgba(x,y) for x in range(w) for _ in [0]) if False else b'\x00'+b''.join(bytes(rgba(x,y)) for x in range(w)) for y in range(h))
    ck=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+ck(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+ck(b'IDAT',zlib.compress(raw))+ck(b'IEND',b'')
def _blob(cx,cy,r,col):
    def f(x,y):
        d=math.hypot(x-cx,y-cy)/r
        return (col[0],col[1],col[2],int(max(0,1-d)*col[3]))
    return f
RADAR={}
def radar_route(route):
    u=route.request.url
    if 'radar.json' in u:
        now=datetime.datetime.utcnow().replace(second=0,microsecond=0); now-=datetime.timedelta(minutes=now.minute%10+10)
        fr=[]
        for k in range(12):
            t=(now-datetime.timedelta(minutes=10*(11-k))).strftime('%Y%m%d%H%M'); fr.append({'t':t,'img':'radar_%d.png'%k})
        return route.fulfill(json={'frames':fr,'bounds':[[33.6,30.9],[36.15,35.25]],'tz':'utc'},headers={'Access-Control-Allow-Origin':'*'})
    k=int(u.split('radar_')[1].split('.')[0]) if 'radar_' in u else 0
    if k not in RADAR: RADAR[k]=_png(64,64,_blob(22+k*1.2,30-k*0.6,16,(20,70,230,240)))
    return route.fulfill(body=RADAR[k],content_type='image/png',headers={'Access-Control-Allow-Origin':'*'})
SAT=_png(96,96,lambda x,y:(235,238,242,int(170*max(0,math.sin(x/13.0)*math.cos(y/17.0)))))
def sat_route(route): return route.fulfill(body=SAT,content_type='image/png')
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
      "localStorage.setItem('alkyon-fprof-done','1');localStorage.setItem('alkyon-fprof','boat');localStorage.setItem('alkyon-theme',JSON.stringify('dark'));"
      "localStorage.setItem('alkyon-hc-off',new Date().toISOString().slice(0,10));localStorage.setItem('alkyon-pin-hint','true');"
      "localStorage.setItem('alkyon-v4-news',JSON.stringify(window.ALKYON_VERSION||'9.9.9'));%s}"
      "document.addEventListener('DOMContentLoaded',function(){ var st=document.createElement('style'); st.textContent=':root{--safe-area-inset-bottom:48px}'; document.head.append(st);"
      " var nb=document.createElement('div'); nb.id='__andnav'; nb.style.cssText='position:fixed;left:0;right:0;bottom:0;height:48px;background:#000;z-index:99999;display:flex;justify-content:space-around;align-items:center;color:#bbb;font:20px system-ui;pointer-events:none'; nb.innerHTML='<span>◁</span><span>○</span><span>▢</span>'; document.body.append(nb); });"
      "(function(){ var _L; Object.defineProperty(window,'L',{configurable:true,get:function(){return _L;},set:function(v){ _L=v; try{ v.Map.addInitHook(function(){ window.__map=this; var m=this; setTimeout(function(){ try{ v.geoJSON(%s,{style:{color:'#9fb4c8',weight:1,fillColor:'#2a3a48',fillOpacity:1}}).addTo(m); }catch(e){} },300); }); }catch(e){} }}); })();"
      )%(json.dumps(lang),extra,COAST)
TRIP=("localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-prev',start:Date.now()-55*60000,due:Date.now()+3*3600000,route:'Λεμεσός',fish:0}));")
def LAY(rx): return "()=>{ document.querySelector('.mclay').click(); setTimeout(()=>{ [...document.querySelectorAll('.mcpan details.mcacc')].forEach(d=>d.open=true); const t=[...document.querySelectorAll('.mcpan button')].find(b=>"+rx+".test(b.textContent)); t&&t.click(); setTimeout(()=>{ document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); const x=document.querySelector('.mcpan .mcx,.mcdrw .mcx'); x&&x.click(); document.querySelector('.mcdrw.open')&&document.querySelector('.mclay').click(); },500); },900); }"
SC={
 'rain':('', LAY('/Βροχή|Rain/'), 5500),
 'rainfc':('', "()=>{ ("+LAY('/Βροχή|Rain/')+")(); setTimeout(()=>{ AK.wxTop&&AK.wxTop.go(7); },5000); }", 6500),
 'rainwx':('', "()=>{ const b=[...document.querySelectorAll('.mchips .mchip')]; b[0]&&b[0].click(); setTimeout(()=>("+LAY('/Βροχή|Rain/')+")(),1500); setTimeout(()=>{ AK.wxTop&&AK.wxTop.go(9); },7000); }", 8500),
 'cloud':('', LAY('/Σύννεφα|Clouds/'), 6000),
 'cloudfc':('', "()=>{ ("+LAY('/Σύννεφα|Clouds/')+")(); setTimeout(()=>{ AK.wxTop&&AK.wxTop.go(22); },5500); }", 7000),
 'menu1':('', "()=>{ document.querySelector('.mclay').click(); setTimeout(()=>{ [...document.querySelectorAll('.mcpan details.mcacc')].forEach(d=>{ if(/Καιρός|Weather|Θάλασσα|Sea/.test(d.querySelector('.mcst').textContent)) d.open=true; }); const w=[...document.querySelectorAll('.mcpan details.mcacc')].find(d=>/Καιρός|Weather/.test(d.querySelector('.mcst').textContent)); w&&w.scrollIntoView(); },900); }", 2200),
 'menu2':('', "()=>{ document.querySelector('.mclay').click(); setTimeout(()=>{ [...document.querySelectorAll('.mcpan details.mcacc')].forEach(d=>{ if(/Βυθός|Seabed|Εργαλεία|Tools/.test(d.querySelector('.mcst').textContent)) d.open=true; }); const w=[...document.querySelectorAll('.mcpan details.mcacc')].find(d=>/Βυθός|Seabed/.test(d.querySelector('.mcst').textContent)); w&&w.scrollIntoView(); },900); }", 2200),
 'plain':('', "()=>{}", 1500),
 'wx':('', "()=>{ const b=[...document.querySelectorAll('.mchips .mchip')]; b[0]&&b[0].click(); setTimeout(()=>b[1]&&b[1].click(),400); }", 6500),
 'fut':('', "()=>{ const b=[...document.querySelectorAll('.mchips .mchip')]; b[0]&&b[0].click(); setTimeout(()=>b[1]&&b[1].click(),400); setTimeout(()=>{ if(window.AK&&AK.wxTrack&&AK.wxTrack.go) AK.wxTrack.go(18); else { const s=document.getElementById('ndWindSl'); if(s){ s.value=String(+s.value+18); s.dispatchEvent(new Event('input',{bubbles:true})); } } },5000); }", 7500),
 'left':("localStorage.setItem('alkyon-v4-lefty','true');", "()=>{ const b=[...document.querySelectorAll('.mchips .mchip')]; b[0]&&b[0].click(); setTimeout(()=>b[1]&&b[1].click(),400); }", 6500),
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
                c=b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=2,service_workers='block',color_scheme='dark',timezone_id='Asia/Nicosia',has_touch=True)
                c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':34.67,'longitude':33.04})
                c.add_init_script(init(lang,extra))
                c.route('**/*open-meteo.com/**',respond)
                c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
                c.route('**/raw.githubusercontent.com/dinospapani/alkyon/radar-data/**',radar_route)
                c.route('**/alkyonfishing.com/live/radar/**',radar_route)   # m-protect-data: η εφαρμογή ζητά πρώτα το R2
                c.route('**/view.eumetsat.int/**',sat_route)
                pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
                pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
                pg.evaluate(js); pg.wait_for_timeout(ms)
                f=os.path.join(A.out,'%s-%s-%s-%s.png'%(A.tag,name,size,lang)); pg.screenshot(path=f); print(f,'errs',errs)
                if A.probe: print(pg.evaluate(A.probe))
                c.close()
    b.close()
