"""Alkyon · μέτρηση απόδοσης (§22, βάση: claude/alkyon-perf-a1.py της 25/11).
Headless Chromium, κινητό 390×844, CPU ×4, gzip όπως το Cloudflare, ψεύτικο open-meteo (tests/fakeom), τα υπόλοιπα εξωτερικά μπλοκαρισμένα.
Προφίλ:
  app  = όπως οι εφαρμογές Play/App Store: τα αρχεία είναι μέσα στη συσκευή (χωρίς καθυστέρηση δικτύου), CPU ×4
  web  = πρώτη επίσκεψη web, Lighthouse mobile (RTT 150 ms, 1,6 Mbps)
  pan  = χάρτης: χρόνος καρέ όταν σέρνεις/ζουμάρεις, με τις στρώσεις ανοιχτές
Χρήση: python3 tests/perf.py [app|web|pan|all] [επαναλήψεις]   — μόνο τοπικά, ΔΕΝ τρέχει στο CI."""
import sys, os, json, gzip, io, socket, threading, http.server, functools, statistics, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
MODE = sys.argv[1] if len(sys.argv) > 1 else 'all'; RUNS = int(sys.argv[2]) if len(sys.argv) > 2 else 3
from fakeom import respond
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache'); super().end_headers()
    def send_head(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path): path = os.path.join(path, 'index.html')
        if os.path.isfile(path) and path.endswith(('.js', '.css', '.html', '.json', '.svg', '.geojson', '.webmanifest', '.bin')) and 'gzip' in self.headers.get('Accept-Encoding', ''):
            raw = open(path, 'rb').read(); z = gzip.compress(raw, 6)
            self.send_response(200); self.send_header('Content-Type', self.guess_type(path)); self.send_header('Content-Encoding', 'gzip')
            self.send_header('Content-Length', str(len(z))); self.end_headers(); return io.BytesIO(z)
        return super().send_head()
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = 'http://127.0.0.1:%d' % port

INIT = ("if(!sessionStorage.__t){sessionStorage.__t=1;localStorage.clear();localStorage.setItem('alkyon-lang','el');localStorage.setItem('alkyon-onboard','1');"
        "localStorage.setItem('alkyon-contrib-asked','1');localStorage.setItem('alkyon-askfp','0');localStorage.setItem('alkyon-fprof-done','1');localStorage.setItem('alkyon-fprof','boat');"
        "localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-news',JSON.stringify(window.ALKYON_VERSION||'9.9.9'));"
        "localStorage.setItem('alkyon-bites',JSON.stringify(Array.from({length:400},(_,i)=>({id:'p'+i,date:'2026-'+String(1+i%11).padStart(2,'0')+'-'+String(1+i%27).padStart(2,'0'),time:'07:00',species:['Λαβράκι','Σαργός','Καλαμάρι','Συναγρίδα'][i%4],kg:0.5+(i%7)/5,lat:34.6+(i%37)*0.02,lon:32.3+((i*7)%41)*0.025,_u:1}))));}"
        "window.__lt=0;window.__ltn=0;try{new PerformanceObserver(l=>{for(const e of l.getEntries()){window.__lt+=Math.max(0,e.duration-50);window.__ltn++;}}).observe({type:'longtask',buffered:true});}catch(e){}")
PROBE = """()=>{const m=document.getElementById('main'); return {n:m?m.querySelectorAll('*').length:0, lz:!!(m&&m.querySelector('.lzload')),
  leaf:!!document.querySelector('.leaflet-container .leaflet-pane'), hash:location.hash}}"""

def ctx(b, mapcfg=None):
    c = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block', device_scale_factor=3, is_mobile=True, has_touch=True)
    c.grant_permissions(['geolocation']); c.set_geolocation({'latitude': 34.75, 'longitude': 32.45})
    c.add_init_script(INIT)
    if mapcfg is not None: c.add_init_script("if(!sessionStorage.__m){sessionStorage.__m=1;localStorage.setItem('alkyon-v4-map',%s);}" % json.dumps(json.dumps(mapcfg)))
    c.route('**/*open-meteo.com/**', respond)
    c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    return c

