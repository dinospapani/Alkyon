#!/usr/bin/env python3
"""Alkyon · προεπισκόπηση οθονών για εικόνες πριν/μετά (Φάση I, 8/12/2026). Όχι μέρος της εφαρμογής.
Χρήση: python3 tools/preview/shot.py OUTDIR SCENE[,SCENE…] [--lang el|en] [--theme dark|light] [--vw 390 --vh 844] [--root DIR]
Σκηνές: forecast, forecast-day2, map, bestspots, trip-start, trip, fishmode, trip-end, import, sounder, catch, log
Ψεύτικος καιρός από tests/fakeom.py, ψεύτικο scan Καλύτερων σημείων, καθαρός χάρτης (ποτέ το παλιό classic UI). Τα πλακίδια χάρτη δεν φορτώνουν (εκτός δικτύου)."""
import sys, os, json, math, datetime, argparse, socket, threading, functools, http.server
HERE=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.dirname(os.path.dirname(HERE))
ap=argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('scenes'); ap.add_argument('--lang',default='el'); ap.add_argument('--theme',default='dark')
ap.add_argument('--vw',type=int,default=390); ap.add_argument('--vh',type=int,default=844); ap.add_argument('--root',default=REPO); ap.add_argument('--full',action='store_true'); ap.add_argument('--probe',default=''); ap.add_argument('--hour',type=int,default=None)
A=ap.parse_args(); ROOT=os.path.abspath(A.root); os.makedirs(A.out,exist_ok=True)
sys.path.insert(0,os.path.join(REPO,'tests')); from fakeom import respond
from playwright.sync_api import sync_playwright
s=socket.socket(); s.bind(('127.0.0.1',0)); port=s.getsockname()[1]; s.close()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
BASE='http://127.0.0.1:%d'%port
td=datetime.date.today()
BITES=[{'id':'b%d'%i,'date':(td-datetime.timedelta(days=i*3)).isoformat(),'time':'0%d:30'%(5+i%4),'species':sp,'kg':kg,'lat':34.64+i*0.004,'lon':33.0+i*0.006,'_u':1}
       for i,(sp,kg) in enumerate([('Λαβράκι',1.2),('Συναγρίδα',2.4),('Καλαμάρι',0.4),('Σφυρίδα',1.8),('Μαγιάτικο',4.1),('Τσιπούρα',0.7)])]
init=("if(!sessionStorage.__t){sessionStorage.__t=1;localStorage.clear();"
 "localStorage.setItem('alkyon-lang',%s);localStorage.setItem('alkyon-onboard','1');localStorage.setItem('alkyon-contrib-asked','1');localStorage.setItem('alkyon-askfp','0');"
 "localStorage.setItem('alkyon-fprof-done','1');localStorage.setItem('alkyon-fprof','boat');localStorage.setItem('alkyon-theme',JSON.stringify(%s));"
 "localStorage.setItem('alkyon-hc-off',new Date().toISOString().slice(0,10));localStorage.setItem('alkyon-pin-hint','true');localStorage.setItem('alkyon-bites',%s);"
 "localStorage.setItem('alkyon-v4-news',JSON.stringify(window.ALKYON_VERSION||'9.9.9'));}")%(json.dumps(A.lang),json.dumps(A.theme),json.dumps(json.dumps(BITES)))
def scan(route):
    ds=[(td+datetime.timedelta(days=k)).isoformat() for k in range(2)]; pts=[]
    for i in range(9):
        for j in range(9):
            pts.append({'la':round(34.45+i*0.025,3),'lo':round(32.92+j*0.035,3),'chl':round(0.08+0.25*math.exp(-((i-4)**2+(j-5)**2)/6),3),'sst':round(21+0.08*i+0.05*j,2),'ck':0.3,
                        'd':[{'date':d,'w':8+(i+j)%4,'v':round(0.3+0.05*((i+j)%5),2),'g':12} for d in ds]})
    route.fulfill(json={'sp':3,'r':15,'chlDay':ds[0],'pts':pts})
TRIP_INIT="if(!sessionStorage.__tr){sessionStorage.__tr=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-prev',start:Date.now()-55*60000,due:Date.now()+3*3600000,route:'Λεμεσός',last:{lat:34.66,lon:33.03,t:Date.now()}}));}"
SC={'gear-row':('#profile',"()=>{ const h=[...document.querySelectorAll('.listh')].find(x=>/Εξοπλισμός και συσκευές|Gear and devices/.test(x.textContent)); if(h) h.scrollIntoView({block:'start'}); }",1200),
    'rodkey-sheet':('#profile',"()=>{ AK.rodKey.sheet(); setTimeout(()=>AK.rodKey.press(),500); }",2200),
    'tackle-lure-f':('#tackle',"()=>{ document.querySelector('[aria-label=\"Νέο κομμάτι\"],[aria-label=\"New item\"]').click(); setTimeout(()=>{ document.querySelector('.sheet.on .tkpk[data-v=\"lure\"]').click(); setTimeout(()=>{ document.querySelector('.sheet.on .tkchips .chip[data-f=\"3\"]').click(); document.querySelector('.sheet.on .tkgrp').scrollIntoView({block:'start'}); },700); },600); }",3000),
    'tackle-lure':('#tackle',"()=>{ document.querySelector('[aria-label=\"Νέο κομμάτι\"],[aria-label=\"New item\"]').click(); setTimeout(()=>{ const t=document.querySelector('.sheet.on .tkpk[data-v=\"lure\"]'); if(t) t.click(); setTimeout(()=>{ const g=document.querySelector('.sheet.on .tkgrp'); if(g) g.scrollIntoView({block:'start'}); },700); },600); }",3000),
    'fc-why':('#forecast',"()=>AK.fcDetails('why')",2500),
    'fc-species':('#forecast',"()=>{ const b=[...document.querySelectorAll('button')].find(x=>/^(Είδη|Species)$/.test(x.textContent.trim())); b&&b.click(); }",2500),
    'fc-charts':('#forecast',"()=>AK.fcDetails('charts')",2500),
    'fc-hours':('#forecast',"()=>AK.fcDetails('hours')",2500),
    'fc-sun':('#forecast',"()=>AK.fcDetails('sun')",2500),
    'fc-coast':('#forecast',"()=>AK.fcDetails('coast')",2500),
    'fc-sea':('#forecast',"()=>AK.fcDetails('sea')",3000),
    'fc-spot':('#forecast',"()=>AK.fcDetails('spot')",3000),
    'fc-wx':('#forecast',"()=>AK.fcDetails('wx')",3000),
    'fc-moon':('#forecast',"()=>AK.fcDetails('moon')",2500),
    'fc-an-moved':('#forecast',"()=>{ const b=document.querySelector('.fca .fcadet'); b&&b.click(); }",3000),
    'fc-an-menu':('#forecast',"async()=>{ AK.fcDetails('why'); await new Promise(z=>setTimeout(z,1200)); document.querySelector('.fcanday').click(); }",1500),
    'fc-an-sun2':('#forecast',"async()=>{ AK.fcDetails('sun'); await new Promise(z=>setTimeout(z,1200)); document.querySelectorAll('.fcanarr')[1].click(); }",2000),
    'forecast':('#forecast',None,4500),'forecast-day2':('#forecast',"()=>document.querySelectorAll('.dstrip .dtile:not(.past)')[1].click()",1500),
    'map':('#map',None,5000),'bestspots':('#map',"()=>AK.bestSpots.go(34.67,33.04)",9000),'trip-start':('#map',"()=>AK.tripStart&&AK.tripStart()",2500),
    'trip':('#map',None,5000),'fishmode':('#map',"()=>AK.bigTrip&&AK.bigTrip.open()",1200),'trip-end':('#map',"()=>{ const b=[...document.querySelectorAll('button')].find(x=>/Τέλος εξόδου|End trip/.test(x.textContent)); b&&b.click(); }",2000),'import':('#profile',"()=>AK.importSheet&&AK.importSheet()",2500),'sounder':('#profile',"()=>AK.sounder&&AK.sounder.sheet()",2000),'acct':('#profile',"()=>{ const b=[...document.querySelectorAll('main .seg button,main [role=tab]')].find(x=>/Λογαριασμός|Account/.test(x.textContent)); b&&b.click(); }",1500),'backup':('#profile',"()=>{ const t=[...document.querySelectorAll('main .seg button,main [role=tab]')].find(x=>/Λογαριασμός|Account/.test(x.textContent)); t&&t.click(); setTimeout(()=>{ const r=[...document.querySelectorAll('main button,main .row,main a')].find(x=>/Αντίγραφο ασφαλείας|Backup/.test(x.textContent)); r&&r.click(); },900); }",2500),'gpx':('#profile',"()=>{ const t=[...document.querySelectorAll('main .seg button,main [role=tab]')].find(x=>/Λογαριασμός|Account/.test(x.textContent)); t&&t.click(); setTimeout(()=>{ const r=[...document.querySelectorAll('main button,main .row,main a')].find(x=>/Εξαγωγή σε GPX|Export to GPX/.test(x.textContent)); r&&r.click(); },900); }",2500),'csv':('#profile',"()=>{ const t=[...document.querySelectorAll('main .seg button,main [role=tab]')].find(x=>/Λογαριασμός|Account/.test(x.textContent)); t&&t.click(); setTimeout(()=>{ const r=[...document.querySelectorAll('main button,main .row,main a')].find(x=>/Εξαγωγή σε Excel|Export to Excel/.test(x.textContent)); r&&r.click(); },900); }",2500),'check':('#profile',"()=>{ const t=[...document.querySelectorAll('main .seg button,main [role=tab]')].find(x=>/Λογαριασμός|Account/.test(x.textContent)); t&&t.click(); setTimeout(()=>{ const r=[...document.querySelectorAll('main button,main .row,main a')].find(x=>/Έλεγχος και συμπλήρωση|Check and fill/.test(x.textContent)); r&&r.click(); },900); }",2500),'bspill':('#map',"()=>{ AK.bestSpots.go(34.67,33.04); setTimeout(()=>AK.closeSheet(),8000); }",9500),'catch':('#map',"()=>{location.hash='#new'}",2500),'log':('#log',None,3500)}