def start(b, route, net, mapcfg=None):
    c = ctx(b, mapcfg); pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:120]))
    cdp = c.new_cdp_session(pg); cdp.send('Network.enable'); cdp.send('Network.setCacheDisabled', {'cacheDisabled': True})
    if net: cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 150, 'downloadThroughput': 1.6e6 / 8, 'uploadThroughput': 750e3 / 8})
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    t0 = time.time(); pg.goto(BASE + '/v4/' + route, wait_until='commit'); ready = None; mapr = None
    while time.time() - t0 < 40:
        st = pg.evaluate(PROBE); el = time.time() - t0
        if mapr is None and st['leaf']: mapr = el
        if ready is None and st['n'] > 15 and not st['lz']: ready = el
        if ready is not None and (route != '' or mapr is not None): break
        pg.wait_for_timeout(50)
    pg.wait_for_timeout(2500)
    nav = pg.evaluate("""()=>{const n=performance.getEntriesByType('navigation')[0]; const r=performance.getEntriesByType('resource');
      const js=r.filter(x=>/\\.js(\\?|$)/.test(x.name)); const fcp=(performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime;
      return {dcl:Math.round(n.domContentLoadedEventEnd), fcp:Math.round(fcp||0), njs:js.length, jsKBgz:Math.round(js.reduce((a,x)=>a+(x.transferSize||0),0)/1024),
        longTasksMs:Math.round(window.__lt), heapMB:Math.round(((performance.memory||{}).usedJSHeapSize||0)/1048576)}}""")
    nav['ready'] = round(ready, 2) if ready else None; nav['map'] = round(mapr, 2) if mapr else None; nav['errs'] = len(errs)
    return c, pg, cdp, nav

def med(xs):
    xs = [x for x in xs if x is not None]; return round(statistics.median(xs), 2) if xs else None

PAN = """async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)); const m=AlkyonCore.map(); if(!m) return {err:'no map'}; await W(2500);
  const fr=[]; let last=performance.now(), run=true; (function tick(t){ fr.push(t-last); last=t; if(run) requestAnimationFrame(tick); })(performance.now());
  const t0=performance.now(); m.setView([34.75,32.45],10,{animate:false}); await W(300);
  for(let i=0;i<24;i++){ m.panBy([i%2?-60:60,i%3?40:-40],{animate:false}); await W(60); }
  for(const z of [11,12,11,10,9,10]){ m.setZoom(z,{animate:false}); await W(250); }
  run=false; const f=fr.slice(2).sort((a,b)=>a-b), p=q=>Math.round(f[Math.floor(q*(f.length-1))]);
  return {frames:f.length, p50:p(.5), p95:p(.95), max:Math.round(f[f.length-1]), jank:f.filter(x=>x>50).length, ms:Math.round(performance.now()-t0),
    markers:document.querySelectorAll('.leaflet-marker-icon').length, paths:document.querySelectorAll('.leaflet-overlay-pane path').length}; }"""

out = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    cases = []
    if MODE in ('app', 'all'): cases += [('app · Χάρτης (εκκίνηση)', '', False), ('app · Πρόγνωση', '#forecast', False), ('app · Ημερολόγιο', '#log', False)]
    if MODE in ('web', 'all'): cases += [('web · Χάρτης (πρώτη επίσκεψη)', '', True)]
    for name, route, net in cases:
        rs = []
        for _ in range(RUNS):
            c, pg, cdp, nav = start(b, route, net); rs.append(nav); c.close()
        out[name] = {k: med([r[k] for r in rs]) for k in rs[0]}; out[name]['runs'] = [r['ready'] for r in rs]
        print(name, json.dumps(out[name], ensure_ascii=False), flush=True)
    if MODE in ('pan', 'all'):
        for label, layers in [('pan · χωρίς σημάδια', {'fish': False, 'lost': False, 'spots': False, 'sea': False, 'zones': False}), ('pan · προεπιλογή (400 ψάρια)', {}), ('pan · + βυθός, MPA, άνεμος', {'depth': True, 'mpa': True, 'wind': True})]:
            rs = []
            for _ in range(RUNS):
                c, pg, cdp, nav = start(b, '', False, layers)
                try: rs.append(pg.evaluate(PAN))
                except Exception as e: rs.append({'err': str(e)[:160]})
                c.close()
            out[label] = rs[0] if 'err' in rs[0] else {k: med([r.get(k) for r in rs]) for k in rs[0]}
            print(label, json.dumps(out[label], ensure_ascii=False), flush=True)
    b.close()
print(json.dumps(out, ensure_ascii=False))