with sync_playwright() as p:
    b=p.chromium.launch()
    for name in A.scenes.split(','):
        h,js,ms=SC[name] if name in SC else ('#'+name,None,2500)   # οποιαδήποτε σελίδα: π.χ. profile, alerts, guide
        c=b.new_context(viewport={'width':A.vw,'height':A.vh},device_scale_factor=2,service_workers='block',color_scheme='dark' if A.theme=='dark' else 'light',timezone_id='Asia/Nicosia',has_touch=True)
        if A.hour is not None:
            import datetime as _d; c.clock.install(time=_d.datetime.now(_d.timezone(_d.timedelta(hours=2))).replace(hour=A.hour,minute=10,second=0,microsecond=0))
        c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':34.67,'longitude':33.04})
        c.add_init_script(init)
        if name in ('trip','fishmode','trip-end'): c.add_init_script(TRIP_INIT)
        c.route('**/*open-meteo.com/**',respond); c.route('**/functions/v1/water-clarity**',scan)
        c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u and 'water-clarity' not in u, lambda r: r.abort())
        pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        pg.goto(BASE+'/v4/'+h); pg.wait_for_timeout(3500)
        if js: pg.evaluate(js); pg.wait_for_timeout(ms)
        f=os.path.join(A.out,'%s-%s-%s.png'%(name,A.lang,A.theme)); pg.screenshot(path=f,full_page=A.full); print(f,'errs',errs)
        if A.probe: print(pg.evaluate(A.probe)); c.close()
    b.close()
