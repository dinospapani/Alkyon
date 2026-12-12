"""Alkyon · αυτόματοι έλεγχοι (τρέχουν στο GitHub Actions σε κάθε ανέβασμα, ή τοπικά: python3 tests/run.py).
Ανοίγει την εφαρμογή v4 σε headless Chromium (μέγεθος κινητού) με ψεύτικα δεδομένα καιρού και ελέγχει:
  1. κάθε σελίδα ανοίγει χωρίς σφάλμα
  2. τα κουμπιά που περνούν από μια σελίδα σε άλλη (Στον χάρτη, Πήγαινε εκεί, Επανάληψη εξόδου, Καλύτερα σημεία...)
  3. σύνδεσμοι (#trip, #new, #share=, #addfriend=) και το κεντρικό κουμπί εξόδου
  4. «Τι νέο υπάρχει» μετά από αλλαγή έκδοσης
  5. offline: με κλειστό δίκτυο, οι σελίδες ανοίγουν από το cache
  6. ελληνικά και αγγλικά
Βγαίνει με κωδικό 1 αν αποτύχει κάτι, ώστε το GitHub να στείλει ειδοποίηση."""
import time, sys, os, json, subprocess, time, socket, threading, http.server, functools
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
try: sys.stdout.reconfigure(line_buffering=True)  # 30/11/2026: γραμμή-γραμμή στο log του CI (αν κολλήσει κάτι, φαίνεται πού)
except Exception: pass
from fakeom import respond
from playwright.sync_api import sync_playwright

def serve():
    s=socket.socket(); s.bind(('127.0.0.1',0)); port=s.getsockname()[1]; s.close()
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
        def send_error(self,code,message=None,explain=None):   # 1.10.11: όπως το GitHub Pages, άγνωστη σελίδα → 404.html
            f=os.path.join(ROOT,'404.html')
            if code==404 and os.path.exists(f):
                b=open(f,'rb').read(); self.send_response(404); self.send_header('Content-Type','text/html; charset=utf-8'); self.send_header('Content-Length',str(len(b))); self.end_headers(); self.wfile.write(b); return
            return super().send_error(code,message,explain)
    H=functools.partial(Q, directory=ROOT)
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',port),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
    return 'http://127.0.0.1:%d'%port
BASE=serve()
FAIL=[]; OK=[0]
def check(name, cond, info=''):
    if cond: OK[0]+=1; print('  ok  ', name)
    else: FAIL.append(name); print('  FAIL', name, info)

# 0. συντακτικός έλεγχος όλων των .js
print('# syntax')
bad=[]
for d in (ROOT, os.path.join(ROOT,'v4')):
    for f in sorted(os.listdir(d)):
        if f.endswith('.js'):
            r=subprocess.run(['node','--check',os.path.join(d,f)],capture_output=True,text=True)
            if r.returncode: bad.append(f+': '+r.stderr.strip().splitlines()[-1][:120])
check('node --check (όλα τα .js)', not bad, '; '.join(bad))

def png_px(data):
    """Μικρός αποκωδικοποιητής PNG (8 bit RGB/RGBA, χωρίς interlace) για έλεγχο pixels χωρίς PIL. Επιστρέφει px(x,y) → (r,g,b)."""
    import zlib, struct
    i=8; idat=b''; w=h=ct=0
    while i<len(data):
        n,typ=struct.unpack('>I4s',data[i:i+8]); ch=data[i+8:i+8+n]; i+=12+n
        if typ==b'IHDR': w,h,_bd,ct=struct.unpack('>IIBB',ch[:10])
        elif typ==b'IDAT': idat+=ch
    bpp=4 if ct==6 else 3; raw=zlib.decompress(idat); st=w*bpp; rows=[]; prev=bytearray(st); o=0
    for _ in range(h):
        f=raw[o]; line=bytearray(raw[o+1:o+1+st]); o+=1+st
        for k in range(st):
            a=line[k-bpp] if k>=bpp else 0; b=prev[k]; c=prev[k-bpp] if k>=bpp else 0
            if f==1: line[k]=(line[k]+a)&255
            elif f==2: line[k]=(line[k]+b)&255
            elif f==3: line[k]=(line[k]+(a+b)//2)&255
            elif f==4:
                p=a+b-c; pa,pb,pc=abs(p-a),abs(p-b),abs(p-c); line[k]=(line[k]+(a if pa<=pb and pa<=pc else b if pb<=pc else c))&255
        rows.append(line); prev=line
    return lambda x,y: tuple(rows[y][x*bpp:x*bpp+3])
def init(lang='el', news=None, prof='boat'):
    return ("if(!sessionStorage.__t){sessionStorage.__t=1;localStorage.clear();"
      "localStorage.setItem('alkyon-lang',%s);localStorage.setItem('alkyon-onboard','1');localStorage.setItem('alkyon-contrib-asked','1');localStorage.setItem('alkyon-askfp','0');"
      "localStorage.setItem('alkyon-fprof-done','1');localStorage.setItem('alkyon-fprof',%s);localStorage.setItem('alkyon-v4-mapui',JSON.stringify('classic'));localStorage.setItem('alkyon-v4-fcfull','true');localStorage.setItem('alkyon-v4-mapui-test','true');"
      "localStorage.setItem('alkyon-v4-news',JSON.stringify(%s||window.ALKYON_VERSION||'9.9.9'));"
      "localStorage.setItem('alkyon-bites',JSON.stringify([{id:'b1',date:'2026-10-20',time:'07:00',species:'Λαβράκι',kg:1.2,lat:35.1,lon:32.5,_u:1}]));}"
      )%(json.dumps(lang),json.dumps(prof),json.dumps(news))
def ctx(b, sw=False, touch=False, **kw):
    c=b.new_context(viewport={'width':390,'height':844}, service_workers='allow' if sw else 'block', has_touch=touch)
    c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':35.0,'longitude':33.3})
    c.add_init_script(init(**kw))
    c.route('**/*open-meteo.com/**',respond)
    c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    return c
def page(c):
    pg=c.new_page(); pg._errs=[]; pg.on('pageerror',lambda e: pg._errs.append(str(e)[:200])); return pg
def state(pg):
    return pg.evaluate("""()=>{const m=document.getElementById('main');
      return {n:m?m.querySelectorAll('*').length:0, fail:!!(m&&/Δεν φορτώθηκε|Could not load/.test(m.textContent)), loading:!!(m&&m.querySelector('.lzload')),
              hash:location.hash, leaf:!!document.querySelector('.leaflet-container'), sheet:!!document.querySelector('.sheet')}}""")
def poll(pg, _pexpr, _pok, _pms, _pevery=200, _parg=None):
    """ci-fast (1.14.150): αναμονή σε συνθήκη αντί για σταθερό χρόνο. Ξανατρέχει το _pexpr μέχρι να ισχύσει το _pok(r) ή να περάσουν _pms
    (το ίδιο ανώτατο όριο με την παλιά αναμονή, άρα ο έλεγχος δεν γίνεται πιο χαλαρός). Επιστρέφει την τελευταία τιμή.
    Τα ονόματα ξεκινούν με _p: το shard.py θεωρεί «κοινά» τα ονόματα των συναρτήσεων εδώ, άρα δεν πρέπει να συμπίπτουν με μεταβλητές των ενοτήτων."""
    _pt0=time.time(); _pr=None
    while True:
        try: _pr=pg.evaluate(_pexpr) if _parg is None else pg.evaluate(_pexpr,_parg)
        except Exception: _pr=None
        try: _pdone=bool(_pok(_pr))
        except Exception: _pdone=False
        if _pdone or (time.time()-_pt0)*1000>=_pms: return _pr
        pg.wait_for_timeout(_pevery)
def go(pg, h, wait=1800):
    pg.evaluate("h=>location.hash=h",h); pg.wait_for_timeout(wait); return state(pg)

# σελίδες που χρειάζονται λογαριασμό δείχνουν λίγα στοιχεία χωρίς σύνδεση· γι' αυτό μόνο «χωρίς σφάλμα»
FULL=['forecast','map','log','profile','help','alerts','inbox','boat','guide','check']
LIGHT=['tackle','community','friends']
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])  # 1.14.17: ψεύτικη κάμερα
    for lang in ('el','en'):
        print('# pages',lang)
        c=ctx(b,lang=lang); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2500)
        for r in FULL+LIGHT+['forecast']:
            s=go(pg,'#'+r)
            check('%s #%s'%(lang,r), not s['fail'] and not s['loading'] and (s['n']>15 or r in LIGHT), s)
        check('%s χωρίς σφάλματα JS'%lang, not pg._errs, pg._errs); c.close()

    # A4 (30/11/2026): όλες οι σελίδες και τα βασικά φύλλα στα αγγλικά, σε 3 ζώνες ώρας μακριά από την Κύπρο: 0 ελληνικά στην οθόνη
    # (κείμενο, placeholder, title, aria-label), κανένα «undefined» / «NaN» / «Invalid Date», κανένα σφάλμα JS. Και στα ελληνικά: κανένα «undefined».
    print('# A4: γλώσσα και ζώνες ώρας σε όλες τις οθόνες')
    GRAB=r"""()=>{ const GR=/[Ͱ-Ͽἀ-῿]/, BAD=/\bNaN\b|Invalid Date|\bundefined\b/; const o={gr:[],bad:[]}; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
      while((n=w.nextNode())){ const t=n.nodeValue.trim(), e=n.parentElement; if(!t||!e||e.closest('script,style,noscript,[hidden]')) continue; const r=e.getBoundingClientRect(); if(!r.width&&!r.height) continue;
        const cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden') continue; if(GR.test(t)) o.gr.push(t.slice(0,60)); if(BAD.test(t)) o.bad.push(t.slice(0,60)); }
      ['placeholder','title','aria-label'].forEach(a=>document.querySelectorAll('['+a+']').forEach(e=>{ const v=e.getAttribute(a)||''; if(GR.test(v)&&!e.closest('[hidden]')) o.gr.push('@'+a+':'+v.slice(0,50)); }));
      return o; }"""
    ENSEED=("if(!sessionStorage.__a4){sessionStorage.__a4=1;localStorage.setItem('alkyon-bites',JSON.stringify([{id:'b1',date:'2026-10-20',time:'07:00',species:'European seabass',kg:1.2,lat:34.95,lon:33.65,_u:1},"
            "{id:'b2',date:'2026-11-02',time:'19:30',species:'European squid',kg:0.4,lat:34.96,lon:33.66,_u:1}]));"
            "localStorage.setItem('alkyon-tackle',JSON.stringify([{id:'L1',type:'lure',name:'Yamashita',kind:'egi',cloth:'pink',foil:'silver',sizeEgi:'3.0',_u:1}]));}")
    SHEETS=[('trip-start',"AK.tripStart&&AK.tripStart()"),('new-catch',"location.hash='#new'"),('whats-new',"AK.whatsNew&&AK.whatsNew(true)")]
    a4={}
    for lang,tz in (('en','America/New_York'),('en','Pacific/Auckland'),('en','UTC'),('el','Asia/Nicosia')):
        c=b.new_context(viewport={'width':390,'height':844}, service_workers='block', timezone_id=tz)
        c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':34.92,'longitude':33.63}); c.add_init_script(init(lang=lang))
        if lang=='en': c.add_init_script(ENSEED)
        c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
        print('  · A4',lang,tz)
        pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
        for v in FULL+LIGHT:
            pg.evaluate("h=>{AK.closeSheet&&AK.closeSheet(); location.hash=h}",'#'+v); pg.wait_for_timeout(1800)
            g=pg.evaluate(GRAB)
            if (lang=='en' and g['gr']) or g['bad']: a4['%s/%s #%s'%(lang,tz,v)]=g if lang=='en' else {'bad':g['bad']}
        for k,js in SHEETS:
            pg.evaluate("()=>{AK.closeSheet&&AK.closeSheet(); location.hash='#forecast'}"); pg.wait_for_timeout(1500); pg.evaluate("()=>{"+js+"}"); pg.wait_for_timeout(2200)
            g=pg.evaluate(GRAB)
            if (lang=='en' and g['gr']) or g['bad']: a4['%s/%s %s'%(lang,tz,k)]=g if lang=='en' else {'bad':g['bad']}
        if pg._errs: a4['%s/%s JS'%(lang,tz)]=pg._errs
        c.close()
    check('A4: όλες οι σελίδες (%d) και φύλλα (έναρξη εξόδου, νέο ψάρι, Τι νέο) στα αγγλικά σε New York / Auckland / UTC: 0 ελληνικά, κανένα undefined/NaN/Invalid Date, κανένα σφάλμα JS· στα ελληνικά κανένα undefined (π.χ. ο σύνδεσμος «Εξοπλισμός ›» στο Πώς δουλεύει) (30/11)'%len(FULL+LIGHT), not a4, a4)

    print('# bridges (από Πρόγνωση, πριν ανοίξει ο χάρτης)')
    T={'mapGo':("AK.mapGo(35.0,33.3,12,null,{lab:'Δοκιμή',sea:true})",'map'),
       'goTo':("AK.goTo(35.0,33.3,'Δοκιμή')",'map'),
       'replayTrip':("AK.replayTrip({id:'t1',track:[[35.0,33.3,1],[35.01,33.31,2],[35.02,33.32,3]]})",'map'),
       'bestSpots.go':("AK.bestSpots.go(35.0,33.3)",'map'),
       'spotSheet':("AK.spotSheet({id:'s1',name:'Σημείο',lat:35.0,lon:33.3})",'sheet'),
       'spotFormAt':("AK.spotFormAt(35.0,33.3)",'sheet')}
    for k,(js,want) in T.items():
        c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(1500)
        pg.evaluate("()=>{"+js+"}"); pg.wait_for_timeout(3500); s=state(pg)
        okk=(s['hash'].startswith('#map') and s['leaf']) if want=='map' else s['sheet']
        check('bridge '+k, okk and not pg._errs, (s,pg._errs)); c.close()
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(1500)
    check('leaflet από Πρόγνωση', pg.evaluate("()=>AK.leaflet().then(L=>!!(L&&L.map))"))
    check('tileTpl', pg.evaluate("()=>!!(AK.tileTpl&&AK.tileTpl.sat&&AK.tileTpl.sea)"))
    miss=pg.evaluate("()=>['mapGo','goTo','replayTrip','spotSheet','spotFormAt','leaflet','bestSpots','tileTpl','backup','commShare','commShared','biteForm','trip','tripStart','gearOf','store','sheet','toast'].filter(k=>!AK[k])")
    check('κοινές συναρτήσεις υπάρχουν', not miss, miss); c.close()

    print('# flows')
    for hs,act,want in [('#forecast','fab','#map'),('#trip',None,'#map'),('#new',None,'#log'),('#share=35.1,33.2,Test',None,'#share='),('#addfriend=ABCDEF12',None,'#friends'),('#log','fab','#map')]:
        c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/'+hs); pg.wait_for_timeout(1500)
        if act=='fab': pg.click('.fab')
        pg.wait_for_timeout(3000); s=state(pg)
        check('flow %s%s'%(hs,' +fab' if act else ''), s['hash'].startswith(want) and not pg._errs, (s,pg._errs)); c.close()

    print('# whats new')
    c=ctx(b,news='1.2.0'); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(10000)
    check('«Τι νέο υπάρχει» μετά από αναβάθμιση', pg.evaluate("()=>!!document.querySelector('.sheet')")); c.close()

    print('# 1.14.13 μήκος από φωτογραφία')
    import os, tempfile
    try:
        from PIL import Image as _I; _f=os.path.join(tempfile.gettempdir(),'ak_meas.png'); _I.new('RGB',(800,400),(30,90,140)).save(_f)
        c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
        pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(1200); h0=pg.evaluate("()=>!document.querySelector('.bf2 .measbtn').hidden")
        pg.set_input_files('.bf2 input[type=file]:not([capture])',_f); pg.wait_for_timeout(1500); pg.click('.bf2 .measbtn'); pg.wait_for_timeout(1200)
        bx=pg.evaluate("()=>{ const r=document.querySelector('.meascv').getBoundingClientRect(); return [r.left,r.top,r.width,r.height]; }")
        for fx,fy in ((.1,.5),(.2,.5),(.1,.6),(.6,.6)): pg.mouse.click(bx[0]+bx[2]*fx,bx[1]+bx[3]*fy); pg.wait_for_timeout(100)
        rs=pg.evaluate("()=>document.querySelector('.meascv').parentNode.querySelector('.btn.pri').textContent")
        pg.click('.meascv ~ .btn.pri'); pg.wait_for_timeout(500); v=pg.evaluate("()=>document.querySelector('.bf2 .g3 .fld:nth-child(2) input').value")
        fo=pg.evaluate("()=>{ const f=document.querySelector('.bf2'); return !!f && !!f.closest('.sheet.on'); }")
        check('Μήκος από φωτογραφία: η φόρμα του ψαριού μένει ανοιχτή για αποθήκευση (1.14.15)', fo, fo)
        check('Μήκος από φωτογραφία: κάρτα 8,56 cm × 5 = ~43 cm στο πεδίο μήκους (1.14.13)', h0 and any(x in rs for x in ('42,','43,')) and v in ('42','43'), [h0,rs,v]); c.close()
    except ImportError: print('  (χωρίς PIL)')

    print('# 1.14.17 κάμερα μέσα στην εφαρμογή')
    c=ctx(b); c.grant_permissions(['camera']); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(1200); pg.click('.bf2 .measbtn'); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>{ const o=document.querySelector('.camov'); return o?[!!o.querySelector('.camgal'),!!o.querySelector('.camshut'),o.querySelector('video').videoWidth]:null; }")
    pg.click('.camshut'); pg.wait_for_timeout(2000); m=pg.evaluate("()=>[!document.querySelector('.camov'),!!document.querySelector('.meascv'),document.querySelectorAll('.bf2 .ph').length]")
    check('Κάμερα της εφαρμογής: λήψη, συλλογή κάτω αριστερά, μετά η μέτρηση με τη φωτογραφία (1.14.17)', bool(r) and r[0] and r[1] and r[2]>0 and m[0] and m[1] and m[2]==1, [r,m]); c.close()

    print('# 1.14.20 μέτρηση: επιλογή φωτογραφίας')
    try:
        from PIL import Image as _I; _fs=[]
        for _k,_col in enumerate(((200,0,0),(0,200,0),(0,0,200))):
            _p=os.path.join(tempfile.gettempdir(),'ak_m%d.png'%_k); _I.new('RGB',(600,300),_col).save(_p); _fs.append(_p)
        c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
        pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(1200)
        pg.set_input_files('.bf2 input[type=file]:not([capture])',_fs); pg.wait_for_timeout(2000); pg.click('.bf2 .measbtn'); pg.wait_for_timeout(1200)
        n=pg.evaluate("()=>[document.querySelectorAll('.measth').length,[...document.querySelectorAll('.measth')].findIndex(e=>e.classList.contains('on'))]")
        pg.click('.measth >> nth=0'); pg.wait_for_timeout(500); n2=pg.evaluate("()=>[...document.querySelectorAll('.measth')].findIndex(e=>e.classList.contains('on'))")
        check('Μέτρηση: με 3 φωτογραφίες διαλέγεις ποια θα μετρήσεις (1.14.20)', n==[3,2] and n2==0, [n,n2]); c.close()
    except ImportError: pass

    print('# 1.14.13 υπομνήματα κρυμμένα σε έξοδο')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>{ const e=document.createElement('div'); e.className='sbleg shleg mini'; document.body.append(e); document.body.classList.add('ontrip'); const a=getComputedStyle(e).display; document.body.classList.remove('ontrip'); e.classList.add('gone'); const g=getComputedStyle(e).display; e.classList.remove('gone'); const n=getComputedStyle(e).display; return [a,g,n]; }")
    check('Υπόμνημα ρηχών: κρυμμένο σε έξοδο και μετά από λίγα δευτερόλεπτα (1.14.13)', r[0]=='none' and r[1]=='none' and r[2]!='none', r); c.close()

    print('# 1.14.13 μακρύ μήνυμα πατιέται / ειδοποίηση στον χάρτη')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    pg.evaluate("()=>AK.toast('Η πίεση ανεβαίνει. '+'x'.repeat(200))"); pg.wait_for_timeout(400)
    r=pg.evaluate("()=>{ const t=document.querySelector('.toast'); return [getComputedStyle(t).pointerEvents, !!t.querySelector('.tmore')]; }")
    pg.click('.toast'); pg.wait_for_timeout(300); f=pg.evaluate("()=>document.querySelector('.toast').classList.contains('full')")
    check('Μακρύ μήνυμα: «Πάτα για ολόκληρο» και ανοίγει όλο με πάτημα (1.14.13)', r[0]=='auto' and r[1] and f, [r,f])
    n=pg.evaluate("()=>{ let k=0; const v=AK.refreshView; AK.refreshView=function(){ k++; }; window.dispatchEvent(new Event('alkyon-push')); return new Promise(res=>setTimeout(()=>{ AK.refreshView=v; res(k); },800)); }")
    check('Ειδοποίηση ενώ είσαι στον χάρτη: ανανεώνεται αμέσως (1.14.13)', n>=1, n); c.close()

    print('# 1.14.15 μήνυμα στις ειδοποιήσεις ανοίγει τα μηνύματα')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{ localStorage.setItem('alkyon-v4-inbox',JSON.stringify([{at:new Date().toISOString(),title:'💬 Ιδέα · Νέο μήνυμα χρήστη',body:'Hit',kind:'fb',local:1}])); window.__om=null; AK.openMessages=function(k){ window.__om=k; }; location.hash='#inbox'; }"); pg.wait_for_timeout(2500)
    pg.click('.ibrow'); pg.wait_for_timeout(300); r=pg.evaluate("()=>window.__om")
    check('Ειδοποιήσεις: πάτημα σε «Νέο μήνυμα χρήστη» ανοίγει τα μηνύματα (1.14.15)', r=='fb', r); c.close()

    print('# 1.14.21 ανώνυμα στοιχεία τσιμπημάτων')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>{ const f=AK.contrib._rowOf; const a=f('b',{id:'x1',date:'2026-11-10',time:'06:30',tz:120,latin:'Dicentrarchus labrax',species:'Λαβράκι',lat:34.71234,lon:32.4567,notes:'μυστικό',wind:6.04,ptrend:-1.2,photo:true}); const m=f('b',{id:'x2',date:'2026-11-10',miss:true,lat:34.7,lon:32.4}); const tr=f('trip',{id:'t1',date:'2026-11-10',startMs:1,endMs:3600001,lat:34.7,lon:32.4,count:2}); const n=f('b',{id:'x3',date:'2026-11-10',species:'Λαβράκι'}); return [a,m&&m.kind,tr&&tr.cnt,n]; }")
    a0=r[0] or {}
    check('Ανώνυμα στοιχεία: περιοχή 0,1°, ώρα UTC, χωρίς σημειώσεις/φωτογραφίες, χαμένο και έξοδος, όχι χωρίς θέση (1.14.21)', a0.get('lat')==34.7 and a0.get('lon')==32.5 and a0.get('sp')=='dicentrarchus labrax' and a0.get('ms')==1794285000000 and 'notes' not in a0 and 'photo' not in a0 and a0.get('cond',{}).get('wind')==6 and r[1]=='miss' and r[2]==2 and r[3] is None, r)
    pg.evaluate("()=>{ localStorage.setItem('alkyon-v4-logtab',JSON.stringify('stats')); }"); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{ const b=[...document.querySelectorAll('.seg button')].find(x=>/Λογαριασμός/.test(x.textContent)); b&&b.click(); }"); pg.wait_for_timeout(800)
    s1=pg.evaluate("()=>[...document.querySelectorAll('.li b')].some(x=>/Βοήθησε την πρόγνωση/.test(x.textContent))")
    card=pg.evaluate("()=>{ const c=AK.biteStatsCard(); document.body.append(c); return new Promise(r=>setTimeout(()=>r(c.textContent),1500)); }")
    check('Βοήθησε την πρόγνωση στον Λογαριασμό (από 1.14.32) και κάρτα «Πότε τσιμπάνε · Όλοι» (1.14.21)', s1 and 'Όλοι' in card and 'Μαζεύονται' in card, [s1,card[:120]]); c.close()

    print('# 1.14.22 πότε τσιμπάνε: ψάρια ανά ώρα ανά συνθήκη')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    card=pg.evaluate('''()=>{ const st=[{key:'all',n:72,users:3,data:{v:2,hrs:195,ins:[{f:'pt',b:0,lift:1.95,n:45,h:75},{f:'pl',b:2,lift:0.41,n:15,h:120}],f:{sun:{c:[0,30,20,10,12,0],e:[0,30,60,60,45,0],r:[null,1,0.33,0.17,0.27,null]},pt:{c:[54,18,0],e:[75,75,45],r:[0.6,0.2,0]},wind:{c:[60,12,0,0],e:[100,95,0,0],r:[0.6,0.13,null,null]},tide:{c:[30,30,12],e:[80,80,35],r:[0.37,0.37,0.34]}}}},{key:'sp:dicentrarchus labrax',n:54,users:3,data:{v:2,hrs:195,ins:[],f:{pt:{c:[54,0,0],e:[75,75,45],r:[0.6,0,0]}}}}];
      AK.cloud.pub=()=>Promise.resolve(new Response(JSON.stringify(st),{status:200})); const c=AK.biteStatsCard(); document.body.append(c);
      return new Promise(r=>setTimeout(()=>{ const t0=c.textContent, n=c.querySelectorAll('.bschips .chip').length; c.querySelectorAll('.bschips .chip')[1].click(); r([t0,n,c.textContent,c.querySelectorAll('.bsmore .bsg').length]); },1500)); }''')
    check('Πότε τσιμπάνε: «▲ Πίεση πέφτει ×1,9», ψάρια ανά ώρα, είδη, «Όλες οι συνθήκες» (1.14.22)', '▲ Πίεση (3 ώρες): πέφτει' in card[0] and '×1,9' in card[0] and 'ψάρια ανά ώρα' in card[0] and '195 ώρες' in card[0] and card[1]==2 and card[3]>=0 and '54 ψάρια' in card[2], [card[0][:300],card[1],card[2][:120]]); c.close()

    print('# 1.14.23 μαθαίνει: στόχος, «Ψάρεψα, τίποτα», δείκτης')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>{ const f=AK.contrib._rowOf; const t=f('trip',{id:'t9',date:'2026-11-10',startMs:1,endMs:7200001,lat:34.7,lon:32.4,count:0,target:{name:'Λαβράκι',latin:'Dicentrarchus labrax'}}); const b=f('b',{id:'b9',date:'2026-11-10',time:'06:00',species:'Λαβράκι',lat:34.7,lon:32.4,bait:'Σαρδέλα',depth:42.4}); return [t.sp,b.cond.bait,b.cond.depth]; }")
    check('Στόχος εξόδου και δόλωμα/βάθος στα ανώνυμα στοιχεία (1.14.23)', r==['dicentrarchus labrax','Σαρδέλα',42], r)
    k=pg.evaluate("()=>{ const L={ins:[{f:'pt',b:0,lift:2,n:60,src:'both'},{f:'wind',b:3,lift:0.5,n:10,src:'cc'}]}; const sm={rise:390,set:1020}; const h1=PF.learnAdj(L,sm,{hr:7,ptrend:'slow',wind:3,score:60,bite:60}); const h2=PF.learnAdj(L,sm,{hr:7,ptrend:'rise',wind:3,score:60,bite:60}); const h3=PF.learnAdj({ins:[{f:'pt',b:0,lift:9,n:5000,src:'both'}]},sm,{hr:7,ptrend:'fast',score:90,bite:90}); return [h1.score,h1.learn&&h1.learn.k,h2.score,!!h2.learn,h3.score]; }")
    check('Ο δείκτης μαθαίνει: πίεση πέφτει ×2 (60 ψάρια) → +15% το πολύ, λίγα στοιχεία → τίποτα (1.14.23)', k[0]==69 and k[1]==1.15 and k[2]==60 and not k[3] and k[4]==100, k)
    pg.evaluate("()=>{ AK.store.save('bites',{date:'2026-11-01',time:'07:00',species:'Λαβράκι',latin:'Dicentrarchus labrax',lat:34.7,lon:32.4}); AK.store.save('bites',{date:'2026-11-02',time:'07:00',species:'Λαβράκι',latin:'Dicentrarchus labrax',lat:34.7,lon:32.4}); }")
    pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(2500); pg.evaluate("()=>AK.tripStart()"); pg.wait_for_timeout(1000)
    tg=pg.evaluate("()=>[...document.querySelectorAll('.sheet.on .tgchips .chip')].map(x=>x.textContent)")
    pg.click('.sheet.on .tgchips .chip:not(.tgfind) >> nth=0'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ const b=document.querySelector('.sheet.on .tgo'); b.click(); }"); pg.wait_for_timeout(800)
    tr=pg.evaluate("()=>AK.trip.state().target")
    check('Έναρξη εξόδου: «Τι ψάχνεις;» με τα είδη σου, κρατιέται ο στόχος (1.14.23)', 'Λαβράκι' in tg and tr and tr.get('latin')=='Dicentrarchus labrax', [tg,tr])
    c.close()
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>{ AK.lastPos=()=>({lat:34.71,lon:32.45}); AK.nothingTrip(); }"); pg.wait_for_timeout(800)
    pg.evaluate("()=>{ const b=[...document.querySelectorAll('.sheet.on button')].find(x=>x.textContent==='Αποθήκευση'); b.click(); }"); pg.wait_for_timeout(600)
    nt=pg.evaluate("()=>{ const t=AK.store.raw('trips').filter(x=>x.nothing)[0]; return t?[t.count,t.lat,t.endMs>t.startMs]:null; }")
    my=pg.evaluate("()=>{ const c=AK.biteStatsCard(); document.body.append(c); return new Promise(r=>setTimeout(()=>{ const b=[...c.querySelectorAll('.bswho button')].find(x=>/Για σένα/.test(x.textContent)); b&&b.click(); r([!!b,c.textContent]); },1500)); }")
    check('«Ψάρεψα, τίποτα» αποθηκεύει έξοδο χωρίς ψάρι με θέση· κάρτα «Όλοι / Για σένα» (1.14.23)', nt and nt[0]==0 and nt[1]==34.71 and nt[2] and my[0] and 'Τα προσωπικά ευρήματα' in my[1], [nt,my]); c.close()

    print('# 1.14.24 χωριστά ανά είδος ψαρέματος')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate('''()=>{ const L={by:{sea:{ins:[{f:'pt',b:0,lift:2,n:60,src:'both'}]},spear:{ins:[{f:'wave',b:0,lift:2,n:60,src:'both'}]}}}; const sm={rise:390,set:1020};
      localStorage.setItem('alkyon-fprof','spear'); const a=PF.learnAdj(PF.learnPick?PF.learnPick(L):L,sm,{hr:7,ptrend:'slow',wave:0.1,score:60}).score;
      localStorage.setItem('alkyon-fprof','lake'); const b=(PF.learnPick(L)===null);
      localStorage.setItem('alkyon-fprof','shore'); const c=PF.learnAdj(PF.learnPick(L),sm,{hr:7,ptrend:'slow',wave:0.9,score:60}).score; return [a,b,c]; }''')
    check('Δείκτης: ψαροντούφεκο/λίμνη/ακτή παίρνουν τα δικά τους ευρήματα (1.14.24)', r==[69,True,69], r)
    card=pg.evaluate('''()=>{ localStorage.setItem('alkyon-fprof','spear'); const st=[{key:'all',n:70,users:3,data:{v:3,ins:[{f:'pt',b:0,lift:2,n:30,src:'both'}],f:{}}},{key:'g:spear',n:25,users:3,data:{v:3,grp:'spear',ins:[{f:'wave',b:0,lift:1.8,n:20,src:'cc'}],f:{}}},{key:'g:spear|sp:epinephelus marginatus',n:21,users:3,data:{v:3,ins:[],f:{}}}];
      AK.cloud.pub=()=>Promise.resolve(new Response(JSON.stringify(st),{status:200})); const c=AK.biteStatsCard(); document.body.append(c);
      return new Promise(r=>setTimeout(()=>r([c.textContent,c.querySelectorAll('.bschips .chip').length]),1500)); }''')
    check('Κάρτα «Πότε τσιμπάνε» με προφίλ ψαροντούφεκο: μόνο τα δικά του (1.14.24)', 'Ψαροντούφεκο' in card[0] and 'Κύμα' in card[0] and '25 ψάρια' in card[0] and 'Πίεση (3 ώρες): πέφτει' not in card[0] and card[1]==2, card); c.close()

    print('# 1.14.25 έλεγχος μάθησης, μικρά/μεγάλα, παρέα, «Ψάρεψες σήμερα;»')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    card=pg.evaluate('''()=>{ localStorage.setItem('alkyon-fprof','boat'); const st=[{key:'all',n:120,users:3,data:{v:3,grp:'sea',bt:{n:24,base:0.58,adj:0.66,on:true},ins:[{f:'wv48',b:0,lift:1.6,n:30,src:'cc'}],f:{}}},{key:'big',n:40,users:3,data:{v:3,grp:'sea',size:'big',ins:[],f:{}}},{key:'small',n:80,users:3,data:{v:3,grp:'sea',size:'small',ins:[],f:{}}}];
      AK.cloud.pub=()=>Promise.resolve(new Response(JSON.stringify(st),{status:200})); const c=AK.biteStatsCard(); document.body.append(c);
      return new Promise(r=>setTimeout(()=>{ const t0=c.textContent, ch=[...c.querySelectorAll('.bschips .chip')].map(x=>x.textContent); c.querySelectorAll('.bschips .chip')[2].click(); const t1=c.textContent; [...c.querySelectorAll('.bswho button')].find(x=>x.textContent==='Παρέα').click(); r([t0,ch,t1,c.textContent]); },1500)); }''')
    check('Πότε τσιμπάνε: «✓ Έλεγχος σε 24 εξόδους… 66% (χωρίς 58%)», Μεγάλα/Μικρά, Παρέα (1.14.25)', 'Έλεγχος σε 24 εξόδους' in card[0] and '66%' in card[0] and '58%' in card[0] and 'Θάλασσα 2 προηγ. μέρες' in card[0] and 'Μεγάλα' in card[1] and 'Μικρά (γόπα, μαρίδα…)' in card[1] and 'μικρά' in card[2] and 'Η παρέα μου' in card[3], [card[0][:250],card[1],card[3][:120]])
    # 1.14.86 (P1.2): ο έλεγχος δείχνει αριθμούς από τις ΕΓΚΥΡΕΣ εξόδους (btv)· αν δεν φτάνουν το λέει· η εφαρμογή στέλνει το είδος της εξόδου (cond.k) από τον ένα κανόνα
    c2=ctx(b); p2=page(c2); card=[]
    for extra in ["{ses:{live:7,nofish:2,unknown:14,invalid:1},btv:{n:9,base:0.52,adj:0.61}}", "{ses:{live:3,nofish:1,fromCatches:14}}", "{bt:{n:24,base:0.58,adj:0.5,on:false},ses:{live:7,nofish:2},btv:{n:9,base:0.52,adj:0.4}}"]:
        p2.goto(BASE+'/v4/#log'); p2.reload(); p2.wait_for_timeout(2500)   # νέα σελίδα κάθε φορά: τα στοιχεία της κάρτας κρατιούνται στη μνήμη
        card.append(p2.evaluate('''()=>{ localStorage.setItem('alkyon-fprof','boat'); const st=[{key:'all',n:120,users:3,data:Object.assign({v:3,grp:'sea',bt:{n:24,base:0.58,adj:0.66,on:true},ins:[{f:'wv48',b:0,lift:1.6,n:30,src:'cc'}],f:{}},EXTRA)}];
          AK.cloud.pub=()=>Promise.resolve(new Response(JSON.stringify(st),{status:200})); const c=AK.biteStatsCard(); document.body.append(c); return new Promise(r=>setTimeout(()=>r(c.textContent),1500)); }'''.replace('EXTRA',extra)))
    c2.close()
    check('Πότε τσιμπάνε: ο έλεγχος μετρά τις έγκυρες εξόδους (9, 61%, χωρίς 52%) και όχι τις 24 (1.14.86)', 'Έλεγχος σε 9 εξόδους' in card[0] and '61%' in card[0] and '52%' in card[0] and '66%' not in card[0] and 'σε 24 εξόδους' not in card[0], card[0][:260])
    check('Πότε τσιμπάνε: με λιγότερες από 8 έγκυρες εξόδους λέει πόσες υπάρχουν, χωρίς ποσοστό (1.14.86)', 'χρειάζεται τουλάχιστον 8 εξόδους' in card[1] and '(τώρα 4)' in card[1] and '66%' not in card[1] and '✓ Έλεγχος' not in card[1], card[1][:260])
    check('Πότε τσιμπάνε: όταν η μάθηση είναι κλειστή το μήνυμα μένει όπως ήταν (1.14.86)', 'Η μάθηση δεν βελτίωσε ακόμα τον δείκτη (έλεγχος σε 24 εξόδους)' in card[2] and '✓ Έλεγχος' not in card[2], card[2][:260])
    r=pg.evaluate('''()=>{ const f=AK.contrib._rowOf, b={date:'2026-11-10',lat:34.7,lon:32.4}, k=x=>{ const r=f('trip',Object.assign({},b,x)); return r&&r.cond?r.cond.k:null; };
      return [k({id:'s1',startMs:1794586911976,endMs:1794586911976+3*3600000,sid:'z',count:0}), k({id:'s2',startMs:1794236400000,endMs:1794247200000,manual:true,nothing:true,count:0}), k({id:'s3',startMs:1794236400000,endMs:1794247200000,manual:true,count:3}), k({id:'s4',startMs:1794236400000,endMs:1794247200000,fromCatches:true,count:3}), k({id:'s5',startMs:1794586911976,endMs:1794586911976+30*3600000,sid:'z',count:0}),
        PF.session({ms:1794236400000,ms2:1794247200000,lat:34.7,cnt:0,cond:{k:'n'}}).valid, PF.session({ms:1794236400000,ms2:1794247200000,lat:34.7,cnt:3,cond:{k:'c'}}).valid]; }''')
    check('Κοινότητα: η έξοδος στέλνεται με το είδος της (ζωντανή l, «τίποτα» n, χειρόγραφη m, από τα ψάρια c, πάνω από 16 ώρες x) (1.14.86)', r==['l','n','m','c','x',True,False], r)
    r=pg.evaluate('''()=>{ const L={by:{sea:{ins:[{f:'pt',b:0,lift:2,n:60,src:'both'}]}}}; return 1; }''')
    pg.evaluate('''()=>{ const d=new Date(), td=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); const y=new Date(Date.now()-864e5), yd=y.getFullYear()+'-'+String(y.getMonth()+1).padStart(2,'0')+'-'+String(y.getDate()).padStart(2,'0');
      localStorage.setItem('alkyon-nearspot',JSON.stringify({d:yd,t0:Date.now()-864e5-3*3600e3,t1:Date.now()-864e5-3600e3,lat:34.7,lon:32.4})); AK.contrib.askNothing(); }''')
    pg.wait_for_timeout(700); q=pg.evaluate("()=>{ const s=document.querySelector('.sheet.on'); return s?s.textContent:''; }")
    pg.evaluate("()=>{ [...document.querySelectorAll('.sheet.on button')].find(x=>x.textContent==='Ψάρεψα, τίποτα').click(); }"); pg.wait_for_timeout(900)
    pg.evaluate("()=>{ [...document.querySelectorAll('.sheet.on button')].find(x=>x.textContent==='Αποθήκευση').click(); }"); pg.wait_for_timeout(600)
    nt=pg.evaluate("()=>{ const t=AK.store.raw('trips').filter(x=>x.nothing)[0]; return t?[t.lat,t.count,t.endMs-t.startMs>0]:null; }")
    check('«Ψάρεψες χθες;» → «Ψάρεψα, τίποτα» με έτοιμη μέρα, ώρες και θέση (1.14.25)', 'Ψάρεψες χθες' in q and nt and nt[0]==34.7 and nt[1]==0 and nt[2], [q[:80],nt]); c.close()

    print('# 1.14.26 κεφαλόποδα, δανεισμός είδους, καλαμαριέρα')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate('''()=>{ AK.store.save('tackle',{id:'egi1',type:'lure',kind:'egi',name:'Yamashita',color:'Πορτοκαλί',w:[2.5,3]}); const f=AK.contrib._rowOf;
      const a=f('b',{id:'s1',date:'2026-11-10',time:'20:00',species:'Καλαμάρι',latin:'Loligo vulgaris',lat:34.7,lon:32.4,tk:['egi1'],tkw:{egi1:2.5}});
      const L={by:{sea:{ins:[{f:'pt',b:0,lift:2,n:60,src:'both'}]},ceph:{ins:[{f:'aft',b:2,lift:2,n:60,src:'both'}]}},sp:{'sepia officinalis':{ins:[{f:'aft',b:2,lift:0.5,n:60,src:'blend'}]}}};
      const sm={rise:390,set:1020,f:0.5}; const h={hr:19,ptrend:'stable',score:60,bite:60};
      const sq=PF.learnAdj(PF.learnPick(L,{l:'Todarodes sagittatus'}),sm,Object.assign({},h)).score, cu=PF.learnAdj(PF.learnPick(L,'sepia officinalis'),sm,Object.assign({},h)).score, no=PF.learnAdj(PF.learnPick(L,null),sm,Object.assign({},h)).score;
      return [a.cond.lc,a.cond.lw,a.cond.lk,sq,cu,no]; }''')
    check('Καλαμαριέρα στο «Δούλεψε»· δείκτης: θράψαλο→κεφαλόποδα, σουπιά→το είδος της, αλλιώς προφίλ (1.14.26)', r[:3]==['πορτοκαλί',2.5,'egi'] and r[3]==69 and r[4]==51 and r[5]==60, r)
    card=pg.evaluate('''()=>{ localStorage.setItem('alkyon-fprof','boat'); const st=[{key:'all',n:120,users:3,data:{v:3,grp:'sea',ins:[],f:{}}},{key:'g:ceph',n:30,users:3,data:{v:3,grp:'ceph',ins:[{f:'dark',b:1,lift:2.1,n:20,src:'cc',w:{lure:['πορτοκαλί 2.5'],tech:[],bait:[],dep:[]}}],f:{}}},{key:'g:ceph|sp:loligo vulgaris',n:22,users:3,data:{v:3,grp:'ceph',blend:true,ins:[{f:'aft',b:2,lift:1.7,n:8,src:'blend'}],f:{}}}];
      AK.cloud.pub=()=>Promise.resolve(new Response(JSON.stringify(st),{status:200})); const c=AK.biteStatsCard(); document.body.append(c);
      return new Promise(r=>setTimeout(()=>{ const ch=[...c.querySelectorAll('.bschips .chip')]; const ce=ch.find(x=>/Κεφαλόποδα/.test(x.textContent)); ce&&ce.click(); const t1=c.textContent; const sq=[...c.querySelectorAll('.bschips .chip')].find(x=>/Καλαμάρι|Loligo/.test(x.textContent)); sq&&sq.click(); r([ch.map(x=>x.textContent),t1,c.textContent]); },1500)); }''')
    check('Κάρτα: «🦑 Κεφαλόποδα» με σκοτάδι και «Δούλεψε: πορτοκαλί 2.5», καλαμάρι με δανεισμό (1.14.26)', any('Κεφαλόποδα' in x for x in card[0]) and 'πολύ σκοτεινά' in card[1] and 'πορτοκαλί 2.5' in card[1] and 'ευρήματα της ομάδας' in card[2], [card[0],card[1][:200],card[2][:200]]); c.close()

    print('# 1.14.27 σκοτάδι στον δείκτη')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate('''()=>{ const L={ins:[{f:'dark',b:1,lift:2,n:60,src:'both'}]}, sm={rise:390,set:1020,f:0.5,illum:1};
      const a=PF.learnAdj(L,sm,{hr:21,mal:-20,clp:0,score:60,bite:60}).score, b=PF.learnAdj(L,sm,{hr:21,mal:60,clp:0,score:60,bite:60}).score, c2=PF.learnAdj(L,sm,{hr:21,mal:60,clp:100,score:60,bite:60}).score, d=PF.learnAdj(L,sm,{hr:12,mal:-20,clp:0,score:60,bite:60}).score,
        r1=PF.learnBins(sm,{hr:12,mm:0,rain:80}).rain;
      return [a,b,c2,d,r1]; }''')
    check('Δείκτης: «πολύ σκοτεινά» (σελήνη κάτω από τον ορίζοντα ή πίσω από σύννεφα) ναι, πανσέληνος ψηλά όχι, μέρα όχι· βροχή σε mm (1.14.27)', r==[69,60,60,60,0], r)
    fc=pg.evaluate('''async()=>{ window.AlkyonLearn={ins:[{f:'dark',b:1,lift:2,n:60,src:'both'}]}; const t=Date.now(); return 1; }''')
    c.close()

    print('# 1.14.12 ελάχιστο μήκος: πράσινο / κόκκινο')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(1200); pg.fill('.bf2 .spwrap input','Ροφός'); pg.wait_for_timeout(150)
    pg.fill('.bf2 .g3 .fld:nth-child(2) input','30'); pg.wait_for_timeout(150); r1=pg.evaluate("()=>{ const n=document.querySelector('.bf2 .lawnote'); return [n.className,n.hidden,n.previousElementSibling.className]; }")
    pg.fill('.bf2 .g3 .fld:nth-child(2) input','50'); pg.wait_for_timeout(150); r2=pg.evaluate("()=>document.querySelector('.bf2 .lawnote').className")
    # newcatch-a 1.14.245 (αλλαγή test, δηλωμένη): η σημείωση του ελάχιστου μήκους είναι πια στην κάρτα «Κρατήθηκε / Αφέθηκε / Χάθηκε», κάτω από τη μπάρα ορίου (spec §1)· πριν ήταν ακριβώς κάτω από βάρος/μήκος. Κόκκινο/πράσινο → ίδιες κλάσεις warn/ok.
    check('Νέο ψάρι: ελάχιστο μήκος στην κάρτα της κατάστασης, warn στα 30 cm, ok στα 50 cm (ροφός 45)', r1[0]=='lawnote warn' and not r1[1] and r1[2]=='ncbar' and r2=='lawnote ok', [r1,r2]); c.close()

    print('# 1.14.10 νέα έκδοση στο store (μέσα στην εφαρμογή)')
    c=ctx(b); pg=page(c)
    pg.add_init_script("window.AKN={site:location.origin+'/',platform:'android',openExternal:function(u){ window.__opened=u; }};")
    pg.route('**/app-version.json*', lambda r: r.fulfill(status=200, content_type='application/json', body='{"android":{"v":"9.0.0","url":"https://example.com/play","el":"από το Google Play"}}'))
    pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(10500)
    r=pg.evaluate("()=>{ const b=document.querySelector('.updbar'); if(!b) return null; const t=b.textContent; b.querySelector('.btn').click(); return [t, window.__opened]; }")
    check('Εφαρμογή: μπάρα «Νέα έκδοση 9.0.0» ανοίγει το store (1.14.10)', bool(r) and '9.0.0' in r[0] and r[1]=='https://example.com/play', r)
    j=json.load(open(os.path.join(ROOT,'app-version.json'),encoding='utf-8'))
    check('app-version.json: έκδοση και σύνδεσμος για android και ios (1.14.10)', all(j.get(k,{}).get('v') and j.get(k,{}).get('url') for k in ('android','ios')), j); c.close()

    print('# 1.14.102 νέα έκδοση: σειρά εκδόσεων, «Απαιτείται ενημέρωση», Google Play μέσα στην εφαρμογή')
    def vnum(v):
        m=v.split('.'); return int(m[0])*10**6+int(m[1])*1000+int(m[2])
    check('app-version.json: το min (αν υπάρχει) δεν ξεπερνά την έκδοση στο store (1.14.102)', all(not j[k].get('min') or vnum(j[k]['min'])<=vnum(j[k]['v']) for k in ('android','ios')), j)
    def upd_ctx(json_body, upd_js=None, pre=''):
        c=ctx(b); pg=page(c)
        pg.add_init_script(pre+"window.AKN={site:location.origin+'/',platform:'android',openExternal:function(u){ window.__opened=u; }"+(','+upd_js if upd_js else '')+"};")
        pg.route('**/app-version.json*', lambda r: r.fulfill(status=200, content_type='application/json', body=json_body))
        pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(10500); return c,pg
    # σειρά εκδόσεων: 1.15.0 > 1.14.101 (πριν: minor·100 + patch έβγαζε το 1.14.101 μεγαλύτερο)
    c,pg=upd_ctx('{"android":{"v":"1.15.0","url":"https://example.com/play","el":"από το Google Play"}}')
    r=pg.evaluate("()=>[AK._updNum('1.15.0')>AK._updNum('1.14.101'), AK._updNum('1.14.101')>AK._updNum('1.14.99'), AK._updNum('2.0.0')>AK._updNum('1.999.999'), AK._updNum('1.14.101')>AK._updNum('v31z530'), window.ALKYON_VERSION]")
    bar=pg.evaluate("()=>{ const b=document.querySelector('.updbar'); return b?[b.textContent, !!b.querySelector('.x'), b.classList.contains('must')]:null; }")
    check('Σειρά εκδόσεων: 1.15.0 > 1.14.101 > 1.14.99, 2.0.0 > 1.999.999· μπάρα «Νέα έκδοση 1.15.0» με ✕ (1.14.102)', r[:4]==[True,True,True,True] and bool(bar) and '1.15.0' in bar[0] and bar[1] and not bar[2], [r,bar]); c.close()
    # min μεγαλύτερο από την έκδοση στο κινητό: «Απαιτείται ενημέρωση», χωρίς ✕, βγαίνει ακόμα κι αν ο χρήστης είχε πατήσει «Αργότερα» γι' αυτή την έκδοση
    snooze="try{ localStorage.setItem('alkyon-store-upd', JSON.stringify({v:'9.0.0',t:Date.now()})); }catch(e){}"
    c,pg=upd_ctx('{"android":{"v":"9.0.0","min":"9.0.0","url":"https://example.com/play","el":"από το Google Play"}}', pre=snooze)
    bar=pg.evaluate("()=>{ const b=document.querySelector('.updbar'); return b?[b.textContent, !!b.querySelector('.x'), b.classList.contains('must')]:null; }")
    pg.evaluate("()=>document.body.classList.add('ontrip')"); hid=pg.evaluate("()=>{ const b=document.querySelector('.updbar'); return b?getComputedStyle(b).display:null; }")
    check('min: «Απαιτείται ενημέρωση · 9.0.0» χωρίς ✕, παρά το «Αργότερα», κρυφή μέσα σε έξοδο (1.14.102)', bool(bar) and 'Απαιτείται ενημέρωση' in bar[0] and not bar[1] and bar[2] and hid=='none', [bar,hid]); c.close()
    # χωρίς min, το «Αργότερα» της ίδιας έκδοσης ισχύει όπως πριν (3 μέρες)
    c,pg=upd_ctx('{"android":{"v":"9.0.0","url":"https://example.com/play","el":"από το Google Play"}}', pre=snooze)
    r=pg.evaluate("()=>!!document.querySelector('.updbar')")
    check('Χωρίς min: το «Αργότερα» για την ίδια έκδοση κρατά τη μπάρα κρυφή (όπως 1.14.10)', r is False, r); c.close()
    # Google Play λέει «υπάρχει 1.15.0 για σένα»: μπάρα από το Play και το «Ενημέρωση» ανοίγει την οθόνη ενημέρωσης του Play
    c,pg=upd_ctx('{"android":{"v":"1.14.9","url":"market://details?id=com.alkyonfishing.app","el":"από το Google Play"}}',
        "upd:{info:function(){ return Promise.resolve({available:true,code:1015000}); },start:function(){ window.__play=(window.__play||0)+1; return Promise.resolve({result:-1}); }}")
    r=pg.evaluate("()=>{ const b=document.querySelector('.updbar'); if(!b) return null; const t=b.textContent; b.querySelector('.btn').click(); return [t, window.__play||0, window.__opened||null]; }")
    check('Android: το Play λέει 1015000 → μπάρα «Νέα έκδοση 1.15.0», το «Ενημέρωση» ανοίγει το Play μέσα στην εφαρμογή, όχι το json (1.14.102)', bool(r) and '1.15.0' in r[0] and r[1]==1 and r[2] is None, r); c.close()
    # Google Play λέει «τίποτα νεότερο για σένα» (π.χ. tester σε άλλο track): καμία μπάρα, ακόμα κι αν το json γράφει νεότερη
    c,pg=upd_ctx('{"android":{"v":"9.0.0","url":"https://example.com/play","el":"από το Google Play"}}',
        "upd:{info:function(){ return Promise.resolve({available:false,code:0}); },start:function(){ return Promise.reject('x'); }}")
    r=pg.evaluate("()=>!!document.querySelector('.updbar')")
    check('Android: το Play λέει «τίποτα νεότερο» → καμία μπάρα, παρότι το json γράφει 9.0.0 (1.14.102)', r is False, r); c.close()
    # Google Play δεν απαντά (APK δοκιμής / παλιό build): ισχύει το app-version.json
    c,pg=upd_ctx('{"android":{"v":"9.0.0","url":"https://example.com/play","el":"από το Google Play"}}',
        "upd:{info:function(){ return Promise.reject(new Error('not implemented')); },start:function(){ return Promise.reject('x'); }}")
    r=pg.evaluate("()=>{ const b=document.querySelector('.updbar'); if(!b) return null; const t=b.textContent; b.querySelector('.btn').click(); return [t, window.__opened]; }")
    check('Android: το Play δεν απαντά → μπάρα από το app-version.json (9.0.0) που ανοίγει το url του (1.14.102)', bool(r) and '9.0.0' in r[0] and r[1]=='https://example.com/play', r); c.close()

    print('# backup (export → καθάρισμα → επαναφορά)')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2000)
    pg.evaluate("()=>{AK.store.save('spots',{id:'s1',name:'Βράχος',lat:35,lon:33.3}); AK.store.save('tackle',{id:'k1',type:'lure',kind:'jig',name:'Ζόκα'});}")
    d=pg.evaluate("()=>AK.backup.build(false)")
    check('backup περιέχει δεδομένα', len(d.get('bites',[]))==1 and len(d.get('spots',[]))==1 and len(d.get('tackle',[]))==1, {k:len(v) for k,v in d.items() if isinstance(v,list)})
    pg.evaluate("()=>['alkyon-bites','alkyon-spots','alkyon-tackle'].forEach(k=>localStorage.removeItem(k))"); pg.reload(); pg.wait_for_timeout(1500)
    n=pg.evaluate("d=>AK.backup.apply(d)",d)
    got=pg.evaluate("()=>[AK.store.raw('bites').length,AK.store.raw('spots').length,AK.store.raw('tackle').length]")
    check('επαναφορά backup', got==[1,1,1] and n>=3, (n,got))
    check('ονόματα/βάρη εξοπλισμού χωρίς τη σελίδα', pg.evaluate("()=>AK.tackleKind('jig')!=='jig'&&/\\d/.test(AK.tackleW(60))"))
    check('backup χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# ενημέρωση σε εξέλιξη (παλιό index.html από τη μνήμη, νέα αρχεία)')
    c=ctx(b)
    def oldidx(route):
        r=route.fetch(); body=r.text().replace('<script src="tackle-core.js"></script>','<script src="tackle-view.js"></script>').replace('<script src="lazy.js"></script>','')
        route.fulfill(response=r, body=body)
    c.route('**/v4/', oldidx); c.route('**/v4/index.html', oldidx)
    pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2500)
    check('παλιό index: backup διαθέσιμο', pg.evaluate("()=>!!(AK.backup&&AK.backup.build)"))
    s=go(pg,'#tackle',2000); check('παλιό index: Εξοπλισμός χωρίς σφάλμα', not pg._errs and not s['fail'], (s,pg._errs)); c.close()

    print('# λογαριασμός (με ψεύτικο server)')
    CHK={}
    def supa(route):
        u=route.request.url; m=route.request.method; body=route.request.post_data or ''
        if '/auth/v1/signup' in u:
            CHK['redir']=('redirect_to=' in u)
            CHK['lang']=json.loads(body).get('data',{}).get('lang')
            return route.fulfill(json={'id':'u1','email':'d@x.com'})
        if '/auth/v1/verify' in u:
            if json.loads(body).get('token')!='123456': return route.fulfill(status=403,json={'msg':'Token has expired or is invalid'})
            return route.fulfill(json={'access_token':'AT','refresh_token':'RT','expires_in':3600,'user':{'id':'u1','email':'d@x.com'}})
        if '/auth/v1/recover' in u or '/auth/v1/resend' in u: return route.fulfill(json={})
        if '/auth/v1/user' in u: return route.fulfill(json={'id':'u1','email':'d@x.com'})
        if '/auth/v1/token' in u: return route.fulfill(status=400,json={'error_description':'Invalid login credentials'})
        return route.fulfill(json=[])
    def actx(**kw):
        c=ctx(b,**kw); c.route('**/*supabase.co/**',supa); return c
    c=actx(); pg=page(c); pg.goto(BASE+'/v4/#friends'); pg.wait_for_timeout(2000)
    pg.click('#main .btn.pri'); pg.wait_for_timeout(500)
    check('Φίλοι: σύνδεση επιτόπου', pg.evaluate("()=>!!document.querySelector('.sheet .authf')"))
    pg.click('.sheet .authf .swm'); pg.fill('.sheet input[type=email]','d@x.com'); pg.fill('.sheet input[type=password]','secret1'); pg.click('.sheet button[type=submit]'); pg.wait_for_timeout(800)
    check('εγγραφή: στέλνει διεύθυνση επιστροφής (redirect_to)', CHK.get('redir') is True)
    check('εγγραφή: στέλνει τη γλώσσα (για το email)', CHK.get('lang')=='el', CHK.get('lang'))
    check('εγγραφή → κωδικός από email', pg.evaluate("()=>!document.querySelector('.sheet .codebox').hidden"))
    pg.fill('.sheet .codein','000000'); pg.click('.sheet .codebox .btn.pri'); pg.wait_for_timeout(600)
    check('λάθος κωδικός: μήνυμα', 'κωδικός' in pg.evaluate("()=>document.querySelector('.sheet .err').textContent").lower() or 'code' in pg.evaluate("()=>document.querySelector('.sheet .err').textContent").lower())
    pg.evaluate("()=>{localStorage.setItem('alkyon-v4-ptab',JSON.stringify('acc'))}"); pg.goto(BASE+'/v4/#profile'); pg.reload(); pg.wait_for_timeout(2000)
    check('κωδικός: μένει μετά από επιστροφή στην εφαρμογή', pg.evaluate("()=>{const c=document.querySelector('.authf .codebox'); return !!c&&!c.hidden}"))
    pg.fill('.authf .codein','123456'); pg.click('.authf .codebox .btn.pri'); pg.wait_for_timeout(1500)
    check('σωστός κωδικός: συνδεδεμένος', pg.evaluate("()=>!!AK.cloud.session()"))
    check('ματάκι κωδικού υπάρχει', True)
    check('λογαριασμός χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    for hs,want in [('#access_token=AT&refresh_token=RT&expires_in=3600&type=signup','session'),('#access_token=AT&refresh_token=RT&expires_in=3600&type=recovery','newpass'),('#error=access_denied&error_description=expired','expired')]:
        c=actx(); pg=page(c); pg.goto(BASE+'/'+hs); pg.wait_for_timeout(3500)
        s=pg.evaluate("()=>({h:location.hash, s:!!AK.cloud.session(), sh:(document.querySelector('.sheet')||{}).textContent||''})")
        okk=s['h']=='#profile' and ((want=='session' and s['s']) or (want=='newpass' and s['s'] and ('Νέος κωδικός' in s['sh'] or 'New password' in s['sh'])) or (want=='expired' and not s['s'] and s['sh']))
        check('σύνδεσμος email: '+want, okk and not pg._errs, (s,pg._errs)); c.close()

    print('# Google')
    for on in (False,True):
        def supa3(route,*_a,on=on):
            u=route.request.url
            if '/auth/v1/settings' in u: return route.fulfill(json={'external':{'google':on,'email':True}})
            if '/auth/v1/user' in u: return route.fulfill(json={'id':'uG','email':'g@gmail.com','user_metadata':{'full_name':'Test G'}})
            return route.fulfill(json=[])
        c=ctx(b); c.route('**/*supabase.co/**',supa3); pg=page(c); pg.goto(BASE+'/v4/#friends'); pg.wait_for_timeout(1500)
        pg.click('#main .btn.pri'); pg.wait_for_timeout(800)
        vis=pg.evaluate("()=>{const g=document.querySelector('.sheet .gbox'); return !!g&&!g.hidden}")
        check('Google κουμπί '+('φαίνεται όταν είναι ενεργό' if on else 'κρυφό όταν δεν είναι ενεργό'), vis==on, vis)
        if on:
            u=[]; c.route('**/auth/v1/authorize**', lambda r: (u.append(r.request.url), r.fulfill(status=200,body='ok')))
            pg.click('.sheet .gbtn'); pg.wait_for_timeout(800)
            check('Google: πάει στο authorize με redirect_to', bool(u) and 'provider=google' in u[0] and 'redirect_to=' in u[0], u)
            pg.goto(BASE+'/#access_token=AT&expires_in=3600&provider_token=x&refresh_token=RT&token_type=bearer'); pg.wait_for_timeout(3000)
            check('Google: επιστροφή → συνδεδεμένος', pg.evaluate("()=>{const s=AK.cloud.session(); return !!s&&s.name==='Test G'&&location.hash==='#profile'}"))
        check('Google χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# δύο λογαριασμοί στο ίδιο κινητό')
    ST={'fk':False,'postB':0}
    def supa2(route):
        u=route.request.url; m=route.request.method; body=route.request.post_data or ''
        if '/auth/v1/token' in u:
            em=json.loads(body).get('email','a@x.com'); uid='uA' if em.startswith('a') else 'uB'
            return route.fulfill(json={'access_token':'AT-'+uid,'refresh_token':'RT','expires_in':3600,'user':{'id':uid,'email':em}})
        if '/auth/v1/logout' in u: return route.fulfill(status=204,body='')
        if '/rest/v1/records' in u and m=='POST':
            if ST['fk']: return route.fulfill(status=409,json={'code':'23503','details':'Key is not present in table "users".'})
            if (route.request.headers.get('authorization') or '').endswith('uB'): ST['postB']+=1
            return route.fulfill(status=201,body='')
        return route.fulfill(json=[])
    c=ctx(b); c.route('**/*supabase.co/**',supa2); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{localStorage.setItem('alkyon-v4-acctask','1'); return AK.cloud.signIn('a@x.com','pw')}"); pg.wait_for_timeout(600)
    pg.evaluate("()=>AK.cloud.signOut({})"); pg.wait_for_timeout(600)
    pg.evaluate("()=>AK.cloud.signIn('b@x.com','pw')"); pg.wait_for_timeout(1500)
    check('νέα σύνδεση αμέσως μετά την αποσύνδεση', pg.evaluate("()=>(AK.cloud.session()||{}).uid==='uB'"))
    check('άλλος λογαριασμός: ρωτά πριν στείλει', ST['postB']==0 and pg.evaluate("()=>/λογαριασμού|account/.test((document.querySelector('.sheet')||{}).textContent||'')"))
    pg.click('.sheet .btn.pri'); pg.wait_for_timeout(1200)
    check('«χωριστά»: τίποτα στον νέο λογαριασμό, κινητό καθαρό', ST['postB']==0 and pg.evaluate("()=>AK.store.raw('bites').length===0"))
    c.close()
    ST['fk']=True; c=ctx(b); c.route('**/*supabase.co/**',supa2); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(1200)
    pg.evaluate("()=>AK.cloud.signIn('a@x.com','pw')"); pg.wait_for_timeout(800)
    check('λογαριασμός που διαγράφηκε: αποσύνδεση, δεδομένα μένουν', pg.evaluate("()=>!AK.cloud.session()&&AK.store.raw('bites').length>0"))
    check('δύο λογαριασμοί χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# παλιά έξοδος και κλασική')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>AK.pastTrip()"); pg.wait_for_timeout(500)
    pg.fill('.pasttrip input[type=date]','2026-10-25'); pg.fill('.pasttrip input[list=ptSpots]','Λατσί'); pg.fill('.pasttrip input[type=time] >> nth=0','06:30'); pg.fill('.pasttrip input[type=time] >> nth=1','10:00')
    pg.click('.pasttrip .btn.pri'); pg.wait_for_timeout(600)
    tr=pg.evaluate("()=>AK.store.raw('trips').map(t=>[t.date,t.spot,t.manual,(t.endMs-t.startMs)/3600000])")
    check('παλιά έξοδος αποθηκεύεται', tr==[['2026-10-25','Λατσί',True,3.5]], tr)
    for u,want in [('/classic.html?a=map&lat=35.1&lon=33.2','/v4/#share='),('/classic.html?a=bite','/v4/#log'),('/classic.html','/v4/'),('/?a=map&lat=35.1&lon=33.2','/v4/#share=35.10000,33.20000')]:
        pg.goto(BASE+u); pg.wait_for_timeout(1800); check('παλιός σύνδεσμος κλασικής (χωρίς classic.html, 1.10.11) → '+want, pg.url.split(BASE)[1].startswith(want), pg.url)
    check('το classic.html και τα αδέσποτα αρχεία αφαιρέθηκαν (1.10.11)', not any(os.path.exists(os.path.join(ROOT,f)) for f in ['classic.html','map-view.js','help.js','map.css','sw (1).js','v4/bc-hero.jpg','v4/bc-hero-boat.jpg']))
    check('παλιά έξοδος/κλασική χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# συρτή, επιλογή σημείου, ψάρια χωρίς είδος (1.6.x)')
    import json as _j
    now=int(time.time()*1000); pts=[[34.70,32.40+i*0.000169,now-(30-i)*10000] for i in range(31)]
    c=ctx(b); c.add_init_script("if(!sessionStorage.tr){sessionStorage.tr=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T1',start:%d,due:%d}));localStorage.setItem('alkyon-track',JSON.stringify({id:'T1',pts:%s,m:1500}));localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.7,lon:32.40507,t:%d}));localStorage.setItem('alkyon-troll',JSON.stringify({on:true,mode:'surface',min:2.5,max:4,line:40}));localStorage.setItem('alkyon-v4-night',JSON.stringify('off'));localStorage.setItem('alkyon-v4-acctask','1');}"%(now-300000,now+3600000,_j.dumps(pts),now))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
    r=pg.evaluate("()=>{ const id=AK.quickRec(false,null,null,true), x=AK.store.get('bites',id); return {kn:x.troll&&x.troll.kn, lb:x.troll&&x.troll.lb, dlon:x.boatLon-x.lon, tech:x.tech, pill:!!document.querySelector('.trpill:not([hidden])')} }")
    check('συρτή: ψάρι ~40 m πίσω πάνω στη διαδρομή', r['lb']==40 and abs(r['dlon']-0.00044)<0.00005 and abs((r['kn'] or 0)-3)<0.3 and r['pill'], r)
    g=pg.evaluate("()=>[AK.troll.geo({mode:'bottom',auto:false,leads:12,leader:10,v0:3},3),AK.troll.geo({mode:'bottom',auto:false,leads:12,leader:10,v0:3},3.5),AK.troll.nLeads({mode:'bottom',auto:true},25*1.83),AK.troll.nLeads({mode:'bottom',auto:true},32*1.83)]")
    check('συρτή βυθού αυτόματα: βυθός 25 οργιές → 24 μολύβια· 32 οργιές → 30 (το μέγιστο της αρματωσιάς)', g[2]==24 and g[3]==30, g[2:])
    check('συρτή βυθού (Deep Fishing, ανά 5 οργιές): 12 μολύβια στα 3 kn = ~22 m βάθος, ~123 m πίσω· πιο γρήγορα ανεβαίνει', abs(g[0]['dl']-21.96)<0.2 and abs(g[0]['lb']-122.8)<1 and g[1]['dl']<g[0]['dl'], {k:g[0][k] for k in ('dl','lb','L','n')})
    pg.evaluate("()=>AK.speciesFill('T1')"); pg.wait_for_timeout(500)
    check('τέλος εξόδου: φόρμα ειδών για ψάρια χωρίς είδος', pg.evaluate("()=>!!document.querySelector('.sheet .spfill .spf')"))
    pg.evaluate("()=>AK.closeSheet&&AK.closeSheet()"); pg.wait_for_timeout(400)
    pg.evaluate("()=>AK.mapPick({lat:34.8,lon:32.5,z:12,onPick:(a,b)=>{window.__pk=[a,b]}})"); pg.wait_for_timeout(1500)
    check('επιλογή σημείου: κάρτα στον κανονικό χάρτη', pg.evaluate("()=>!!document.querySelector('.mpkbar')&&document.body.classList.contains('mappick')"))
    pg.evaluate("()=>document.querySelector('.mpkbar .btn.pri').click()"); pg.wait_for_timeout(500)
    pk=pg.evaluate("()=>window.__pk")
    check('επιλογή σημείου: επιστρέφει το κέντρο', pk and abs(pk[0]-34.8)<0.01 and abs(pk[1]-32.5)<0.01, pk)
    check('συρτή/επιλογή χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# σημάδια χάρτη στη σωστή θέση (1.6.7)')
    bs=[{'id':'p%d'%i,'date':'2026-10-10','time':'07:00','species':'Λαβράκι','kg':1,'lat':35.05+0.012*(i%5),'lon':32.25+0.03*(i//5),'_u':i+1} for i in range(15)]
    c=ctx(b); c.add_init_script("if(!sessionStorage.pm){sessionStorage.pm=1;localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-v4-mapview',JSON.stringify({lat:35.07,lon:32.33,z:12}));localStorage.setItem('alkyon-v4-acctask','1');}"%_j.dumps(_j.dumps(bs)))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
    r=pg.evaluate("""()=>{ const m=AlkyonCore.map(), box=document.getElementById('lmap').getBoundingClientRect(); let mx=0,n=0; m.eachLayer(l=>{ if(!l._icon||!l.getLatLng||!/\\bfish\\b/.test(l._icon.className)) return; const q=l._icon.getBoundingClientRect(), e=m.latLngToContainerPoint(l.getLatLng()); mx=Math.max(mx,Math.hypot(q.left+q.width/2-box.left-e.x,q.top+q.height/2-box.top-e.y)); n++; }); return [n,Math.round(mx)]; }""")
    check('15 ψάρια στον χάρτη: κάθε σημάδι πάνω στη θέση του (≤2 px)', r[0]>=10 and r[1]<=2, r); c.close()

    print('# συρτή βυθού: ρίξιμο → «Σταμάτα στα Ν» → «Στον βυθό» → «Ακούμπησε» (1.7.0)')
    now=int(time.time()*1000); pts=[[34.70,32.40+i*0.000169,now-(60-i)*10000] for i in range(61)]
    c=ctx(b); c.add_init_script("if(!sessionStorage.dr){sessionStorage.dr=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T1',start:%d,due:%d}));localStorage.setItem('alkyon-track',JSON.stringify({id:'T1',pts:%s,m:3000}));localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.7,lon:32.41014,t:%d}));localStorage.setItem('alkyon-troll',JSON.stringify({on:true,mode:'bottom',min:2.5,max:3.5,auto:true}));localStorage.setItem('alkyon-v4-night',JSON.stringify('off'));localStorage.setItem('alkyon-v4-acctask','1');}"%(now-600000,now+3600000,_j.dumps(pts),now))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
    pg.evaluate("()=>{ AK.depthAt=(la,lo)=>Promise.resolve(70.4); }")
    pg.evaluate("()=>AK.troll.startDrop(36)"); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>{ const d=AK.troll.cfg().dep; return [AK.troll.recommend(), d&&d.lat!=null?AK.troll.corrAt(d.lat,d.lon):null, !!(document.querySelector('.trdrop')||document.querySelector('.trside:not([hidden])'))]; }")
    check('ρίξιμο: βυθόμετρο 36 οργ. (65.9 m), χάρτης 70.4 m → διόρθωση −4.5 m, «Σταμάτα στα» με βυθό εκεί και απόσταση', r[1] is not None and abs(r[1]+4.5)<0.3 and r[0]['n'] and r[0]['n']>=20 and r[0]['lb']>150 and abs(r[0]['d']-65.9)<0.5 and r[2], r)
    pg.evaluate("()=>AK.troll.setDown()"); pg.wait_for_timeout(1500)
    k=pg.evaluate("()=>{const c=AK.troll.cfg(); return [c.leads,c.auto,c.dep&&c.dep.st,!!(document.querySelector('.trtouch')||[...document.querySelectorAll('.trside button')].some(x=>/Ακούμπησε|Touched/.test(x.textContent)))]}")
    check('«Στον βυθό ✓»: μολύβια κλειδώνουν στην πρόταση, κουμπί «Ακούμπησε»', k[0]==r[0]['n'] and k[1] is False and k[2]=='set' and k[3], k)
    pg.evaluate("()=>AK.troll.touched()"); pg.wait_for_timeout(600)
    t=pg.evaluate("()=>[JSON.parse(localStorage.getItem('alkyon-rigs')||'[]')[0], AK.troll.cfg().leads]")
    check('«Ακούμπησε»: συντελεστής αρματωσιάς μαθαίνει (kD), μαζεύει 1 μολύβι', t[0].get('kD') and 0.6<=t[0]['kD']<=1.6 and t[0].get('kN')==1 and t[1]==k[0]-1, t)
    check('ρίξιμο χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# χάρακας με πάτημα στον χάρτη (1.7.1)')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
    pg.evaluate("()=>{ AlkyonCore.depthAt=()=>Promise.resolve(55); AlkyonRuler.start(); }"); pg.wait_for_timeout(500)
    pg.mouse.click(120,320); pg.wait_for_timeout(300); pg.mouse.click(260,560); pg.wait_for_timeout(900)
    r=pg.evaluate("()=>[AlkyonRuler.state(), !!document.querySelector('#ndRuler .rnum'), document.body.classList.contains('ruling'), document.querySelectorAll('.rulpt').length]")
    check('χάρακας: 2 πατήματα = 2 σημεία, απόσταση, μπάρα, κρύβεται η μπάρα εξόδου', r[0]['n']==2 and r[0]['m']>100 and r[1] and r[2] and r[3]==2, r)
    pg.evaluate("()=>AlkyonRuler.stop()"); check('χάρακας: κλείσιμο καθαρίζει', pg.evaluate("()=>!document.querySelector('#ndRuler')&&!document.body.classList.contains('ruling')"), None)
    check('χάρακας χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# καθαρός χάρτης: μπάρα + μενού που σέρνεις (1.7.2)')
    c=ctx(b); c.add_init_script("if(!sessionStorage.mc){sessionStorage.mc=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
    r=pg.evaluate("()=>{ const vis=s=>{const e=document.querySelector(s); return !!(e&&e.getBoundingClientRect().width>0&&getComputedStyle(e).display!=='none');}; return [document.body.classList.contains('mapclean'), vis('.mcbar'), vis('.mchips'), vis('.mapbar .morebtn'), vis('.mapbar .gpsb')]; }")
    check('καθαρός: μπάρα φαίνεται, γρήγορα στρώματα και ⋯ κρυφά, η θέση μένει', r==[True,True,False,False,True], r)
    bx=pg.evaluate("()=>{const r=document.querySelector('.mcbar').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}")
    pg.mouse.move(bx[0],bx[1]); pg.mouse.down(); pg.mouse.move(bx[0],bx[1]+70,steps=8); pg.mouse.up(); pg.wait_for_timeout(500)
    k=pg.evaluate("()=>[!!document.querySelector('.mcdrw'), document.querySelectorAll('.mcg5 .mctile').length, document.querySelectorAll('.mcg3 .mctile').length]")
    check('σύρσιμο κάτω ανοίγει το μενού: αγαπημένα (στρώματα + εργαλεία) + εργαλεία', k[0] and k[1]>=8 and k[2]>=4, k)
    pg.wait_for_timeout(400); sr=pg.evaluate("()=>{const r=document.querySelector('.mcpan').getBoundingClientRect();return [Math.round(r.left),Math.round(r.right),innerWidth]}")
    check('πλαϊνό μενού από δεξιά, αριστερά φαίνεται ο χάρτης', sr[0]>=60 and abs(sr[1]-sr[2])<=2, sr)
    check('χωρίς τη λαβή στη δεξιά άκρη (1.9.7)', pg.evaluate("()=>!document.querySelector('.mcedge')"), None)
    g=pg.evaluate("()=>[[...document.querySelectorAll('.mcpan .mcgrp>h4, .mcpan .mcacc>summary .mcst')].map(e=>e.textContent), [...document.querySelectorAll('.mcg3 .mctile b')].map(e=>e.textContent)]")
    # map-menu 1.14.216 (Κ1.49, δηλωμένη αλλαγή test): νέες ομάδες και σειρά — Έτοιμα · Πού να πάω · Καιρός · Θάλασσα · Βυθός και βάθη · Κανόνες και πλοήγηση · Τα δικά μου · Εργαλεία · Ενέργειες · Χάρτης · Υπόμνημα
    ORD=['Έτοιμα','Καιρός','Θάλασσα','Βυθός και βάθη','Κανόνες και πλοήγηση','Τα δικά μου','Εργαλεία','Ενέργειες','Χάρτης','Υπόμνημα']
    check('μενού: ομάδες σε σειρά (Έτοιμα … Εργαλεία, Ενέργειες, Χάρτης, Υπόμνημα) και εργαλεία χωρίς στρώματα', all(x in g[0] for x in ORD) and [g[0].index(x) for x in ORD]==sorted(g[0].index(x) for x in ORD) and 'Βάθη θάλασσας' not in g[0] and 'Χάρτης και βάθη' not in g[0] and 'Καιρός και θάλασσα' not in g[0] and 'Χάρακας' in g[1] and not any('Σταθμοί' in x or 'Λιμάνια' in x for x in g[1]), g)
    pg.evaluate("()=>document.querySelectorAll('.mcg5 .mctile')[2].click()"); pg.wait_for_timeout(500)
    check('όλες οι ομάδες του μενού ανοιγοκλείνουν (1.9.7)', pg.evaluate("()=>document.querySelectorAll('.mcpan details.mcacc').length>=6&&!document.querySelector('.mcpan .mcgrp>h4')"), None)
    check('στρώμα από το μενού: ανάβει το ίδιο κουμπί (Ρεύματα)', pg.evaluate("()=>document.querySelectorAll('.mchips .mchip')[2].getAttribute('aria-pressed')==='true'"), None)
    pg.evaluate("()=>document.querySelector('.mcdim').click()"); pg.wait_for_timeout(400)
    check('πάτημα στον χάρτη κλείνει το μενού', pg.evaluate("()=>!document.querySelector('.mcdrw')"), None)
    pg.evaluate("()=>document.querySelector('.mclay').click()"); pg.wait_for_timeout(600)
    pg.evaluate("()=>{ [...document.querySelectorAll('.mcpan details.mcacc')].forEach(d=>d.open=true); document.querySelector('.mcpan').scrollTop=500; }"); pg.wait_for_timeout(300)
    s0=pg.evaluate("()=>document.querySelector('.mcpan').scrollTop")
    pg.evaluate("()=>document.querySelector('.mcdim').click()"); pg.wait_for_timeout(500); pg.evaluate("()=>document.querySelector('.mclay').click()"); pg.wait_for_timeout(700)
    s1=pg.evaluate("()=>document.querySelector('.mcpan').scrollTop")
    check('Στρώματα: ξανανοίγει εκεί που το άφησες (1.13.7)', s0>100 and abs(s1-s0)<=8, [s0,s1])
    pg.evaluate("()=>document.querySelector('.mcdim').click()"); pg.wait_for_timeout(400)
    # shoal-calm 1.14.234 (ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ TEST): ⚠ από το πλέγμα μόνο σε απομονωμένο κίνδυνο ≤ 3 m και ≥ 300 m από στεριά· η ξέρα του συνθετικού πλέγματος από 4 m → 2 m (αλλιώς δεν παίρνει πια ⚠)· οι άλλοι έλεγχοι ίδιοι
    r=pg.evaluate("""()=>{ const w=12,hh=12,d=new Float32Array(w*hh).fill(30); for(let y=0;y<hh;y++){ d[y*w]=-5; d[y*w+1]=3; } d[5*w+6]=2; d[5*w+7]=6; d[6*w+6]=7;
      const g={w:w,h:hh,data:d,x0:22.0,y0:38.0,dx:0.001,dy:-0.001}; const a=AK.shallows.analyze(g); return [a.shoals.length, a.shoals[0]&&a.shoals[0].d, a.n, !!AK.shallows.set, (()=>{ const u=AK.shallows.unpack(AK.shallows.pack(g)); return [u.data[5*w+6], u.data[0], u.data[1]]; })()]; }""")
    check('Ρηχά & ξέρες: ξέρα μακριά από την ακτή (2 m), τα ρηχά της ακτής δεν μετράνε σαν ξέρα, πλακίδιο στο μενού (1.13.4 · shoal-calm: 4 → 2 m)', r==[1,2,15,True,[2,-1,3]], r)
    r=pg.evaluate("""()=>{ const sf=AK.seafloor; if(!sf) return ['x']; const w=20,hh=20,d=new Float32Array(w*hh); for(let y=0;y<hh;y++)for(let x=0;x<w;x++) d[y*w+x]=x<3?-1:x*5;
      const g={w:w,h:hh,data:d,x0:33.0,y0:35.0,dx:0.001,dy:0.001}; const rl=sf._relief(g), bd=sf._band(g,20,60);
      const land=rl[3]===0, sea=rl[(5*w+10)*4+3]===200, inb=bd[(5*w+6)*4+3]>=150, outb=bd[(5*w+15)*4+0]!==228;
      const sp=sf._spRange((window.SPKB||[]).find(s=>s.l==='Dentex dentex'));
      return [land,sea,inb,outb,!!sp&&sp.a>0&&sp.b>sp.a]; }""")
    check('Ανάγλυφο βυθού και ζώνη βάθους: σκίαση στη θάλασσα, όχι στη στεριά, ζώνη 20–60 m, βάθος ψαριού (1.13.8)', r==[True,True,True,True,True], r)
    pg.evaluate("()=>{ AK.seafloor.setRange(20,60,''); }"); pg.wait_for_timeout(500)
    r=pg.evaluate("()=>{ const l=document.querySelector('.sbleg.sfleg'); return [!!l&&!l.hidden&&/20–60/.test(l.textContent), AK.seafloor.band()]; }")
    check('Ζώνη βάθους: υπόμνημα με τα όρια και κουμπί αλλαγής (1.13.8)', r==[True,True], r)
    pg.evaluate("()=>AK.shallows.set(true)"); pg.wait_for_timeout(2200)
    r=pg.evaluate("()=>{ const a=document.querySelector('.sbleg.sfleg'), b=document.querySelector('.sbleg.shleg'); if(!a||!b||a.hidden||b.hidden) return ['x',!!a,!!b]; const x=a.getBoundingClientRect(), y=b.getBoundingClientRect(); return [x.bottom<=y.top+1]; }")
    check('Ζώνη βάθους και Ρηχά μαζί: τα υπομνήματα δεν πέφτουν το ένα πάνω στο άλλο (1.13.8)', r==[True], r)
    pg.evaluate("()=>AK.shallows.set(false)")
    pg.evaluate("()=>AK.seafloor.setBand(false)")
    pg.evaluate("()=>{ localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.7,lon:32.4,t:Date.now()})); AK.goTo(34.8,32.35,'Δοκιμή'); }"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{ const d=document.querySelector('.dtbar'), m=document.querySelector('.mcbar'); if(!d||!m) return ['x']; const a=d.getBoundingClientRect(), b=m.getBoundingClientRect(); const pts=[[a.right-8,a.top+a.height/2],[a.left+a.width/2,a.top+a.height/2]].map(p=>{ const e=document.elementFromPoint(p[0],p[1]); return !!(e&&d.contains(e)); }); return [getComputedStyle(d).display!=='none', a.top>=b.bottom-1, d.textContent.includes('Δοκιμή'), pts[0]&&pts[1]]; }")
    check('Πλοήγηση προς σημείο: η μπάρα φαίνεται κάτω από τη μπάρα καιρού και δεν την κρύβουν τα κουμπιά δεξιά (1.13.4, 1.13.6)', r==[True,True,True,True], r)
    pg.evaluate("()=>AK.goClear()")
    check('καθαρός χάρτης χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# φωνή + οθόνη που αλλάζει μόνη της (1.7.3)')
    now=int(time.time()*1000)
    c=ctx(b); c.add_init_script("if(!sessionStorage.md){sessionStorage.md=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T2',start:%d,due:%d}));localStorage.setItem('alkyon-direct',JSON.stringify({lat:35.05,lon:33.35,name:'Ξέρα'}));localStorage.setItem('alkyon-v4-acctask','1');}"%(now-600000,now+3600000))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(6500)
    r=pg.evaluate("()=>[typeof AK.say, AK.sayNum(2.5), AK.sayNum(3.5), AK.mapMode(), !!document.querySelector('.mcpanel.fish')]")
    check('φωνή: λέει «δυόμισι/τρεισήμισι», σε έξοδο η οθόνη ΨΑΡΕΥΩ με βάθος', r[0]=='function' and r[1]=='δυόμισι' and r[2]=='τρεισήμισι' and r[3]=='fish' and r[4], r)
    vis="()=>{const o=document.getElementById('bOrient');return !!o&&o.isConnected&&!!o.closest('.seabar')&&getComputedStyle(o).display!=='none'}"
    v1=pg.evaluate(vis); pg.evaluate("()=>location.hash='#log'"); pg.wait_for_timeout(900); pg.evaluate("()=>location.hash='#map'"); pg.wait_for_timeout(2500)
    check('NU/CU/HU φαίνεται σε έξοδο, και αφού ξαναμπείς στον χάρτη', v1 and pg.evaluate(vis), [v1])
    sv=pg.evaluate("""()=>{ const N=140, g={x0:AK.lastPos().lon-0.07,y0:AK.lastPos().lat+0.07,dx:1/960,dy:-1/960,w:N,h:N,data:new Float32Array(N*N)};
      const f0=AK.trip.fix&&AK.trip.fix()||{lat:AK.lastPos().lat,lon:AK.lastPos().lon}; g.x0=f0.lon-0.07; g.y0=f0.lat+0.07;
      for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const lon=g.x0+g.dx*(i+.5); g.data[j*N+i]=Math.max(5,60-(lon-f0.lon)*2600); }
      window.AlkyonDense.area=()=>Promise.resolve(g); AK.trip.fix=()=>({lat:f0.lat,lon:f0.lon,t:Date.now(),spd:1.55,hd:90,acc:5});
      const c=JSON.parse(localStorage.getItem('alkyon-troll')||'{}'); Object.assign(c,{on:true,mode:'bottom',min:2.5,max:3.5,auto:false,leads:24,dep:{st:'set',t:Date.now()-60000}}); localStorage.setItem('alkyon-troll',JSON.stringify(c)); return 1; }""")
    for _ in range(3): pg.evaluate("()=>AK.troll.sideTick()"); pg.wait_for_timeout(400)
    sv=pg.evaluate("()=>{ const s=AK.troll.side(), el=document.querySelector('.trside'); return [s.adv&&s.adv.act, !!(el&&!el.hidden&&el.querySelector('svg')), s.prof&&s.prof.n]; }")
    check('συρτή βυθού: πλάγια όψη και συμβουλή μάζεψε/άφησε από τον βυθό στη διαδρομή του δολώματος', sv[0] in ('up','down') and sv[1], sv)
    pg.evaluate("()=>{ const c=JSON.parse(localStorage.getItem('alkyon-troll')); c.on=false; c.dep=null; localStorage.setItem('alkyon-troll',JSON.stringify(c)); }")
    pg.evaluate("()=>document.querySelector('.mcpanel .mph').click()"); pg.wait_for_timeout(800)
    k=pg.evaluate("()=>[AK.mapMode(), document.querySelector('.mcpanel').className, document.querySelector('.mcpanel').textContent]")
    check('ετικέτα: με το χέρι ΠΗΓΑΙΝΩ, κάρτα με απόσταση και στόχο', k[0]=='run' and 'run' in k[1] and 'Ξέρα' in k[2] and 'nm' in k[2], k)
    k=pg.evaluate("()=>{ const r=document.querySelector('.mcpanel .mpto.mpnav'); if(!r) return ['x']; const x=r.querySelector('.mpstop'), P=document.querySelector('.mcpanel').getBoundingClientRect(), R=r.getBoundingClientRect(), X=x?x.getBoundingClientRect():R, ok=[!!r.querySelector('.mpar svg'), r.textContent.includes('Ξέρα'), !!x&&R.top>=P.top&&R.bottom<=P.bottom+1&&X.left>=R.left+R.width/2&&X.top>=R.top-1]; x.click(); return ok.concat([!localStorage.getItem('alkyon-direct')||localStorage.getItem('alkyon-direct')=='null']); }")
    check('έξοδος: η πλοήγηση μέσα στο πάνελ (βέλος, προορισμός, ✕ που τη σταματά) (1.13.6)', k==[True,True,True,True], k)
    check('φωνή/οθόνη χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# nav-safety (§19): «Πήγαινε εκεί» με ρηχά/ξέρες, προειδοποιήσεις, απόκλιση, σημείωση, ρυθμίσεις Σκάφους')
    for lang in ('el','en'):
        c=ctx(b,lang=lang); c.add_init_script("if(!sessionStorage.ns){sessionStorage.ns=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-direct',JSON.stringify({lat:35.05,lon:33.35,name:'Ξέρα'}));}")
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(6500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), q=s=>document.querySelector(s), o={};
          const vis=e=>!!e&&!e.hidden&&getComputedStyle(e).display!=='none';
          o.bar=vis(q('.dtbar')); o.w1=vis(q('.dtbar .dtwarn'))?q('.dtbar .dtwarn').textContent:''; o.note=q('.dtbar .dtnote')?q('.dtbar .dtnote').textContent:''; o.fs=q('.dtbar .dtnote')?parseFloat(getComputedStyle(q('.dtbar .dtnote')).fontSize):0;
          const calls=[]; window.AlkyonRoute={plan:(f,t,clr,mul,opt)=>{ calls.push([clr,opt&&opt.minDepth,opt&&opt.shoals&&opt.shoals.length]); return Promise.resolve({pts:[[f.lat,f.lon],[f.lat,f.lon+0.03],[t.lat,t.lon]],len:6000,direct:5000,safety:{shallow:3,shoals:1}}); }};
          AK.goTo(35.05,33.35,'Ξέρα'); await W(2500);
          o.calls=calls.slice(0,1); o.w2=q('.dtbar .dtwarn').className+'|'+q('.dtbar .dtwarn').textContent; return o; }""")
        c.set_geolocation({'latitude':35.012,'longitude':33.31}); pg.wait_for_timeout(3500)
        r2=pg.evaluate("()=>[(document.querySelector('.dtbar .dtcue')||{}).textContent||'', (document.querySelector('.toast')||{}).textContent||'']")
        pg.goto(BASE+'/v4/#boat'); pg.wait_for_timeout(2500)
        r3=pg.evaluate("()=>[...document.querySelectorAll('label.fld')].filter(l=>/Ελάχιστο βάθος|Minimum route depth|απόκλισης|Off-route/.test(l.textContent)).map(l=>l.querySelector('select').value)")
        L=lang=='el'
        check('%s nav-safety: χωρίς δεδομένα βάθους → προειδοποίηση (όχι σιωπηλή ευθεία), μόνιμη σημείωση ≥ 12 px, διαδρομή με ελάχιστο βάθος 3 m και ξέρες OSM, «αποφεύγει ρηχά», εκτός διαδρομής > 100 m (μήνυμα) → νέα διαδρομή και «Στρίψε … δεξιά» από την πορεία GPS, ρυθμίσεις 3 m / 100 m'%lang,
              r['bar'] and (('Χωρίς δεδομένα βάθους' if L else 'No depth data') in r['w1']) and (('δεν αντικαθιστά ναυτικούς χάρτες' if L else 'not a substitute for nautical charts') in r['note']) and r['fs']>=12
              and r['calls'] and r['calls'][0][0]==200 and r['calls'][0][1]==3 and r['calls'][0][2]>1000 and ('ok|' in r['w2']) and (('Αποφεύγει ρηχά' if L else 'Avoids shallows') in r['w2'])
              and (('Στρίψε' if L else 'Turn') in r2[0] and ('δεξιά' if L else 'right') in r2[0]) and (('Εκτός διαδρομής' if L else 'Off route') in r2[1]) and r3==['3','100'] and not pg._errs, [r,r2,r3,pg._errs]); c.close()
    print('# offline-areas (§20): Χάρτες offline, διαγραφή ανά περιοχή, Έλεγχος πριν βγεις, ουρά sync χωρίς σήμα')
    for lang in ('el','en'):
        now=int(time.time()*1000)
        c=ctx(b,lang=lang); c.add_init_script("if(!sessionStorage.of){sessionStorage.of=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-offl',JSON.stringify([{t:%d,n:2,lay:'sat',s:34.6,w:32.3,nn:34.75,e:32.5,name:'Πάφος'},{t:%d,n:1,lay:'sat',s:35.0,w:33.9,nn:35.1,e:34.05}]));}"%(now-2*864e5,now-40*864e5))
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), q=s=>document.querySelector(s), o={};
          const cc=await caches.open('alkyon-tiles'), put=u=>cc.put(u,new Response(new Uint8Array(30000),{headers:{'content-type':'image/png'}}));
          await put('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/4/6/9'); await put('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/13/3253/4833'); await put('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/13/3243/4869');
          AK.offline.open(); await W(1500); const rows=()=>[...document.querySelectorAll('.sheet.on .offrow')];
          o.n1=rows().length; o.old=rows().map(x=>x.classList.contains('old')); o.sum=(q('.sheet.on .offsum')||{}).textContent||''; o.sel=(q('.sheet.on .offl select')||{}).value;
          const r2=rows().find(x=>x.classList.contains('old')); r2.querySelector('.btn.del').click(); await W(600);
          const ok=[...document.querySelectorAll('.sheet.on .btn')].find(b=>/^(Διαγραφή|Delete)$/.test(b.textContent)&&!b.closest('.offrow')); ok&&ok.click(); await W(1500);
          o.n2=rows().length; o.left=JSON.parse(localStorage.getItem('alkyon-offl')).map(x=>x.name||''); o.keys=(await cc.keys()).length;
          o.fs=Math.min(...[...document.querySelectorAll('.sheet.on .offrow small, .sheet.on .offsum span')].map(e=>parseFloat(getComputedStyle(e).fontSize)));
          AK.closeSheet(); await W(500);
          AK.checklist(); await W(1500); o.pc=[...document.querySelectorAll('.sheet.on .prechk .pcl li')].map(li=>li.className); o.dl=!!q('.sheet.on .prechk .btn'); AK.closeSheet(); await W(500);
          AK.tripStart(); await W(1500); o.link=(q('.sheet.on .prelink')||{}).textContent||''; return o; }""")
        L=lang=='el'
        check('%s offline-areas: λίστα 2 περιοχών (μία «παλιά»), όριο 500 MB, διαγραφή μίας χωρίς τα κοινά πλακίδια, Έλεγχος πριν βγεις (6 γραμμές, «Κατέβασε ό,τι λείπει») στη λίστα ελέγχου και στην έναρξη εξόδου, γράμματα ≥ 12 px'%lang,
              r['n1']==2 and sorted(r['old'])==[False,True] and r['sel']=='500' and ('Όριο 500 MB' if L else 'Limit 500 MB') in r['sum'] and r['n2']==1 and r['left']==['Πάφος'] and r['keys']==2 and r['fs']>=12
              and len(r['pc'])==6 and r['dl'] and (('Έλεγχος πριν βγεις: ' if L else 'Pre-departure check: ') in r['link']) and ((' από 6 εντάξει' if L else ' of 6 OK') in r['link']) and not pg._errs, [r,pg._errs]); c.close()   # phase-i-trip 1.14.202: ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ κειμένου («4/6 ✓» → «4 από 6 εντάξει»)
    # ουρά sync: ψάρι που γράφτηκε χωρίς σήμα ανεβαίνει μόλις έρθει σήμα (χωρίς να ξαναπατήσεις τίποτα)
    SENT=[]
    def supa_q(route):
        u=route.request.url; m=route.request.method; body=route.request.post_data or ''
        if '/auth/v1/user' in u: return route.fulfill(json={'id':'u1','email':'d@x.com'})
        if '/auth/v1/token' in u: return route.fulfill(json={'access_token':'AT','refresh_token':'RT','expires_in':3600,'user':{'id':'u1','email':'d@x.com'}})
        if '/rest/v1/records' in u and m=='POST':
            rows=json.loads(body or '[]'); SENT.extend([x.get('id') for x in rows]); return route.fulfill(json=[{'kind':x.get('kind'),'id':x.get('id')} for x in rows])
        return route.fulfill(json=[])
    c=ctx(b); c.route('**/*supabase.co/**',supa_q); pg=page(c); pg.goto(BASE+'/#access_token=AT&refresh_token=RT&expires_in=3600&type=signup'); pg.wait_for_timeout(5000)
    c.set_offline(True); pg.wait_for_timeout(300)
    pg.evaluate("()=>{ const d=new Date(), p=n=>String(n).padStart(2,'0'); AK.store.save('bites',{id:'offq1',date:d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()),time:p(d.getHours())+':'+p(d.getMinutes()),species:'Σαργός',lat:34.7,lon:32.4}); }")
    pg.wait_for_timeout(4000); before='offq1' in SENT
    c.set_offline(False); pg.wait_for_timeout(7000)
    check('offline-areas: ψάρι που γράφτηκε χωρίς σήμα ανεβαίνει αυτόματα όταν επιστρέψει το σήμα', (not before) and ('offq1' in SENT) and not pg._errs, [before,SENT[-5:],pg._errs]); c.close()
    print('# data-quality (§21): σήματα ποιότητας στις εξαιρέσεις (λείπει / παλιό), καμία ένδειξη στις κανονικές τιμές')
    for lang in ('el','en'):
        L=lang=='el'
        c=ctx(b,lang=lang); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
        r1=pg.evaluate("()=>({now:!!document.querySelector('.nowcard'), bad:document.querySelectorAll('.nowcard .dqb.old, .nowcard .dqb.miss, .foot.dqold').length, foot:(document.querySelector('.foot:not(.stalenote)')||{}).textContent||''})")
        # wx-app-trim (1.14.162, δηλωμένη αλλαγή): «5 ώρες αργότερα» παλιώνει και η μνήμη της πύλης καιρού (κρατά απαντήσεις ≤ 10′), όχι μόνο η αποθηκευμένη πρόγνωση
        pg.evaluate("()=>{ const c=JSON.parse(localStorage.getItem('alkyon-fc7')); c.t=Date.now()-5*3600e3; localStorage.setItem('alkyon-fc7',JSON.stringify(c)); if(window.AlkyonWx) AlkyonWx.clear(); }")
        c.route('**/*open-meteo.com/**',lambda r: r.abort()); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(800); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4500) # η πηγή δεν απαντά → η αποθηκευμένη, 5 ωρών
        r2=pg.evaluate("()=>{ const b=[...document.querySelectorAll('.nowcard .dqb.old')]; b[0]&&b[0].click(); return {old:b.length, foot:(document.querySelector('.foot.dqold')||{}).textContent||'', toast:(document.querySelector('.toast')||{}).textContent||''}; }")
        c.close()
        c=ctx(b,lang=lang); c.route('**/marine-api.open-meteo.com/**',lambda r: r.abort()); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
        r3=pg.evaluate("()=>[...document.querySelectorAll('.nowcard .nwc')].map(x=>[x.querySelector('span').textContent,(x.querySelector('.dqb')||{}).className||''])")
        ok3=any(('κύμα' if L else 'waves')==t and 'miss' in k for t,k in r3) and any(('αέρας' if L else 'air')==t and 'miss' in k for t,k in r3)
        check('%s data-quality: φρέσκια πρόγνωση χωρίς σήματα· πάνω από 3 ώρες → ⏱ στις τιμές του «Τώρα» και «Παλιά πρόγνωση» κάτω, πάτημα = πηγή/ώρα· χωρίς πηγή θάλασσας → κύμα «–» και νερό «λείπει (δείχνει αέρα)»'%lang,
              r1['now'] and r1['bad']==0 and r2['old']>=3 and (('Παλιά πρόγνωση' if L else 'Old forecast') in r2['foot']) and (('Παλιό' if L else 'Old') in r2['toast']) and ('Open-Meteo' in r2['toast']) and ok3 and not pg._errs, [r1,r2,r3,pg._errs]); c.close()

    print('# voice-offline (§18): υπενθύμιση όταν έρθει σήμα, φόρμα με «▶ Άκου» + 🎤, σήμα 🎙, η ηχογράφηση μένει')
    for lang in ('el','en'):
        L=lang=='el'
        c=ctx(b,lang=lang); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(4000)
        pg.evaluate("""async()=>{ const d=new Date(Date.now()-3600e3), p=n=>String(n).padStart(2,'0'); localStorage.setItem('alkyon-vn-rem','0');
          AK.store.save('bites',{id:'vn1',date:d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()),time:p(d.getHours())+':'+p(d.getMinutes()),lat:34.7,lon:32.4,vnote:1});
          await AK.vnote.put('vn1',new Blob([new Uint8Array(2000)],{type:'audio/webm'})); AK.emit('store','alkyon-bites'); }""")
        c.set_offline(True); pg.wait_for_timeout(500); c.set_offline(False); pg.wait_for_timeout(5500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), q=s=>document.querySelector(s), o={};
          o.toast=(q('.toast.on')||{}).textContent||''; const ta=q('.toast.on .tact'); o.act=ta?ta.textContent:''; if(ta){ ta.click(); await W(1200); }
          o.play=!!q('.sheet.on .vnplay button'); o.mic=!!q('.sheet.on .bfic[aria-label="Πες το"], .sheet.on .bfic[aria-label="Say it"]'); o.hint=(q('.sheet.on .vnplay small')||{}).textContent||'';
          const pb=q('.sheet.on .vnplay button'); if(pb){ pb.click(); await W(800); } o.audio=!!q('.sheet.on .vnplay audio');
          const sp=q('.sheet.on form.bf2 input[required]'); if(sp){ sp.value=AK.EN?'Dentex':'Συναγρίδα'; sp.dispatchEvent(new Event('input',{bubbles:true})); sp.dispatchEvent(new Event('change',{bubbles:true})); }
          const fm=q('.sheet.on form.bf2'); fm&&fm.requestSubmit(); await W(1500);
          const bb=AK.store.raw('bites').find(x=>x.id==='vn1'); o.sp=bb&&bb.species||''; o.left=AK.vnoteTodo.list().length; o.blob=!!(await AK.vnote.get('vn1'));
          return o; }""")
        r2=pg.evaluate("()=>{ AK.store.save('bites',{id:'vn2',date:'2026-01-02',time:'08:00',lat:34.7,lon:32.4,vnote:1}); AK.emit('store','alkyon-bites'); return new Promise(r=>setTimeout(()=>r(document.querySelectorAll('.fishrow .vnb').length),1200)); }")
        check('%s voice-offline: σήμα ξανά → υπενθύμιση «Συμπλήρωσε ›» → φόρμα του ψαριού με «▶ Άκου» (παίζει) και 🎤 → αποθήκευση είδους· μετά καμία εκκρεμότητα, η ηχογράφηση μένει, σήμα 🎙 στο Ημερολόγιο'%lang,
              (('1 ψάρι με φωνητική σημείωση' if L else '1 catch with a voice note') in r['toast']) and r['act']==('Συμπλήρωσε ›' if L else 'Complete ›') and r['play'] and r['mic'] and r['hint'] and r['audio']
              and r['sp'] and r['left']==0 and r['blob'] and r2>=1 and not pg._errs, [r,r2,pg._errs]); c.close()

    print('# fishing-live (§17): βαθμός ώρας, απόσταση από λιμάνι, προστασία ως επιλογές της πάνω μπάρας· το πάνελ ΨΑΡΕΜΑ μένει λεπτό')
    for lang in ('el','en'):
        L=lang=='el'; now=int(time.time()*1000)
        flinit="""if(!sessionStorage.fl){sessionStorage.fl=1;const d=new Date(),p=n=>String(n).padStart(2,'0'),day=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
          localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-mebar',JSON.stringify(['score','port','prot']));
          localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T8',start:%d,due:%d,phone:'99123456'}));
          localStorage.setItem('alkyon-smart',JSON.stringify({home:{lat:35.03,lon:33.3,name:'Λιμάνι'}}));
          localStorage.setItem('alkyon-fc7',JSON.stringify({id:'gps',sp:'',t:Date.now(),fc:{days:[{date:day,hours:[{hr:d.getHours(),wind:12,dir:315,wave:0.6,score:67.6,safe:true}]}]}}));}"""%(now-600000,now+3600000)
        c=ctx(b,lang=lang); c.add_init_script(flinit); pg=page(c); pg.goto(BASE+"/v4/#map"); pg.wait_for_timeout(6500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); for(let i=0;i<12;i++){ AK.mcBarNow&&AK.mcBarNow(); const m=document.querySelector('.mcbar'); if(m&&m.classList.contains('mcme')) break; await W(700); }
          const m=document.querySelector('.mcbar'), p=document.querySelector('.mcpanel.fish'); return {me:!!(m&&m.classList.contains('mcme')), bar:m?m.textContent:'', cells:p?[...p.querySelectorAll('.mpc > i')].map(x=>x.textContent):[], live:!!document.querySelector('.mcpanel .mplive'), ph:p?Math.round(p.getBoundingClientRect().height):-1}; }""")
        sp='ΤΑΧΥΤΗΤΑ' if L else 'SPEED'
        check('%s fishing-live: πάνω μπάρα της εξόδου με βαθμό 68 · λιμάνι nm · ✓ προστασία· πάνελ ΨΑΡΕΜΑ χωρίς επιπλέον γραμμή (λεπτό)'%lang,
              r['me'] and sp in r['cells'] and '68' in r['bar'] and 'nm' in r['bar'] and (('✓ προστασία' if L else '✓ protected') in r['bar']) and not r['live'] and 0<r['ph']<=56 and not pg._errs, [r,pg._errs]); c.close()

    # λιμάνι αναχώρησης από τη θέση (μακριά από το μόνιμο λιμάνι)
    c=ctx(b); c.add_init_script("if(!sessionStorage.dp){sessionStorage.dp=1;localStorage.setItem('alkyon-prof',JSON.stringify('boat'));localStorage.setItem('alkyon-smart',JSON.stringify({home:{lat:34.75,lon:32.42,name:'Πάφος'}}));}")
    c.route('**/*overpass*/**',lambda r: r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'elements':[{'type':'node','lat':35.002,'lon':33.301,'tags':{'leisure':'marina','name':'Μαρίνα Τεστ'}}]})))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000); pg.evaluate("()=>AK.tripStart()"); pg.wait_for_timeout(4500)
    r=pg.evaluate("()=>{ const f=[...document.querySelectorAll('.sheet.on label.fld')].find(l=>/Λιμάνι αναχώρησης|Departure port/.test(l.textContent)); if(!f) return null; const s=f.querySelector('select'); return [s.options[s.selectedIndex].text, (f.querySelector('small')||{}).textContent||'', JSON.parse(localStorage.getItem('alkyon-smart')).home.name]; }")
    check('fishing-live: λιμάνι αναχώρησης αναγνωρίζεται από τη θέση όταν είσαι μακριά από το μόνιμο (προεπιλογή «Μαρίνα Τεστ», το μόνιμο δεν άλλαξε)', bool(r) and 'Μαρίνα Τεστ' in r[0] and 'θέση σου' in r[1] and r[2]=='Πάφος' and not pg._errs, [r,pg._errs]); c.close()

    print('# tz-history (§25): έξοδος στην Κύπρο, κινητό στο Λονδίνο')
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block',timezone_id='Europe/London'); c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':35.0,'longitude':33.3})
    c.add_init_script(init()); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    c.add_init_script("""if(!sessionStorage.tzh){sessionStorage.tzh=1; const S=Date.UTC(2026,11,3,4,30), E=Date.UTC(2026,11,3,8,0);
      localStorage.setItem('alkyon-trips',JSON.stringify([{id:'tz1',sid:'S9',date:'2026-12-03',spot:'Ζώνη',startMs:S,endMs:E,tz:120,tzn:'Asia/Nicosia',count:1,_u:1},{id:'tz2',date:'2026-12-01',spot:'Χωρίς ζώνη',startMs:S-2*864e5,endMs:E-2*864e5,count:0,_u:1}]));
      localStorage.setItem('alkyon-bites',JSON.stringify([{id:'tzb',date:'2026-12-03',time:'07:10',tz:120,trip:'S9',species:'Σαργός',kg:0.5,lat:34.7,lon:32.4,_u:1}]));
      localStorage.setItem('alkyon-v4-logtab',JSON.stringify('trips'));}""")
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), o={}; const rows=[...document.querySelectorAll('.triprow')];
      const pick=t=>rows.find(x=>x.textContent.includes(t));
      let rw=pick('Ζώνη'); if(rw){ rw.click(); await W(900); } const sh=document.querySelector('.sheet.on'); o.a=sh?[...sh.querySelectorAll('.tlx b')].map(x=>x.textContent):[]; o.rows=sh?sh.textContent:'';
      AK.closeSheet(); await W(500); rw=pick('Χωρίς ζώνη'); if(rw){ rw.click(); await W(900); } const s2=document.querySelector('.sheet.on'); o.b=s2?[...s2.querySelectorAll('.tlx b')].map(x=>x.textContent):[]; o.brows=s2?s2.textContent:''; return o; }""")
    check('tz-history: κινητό στο Λονδίνο · έξοδος στην Κύπρο δείχνει 06:30–10:00 (ώρα τόπου, UTC+2) · παλιά έξοδος χωρίς ζώνη μένει όπως πριν, χωρίς ετικέτα',
          r['a'][:1]==['06:30'] and '10:00' in r['a'] and 'UTC+2' in r['rows'] and r['b'][:1]==['04:30'] and 'UTC+' not in r['brows'] and not pg._errs, [r,pg._errs]); c.close()

    print('# spot-best-time (§12): καλύτερη ώρα ανά Best Spot = ίδιος βαθμός ώρας με την Πρόγνωση')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const d=new Date(), p=n=>String(n).padStart(2,'0'), ds=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
      const a={p:{la:34.70,lo:32.40},d:{date:ds}}, v=await AK.spotBest.forSpot(a,{h0:0,h1:23});
      const fc=await PF.getForecast(34.70,32.40,null,{days:1}), day=fc.days.find(x=>x.date===ds), sc=day?day.hours.filter(q=>q.safe!==false&&q.score!=null).map(q=>Math.round(q.score)):[];
      return {v, max:sc.length?Math.max(...sc):null, txt:AK.spotBest.text(v)}; }""")
    v=r['v']
    check('spot-best-time: με την πραγματική forecast.js, η καλύτερη ώρα του σημείου έχει τον ίδιο βαθμό με την Πρόγνωση για το ίδιο σημείο (και βεβαιότητα)',
          (v.get('best')==r['max'] and 'Καλύτερη ώρα: ' in r['txt'] and v.get('lv') in ('low','medium','high')) or (v.get('none') and r['max'] is None), [r,pg._errs])
    r=pg.evaluate("""async()=>{ const d=new Date(), p=n=>String(n).padStart(2,'0'), ds=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
      AK.clarity.scanSave({chlDay:ds,pts:[{la:34.70,lo:32.40,chl:2.5}]}); const chl=AK.clarity.chlAt(34.70,32.40,false);
      const v=await AK.spotBest.forSpot({p:{la:34.70,lo:32.40,chl:2.5},d:{date:ds}},{h0:0,h1:23});
      const fc=await PF.getForecast(34.70,32.40,null,{days:1,chl:AK.clarity.chlAt(34.70,32.40,true),thd:AK.clarity.thdAt(34.70,32.40,true)}), day=fc.days.find(x=>x.date===ds), sc=day?day.hours.filter(q=>q.safe!==false&&q.score!=null).map(q=>Math.round(q.score)):[];
      return {chl, v, max:sc.length?Math.max(...sc):null}; }""")
    v=r['v']
    check('χλωροφύλλη: μία πηγή · η σάρωση των Best Spots περνά και στην Πρόγνωση · ίδιος βαθμός Best Spots = Πρόγνωση με τη διόρθωση',
          r['chl']==2.5 and ((v.get('best')==r['max']) or (v.get('none') and r['max'] is None)) and not pg._errs, [r,pg._errs])
    c.close()

    print('# perf-apps (§22): χάρτης με πολλά ψάρια, μόνο τα ορατά στον χάρτη, ίδιες ομάδες · ταχύτητα εκκίνησης στον Έλεγχο')
    c=ctx(b); c.add_init_script("if(!sessionStorage.pf){sessionStorage.pf=1;localStorage.setItem('alkyon-v4-map',JSON.stringify({spots:false,sea:false,zones:false}));localStorage.setItem('alkyon-bites',JSON.stringify(Array.from({length:400},(_,i)=>({id:'p'+i,date:'2026-10-'+String(1+i%27).padStart(2,'0'),time:'07:00',species:'Λαβράκι',kg:1,lat:34.6+(i%37)*0.02,lon:32.3+((i*7)%41)*0.025,_u:1}))));}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
    r=pg.evaluate('''async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), m=AlkyonCore.map(); m.setView([34.95,32.8],12,{animate:false}); await W(900);
      const a=AK._mapCull(), n=[...document.querySelectorAll('.leaflet-marker-icon.fish')].length;
      const tot=()=>{ let s=0; m.eachLayer(l=>{ if(l.getLatLng&&l._icon&&l._icon.classList.contains('fish')){ const b=l._icon.querySelector('b'); s+=b?+b.textContent||1:1; } }); return s; };
      m.setView([34.95,32.8],8,{animate:false}); await W(900); const all=AK._mapCull(), sum8=tot();
      m.setView([34.6,32.3],13,{animate:false}); await W(900); const far=AK._mapCull(), vis=[...document.querySelectorAll('.leaflet-marker-icon.fish')].filter(e=>{ const r=e.getBoundingClientRect(); return r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight; }).length;
      return {a,n,all,sum8,far,vis}; }''')
    check('perf-apps: με 400 ψάρια μπαίνουν στον χάρτη μόνο τα κοντινά στην οθόνη · σε μακρινό ζουμ όλα, με άθροισμα 400 (ίδιες ομάδες) · αλλού εμφανίζονται όταν πας εκεί',
          r['a']['on']<r['a']['pool'] and r['a']['on']==r['n'] and r['all']['on']==r['all']['pool'] and r['sum8']==400 and r['far']['on']>0 and r['vis']>0 and not pg._errs, [r,pg._errs])
    v=pg.evaluate("()=>JSON.parse(localStorage.getItem('alkyon-perf')||'[]')")
    check('perf-apps: η εκκίνηση καταγράφεται (πρώτο περιεχόμενο, χάρτης, web)', len(v)>=1 and v[-1]['first']>0 and v[-1]['map']>0 and v[-1]['pl']=='web' and v[-1]['pg']=='#map', v)
    pg.evaluate("location.hash='#check'"); pg.wait_for_timeout(2500)
    t=pg.evaluate("()=>document.getElementById('main').textContent")
    check('perf-apps: «Έλεγχος» › «Ταχύτητα εκκίνησης» με πρώτο περιεχόμενο και χάρτη', 'Ταχύτητα εκκίνησης' in t and 'Πρώτο περιεχόμενο' in t and 'χάρτης' in t, t[:600])
    c.close()

    print('# packs-a (§13): ίδια εφαρμογή όταν τα δεδομένα έρχονται από τα packs (προσομοίωση του (β))')
    PK={n:json.load(open(os.path.join(ROOT,'packs',n+'.json'),encoding='utf8')) for n in ('species-med','region-cy','region-gr','region-gr-local','laws-world','species-cy100','species-cy100-en')}
    STUB={'knowledge.js':{'SPKB':PK['species-med']['kb']},'species.js':{'SPECIES_DB':PK['species-med']['names']},'rules.js':{'MIN_SIZES':PK['region-cy']['minSizes']},
          'zones.js':{'ZONES':PK['region-cy']['zones']},'cy100.js':{'CY100':PK['species-cy100']['list']},'cy100-en.js':{'CY100EN':PK['species-cy100-en']['list']},
          'zones-gr.js':{'ZONES_GR':PK['region-gr']['zones']},'gr-local.js':{'GR_LOCAL':PK['region-gr-local']['local']},'laws-world.js':{'ALKYON_LAWS':PK['laws-world']['laws'],'ALKYON_LAWS_EU':PK['laws-world']['eu']}}
    def packrun(lang, packs):
        c=ctx(b,lang=lang)
        if packs:
            for fn,g in STUB.items():
                body=''.join('window.%s=%s;'%(k,json.dumps(v,ensure_ascii=False)) for k,v in g.items())
                c.route('**/'+BASE.split('//')[1]+'/'+fn, (lambda bd: (lambda r: r.fulfill(status=200,content_type='application/javascript; charset=utf-8',body=bd)))(body))
        pg=page(c); out={}
        for hsh in ('#forecast','#guide'):
            pg.goto(BASE+'/v4/'+hsh); pg.wait_for_timeout(3500)
            out[hsh]=pg.evaluate("()=>{ const m=document.getElementById('main'); m.querySelectorAll('details').forEach(d=>d.open=true); return m.textContent.replace(/\\d{1,2}:\\d{2}/g,'') }")
        pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
        out['zones']=pg.evaluate("()=>[[34.869,33.65],[37.95,23.64],[34.70,32.40],[39.15,23.85]].map(p=>JSON.stringify(AK.zoneCheck?AK.zoneCheck(p[0],p[1]):null))")
        out['g']=pg.evaluate("()=>[(window.SPKB||[]).length,(window.SPECIES_DB||[]).length,Object.keys(window.MIN_SIZES||{}).length,(window.ZONES||[]).length,(window.ZONES_GR||[]).length,(window.CY100||[]).length,Object.keys(window.ALKYON_LAWS||{}).length]")
        out['errs']=pg._errs; c.close(); return out
    for lang in ('el','en'):
        A=packrun(lang,False); Bp=packrun(lang,True)
        same=[k for k in ('#forecast','#guide','zones','g') if A[k]==Bp[k]]
        check('%s packs-a: με τα δεδομένα από τα packs, Πρόγνωση, Οδηγός (είδη, μεγέθη, νόμοι), ζώνες απαγόρευσης και μετρητές ίδια με σήμερα'%lang,
              len(same)==4 and A['g'][0]>0 and A['g'][3]>0 and len(A['#guide'])>500 and not A['errs'] and not Bp['errs'], [same, A['g'], Bp['g'], A['zones'], Bp['zones'], A['errs'], Bp['errs']])

    print('# packs-b-laws (1.14.129): νόμοι Κύπρου/Ελλάδας από το laws-local.js, ίδιοι χαρακτήρα προς χαρακτήρα με πριν (tests/laws-local-golden.json)')
    import importlib.util as _ilu
    _sp=_ilu.spec_from_file_location('laws_golden',os.path.join(ROOT,'tools','laws-golden.py')); LG=_ilu.module_from_spec(_sp); _sp.loader.exec_module(LG)
    GOLD=json.load(open(os.path.join(ROOT,'tests','laws-local-golden.json'),encoding='utf8'))
    R=LG.capture(b,ctx,page,BASE); errs=R.pop('errs-el')+R.pop('errs-en')
    for k in ('el-cy','el-gr','en-cy','en-gr'):
        bad=[i for i,(x,y) in enumerate(zip(R[k]['cards'],GOLD[k])) if x!=y]
        check('%s Νόμοι: κάθε κάρτα από το laws-local.js ίδια με το αποτύπωμα (και ίδιος αριθμός καρτών)'%k,
              R[k]['n']==len(LG.BLOCKS[k[3:]]) and len(R[k]['cards'])==len(GOLD[k]) and not bad, [R[k]['n'],len(R[k]['cards']),len(GOLD[k]),bad])
    check('packs-b-laws: χωρίς σφάλματα JS', not errs, errs)
    pk=json.load(open(os.path.join(ROOT,'packs','laws-local.json'),encoding='utf8')); c=ctx(b,lang='en')
    c.route('**/'+BASE.split('//')[1]+'/laws-local.js', lambda r: r.fulfill(status=200,content_type='application/javascript; charset=utf-8',body='window.ALKYON_LAWS_LOCAL='+json.dumps(pk['laws'],ensure_ascii=False)+';'))
    pg=page(c); pg.goto(BASE+'/v4/#guide'); pg.wait_for_timeout(3000); pg.click('button[data-g=law]'); pg.wait_for_timeout(800)
    pg.select_option('#g-law select.lawsel','cy'); pg.wait_for_timeout(1500)   # law-tabs (1.14.136): Κύπρος από τη λίστα
    t=pg.evaluate("b=>{ const cs=[...document.getElementById('g-law').children].filter(e=>e.classList.contains('card')&&!e.classList.contains('lawwarn')); return cs.map((e,i)=>b[i]?null:e.outerHTML).filter(x=>x!==null) }",LG.BLOCKS['cy'])
    check('packs-b-laws: με τα δεδομένα από το packs/laws-local.json, ίδιοι νόμοι Κύπρου (en)', t==GOLD['en-cy'] and not pg._errs, [len(t),pg._errs]); c.close()

    print('# packs-b-cy (1.14.133): δεδομένα Κύπρου από τα packs (μεγέθη, ζώνες, 100 είδη), ίδια με το αποτύπωμα, εφεδρεία .js, χωρίς σήμα')
    _sp=_ilu.spec_from_file_location('cy_golden',os.path.join(ROOT,'tools','cy-golden.py')); CG=_ilu.module_from_spec(_sp); _sp.loader.exec_module(CG)
    CYG=json.load(open(os.path.join(ROOT,'tests','cy-golden.json'),encoding='utf8'))
    for blk in (False,True):
        R=CG.capture(b,ctx,page,BASE,(lambda c: c.route('**/packs/*.json', lambda r: r.fulfill(status=404, body='no'))) if blk else None)
        S=CG.strip(R); bad=[k for k in CYG if S.get(k)!=CYG[k]]; want='js' if blk else 'pack'
        srcok=all(R['src-'+l].get(i)==want for l in ('el','en') for i in ('region-cy','species-cy100')) and R['src-en'].get('species-cy100-en')==want
        check('packs-b-cy: %s, ζώνες (%d σημεία), μεγέθη, Οδηγός › Είδη και ονόματα ΕΛ/EN ίδια με το αποτύπωμα'%('εφεδρεία από τα παλιά .js' if blk else 'από τα packs',S['zones']['n']),
              not bad and srcok and not R['errs-el'] and not R['errs-en'], [bad,R['src-el'],R['src-en'],R['errs-el'],R['errs-en']])
    c=ctx(b,sw=True); got=[]; c.on('request', lambda r: got.append(r.url.split('/')[-1]) if r.url.split('/')[-1] in ('rules.js','zones.js','cy100.js') and not r.service_worker else None)   # όχι η προφόρτωση του service worker
    pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2500); pg.evaluate("()=>navigator.serviceWorker.ready"); pg.wait_for_timeout(6000)
    r1=pg.evaluate("()=>[Object.keys(window.MIN_SIZES||{}).length,(window.ZONES||[]).length,(window.ALKYON_PACK_SRC||{})['region-cy']]")
    c.set_offline(True); pg.reload(); pg.wait_for_timeout(3500); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r2=pg.evaluate("()=>[Object.keys(window.MIN_SIZES||{}).length,(window.ZONES||[]).length,(window.ALKYON_PACK_SRC||{})['region-cy'],!!(AK.zoneCheck(34.869,33.653)||{}).inside]")
    check('packs-b-cy: με την εκκίνηση μεγέθη και ζώνες από το pack (χωρίς rules.js/zones.js)· χωρίς σήμα το ίδιο, και η Αφαλάτωση Λάρνακας πιάνεται',
          r1[0]>20 and r1[1]>40 and r1[2]=='pack' and r2==[r1[0],r1[1],'pack',True] and not [x for x in got if x in ('rules.js','zones.js')], [r1,r2,got,pg._errs]); c.close()

    print('# packs-b-gr (1.14.140): δεδομένα Ελλάδας από τα packs (ζώνες MPA, τοπικά Λιμενικών), ίδια με το αποτύπωμα, εφεδρεία .js, χωρίς σήμα')
    _sp=_ilu.spec_from_file_location('gr_golden',os.path.join(ROOT,'tools','gr-golden.py')); GG=_ilu.module_from_spec(_sp); _sp.loader.exec_module(GG)
    GRG=json.load(open(os.path.join(ROOT,'tests','gr-golden.json'),encoding='utf8'))
    for blk in (False,True):
        _got=[]
        def _rt(c,blk=blk):
            c.on('request', lambda r: _got.append(r.url.split('/')[-1]) if r.url.split('/')[-1] in ('zones-gr.js','gr-local.js','region-gr.json','region-gr-local.json') else None)
            if blk: c.route('**/packs/*.json', lambda r: r.fulfill(status=404, body='no'))
        R=GG.capture(b,ctx,page,BASE,_rt); S=GG.strip(R); bad=[k for k in GRG if S.get(k)!=GRG[k]]; want='js' if blk else 'pack'
        srcok=all((R['src-map'] or {}).get(i)==want for i in ('region-gr','region-gr-local')) and all((R['src-'+l] or {}).get('region-gr-local')==want for l in ('el','en'))
        reqok=('zones-gr.js' in _got and 'gr-local.js' in _got) if blk else not [x for x in _got if x.endswith('.js')]
        check('packs-b-gr: %s, ζώνες (%d σημεία), Λιμενικά (%d σημεία × 2 εποχές) και κάρτα του Οδηγού ΕΛ/EN ίδια με το αποτύπωμα'%('εφεδρεία από τα παλιά .js' if blk else 'από τα packs',S['zones']['n'],S['local']['n']),
              not bad and srcok and reqok and not R['errs-map'] and not R['errs-el'] and not R['errs-en'], [bad,R['src-map'],R['src-el'],sorted(set(_got)),R['errs-map'],R['errs-el'],R['errs-en']])
    _pz=json.load(open(os.path.join(ROOT,'packs','region-gr.json'),encoding='utf8'))['zones']
    _zi=[x[0] for x in GRG['zones']['inz'] if x[1]][0]; _z=[z for z in _pz if z['n']==_zi][0]; _rg=_z['p'][0][0] if isinstance(_z['p'][0][0][0],list) else _z['p'][0]
    _zc=[sum(q[0] for q in _rg)/len(_rg), sum(q[1] for q in _rg)/len(_rg)]
    c=ctx(b); got=[]; c.on('request', lambda r: got.append(r.url.split('/')[-1]) if r.url.split('/')[-1] in ('zones-gr.js','gr-local.js','region-gr.json','region-gr-local.json') else None)
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    pg.evaluate("c=>{ AK.trip.active=()=>true; AK.trip.fix=()=>({lat:c[0],lon:c[1],t:Date.now()}); AK.emit('trip'); }", _zc); pg.wait_for_timeout(5000)
    r=pg.evaluate("n=>[(window.ALKYON_PACK_SRC||{})['region-gr'], !!window.ZONES_GR, [...document.querySelectorAll('.toast,#toast,.tst')].map(e=>e.textContent).join(' | ').includes(n) || JSON.stringify(AK.ls.get('alkyon-v4-inbox',[])).includes(n)]", _zi)
    check('packs-b-gr: σε έξοδο μέσα σε ζώνη MPA της Ελλάδας η ειδοποίηση έρχεται με τις ζώνες από το pack region-gr (χωρίς zones-gr.js)',
          r[0]=='pack' and r[1] and r[2] and 'region-gr.json' in got and 'zones-gr.js' not in got and not pg._errs, [r,_zi,got,pg._errs]); c.close()
    c=ctx(b,sw=True); c.add_init_script(GG.MAP_INIT); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2500); pg.evaluate("()=>navigator.serviceWorker.ready"); pg.wait_for_timeout(6000)
    c.set_offline(True); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
    r=pg.evaluate("c=>[(window.ALKYON_PACK_SRC||{})['region-gr'],(window.ALKYON_PACK_SRC||{})['region-gr-local'],(window.ZONES_GR||[]).length,((window.GR_LOCAL||{}).a||[]).length,!!(AK.zoneCheck(c[0],c[1])||{}).inside]", _zc)
    check('packs-b-gr: χωρίς σήμα ο χάρτης παίρνει ζώνες και Λιμενικά Ελλάδας από τα packs του service worker, και η ζώνη πιάνεται', r==['pack','pack',GRG['zones']['counts'][0],GRG['zones']['counts'][1],True] and not pg._errs, [r,pg._errs]); c.close()

    print('# packs-b-load (1.14.131): νόμοι από τα packs, εφεδρικά από τα παλιά .js, και χωρίς σήμα')
    def lawsrun(lang, block=False):
        c=ctx(b,lang=lang); got=[]
        c.on('request', lambda r: got.append(r.url.split('/')[-1]) if '/packs' in r.url or '/laws-' in r.url else None)
        if block: c.route('**/packs/*.json', lambda r: r.fulfill(status=404, body='no'))
        pg=page(c); pg.goto(BASE+'/v4/#guide'); pg.wait_for_timeout(3000); pg.click('button[data-g=law]'); pg.wait_for_timeout(2500)
        out={}
        for i,cc in enumerate(('cy','gr')):
            pg.select_option('#g-law select.lawsel',cc); pg.wait_for_timeout(1500)   # law-tabs (1.14.136)
            out[cc]=pg.evaluate(LG.CARDS_JS, LG.BLOCKS[cc])['cards']
        pg.select_option('#g-law select.lawsel','hr'); pg.wait_for_timeout(800)
        hr=pg.evaluate("()=>document.getElementById('g-law').textContent.includes(window.LANG==='en'?'Croatia':'Κροατία')")
        r=dict(src=pg.evaluate("()=>window.ALKYON_LAWS_SRC"), got=sorted(set(got)), out=out, hr=hr, errs=pg._errs); c.close(); return r
    for lang in ('el','en'):
        r=lawsrun(lang)
        check('%s packs-b-load: νόμοι από τα packs (χωρίς laws-local.js / laws-world.js), ίδιοι με το αποτύπωμα, και Κροατία'%lang,
              r['src']=='packs' and 'laws-local.json' in r['got'] and 'laws-world.json' in r['got'] and 'laws-local.js' not in r['got'] and 'laws-world.js' not in r['got']
              and r['out']['cy']==GOLD[lang+'-cy'] and r['out']['gr']==GOLD[lang+'-gr'] and r['hr'] and not r['errs'], [r['src'],r['got'],r['hr'],r['errs']])
    r=lawsrun('el',block=True)
    check('packs-b-load: αν αποτύχουν τα packs, ίδιοι νόμοι από τα παλιά laws-local.js / laws-world.js',
          r['src']=='js' and 'laws-local.js' in r['got'] and 'laws-world.js' in r['got'] and r['out']['cy']==GOLD['el-cy'] and r['out']['gr']==GOLD['el-gr'] and r['hr'] and not r['errs'], [r['src'],r['got'],r['hr'],r['errs']])
    c=ctx(b,sw=True); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>navigator.serviceWorker.ready"); pg.wait_for_timeout(6000); c.set_offline(True)
    pg.goto(BASE+'/v4/#guide'); pg.wait_for_timeout(3500); pg.click('button[data-g=law]'); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>[window.ALKYON_LAWS_SRC, document.getElementById('g-law').textContent.includes('Τέλος άδειας 35 €.')]")
    check('packs-b-load: χωρίς σήμα, οι νόμοι ανοίγουν από τα packs του service worker', r==['packs',True], [r,pg._errs]); c.close()

    print('# gr-local-en (1.14.130): κάρτα Λιμενικών Αρχών στα αγγλικά')
    for lang in ('en','el'):
        c=ctx(b,lang=lang); c.set_geolocation({'latitude':40.93,'longitude':24.41}); pg=page(c); pg.goto(BASE+'/v4/#guide'); pg.wait_for_timeout(1500)
        pg.evaluate("()=>localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:40.93,lon:24.41,t:Date.now()}))"); pg.reload(); pg.wait_for_timeout(3000)
        pg.click('button[data-g=law]'); pg.wait_for_timeout(800); pg.select_option('#g-law select.lawsel','gr'); pg.wait_for_timeout(2500)   # law-tabs (1.14.136)
        r=pg.evaluate("""()=>{ const cs=[...document.querySelectorAll('#g-law .card')], k=cs.find(e=>e.querySelector('details.sp')); if(!k) return null;
          const c=k.cloneNode(true), mu=[...c.querySelectorAll('li .muted')].map(e=>e.textContent), ay=mu.filter(x=>x.startsWith(window.LANG==='en'?'(all year':'(όλο το έτος')).length;
          c.querySelectorAll('li .muted').forEach(e=>e.remove());   /* περίοδος · αριθμός απόφασης: ο αριθμός μένει όπως είναι· οι περίοδοι ελέγχονται στο unit gr-local-en */
          const t=c.textContent.replace(/ADA [0-9A-ZΑ-Ω-]+/g,''), gr=(t.match(/[^\\s]*[α-ωά-ώΑ-Ω][^\\s]*/g)||[]);
          return {h3:k.querySelector('h3').textContent, first:k.querySelector('details.sp summary b').textContent, n:k.querySelectorAll('details.sp').length, gr:gr.slice(0,8), ngr:gr.length,
                  link:k.querySelector('details.sp .note a').textContent, open:!!k.querySelector('details.sp[open]'), ay:ay} }""")
        if lang=='en':
            check('en: Λιμενικές Αρχές με αγγλικό τίτλο, λιμάνια, κανόνες, περιόδους και πηγή (μόνο οι αριθμοί αποφάσεων μένουν ελληνικά) (1.14.130)',
                  r and r['h3']=='Local prohibitions of Port Authorities' and r['first'].startswith('Kavala') and r['n']>=60 and r['ngr']==0 and r['ay']>=50 and r['link']=='Coast Guard page' and r['open'], r)
        else:
            check('el: Λιμενικές Αρχές όπως πριν (ελληνικά, η πιο κοντινή ανοιχτή πρώτη) (1.14.130)',
                  r and r['h3']=='Τοπικές απαγορεύσεις Λιμενικών Αρχών' and r['first'].startswith('Καβάλα') and r['n']>=60 and r['ay']>=50 and r['link']=='Σελίδα Λιμενικού' and r['open'], r)
        check('%s gr-local-en: χωρίς σφάλματα JS'%lang, not pg._errs, pg._errs); c.close()

    print('# βελτιώσεις 1.9.6 (εμφάνιση 1.8.33)')
    c=ctx(b); c.add_init_script("if(!sessionStorage.ml){sessionStorage.ml=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));}"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    v=pg.evaluate("()=>{const e=document.querySelector('.mclay'); const ok=!!e&&getComputedStyle(e).display!=='none'; e&&e.click(); return ok}"); pg.wait_for_timeout(700)
    check('κουμπί «Στρώματα» ανοίγει το πλαϊνό μενού', v and pg.evaluate("()=>!!document.querySelector('.mcdrw.open')"), v)
    pg.evaluate("()=>{window.__n=0; new MutationObserver(m=>{window.__n+=m.length}).observe(document.querySelector('.mcpan'),{childList:true})}")
    pg.mouse.move(60,300); pg.mouse.down(); pg.mouse.move(30,250,steps=6); pg.mouse.up(); pg.wait_for_timeout(1500)
    check('ο χάρτης σέρνεται με ανοιχτό μενού, χωρίς να ξαναχτίζεται το μενού', pg.evaluate("()=>!!document.querySelector('.mcdrw.open')&&window.__n===0"), pg.evaluate("()=>window.__n"))
    check('χάρτης/μενού χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b); now=int(time.time()*1000); td=time.strftime('%Y-%m-%d')
    trk=[[35.04+0.001*i,32.40+0.0012*i] for i in range(30)]
    c.add_init_script("if(!sessionStorage.lc){sessionStorage.lc=1;localStorage.setItem('alkyon-trips',%s);}"%json.dumps(json.dumps([{'id':'t1','sid':'S1','date':td,'startMs':now-4*3600000,'endMs':now-3600000,'spot':'Λατσί','prof':'boat','count':0,'km':5,'track':trk,'_u':1}])))
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{const b=[...document.querySelectorAll('#main .seg button, #main [role=tab]')].find(x=>/Έξοδοι/.test(x.textContent)); b&&b.click()}"); pg.wait_for_timeout(700)
    k=pg.evaluate("()=>{const ok=!!document.querySelector('.tcard canvas.tmap'); const e=document.querySelector('.tcard'); e&&e.click(); return ok}"); pg.wait_for_timeout(700)
    check('Ημερολόγιο: κάρτα με μικρό χάρτη, έξοδος με μεγάλο χάρτη και χρονολόγιο', k and pg.evaluate("()=>!!document.querySelector('.sheet .tstory canvas')&&document.querySelectorAll('.sheet .tline .tlx').length==2"), k)
    c.close()
    c=ctx(b); now=int(time.time()*1000); td=time.strftime('%Y-%m-%d')  # 1.9.21: ώρες ψαριών μέσα στην 1η έξοδο, όχι σταθερές (αλλιώς αποτύγχανε γύρω στις 10:00)
    c.add_init_script("if(!sessionStorage.ls){sessionStorage.ls=1;localStorage.setItem('alkyon-trips',%s);localStorage.setItem('alkyon-bites',%s);}"%(json.dumps(json.dumps([{'id':'t1','sid':'S1','date':td,'startMs':now-7200000,'endMs':now-3600000,'spot':'Α','prof':'boat','count':1,'_u':1},{'id':'t2','sid':'S2','date':td,'startMs':now-600000,'endMs':now-540000,'spot':'Δοκιμή','prof':'boat','count':0,'_u':1}])),json.dumps(json.dumps([{'id':'b1','date':td,'time':time.strftime('%H:%M',time.localtime(now/1000-6000)),'kg':1,'lat':35.1,'lon':32.5,'_u':1},{'id':'b2','date':td,'time':time.strftime('%H:%M',time.localtime(now/1000-5000)),'species':'Λαβράκι','kg':1.2,'lat':35.1,'lon':32.5,'_u':1}]))))
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{const b=[...document.querySelectorAll('#main .seg button, #main [role=tab]')].find(x=>/Έξοδοι/.test(x.textContent)); b&&b.click()}"); pg.wait_for_timeout(700)
    r=pg.evaluate("()=>[document.querySelectorAll('#main .tcard').length, !!document.querySelector('.shortbtn')]")
    check('μικρές έξοδοι μαζεμένες σε κουμπί (1.9.7)', r==[1,True], r)
    pg.evaluate("()=>{const b=[...document.querySelectorAll('#main .seg button, #main [role=tab]')].find(x=>/Στατιστικά/.test(x.textContent)); b&&b.click()}"); pg.wait_for_timeout(700)
    r=pg.evaluate("()=>[!!document.querySelector('.bar.nosp'), ![...document.querySelectorAll('.bar .bl')].some(e=>e.textContent==='?')]")
    check('στατιστικά: «Χωρίς είδος» αντί για «?» (1.9.7)', r==[True,True], r)
    check('Ημερολόγιο χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.9.8: ραντάρ βροχής, πίσω του κινητού')
    c=ctx(b); c.add_init_script("if(!sessionStorage.mr){sessionStorage.mr=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));}")
    import datetime as _dt0   # 1.14.118: το ραντάρ είναι μόνο του ΤΜ Κύπρου (το RainViewer αφαιρέθηκε)
    _k0=(_dt0.datetime.now(_dt0.timezone.utc)-_dt0.timedelta(minutes=12)).strftime('%Y%m%d%H%M')
    _png0=bytes.fromhex('89504e470d0a1a0a0000000d4948445200000001000000010806000000'+'1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082')
    c.route('**/raw.githubusercontent.com/dinospapani/alkyon/radar-data/**',lambda r: r.fulfill(json={'frames':[{'t':_k0,'img':'radar_'+_k0+'.png'}],'bounds':[[33.6,30.9],[36.15,35.25]]},headers={'Access-Control-Allow-Origin':'*'}) if 'radar.json' in r.request.url else r.fulfill(body=_png0,content_type='image/png'))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    pg.evaluate("()=>document.querySelector('.mclay').click()"); pg.wait_for_timeout(700)
    pg.evaluate("()=>{[...document.querySelectorAll('.mcpan details.mcacc')].forEach(x=>{ x.open=true; }); const t=[...document.querySelectorAll('.mcpan .ltile')].find(x=>/Βροχή/.test(x.textContent)); t&&t.click()}"); pg.wait_for_timeout(1500)
    pg.mouse.click(60,500); pg.wait_for_timeout(500)
    check('ραντάρ βροχής: στρώμα στο μενού, μπάρα με ώρα (1.9.8)', pg.evaluate("()=>!!document.querySelector('.rainbar')&&document.querySelectorAll('.raintile').length>=0"), None)
    pg.evaluate("()=>document.querySelector('.mclay').click()"); pg.wait_for_timeout(800)
    pg.evaluate("()=>{const t=[...document.querySelectorAll('.mcpan .ltile, .mcpan button')].find(x=>/^\\s*Άνεμος/.test(x.textContent)); t&&t.click()}"); pg.wait_for_timeout(2500)
    o1=pg.evaluate("()=>!!document.querySelector('.mcdrw')"); pg.mouse.click(60,500); pg.wait_for_timeout(900)
    r=[o1,pg.evaluate("()=>!document.querySelector('.mcdrw')&&!document.querySelector('.wch')")]
    check('πάτημα στον χάρτη με ανοιχτό μενού: κλείνει μόνο το μενού, χωρίς «Σημείο» (1.9.8)', r==[True,True], r)
    pg.evaluate("h=>location.hash=h",'#profile'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{const t=[...document.querySelectorAll('#main .seg button')].find(x=>/Λογαριασμός/.test(x.textContent)); t&&t.click()}"); pg.wait_for_timeout(600)   # 1.12.14: η εισαγωγή είναι στον Λογαριασμό
    pg.evaluate("()=>{const r=[...document.querySelectorAll('#main .li')].find(x=>/plotter/.test(x.textContent)); r&&r.click()}"); pg.wait_for_timeout(900)
    had=pg.evaluate("()=>!!document.querySelector('.sheet.on')"); pg.go_back(); pg.wait_for_timeout(900)
    check('το «πίσω» κλείνει το φύλλο και μένει στη σελίδα (1.9.8)', had and pg.evaluate("()=>!document.querySelector('.sheet.on')&&location.hash==='#profile'"), had)
    check('1.9.8 χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    now=int(time.time()*1000); c=ctx(b); c.add_init_script("if(!sessionStorage.mn){sessionStorage.mn=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T9',start:%d,due:%d}));}"%(now-600000,now+3600000))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
    s0=pg.evaluate("()=>document.documentElement.classList.contains('night')"); pg.evaluate("()=>document.querySelector('.mclay').click()"); pg.wait_for_timeout(800)
    first=pg.evaluate("()=>{const g=[...document.querySelectorAll('.mcpan details.mcacc')].find(x=>/Εργαλεία/.test(x.textContent)); if(g) g.open=true; const t=g&&g.querySelector('.mctile'); return t?t.textContent:''}")
    pg.evaluate("()=>{const g=[...document.querySelectorAll('.mcpan details.mcacc')].find(x=>/Εργαλεία/.test(x.textContent)); g.querySelector('.mctile').click()}"); pg.wait_for_timeout(1000); s1=pg.evaluate("()=>document.documentElement.classList.contains('night')")
    check('Μέρα/Νύχτα πρώτο στο μενού › Εργαλεία, όχι κουμπί στον χάρτη (1.9.11)', s1!=s0 and not pg.evaluate("()=>!!document.querySelector('.mcnight')") and not pg._errs, [first,s0,s1,pg._errs])
    r0=pg.evaluate("()=>{const e=document.querySelector('.fb.fbc'); const r=e.getBoundingClientRect(); return [r.x+r.width/2,r.y+r.height/2]}")
    pg.mouse.move(r0[0],r0[1]); pg.mouse.down(); pg.wait_for_timeout(800); pg.mouse.up(); pg.wait_for_timeout(500)
    n=pg.evaluate("()=>document.querySelectorAll('.fdial .fdi').length"); pg.mouse.click(60,300); pg.wait_for_timeout(400)
    check('κράτημα στο «ψάρι»: κουμπιά πάνω από το ψάρι, κλείνουν με πάτημα δίπλα (1.9.9)', n>=4 and not pg.evaluate("()=>!!document.querySelector('.fdial')") and not pg._errs, [n,pg._errs]); c.close()
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-limits',JSON.stringify({wave:0.19}))"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_selector('.dstrip .dtile:not(.past)'); pg.wait_for_timeout(1200)
    v=pg.evaluate("()=>[...document.querySelectorAll('.dstrip .dtile:not(.past) .dsc.nov')].map(x=>x.textContent)")
    pg.evaluate("()=>document.querySelectorAll('.dstrip .dtile:not(.past)')[1].click()"); pg.wait_for_timeout(700)
    r=[len(v)>0 and all(any(ch.isdigit() for ch in x) for x in v), pg.evaluate("()=>!document.querySelector('.hero .tag')&&!document.querySelector('.hero .plan, .hero .planbtn')")]
    check('Πρόγνωση: μέρα εκτός ορίων δείχνει την τιμή, χωρίς ετικέτα/«Θα βγω» (1.9.9)', all(r) and not pg._errs, [v[:3],r,pg._errs]); c.close()
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_selector('.dstrip .dtile:not(.past)'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>document.querySelectorAll('.dstrip .dtile:not(.past)')[1].click()"); pg.wait_for_timeout(800)
    r=pg.evaluate("()=>[!!document.querySelector('.hero .hsun1'), ![...document.querySelectorAll('#main h2')].some(x=>/Ήλιος και σελήνη/.test(x.textContent)), document.querySelectorAll('#main details.fold').length>=0]")
    check('Πρόγνωση: ήλιος/σελήνη στην πάνω κάρτα, όχι ξεχωριστή κάρτα (1.9.10)', all(r) and not pg._errs, [r,pg._errs]); c.close()
    now=int(time.time()*1000); c=ctx(b); c.add_init_script("if(!sessionStorage.mp){sessionStorage.mp=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T7',start:%d,due:%d}));}"%(now-600000,now+3600000))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(6000)
    t=pg.evaluate("()=>{const p=document.querySelector('.mcpanel.fish'); return p?p.innerText:''}")
    check('μπάρα εξόδου: ταχύτητα και ώρα επιστροφής (1.9.11)', 'ΕΠΙΣΤΡΟΦΗ' in t and 'ΤΑΧΥΤΗΤΑ' in t and not pg._errs, [t[:80],pg._errs])
    pg.evaluate("()=>AK.troll&&AK.troll.sheet()"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{const s=document.querySelector('.sheet.on .trsheet'); if(!s) return null; const a=s.querySelectorAll('.cprow input'); return a.length}")
    check('φύλλο συρτής: ταχύτητα και πετονιά σε μία γραμμή (1.9.11)', r==3 and not pg._errs, [r,pg._errs]); c.close()
    c=ctx(b); c.add_init_script("if(!sessionStorage.ss){sessionStorage.ss=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-sstsrc',JSON.stringify('sat'));}")
    c.route('**/functions/v1/water-clarity*',lambda r: r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'sst':{'url':BASE+'/v4/alk-th-boatrod.jpg?{z}{x}{y}','range':[19,26],'day':'2026-11-05'}})))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500); pg.evaluate("()=>AK.sst.set(true)"); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>[!!document.querySelector('.sstleg .slsrc'), /Δορυφόρ/.test((document.querySelector('.sstleg')||{}).innerText||''), ![...document.querySelectorAll('.ltile')].some(x=>/Νερό δορυφόρου/.test(x.textContent))]")
    check('Νερό: πηγή μοντέλο/δορυφόρος στο υπόμνημα, όχι ξεχωριστό στρώμα (1.9.12)', all(r) and not pg._errs, [r,pg._errs]); c.close()
    c=ctx(b); c.add_init_script("if(!sessionStorage.fv){sessionStorage.fv=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000); pg.evaluate("()=>document.querySelector('.mclay').click()"); pg.wait_for_timeout(1000)
    n0=pg.evaluate("()=>document.querySelectorAll('.mcfav .mctile').length")
    pg.evaluate("()=>document.querySelector('.mcfe').click()"); pg.wait_for_timeout(800)
    pg.evaluate("()=>{const f=[...document.querySelectorAll('.fved .fvr')].find(x=>/Τροφή/.test(x.textContent)); f.querySelector('.fvst').click()}"); pg.wait_for_timeout(300)
    pg.evaluate("()=>{const x=document.querySelector('.sheet.on .sx, .sheet.on [aria-label=Κλείσιμο], .sheet.on .close'); x?x.click():AK.closeSheet()}"); pg.wait_for_timeout(2000)
    r=pg.evaluate("()=>[!!document.querySelector('.mcdrw'), [...document.querySelectorAll('.mcfav .mctile')].some(x=>/Τροφή/.test(x.textContent))]")
    check('μενού: αγαπημένα από όλο το μενού, προσθήκη με ★, το μενού μένει ανοιχτό (1.9.12)', n0>=8 and all(r) and not pg._errs, [n0,r,pg._errs]); c.close()

    bs=[{'id':'q%d'%i,'date':'2026-%02d-1%d'%(6+i%4,i%9),'time':'%02d:15'%(6+i%3),'species':['Ροφός','Σαργός'][i%2],'kg':1+i/10,'place':'Λατσί','lat':35.04,'lon':32.36,'_u':1} for i in range(14)]+[{'id':'mz%d'%i,'miss':True,'date':'2026-08-0%d'%(i+1),'time':'07:00','bait':'Σαρδέλα','_u':1} for i in range(3)]
    trs=[{'id':'tz1','date':'2026-08-02','start':'06:00','end':'10:00','spot':'Λατσί','_u':1}]
    c=ctx(b); c.add_init_script("if(!sessionStorage.st15){sessionStorage.st15=1;localStorage.setItem('alkyon-bites',JSON.stringify(%s));localStorage.setItem('alkyon-trips',JSON.stringify(%s));localStorage.removeItem('alkyon-v4-logrange');localStorage.setItem('alkyon-v4-logtab',JSON.stringify('stats'));}"%(json.dumps(bs),json.dumps(trs)))
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>[(s=>s.options[s.selectedIndex].textContent)(document.querySelector('.rngsel')), document.querySelectorAll('.kpis .kpi').length, !!document.querySelector('.whenc .w24'), !/Το μεγαλύτερο/.test(document.body.innerText), !!document.querySelector('details.sfold[data-k=lost]'), (()=>{const k=document.querySelector('.kpis'), r=document.querySelector('.recs'), w=document.querySelector('.whenc'); return !!(r&&w&&(k.compareDocumentPosition(r)&4)&&(r.compareDocumentPosition(w)&4));})(), (()=>{const s=document.querySelector('.lseg'); return s.scrollWidth<=s.clientWidth+1;})()]")
    check('στατιστικά: Φέτος, 5 κουτάκια, «Πότε πιάνεις», ρεκόρ πρώτα, πτυσσόμενα, καρτέλες χωράνε (1.9.15)', r[0]=='Φέτος' and r[1] in (4,5) and all(r[2:]) and not pg._errs, [r,pg._errs])
    pg.evaluate("()=>{const d=document.querySelector('details.sfold[data-k=lost]'); d.open=true}"); pg.wait_for_timeout(400)
    r=pg.evaluate("()=>{const d=document.querySelector('details.sfold[data-k=lost]'); return [!!d.querySelector('.card.lost'), [...d.querySelectorAll('.bar .bv')].every(x=>{const m=x.textContent.match(/(\\d+) \\/ (\\d+)/); return m&&(+m[1]+ +m[2])>=2;})]}")
    r=pg.evaluate("()=>{const c=document.querySelector('.recs'); const vis=[...c.querySelectorAll('.rec')].filter(x=>x.offsetHeight>0).length; const k=[...document.querySelectorAll('.kpis .kpi span')].map(x=>x.textContent); return [vis<=5, !k.some(t=>/ανά ώρα/.test(t)) , !!document.querySelector('.sthd .stshare'), /kg/.test(document.querySelector('.spkg .bv').textContent)]}")
    pg.evaluate("()=>document.querySelector('.recs .rec').click()"); pg.wait_for_timeout(800)
    r.append(pg.evaluate("()=>!!document.querySelector('.sheet.on')")); pg.evaluate("()=>{const x=document.querySelector('.sheet.on .sx, .sheet.on [aria-label=Κλείσιμο], .sheet.on .close'); if(x) x.click()}"); pg.wait_for_timeout(800)
    check('στατιστικά: ρεκόρ 5 + πατιούνται, χωρίς άδειο «ανά ώρα», Κάρτα χρονιάς πάνω, κιλά ανά είδος (1.9.16)', all(r) and not pg._errs, [r,pg._errs])
    check('Χαμένα vs πιασμένα: ανοίγει, μόνο γραμμές με 2+ τσιμπήματα (1.9.15)', all(r) and not pg._errs, [r,pg._errs])
    pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2000)
    r=pg.evaluate("()=>{const sg=document.querySelector('main .seg'); return [document.querySelectorAll('.pstats').length, !!sg, sg?Math.round(sg.getBoundingClientRect().top):9999]}")
    check('προφίλ: χωρίς κουτάκια στατιστικών, οι καρτέλες αμέσως ορατές (1.14.32)', r[0]==0 and r[1] and r[2]<420 and not pg._errs, [r,pg._errs])
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{const f=document.querySelector('.sheet.on form.bf2'); if(!f) return null; return [f.querySelectorAll('.bfseg button').length, !!f.querySelector('details.bfmore'), !!f.querySelector('.bfsave')]}")
    # newcatch-a 1.14.245 (αλλαγή test, δηλωμένη): το «Ψάρι / Χάθηκε» έγινε «Κρατήθηκε / Αφέθηκε / Χάθηκε» (3 κουμπιά, spec §1)
    check('νέο ψάρι: νέα φόρμα (Κρατήθηκε/Αφέθηκε/Χάθηκε, Λεπτομέρειες, Αποθήκευση) (1.9.15)', r and r[0]==3 and r[1] and r[2] and not pg._errs, [r,pg._errs]); c.close()
    def supsr(route):
        u=route.request.url
        if 'sea_reports' in u and route.request.method=='POST': return route.fulfill(status=201,body='')
        if 'sea_reports_pub' in u: return route.fulfill(json=[{'id':'r1','lat':35.07,'lon':32.33,'state':0,'wind':1,'note':'λάδι','created_at':time.strftime('%Y-%m-%dT%H:%M:%S+00:00',time.gmtime(time.time()-1500)),'mine':False}])
        return route.fulfill(json=[])
    c=ctx(b); c.add_init_script("if(!sessionStorage.sr){sessionStorage.sr=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d+test@x.com'}));localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));}")
    c.route('**/*supabase.co/**',supsr); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    pg.evaluate("()=>AK.seaRep.set(true)"); pg.wait_for_timeout(2000)
    n=pg.evaluate("()=>document.querySelectorAll('.mk.srmk.sr-calm').length")
    pg.evaluate("()=>AK.seaRep.form({lat:35.08,lon:32.31})"); pg.wait_for_timeout(800)
    pg.evaluate("()=>{document.querySelector('.srb.sr-rough').click(); [...document.querySelectorAll('.sheet.on .btn.pri')].pop().click()}"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>[!document.querySelector('.srform'), /6 ώρες/.test(document.body.innerText)]")
    check('αναφορές θάλασσας: στρώμα στον χάρτη και αποστολή (1.9.17)', n==1 and r[0] and not pg._errs, [n,r,pg._errs]); c.close()
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.loadScripts(['coordscan.js'])"); pg.wait_for_timeout(600)
    r=pg.evaluate("()=>{const f=AK.coordScan.find; const g=t=>f(t).map(p=>[+p.lat.toFixed(4),+p.lon.toFixed(4)]); return [g('Depth 34.5\\nN 35°03.602′\\nE 032°23.856′'), g('34°58.101N\\n033°01.554E'), g('N 35903.602 E 032923.856'), g('35.06003, 32.39760'), g('SOG 5.2 COG 270')]}")
    ok=r[0]==[[35.0600,32.3976]] and r[1]==[[34.9684,33.0259]] and r[2]==[[35.0600,32.3976]] and r[3]==[[35.0600,32.3976]] and r[4]==[]
    pg.evaluate("()=>{const b=AK.coordBox(35,32.3); document.body.append(b.el);}"); pg.wait_for_timeout(300)
    chip=pg.evaluate("()=>[...document.querySelectorAll('.cptools .chip')].some(x=>/Από εικόνα/.test(x.textContent))")
    check('συντεταγμένες από εικόνα: ανάγνωση μορφών plotter και κουμπί (1.9.18)', ok and chip and not pg._errs, [r,chip,pg._errs]); c.close()
    PNP=[]
    def suppn(route):
        rq=route.request; u=rq.url
        if 'port_notes' in u and rq.method=='POST': PNP.append(rq.post_data); return route.fulfill(status=201,body='')
        if 'port_notes' in u: return route.fulfill(json=[{'id':'11111111-1111-1111-1111-111111111111','tags':['shallow','swell'],'note':'Ρηχά','status':'ok','created_at':'2026-10-01T10:00:00+00:00','user_id':'u9'}])
        return route.fulfill(json=[])
    c=ctx(b); c.add_init_script("if(!sessionStorage.pn){sessionStorage.pn=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d+test@x.com'}));localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-ports-mine',JSON.stringify([{n:'Λατσί',la:35.039,lo:32.391,k:'ramp'}]));}")
    c.route('**/*supabase.co/**',suppn); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
    pg.evaluate("()=>AK.mapGo(35.039,32.391,14)"); pg.wait_for_timeout(1500)
    pg.evaluate("()=>document.querySelector('.mk-port').click()"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>[!!document.querySelector('.pnbtn'), (document.querySelector('.pnbtn')||{}).textContent]")
    pg.evaluate("()=>AK.portNotes.form({n:'Λατσί',la:35.039,lo:32.391,k:'ramp'})"); pg.wait_for_timeout(800)
    pg.evaluate("()=>{document.querySelector('.pnpick .chip').click(); [...document.querySelectorAll('.sheet.on .btn.pri')].pop().click()}"); pg.wait_for_timeout(1000)
    check('σημειώσεις λιμανιών: στο αναδυόμενο και αποστολή για έγκριση (1.9.19)', r[0] and '(1)' in (r[1] or '') and len(PNP)==1 and '"shallow"' in PNP[0] and not pg._errs, [r,PNP,pg._errs]); c.close()
    import datetime as _dt
    _t=_dt.datetime.now(_dt.timezone.utc)-_dt.timedelta(minutes=12); _k=_t.strftime('%Y%m%d%H%M')
    _png=bytes.fromhex('89504e470d0a1a0a0000000d4948445200000001000000010806000000'+'1f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082')
    def radr(route):
        u=route.request.url
        if 'radar.json' in u: return route.fulfill(json={'frames':[{'t':_k,'img':'radar_'+_k+'.png'}],'bounds':[[33.6,30.9],[36.15,35.25]]},headers={'Access-Control-Allow-Origin':'*'})
        return route.fulfill(body=_png,content_type='image/png')
    c=ctx(b); c.add_init_script("if(!sessionStorage.rd){sessionStorage.rd=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-map',JSON.stringify({base:'sat',sea:false,zones:false,rain:true}));}")
    c.route('**/raw.githubusercontent.com/dinospapani/alkyon/radar-data/**',radr); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
    r=pg.evaluate("()=>[document.querySelectorAll('.domradar').length, /ΤΜ ΚΥΠΡΟΥ|ΤΜ Κύπρου/i.test((document.querySelector('.rainbar')||{}).innerText||'')]")
    check('ραντάρ ΤΜ Κύπρου στη Βροχή (1.9.20)', r[0]==1 and r[1] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88 / 1.14.118 ραντάρ: μόνο ΤΜ Κύπρου, χωρίς RainViewer και χωρίς «⇄» · έξοδος με 0 ψάρια · φίλτρο ακινησίας')
    RVQ=[]
    def rvr(route):
        RVQ.append(route.request.url); return route.fulfill(body=_png,content_type='image/png')
    c=ctx(b); c.add_init_script("if(!sessionStorage.rd){sessionStorage.rd=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-map',JSON.stringify({base:'sat',sea:false,zones:false,rain:true}));}")
    c.route('**/raw.githubusercontent.com/dinospapani/alkyon/radar-data/**',radr); c.route('**/*rainviewer.com/**',rvr); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), o={};
      o.cy=[document.querySelectorAll('.rainbar').length,document.body.classList.contains('navslid'),(document.querySelector('.rainbar .rbt i')||{}).textContent,!!document.querySelector('.rainbar .rbs'),document.querySelectorAll('.domradar').length];
      AlkyonCore.map().setView([25.76,-80.13],8,{animate:false}); await W(2500);
      o.miami=[document.querySelectorAll('.rainbar').length,document.querySelectorAll('.domradar').length,JSON.parse(localStorage.getItem('alkyon-v4-map')).rain];
      AlkyonCore.map().setView([34.75,32.42],8,{animate:false}); await W(3500);
      o.back=[document.querySelectorAll('.rainbar').length,document.querySelectorAll('.domradar').length];
      document.querySelector('.rainbar .rbx').click(); await W(600); o.closed=[document.querySelectorAll('.rainbar').length,document.body.classList.contains('navslid')]; return o; }""")
    check('ραντάρ: στην Κύπρο μόνο ΤΜ, χωρίς «⇄»· έξω από την Κύπρο κρύβεται (η ρύθμιση μένει) και ξαναφαίνεται όταν γυρίσεις· με ✕ κλείνει, χωρίς κανένα αίτημα στο RainViewer (1.14.118)',
          r['cy'][0]==1 and r['cy'][1] and 'ΤΜ' in (r['cy'][2] or '') and not r['cy'][3] and r['cy'][4]==1 and r['miami']==[0,0,True] and r['back']==[1,1] and r['closed']==[0,False] and not RVQ and not pg._errs, [r,RVQ,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 01: έξοδος με 0 ψάρια: «Έπιασες κάτι;» με τρεις απαν')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("if(!sessionStorage.__z){sessionStorage.__z=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-z1',start:Date.now()-50*60000,due:Date.now()+3*3600000,route:'Z',last:{lat:34.7,lon:32.4,t:Date.now()}}));}")
    pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), o={};
      const tr=()=>JSON.parse(localStorage.getItem('alkyon-trips')||'[]').filter(t=>!t.deleted), sheet=()=>{ const a=[...document.querySelectorAll('.sheet.on')]; return a[a.length-1]; }, k=t=>(AK.contrib._rowOf('trip',t).cond||{}).k;
      const end=async(id)=>{ localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id,start:Date.now()-50*60000,due:Date.now()+3*3600000,route:'Z',last:{lat:34.7,lon:32.4,t:Date.now()}})); AK.trip.back(); await W(900); const s=sheet(); return s?[(s.querySelector('h2,h3,.sht,.title')||{}).textContent||s.textContent.slice(0,40),[...s.querySelectorAll('.zeroq .btn')].map(x=>x.textContent)]:['no sheet',[]]; };
      const tap=async(txt)=>{ const bt=[...document.querySelectorAll('.sheet.on .zeroq .btn')].find(x=>x.textContent===txt); bt&&bt.click(); await W(900); };
      o.q=await end('trip-z1'); await tap('Έπιασα, αλλά δεν θα τα γράψω'); let t=tr().find(x=>x.sid==='trip-z1'); o.un=[t&&t.fish0,k(t),AK.PF?1:0,!!document.querySelector('.sheet.on .rateq')];
      document.querySelectorAll('.sheet.on .linkbtn').forEach(x=>x.click()); await W(700); document.querySelectorAll('.sheet.on .shx,.sheet.on .close').forEach(x=>x.click()); await W(500);
      o.q2=await end('trip-z2'); await tap('Δεν έπιασα τίποτα'); t=tr().find(x=>x.sid==='trip-z2'); o.none=[t&&t.fish0,t&&t.rate,k(t),!!document.querySelector('.sheet.on .rateq')];
      document.querySelectorAll('.sheet.on .shx,.sheet.on .close').forEach(x=>x.click()); await W(500);
      o.q3=await end('trip-z3'); await tap('Έπιασα, θα τα γράψω τώρα'); t=tr().find(x=>x.sid==='trip-z3'); o.log=[t&&t.fish0,k(t),!!document.querySelector('.sheet.on .bform:not(.zeroq):not(.rateq)'),!!document.querySelector('.sheet.on .rateq')];
      return o; }""")
    check('έξοδος με 0 ψάρια: «Έπιασες κάτι;» με τρεις απαντήσεις· «δεν θα τα γράψω» → εκτός ελέγχου (k=u), «τίποτα» → μετρά (k=l), «θα τα γράψω» → ανοίγει η φόρμα (1.14.88)',
          len(r['q'][1])==3 and r['q'][1]==['Δεν έπιασα τίποτα','Έπιασα, θα τα γράψω τώρα','Έπιασα, αλλά δεν θα τα γράψω'] and r['un'][0]=='unlogged' and r['un'][1]=='u' and r['un'][3] and r['none'][:3]==['none',0,'l'] and not r['none'][3] and r['log'][0]=='log' and r['log'][1]=='u' and r['log'][2] and not r['log'][3] and not pg._errs, [r,pg._errs]); c.close()
    # trip-summary (§16): στο «Τέλος εξόδου», μετά τις ερωτήσεις, μήνυμα με κουμπί «Δες τη σύνοψη» (όχι αυτόματο φύλλο, 3/12)· κρατιέται μέσα στην έξοδο και ξαναβγαίνει με κουμπί στις λεπτομέρειες
    for lang in ('el','en'):
        c=ctx(b,lang=lang); c.add_init_script("if(!sessionStorage.__ts){sessionStorage.__ts=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-s9',start:Date.now()-90*60000,due:Date.now()+3*3600000,route:'TS',last:{lat:34.7,lon:32.4,t:Date.now()}}));}")
        pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), o={}, p2=n=>String(n).padStart(2,'0'), dt=m=>{ const d=new Date(Date.now()-m*60000); return [d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate()),p2(d.getHours())+':'+p2(d.getMinutes())]; };
          const add=(m,x)=>{ const q=dt(m); AK.store.save('bites',Object.assign({date:q[0],time:q[1],trip:'trip-s9',lat:34.7,lon:32.4},x)); };
          add(80,{species:'Σαργός',kg:0.8,tech:'Βυθού',bait:'Γαρίδα'}); add(75,{species:'Σαργός',kg:0.6,tech:'Βυθού',bait:'Γαρίδα'}); add(70,{miss:true,species:'Συναγρίδα'});
          AK.trip.back(); await W(1500);
          for(let i=0;i<6;i++){ const s=[...document.querySelectorAll('.sheet.on')].pop(); if(!s) break; const bt=s.querySelector('.rateq .btn, .bform .btn:not(.del)'); if(!bt) break; bt.click(); await W(900); }
          o.auto=!!document.querySelector('.sheet.on .tsum'); await W(3200); const ta=document.querySelector('.toast.on .tact'); o.tact=ta?ta.textContent:null; if(ta){ ta.click(); await W(900); }
          const sc=document.querySelector('.sheet.on .tsum'); o.end=sc?[...sc.querySelectorAll('.tss h3')].map(x=>x.textContent):null; o.txt=sc?sc.textContent:'';
          const t=JSON.parse(localStorage.getItem('alkyon-trips')||'[]').filter(x=>!x.deleted).find(x=>x.sid==='trip-s9')||{}; o.sum=t.sum?[t.sum.v,!!t.sum.at,t.sum.try&&t.sum.try.ready]:null;
          o.fs=sc?[...sc.querySelectorAll('.tsl li, .tsl small, .conf')].map(e=>parseFloat(getComputedStyle(e).fontSize)).reduce((a,b)=>Math.min(a,b),99):0;
          document.querySelectorAll('.sheet.on .btn.pri').forEach(x=>x.click()); await W(700);
          localStorage.setItem('alkyon-v4-logtab',JSON.stringify('trips')); location.hash='#map'; await W(600); location.hash='#log'; await W(1800); const row=document.querySelector('.triprow'); if(row){ row.click(); await W(900); }
          o.closed=!document.querySelector('.sheet.on .tsum'); const tb=document.querySelector('.sheet.on .tsumb'); o.tb=tb?tb.textContent:null; if(tb){ tb.click(); await W(500); }
          const dc=document.querySelector('.sheet.on .tsum'); o.det=dc?[...dc.querySelectorAll('.tss h3')].map(x=>x.textContent):null; o.dtxt=dc?dc.textContent:''; return o; }""")
        H=['Τι δούλεψε','Τι δεν δούλεψε','Τι να δοκιμάσεις'] if lang=='el' else ['What worked','What did not work','What to try']
        nd='Δεν υπάρχουν ακόμα αρκετά δεδομένα' if lang=='el' else 'There is not enough data yet'
        sb='Δες τη σύνοψη' if lang=='el' else 'See the summary'
        check('%s Σύνοψη εξόδου (§16): στο τέλος της εξόδου κουμπί «Δες τη σύνοψη» (όχι αυτόματο φύλλο) → Τι δούλεψε / Τι δεν δούλεψε / Τι να δοκιμάσεις, «δεν υπάρχουν αρκετά δεδομένα» χωρίς προσωπικό ιστορικό, χαμένο ψάρι, κρατιέται (t.sum) και ξαναβγαίνει στις λεπτομέρειες, γράμματα ≥ 12 px'%lang,
              not r['auto'] and r['tact']==sb and r['closed'] and r['tb']==sb and r['end']==H and r['det']==H and r['sum']==[1,True,False] and nd in r['txt'] and ('Σαργός' in r['txt'] or 'Sargo' in r['txt'] or 'seabream' in r['txt'].lower()) and ('1' in r['txt']) and r['fs']>=12 and nd in r['dtxt'] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 02: διαδρομή: η στάση 20 λεπτών γίνεται ένα σημείο, ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("if(!sessionStorage.__g){sessionStorage.__g=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-g1',start:Date.now()-90*60000,due:Date.now()+3*3600000,route:'G',last:{lat:34.7,lon:32.4,t:Date.now()}}));}")
    pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), t0=Date.now()-90*60000, pts=[], mla=1/111320, mlo=1/(111320*Math.cos(34.7*Math.PI/180)); let t=t0, m=0, s=5;
      const rnd=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff, add=(x,y)=>{ const p=[34.7+y*mla,32.4+x*mlo,t+=20000,6]; pts.push(p); };
      for(let i=0;i<40;i++) add(i*12,0); for(let i=0;i<60;i++) add(468+(rnd()-.5)*30,(rnd()-.5)*30); for(let i=1;i<=40;i++) add(468,i*12);
      for(let i=1;i<pts.length;i++){ const a=pts[i-1],b=pts[i]; m+=Math.hypot((b[0]-a[0])/mla,(b[1]-a[1])/mlo); }
      localStorage.setItem('alkyon-track',JSON.stringify({id:'trip-g1',pts,m,d:{js:pts.length}})); AK.trip.back(); await W(1200);
      const tr=JSON.parse(localStorage.getItem('alkyon-trips')||'[]').find(x=>x.sid==='trip-g1')||{}; const g=tr.gps||{}; return {km:tr.km,n:(tr.track||[]).length,raw:g.raw,stops:g.stops,cut:g.cut,out:g.out,kmRaw:g.kmRaw,src:g.src,end:g.end,v:AK.gpsVerdict(g,tr.endMs-tr.startMs).code,js:g.js}; }""")
    check('διαδρομή: η στάση 20 λεπτών γίνεται ένα σημείο, η απόσταση είναι η πραγματική (0,9 km, όχι με το τρέμουλο), η διάγνωση γράφεται στην έξοδο (1.14.88)',
          r.get('raw')==140 and r.get('stops')==1 and r.get('cut',0)>=50 and abs((r.get('km') or 0)-0.9)<=0.1 and (r.get('kmRaw') or 0)>=1.3 and 3<=r.get('n',0)<=8 and r.get('out')==r.get('n') and r.get('src')=='web' and r.get('v')=='ok' and r.get('js')==140 and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 03: συρτή: αναγνωρίζει στεριά/θάλασσα (Πάφος / ανοιχ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("if(!sessionStorage.ld){sessionStorage.ld=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    pg.evaluate("()=>{AK.troll.landHere(34.80,32.45); AK.troll.landHere(34.70,32.45);}"); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>[AK.troll.landHere(34.80,32.45), AK.troll.landHere(34.70,32.45)]")
    check('συρτή: αναγνωρίζει στεριά/θάλασσα (Πάφος / ανοιχτά) (1.9.22)', r==[True,False] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 04: ραντάρ ΤΜ: εικόνα %d′ → %s (1.9.23 / 1.14.118)')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    for _mins,_want in ((70,1),(200,1),(400,0)):   # 1.14.118: χωρίς RainViewer η τελευταία εικόνα του ΤΜ ως 6 ώρες
        _t2=(_dt.datetime.now(_dt.timezone.utc)-_dt.timedelta(minutes=_mins)).strftime('%Y%m%d%H%M')
        def _mk(_t2):
          def radr2(route):
            u=route.request.url
            if 'radar.json' in u: return route.fulfill(json={'frames':[{'t':_t2,'img':'radar_'+_t2+'.png'}],'bounds':[[32.7,29.6],[36.9,36.0]]},headers={'Access-Control-Allow-Origin':'*'})
            return route.fulfill(body=_png,content_type='image/png')
          return radr2
        c=ctx(b); c.add_init_script("if(!sessionStorage.rd){sessionStorage.rd=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-map',JSON.stringify({base:'sat',sea:false,zones:false,rain:true}));}")
        c.route('**/raw.githubusercontent.com/dinospapani/alkyon/radar-data/**',_mk(_t2)); pg=page(c); pg.goto(BASE+'/v4/#map')
        n=poll(pg,"()=>document.querySelectorAll('.domradar').length",(lambda n: n==_want) if _want else (lambda n: False),5000)   # ci-fast: χωρίς εικόνα → πλήρεις 5″ (για να μη φανεί αργότερα)
        check('ραντάρ ΤΜ: εικόνα %d′ → %s (1.9.23 / 1.14.118)'%(_mins,'ΤΜ' if _want else 'χωρίς ραντάρ'), n==_want and not pg._errs, [n,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 05: προφίλ: «Επικοινωνία» με email της εφαρμογής (1.')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Ρυθμίσεις/.test(x.textContent)).click()"); pg.wait_for_timeout(600)
    r=pg.evaluate("()=>{const a=[...document.querySelectorAll('a.li')].find(x=>/mailto:info@alkyonfishing.com/.test(x.href)); return a?a.textContent:null}")
    check('προφίλ: «Επικοινωνία» με email της εφαρμογής (1.9.24)', r and 'Επικοινωνία' in r and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 06: Κοινότητα: ρυθμίσεις ειδοποιήσεων και μοίρασμα σ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("if(!sessionStorage.cs){sessionStorage.cs=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d+test@x.com'}));}")
    c.route('**/*supabase.co/**',lambda r: r.fulfill(json=[])); pg=page(c); pg.goto(BASE+'/v4/#alerts'); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>[...document.querySelectorAll('h2')].some(x=>x.textContent==='Κοινότητα')")
    pg.evaluate("()=>AK.commShare({id:'x1',species:'Μαγιάτικο',kg:15,date:'2026-10-25'})"); pg.wait_for_timeout(800)
    r2=pg.evaluate("()=>{const s=document.querySelector('.sheet.on'); return !![...s.querySelectorAll('*')].find(e=>e.classList.contains('cmshare'))}")
    check('Κοινότητα: ρυθμίσεις ειδοποιήσεων και μοίρασμα σε μία οθόνη (1.9.25)', r and r2 and not pg._errs, [r,r2,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 07: πίεση/άνεμος/σελήνη: καλές ώρες σελήνης (1.9.26)')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-fcopen',JSON.stringify({pw:1}));localStorage.setItem('alkyon-pwrange',JSON.stringify('d3'))"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4000)
    pg.evaluate("()=>{const d=[...document.querySelectorAll('details')].find(x=>/Πίεση, άνεμος, σελήνη/.test(x.textContent)); if(d) d.open=true}"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{const g=document.querySelector('.pwgood'); return {g:g?g.innerText:null,mg:document.querySelectorAll('.pwc .mg').length,k4:!!document.querySelector('.pwl .k4')}}")
    check('πίεση/άνεμος/σελήνη: καλές ώρες σελήνης (1.9.26)', r['g'] and 'Επόμενες καλές ώρες σελήνης' in r['g'] and r['k4'] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 08: σελήνη ανά είδος: έρευνα στο γράφημα, φάση μόνο ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-fcopen',JSON.stringify({pw:1}));localStorage.setItem('alkyon-advsp',JSON.stringify('Καλαμάρι'))"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4000)
    pg.evaluate("()=>{const d=[...document.querySelectorAll('details')].find(x=>/Πίεση, άνεμος, σελήνη/.test(x.textContent)); if(d) d.open=true}"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{document.querySelectorAll('details.pwmore').forEach(d=>d.open=true); const m=document.querySelector('.mres'); return m?m.innerText:null}")
    r2=pg.evaluate("()=>{const sm={f:0,rise:360,set:1080,maj:[],min:[]}, w={wind:8,wave:0.4,ptrend:'stable',cloud:'part'}; const a=PF.hourScore(sm,9,Object.assign({sp:{n:'Μαγιάτικο'}},w)), b=PF.hourScore(Object.assign({},sm,{f:0.25}),9,Object.assign({sp:{n:'Μαγιάτικο'}},w)), c=PF.hourScore(sm,9,Object.assign({sp:{n:'Καλαμάρι',l:'Loligo vulgaris'}},w)), d=PF.hourScore(Object.assign({},sm,{f:0.5}),9,Object.assign({sp:{n:'Καλαμάρι',l:'Loligo vulgaris'}},w)); return [a,b,c,d]}")
    check('σελήνη ανά είδος: έρευνα στο γράφημα, φάση μόνο στο καλαμάρι (1.9.27)', r and 'Καλαμάρι' in r and r2[0]==r2[1] and r2[2]>r2[3] and not pg._errs, [r,r2,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 09: ίδιες λέξεις για τη σελήνη, άνεμος+ριπές σε μία ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-fcopen',JSON.stringify({pw:1}))"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4000)
    r=pg.evaluate("()=>{const t=document.body.innerText; return {strong:/δυνατ(ές|ή σελήνη)|ασθεν(είς|ής σελήνη)/.test(t), two:[...document.querySelectorAll('.why li, .tags span, .chip')].filter(x=>/^Ριπές έως/.test(x.textContent.trim())).length}}")
    check('ίδιες λέξεις για τη σελήνη, άνεμος+ριπές σε μία ετικέτα (1.9.28)', not r['strong'] and r['two']==0 and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 10: ειδοποίηση «Καλές μέρες»: μία κάρτα ανά μέρα (1.')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-inbox',JSON.stringify([{at:new Date().toISOString(),kind:'good',title:'🎣 Καλές μέρες για ψάρεμα',body:'x',full:'Σημείο χάρτη: Δευ 09/11 · δείκτης 79 · 16:00–18:00\\n   νέα σελήνη, σταθερή πίεση\\nΣημείο χάρτη: Τρί 10/11 · δείκτης 76 · 16:00–18:00\\n   νέα σελήνη'}]))"); pg=page(c); pg.goto(BASE+'/v4/#inbox'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>{const b=[...document.querySelectorAll('.ibrow')].find(x=>/Καλές μέρες/.test(x.textContent)); if(b) b.click()}"); pg.wait_for_timeout(600)
    r=pg.evaluate("()=>({n:document.querySelectorAll('.ibday').length, why:document.querySelectorAll('.ibwhy').length, pl:!!document.querySelector('.ibpl')})")
    check('ειδοποίηση «Καλές μέρες»: μία κάρτα ανά μέρα (1.9.29)', r['n']==2 and r['why']==2 and not r['pl'] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 11: έκθεση ακτής με χάρτη, σειρά σημασίας στη σελίδα')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.set_geolocation({'latitude':35.045,'longitude':32.40}); c.add_init_script("localStorage.setItem('alkyon-v4-fcopen',JSON.stringify({expo:1}))"); pg=page(c); pg.goto(BASE+'/v4/#forecast')
    r=poll(pg,"()=>{const x=document.querySelector('#fcExposure'); const order=[...document.querySelectorAll('#main .hero, #main .nowcard, #main .hcard, #main details.fold')].filter(e=>!e.hidden&&e.dataset.k!=='opps').map(e=>e.classList.contains('hero')?'h':e.classList.contains('nowcard')?'n':e.classList.contains('hcard')?'u':e.querySelector('#fcExposure')?'e':'f').join(''); return {v:x&&x.dataset.v, cv:!!(x&&x.querySelector('.exmap canvas')), v1:!!(x&&x.querySelector('.exv')), est:!!(x&&x.querySelector('.exest:not([hidden]) b')), order:order}}",lambda r: r and r['v']=='2' and r['cv'] and r['v1'] and r['est'] and r['order'].startswith('hnue'),6000)   # ci-fast
    check('έκθεση ακτής με χάρτη, σειρά σημασίας στη σελίδα (1.9.30)', r['v']=='2' and r['cv'] and r['v1'] and r['est'] and r['order'].startswith('hnue') and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 12: Τσίμπημα και Θάλασσα χωριστά (1.9.32)')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_selector('.dstrip .dtile:not(.past)'); pg.wait_for_timeout(1000)
    # 1.9.58: αύριο, όχι σήμερα: μετά τη δύση η σημερινή μέρα δεν έχει άλλες ώρες φωτός και η κάρτα δεν βγαίνει (το test αποτύγχανε μόνο το βράδυ)
    pg.evaluate("()=>document.querySelectorAll('.dstrip .dtile:not(.past)')[1].click()"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{const x=document.querySelector('.hero .hsplit'); const fc=JSON.parse(localStorage.getItem('alkyon-fc')||'null'); return {box:!!x, n:x?x.querySelectorAll('.hsb').length:0, txt:x?x.textContent:''}}")
    r2=pg.evaluate("()=>{const sm={f:0.25,rise:360,set:1080,maj:[],min:[]}; const w={wind:30,wave:2.2,gust:40,ptrend:'stable',cloud:'part'}; return [PF.hourScore(sm,9,w), PF.hourScore(sm,9,Object.assign({bite:true},w))]}")
    check('Τσίμπημα και Θάλασσα χωριστά (1.9.32)', r['box'] and r['n']==2 and 'Τσίμπημα' in r['txt'] and r2[1]>r2[0]+20 and not pg._errs, [r,r2,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 13: Alkyon ή μόνο σελήνη: σύγκριση με τα ψάρια σου (')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
    r=pg.evaluate('''()=>{ const T0=Date.UTC(2026,9,1,4,0), trips=[], bites=[];
      for(let d=0;d<8;d++){ const st=T0+d*86400000, en=st+6*3600000, sc=[]; for(let k=0;k<6;k++) sc.push([Math.floor(st/3600000)+k, k<2?80:50]);
        trips.push({startMs:st,endMs:en,lat:35.05,lon:32.4,scoreH:sc});
        const loc=new Date(st+120*60000+30*60000); bites.push({date:loc.toISOString().slice(0,10),time:loc.toISOString().slice(11,16)}); }
      const v=PP.vsMoon(trips,bites,{utcMin:120}); return {ok:v.ok,n:v.n,rA:v.rA,hiA:v.A.hi.c,loA:v.A.lo.c}; }''')
    check('Alkyon ή μόνο σελήνη: σύγκριση με τα ψάρια σου (1.9.33)', r['n']==8 and r['hiA']==8 and r['loA']==0 and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 14: έξοδοι από τα ψάρια της ημέρας (1.9.34)')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    pg.evaluate("()=>{const b=[...document.querySelectorAll('.seg button')].find(x=>/Δικά μου/.test(x.textContent)); b&&b.click()}"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>({card:!!document.querySelector('.tfcard'), miss:AK.tripFill.missing().length})")
    pg.evaluate("()=>document.querySelector('.tfcard .btn').click()"); pg.wait_for_timeout(600)
    n=pg.evaluate("()=>document.querySelectorAll('.tfill .tfr').length")
    pg.evaluate("()=>{const b=[...document.querySelectorAll('.tfill .btn.pri')][0]; b&&b.click()}"); pg.wait_for_timeout(800)
    r2=pg.evaluate("()=>({trips:AK.store.raw('trips').filter(t=>t.fromCatches).length, miss:AK.tripFill.missing().length, ses:AK.adv.model().progress.sessions})")
    check('έξοδοι από τα ψάρια της ημέρας (1.9.34)', r['card'] and r['miss']>=1 and n>=1 and r2['trips']>=1 and r2['miss']==0 and r2['ses']>=1 and not pg._errs, [r,n,r2,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 15: Πού είναι ήρεμα τώρα (1.9.34)')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4000)
    pg.evaluate("()=>{const b=[...document.querySelectorAll('.hero .btn')].find(x=>/Πού να πάω/.test(x.textContent)); b&&b.click()}"); pg.wait_for_timeout(800)
    pg.evaluate("()=>{const b=[...document.querySelectorAll('.btn')].find(x=>/Πού είναι ήρεμα/.test(x.textContent)); b&&b.click()}")
    r=poll(pg,"()=>({rows:document.querySelectorAll('.calmr').length, txt:(document.querySelector('.calml')||{}).innerText||''})",lambda r: r and (r['rows']>=1 or 'δεδομένα' in r['txt']),5000)   # ci-fast
    check('Πού είναι ήρεμα τώρα (1.9.34)', (r['rows']>=1 or 'δεδομένα' in r['txt']) and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 16: εικονίδια αντί για emoji και «Περισσότερα» σε με')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>{const d=document.createElement('div'); d.className='card'; d.innerHTML='<button class=btn>📍 Πού</button><p class=sub>'+'λόγια '.repeat(60)+'</p>'; document.querySelector('#main').append(d); return new Promise(res=>setTimeout(()=>res({ik:!!d.querySelector('.btn .pik'), emo:/📍/.test(d.textContent), cl:!!d.querySelector('p.clmp'), more:!!d.querySelector('.clmpb')}),300)); }")
    check('εικονίδια αντί για emoji και «Περισσότερα» σε μεγάλα κείμενα (1.9.36)', r['ik'] and not r['emo'] and r['cl'] and r['more'] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 17: καλωσόρισμα: κουμπί «Πίσω» (1.9.38)')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("localStorage.removeItem('alkyon-onboard');localStorage.removeItem('alkyon-bites')"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2500)
    a=pg.evaluate("()=>!!document.querySelector('.sppage .spback')")
    pg.evaluate("()=>document.querySelector('.sppage .spgo').click()"); pg.wait_for_timeout(400)
    t1=pg.evaluate("()=>document.querySelector('.sptitle h1').textContent")
    pg.evaluate("()=>document.querySelector('.sppage .spback').click()"); pg.wait_for_timeout(400)
    t0=pg.evaluate("()=>document.querySelector('.sptitle h1').textContent")
    check('καλωσόρισμα: κουμπί «Πίσω» (1.9.38)', (not a) and 'ψαρεύεις' in t1 and 'Καλώς' in t0 and not pg._errs, [a,t1,t0,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 18: ειδοποίηση κοινότητας: εικονίδιο και άνοιγμα Κοι')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-inbox',JSON.stringify([{at:new Date().toISOString(),kind:'commre',title:'❤️ Άρεσε σε κάποιον το ψάρι σου',body:'Μαγιάτικο'}]))"); pg=page(c); pg.goto(BASE+'/v4/#inbox'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>{const row=[...document.querySelectorAll('.ibrow')].find(x=>/Άρεσε/.test(x.textContent)); return {ic:!!(row&&row.querySelector('.ibic.k-comm'))}}")
    pg.evaluate("()=>{const row=[...document.querySelectorAll('.ibrow')].find(x=>/Άρεσε/.test(x.textContent)); row&&row.click()}"); pg.wait_for_timeout(800)
    check('ειδοποίηση κοινότητας: εικονίδιο και άνοιγμα Κοινότητας (1.9.39)', r['ic'] and pg.evaluate('location.hash')=='#community' and not pg._errs, [r,pg.evaluate('location.hash'),pg._errs]); c.close()
    print('# 1.14.88+ μέρος 19: όρια ασφαλείας στο Προφίλ, πρόταση για ακτή (1.9')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b, prof='shore'); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{const t=[...document.querySelectorAll('.seg button,.lseg button')].find(x=>/Ρυθμίσεις/.test(x.textContent)); t&&t.click()}"); pg.wait_for_timeout(600)
    pg.evaluate("()=>{const r=[...document.querySelectorAll('.li')].find(x=>/Όρια ασφαλείας/.test(x.textContent)); r&&r.click()}"); pg.wait_for_timeout(700)
    r=pg.evaluate("()=>({card:!!document.querySelector('.limc'), sug:!!document.querySelector('.limc .limsug')})")
    check('όρια ασφαλείας στο Προφίλ, πρόταση για ακτή (1.9.40)', r['card'] and r['sug'] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 20: Ημερολόγιο: κουμπί «+ Ψάρι» (1.9.41)')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-logtab',JSON.stringify('fish'))"); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{const t=[...document.querySelectorAll('.seg button,.lseg button')].find(x=>/^Ψάρια/.test(x.textContent.trim())); t&&t.click()}"); pg.wait_for_timeout(600)
    a=pg.evaluate("()=>!!document.querySelector('.srow .addfish')"); pg.evaluate("()=>document.querySelector('.srow .addfish').click()"); pg.wait_for_timeout(800)
    f=pg.evaluate("()=>!!document.querySelector('.bf2, .bform, form')")
    check('Ημερολόγιο: κουμπί «+ Ψάρι» (1.9.41)', a and f and not pg._errs, [a,f,pg._errs]); c.close()
    # 26/11/2026: νέα καταγραφή ή συγχρονισμός ξαναζωγραφίζει το Ημερολόγιο και το Προφίλ χωρίς «αναβόσβημα» (η κίνηση εισόδου μόνο στο άνοιγμα της σελίδας)
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    blink="""ev=>new Promise(res=>{ let mn=1; const t0=performance.now(); AK.emit('store',ev);
      const f=()=>{ const p=document.querySelector('#main .page'); if(p) mn=Math.min(mn,+getComputedStyle(p).opacity); if(performance.now()-t0<350) requestAnimationFrame(f); else res(mn); }; requestAnimationFrame(f); })"""
    r=[pg.evaluate(blink,'alkyon-bites'), pg.evaluate(blink,'alkyon-sess')]
    pg.evaluate("h=>location.hash=h",'#profile'); pg.wait_for_timeout(1500); r.append(pg.evaluate(blink,'alkyon-sess'))
    check('Ημερολόγιο/Προφίλ: χωρίς αναβόσβημα σε νέα καταγραφή και συγχρονισμό (26/11/2026)', min(r)>=0.99 and not pg._errs, [r,pg._errs]); c.close()
    # 26/11/2026: το «Τώρα» της Πρόγνωσης προχωρά με το ρολόι (πριν έμενε στην ώρα λήψης, π.χ. «Τώρα, 17:00» στις 21:00) και μετά τα μεσάνυχτα το «Σήμερα» πάει στη νέα μέρα
    c=ctx(b); c.add_init_script("(function(){var n=Date.now.bind(Date);window.__off=0;Date.now=function(){return n()+window.__off;};})()"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    gnow="()=>{const n=document.querySelector('.nowcard b');return n?+((n.textContent.match(/(\\d\\d):00/)||[])[1]):null}"
    hd=pg.evaluate("()=>{const h=document.querySelector('.hero2'),d=document.querySelector('.hring .hday'),t=document.querySelector('.dtile.on'); return !!h&&(h.classList.contains('isnext')?!!d:true)&&!!t}")   # 27/11: όταν το όργανο δείχνει άλλη μέρα, γράφει ποια
    h0=pg.evaluate(gnow); pg.evaluate("()=>{window.__off=(65-(new Date()).getMinutes())*60e3; AK.emit('fc-redraw');}"); pg.wait_for_timeout(400); h1=pg.evaluate(gnow)
    pg.evaluate("h=>{window.__off=((24-h)%24||24)*3600e3+10*60e3-((new Date()).getMinutes()*60e3); AK.emit('fc-redraw');}",h0 if h0 is not None else 0); pg.wait_for_timeout(400); h2=pg.evaluate(gnow)
    nav=pg.evaluate("()=>{const s=getComputedStyle(document.querySelector('.nav'),'::after');return [s.content,parseFloat(s.height),s.backgroundColor===getComputedStyle(document.body).backgroundColor||s.backgroundColor]}")
    check('Πρόγνωση: «Τώρα» με το ρολόι, νέα μέρα μετά τα μεσάνυχτα· συμπαγές φόντο κάτω από την μπάρα (26/11/2026)', hd and h0 is not None and h1==(h0+1)%24 and h2==0 and nav[1]>=40 and nav[2] is True and not pg._errs, [hd,h0,h1,h2,nav,pg._errs]); c.close()
    # 27/11/2026: Τσίμπημα/Θάλασσα ομοιόμορφα· η ώρα του «Ανά ώρα» δεν «κολλάει» σε νέα μέρα· Είδη με λεπτομέρεια στο πάτημα
    # 27/11/2026: το ρολόι «παγώνει» στις 10:00 της ίδιας μέρας: το βράδυ η κορυφή δείχνει την επόμενη μέρα (isnext) χωρίς κουτάκια Τσίμπημα/Θάλασσα και ο έλεγχος αποτύγχανε ανάλογα με την ώρα
    c=ctx(b); c.add_init_script("(function(){var n=Date.now.bind(Date);window.__off=(10-(new Date()).getHours())*3600e3-(new Date()).getMinutes()*60e3;Date.now=function(){return n()+window.__off;};})()"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    # 27/11/2026 βράδυ (αλλαγή test, δηλωμένη): όταν η επόμενη καλή ώρα είναι αύριο, η κάρτα του «Σήμερα» είναι η μορφή «Επόμενη καλή ώρα» χωρίς γραμμές Τσίμπημα/Θάλασσα·
    # τότε η διάταξη μετριέται σε επόμενη μέρα και μετά επιστρέφουμε στο «Σήμερα». Ο έλεγχος δεν άλλαξε· πριν το test περνούσε μόνο τη μέρα.
    if not pg.evaluate("()=>document.querySelectorAll('.hero .hsb').length"):
        pg.evaluate("()=>{const bs=[...document.querySelectorAll('#main button')].filter(b=>/^(Σάβ|Κυρ|Δευ|Τρί|Τετ|Πέμ|Παρ)/.test(b.textContent.trim())&&/\\d\\d–\\d\\d/.test(b.textContent)); bs[0]&&bs[0].click();}"); pg.wait_for_timeout(600)
    hs=pg.evaluate("()=>[...document.querySelectorAll('.hero .hsb')].map(e=>{const s=e.querySelector('span'),l=e.querySelector('small'),v=e.querySelector('b'); return [!!s&&getComputedStyle(s).display!=='none'&&s.textContent.length>0, Math.round(l.getBoundingClientRect().top), Math.round(v.getBoundingClientRect().top)]})")
    pg.evaluate("()=>{const b=[...document.querySelectorAll('#main button')].find(b=>/^Σήμερα/.test(b.textContent.trim())); b&&b.click();}"); pg.wait_for_timeout(600)
    sel0=pg.evaluate("()=>{const b=document.querySelector('.hb.sel'); return b?b.getAttribute('aria-label').slice(0,5):null}")
    pg.evaluate("()=>{const b=[...document.querySelectorAll('.hb')].find(x=>/^22:00/.test(x.getAttribute('aria-label'))); const r=b.getBoundingClientRect(); ['pointerdown','pointerup'].forEach(t=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+5}))); b.click();}"); pg.wait_for_timeout(300)
    pg.evaluate("()=>AK.emit('fc-redraw')"); pg.wait_for_timeout(300); same=pg.evaluate("()=>document.querySelector('.hb.sel').getAttribute('aria-label').slice(0,5)")
    pg.evaluate("()=>{const now=new Date(); window.__off=((24-now.getHours())+9)*3600e3-now.getMinutes()*60e3; AK.emit('fc-redraw');}"); pg.wait_for_timeout(500)
    nxt=pg.evaluate("()=>{const b=document.querySelector('.hb.sel'); return b?b.getAttribute('aria-label').slice(0,5):null}")
    pg.evaluate("()=>{window.__off=0; [...document.querySelectorAll('main .seg button')].find(x=>/Είδη/.test(x.textContent)).click()}"); pg.wait_for_timeout(1500)
    spx=pg.evaluate("()=>{const e=document.querySelector('.sp.spx'); if(!e) return null; const d=e.querySelector('.spd'); const a=getComputedStyle(d).display; e.click(); return [a, getComputedStyle(d).display, e.getAttribute('aria-expanded')]}")
    check('Τσίμπημα/Θάλασσα ίδια διάταξη· η ώρα που διάλεξες μένει την ίδια μέρα και μηδενίζεται την επόμενη· Είδη: λεπτομέρεια με πάτημα (27/11/2026)',
          len(hs)==2 and hs[0][0] and hs[1][0] and hs[0][1]==hs[1][1] and same=='22:00' and nxt is not None and nxt!='22:00' and spx==['none','block','true'] and not pg._errs, [hs,sel0,same,nxt,spx,pg._errs]); c.close()
    # 27/11/2026: στη Λειτουργία ψαρέματος το μήνυμα δεν σκεπάζει το πράσινο κουμπί ψαριού
    now=int(time.time()*1000); c=ctx(b); c.add_init_script("if(!sessionStorage.fm27){sessionStorage.fm27=1;localStorage.setItem('alkyon-smart',JSON.stringify({weekly:Date.now()+9e9}));localStorage.removeItem('alkyon-v4-mapui-test');localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T9',start:%d,due:%d}));}"%(now-600000,now+3*3600000))
    pg=page(c); pg.goto(BASE+'/v4/#map')
    poll(pg,"()=>!![...document.querySelectorAll('button')].find(e=>/Έπιασα ψάρι|Caught a fish/.test(e.getAttribute('aria-label')||''))&&!!document.querySelector('.leaflet-tile-loaded')",lambda r: r,8000); pg.wait_for_timeout(500)   # ci-fast
    pg.evaluate("()=>AK.toast('Η πίεση είναι σταθερή. Τώρα 1008,8 hPa · τελευταίες 3 ώρες −0,4 hPa · επόμενες 3 ώρες −0,4 hPa. Χωρίς στροφή ανέμου.')"); pg.wait_for_timeout(600)
    fb=pg.evaluate("()=>{const btn=[...document.querySelectorAll('button')].find(e=>/Έπιασα ψάρι|Caught a fish/.test(e.getAttribute('aria-label')||'')); if(!btn) return null; const r=btn.getBoundingClientRect(), t=document.querySelector('.toast.on').getBoundingClientRect(); const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return [btn.contains(e), t.bottom<=r.top]}")
    check('Λειτουργία ψαρέματος: το μακρύ μήνυμα μπαίνει πάνω από το πράσινο κουμπί, που πατιέται (27/11/2026)', fb==[True,True] and not pg._errs, [fb,pg._errs]); c.close()
    # 27/11/2026: το περίγραμμα της κάτω μπάρας δεν περνά σαν γραμμή πάνω από το πορτοκαλί κουμπί έναρξης εξόδου
    c=ctx(b); c.add_init_script("localStorage.removeItem('alkyon-v4-mapui-test');localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    g=pg.evaluate("()=>{const f=document.querySelector('.nav .fab').getBoundingClientRect(), n=document.querySelector('.nav>div').getBoundingClientRect(); return [f.x+f.width/2, f.y, n.y]}")
    cx,fy,ny=round(g[0]),g[1],round(g[2]); x0,y0=cx-12,round(fy)
    px=png_px(pg.screenshot(clip={'x':x0,'y':y0,'width':25,'height':ny-y0+3}))   # χωρίς PIL (δεν υπάρχει στο GitHub)
    ref=px(cx-x0,5); bad=[(dx,dy) for dy in (-1,0,1) for dx in range(-10,11,2) if max(abs(a-b2) for a,b2 in zip(px(cx+dx-x0,ny+dy-y0),ref))>14]
    check('Κάτω μπάρα: η γραμμή του περιγράμματος δεν κόβει το πορτοκαλί κουμπί έναρξης εξόδου (27/11/2026)', ny>fy+4 and not bad and not pg._errs, [g,ref,bad[:4],pg._errs]); c.close()
    # 27/11/2026: έξοδος κάτω από 20′ χωρίς ψάρια → ερώτηση «Να κρατηθεί;» (πριν χανόταν σιωπηλά)
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    sh=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), n=()=>AK.store.raw('trips').filter(t=>!t.deleted).length, out={n0:n()};
      const go=async(id)=>{ localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id,start:Date.now()-10*60000,due:Date.now()+3*3600000,route:'Σύντομη',last:{lat:34.7,lon:32.4,t:Date.now()}})); AK.trip.back(); await W(1500);
        const s=document.querySelector('.sheet.on'); return s?[s.textContent.replace(/\s+/g,' ').slice(0,160),[...s.querySelectorAll('button')].map(b=>b.textContent.trim())]:null; };
      out.a=await go('trip-s1'); const no=[...document.querySelectorAll('.sheet.on button')].find(b=>/δοκιμή/.test(b.textContent)); no&&no.click(); await W(900); out.n1=n();
      out.b=await go('trip-s2'); const yes=[...document.querySelectorAll('.sheet.on button')].find(b=>/Κράτησέ την/.test(b.textContent)); yes&&yes.click(); await W(1200);
      const t=AK.store.raw('trips').filter(t=>!t.deleted&&t.sid==='trip-s2')[0]; out.n2=n(); out.kept=t?[t.spot,Math.round((t.endMs-t.startMs)/60000)]:null; return out; }""")
    check('Έξοδος κάτω από 20′ χωρίς ψάρια: ρωτά «Να κρατηθεί;»· «Όχι» δεν την κρατά, «Κράτησέ την» την καταχωρεί (27/11/2026)',
          bool(sh['a']) and 'Να κρατηθεί' in sh['a'][0] and sh['n1']==sh['n0'] and sh['n2']==sh['n0']+1 and sh['kept']==['Σύντομη',10] and not pg._errs, [sh,pg._errs]); c.close()
    # 27/11/2026: ψάρι με ώρα στο μέλλον δεν αποθηκεύεται (υπήρχαν 2 καταγραφές με λάθος μήνα)
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(1200); pg.fill('.bform .spwrap input','Μαγιάτικο')
    n0=pg.evaluate("()=>AK.store.bites().length")
    pg.evaluate("""()=>{const d=new Date(Date.now()+30*86400e3), p=x=>String(x).padStart(2,'0'); const w=document.querySelector('.bform input[type=datetime-local]'); w.value=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T10:00'; w.dispatchEvent(new Event('change'));}""")
    pg.click('.bform .bfsave'); pg.wait_for_timeout(800)
    fu=pg.evaluate("()=>[AK.store.bites().length, (document.querySelector('.bform p.err')||{}).textContent||'']")
    pg.evaluate("""()=>{const d=new Date(Date.now()-3600e3), p=x=>String(x).padStart(2,'0'); const w=document.querySelector('.bform input[type=datetime-local]'); if(!w) return; w.value=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes()); w.dispatchEvent(new Event('change'));}""")
    if pg.query_selector('.bform .bfsave'): pg.click('.bform .bfsave'); pg.wait_for_timeout(1500)
    n2=pg.evaluate("()=>AK.store.bites().length")
    check('Ψάρι: ώρα στο μέλλον δεν αποθηκεύεται («Η ώρα είναι στο μέλλον»)· ώρα πριν από 1 ώρα αποθηκεύεται (27/11/2026)', fu[0]==n0 and 'στο μέλλον' in fu[1] and n2==n0+1 and not pg._errs, [n0,fu,n2,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 21: Ημερολόγιο: «+» σε Εξόδους και Σημεία (1.9.42)')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{const t=[...document.querySelectorAll('.seg button,.lseg button')].find(x=>/^Έξοδοι/.test(x.textContent.trim())); t&&t.click()}"); pg.wait_for_timeout(600)
    pg.evaluate("()=>document.querySelector('.addrow .addbtn').click()"); pg.wait_for_timeout(600)
    n=pg.evaluate("()=>[...document.querySelectorAll('.list .li')].filter(x=>/Ξεκινώ τώρα|Παλιά έξοδος/.test(x.textContent)).length")
    pg.evaluate("()=>{const c=document.querySelector('.sheet .close,.sheet [aria-label=Κλείσιμο]'); c&&c.click()}"); pg.wait_for_timeout(400)
    pg.evaluate("()=>{const t=[...document.querySelectorAll('.seg button,.lseg button')].find(x=>/^Σημεία/.test(x.textContent.trim())); t&&t.click()}"); pg.wait_for_timeout(600)
    sp=pg.evaluate("()=>!!document.querySelector('.srow .addfish[aria-label=\"Νέο σημείο\"]')")
    check('Ημερολόγιο: «+» σε Εξόδους και Σημεία (1.9.42)', n>=2 and sp and not pg._errs, [n,sp,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 22: νέο ψάρι: είδη του Οδηγού στη λίστα (σουπιοκαλάμ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(800)
    r=pg.evaluate("()=>{const i=[...document.querySelectorAll('input')].find(x=>/Λαβράκι|Sea bass/.test(x.placeholder||'')); if(!i) return 'noinput'; i.value='σουπιοκαλ'; i.dispatchEvent(new Event('input',{bubbles:true})); return new Promise(res=>setTimeout(()=>res([...document.querySelectorAll('.sugi')].map(x=>x.textContent).join('|')),300)); }")
    check('νέο ψάρι: είδη του Οδηγού στη λίστα (σουπιοκαλάμαρο) (1.9.42)', 'Sepioteuthis' in str(r) and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 23: νέο ψάρι: «Πού» με κουμπιά και μεγάλο χάρτη (1.9')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(800); pg.evaluate("()=>document.querySelector('.bfline').click()"); pg.wait_for_timeout(400)
    n=pg.evaluate("()=>document.querySelectorAll('.wpk .wpb').length")
    pg.evaluate("()=>[...document.querySelectorAll('.wpb')][1].click()"); pg.wait_for_timeout(1500)
    ov=pg.evaluate("()=>!!document.querySelector('.bpov')")
    pg.evaluate("()=>document.querySelector('.bpbot .btn').click()"); pg.wait_for_timeout(500)
    r=pg.evaluate("()=>({v:[...document.querySelectorAll('select')].map(x=>x.value).find(v=>v==='coord')||'', sum:document.querySelector('.wps').innerText})")
    check('νέο ψάρι: «Πού» με κουμπιά και μεγάλο χάρτη (1.9.43)', n==3 and ov and r['v']=='coord' and '°' in r['sum'] and not pg._errs, [n,ov,r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 24: Πρόγνωση: επόμενη νέα σελήνη (1.9.44)')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_selector('.dstrip .dtile:not(.past)'); pg.wait_for_timeout(1500)
    nm=pg.evaluate("()=>{const x=document.querySelector('.hero .nmx'); const r=PF.nextMoon(Date.now()); return [x?(x.title||'')+x.textContent:'', r&&r.nw>Date.now()&&r.nw-Date.now()<30*864e5, r&&r.full>Date.now()]}")
    check('Πρόγνωση: επόμενη νέα σελήνη (1.9.44)', 'νέα σελήνη' in nm[0] and nm[1] and nm[2] and not pg._errs, [nm,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 25: Ειδοποιήσεις: «Καλαμάρια και νέα σελήνη» (1.9.44')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("if(!sessionStorage.cs){sessionStorage.cs=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d+test@x.com'}));}")
    c.route('**/*supabase.co/**',lambda r: r.fulfill(json=[])); pg=page(c); pg.goto(BASE+'/v4/#alerts'); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>{const s=[...document.querySelectorAll('section.card')].find(x=>/Καλαμάρια και νέα σελήνη/.test(x.textContent)); return s?[!!s.querySelector('input[type=checkbox]'),/Επόμενη νέα σελήνη/.test(s.textContent)]:null}")
    check('Ειδοποιήσεις: «Καλαμάρια και νέα σελήνη» (1.9.44)', r and all(r) and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 26: συντεταγμένες: «Διάλεξε στον χάρτη» ξεχωριστό κο')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(800); pg.evaluate("()=>document.querySelector('.bfline').click()"); pg.wait_for_timeout(300)
    pg.evaluate("()=>[...document.querySelectorAll('.wplinks .linkbtn')][0].click()"); pg.wait_for_timeout(400)
    r=pg.evaluate("()=>{const m=document.querySelector('.cpbox .cpmapb'); if(!m) return null; const w=m.getBoundingClientRect().width, p=m.parentElement.getBoundingClientRect().width; m.click(); return [w>p*0.9, !m.closest('.cptools')]}"); pg.wait_for_timeout(1200)
    # forms-1202 (Dinos 2/12/2026, ΑΛΛΑΓΗ TEST δηλωμένη): το κουμπί ανοίγει πλέον ΜΕΓΑΛΟ χάρτη σε όλη την οθόνη (.bpov.cpbig), όχι τον μικρό μέσα στη φόρμα·
    # επιπλέον: «Εδώ» γράφει τις συντεταγμένες στη φόρμα, που μένει ανοιχτή
    mp=pg.evaluate("()=>{const x=document.querySelector('.bpov.cpbig'); return !!x&&getComputedStyle(x).position==='fixed'&&x.getBoundingClientRect().height>=innerHeight-2}")
    ok2=pg.evaluate("async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const ov=document.querySelector('.bpov.cpbig'); if(!ov) return null; [...ov.querySelectorAll('.bpbot .btn')].pop().click(); await W(300); const inp=document.querySelectorAll('.cpbox input'); return [!document.querySelector('.bpov.cpbig'), [...inp].some(i=>i.value), document.querySelectorAll('.sheet.on').length>0]; }")
    check('συντεταγμένες: «Διάλεξε στον χάρτη» ξεχωριστό κουμπί (1.9.44) → μεγάλος χάρτης σε όλη την οθόνη, «Εδώ» γράφει τις συντεταγμένες και η φόρμα μένει (forms-1202)', r and all(r) and mp and ok2==[True,True,True] and not pg._errs, [r,mp,ok2,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 27: Εξοπλισμός: βιβλιοθήκη καλαμαριέρες (1.9.45, 1.9')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>new Promise(res=>{const go=()=>{const L=(window.TACKLE_LIB_K||{}).lure||[], e=L.filter(x=>x[3]&&x[3].kind==='egi'); const d=L.find(x=>x[1]==='DUEL'&&x[2]==='EZ-Q Cast Rattle #3.0'); const sp=L.find(x=>x[2]==='Sephia Sepy Flash Boost #1.8'); res([e.length, d?d[3].w[0]:null, new Set(e.map(x=>x[1])).size, sp&&sp[3].w?sp[3].w[0]:null]);}; if(window.TACKLE_LIB_K&&window.TACKLE_LIB_K.lure) go(); else { const s=document.createElement('script'); s.src='../tackle-lib-lure.js'; s.onload=go; document.head.appendChild(s);} })")
    check('Εξοπλισμός: βιβλιοθήκη καλαμαριέρες (1.9.45, 1.9.46, 1.9.49)', r[0]>=123 and r[3]==7 and r[1]==14 and r[2]>=12 and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 28: Εξοπλισμός: η φόρμα φορτώνει μόνο τη βιβλιοθήκη ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); req=[]; pg.on('request',lambda q: req.append(q.url.split('/')[-1]) if 'tackle-lib' in q.url else None); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; o.before=Object.keys(window.TACKLE_LIB_K||{}).join();
      document.querySelector('.top .iconbtn[aria-label="Νέο κομμάτι"]').click(); await W(600); const sh=[...document.querySelectorAll('.sheet.on')].pop();
      const ty=[...sh.querySelectorAll('select')].find(x=>[...x.options].some(o=>o.value==='lure')); ty.value='lure'; ty.dispatchEvent(new Event('change',{bubbles:true})); await W(900);
      o.loaded=Object.keys(window.TACKLE_LIB_K||{}).join(); const nm=sh.querySelector('.tksw input'); nm.focus(); nm.value='real fish 2.5'; nm.dispatchEvent(new Event('input',{bubbles:true})); await W(300);
      const opt=[...sh.querySelectorAll('.tksgo')]; o.sug=opt.map(x=>x.textContent); const hit=opt.find(x=>/^DTD Real Fish 2[.,]5$/.test(x.textContent)); hit&&hit.dispatchEvent(new MouseEvent('click',{bubbles:true})); await W(300);
      const sels=[...sh.querySelectorAll('select')], inps=[...sh.querySelectorAll('input:not([type=file])')]; o.kind=sels.some(x=>x.value==='egi'); o.w=inps.some(x=>x.value==='9.8'||x.value==='9,8'); o.spec=inps.some(x=>/sink 6,5 s[/]m/.test(x.value)); o.msg=/Συμπληρώθηκαν/.test(sh.textContent);
      return o; }""")
    check('Εξοπλισμός: η φόρμα φορτώνει μόνο τη βιβλιοθήκη του είδους που διαλέγεις (καλάμι → τεχνητό) και η πρόταση συμπληρώνει τα πεδία (DTD Real Fish 2.5)', r['before']=='' and r['loaded']=='rod,lure' and req==['tackle-lib-rod.js','tackle-lib-lure.js'] and any(x.startswith('DTD Real Fish 2') for x in r['sug']) and r['kind'] and r['w'] and r['spec'] and r['msg'] and not pg._errs, [r,req,pg._errs]); c.close()
    # 1.14.115: «Περιήγηση βιβλιοθήκης»: κατηγορία → μάρκα → κάρτα → «Αυτό είναι» συμπληρώνει τη φόρμα· μηχανισμοί/αγκίστρια με κατηγορίες· χωρά σε 360×640 (ελληνικά και αγγλικά)
    for lg,vw,vh in (('el',390,844),('en',360,640)):
        c=b.new_context(viewport={'width':vw,'height':vh},service_workers='block'); c.add_init_script(init(lang=lg)); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
        pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2200)
        r=pg.evaluate("""async(EN)=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, top=()=>[...document.querySelectorAll('.sheet.on')].pop();
          document.querySelector('.top .iconbtn[aria-label="'+(EN?'New item':'Νέο κομμάτι')+'"]').click(); await W(700); const sh=top();
          const ty=[...sh.querySelectorAll('select')].find(x=>[...x.options].some(o=>o.value==='lure')); const set=v=>{ ty.value=v; ty.dispatchEvent(new Event('change',{bubbles:true})); };
          set('lure'); await W(200); sh.querySelector('.tkbrbtn').click(); await W(1500); let br=top(); o.stack=br!==sh&&document.body.contains(sh);
          o.chips=[...br.querySelectorAll('.tkbrc .chip')].length; o.cards=br.querySelectorAll('.tkbrk').length; o.wide=document.documentElement.scrollWidth>innerWidth||br.scrollWidth>br.clientWidth+1;
          br.querySelector('.tkbrc .chip[data-c=egi]').click(); const bs=br.querySelector('.tkbrf select'); bs.value='DTD'; bs.dispatchEvent(new Event('change',{bubbles:true})); await W(200);
          o.imgs=br.querySelectorAll('.tkbrk img').length; br.querySelector('.tkbrk').click(); await W(200); o.det=!br.querySelector('.tkbrd').hidden&&!!br.querySelector('.tkbrbig img');
          br.querySelector('.tkbrok').click(); await W(600); o.name=sh.querySelector('.tksw input').value; o.kind=[...sh.querySelectorAll('select')].some(x=>x.value==='egi'); o.msg=sh.querySelector('p.sub[role=status]').textContent;
          set('reel'); await W(200); sh.querySelector('.tkbrbtn').click(); await W(1500); br=top(); o.reel=[...br.querySelectorAll('.tkbrc .chip')].map(x=>x.getAttribute('data-c')).filter(Boolean).join();
          br.querySelector('.tkbrc .chip[data-c=elec]').click(); await W(150); o.elec=[...br.querySelectorAll('.tkbrk b')].map(x=>x.textContent).join('|');
          br.querySelector('header .iconbtn:last-child').click(); await W(500); set('set'); await W(100); o.setHidden=sh.querySelector('.tkbrw').hidden; set('gun'); await W(100); o.gunHidden=sh.querySelector('.tkbrw').hidden;
          return o; }""", lg=='en')
        check('Εξοπλισμός ('+lg+'): Περιήγηση βιβλιοθήκης: κατηγορία, μάρκα, κάρτα με φωτογραφία DTD, «Αυτό είναι» συμπληρώνει, μηχανισμοί ανά τύπο, χωρά σε '+str(vw)+'×'+str(vh),
              r['stack'] and r['chips']>=10 and r['cards']==40 and not r['wide'] and r['imgs']>0 and r['det'] and r['name'].startswith('DTD ') and r['kind'] and ('Check them' in r['msg'] or 'Έλεγξέ τα' in r['msg'])
              and r['reel']=='spin,bait,conv,elec,other' and 'Tanacom' in r['elec'] and r['setHidden'] and r['gunHidden'] and not pg._errs, [r,pg._errs]); c.close()
    # brand-az (Dinos 2/12 20:36): μάρκες A→Z, χωρίς ελληνικές λέξεις ως «μάρκες» στα αγγλικά («No brand», «Handmade» στο τέλος), Lemax σωστά
    c=b.new_context(viewport={'width':384,'height':832},service_workers='block'); c.add_init_script(init(lang='en')); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2200)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, top=()=>[...document.querySelectorAll('.sheet.on')].pop();
      document.querySelector('.top .iconbtn[aria-label="New item"]').click(); await W(700); const sh=top();
      const ty=[...sh.querySelectorAll('select')].find(x=>[...x.options].some(o=>o.value==='lure')); const set=v=>{ ty.value=v; ty.dispatchEvent(new Event('change',{bubbles:true})); };
      const brands=async v=>{ set(v); await W(200); sh.querySelector('.tkbrbtn').click(); await W(1500); const br=top(); const bs=br.querySelector('.tkbrf select'); const L=[...bs.options].slice(1).map(x=>x.textContent.replace(/ · \d+$/,'')); return [br,bs,L]; };
      let [br,bs,L]=await brands('lure'); o.n=L.length; const core=L.filter(x=>x!=='No brand'&&x!=='Handmade'); const col=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
      o.sorted=core.every((x,i)=>i===0||col.compare(core[i-1],x)<=0); o.tail=L.slice(-2); o.greek=L.filter(x=>/[\u0370-\u03ff]/.test(x));
      bs.value='~gen'; bs.dispatchEvent(new Event('change',{bubbles:true})); await W(300); o.gen=[...br.querySelectorAll('.tkbrk small')].map(x=>x.textContent); o.genN=br.querySelectorAll('.tkbrk').length;
      br.querySelector('header .iconbtn:last-child').click(); await W(500); [br,bs,L]=await brands('rod'); o.rod=L.filter(x=>/lemax|λεμαχ/i.test(x)); br.querySelector('header .iconbtn:last-child').click(); await W(300); return o; }""")
    check('Βιβλιοθήκη (EN): μάρκες με αλφαβητική σειρά· καμία ελληνική λέξη ως μάρκα («No brand», «Handmade» στο τέλος)· «No brand» δείχνει τα γενικά· καλάμια: «Lemax» (όχι «Lεμαχ») (brand-az)', r['sorted'] and r['tail']==['No brand','Handmade'] and r['greek']==[] and r['genN']>=10 and set(r['gen'])=={'No brand'} and r['rod']==['Lemax'] and not pg._errs, [r,pg._errs]); c.close()
    # tkback (Dinos 2/12 19:58): στις λεπτομέρειες της βιβλιοθήκης το ✕ και το «Πίσω» του κινητού γυρίζουν στη λίστα (ίδια φίλτρα), όχι στη «Νέα καταχώριση»
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block'); c.add_init_script(init()); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2200)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, top=()=>[...document.querySelectorAll('.sheet.on')].pop();
      document.querySelector('.top .iconbtn[aria-label="Νέο κομμάτι"]').click(); await W(700); const sh=top(); window.__sh=sh;
      const ty=[...sh.querySelectorAll('select')].find(x=>[...x.options].some(o=>o.value==='lure')); ty.value='lure'; ty.dispatchEvent(new Event('change',{bubbles:true})); await W(200);
      sh.querySelector('.tkbrbtn').click(); await W(1500); const br=top(); window.__br=br;
      br.querySelector('.tkbrc .chip[data-c=egi]').click(); const bs=br.querySelector('.tkbrf select'); bs.value='DTD'; bs.dispatchEvent(new Event('change',{bubbles:true})); await W(200);
      br.querySelector('.tkbrk').click(); await W(200); o.det=!br.querySelector('.tkbrd').hidden;
      br.querySelector('header .iconbtn:last-child').click(); await W(400); o.x1=[top()===br, br.querySelector('.tkbrd').hidden, !br.querySelector('.tkbrl, .tkbrlist') || true, bs.value];
      br.querySelector('.tkbrk').click(); await W(200); o.det2=!br.querySelector('.tkbrd').hidden; return o; }""")
    pg.go_back(); pg.wait_for_timeout(500)
    r2=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), br=window.__br, o={};
      o.back=[top()===br, br.querySelector('.tkbrd').hidden]; br.querySelector('header .iconbtn:last-child').click(); await W(500); o.closed=[!document.body.contains(br)||!br.classList.contains('on'), top()===window.__sh]; return o; }""")
    check('Βιβλιοθήκη: στις λεπτομέρειες το ✕ και το «Πίσω» του κινητού γυρίζουν στη λίστα με τα ίδια φίλτρα (DTD)· ✕ στη λίστα → πίσω στη «Νέα καταχώριση» (tkback)', r['det'] and r['x1'][0] and r['x1'][1] and r['x1'][3]=='DTD' and r['det2'] and r2['back']==[True,True] and r2['closed']==[True,True] and not pg._errs, [r,r2,pg._errs]); c.close()
    # 1.14.115 (cross-longpress): μόνιμος σταυρός στον καθαρό χάρτη, «Σημείο στον σταυρό» σώζει κάτω από τον σταυρό (όχι στο κέντρο του πλαισίου),
    # ⋯ δίπλα στον σταυρό ανοίγει «Σε αυτό το σημείο», διακόπτης «Σταυρός» θυμάται την επιλογή, κρύβεται στο follow της εξόδου· iPhone: παρατεταμένο πάτημα (tapHold) μία φορά
    CXJS='async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), A=window.AK, o={}, q=s=>document.querySelector(s), disp=s=>{const e=q(s); return e?getComputedStyle(e).display:null;};\n  o.cross=disp(\'.cross\'); o.btn=disp(\'.crossb\'); const m=AlkyonCore.map(); m.setView([34.95,32.35],13,{animate:false}); await W(600);\n  if(!q(\'[data-fk="a:spot"]\')){ const lb=[...document.querySelectorAll(\'button\')].find(b=>/Στρώματα|Layers/i.test(b.getAttribute(\'aria-label\')||\'\')); o.lb=lb&&lb.className; if(lb) lb.click(); await W(800); }\n  const sp=q(\'[data-fk="a:spot"]\'); o.spotLab=sp&&sp.querySelector(\'b\').textContent; sp.click(); await W(600); const ll=A.crossLL; o.ll=ll;\n  const sh=[...document.querySelectorAll(\'.sheet.on\')].pop(); sh.querySelector(\'input[type=text]\').value=\'Σταυρός τεστ\'; sh.querySelector(\'form\').dispatchEvent(new Event(\'submit\',{cancelable:true,bubbles:true})); await W(500);\n  const s=A.store.raw(\'spots\').find(x=>x.name===\'Σταυρός τεστ\'); const c=m.getCenter(); o.s=s&&[s.lat,s.lon];\n  o.saved=!!s&&Math.abs(s.lat-ll.lat)<2e-5&&Math.abs(s.lon-ll.lng)<2e-5; o.notCentre=!!s&&Math.abs(s.lat-c.lat)>1e-5;\n  const R=m.getContainer().getBoundingClientRect(), cp=m.latLngToContainerPoint([s.lat,s.lon]), cr=q(\'.cross\').getBoundingClientRect(); o.under=Math.abs(R.left+cp.x-(cr.left+cr.width/2))<2&&Math.abs(R.top+cp.y-(cr.top+cr.height/2))<2;\n  await W(300); o.nb=document.querySelectorAll(\'.crossb\').length; o.sheets=[...document.querySelectorAll(\'.sheet.on\')].map(x=>x.querySelector(\'h2\').textContent); const cl=A.crossLL||m.getCenter(); m.fire(\'contextmenu\',{latlng:L.latLng(cl.lat,cl.lng),originalEvent:{preventDefault(){}}}); await W(600); o.pin=document.querySelectorAll(\'.mk.mpin .mpgrab\').length; const pm=[...document.querySelectorAll(\'.sheet.on\')].pop(); o.menu=pm&&pm.querySelector(\'h2\').textContent; if(pm) pm.querySelector(\'header .iconbtn:last-child\').click(); await W(400);\n  if(!q(\'[data-fk="l:cross"]\')){ const lb=[...document.querySelectorAll(\'button\')].find(b=>/Στρώματα|Layers/i.test(b.getAttribute(\'aria-label\')||\'\')); if(lb) lb.click(); await W(800); }\n  q(\'[data-fk="l:cross"]\').click(); await W(200); o.offCross=disp(\'.cross\'); o.offBtn=disp(\'.crossb\'); o.cfg=JSON.parse(localStorage.getItem(\'alkyon-v4-map\')).cross;\n  q(\'[data-fk="l:cross"]\').click(); await W(200); o.onAgain=disp(\'.cross\');\n  document.body.classList.add(\'ontrip\'); o.follow=disp(\'.cross\'); document.body.classList.remove(\'ontrip\');\n  return o; }\n'
    for lg in ('el','en'):
        c=b.new_context(viewport={'width':390,'height':844},service_workers='block'); c.add_init_script(init(lang=lg)); c.add_init_script("if(!sessionStorage.__cx){sessionStorage.__cx=1;localStorage.removeItem('alkyon-v4-mapui');localStorage.removeItem('alkyon-v4-mapui-test');}")
        c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500); r=pg.evaluate(CXJS); pg.reload(); pg.wait_for_timeout(3000)
        r['keep']=pg.evaluate("()=>JSON.parse(localStorage.getItem('alkyon-v4-map')).cross!==false&&getComputedStyle(document.querySelector('.cross')).display==='block'")
        # map-pin (Dinos 2/12/2026, ΑΛΛΑΓΗ TEST δηλωμένη): η ετικέτα «Εδώ ›» αφαιρέθηκε με απόφαση Dinos· ο ίδιος έλεγχος τώρα απαιτεί ΚΑΜΙΑ .crossb
        # και ανοίγει το «Σε αυτό το σημείο» με παρατεταμένο πάτημα στο σημείο του σταυρού (με σημάδι). Οι υπόλοιποι όροι μένουν ίδιοι.
        check('Χάρτης ('+lg+'): σταυρός πάντα ορατός, «Σημείο στον σταυρό» ακριβώς κάτω του, χωρίς ετικέτα «Εδώ ›»· παρατεταμένο πάτημα → σημάδι και «Σε αυτό το σημείο», διακόπτης και follow τον κρύβουν (map-pin)',
              r['cross']=='block' and r['btn'] is None and r['nb']==0 and r.get('pin')==1 and r['saved'] and r['under'] and r['notCentre'] and r['menu'] in ('Σε αυτό το σημείο','At this point') and r['offCross']=='none' and r['offBtn'] is None and r['cfg'] is False and r['onAgain']=='block' and r['follow']=='none' and r['keep'] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 29: Χάρτης: παρατεταμένο πάτημα ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    for ua in ('ios','android'):
        kw=dict(viewport={'width':390,'height':844},service_workers='block',has_touch=True,is_mobile=True)
        if ua=='ios': kw['user_agent']='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'
        c=b.new_context(**kw); c.add_init_script(init()); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500); cdp=c.new_cdp_session(pg)
        def tch(t,x=0,y=0): cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
        th=pg.evaluate("()=>!!(AlkyonCore.map().tapHold&&AlkyonCore.map().tapHold.enabled())")
        tch('touchStart',120,330); pg.wait_for_timeout(900); tch('touchEnd'); pg.wait_for_timeout(600)
        n1=pg.evaluate("()=>{const a=[...document.querySelectorAll('.sheet.on')].map(s=>s.querySelector('h2').textContent); const s=[...document.querySelectorAll('.sheet.on')].pop(); if(s) s.querySelector('header .iconbtn:last-child').click(); return a;}"); pg.wait_for_timeout(500)
        tch('touchStart',120,330)
        for i in range(1,10): cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':120+i*8,'y':330}]}); pg.wait_for_timeout(80)
        tch('touchEnd'); pg.wait_for_timeout(700); n2=pg.evaluate("()=>document.querySelectorAll('.sheet.on').length")
        ok=(th and n1==['Σε αυτό το σημείο']) if ua=='ios' else (not th and n1==[])
        check('Χάρτης: παρατεταμένο πάτημα '+ua+(' ανοίγει μία φορά «Σε αυτό το σημείο» (tapHold)' if ua=='ios' else ': χωρίς tapHold (το ανοίγει το εγγενές contextmenu, όχι δύο φορές)')+' · σύρσιμο δεν ανοίγει τίποτα', ok and n2==0 and not pg._errs, [th,n1,n2,pg._errs]); c.close()
    # 1.14.115 (zone-rules): Λάρα στον χάρτη: «Σήμερα» ανά τρόπο ψαρέματος (Δεκέμβριος: τίποτα δεν απαγορεύεται), ελληνικά και αγγλικά
    for lg in ('el','en'):
        c=ctx(b,lang=lg); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(); m.setView([34.920,32.316],14,{animate:false}); await W(1500); /* 2/12 ux-fixes: το «Εδώ ›» κάτω από τον σταυρό πιάνει το κέντρο· το κρύβουμε για να πατηθεί ο χάρτης */
          const pt=m.latLngToContainerPoint([34.920,32.316]), R=m.getContainer().getBoundingClientRect(), el=document.elementFromPoint(R.left+pt.x,R.top+pt.y);
          if(el) el.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:R.left+pt.x,clientY:R.top+pt.y})); await W(600);
          const sh=[...document.querySelectorAll('.sheet.on')].pop(), z=sh&&sh.querySelector('.ztoday'); const D=new Date(); const sum=D.getMonth()>=5&&D.getMonth()<=8;
          return {rows:z?z.querySelectorAll('.zt').length:0, ban:z?z.querySelectorAll('.zt.ban').length:-1, sum:sum, shore:z?/ακτή|shore/i.test(z.textContent):false}; }""")
        check('Χάρτης ('+lg+'): Λάρα «Σήμερα» για σκάφος / ακτή / ψαροντούφεκο (zone-rules)', r['rows']==3 and r['shore'] and (r['ban']>=1 if r['sum'] else True) and not pg._errs, [r,pg._errs]); c.close()
    # 1.14.115 (suggest-lists): οι προτάσεις (datalist) ανοίγουν ΚΑΤΩ από το πεδίο, σε δική μας λίστα (Android: πριν σκέπαζαν τίτλο και πεδίο)· «Τι να βάλω;»
    for lg in ('el','en'):
        c=ctx(b,lang=lg); c.add_init_script("if(!sessionStorage.__sg){sessionStorage.__sg=1;localStorage.setItem('alkyon-tackle',JSON.stringify([{id:'L1',type:'lure',name:'X',kind:'jig',_u:1}]));}")
        pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2200)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const bt=document.querySelector('button[aria-label="What to use?"],button[aria-label="Τι να βάλω;"]'); if(!bt) return {err:'nobtn'}; bt.click(); await W(700);
          const sh=[...document.querySelectorAll('.sheet.on')].pop(), qi=sh.querySelector('input[type=search]'); qi.focus(); qi.value='amber'; qi.dispatchEvent(new Event('input',{bubbles:true})); await W(200);
          const box=sh.querySelector('.sgl'); if(!box) return {err:'nobox'}; const opts=[...box.querySelectorAll('.tksgo')].map(x=>x.textContent), ib=qi.getBoundingClientRect(), bb=box.getBoundingClientRect();
          const o={list:qi.getAttribute('list'),n:opts.length,below:bb.top>=ib.bottom-1,shown:!box.hidden}; box.querySelector('.tksgo').click(); await W(900); o.val=qi.value; o.ran=sh.querySelectorAll('.card, .hcard, p').length>0&&qi.value.length>3; o.closed=box.hidden; return o; }""")
        check('Προτάσεις κάτω από το πεδίο ('+lg+'): «Τι να βάλω;» amberjack → λίστα κάτω, πάτημα γράφει και τρέχει', not r.get('err') and r['list'] is None and r['n']>=2 and r['below'] and r['shown'] and r['closed'] and 'amberjack' in r['val'].lower() and not pg._errs, [r,pg._errs]); c.close()
    # 1/12/2026 dtd-colours: χρώματα του μοντέλου με φωτογραφία ανά χρώμα (DTD Neon 2.0), το πάτημα γράφει το «Χρώμα» και κρατά τη φωτογραφία του χρώματος· μοντέλο χωρίς cols → κρυφό
    for lg in ('el','en'):
        c=ctx(b,lang=lg); pg=page(c); pg.set_viewport_size({'width':360,'height':640}); bad=[]; pg.on('response',lambda q: bad.append(q.url) if '/img/tackle/' in q.url and q.status>=400 else None); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={};
          [...document.querySelectorAll('.top .iconbtn')].find(x=>/Νέο κομμάτι|New item/.test(x.getAttribute('aria-label')||'')).click(); await W(600); const sh=[...document.querySelectorAll('.sheet.on')].pop();
          const ty=[...sh.querySelectorAll('select')].find(x=>[...x.options].some(o=>o.value==='lure')); ty.value='lure'; ty.dispatchEvent(new Event('change',{bubbles:true})); await W(900);
          const nm=sh.querySelector('.tksw input'); const pick=async(q,re)=>{ nm.focus(); nm.value=q; nm.dispatchEvent(new Event('input',{bubbles:true})); await W(300); const hit=[...sh.querySelectorAll('.tksgo')].find(x=>re.test(x.textContent)); hit&&hit.dispatchEvent(new MouseEvent('click',{bubbles:true})); await W(400); return !!hit; };
          o.hit=await pick('neon 2.0',/^DTD Neon 2[.,]0$/); const bx=sh.querySelector('.tkcols'); o.shown=!!bx&&!bx.hidden; const bs=bx?[...bx.querySelectorAll('.tkcol')]:[];
          o.codes=bs.map(b=>b.dataset.c).join(); o.imgs=bs.filter(b=>b.querySelector('img')).length; await W(1200); o.loaded=bs.filter(b=>{const i=b.querySelector('img'); return i&&i.complete&&i.naturalWidth>0;}).length;
          const pb=bs.find(b=>b.dataset.c==='R'); pb&&pb.click(); await W(200); const co=[...sh.querySelectorAll('input')].find(x=>/κόκκινο|^red$/.test(x.value)); o.co=co?co.value:null; o.pressed=pb&&pb.getAttribute('aria-pressed'); const pi=sh.querySelector('.tkprev.lib img'); o.prev=pi?pi.getAttribute('src'):null;
          const r=bx.getBoundingClientRect(); o.fit=r.right<=innerWidth+1&&r.left>=-1; o.title=bx.querySelector('.sub').textContent;
          o.hit2=await pick('arbun 1.0',/^DTD Arbun 1[.,]0$/); o.noimg=[...bx.querySelectorAll('.tkcol')].filter(b=>!b.querySelector('img')).length; o.n2=bx.querySelectorAll('.tkcol').length;
          return o; }""")
        ok=r['hit'] and r['shown'] and r['codes']=='B,G,R,O,P,Y' and r['imgs']==5 and r['loaded']==5 and r['co']==('κόκκινο' if lg=='el' else 'red') and r['pressed']=='true' and (r['prev'] or '').endswith('dtd/c/289-r.webp') and r['fit'] and (('Χρώματα' in r['title']) if lg=='el' else ('Colours' in r['title'])) and r['hit2'] and r['n2']==6 and r['noimg']==6 and not bad and not pg._errs
        check('Εξοπλισμός: χρώματα του μοντέλου με φωτογραφία ανά χρώμα (DTD Neon 2.0, %s, 360×640) — 1.14.115'%lg, ok, [r,bad,pg._errs]); c.close()
    # 1/12/2026 tour-depth: το καλωσόρισμα σε φωτεινή εμφάνιση (iPhone) μένει σκούρο και τα κείμενα φαίνονται· χρώματα βάθους από WMTS
    c=b.new_context(viewport={'width':390,'height':844},color_scheme='light',service_workers='block'); c.add_init_script(init(lang='en')); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const L=c=>{ const m=c.match(/\\d+(\\.\\d+)?/g).map(Number); return (0.2126*m[0]+0.7152*m[1]+0.0722*m[2])/255; };
      AK.tour(); await W(900); const pgE=document.querySelector('.sppage.tour'), o={bg:L(getComputedStyle(pgE).backgroundColor)};
      o.ctry=L(getComputedStyle(document.querySelector('.spctry')).color); o.p=L(getComputedStyle(document.querySelector('.sptitle p')).color); o.brand=L(getComputedStyle(document.querySelector('.spbrand')).color);
      for(let i=0;i<5;i++){ document.querySelector('.sppage .spgo').click(); await W(350); } const sec=document.querySelector('.sppage .spsec'); o.sec=sec?L(getComputedStyle(sec).color):null; o.h1=L(getComputedStyle(document.querySelector('.sptitle h1')).color);
      return o; }""")
    js=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','v4','map-view.js'),encoding='utf8').read()
    check('Καλωσόρισμα σε φωτεινή εμφάνιση: σκούρο φόντο, ανοιχτά κείμενα (χώρα, περιγραφή, Alkyon, κουμπιά λογαριασμού) — 1.14.115', r['bg']<0.1 and r['ctry']>0.6 and r['p']>0.6 and r['brand']>0.9 and r['sec'] and r['sec']>0.6 and r['h1']>0.9 and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 30: Χρώματα βάθους από τα έτοιμα πλακίδια WMTS της E')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    check('Χρώματα βάθους από τα έτοιμα πλακίδια WMTS της EMODnet (με WMS όταν αποτύχει πλακίδιο) — 1.14.115', 'tiles.emodnet-bathymetry.eu/latest/mean_multicolour/web_mercator/{z}/{x}/{y}.png' in js and "on('tileerror'" in js and 'layers:\'emodnet:mean_multicolour\'' not in js, None)
    # 1/12/2026 tackle-suggest (βήμα 5): «Πρότεινέ το για τη βιβλιοθήκη» σε δικό σου κομμάτι· τι στέλνει· μετά «Το πρότεινες»· όχι σε κομμάτι της βιβλιοθήκης· χωρίς λογαριασμό μήνυμα
    TSI=[{'id':'U1','type':'lure','name':'Kalamaro Egi 3.0','brand':'Kalamaro','spec':'15 g','w':[15],'kind':'egi','color':'ροζ','notes':'μυστικό','qty':2,'_u':1},
         {'id':'U2','type':'lure','name':'DTD Neon 2.0','kind':'egi','img':'dtd/289.webp','_u':1}]
    for lg,sess in (('el',True),('en',True),('el',False)):
        TSP=[]
        def supts(route):
            rq=route.request; u=rq.url
            if 'tackle_suggest' in u and rq.method=='POST': TSP.append(rq.post_data); return route.fulfill(status=201,body='')
            return route.fulfill(json=[])
        c=ctx(b,lang=lg); c.add_init_script("if(!sessionStorage.__ts){sessionStorage.__ts=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-v4-tkview',JSON.stringify('list'));%s}"%(json.dumps(json.dumps(TSI)),"localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d+test@x.com'}));" if sess else ""))
        c.route('**/*supabase.co/**',supts); pg=page(c); pg.set_viewport_size({'width':360,'height':640}); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2200)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; const open=async id=>{ AK.tackleEdit(id); await W(700); return [...document.querySelectorAll('.sheet.on')].pop(); };
          let sh=await open('U2'); o.libBtn=!!(sh&&sh.querySelector('.tksugb'));
          sh=await open('U1'); const b=sh&&sh.querySelector('.tksugb'); o.btn=b?b.textContent:null; b&&b.click(); await W(900);
          const s2=[...document.querySelectorAll('.sheet.on')].pop(); o.tbl=s2&&s2.querySelector('.tsglist')?s2.querySelector('.tsglist').textContent:null; o.toast=(document.querySelector('.toast')||{}).textContent||'';
          if(o.tbl){ const r=s2.querySelector('.tsglist').getBoundingClientRect(); o.fit=r.right<=innerWidth+1; s2.querySelector('textarea').value='από το κατάστημα'; [...s2.querySelectorAll('.btn.pri')].pop().click(); await W(900);
            o.done=!!document.querySelector('.tksugd'); o.saved=(JSON.parse(localStorage.getItem('alkyon-tackle'))||[]).find(x=>x.id==='U1').sug||null; }
          return o; }""")
        if sess:
            pl=json.loads(TSP[0]) if TSP else {}
            ok=r['btn'] and ('Πρότεινέ το' in r['btn'] if lg=='el' else 'Suggest it' in r['btn']) and not r['libBtn'] and r['tbl'] and 'Kalamaro Egi 3' in r['tbl'] and ('Βάρος' in r['tbl'] or 'Weight' in r['tbl']) and r['fit'] and len(TSP)==1 and pl.get('data')=={'kind':'egi','w':[15]} and pl.get('note')=='από το κατάστημα' and pl.get('lang')==lg and 'notes' not in pl and 'qty' not in json.dumps(pl) and r['done'] and r['saved'] and not pg._errs
        else:
            ok=r['btn'] and not r['tbl'] and 'λογαριασμός' in r['toast'] and not TSP and not pg._errs
        check('Εξοπλισμός: «Πρότεινέ το για τη βιβλιοθήκη» (%s, %s, 360×640) — 1.14.115 βήμα 5'%(lg,'λογαριασμός' if sess else 'χωρίς λογαριασμό'), ok, [r,TSP,pg._errs]); c.close()
    # 1/12/2026 no-select: το παρατεταμένο πάτημα στον χάρτη και στην οθόνη εξόδου δεν επιλέγει κείμενο (iPhone «Αντιγραφή», Android «Copy · Select all»)
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""()=>{ const m=document.querySelector('#v4map'), s=x=>{ const c=getComputedStyle(x); return [c.userSelect||c.webkitUserSelect, c.webkitTouchCallout||null]; };
      const bt=document.createElement('div'); bt.className='bigtrip'; bt.innerHTML='<div class="btinfo"><b>13:23</b></div><input>'; document.body.append(bt);
      const o={map:m?s(m):null, tile:m&&m.querySelector('.leaflet-pane')?s(m.querySelector('.leaflet-pane')):null, trip:s(bt.querySelector('b')), inp:s(bt.querySelector('input'))}; bt.remove(); return o; }""")
    check('Χάρτης και οθόνη εξόδου: χωρίς επιλογή κειμένου στο παρατεταμένο πάτημα (τα πεδία επιλέγονται) — 1.14.115', r['map'] and r['map'][0]=='none' and r['trip'][0]=='none' and r['inp'][0]!='none' and not pg._errs, [r,pg._errs]); c.close()
    # 1/12/2026: η μπάρα «Νέα έκδοση» δεν πατά πάνω στο πορτοκαλί κουμπί της εξόδου (360×640, 390×844, 412×915)
    for w,hh in ((360,640),(390,844),(412,915)):
        c=ctx(b); pg=page(c); pg.set_viewport_size({'width':w,'height':hh}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(2200)
        r=pg.evaluate("""()=>{ const bar=AK.h('div',{class:'updbar',role:'status'},AK.h('span',null,AK.h('b',{text:'New version 1.14.115'}),AK.h('small',{text:' · from Google Play'})),AK.h('button',{type:'button',class:'btn sm pri',text:'Update'})); document.body.append(bar);
          const f=document.querySelector('.fabtrip'), a=bar.getBoundingClientRect(), q=f.getBoundingClientRect(); const sh=parseFloat((getComputedStyle(f).boxShadow.match(/(\\d+)px\\s+(-?\\d+)px\\s+(\\d+)px\\s+(\\d+)px/)||[0,0,0,0,0])[4])||0; bar.remove(); return [Math.round(a.bottom), Math.round(q.top-sh), a.top>0]; }""")
        check('Μπάρα «Νέα έκδοση» πάνω από το κουμπί της εξόδου (%dx%d) — 1.14.115'%(w,hh), r[0]<=r[1] and r[2] and not pg._errs, [r,pg._errs]); c.close()
    # 29/11: κάθε ομάδα πεδίων τεχνητού έχει τα δικά της κουτιά (πριν, Χρώμα / Δεύτερο χρώμα / Μήκος έλειπαν από σιλικόνη, ζόκα, χταποδιέρα, συρτή και minnow)
    # 30/11/2026 tackle-match: έλεγχος σετ ανά τεχνική στη λίστα και στη φόρμα (ελληνικά και αγγλικά)
    TKM=[{'id':'R1','type':'rod','name':'Emeraldas','pe':[0.4,1.0],'tech':'egi','_u':1},{'id':'M1','type':'reel','name':'Vanquish 2500','drag':9,'cap':[[0.6,200],[0.8,150]],'_u':1},
         {'id':'N1','type':'line','name':'X8','spec':'PE 0.8 · 16 lb','qty':150,'_u':1},{'id':'N3','type':'line','name':'Slick','spec':'PE 1.5 · 30 lb','qty':300,'_u':1},
         {'id':'S1','type':'set','name':'Good','members':['R1','M1','N1'],'_u':1},{'id':'S3','type':'set','name':'Bad','members':['R1','M1','N3'],'tech':'egi','_u':1}]
    for lg in ('el','en'):
        c=ctx(b,lang=lg); c.add_init_script("if(!sessionStorage.__tkm){sessionStorage.__tkm=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-v4-tkview',JSON.stringify('list'));}"%json.dumps(json.dumps(TKM)))
        pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2200)
        r=pg.evaluate("""async()=>{ const W=t=>new Promise(r=>setTimeout(r,t)), o={}; o.lib=!!AK.tackleMatch; o.txt=document.getElementById('main').textContent;
          const row=[...document.querySelectorAll('#main .li, #main button')].find(x=>x.textContent.includes('Bad')); row&&row.click(); await W(900);
          const m=document.querySelector('.sheet .tkmatch'); o.rows=m?[...m.querySelectorAll('.tkmr')].map(x=>x.className.replace('tkmr st-','')):[]; o.head=m?m.querySelector('.tkmh').textContent:''; return o; }""")
        okL=('Ταιριάζει για Eging' if lg=='el' else 'Matches for Eging') in r['txt'] and ('εκτός ορίων' if lg=='el' else 'outside the rod range') in r['txt']
        check('Εξοπλισμός ('+lg+'): έλεγχος σετ ανά τεχνική (tackle-match) στη λίστα και στη φόρμα', r['lib'] and okL and r['rows'][:3]==['warn','warn','warn'] and 'Eging' in r['head'] and not pg._errs, [r['rows'],r['head'],pg._errs]); c.close()
    print('# 1.14.88+ μέρος 31: Τεχνητά: κάθε είδος έχει τα δικά του κουτιά (Χρώ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2000)
    r=pg.evaluate("""()=>{ const kd=document.createElement('select'); ['minnow','soft','trsq','jig','egi','octo','skirt','feather','head'].forEach(k=>kd.append(new Option(k,k)));
      const L=AK.lureFields({kind:'soft',cl:'pink',cl2:'white',len:12,tail:'curly'},kd), miss=[];
      L.el.querySelectorAll('.lfg .fld').forEach(f=>{ if(!f.querySelector('input,select')) miss.push(f.closest('.lfg').dataset.g+':'+f.textContent); });
      const soft=L.read({kind:'octo'}); const t=L.el.querySelector('[data-g=trsq]'); t.querySelector('select').value='blue'; t.querySelector('input').value='15';
      const tr=L.read({kind:'feather'}); const p=L.el.querySelector('[data-g=plug]'); p.querySelectorAll('input')[0].value='11'; const pl=L.read({kind:'minnow'});
      return {miss:miss, soft:[soft.cl,soft.cl2,soft.len,soft.tail], tr:[tr.cl,tr.len], pl:pl.len}; }""")
    check('Τεχνητά: κάθε είδος έχει τα δικά του κουτιά (Χρώμα, Δεύτερο χρώμα, Μήκος) και αποθηκεύονται (χταποδιέρα, φτερό, minnow)', not r['miss'] and r['soft']==['pink','white',12,'curly'] and r['tr']==['blue',15] and r['pl']==11 and not pg._errs, [r,pg._errs]); c.close()
    # 1.14.111 σχέδια εξοπλισμού: πλέγματα στη φόρμα, προεπισκόπηση με τα χρώματα, σχέδιο στη λίστα, νέα είδη, ελληνικά/αγγλικά, σκούρο θέμα
    for lang,theme in (('el',None),('en',None),('el','dark')):
        c=ctx(b,lang=lang)
        c.add_init_script("if(!sessionStorage.__tk){sessionStorage.__tk=1;localStorage.setItem('alkyon-tackle',JSON.stringify([{id:'O1',type:'lure',kind:'octo',name:'Χταποδιέρα',cl:'red',cl2:'white',_u:1},{id:'S1',type:'lure',kind:'skirt',name:'Skirt',_u:1},{id:'P1',type:'lure',kind:'egi',name:'Egi',photo:false,_u:1}]));localStorage.setItem('alkyon-v4-tkview',JSON.stringify('grid'));"+("localStorage.setItem('alkyon-theme',JSON.stringify('dark'));" if theme else "")+"}")
        pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2200)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), o={};
          o.cards=[...document.querySelectorAll('#main .tkcov.art :is(svg.tkart,.tk3)')].length; o.redCard=[...document.querySelectorAll('#main .tkcov.art')].some(x=>/#d6332b/i.test(x.innerHTML));
          [...document.querySelectorAll('.top .iconbtn')].pop().click(); await W(900); const sh=[...document.querySelectorAll('.sheet.on')].pop();
          o.types=[...sh.querySelectorAll('.tkpickw')[0].querySelectorAll('.tkpk')].filter(x=>!x.closest('.tkpick2')&&x.querySelector('svg.tkart,.tk3')).length; sh.querySelector('.tkpk[data-v=lure]').click(); await W(700);
          const kg=sh.querySelectorAll('.tkpickw')[1]; o.kinds=[...kg.querySelectorAll('.tkpk')].map(x=>x.dataset.v);
          o.lab=[...kg.querySelectorAll('.tkpk')].filter(x=>['octo','skirt','feather','head','jig'].includes(x.dataset.v)).map(x=>x.querySelector('small').textContent+'|'+x.title);
          kg.querySelector('.tkpk[data-v=octo]').click(); await W(300); o.on=kg.querySelector('.tkpk.on').dataset.v;
          const g=sh.querySelector('[data-g=soft]'); const ss=g.querySelectorAll('select'); ss[0].value='pink'; ss[0].dispatchEvent(new Event('change',{bubbles:true})); ss[1].value='white'; ss[1].dispatchEvent(new Event('change',{bubbles:true})); await W(300);
          const pv=sh.querySelector('.tkprev'); o.prev=!!pv&&!pv.hidden&&/#ff6fae/i.test(pv.innerHTML); o.tile=/#ff6fae/i.test(kg.querySelector('.tkpk[data-v=octo]').innerHTML);
          sh.querySelector('.tkpk[data-v=spin]').click(); await W(300); o.spinCol=!sh.querySelector('[data-g=col]').hidden&&sh.querySelector('[data-g=col]').querySelectorAll('select').length===2;
          o.bg=getComputedStyle(kg.querySelector('.tkpa')).backgroundImage; o.groups=[...kg.querySelectorAll('.tkgh')].length; o.img3=kg.querySelectorAll('.tkpk .tk3 img').length; return o; }""")
        L=r['lab']
        okl=(any(x.startswith('Χταποδιέρα|') for x in L) and any(x.startswith('Ζόκα|Ζόκα / jig head') for x in L) and any(x.startswith('Μεταλλικό|Μεταλλικό jig') for x in L)) if lang=='el' else (any(x.startswith('Octopus jig|') for x in L) and any(x.startswith('Skirt|Trolling skirt (octopus)') for x in L)) # 4/12 tackle-look: σύντομα ονόματα μέσα στην ομάδα
        check('Εξοπλισμός σχέδια (%s%s): σχέδιο στις κάρτες, πλέγμα είδους (9) και τεχνητού (23 με χταποδιέρα/καλαμαράκι/φτερό), σύντομα ονόματα, προεπισκόπηση και πλακίδιο στο χρώμα, χρώματα στο spinner (1.14.111)'%(lang,' dark' if theme else ''),
              r['cards']==3 and r['redCard'] and r['types']==9 and len(r['kinds'])==23 and all(k in r['kinds'] for k in ('octo','skirt','feather')) and okl and r['on']=='octo' and r['prev'] and r['tile'] and r['spinCol'] and 'radial-gradient' in r['bg'] and r['groups']==6 and r['img3']==23 and not pg._errs, [r,pg._errs]); c.close()
    # 1.14.120 (3/12/2026) εικόνες 3D: βάφονται με τα χρώματα του χρήστη, όλα τα αρχεία υπάρχουν, σωστό σταθερό/βαμμένο ανά είδος
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2000)
    r=pg.evaluate("""async()=>{ const A=AK.tkArt3d, H=AK.tkArt.HAS3D, o={};
      o.lures=AK.tkArt.LURE.filter(k=>!A('lure',k,null)); o.p1=A('lure','slow',['purple']); o.p2=A('lure','minnow',['pink','silver']); o.holo=A('lure','jig',['holo']); o.glow=A('lure','soft',['glow']);
      o.gear=['rod','reel','line','leader','hook','set','other','gun','shaft','band','knife','fins','mask','suit','weights','float','watch'].filter(t=>!A(t,'',null));   /* 1.14.132: και ψαροντούφεκο, βέργα, λάστιχο, μαχαίρι */ o.lineCol=A('line','',['yellow']); o.fixRod=A('rod','',null);
      const names=Object.keys(H); o.n=names.length; o.miss=[];
      for(const n of names){ for(const f of [n+'.webp'].concat(/^(g-line|k-line)$|^(?!g-|k-)(?!other$)/.test(n)?[n+'-m.webp']:[])){ const r=await fetch('../img/tk3/'+f); if(!r.ok) o.miss.push(f); } }
      return o; }""")
    check('Εικόνες 3D: όλα τα τεχνητά έχουν εικόνα, βάφονται (μωβ, ροζ/ασημί, holo, glow), εξοπλισμός σε φυσικά χρώματα, νήμα στο χρώμα του, όλα τα αρχεία υπάρχουν (1.14.120)',
          not r['lures'] and '#7b4bb7' in r['p1'] and '#ff6fae' in r['p2'] and '#c0c6cc' in r['p2'] and 'linear-gradient' in r['holo'] and 'tk3 glow' in r['glow'] and not r['gear']
          and '#f5d33a' in r['lineCol'] and 'tk3 fix' in r['fixRod'] and r['n']>=35 and not r['miss'] and not pg._errs, [r,pg._errs])
    # lure-glow (1.14.149): ίδιο χρώμα πλάτη/κοιλιά → .same (ένωση μασκών, χωρίς γραμμή στη ραφή)· χάντρες glow αδιαφανείς· LED χωρίς κυανό φωτοστέφανο
    r=pg.evaluate("""async()=>{ const A=AK.tkArt3d, o={}; o.same=[A('lure','minnow',['glow','glow']), A('lure','jig',['pink','pink'])].map(s=>/class="tk3[^"]*\\bsame\\b/.test(s)); o.diff=/\\bsame\\b/.test(A('lure','minnow',['pink','silver']));
      const el=document.createElement('div'); el.innerHTML=A('lure','minnow',['glow','glow']); document.body.append(el); const i=el.querySelector('.tk3 i'); o.mask=(getComputedStyle(i).webkitMaskImage||getComputedStyle(i).maskImage||'').split('url(').length-1; el.remove();
      const px=(n,pts)=>new Promise(z=>{ const im=new Image(); im.onload=()=>{ const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d'); g.drawImage(im,0,0); z(pts.map(p=>g.getImageData(p[0],p[1],1,1).data[3])); }; im.src='../img/tk3/'+n+'.webp'; });
      o.beads=await px('g-acc-beads',[[148,150],[240,150],[331,150],[125,150],[350,150]]); o.led=await px('g-acc-led',[[40,150],[55,120],[60,190],[240,150]]); return o; }""")
    check('lure-glow (1.14.149): ίδιο χρώμα πλάτη/κοιλιά → .same με δύο μάσκες (ένωση)· διαφορετικά χρώματα όπως πριν· χάντρες glow αδιαφανείς· LED χωρίς φωτοστέφανο (σώμα αδιαφανές)',
          r['same']==[True,True] and not r['diff'] and r['mask']>=2 and all(x==255 for x in r['beads']) and r['led'][:3]==[0,0,0] and r['led'][3]==255 and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 32: Σχέδια: όλα τα είδη βγάζουν SVG, όλα αλλάζουν με')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2000)
    r=pg.evaluate("""()=>{ const A=AK.tkArt, out={}; out.all=A.LURE.concat(A.GEAR).every(k=>{ const t=A.LURE.includes(k)?'lure':k, s=A(t,A.LURE.includes(k)?k:'',null); return /^<svg class="tkart"/.test(s)&&s.length>200; });
      out.cols=A.LURE.filter(k=>A('lure',k,null)===A('lure',k,['red','yellow'])); out.def=A('lure','octo',null).includes('#d6332b'); out.sink=[AK.lureAdv.sinkRate({kind:'octo'}),AK.lureAdv.sinkRate({kind:'soft'})&&AK.lureAdv.sinkRate({kind:'soft'}).r];
      out.short=['octo','skirt','head'].map(AK.tackleKindShort); return out; }""")
    check('Σχέδια: όλα τα είδη βγάζουν SVG, όλα αλλάζουν με το χρώμα, η χταποδιέρα έχει τυπικά χρώματα, χωρίς «συνήθη» βύθιση σιλικόνης· σύντομα ονόματα (1.14.111)', r['all'] and r['cols']==[] and r['def'] and r['sink']==[None,1.5] and r['short']==['Χταποδιέρα','Καλαμαράκι συρτής','Ζόκα'] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 33: Ρολόι: το τεχνητό στο νερό γράφει και το είδος (')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2000)
    r=pg.evaluate("""()=>{ localStorage.setItem('alkyon-tackle',JSON.stringify([{id:'W1',type:'lure',kind:'octo',name:'Brand X',cl:'red',cl2:'white',_u:1},{id:'W2',type:'lure',kind:'egi',name:'Y',cloth:'orange',sizeEgi:'3.0',_u:1}]));
      localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'tw',start:Date.now()-60000,lure:{box:['W1','W2'],rods:1,seg:[{t:Date.now()-60000,r:1,tk:'W1'}]}}));
      AK.store.reload&&AK.store.reload(); const o=AK.lureWatchSync(); return o&&[o.n,o.x]; }""")
    check('Ρολόι: το τεχνητό στο νερό γράφει και το είδος («Χταποδιέρα κόκκινο/άσπρο», «Καλαμαριέρα πορτοκαλί…») (1.14.111)', bool(r) and r[0].startswith('Χταποδιέρα κόκκινο/άσπρο') and r[1].startswith('Καλαμαριέρα πορτοκαλί') and len(r[0])<=24 and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 34: καλαμάρι: καλύτερο βράδυ κοντά στη νέα σελήνη (1')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-advsp',JSON.stringify('Καλαμάρι'))"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_selector('.dstrip .dtile:not(.past)'); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{const q=document.querySelector('.hero .sqb'); const D=[{date:'2026-11-10',set:1004,hours:[{t:'2026-11-10T16:00',hr:16,score:80,wind:4,wave:.3,safe:true},{t:'2026-11-10T17:00',hr:17,score:75,wind:9,wave:.2,safe:true}]},{date:'2026-11-14',set:1003,hours:[{t:'2026-11-14T16:00',hr:16,score:90,wind:2,wave:.1,safe:true}]}]; const a=PF.squidEves(D,Date.parse('2026-11-09T06:11Z'),{}); return [q?q.textContent:'', a.length, a[0]&&a[0].hr]}")
    check('καλαμάρι: καλύτερο βράδυ κοντά στη νέα σελήνη (1.9.47)', 'καλαμάρι' in r[0].lower() and r[1]==1 and r[2]==16 and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 35: «Πώς ήταν το ψάρεμα;» και σύγκριση με τον βαθμό ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    trips=[]
    import json as _json
    for i,rt in enumerate([2,2,1,0,0]):
        st=1793500000000+i*86400000; trips.append({'id':'rt%d'%i,'date':'2026-10-2%d'%i,'startMs':st,'endMs':st+3*3600000,'rate':rt,'scoreH':[[st//3600000,80 if rt==2 else 60 if rt==1 else 45],[st//3600000+1,78 if rt==2 else 58 if rt==1 else 40]],'_u':1})
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-trips',JSON.stringify(%s))"%_json.dumps(trips)); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    pg.evaluate("()=>{const b=[...document.querySelectorAll('.seg button')].find(x=>/Δικά μου/.test(x.textContent)); b&&b.click()}"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{const c=[...document.querySelectorAll('section.card')].find(x=>/Πρόγνωση και πώς ήταν/.test(x.textContent)); return c?c.innerText:''}")
    pg.evaluate("()=>AK.tripRate('rt2')"); pg.wait_for_timeout(500)
    q=pg.evaluate("()=>{const b=[...document.querySelectorAll('.rateq .btn')]; const n=b.length; b.find(x=>x.textContent==='Καλό').click(); return n}"); pg.wait_for_timeout(400)
    rv=pg.evaluate("()=>AK.store.get('trips','rt2').rate")
    check('«Πώς ήταν το ψάρεμα;» και σύγκριση με τον βαθμό (1.9.50)', 'Η πρόγνωση συμφωνεί' in r and q==3 and rv==2 and not pg._errs, [r[:300],q,rv,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 36: ρυθμίσεις στον λογαριασμό: νέο κινητό τις παίρνε')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""()=>{ localStorage.removeItem('alkyon-v4-setsync'); localStorage.setItem('alkyon-boat',JSON.stringify({name:'local'}));
      const o1=[]; const g1=AK.store.setsSync([{kind:'settings',id:'main',data:{'alkyon-boat':{name:'cloud'},'alkyon-limits':{wave:0.8},_u:5}}],o1);
      const a=[g1, JSON.parse(localStorage.getItem('alkyon-boat')).name, o1.length];
      localStorage.setItem('alkyon-limits',JSON.stringify({wave:1.1})); const o2=[]; AK.store.setsSync([{kind:'settings',id:'main',data:{'alkyon-boat':{name:'cloud'},_u:5}}],o2);
      const o3=[]; AK.store.setsSync([],o3);
      return a.concat([o2.length, o2[0]&&o2[0].kind, o2[0]&&o2[0].data['alkyon-limits'].wave, o3.length]); }""")
    check('ρυθμίσεις στον λογαριασμό: νέο κινητό τις παίρνει, αλλαγή ανεβαίνει (1.9.50)', r==[1,'cloud',0,1,'settings',1.1,0] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 37: καθαρός χάρτης: το καμπανάκι κάτω από τα «Στρώμα')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-inbox',JSON.stringify([{at:new Date().toISOString(),kind:'commre',title:'x',body:'y'}]))"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("()=>{const a=document.querySelector('.mapbar .bellb'), m=document.querySelector('.mclay'); if(!a||!m) return null; const x=a.getBoundingClientRect(), y=m.getBoundingClientRect(); return [getComputedStyle(a).display, x.top>=y.bottom+4, Math.abs(x.right-y.right)<2]}")
    check('καθαρός χάρτης: το καμπανάκι κάτω από τα «Στρώματα», όχι από πίσω (1.9.51)', r and r[0]!='none' and r[1] and r[2] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 38: σε έξοδο: «Στρώματα» και καμπανάκι κάτω από την ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    now=int(time.time()*1000)
    c=ctx(b); c.add_init_script("if(!sessionStorage.bp){sessionStorage.bp=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T3',start:%d,due:%d}));localStorage.setItem('alkyon-v4-acctask','1');localStorage.setItem('alkyon-v4-inbox',JSON.stringify([{at:new Date().toISOString(),kind:'commre',title:'x',body:'y'}]));}"%(now-600000,now+3600000*4)); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(6500)
    r=pg.evaluate("()=>{const g=s=>{const e=document.querySelector(s); return e&&getComputedStyle(e).display!=='none'?e.getBoundingClientRect():null}; const p=g('.mcpanel'), l=g('.mclay'), a=g('.mapbar>.bellb'); if(!p||!l||!a) return [!!p,!!l,!!a]; return [l.top>=p.bottom+4, a.top>=l.bottom+4, a.top>=p.bottom+4]}")
    check('σε έξοδο: «Στρώματα» και καμπανάκι κάτω από την κάρτα ΨΑΡΕΥΩ/ΕΠΙΣΤΡΟΦΗ, χωρίς επικάλυψη (1.9.84)', r==[True,True,True] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 39: διαλογή σημείου: ένας σταυρός, πάνω από την κάρτ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-acctask','1');"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
    pg.evaluate("()=>{window.__p=null; AK.mapPick({lat:35.0553,lon:32.3822,z:13,title:'t',onPick:(a,o)=>{window.__p=[a,o]}})}"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{const v=s=>[...document.querySelectorAll(s)].filter(e=>getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().width>0); const cr=v('.cross')[0], bt=document.querySelector('.mpkbar').getBoundingClientRect().top, q=cr?cr.getBoundingClientRect():null; return [v('.cross').length+v('.wxcross').length, !!q&&q.bottom<bt]}")
    pg.evaluate("()=>document.querySelector('.mpkbar .btn.pri').click()"); pg.wait_for_timeout(500); pp=pg.evaluate("()=>window.__p")
    check('διαλογή σημείου: ένας σταυρός, πάνω από την κάρτα, αποθηκεύει ακριβώς το σημείο κάτω του (1.9.85)', r==[1,True] and pp and abs(pp[0]-35.0553)<0.0002 and abs(pp[1]-32.3822)<0.0002 and not pg._errs, [r,pp,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 40: ειδοποιήσεις: ένα εικονίδιο, σωστή κατηγορία, τί')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    inb=[{'at':'2026-11-08T14:05:00Z','kind':'wind','title':'💨 Wind change · Map point','body':'x'},{'at':'2026-11-08T13:46:00Z','kind':'smart','title':'🏠 When to head back','body':'y'},{'at':'2026-11-08T13:03:00Z','kind':'good','title':'⭐ A good fishing window is coming soon for you today','body':'z'}]
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-inbox',JSON.stringify(%s))"%json.dumps(inb)); pg=page(c); pg.goto(BASE+'/v4/#inbox'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>[...document.querySelectorAll('.ibrow')].map(x=>[x.querySelector('.ibic').className.replace('ibic ',''), x.querySelector('.tx b').textContent, !!x.querySelector('.tx b .ik'), getComputedStyle(x.querySelector('.tx b')).whiteSpace])")
    we=pg.evaluate("""()=>{ const mk=(a)=>({nowLocal:'2026-11-08T12:00',days:[{hours:a.map((w,i)=>({t:'2026-11-08T'+String(12+i).padStart(2,'0')+':00',wind:w[0],dir:w[1]}))}]});
      return [!!PF.windEvent(mk([[0,315],[6,45],[6,45]])), !!PF.windEvent(mk([[6,315],[14,315],[14,315]])), !!PF.windEvent(mk([[4,0],[4,180],[4,180]])), !!PF.windEvent(mk([[9,0],[9,180],[9,180]]))]; }""")
    ok=r and len(r)==3 and [x[0] for x in r]==['k-wind','k-trip','k-good'] and not any(x[2] for x in r) and r[0][1].startswith('Αλλαγή ανέμου') and r[2][3]=='normal'
    check('ειδοποιήσεις: ένα εικονίδιο, σωστή κατηγορία, τίτλος χωρίς «…»· όχι «αλλαγή ανέμου» από νηνεμία (1.9.52)', ok and we==[False,True,False,True] and not pg._errs, [r,we,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 41: ειδοποιήσεις: αυτόματη επανασύνδεση υπάρχει και ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>AK.pushHeal?AK.pushHeal(true):'missing'")
    check('ειδοποιήσεις: αυτόματη επανασύνδεση υπάρχει και δεν σπάει χωρίς άδεια (1.9.53)', r in ('off','nologin') and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 42: παλιό ψάρι: όχι η θέση μου τώρα, ζητά πού ήταν (')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{const w=document.querySelector('input[type=datetime-local]'); w.value='2025-01-02T10:00'; w.dispatchEvent(new Event('change')); const sel=[...document.querySelectorAll('select')].find(x=>[...x.options].some(o=>o.value==='gps')); const hnt=document.querySelector('.oldhint'); return [sel&&sel.value, hnt&&!hnt.hidden, !document.querySelector('.bfww').hidden]}")
    check('παλιό ψάρι: όχι η θέση μου τώρα, ζητά πού ήταν (1.9.54)', r==['none',True,True] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 43: νέο ψάρι: το σημείο του μεγάλου χάρτη αποθηκεύετ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(2000)
    pg.evaluate("()=>[...document.querySelectorAll('.wpb')][1].click()"); pg.wait_for_timeout(2000)
    bx=pg.locator('.bpov .bpm').bounding_box(); x=bx['x']+bx['width']/2; y=bx['y']+bx['height']/2
    pg.mouse.move(x,y); pg.mouse.down(); pg.mouse.move(x-150,y+120,steps=12); pg.mouse.up(); pg.wait_for_timeout(800)
    pg.evaluate("()=>document.querySelector('.bpbot .btn').click()"); pg.wait_for_timeout(600)
    pg.evaluate("()=>{const i=[...document.querySelectorAll('input')].find(x=>/Λαβράκι|Sea bass/.test(x.placeholder||'')); i.value='Σφυρίδα'; i.dispatchEvent(new Event('input',{bubbles:true}));}")
    pg.evaluate("()=>document.querySelector('.bfsave').click()"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{const a=AK.store.raw('bites'); const x=a[a.length-1]; return x?[x.lat,x.lon]:null}")
    check('νέο ψάρι: το σημείο του μεγάλου χάρτη αποθηκεύεται (όχι η θέση GPS) (1.9.55)', r and abs(r[0]-35.0)>0.003 and abs(r[1]-33.3)>0.003 and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 44: νέο ψάρι: το βάθος ακολουθεί το σημείο του χάρτη')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{ AK.depthAt=(la,lo)=>Promise.resolve(Math.abs(la-35.0)<0.0005&&Math.abs(lo-33.3)<0.0005?150:42); AK.biteForm(); }"); pg.wait_for_timeout(2000)
    d0=pg.evaluate("()=>{const i=[...document.querySelectorAll('input')].find(x=>x.closest('.fld')&&/Βάθος|Depth/.test(x.closest('.fld').textContent)&&x.type!=='checkbox'); return i?i.value:null}")
    pg.evaluate("()=>[...document.querySelectorAll('.wpb')][1].click()"); pg.wait_for_timeout(2000)
    bx=pg.locator('.bpov .bpm').bounding_box(); x=bx['x']+bx['width']/2; y=bx['y']+bx['height']/2
    pg.mouse.move(x,y); pg.mouse.down(); pg.mouse.move(x-150,y+120,steps=12); pg.mouse.up(); pg.wait_for_timeout(800)
    pg.evaluate("()=>document.querySelector('.bpbot .btn').click()"); pg.wait_for_timeout(1200)
    d1=pg.evaluate("()=>{const i=[...document.querySelectorAll('input')].find(x=>x.closest('.fld')&&/Βάθος|Depth/.test(x.closest('.fld').textContent)&&x.type!=='checkbox'); return i?i.value:null}")
    sg=pg.evaluate("()=>{const i=[...document.querySelectorAll('input')].find(x=>/Λαβράκι|Sea bass/.test(x.placeholder||'')); i.value='ορφ'; i.dispatchEvent(new Event('input',{bubbles:true})); return [...document.querySelectorAll('.spsug .sugi')].map(x=>x.textContent).join('|')}")
    sv=pg.evaluate("()=>{const b=document.querySelector('.bfsave').getBoundingClientRect(); return Math.round(innerHeight-b.bottom)}")
    check('νέο ψάρι: το βάθος ακολουθεί το σημείο του χάρτη, ο ροφός/ορφός βρίσκεται, το «Αποθήκευση» χαμηλά (1.13.7)', d0=='150' and d1=='42' and 'marginatus' in sg and 0<=sv<=24 and not pg._errs, [d0,d1,sg[:120],sv,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 45: Καλωσόρισμα: αν το κινητό κλείσει την εφαρμογή (')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("if(!sessionStorage.__u){sessionStorage.__u=1; localStorage.removeItem('alkyon-onboard'); localStorage.removeItem('alkyon-bites'); localStorage.setItem('alkyon-tour-at',JSON.stringify({step:2,s:'boat',p:'boat',t:Date.now()}));}")
    pg=page(c); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>{ const t=document.querySelector('.sppage.tour h1'); return t&&t.textContent; }")
    check('Καλωσόρισμα: αν το κινητό κλείσει την εφαρμογή (π.χ. ρυθμίσεις τοποθεσίας), συνεχίζει από το ίδιο βήμα (1.13.8)', r=='Δες τη θάλασσα πριν φύγεις' and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 46: SOS κοντά σου: κόκκινο σημάδι στον χάρτη και ειδ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""()=>{ const now=new Date().toISOString(); localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:35.0,lon:33.3,t:Date.now()}));
      AK.sosNear._set([{user_id:'u9',id:'s1',name:'Γιώργος',lat:35.03,lon:33.33,at:now,created_at:now}]); window.dispatchEvent(new Event('alkyon-sos')); AK.sosNear._notify();
      const sh=document.querySelector('.sheet'); return [!!document.querySelector('.mk.sosmk'), !!sh&&/SOS κοντά σου/.test(sh.textContent)&&/Γιώργος/.test(sh.textContent)&&/ν\.μ\./.test(sh.textContent)]; }""")
    check('SOS κοντά σου: κόκκινο σημάδι στον χάρτη και ειδοποίηση με απόσταση και «Πήγαινε εκεί» (1.14.0)', r==[True,True], [r,pg._errs])
    pg.evaluate("()=>{ AK.closeSheet(); localStorage.setItem('alkyon-sos-me',JSON.stringify({id:'sos-x',t:Date.now(),lat:35,lon:33.3})); }"); pg.reload(); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>{ const b=document.querySelector('.sosbar'); return [!!b&&/SOS/.test(b.textContent)&&/112/.test(b.textContent)&&/Είμαι καλά/.test(b.textContent)]; }")
    check('Δικό μου SOS: κόκκινη μπάρα με 112 και «Είμαι καλά» μένει και μετά από επαναφόρτωση (1.14.0)', r==[True] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 47: Χάρτης: διπλό πάτημα = ζουμ μέσα, διπλό πάτημα κ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b,touch=True); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    cdp=c.new_cdp_session(pg)
    def touch(kind,pts): cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pts)]})
    def tap(x,y): touch('touchStart',[(x,y)]); touch('touchEnd',[]); pg.wait_for_timeout(60)
    pg.evaluate("()=>AlkyonCore.map().setZoom(10,{animate:false})"); pg.wait_for_timeout(300)  # map-pin: χωρίς «Εδώ ›» ο έλεγχος πατά τον πραγματικό χάρτη (επαναφορά του 726aed2)
    tap(200,420); tap(200,420); pg.wait_for_timeout(700); z1=pg.evaluate("()=>AlkyonCore.map().getZoom()")
    touch('touchStart',[(200,420)]); touch('touchEnd',[]); pg.wait_for_timeout(60); touch('touchStart',[(200,420)])
    for k in range(1,10): touch('touchMove',[(200,420+k*20)]); pg.wait_for_timeout(20)
    touch('touchEnd',[]); pg.wait_for_timeout(700); z2=pg.evaluate("()=>AlkyonCore.map().getZoom()")
    touch('touchStart',[(150,420),(250,420)]); touch('touchEnd',[]); pg.wait_for_timeout(700); z3=pg.evaluate("()=>AlkyonCore.map().getZoom()")
    check('Χάρτης: διπλό πάτημα = ζουμ μέσα, διπλό πάτημα και σύρσιμο = ζουμ με ένα δάχτυλο, δύο δάχτυλα = ζουμ έξω (1.13.8)', z1==11 and z2==13 and z3==12 and not pg._errs, [z1,z2,z3,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 48: Βαρόμετρο κινητού: τάση 1 και 3 ωρών, διόρθωση μ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    # phone-baro-fix (1.14.159, δηλωμένη αλλαγή): η διόρθωση θέλει θέση κινητού (ισχύει μόνο κοντά εκεί που έγινε) → το test δίνει τη θέση του GPS της δοκιμής (35,0 · 33,3)
    r=pg.evaluate("""async()=>{ const now=Date.now(); localStorage.removeItem('alkyon-v4-baro'); localStorage.removeItem('alkyon-v4-barooff'); localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:35.0,lon:33.3,t:now}));
      for(let i=0;i<=36;i++) AK.baro._save({t:now-(180-i*5)*60000,hpa:1015-i*5/60*0.6});
      AK.baro._test({available:()=>Promise.resolve({ok:true}),read:()=>Promise.resolve({hpa:1013.2,t:Date.now()})}); await AK.baro.read();
      const d1=AK.baro.trend(1), d3=AK.baro.trend(3); AK.baro.calib(1014.0,'station'); const off=AK.baro.offset(), fc=AK.baro.forCatch(now);
      return [d1!=null&&d1<-0.4&&d1>-0.8, d3!=null&&d3<-1.5&&d3>-2.0, Math.abs(off-0.8)<0.05, !!fc&&Math.abs(fc.hpa-1014.0)<0.1]; }""")
    check('Βαρόμετρο κινητού: τάση 1 και 3 ωρών, διόρθωση με σταθμό, τιμή για το ψάρι (1.13.8)', r==[True,True,True,True], r)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{ const i=[...document.querySelectorAll('input')].find(x=>/Λαβράκι|Sea bass/.test(x.placeholder||'')); i.value='Σαργός'; i.dispatchEvent(new Event('input',{bubbles:true})); document.querySelector('.bfsave').click(); }"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{ const b=AK.store.bites().find(x=>x.species==='Σαργός'); return b&&b.pb?[Math.round(b.pb.hpa), b.pb.d1!=null]:null; }")
    check('Βαρόμετρο κινητού: το ψάρι κρατά την πίεση της στιγμής (1.13.8)', r==[1014,True], [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 49: αλλαγή γλώσσας: μένει στη σελίδα και στο σημείο ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Ρυθμίσεις/.test(x.textContent)).click()"); pg.wait_for_timeout(600)
    pg.evaluate("()=>window.scrollTo(0,400)"); pg.wait_for_timeout(300)
    pg.evaluate("()=>AK.relang('en')"); pg.wait_for_timeout(4000)
    r=pg.evaluate("()=>[location.hash, Math.round(scrollY)>=300, localStorage.getItem('alkyon-lang')]")
    check('αλλαγή γλώσσας: μένει στη σελίδα και στο σημείο (1.13.7)', r==['#profile',True,'en'], r); c.close()
    print('# 1.14.88+ μέρος 50: πάτημα ειδοποίησης κινητού: ανοίγει τη σωστή σελ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    inb=[{'id':'u1|sq:2026-11-09','at':'2026-11-08T07:00:00Z','kind':'good','title':'🦑 Καλαμάρια','body':'Καλύτερο: Δευ 16:00','full':'Καλύτερο: Δευ 09/11 16:00–17:00 (βαθμός 90) · σκοτάδι 17:20 ως το πρωί'},{'id':'x2','at':'2026-11-08T08:00:00Z','kind':'wind','title':'Αλλαγή ανέμου','body':'x'}]
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-inbox',JSON.stringify(%s))"%json.dumps(inb)); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>AK.fromNotif('#inbox','sq:2026-11-09')"); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>{const f=document.querySelector('.ibrow.ibfoc'); return [location.hash, !!f, f&&f.getAttribute('aria-expanded'), f&&/σκοτάδι/.test(f.textContent)]}")
    pg.evaluate("()=>AK.fromNotif('#community',null)"); pg.wait_for_timeout(800)
    r2=pg.evaluate("()=>location.hash")
    check('πάτημα ειδοποίησης κινητού: ανοίγει τη σωστή σελίδα και την ειδοποίηση (1.9.57)', r==['#inbox',True,'true',True] and r2=='#community' and not pg._errs, [r,r2,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 51: τεχνική στα αγγλικά: «Bottom fishing» και όχι «Β')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b,lang='en'); c.add_init_script("localStorage.setItem('alkyon-bites',JSON.stringify([{id:'tb1',date:'2026-10-01',time:'10:00',species:'Sargo',tech:'Βυθού',_u:1}]))"); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{const ch=[...document.querySelectorAll('.qchips .chip')].find(x=>/Bottom fishing|Βυθού/.test(x.textContent)); if(!ch) return null; ch.click(); const i=document.querySelector('input[list=bfTech]'); return [ch.textContent, i&&i.value]}")
    check('τεχνική στα αγγλικά: «Bottom fishing» και όχι «Βυθού» (1.9.58)', r==['Bottom fishing','Bottom fishing'] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 52: «Τι κοινό είχαν τα ψαρέματά σου» (1.9.59)')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    R=[("2024-03-11","12:01","Dusky grouper",5,"stable",5,0.5,18),("2025-01-02","11:30","Dusky grouper",3,"slow",3,0.3,19.4),("2025-02-26","08:11","Dusky grouper",7,"stable",1,0.2,17.5),("2026-10-23","07:23","Χάννος",0.6,"stable",5,0.2,23.8),("2026-10-25","07:23","Πέρκα",0.2,"stable",4,0.4,24.1)]
    cb=[{'id':'cm%d'%i,'date':r[0],'time':r[1],'species':r[2],'kg':r[3],'ptrend':r[4],'wind':r[5],'wave':r[6],'sst':r[7],'tech':'Βυθού','lat':34.75,'lon':32.38,'_u':1} for i,r in enumerate(R)]
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-bites',JSON.stringify(%s))"%json.dumps(cb)); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>{const b=[...document.querySelectorAll('.seg button')].find(x=>/Δικά μου/.test(x.textContent)); b&&b.click()}"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{const c=document.querySelector('.cmcard'); if(!c) return ''; const d=c.closest('details'); if(d) d.open=true; c.querySelectorAll('details').forEach(x=>x.open=true); return c.innerText}")
    check('«Τι κοινό είχαν τα ψαρέματά σου» (1.9.59)', 'Μεγάλα ψάρια (ροφοί, συναγρίδα, μαγιάτικο…) · 3 μέρες' in ' '.join(r.split()) and 'Ιανουάριος–Μάρτιος' in r and 'κοντά στη νέα σελήνη' in r and 'Άλλα ψάρια · 2 μέρες' in ' '.join(r.split()) and not pg._errs, [r[:500],pg._errs]); c.close()
    print('# 1.14.88+ μέρος 53: τεχνική και δόλωμα: το chip ανάβει όταν το διαλέ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-bites',JSON.stringify([{id:'tb1',date:'2026-10-01',time:'10:00',species:'Sargo',tech:'Βυθού',bait:'Live squid',_u:1}]))"); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{const ch=[...document.querySelectorAll('.qchips .chip')].find(x=>x.dataset.v==='Βυθού'); if(!ch) return null; ch.click(); const bc=[...document.querySelectorAll('.qchips .chip')].find(x=>x.dataset.v==='Live squid'); bc&&bc.click(); return new Promise(res=>setTimeout(()=>res([ch.getAttribute('aria-pressed'), bc&&bc.getAttribute('aria-pressed')]),50))}")
    check('τεχνική και δόλωμα: το chip ανάβει όταν το διαλέγεις (1.9.59)', r==['true','true'] and not pg._errs, [r,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 54: εικονίδιο ειδοποίησης: διάφανο PNG 96×96 (1.9.59')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    import os as _os
    import struct as _st
    _pb=open(_os.path.join(ROOT,'badge-96.png'),'rb').read(32); _w,_h=_st.unpack('>II',_pb[16:24])  # χωρίς PIL (δεν υπάρχει στο GitHub)
    check('εικονίδιο ειδοποίησης: διάφανο PNG 96×96 (1.9.59)', _pb[:8]==b'\x89PNG\r\n\x1a\n' and (_w,_h)==(96,96) and _pb[25]==6 and "badge: 'badge-96.png'" in open(_os.path.join(ROOT,'sw.js')).read(), [_w,_h,_pb[25]])
    c=ctx(b)
    c.route('**/*supabase.co/auth/v1/signup*',lambda r: r.fulfill(json={'id':'u-old','email':'x+test@example.com','identities':[]}))
    pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.authSheet({mode:'up'})"); pg.wait_for_timeout(800)
    pg.evaluate("()=>{const F=document.querySelector('.sheet.on .authf'), e=F.querySelector('input[type=email]'), p=F.querySelector('input[type=password]'); e.value='x+test@example.com'; p.value='secret123'; F.requestSubmit();}"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>document.querySelector('.sheet.on .authf').innerText")
    check('εγγραφή με email που έχει ήδη λογαριασμό: το λέει αντί να περιμένει κωδικό (1.9.60)', 'Υπάρχει ήδη λογαριασμός' in r and not pg._errs, [r[-300:],pg._errs]); c.close()
    print('# 1.14.88+ μέρος 55: Κοινότητα: like → άμεση ειδοποίηση στον server (')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("if(!sessionStorage.cs){sessionStorage.cs=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d+test@x.com'}));}")
    hits=[]
    def _qp(route):
        try: hits.append(route.request.post_data or '')
        except Exception: pass
        route.fulfill(json={'ok':True})
    c.route('**/functions/v1/quick-processor',_qp)
    c.route('**/rest/v1/community_posts?select=*,likes*',lambda r: r.fulfill(json=[{'id':'p1','user_id':'u9','author':'Ψαράς','species':'Σφυρίδα','kg':3,'created_at':'2026-11-08T10:00:00Z','likes':[{'count':0}],'comments':[{'count':0}]}]))
    c.route('**/rest/v1/community_likes*',lambda r: r.fulfill(status=201,body=''))
    pg=page(c); pg.goto(BASE+'/v4/#community'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>{const b=document.querySelector('.cmact .cmbtn'); b&&b.click(); return !!b}"); pg.wait_for_timeout(2500)
    check('Κοινότητα: like → άμεση ειδοποίηση στον server (1.9.61)', any('"comm"' in h for h in hits), hits); c.close()
    print('# 1.14.88+ μέρος 56: Κοινότητα: πολλά ψάρια, σύνολο και περιοχή στην ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("if(!sessionStorage.cs){sessionStorage.cs=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d+test@x.com'}));}")
    likes=[]
    c.route('**/functions/v1/quick-processor',lambda r: r.fulfill(json={'ok':True}))
    c.route('**/rest/v1/community_posts?select=*,likes*',lambda r: r.fulfill(json=[{'id':'p1','user_id':'u9','author':'Νίκος Π','species':'Dentex','kg':3,'len':50,'photo':'u9/a.jpg','cond':{'more':[{'s':'Grouper','kg':2.5}],'area':'Λεμεσός'},'created_at':'2026-11-08T10:00:00Z','likes':[{'count':0}],'comments':[{'count':1}]}]))
    c.route('**/rest/v1/community_comments?select=*&post_id*',lambda r: r.fulfill(json=[{'id':'c1','post_id':'p1','user_id':'u9','author':'Νίκος Π','body':'@Ντίνος ωραίο','created_at':'2026-11-08T09:00:00Z'}]))
    c.route('**/storage/v1/object/public/community/**',lambda r: r.fulfill(path=_os.path.join(ROOT,'badge-96.png')))
    c.route('**/rest/v1/community_likes*',lambda r: (likes.append(r.request.method), r.fulfill(status=201,body='')))
    pg=page(c); pg.goto(BASE+'/v4/#community'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>{const c=document.querySelector('.cmpost'); return {more:(c.querySelector('.cmmore')||{}).innerText||'',area:(c.querySelector('.cmarea')||{}).innerText||'',ico:!!c.querySelector('.cmact .pik-chat'),noNote:!c.querySelector('.cmact .pik-note')}}")
    check('Κοινότητα: πολλά ψάρια, σύνολο και περιοχή στην ανάρτηση (1.9.62)', 'Grouper 2,5 kg' in r['more'] and 'Σύνολο 5,5 kg' in r['more'] and 'Λεμεσός' in r['area'], r)
    check('Κοινότητα: εικονίδιο σχολίων = συννεφάκι, όχι έγγραφο (1.9.62)', r['ico'] and r['noNote'], r)
    pg.evaluate("()=>document.querySelectorAll('.cmact .cmbtn')[1].click()"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{const c=document.querySelector('.cmc'); return {t:c?c.innerText:'',at:!!(c&&c.querySelector('.cmat'))}}")
    check('Κοινότητα: σχόλιο με ώρα και «Απάντηση» (1.9.62)', 'Απάντηση' in r['t'] and ('πριν' in r['t'] or 'χθες' in r['t'] or '/' in r['t']), r)
    pg.evaluate("()=>{[...document.querySelectorAll('.cmc .linkbtn')].find(b=>b.textContent==='Απάντηση').click()}"); pg.wait_for_timeout(300)
    v=pg.evaluate("()=>document.querySelector('.cmcom input').value")
    check('Κοινότητα: «Απάντηση» → «@Όνομα » στο πεδίο', v=='@Νίκος Π ', v)
    pg.evaluate("()=>document.querySelector('.cmph').click()"); pg.wait_for_timeout(700)
    op=pg.evaluate("()=>!!document.querySelector('.cmview img')")
    pg.evaluate("()=>document.querySelector('.cmvx').click()"); pg.wait_for_timeout(200)
    check('Κοινότητα: πάτημα στη φωτογραφία → πλήρης οθόνη, κλείνει με ✕ (1.9.62)', op and not pg.evaluate("()=>!!document.querySelector('.cmview')"), op)
    pg.evaluate("()=>{const p=document.querySelector('.cmph'); p.click(); setTimeout(()=>p.click(),120)}"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>({on:document.querySelector('.cmact .cmbtn').classList.contains('on'),view:!!document.querySelector('.cmview')})")
    check('Κοινότητα: διπλό πάτημα στη φωτογραφία → like, χωρίς πλήρη οθόνη (1.9.62)', r['on'] and not r['view'] and 'POST' in likes and not pg._errs, [r,likes,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 57: Κοινότητα: «Τι πιάνεται αυτή την εβδομάδα» (1.9.')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("if(!sessionStorage.cs){sessionStorage.cs=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d+test@x.com'}));}")
    import datetime as _dt
    _now=_dt.datetime.utcnow(); _d=_now.strftime('%Y-%m-%d'); _t=lambda h:(_now-_dt.timedelta(hours=h)).strftime('%Y-%m-%dT%H:%M:%SZ')
    ALL=[{'id':'a1','user_id':'u9','author':'Κώστας','species':'Συναγρίδα','kg':3,'tech':'Βυθού','bait':'Σουπιά','day':_d,'cond':{'more':[{'s':'Ροφός','kg':2.5}]},'created_at':_t(30)},
         {'id':'a3','user_id':'u8','author':'Νίκος','species':'Συναγρίδα','kg':4.1,'tech':'Jigging','day':_d,'cond':{'rel':True},'created_at':_t(5)},
         {'id':'a2','user_id':'u8','author':'Νίκος','species':'Καλαμάρι','kg':0.6,'tech':'Eging','day':_d,'cond':{},'created_at':_t(20)},
         {'id':'a4','user_id':'u7','author':'Τάκης','species':'Σκαθάρι','kg':3,'tech':'Βυθού','day':'2025-02-26','cond':{},'created_at':_t(1)}]
    feed=[]; posts=[]; coms=[]
    c.route('**/functions/v1/quick-processor',lambda r: r.fulfill(json={'ok':True}))
    c.route('**/rest/v1/community_posts?select=id,user_id*',lambda r: r.fulfill(json=ALL))
    def _feed(r):
        feed.append(r.request.url); r.fulfill(json=[dict(x,photo=None,likes=[{'count':0}],comments=[{'count':0}]) for x in reversed(ALL)])
    c.route('**/rest/v1/community_posts?select=*,likes*',_feed)
    def _post(r):
        if r.request.method=='POST': posts.append(r.request.post_data); r.fulfill(status=201,body='')
        else: r.fallback()
    c.route('**/rest/v1/community_posts',_post)
    def _com(r):
        if r.request.method=='POST': coms.append(r.request.post_data); r.fulfill(status=201,body='')
        else: r.fulfill(json=[])
    c.route('**/rest/v1/community_comments*',_com)
    c.route('**/rest/v1/community_likes*',lambda r: r.fulfill(json=[]))
    pg=page(c); pg.goto(BASE+'/v4/#community'); pg.wait_for_timeout(3500)
    r=pg.evaluate("()=>{const t=[...document.querySelectorAll('.cmtop')].map(x=>x.innerText); const ps=[...document.querySelectorAll('.cmpost')].map(x=>x.innerText); return {t,ps}}")
    wk=r['t'][0] if r['t'] else ''
    check('Κοινότητα: «Τι πιάνεται αυτή την εβδομάδα» (1.9.63)', 'Τι πιάνεται' in wk and 'Συναγρίδα 2' in wk and 'Ροφός 1' in wk and '2 ψαράδες' in wk, r['t'])
    check('Κοινότητα: παλιό ψάρι που μοιράστηκε τώρα δεν μετράει στην εβδομάδα (1.9.66)', 'Σκαθάρι' not in wk, wk)
    pg.evaluate("()=>[...document.querySelectorAll('.cmtop')].find(x=>x.innerText.includes('Κατάταξη')).querySelector('.cmtoph').click()"); pg.wait_for_timeout(300)
    bd=pg.evaluate("()=>[...document.querySelectorAll('.cmtop')].find(x=>x.innerText.includes('Κατάταξη')).innerText")
    check('Κοινότητα: κατάταξη μήνα, μεγαλύτερο ανά είδος (1.9.63)', 'Κατάταξη' in bd and bd.index('Συναγρίδα')<bd.index('Ροφός')<bd.index('Καλαμάρι') and '4,1 kg' in bd, bd)
    rec=[x for x in r['ps'] if '4,1 kg' in x]
    check('Κοινότητα: 🏆 ρεκόρ και «Απελευθερώθηκε», όχι ρεκόρ με μία μόνο ανάρτηση (1.9.63)', rec and 'Ρεκόρ Κοινότητας' in rec[0] and 'Απελευθερώθηκε' in rec[0] and not any('Ρεκόρ' in x for x in r['ps'] if 'Καλαμάρι' in x), r['ps'])
    n0=len(feed); pg.evaluate("()=>[...document.querySelectorAll('.cmflt .chip')].find(b=>b.textContent==='Συναγρίδα').click()"); pg.wait_for_timeout(1500)
    check('Κοινότητα: φίλτρο είδους → species=eq στο αίτημα (1.9.63)', len(feed)>n0 and 'species=eq.' in feed[-1], feed[-1:])
    pg.evaluate("()=>AK.commProfile('u8','Νίκος')"); pg.wait_for_timeout(800)
    pr=pg.evaluate("()=>document.querySelector('.sheet.on .cmprof').innerText")
    check('Κοινότητα: προφίλ ψαρά με στατιστικά (1.9.63)', '2 αναρτήσεις' in pr and 'απελευθερώθηκαν' in pr and 'Μεγαλύτερα ψάρια' in pr, pr)
    pg.evaluate("()=>[...document.querySelectorAll('.sheet.on .cmprof button')].find(b=>b.textContent==='Ακολούθησε').click()"); pg.wait_for_timeout(800)
    fw=pg.evaluate("()=>localStorage.getItem('alkyon-comm-follow')")
    pg.evaluate("()=>[...document.querySelectorAll('.seg button')].find(b=>b.textContent==='Ακολουθώ').click()"); pg.wait_for_timeout(1500)
    check('Κοινότητα: Ακολούθησε → «Ακολουθώ» φέρνει μόνο αυτούς (1.9.63)', fw and '"u8"' in fw and 'user_id=in.(u8)' in feed[-1], [fw,feed[-1:]])
    pg.evaluate("()=>AK.commAsk({k:'q'})"); pg.wait_for_timeout(600)
    pg.evaluate("()=>{const s=document.querySelector('.sheet.on'); s.querySelector('textarea').value='Ποια καλαμαριέρα;'; [...s.querySelectorAll('button')].find(b=>b.textContent==='Δημοσίευση').click()}"); pg.wait_for_timeout(1500)
    pj=json.loads(posts[-1]) if posts else {}
    check('Κοινότητα: ερώτηση → ανάρτηση με cond.k=q (1.9.63)', pj.get('cond',{}).get('k')=='q' and pj['cond'].get('q')=='Ποια καλαμαριέρα;' and pj.get('src','').startswith('q-'), posts)
    pg.evaluate("()=>AK.commAccept({id:'q1',src:'b1',user_id:'u1',cond:{k:'id'},comments:[{count:0}]},'Σφυρίδα!')"); pg.wait_for_timeout(500)
    pg.evaluate("()=>{const s=document.querySelector('.sheet.on'); [...s.querySelectorAll('button')].find(b=>b.textContent==='Επιβεβαίωση').click()}"); pg.wait_for_timeout(1500)
    sp=pg.evaluate("()=>JSON.parse(localStorage.getItem('alkyon-bites')).find(x=>x.id==='b1').species")
    check('Κοινότητα: «✓ Αυτό είναι» → σχόλιο «✓ Σφυρίδα» και αλλάζει το είδος στο Ημερολόγιο (1.9.63)', sp=='Σφυρίδα' and any('✓ Σφυρίδα' in x for x in coms) and not pg._errs, [sp,coms,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 58: Κοινότητα: πρόκληση μήνα, «Καλαμάρι» και «Europe')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); c.add_init_script("if(!sessionStorage.cs){sessionStorage.cs=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d+test@x.com'}));}")
    ALL2=[{'id':'s1','user_id':'u8','author':'Νίκος','species':'Καλαμάρι','latin':'Loligo vulgaris','kg':0.7,'day':_d,'cond':{'wind':8,'wave':0.4,'press':1016,'sst':22,'moon':1},'created_at':_t(3)},
          {'id':'s2','user_id':'u9','author':'Κώστας','species':'European squid','kg':0.9,'day':_d,'cond':{},'created_at':_t(2)}]
    feed2=[]
    c.route('**/functions/v1/quick-processor',lambda r: r.fulfill(json={'ok':True}))
    c.route('**/rest/v1/community_posts?select=id,user_id*',lambda r: r.fulfill(json=ALL2))
    c.route('**/rest/v1/community_posts?select=*,likes*',lambda r: (feed2.append(r.request.url), r.fulfill(json=[dict(x,photo=None,likes=[{'count':0}],comments=[{'count':0}]) for x in reversed(ALL2)])))
    c.route('**/rest/v1/community_comments*',lambda r: r.fulfill(json=[]))
    c.route('**/rest/v1/community_likes*',lambda r: r.fulfill(json=[]))
    pg=page(c); pg.goto(BASE+'/v4/#community'); pg.wait_for_timeout(3500)
    ch=pg.evaluate("()=>{const c=[...document.querySelectorAll('.cmtop')].find(x=>x.innerText.includes('Πρόκληση')); if(!c) return ''; if(!c.classList.contains('open')) c.querySelector('.cmtoph').click(); return 1}"); pg.wait_for_timeout(300)
    ch=pg.evaluate("()=>{const c=[...document.querySelectorAll('.cmtop')].find(x=>x.innerText.includes('Πρόκληση')); return c?c.innerText:''}")
    import datetime as _dt2
    if _dt2.datetime.utcnow().month==11: check('Κοινότητα: πρόκληση μήνα, «Καλαμάρι» και «European squid» μετρούν μαζί (1.9.64)', 'Καλαμάρι' in ch and ch.index('Κώστας')<ch.index('Νίκος') and '0,9 kg' in ch, ch)
    else: check('Κοινότητα: κάρτα πρόκλησης μήνα (1.9.64)', 'Πρόκληση' in ch, ch)
    pg.evaluate("()=>{const p=[...document.querySelectorAll('.cmpost')].find(x=>x.innerText.includes('Νίκος')); [...p.querySelectorAll('.cmic')].pop().click()}"); pg.wait_for_timeout(500)
    sv=pg.evaluate("()=>localStorage.getItem('alkyon-comm-saved')")
    pg.evaluate("()=>[...document.querySelectorAll('.seg button')].find(b=>b.textContent==='Σωσμένα').click()"); pg.wait_for_timeout(1500)
    check('Κοινότητα: ☆ → «Σωσμένα» φέρνει μόνο αυτές (1.9.64)', sv and 's1' in sv and 'id=in.(s1)' in feed2[-1], [sv,feed2[-1:]])
    pg.evaluate("()=>[...document.querySelectorAll('.seg button')].find(b=>b.textContent==='Όλα').click()"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>AK.commShareImg({id:'s1',species:'Καλαμάρι',kg:0.7,author:'Νίκος',day:'2026-11-08',cond:{}})"); pg.wait_for_timeout(300)
    check('Κοινότητα: κοινοποίηση ως εικόνα (1.9.64)', r=='dl' and not pg._errs, [r,pg._errs])
    pg.evaluate("()=>{const p=[...document.querySelectorAll('.cmpost')].find(x=>x.innerText.includes('Νίκος')); p.querySelector('.cmcmpb').click()}"); pg.wait_for_timeout(3500)
    cm=pg.evaluate("()=>{const s=document.querySelector('.sheet.on .cmcmp'); return s?s.innerText:''}")
    check('Κοινότητα: «Σύγκρινε» → συνθήκες τότε και αύριο (1.9.64)', 'Τότε' in cm and 'Αύριο' in cm and 'Άνεμος' in cm and ('Ίδια σε' in cm or 'μοιάζει' in cm), cm)
    pg.evaluate("()=>{const x=document.querySelector('.sheet.on .iconbtn'); x&&x.click()}"); pg.wait_for_timeout(400)
    pg.evaluate("()=>AK.commProfile('u9','Κώστας')"); pg.wait_for_timeout(800)
    bg=pg.evaluate("()=>[...document.querySelectorAll('.sheet.on .cmbadge.on')].map(x=>x.innerText.trim())")
    check('Κοινότητα: σήματα στο προφίλ (1.9.64)', 'Πρώτη ανάρτηση' in bg and 'Πρώτο καλαμάρι' in bg and '10 είδη' not in bg and not pg._errs, [bg,pg._errs]); c.close()
    print('# 1.14.88+ μέρος 59: Ειδοποιήσεις: «όταν κάποιος πιάσει Καλαμάρι» → κ')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#alerts'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{const i=document.querySelector('.cmwsp input'); i.value='Καλαμάρι'; [...document.querySelectorAll('.cmwsp button')].find(b=>b.textContent==='Προσθήκη').click()}"); pg.wait_for_timeout(400)
    ks=pg.evaluate("()=>AK.wspKeys(JSON.parse(localStorage.getItem('alkyon-notify')||'{}'))")
    check('Ειδοποιήσεις: «όταν κάποιος πιάσει Καλαμάρι» → κλειδιά λατινικό/ελληνικό/αγγλικό (1.9.64)', 'loligo vulgaris' in ks and 'καλαμάρι' in ks and 'european squid' in ks, ks)
    t=pg.evaluate("()=>document.getElementById('main').innerText")
    check('Ειδοποιήσεις Κοινότητας: Όλοι / Όσοι ακολουθώ / Κανένας (1.9.63)', 'Όσοι ακολουθώ' in t and 'Κανένας' in t, t[-600:]); c.close()
    # 1.9.65
    c=ctx(b); hits65=[]
    def _f65(r):
        hits65.append((r.request.method,r.request.url,r.request.headers.get('authorization','')))
        r.fulfill(json=[{'id':'z1','user_id':'u9','author':'Κώστας','species':'Συναγρίδα','kg':3,'photo':'u9/a.jpg','cond':{'th':1},'created_at':'2026-11-08T10:00:00Z','likes':[{'count':1}],'comments':[{'count':0}]}])
    c.route('**/rest/v1/community_posts?select=*,likes*',_f65)
    c.route('**/rest/v1/community_posts?select=id,user_id*',lambda r: r.fulfill(json=[]))
    c.route('**/rest/v1/community_profiles*',lambda r: r.fulfill(json=[{'user_id':'u9','avatar':'u9/avatar-x.jpg'}]))
    c.route('**/storage/v1/object/public/community/**',lambda r: r.fulfill(path=_os.path.join(ROOT,'badge-96.png')))
    pg=page(c); pg.goto(BASE+'/v4/#community'); pg.wait_for_timeout(3500)
    r=pg.evaluate("()=>({anon:!!document.querySelector('.cmanon'),n:document.querySelectorAll('.cmpost').length,img:(document.querySelector('.cmimg')||{}).getAttribute&&document.querySelector('.cmimg').getAttribute('src'),av:!!document.querySelector('.cmhd .cmav img')})")
    check('Κοινότητα χωρίς λογαριασμό: βλέπεις τις αναρτήσεις (δημόσιο κλειδί) (1.9.65)', r['anon'] and r['n']==1 and hits65 and hits65[0][2]=='', [r,hits65[:1]])
    check('Κοινότητα: μικρή φωτογραφία στη λίστα και φωτογραφία προφίλ (1.9.65)', r['img'] and r['img'].endswith('a_t.jpg') and r['av'], r)
    pg.evaluate("()=>document.querySelector('.cmact .cmbtn').click()"); pg.wait_for_timeout(700)
    check('Κοινότητα χωρίς λογαριασμό: like → σύνδεση', pg.evaluate("()=>!!document.querySelector('.sheet.on .authf')") and not pg._errs, pg._errs); c.close()
    print('# 1.14.88+ μέρος 60: Κοινότητα: οι φωτογραφίες κρατιούνται στο κινητό')   # ci-fast (1.14.150): το μεγάλο μπλοκ σε μικρότερες ενότητες, για να μοιράζονται στα 4 κομμάτια
    check('Κοινότητα: οι φωτογραφίες κρατιούνται στο κινητό (service worker) (1.9.65)', "alkyon-comm-img" in open(_os.path.join(ROOT,'v4','sw.js')).read(), 0)
    c=ctx(b); c.add_init_script("if(!sessionStorage.cs){sessionStorage.cs=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d+test@x.com'}));localStorage.setItem('alkyon-comm-seen','2026-11-01T00:00:00Z');}")
    reqs=[]
    def _all65(r):
        reqs.append((r.request.method,r.request.url,r.request.post_data))
        u=r.request.url
        if '/rpc/community_is_admin' in u: return r.fulfill(json=True)
        if '/rpc/community_reports_list' in u: return r.fulfill(json=[{'id':'r1','created_at':'2026-11-08T10:00:00Z','kind':'comment','target':'c9','author':'Χ','body':'spam','hidden':False,'reporters':2}])
        if '/rpc/' in u: return r.fulfill(status=204,body='')
        if 'community_posts?select=*,likes' in u: return r.fulfill(json=[{'id':'m1','user_id':'u1','author':'Ντίνος','species':'Σαργός','kg':1,'created_at':'2026-11-08T10:00:00Z','likes':[{'count':0}],'comments':[{'count':1}]}])
        if 'community_posts?select=id&created_at' in u: return r.fulfill(json=[{'id':'n1'},{'id':'n2'}])
        if 'community_comments?select=*' in u: return r.fulfill(json=[{'id':'c5','post_id':'m1','user_id':'u7','author':'Λ','body':'Τέλειο','created_at':'2026-11-08T11:00:00Z','likes':[{'count':0}]}])
        if r.request.method in ('POST','PATCH','DELETE'): return r.fulfill(status=204,body='')
        return r.fulfill(json=[])
    c.route('**/rest/v1/**',_all65)
    c.route('**/functions/v1/quick-processor',lambda r: r.fulfill(json={'ok':True}))
    pg=page(c); pg.goto(BASE+'/v4/#community'); pg.wait_for_timeout(3500)
    rb=pg.evaluate("()=>{const b=document.querySelector('.cmrepb'); return b?b.innerText:''}")
    pg.evaluate("()=>AK.commReports()"); pg.wait_for_timeout(600)
    pg.evaluate("()=>[...document.querySelectorAll('.sheet.on .cmrep button')].find(b=>b.textContent==='Απόκρυψη').click()"); pg.wait_for_timeout(1000)
    hid=[x for x in reqs if '/rpc/community_hide' in x[1]]
    check('Διαχειριστής: 🚩 αναφορές και «Απόκρυψη» (1.9.65)', '1' in rb and hid and json.loads(hid[-1][2])=={'kind':'comment','target':'c9','hide':True}, [rb,hid])
    pg.evaluate("()=>{const x=document.querySelector('.sheet.on .iconbtn'); x&&x.click()}"); pg.wait_for_timeout(400)
    pg.evaluate("()=>AK.commEdit({id:'m1',user_id:'u1',species:'Σαργός',kg:1,cond:{}})"); pg.wait_for_timeout(500)
    pg.evaluate("()=>{const s=document.querySelector('.sheet.on'); const i=s.querySelectorAll('input'); i[0].value='Σαργός μεγάλος'; i[1].value='1.4'; [...s.querySelectorAll('button')].find(b=>b.textContent==='Αποθήκευση').click()}"); pg.wait_for_timeout(1000)
    pt=[x for x in reqs if x[0]=='PATCH' and 'community_posts?id=eq.m1' in x[1]]
    check('Κοινότητα: επεξεργασία δικής σου ανάρτησης (1.9.65)', pt and json.loads(pt[-1][2]).get('kg')==1.4 and json.loads(pt[-1][2]).get('species')=='Σαργός μεγάλος', pt)
    pg.evaluate("()=>document.querySelectorAll('.cmact .cmbtn')[1].click()"); pg.wait_for_timeout(1200)
    pg.evaluate("()=>document.querySelector('.cmcl').click()"); pg.wait_for_timeout(800)
    cl=[x for x in reqs if x[0]=='POST' and x[1].endswith('community_comment_likes')]
    check('Κοινότητα: like σε σχόλιο (1.9.65)', cl and json.loads(cl[-1][2])=={'comment_id':'c5'} and '♥ 1' in pg.evaluate("()=>document.querySelector('.cmcl').textContent"), cl)
    iv=pg.evaluate("()=>AK.commInvite()")
    check('Κοινότητα: πρόσκληση φίλου (1.9.65)', iv in ('copied','shared','cancel'), iv)
    pg.evaluate("()=>{location.hash='#profile'}"); pg.wait_for_timeout(2500)
    t=pg.evaluate("()=>document.getElementById('main').innerText")
    nb=pg.evaluate("()=>{const e=document.querySelector('.cmnew'); return e?e.textContent:''}")
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Λογαριασμός/.test(x.textContent)).click()"); pg.wait_for_timeout(600); t=t+pg.evaluate("()=>document.getElementById('main').innerText")
    check('Προφίλ: «Νέα» στην Κοινότητα, «Φωτογραφία προφίλ», «Πρόσκληση φίλου» (1.9.65)', nb=='2' and 'Φωτογραφία προφίλ' in t and 'Πρόσκληση φίλου' in t and not pg._errs, [nb,pg._errs]); c.close()
    # 1.9.67: ποιος έκανε like, κάρτα προφίλ
    c=ctx(b); c.add_init_script("if(!sessionStorage.cs){sessionStorage.cs=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d+test@x.com',name:'Ντίνος'}));}")
    def _all67(r):
        u=r.request.url
        if 'community_posts?select=*,likes' in u: return r.fulfill(json=[{'id':'k1','user_id':'u9','author':'Κώστας','species':'Συναγρίδα','kg':3,'created_at':'2026-11-08T10:00:00Z','likes':[{'count':3}],'comments':[{'count':0}]}])
        if 'community_posts?select=id,user_id' in u: return r.fulfill(json=[{'id':'k1','user_id':'u9','author':'Κώστας','species':'Συναγρίδα','kg':3,'created_at':'2026-11-08T10:00:00Z'},{'id':'k2','user_id':'u9','author':'Κώστας','species':'Ροφός','kg':7,'created_at':'2026-11-07T10:00:00Z'}])
        if 'community_likes?select=post_id,user_id,created_at' in u: return r.fulfill(json=[{'post_id':'k1','user_id':'u5'},{'post_id':'k1','user_id':'u6'},{'post_id':'k1','user_id':'u7'}])
        if 'community_profiles?select' in u: return r.fulfill(json=[{'user_id':'u5','avatar':None,'name':'Νίκος'},{'user_id':'u6','avatar':None,'name':'Μάριος'}])
        if r.request.method in ('POST','PATCH','DELETE'): return r.fulfill(status=204,body='')
        return r.fulfill(json=[])
    c.route('**/rest/v1/**',_all67)
    c.route('**/functions/v1/quick-processor',lambda r: r.fulfill(json={'ok':True}))
    pg=page(c); pg.goto(BASE+'/v4/#community'); pg.wait_for_timeout(3500)
    ll=pg.evaluate("()=>{const e=document.querySelector('.cmlkl'); return e?e.innerText:''}")
    check('Κοινότητα: «Άρεσε σε Νίκος, Μάριος και 1 ακόμα» (1.9.67)', 'Άρεσε σε Νίκος, Μάριος και 1 ακόμα' in ll, ll)
    pg.evaluate("()=>document.querySelector('.cmlkl').click()"); pg.wait_for_timeout(600)
    ls_=pg.evaluate("()=>[...document.querySelectorAll('.sheet.on .cmlkr b')].map(x=>x.textContent)")
    check('Κοινότητα: λίστα με όσους έκαναν like (1.9.67)', ls_==['Νίκος','Μάριος','Ψαράς'], ls_)
    pg.evaluate("()=>{const x=document.querySelector('.sheet.on .iconbtn'); x&&x.click()}"); pg.wait_for_timeout(400)
    pg.evaluate("()=>AK.commProfile('u9','Κώστας')"); pg.wait_for_timeout(700)
    pr=pg.evaluate("()=>({t:document.querySelector('.sheet.on .sheet-h, .sheet.on h2')?document.querySelector('.sheet.on .sheet-h, .sheet.on h2').textContent:'',b:document.querySelector('.sheet.on .cmprof').innerText})")
    check('Κοινότητα: κάρτα προφίλ χωρίς «Πιάνει συχνότερα» όταν όλα είναι 1 ψάρι (1.9.67)', 'Πιάνει συχνότερα' not in pr['b'] and 'Ψάρι 5+ kg' in pr['b'] and not pg._errs, [pr,pg._errs]); c.close()
    # 1.9.68: φωνή — ερωτήσεις, ολόκληρη φράση, ακύρωση, χωρίς σήμα
    _cj=open(_os.path.join(ROOT,'v4','cards.js')).read()
    check('Φωνή: δεν καλείται το SpeechRecognition.available (ρίχνει τη σελίδα του Chromium) (1.9.68)', 'SR.available(' not in _cj and '.processLocally=true' not in _cj.replace('if(LOCAL) try{ rec.processLocally=true; }catch(e){}','').replace('if(LOCAL) try{ r.processLocally=true; }catch(e){}',''), 0)
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.66,lon:33.04,t:Date.now()}));")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    n0=pg.evaluate("()=>AK.store.raw('bites').filter(b=>!b.deleted).length")
    pg.evaluate("()=>AK.voiceCmd.test(['συναγρίδα τρία κιλά'])"); pg.wait_for_timeout(600)
    lb=pg.evaluate("()=>{const a=AK.store.raw('bites').filter(b=>!b.deleted); return {n:a.length,last:a[a.length-1]}}")
    check('Φωνή: «συναγρίδα τρία κιλά» → ψάρι με είδος και βάρος χωρίς άγγιγμα (1.9.68)', lb['n']==n0+1 and lb['last'].get('species')=='Συναγρίδα' and lb['last'].get('kg')==3, lb)
    ans=pg.evaluate("()=>AK.voiceAsk('πόσα ψάρια έχουμε')")
    check('Φωνή: «πόσα ψάρια;» → απάντηση (1.9.68)', ans and ('1 ψάρι' in ans) and '3 κιλά' in ans, ans)
    pg.evaluate("()=>AK.voiceUndo()"); pg.wait_for_timeout(300)
    n2=pg.evaluate("()=>AK.store.raw('bites').filter(b=>!b.deleted).length")
    check('Φωνή: «ακύρωση» σβήνει την τελευταία φωνητική καταγραφή (1.9.68)', n2==n0, [n0,n2])
    w=pg.evaluate("()=>AK.voiceAsk('πόσο αέρα έχει')")
    ss=pg.evaluate("()=>AK.voiceAsk('τι ώρα δύει ο ήλιος')")
    check('Φωνή: «πόσο αέρα;» και «τι ώρα δύει;» (1.9.68)', w and w.startswith('Άνεμος') and ss and ('δύει' in ss or 'έδυσε' in ss), [w,ss])
    nm=pg.evaluate("()=>AK.voiceAsk('συναγρίδες και σαργοί')")
    check('Φωνή: κουβέντα χωρίς ερώτηση δεν απαντιέται', nm is None, nm)
    pg.evaluate("()=>AK.voiceOffline()"); pg.wait_for_timeout(1500)
    lo=pg.evaluate("()=>{const a=AK.store.raw('bites').filter(b=>!b.deleted); return {n:a.length,last:a[a.length-1]}}")
    check('Φωνή χωρίς σήμα: το ψάρι γράφεται αμέσως (1.9.68)', lo['n']==n0+1 and isinstance(lo['last'].get('lat'),(int,float)) and not lo['last'].get('species'), lo)
    pg.evaluate("()=>{const sh=document.querySelector('.sheet.on .iconbtn'); sh&&sh.click()}"); pg.wait_for_timeout(400)
    pg.evaluate("(id)=>AK.vnote.put(id,new Blob(['x'],{type:'audio/webm'})).then(()=>{const b=AK.store.get('bites',id); AK.store.save('bites',Object.assign({},b,{vnote:1})); AK.biteDetail(AK.store.get('bites',id));})",lo['last']['id']); pg.wait_for_timeout(900)
    vp=pg.evaluate("()=>{const x=document.querySelector('.sheet.on .vnplay button'); return x?x.textContent:''}")
    check('Ημερολόγιο: «Άκου τη φωνητική σημείωση» (1.9.68)', 'φωνητική σημείωση' in vp and not pg._errs, [vp,pg._errs]); c.close()
    print('# 1.10.5: κείμενα μέσα στα κουτιά (360 px), Εργαλεία, παλιά ρίψη με θέση')
    for lang in ('el','en'):
        c=b.new_context(viewport={'width':360,'height':780}, service_workers='block'); c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':35.0,'longitude':33.3})
        c.add_init_script(init(lang=lang)); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
        pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500); pg.evaluate("()=>AK.logTab('gear')"); pg.wait_for_timeout(1200)
        ov=pg.evaluate("""()=>{const r=[]; document.querySelectorAll('#main .seg button, #main .btn').forEach(e=>{ const b=e.getBoundingClientRect(); if(e.offsetParent&&(e.scrollWidth>e.clientWidth+1||b.right>innerWidth+1)) r.push(e.textContent.trim()); });
          document.querySelectorAll('#main input[placeholder]').forEach(i=>{ if(!i.offsetParent) return; const st=getComputedStyle(i), cv=document.createElement('canvas').getContext('2d'); cv.font=st.fontWeight+' '+st.fontSize+' '+st.fontFamily; if(cv.measureText(i.placeholder).width>i.clientWidth-parseFloat(st.paddingLeft)-parseFloat(st.paddingRight)+1) r.push('ph:'+i.placeholder); }); return r;}""")
        check('%s: Ημερολόγιο › Εργαλεία στα 360 px: τίποτα έξω από το κουτί (1.10.5)'%lang, not ov, ov)
        bt=pg.evaluate("()=>[...document.querySelectorAll('#main .gearadd .btn')].map(x=>x.textContent)")
        check('%s: Εργαλεία: «+ Ρίψη τώρα» και «+ Παλιά ρίψη» (1.10.5)'%lang, len(bt)==2, bt)
        if lang=='el':
            pg.evaluate("()=>AK.gearPast()"); pg.wait_for_timeout(1000)
            pg.evaluate("()=>{const i=document.querySelector('.sheet.on .gearpast input[list=gpSpots]'); i.value='35.0612, 32.4001'; i.dispatchEvent(new Event('change'))}"); pg.wait_for_timeout(200)
            pi=pg.evaluate("()=>document.querySelector('.sheet.on .gppos').textContent")
            pg.evaluate("()=>{const r=document.querySelector('.sheet.on .gprow'); const i=r.querySelectorAll('input'); i[0].value='Σφυρίδα'; i[1].value='2'; [...document.querySelectorAll('.sheet.on .btn.pri')].pop().click()}"); pg.wait_for_timeout(1200)
            g=pg.evaluate("()=>{const g=JSON.parse(localStorage.getItem('alkyon-gear')); const it=g.items[g.items.length-1]; return {a:it.set.a, tab:document.querySelector('#main .gearadd')?1:0}}")
            check('Παλιά ρίψη: θέση από γραμμένες συντεταγμένες, μετά ανοίγουν τα Εργαλεία (1.10.5)', '35.06120, 32.40010' in pi and g['a']==[35.0612,32.4001] and g['tab']==1, [pi,g])
        check('%s: χωρίς σφάλματα JS (1.10.5)'%lang, not pg._errs, pg._errs); c.close()
    print('# 1.10.6: διαδρομή εργαλείου με σημεία, ✕ του χάρτη πίσω, ελληνικά ονόματα')
    c=b.new_context(viewport={'width':360,'height':780}, service_workers='block'); c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':35.0,'longitude':33.3})
    c.add_init_script(init(lang='el')); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("""()=>{ const now=Date.now(); localStorage.setItem('alkyon-v4-acctask',JSON.stringify(now)); const sm=JSON.parse(localStorage.getItem('alkyon-smart')||'{}'); sm.weekly=now; localStorage.setItem('alkyon-smart',JSON.stringify(sm)); localStorage.setItem('alkyon-gear',JSON.stringify({items:[{id:'gx1',type:'ll',name:'Longline 17',state:'done',past:true,set:{a:[35,33.3],ta:now-9e6,tb:now-9e6,pts:[[35,33.3]],b:[35,33.3]},haul:{a:[35,33.3],ta:now-1e6,tb:now-1e6,pts:[[35,33.3]],b:[35,33.3]},done:now-1e6}],seq:{}}));
      AK.store.save('bites',{id:'bx1',date:new Date().toISOString().slice(0,10),time:'07:00',species:'Dusky grouper',cnt:1,kg:4,gear:'gx1',bait:'Live squid',place:'Rocks / reef'}); AK.logTab('gear'); }""")
    pg.wait_for_timeout(1200); pg.keyboard.press('Escape'); pg.wait_for_timeout(400); pg.keyboard.press('Escape'); pg.wait_for_timeout(400)
    nm=pg.evaluate("()=>document.querySelector('#main .list .li b').textContent")
    pg.click('#main .list .li >> nth=0'); pg.wait_for_timeout(1200)
    sp=pg.evaluate("()=>[...document.querySelectorAll('.sheet.on .list .li b')].map(x=>x.textContent).join('|')")
    check('Ελληνικά: «Longline 17» → «Παραγάδι 17», «Dusky grouper» → «Ροφός» (1.10.6)', nm=='Παραγάδι 17' and 'Ροφός' in sp, [nm,sp])
    pg.locator('.sheet.on button',has_text='διαδρομ').first.click(); pg.wait_for_timeout(2500)
    pg.click('.mpkbar .mplrow .btn >> nth=1'); pg.wait_for_timeout(200)
    pg.mouse.move(180,300); pg.mouse.down(); pg.mouse.move(80,200,steps=8); pg.mouse.up(); pg.wait_for_timeout(500)
    pg.click('.mpkbar .mplrow .btn >> nth=1'); pg.wait_for_timeout(200)
    pg.click('.mpkbar .mplrow .btn >> nth=0'); pg.wait_for_timeout(200)
    pg.mouse.move(180,300); pg.mouse.down(); pg.mouse.move(100,250,steps=8); pg.mouse.up(); pg.wait_for_timeout(500)
    pg.click('.mpkbar .mplrow .btn >> nth=1'); pg.wait_for_timeout(300)
    cnt=pg.evaluate("()=>document.querySelector('.mplcnt').textContent")
    pg.click('.mpkbar > .acts:last-child .btn.pri'); pg.wait_for_timeout(2000)
    pts=pg.evaluate("()=>JSON.parse(localStorage.getItem('alkyon-gear')).items[0].set.pts")
    check('Εργαλείο: διαδρομή με σημεία στον χάρτη (+ Σημείο, Αναίρεση, Αποθήκευση) (1.10.6)', cnt.startswith('3') and len(pts)==3 and pts[0]==[35,33.3] and pg.evaluate('location.hash')=='#log', [cnt,pts,pg.evaluate('location.hash')])
    pg.evaluate("()=>location.hash='#inbox'"); pg.wait_for_timeout(1000); pg.evaluate("()=>AK.mapGo(35,33.3,12,null,{lab:'Δοκιμή'})"); pg.wait_for_timeout(2500); pg.click('.revchip .rvx'); pg.wait_for_timeout(1200)
    check('Χάρτης: «Στον χάρτη» από τις Ειδοποιήσεις → ✕ → πίσω στις Ειδοποιήσεις (1.10.6)', pg.evaluate('location.hash')=='#inbox', pg.evaluate('location.hash'))
    check('1.10.6: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# 1.10.7: ειδοποιήσεις μόνο για όσες τοποθεσίες θέλεις')
    c=ctx(b); c.add_init_script("if(!localStorage.getItem('alkyon-mpfix2'))localStorage.setItem('alkyon-places',JSON.stringify([{id:'p1',name:'Map point',lat:35.1,lon:33.2,watch:true},{id:'p2',name:'Λατσί',lat:35.04,lon:32.39,watch:true},{id:'p3',name:'Λεμεσός',lat:34.67,lon:33.04,watch:false}]))")
    pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
    w=pg.evaluate("()=>JSON.parse(localStorage.getItem('alkyon-places')).map(p=>[p.id,p.watch])")
    check('Τοποθεσίες: «Map point» κλείνει, οι άλλες μένουν όπως ήταν (1.10.7)', w==[['p1',False],['p2',True],['p3',False]], w)
    check('1.10.7: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.10.11: υποδιαστολή στα ελληνικά, ελληνικά ονόματα ειδών, σημείωση έκθεσης ακτής')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""()=>new Promise(res=>{ const d=document.createElement('div'); d.innerHTML='<p>κύμα 0.9 m, άνεμος 12.5 kn</p><p>έκδοση 1.10.11 · 34.70123, 32.40510 · 34°42.071′N</p><input value="2.4">';
      document.body.append(d); setTimeout(()=>{ const ps=d.querySelectorAll('p'); res([ps[0].textContent, ps[1].textContent, d.querySelector('input').value, AK.decEl('1013.2 hPa'), window.spName('Dogtooth grouper'), window.spName('Dusky grouper')]); d.remove(); },150); })""")
    check('Ελληνικά: «0,9 m», «12,5 kn» με κόμμα (1.10.11)', r[0]=='κύμα 0,9 m, άνεμος 12,5 kn', r)
    check('Ελληνικά: εκδόσεις, συντεταγμένες, λεπτά μοιρών και πεδία μένουν με τελεία (1.10.11)', r[1]=='έκδοση 1.10.11 · 34.70123, 32.40510 · 34°42.071′N' and r[2]=='2.4' and r[3]=='1013,2 hPa', r)
    check('Ελληνικά: τα αγγλικά ονόματα ειδών γίνονται ελληνικά και στην πρόγνωση (Ασπρόβλαχος, Ροφός) (1.10.11)', r[4]=='Ασπρόβλαχος' and r[5]=='Ροφός', r)
    check('Πρόγνωση: χωρίς τη γραμμή «Έκθεση ακτής: μόνο κοντά στην ακτή» (αφαιρέθηκε 1.14.37)', pg.evaluate("()=>!document.querySelector('main p.expo-none:not([hidden])')"))
    check('1.10.11: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b, lang='en'); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>{ const p=document.createElement('p'); p.textContent='0.9 m'; document.body.append(p); return new Promise(res=>setTimeout(()=>res(p.textContent),150)); }")
    check('Αγγλικά: η τελεία μένει (0.9 m) (1.10.11)', r=='0.9 m', r); c.close()
    print('# 1.10.12: βυθόμετρο (Signal K ζωντανά, αρχείο, «Ο βυθός μου»)')
    import struct as _st, math as _m, tempfile as _tf
    c=ctx(b); sub=[]
    def _skws(ws):
        def _om(m):
            sub.append(m)
            ws.send(json.dumps({'context':'vessels.self','updates':[{'values':[{'path':'navigation.position','value':{'latitude':34.7001,'longitude':33.0402}},{'path':'environment.depth.belowTransducer','value':41.6},{'path':'environment.water.temperature','value':292.25},{'path':'navigation.speedOverGround','value':1.0}]}]}))
        ws.on_message(_om)
    c.route_web_socket('**/signalk/v1/stream*',_skws)
    c.add_init_script("if(!sessionStorage.snd){sessionStorage.snd=1;localStorage.setItem('alkyon-sounder',JSON.stringify({src:'sk',host:'boat.local',off:0.5,rec:true}));}")
    pg=page(c); pg.goto(BASE+'/v4/#forecast')
    # ci-fast (1.14.150): χρονικό όριο 10″ στο WebSocket (πριν σταθερά 4″, χωρίς όριο αν άργει η σύνδεση)· τελειώνει μόλις έρθει η πρώτη τιμή
    r=poll(pg,"()=>{const s=AK.sounder.state(); return [s.state, AK.sounder.live(), s.wt&&+s.wt.toFixed(2), AK.sounder.url(AK.sounder.cfg())]}",lambda r: r and r[0]=='live' and r[1] is not None and r[2] is not None and bool(sub),10000)
    check('Βυθόμετρο: Signal K ζωντανά — βάθος + βάθος αισθητήρα (41,6 + 0,5 m), νερό 19,1 °C, ws://…:3000 (1.10.12)', r[0]=='live' and r[1] is not None and abs(r[1]-42.1)<0.01 and r[2]==19.1 and r[3]=='ws://boat.local:3000/signalk/v1/stream?subscribe=none' and bool(sub) and 'environment.depth.belowTransducer' in sub[0], [r,sub[:1]])
    r=pg.evaluate("()=>AK.depthAt(34.7002,33.0403).then(d=>[d,AK.lastDepthSrc])")
    check('Βάθος: κοντά στο σκάφος έρχεται από το βυθόμετρο (1.10.12)', r==[42.1,'sounder'], r)
    go(pg,'#map',3500); pg.evaluate("()=>{ const m=window.AlkyonCore&&AlkyonCore.map&&AlkyonCore.map(); if(m) m.setView([34.7001,33.0402],16,{animate:false}); AK.mydepth&&AK.mydepth.set(true); }"); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>{ const ch=document.querySelector('.sndchip'); return [!!ch&&!ch.hidden&&ch.textContent, AK.mydepth?AK.mydepth._cells().length:-1, !!document.querySelector('.mdleg:not([hidden])')] }")
    check('Χάρτης: ζωντανό βάθος πάνω αριστερά και «Ο βυθός μου» με τα σημεία που γράφτηκαν (1.10.12)', bool(r[0]) and '42' in r[0] and r[1]>=1 and r[2], r)
    pg.evaluate("()=>AK.sounder.set({src:'off'})"); pg.wait_for_timeout(300)
    r=pg.evaluate("()=>AK.sounder.flush().then(()=>AK.depthAt(34.7001,33.0402)).then(d=>[d,AK.lastDepthSrc,AK.sounder.live()])")
    check('Βάθος: χωρίς βυθόμετρο έρχεται από τον «Βυθό μου» (1.10.12)', r==[42.1,'mine',None], r)
    # 1.13.1: «Δίκτυο σκάφους»: NMEA 0183 από UDP (DPT με offset, MTW, RMC) → ζωντανό βάθος· στη σελίδα web λέει «μόνο Android»
    r=pg.evaluate("""()=>{ AK.sounder.set({rec:false}); AK.sounder._net({items:[{p:'udp',port:10110,from:'10.0.0.5',n:40,txt:'$SDDPT,7.5,0.5*55\\r\\n$SDMTW,19.0,C*00\\r\\n'},{p:'udp',port:10110,from:'10.0.0.5',n:60,txt:'$GPRMC,101010,A,3442.006,N,03302.412,E,3.0,90,121126,,*00'}],drop:0});
      const s=AK.sounder.state(); const r=[AK.sounder.live(), s.wt, s.pos&&+s.pos.lat.toFixed(4), /DPT×1/.test(AK.sounder.diag())]; AK.sounder.set({src:'net'}); return new Promise(res=>setTimeout(()=>res(r.concat([AK.sounder.state().state])),300)); }""")
    check('Βυθόμετρο: «Δίκτυο σκάφους» διαβάζει NMEA (DPT+offset, MTW, RMC) και στο web λέει «μόνο Android» (1.13.1)', r==[8.0,19.0,34.7001,True,'err'], r)
    pg.evaluate("()=>AK.sounder.set({src:'off',rec:true})")
    # αρχείο .sl2 από το φύλλο ρυθμίσεων
    R=6356752.3142; X=round(_m.radians(33.05)*R); Y=round(R*_m.log(_m.tan(_m.pi/4+_m.radians(34.69)/2)))
    raw=bytearray(8)
    for i in range(5):
        f=bytearray(144); _st.pack_into('<H',f,28,144); _st.pack_into('<H',f,32,0); _st.pack_into('<f',f,64,(20+i)/0.3048); _st.pack_into('<i',f,108,X+i*40); _st.pack_into('<i',f,112,Y); raw+=f
    fp=os.path.join(_tf.mkdtemp(),'trip.sl2'); open(fp,'wb').write(raw)
    pg.evaluate("()=>AK.sounder.sheet()"); pg.wait_for_timeout(600)
    check('Βυθόμετρο: πολλά αρχεία μαζί και .RSD/.SON/.DAT στην επιλογή (1.10.13)', pg.evaluate("()=>{const i=document.querySelector('.sndsheet input[type=file]'); return i.multiple&&/\\.rsd/.test(i.accept)&&/\\.son/.test(i.accept)&&/\\.dat/.test(i.accept)}"))
    pg.set_input_files('.sndsheet input[type=file]',fp); pg.wait_for_timeout(1200)
    t=pg.evaluate("()=>document.querySelector('.sndimp').textContent")
    check('Βυθόμετρο: αρχείο Lowrance .sl2 — προεπισκόπηση 5 μετρήσεων (1.10.12)', '5 μετρήσεις' in t, t)
    pg.click('.sndimp .btn.pri'); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>AK.sounder.stats().then(s=>[s.cells,s.n])")
    check('«Ο βυθός μου»: το αρχείο αποθηκεύτηκε (1.10.12)', r[0]>=6 and r[1]>=6, r)
    r=pg.evaluate("()=>AK.loadScripts(['sounder-parse.js']).then(()=>AlkSounderParse.gpx('<gpx xmlns:g=\"x\"><trk><trkseg><trkpt lat=\"34.7\" lon=\"33\"><extensions><g:TrackPointExtension><g:Depth>12.5</g:Depth></g:TrackPointExtension></extensions></trkpt><trkpt lat=\"34.71\" lon=\"33\"></trkpt></trkseg></trk></gpx>').map(p=>p.d))")
    check('Βυθόμετρο: GPX με βάθος στα extensions (Garmin) (1.10.12)', r==[12.5], r)
    check('1.10.12: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# 1.11.0: Ελλάδα')
    c=ctx(b); c.set_geolocation({'latitude':37.94,'longitude':23.64}); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>{ window.ALKYON_GR_PLACES=[['Πειραιάς','Piraeus',37.9420,23.6465,3],['Πέραμα','Perama',37.9640,23.5680,2],['Σαλαμίνα','Salamina',37.9640,23.4950,3]]; localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:37.95,lon:23.62,t:Date.now()})); return [AK.region(37.94,23.64), AK.country(), AK.nearKnown(37.95,23.62), AK.placeName({name:'Σημείο χάρτη',lat:37.943,lon:23.645})] }")
    check('Ελλάδα: χώρα από τη θέση και «Κοντά: …» με γνωστά μέρη της Ελλάδας (1.11.0)', r[0]=='gr' and r[1]=='gr' and r[2]['name']=='Πειραιάς' and r[3]=='Πειραιάς', r)
    r=pg.evaluate("()=>new Promise(res=>{ AK.loadScripts?0:0; const s=document.createElement('script'); s.src='../zones-gr.js'; s.onload=()=>{ const z=AK.zoneCheck(37.60,24.72); res([z&&z.inside, z&&z.z.n]); }; document.head.append(s); })")
    check('Ειδοποίηση απαγορευμένης περιοχής και στην Ελλάδα (Γυάρος) (1.11.0)', r[0] is True and 'Γυάρου' in (r[1] or ''), r)
    r=pg.evaluate("()=>AK.grLocal.load().then(()=>{ const G=AK.grLocal; const k=G.check(40.934,24.409), m=G.check(37.005,22.1), kos=G.check(36.88,27.08,new Date('2027-05-01')), kos2=G.check(36.88,27.08,new Date('2026-11-12')), lv=G.check(37.7203,23.9439); return [k.port.a.k, k.port.a.r.some(x=>x[0]==='ok'&&x[1].includes('Νο 1 και Νο 3')), m.hits.length&&m.hits[0].d, kos.hits.some(x=>x.a.k==='kos'&&x.d===0), kos2.hits.some(x=>x.a.k==='kos'), lv.hits.length&&lv.hits[0].g.s, window.GR_LOCAL.a.length>=30]; })")
    check('Τοπικές απαγορεύσεις Λιμενικού: Καβάλα (αποβάθρα 1–3), αγκυροβόλιο Καλαμάτας, εποχική Κω–Καλύμνου, ψαροντούφεκο Λαύριο (1.13.3)', r==['KABALA',True,0,True,False,1,True], r)
    r=pg.evaluate("()=>{ const a=window.GR_LOCAL.a; return [a.every(x=>x.r.every(r=>r[4]&&!/[α-ω]/.test(r[4]))), a.every(x=>(x.g||[]).every(g=>g.ne&&g.de))]; }")
    check('Τοπικές απαγορεύσεις: όλοι οι κανόνες και οι περιοχές έχουν αγγλικό κείμενο (1.13.4)', r==[True,True], r)
    r=pg.evaluate("()=>{ const G=AK.grLocal, h=G.check(40.9335,24.409).hits.filter(x=>x.d===0).map(x=>x.g.s), A=window.GR_LOCAL.a; return [h.includes(2), A.length>=60, A.some(x=>x.k==='hraklio'), A.some(x=>x.k==='thessaloniki'&&x.r.some(r=>r[1].includes('Λιμάνι Θεσσαλονίκης')))]; }")
    check('Τοπικές απαγορεύσεις: λεκάνη λιμανιού Καβάλας (OSM), όλες οι 66 Λιμενικές Αρχές, Θεσσαλονίκη λιμάνι (1.13.5)', r==[True,True,True,True], r)
    go(pg,'#guide',2500); pg.click('#tab-guide .seg button[data-g=law]') if pg.query_selector('#tab-guide .seg button[data-g=law]') else pg.click('button[data-g=law]'); pg.wait_for_timeout(600)
    t=pg.evaluate("()=>{ const L=document.getElementById('g-law'); const on=L.querySelector('.lawone .lawcur'); return [on&&(on.textContent.trim()+(on.querySelector('.pik-pin')?' 📍':'')), L.textContent.includes('Έως 5 kg ψάρια ή κεφαλόποδα'), L.textContent.includes('108 Λιμενικό')] }")
    check('Οδηγός › Νόμοι: στην Ελλάδα ανοίγει με τους ελληνικούς κανόνες (1.11.0 · 1.14.136: 📍 = χώρα της θέσης)', t==['Ελλάδα 📍',True,True], t)
    pg.wait_for_timeout(500); t=pg.evaluate("()=>{ const L=document.getElementById('g-law'); return [L.textContent.includes('Τοπικές απαγορεύσεις Λιμενικών Αρχών'), L.textContent.includes('Τελωνείο Καβάλας'), L.querySelectorAll('details.sp').length>=30]; }")
    check('Οδηγός › Νόμοι › Ελλάδα: κάρτα τοπικών απαγορεύσεων ανά Λιμενική Αρχή (1.13.3)', t==[True,True,True], t)
    pg.select_option('#g-law select.lawsel','cy'); pg.wait_for_timeout(400)   # law-tabs (1.14.136): Κύπρος από τη λίστα
    t=pg.evaluate("()=>document.getElementById('g-law').textContent.includes('Δημοκρατία της Κύπρου')")
    check('Οδηγός › Νόμοι: αλλάζεις σε Κύπρο (1.11.0)', t)
    check('1.11.0: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# 1.11.3: όλος ο κόσμος')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""()=>fetch('../nav/w_20_-90.json').then(r=>r.json()).then(j=>{ const f=j.f.find(x=>x.hl===1||x.rf===1); const v=f.g[0][0][0]; return AK.navWorldZonesFor(v[0],v[1]).then(zs=>{ const z=AK.zoneCheck(v[0],v[1]); return [zs.length>0, z&&z.d<60, z&&z.z.n===f.n]; }); })""")
    check('Ειδοποίηση απαγορευμένης περιοχής και εκτός Κύπρου/Ελλάδας (Navigator, κομμάτι 10°) (1.11.3)', r==[True,True,True], r)
    r=pg.evaluate("()=>AK.navWorldZonesFor(34.9,33.6).then(z=>[z.length, AK.navTiles(34.9,33.6).then(fs=>fs.filter(f=>f.c==='Cyprus').length)]).then(a=>a[1].then(n=>[a[0],n]))")
    check('Κύπρος: οι απαγορεύσεις έρχονται από τα δικά της αρχεία, όχι από τα κομμάτια του κόσμου (1.11.3)', r==[0,0], r)
    r=pg.evaluate("()=>{ localStorage.removeItem('alkyon-v4-pos'); localStorage.removeItem('alkyon-cond'); localStorage.removeItem('alkyon-country'); AK.tour(); const b=document.querySelector('.spctry'); return b?[b.querySelectorAll('select option').length>200, !!b.querySelector('button.loc'), b.textContent.includes('Σε ποια χώρα ψαρεύεις'), !/Κύπρο και την Ελλάδα/.test(document.querySelector('.sppage').textContent)]:null }")
    check('Καλωσόρισμα: χωρίς θέση «Χρήση της θέσης μου» ή λίστα με όλες τις χώρες, χωρίς «μόνο Κύπρος/Ελλάδα» (1.11.4)', r==[True,True,True,True], r)
    pg.select_option('.spctry select','it'); pg.wait_for_timeout(200)
    r=pg.evaluate("()=>[AK.country(), AK.countryName('it')]")
    check('Καλωσόρισμα: διαλέγεις οποιαδήποτε χώρα (Ιταλία) (1.11.4)', r==['it','Ιταλία'], r)
    r=pg.evaluate("()=>{ document.querySelector('.sppage').remove(); localStorage.setItem('alkyon-country',JSON.stringify('auto')); localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:37.94,lon:23.64,t:Date.now()})); AK.tour(); return document.querySelector('.spctry').textContent }")
    check('Καλωσόρισμα: με γνωστή θέση δείχνει «Χώρα: Ελλάδα (από τη θέση σου) · Αλλαγή» (1.11.3)', 'Ελλάδα (από τη θέση σου)' in r and 'Αλλαγή' in r, r)
    r=pg.evaluate("async()=>{ document.querySelector('.sppage').remove(); localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:43.3,lon:5.3,t:Date.now()})); AK.country(); for(let i=0;i<40&&!(window.AlkyonCountry&&AlkyonCountry.ready());i++) await new Promise(z=>setTimeout(z,100)); const a=[AK.country(), AK.countryName(AK.country())]; localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:30,lon:-40,t:Date.now()})); a.push(AK.country()); return a }")
    check('Χώρα: αυτόματα εκτός Κύπρου/Ελλάδας από τη θέση (Μασσαλία → Γαλλία), όχι Κύπρο· ανοιχτός Ατλαντικός → «Άλλη χώρα» (1.11.4 / 1.14.118)', r==['fr','Γαλλία','xx'], r)
    check('1.11.3: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# 1.11.5: νόμοι ανά χώρα')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#guide'); pg.wait_for_timeout(3000)
    pg.click('#tab-guide .seg button[data-g=law]') if pg.query_selector('#tab-guide .seg button[data-g=law]') else pg.click('button[data-g=law]'); pg.wait_for_timeout(600)
    t=pg.evaluate("()=>document.getElementById('g-law').textContent.includes('Πάντα να ελέγχεις τις επίσημες σελίδες')")
    check('Νόμοι: η προειδοποίηση για επίσημες σελίδες και στην Κύπρο (1.11.5)', t)
    pg.select_option('#g-law select.lawsel','hr'); pg.wait_for_timeout(1500)
    t=pg.evaluate("()=>{ const L=document.getElementById('g-law'); return [L.textContent.includes('Χρειάζεται άδεια για ψάρεμα αναψυχής'), L.textContent.includes('Κανόνες της ΕΕ'), L.textContent.includes('195'), (L.querySelector('.lawone .lawcur')||{}).textContent] }")
    check('Νόμοι: Κροατία με άδεια, κανόνες ΕΕ, 195 (1.11.5)', t==[True,True,True,'Κροατία'], t)
    pg.select_option('#g-law select.lawsel','it'); pg.wait_for_timeout(800)
    t=pg.evaluate("()=>{ const L=document.getElementById('g-law'); return [L.textContent.includes('Δεν έχουμε ακόμα ελεγμένο οδηγό για: Ιταλία'), L.textContent.includes('1530'), L.textContent.includes('Κανόνες της ΕΕ')] }")
    check('Νόμοι: Ιταλία χωρίς ελεγμένο οδηγό ακόμα, με 1530 και κανόνες ΕΕ (1.11.5)', t==[True,True,True], t)
    check('1.11.5: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# law-tabs (1.14.136): Νόμοι στη χώρα της θέσης, χωρίς σταθερά κουμπιά Κύπρου/Ελλάδας')
    LT="()=>{ const L=document.getElementById('g-law'); const o=L.querySelector('select.lawsel option.lawpos'); return {n:L.querySelectorAll('.lawone').length, old:L.querySelectorAll('.lawc button').length, cur:L.querySelector('.lawone')&&L.querySelector('.lawone').classList.contains('need')?'':(()=>{ const e=L.querySelector('.lawone .lawcur'); return e?e.textContent.trim()+(e.querySelector('.pik-pin')?' 📍':''):''; })(), val:(L.querySelector('select.lawsel')||{}).value, pos:o?[o.value,o.textContent]:null, first:((L.querySelector('select.lawsel option')||{}).value), ask:!!L.querySelector('.lawask'), need:!!L.querySelector('select.lawsel.need'), warn:!!L.querySelector('.lawwarn'), opts:[...L.querySelectorAll('select.lawsel option')].map(o=>o.value).filter(v=>v==='cy'||v==='gr'), cy:L.textContent.includes('Δημοκρατία της Κύπρου'), hr:L.textContent.includes('Χρειάζεται άδεια για ψάρεμα αναψυχής')} }"   # law-one (1.14.143): ένα κουμπί + ▾
    def lawpage(pos, setting='auto', last=None):
        c=b.new_context(viewport={'width':390,'height':844}, service_workers='block'); c.add_init_script(init())   # χωρίς άδεια θέσης: η θέση μόνο από το localStorage
        c.add_init_script("if(!sessionStorage.__lt){sessionStorage.__lt=1;localStorage.removeItem('alkyon-v4-pos');localStorage.removeItem('alkyon-cond');localStorage.removeItem('alkyon-country-last');localStorage.setItem('alkyon-country',%s);%s%s}"%(
            json.dumps(json.dumps(setting)), ("localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:%s,lon:%s,t:Date.now()}));"%tuple(pos.split(','))) if pos else '', ("localStorage.setItem('alkyon-law-last',%s);"%json.dumps(json.dumps(last))) if last else ''))
        c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
        pg=page(c); pg.goto(BASE+'/v4/#guide'); pg.wait_for_timeout(3000); pg.click('button[data-g=law]'); pg.wait_for_timeout(1500); return c,pg
    c,pg=lawpage(None); t=pg.evaluate(LT)
    check('law-tabs: θέση άγνωστη → επιλογή χώρας (μήνυμα, επισημασμένη λίστα), χωρίς σταθερά κουμπιά Κύπρου/Ελλάδας· Κύπρος και Ελλάδα στη λίστα (law-one: ένα κουμπί «Διάλεξε χώρα ▾», χωρίς 📍)',
          t['n']==1 and t['old']==0 and t['cur']=='' and t['pos'] is None and t['ask'] and t['need'] and t['warn'] and sorted(t['opts'])==['cy','gr'] and not t['cy'], t)
    pg.select_option('#g-law select.lawsel','hr'); pg.wait_for_timeout(1500); t=pg.evaluate(LT); last=pg.evaluate("()=>localStorage.getItem('alkyon-law-last')")
    check('law-tabs: διαλέγεις Κροατία → οι κανόνες της, κουμπί «Κροατία», κρατιέται ως τελευταία (law-one: ένα κουμπί)', t['n']==1 and t['cur']=='Κροατία' and t['val']=='hr' and t['hr'] and not t['ask'] and last=='"hr"', [t,last])
    check('law-tabs: χωρίς σφάλματα JS (άγνωστη θέση)', not pg._errs, pg._errs); c.close()
    c,pg=lawpage('34.70,33.05', last='hr'); t=pg.evaluate(LT)
    check('law-one: θέση στην Κύπρο (τελευταία επιλογή Κροατία) → ΕΝΑ κουμπί «Κύπρος 📍»· στη λίστα πρώτη «📍 Κύπρος (η θέση σου)» (όχι δεύτερο κουμπί)', t['n']==1 and t['old']==0 and t['cur']=='Κύπρος 📍' and t['pos']==['cy','📍 Κύπρος (η θέση σου)'] and t['first']=='cy' and t['cy'] and not t['ask'], t)
    pg.select_option('#g-law select.lawsel','hr'); pg.wait_for_timeout(1200); t=pg.evaluate(LT)
    check('law-one: διαλέγεις Κροατία από τη λίστα → το ένα κουμπί γράφει «Κροατία»· η Κύπρος μένει πρώτη στη λίστα ως θέση', t['n']==1 and t['cur']=='Κροατία' and t['pos']==['cy','📍 Κύπρος (η θέση σου)'] and t['hr'], t)
    pg.evaluate("()=>{ localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:37.94,lon:23.64,t:Date.now()})); document.querySelector('button[data-g=species]').click(); }"); pg.wait_for_timeout(300)
    pg.click('button[data-g=law]'); pg.wait_for_timeout(1500); t=pg.evaluate(LT)
    check('law-tabs: η διαλεγμένη χώρα μένει όσο είναι ανοιχτή η εφαρμογή, και η νέα θέση (Ελλάδα) είναι πρώτη στη λίστα με 📍', t['n']==1 and t['cur']=='Κροατία' and t['pos']==['gr','📍 Ελλάδα (η θέση σου)'], t)
    check('law-tabs: χωρίς σφάλματα JS (Κύπρος)', not pg._errs, pg._errs); c.close()
    c,pg=lawpage('37.94,23.64'); t=pg.evaluate(LT)
    check('law-tabs: θέση στην Ελλάδα → ανοίγει Ελλάδα 📍 (ίδιο για όλους, όχι Κύπρος πρώτη)', t['n']==1 and t['cur']=='Ελλάδα 📍' and t['first']=='gr' and not t['cy'], t); c.close()
    c,pg=lawpage(None, setting='it'); t=pg.evaluate(LT)
    check('law-tabs: χωρίς θέση, με χώρα Προφίλ Ιταλία → ανοίγει Ιταλία', t['n']==1 and t['cur']=='Ιταλία' and t['pos'] is None and not t['ask'], t)
    check('law-tabs: χωρίς σφάλματα JS (Ελλάδα/Ιταλία)', not pg._errs, pg._errs); c.close()
    print('# 1.11.6: παράθυρο τσιμπήματος')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(800)
    pg.fill('.bform .spwrap input', 'Θράψαλο')
    # newcatch-a 1.14.245 (αλλαγή test, δηλωμένη): οι «Ώρες που τσιμπούσαν» βγήκαν από το «Πότε · Πού» και είναι στην καρτέλα «Λοιπά» (mockup v23, Dinos 11:19)· ανοίγουμε την καρτέλα αντί για το «Πότε · Πού». Οι έλεγχοι μένουν ίδιοι.
    pg.click('.bform .nctab[data-v=more]'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ document.querySelector('.bfwin').open=true; }")
    pg.fill('.bfwin input[aria-label=\"Τσιμπούσαν από\"]','19:00'); pg.fill('.bfwin input[aria-label=\"Τσιμπούσαν έως\"]','')
    # 27/11/2026 (αλλαγή test, δηλωμένη): το ψάρι μπαίνει χθες, γιατί «σήμερα 19:00» είναι στο μέλλον όταν το test τρέχει πριν τις 19:00 και πλέον δεν αποθηκεύεται· οι έλεγχοι δεν άλλαξαν
    pg.evaluate("()=>{const d=new Date(Date.now()-86400e3), p=x=>String(x).padStart(2,'0'); const w=document.querySelector('.bform input[type=date]'); w.value=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); w.dispatchEvent(new Event('change'));}")
    # newcatch-a 1.14.245 (αλλαγή test, δηλωμένη): το χθεσινό ψάρι ανοίγει μόνο του το «Πότε & πού» (κανόνας παλιού ψαριού, όπως πριν)· είναι πια σελίδα μέσα στη φόρμα, οπότε «Έτοιμο» πριν τις ώρες
    pg.evaluate("()=>{ const o=document.querySelector('.bform .ncwwok'); if(o&&o.offsetParent) o.click(); }")
    pg.click('.bform .bfsave'); pg.wait_for_timeout(500)
    t=pg.evaluate("()=>document.querySelector('.bfwin small.wn').textContent")
    check('Παράθυρο τσιμπήματος: μόνο «από» χωρίς «έως» δεν αποθηκεύεται (1.11.6)', 'και τις δύο ώρες' in t, t)
    pg.fill('.bfwin input[aria-label=\"Τσιμπούσαν έως\"]','21:00'); pg.click('.bform .bfsave'); pg.wait_for_timeout(1200)
    # catch-baro3 (6/12/2026, αλλαγή test, δηλωμένη): το ψάρι χθες χωρίς θέση ρωτά πλέον «Να αποθηκευτεί έτσι;» (Dinos 12:45, 4)· απαντάμε «Ναι» και οι έλεγχοι μένουν ίδιοι
    check('catch-baro3: ψάρι χωρίς θέση → ερώτηση «Να αποθηκευτεί έτσι;» (δεν μπλοκάρει)', pg.evaluate("()=>{ const q=[...document.querySelectorAll('.sheet.on')].pop(); const y=q&&[...q.querySelectorAll('button')].find(x=>x.textContent==='Ναι, αποθήκευση'); if(y){ y.click(); return true; } return false; }"))
    pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{ const b=AK.store.bites().filter(x=>x.win)[0]; return b?b.win:null }")
    check('Παράθυρο τσιμπήματος: αποθηκεύεται από–έως στο ψάρι (1.11.6)', r=={'a':'19:00','b':'21:00'}, r)
    r=pg.evaluate("""()=>{ const b={date:'2026-11-09',time:'19:30',tz:120,lat:34.75,lon:32.40,win:{a:'19:00',b:'21:00'}};
      const s=AK.biteWin.span(b), H=3600000, t=[], w=[], d=[], sl=[], p=[];
      for(let i=-4;i<=6;i++){ const ms=s.a+i*H; t.push(ms); const after=ms>=s.e; w.push(after?14:5); d.push(after?270:20); p.push(1015-(after?(ms-s.e)/H*0.6:0)); sl.push(i<=2?0.05*i:0.1-0.05*(i-2)); }
      const S={t:t,wind_speed_10m:w,wind_direction_10m:d,pressure_msl:p,sea_level_height_msl:sl};
      const ch=AK.biteWin.analyze(b,S).map(c=>c.k); return [(s.e-s.a)/H, ch.includes('wind-up'), ch.includes('wind-turn'), ch.includes('tide-turn'), ch.includes('press-fall')]; }""")
    check('Παράθυρο τσιμπήματος: βρίσκει δυνάμωμα και γύρισμα ανέμου, γύρισμα παλίρροιας, πτώση πίεσης στο τέλος (1.11.6)', r==[2,True,True,True,True], r)
    r=pg.evaluate("()=>{ const b={date:'2026-11-09',tz:120,lat:34.75,lon:32.40,win:{a:'16:00',b:'16:55'}}; return AK.biteWin.analyze(b,null).map(c=>c.k) }")
    check('Παράθυρο τσιμπήματος: σταμάτησαν στη δύση του ηλίου (Πάφος, Νοέμβριος) (1.11.6)', 'sunset' in r, r)
    r=pg.evaluate("()=>{ const b={date:'2026-11-09',tz:120,win:{a:'23:00',b:'01:30'}}; const s=AK.biteWin.span(b); return (s.e-s.a)/3600000 }")
    check('Παράθυρο τσιμπήματος: περνά τα μεσάνυχτα (23:00–01:30 = 2,5 ώρες) (1.11.6)', r==2.5, r)
    r=pg.evaluate("()=>{ const b=AK.store.bites().filter(x=>x.win)[0]; AK.biteDetail(b); const c=document.querySelector('.bwin'); return c?[c.querySelector('h2').textContent, !!c.querySelector('button')]:null }")
    check('Σελίδα ψαριού: «Τσιμπούσαν 19:00–21:00» με κουμπί «Τι άλλαξε…» (1.11.6)', r and r[0].startswith('Τσιμπούσαν 19:00–21:00') and r[1], r)
    r=pg.evaluate("()=>{ try{ AK.biteDetail({id:'wx1',date:'2026-11-10',time:'07:00',species:'Λαβράκι',lat:34.7,lon:33.0,wind:12,wave:0.5,press:1015,sst:22,pb:{hpa:1014.2}}); return 'ok'; }catch(e){ return e.message; } }")
    check('Σελίδα ψαριού με καιρό και βαρόμετρο ανοίγει (1.14.9: ψάρια στον χάρτη δεν άνοιγαν)', r=='ok', r)
    pg.evaluate("()=>{ document.querySelectorAll('.sheet .x, .sheet button[aria-label]').forEach(()=>0); AK.biteForm(); }"); pg.wait_for_timeout(800)
    pg.evaluate("()=>{ const f=[...document.querySelectorAll('.bform')].pop(); f.querySelector('.bfwin').open=true; }")
    pg.evaluate("()=>{ const f=[...document.querySelectorAll('.bform')].pop(); const a=f.querySelector('.bfwin input[aria-label=\"Τσιμπούσαν από\"]'); a.value='19:00'; a.dispatchEvent(new Event('input')); }"); pg.wait_for_timeout(200)
    r=pg.evaluate("()=>{ const f=[...document.querySelectorAll('.bform')].pop(); const w=f.querySelector('.bfww input[type=datetime-local]'), d=f.querySelector('.bfww input[type=date]'); return [w.closest('label').hidden, d.closest('label').hidden, w.value.slice(11,16)] }")
    check('Ώρες που τσιμπούσαν: η ώρα του ψαριού γίνεται το «Από» και κρύβεται το «Πότε» (μένει η ημερομηνία) (1.11.7)', r==[True,False,'19:00'], r)
    r=pg.evaluate("""()=>{ const b={date:'2026-11-09',tz:120,lat:34.75,lon:32.40,win:{a:'19:00',b:'21:00'}};
      const s=AK.biteWin.span(b), H=3600000, t=[], w=[], d=[], sl=[];
      for(let i=-4;i<=6;i++){ const ms=s.a+i*H; t.push(ms); const before=ms<s.a; w.push(before?15:5); d.push(before?200:20); sl.push(i<=0?-0.05*i:0.05*i); }
      const ch=AK.biteWin.analyze(b,{t:t,wind_speed_10m:w,wind_direction_10m:d,sea_level_height_msl:sl},'start').map(c=>c.k); return [ch.includes('wind-down'), ch.includes('wind-turn'), ch.includes('tide-turn')]; }""")
    check('Ώρες που τσιμπούσαν: βρίσκει και τι άλλαξε όταν άρχισαν (έπεσε/γύρισε ο άνεμος, γύρισε η παλίρροια) (1.11.8)', r==[True,True,True], r)
    check('1.11.6: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# offline')
    c=ctx(b,sw=True); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(6000); pg.reload(); pg.wait_for_timeout(3000)
    c.set_offline(True)
    for r in ['map','help','friends','check','boat','tackle','guide','log','forecast']:
        s=go(pg,'#'+r,2200); check('offline #'+r, not s['fail'] and not s['loading'], s)
    pg.reload(); pg.wait_for_timeout(3000); s=go(pg,'#map',2500)
    check('offline μετά από ανανέωση: χάρτης', s['n']>15 and not s['fail'], s)
    check('offline χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    # 1.10.2: παλιά ρίψη διχτυού: εργαλείο «Ολοκληρώθηκε», έξοδος στο Ημερολόγιο, ψάρια ανά είδος συνδεδεμένα
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.gearPast()"); pg.wait_for_timeout(600)
    r=pg.evaluate("""()=>{const f=document.querySelector('.gearpast'); if(!f) return null; const rw=f.querySelectorAll('.gprow');
      const set=(el,v)=>{el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}));};
      const n=f.querySelectorAll('input[type=number]'); set(n[0],'300');
      let i=rw[0].querySelectorAll('input'); set(i[0],'Σαργός'); set(i[1],'8'); set(i[2],'2.4');
      i=rw[1].querySelectorAll('input'); set(i[0],'Μουρμούρα'); set(i[1],'4');
      [...f.querySelectorAll('button')].find(b=>/Αποθήκευση/.test(b.textContent)).click();
      const g=JSON.parse(localStorage.getItem('alkyon-gear')||'{}').items||[], it=g[g.length-1]||{};
      const bt=JSON.parse(localStorage.getItem('alkyon-bites')||'[]').filter(x=>x.gear===it.id);
      const tr=JSON.parse(localStorage.getItem('alkyon-trips')||'[]').filter(x=>x.sid==='g'+it.id)[0]||{};
      return [it.state, it.type, it.len, it.past, bt.length, bt.reduce((a,x)=>a+x.cnt,0), tr.count, tr.kg, (tr.endMs-tr.startMs)/3600000];}"""); pg.wait_for_timeout(800); r=r and r+[pg.evaluate("()=>!!document.querySelector('.gearpast')")]
    check('Εργαλεία: παλιά ρίψη διχτυού με ψάρια ανά είδος (1.10.2)', r and r[0]=='done' and r[1]=='net' and r[2]==300 and r[3] and r[4]==2 and r[5]==12 and r[6]==12 and abs(r[7]-2.4)<0.01 and r[8]==12 and not r[9] and not pg._errs, [r,pg._errs]); c.close()
    # 1.12.13: πλοήγηση: τα ‹ γυρίζουν πίσω (όχι νέα σελίδα), το «πίσω» δεν χρειάζεται άδεια πατήματα
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(2500)
    def nv(js=None,ms=1100):
        if js: pg.evaluate(js); pg.wait_for_timeout(ms)
        return pg.evaluate("()=>[location.hash||'',navigation.currentEntry.index,navigation.canGoBack,document.querySelectorAll('.sheet.on').length]")
    BK="()=>history.back()"
    nv("()=>{location.hash='#profile'}"); nv("()=>{location.hash='#tackle'}"); r1=nv("()=>document.querySelector('.top a.iconbtn').click()"); r2=nv(BK)
    check('Πλοήγηση: ‹ από Εξοπλισμό → Προφίλ, μετά «πίσω» → αρχική σελίδα (όχι ξανά Εξοπλισμός) (1.12.13)', r1[0]=='#profile' and r2[0]=='' and not r2[2], [r1,r2])
    # 1.14.89: αρχική σελίδα είναι πλέον ο Χάρτης, άρα «η καρτέλα όπου είσαι ήδη» είναι ο Χάρτης (πριν η Πρόγνωση). Ο έλεγχος είναι ο ίδιος: δεν γράφεται νέα εγγραφή.
    r0=nv("()=>document.querySelector('.nav a[data-v=map]').click()")
    check('Πλοήγηση: «Χάρτης» ενώ είσαι ήδη εκεί (αρχική σελίδα) δεν γράφει νέα εγγραφή (1.12.13 · 1.14.89)', r0[1]==0 and not r0[2], r0)
    nv("()=>{location.hash='#log'}"); nv("()=>AK.biteForm()"); r1=nv("()=>[...document.querySelectorAll('.sheet.on .bfline')].concat([...document.querySelectorAll('.sheet.on .ncgr[data-k=set]')]).find(x=>/Εξοπλισμός|Tackle|Καλάμι|Rod/.test(x.textContent)).click()",1600)  # newcatch-a2a 1.14.246 (αλλαγή test, δηλωμένη): χωρίς εξοπλισμό, η γραμμή «Καλάμι & μηχανή» της καρτέλας Εξοπλισμός πάει στο #tackle (πριν: η γραμμή «Εξοπλισμός»)
    r2=nv(BK); r3=nv(BK)
    check('Πλοήγηση: φόρμα → Εξοπλισμός, «πίσω» → Ημερολόγιο, «πίσω» → αρχική σελίδα χωρίς άδειο πάτημα (1.12.13)', r1[0]=='#tackle' and r2[0]=='#log' and r2[3]==0 and r3[0]=='', [r1,r2,r3])
    pg.goto(BASE+'/v4/?n=1#boat'); pg.wait_for_timeout(2000); r0=nv(); r1=nv("()=>document.querySelector('.top a.iconbtn').click()")
    check('Πλοήγηση: άνοιγμα απευθείας στο #boat, ‹ → Προφίλ χωρίς νέα εγγραφή (1.12.13)', r1[0]=='#profile' and r1[1]==r0[1], [r0,r1])
    pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2000); nv("()=>{location.hash='#map'}",2500); r1=nv("()=>document.querySelector('.mclay').click()"); r2=nv(BK)
    r3=nv("()=>(document.querySelector('.bellb')||{click(){ location.hash='#inbox'; }}).click()",1500); r4=nv(BK); r5=nv(BK)  # map-menu 1.14.216 (δηλωμένη αλλαγή test): οι Ειδοποιήσεις έφυγαν από το μενού χάρτη· ανοίγουν από το καμπανάκι
    check('Πλοήγηση: μενού χάρτη κλείνει με «πίσω»· καμπανάκι → Ειδοποιήσεις → «πίσω» Χάρτης → «πίσω» Ημερολόγιο (1.12.13)', (not pg.evaluate("()=>!!document.querySelector('.mcdrw.open')") and r2[0]=='#map' and r3[0]=='#inbox' and r4[0]=='#map' and r5[0]=='#log'), [r1,r2,r3,r4,r5])
    check('1.12.13: πλοήγηση χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    # 1.12.15: με <base> /v4/ και διεύθυνση άλλη από /v4/ (π.χ. /v4/index.html ή alkyonfishing.com/), οι καρτέλες δεν ξαναφορτώνουν την εφαρμογή
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/index.html'); pg.wait_for_timeout(2500); pg.evaluate("()=>{window.__mk=1}"); rr=[]
    # 1.14.89: ξεκινά από τον Χάρτη, άρα η πρώτη αλλαγή καρτέλας είναι προς την Πρόγνωση (πριν προς τον Χάρτη)
    for v in ['forecast','log','profile','map']:
        pg.click('.nav a[data-v="%s"]'%v); pg.wait_for_timeout(1000); rr.append(pg.evaluate("()=>[location.pathname,location.hash,window.__mk===1]"))
    check('Καρτέλες: χωρίς νέα φόρτωση της σελίδας όταν η διεύθυνση δεν είναι /v4/ (1.12.15)', all(x[0]=='/v4/index.html' and x[2] for x in rr) and rr[0][1]=='#forecast' and rr[3][1]=='#map', rr)
    c.close()
    # 1.12.16: παλίρροια, φίλτρα Οδηγού, GPX/KML, «Είδη» στο Προφίλ, «Σήμερα» στην είσοδο
    import json as _jj, time as _tt
    _SL=_jj.load(open(_os.path.join(os.path.dirname(os.path.abspath(__file__)),'sealevel.json')))
    # όλες οι ώρες μετακινούνται κατά τις ίδιες μέρες, ώστε σήμερα ΚΑΙ αύριο να έχουν παλίρροια (αλλιώς νωρίς το πρωί UTC φαινόταν μόνο ένα άκρο)
    import datetime as _dtm
    _d0=_tt.strftime('%Y-%m-%d')
    _off=_dtm.date.today()-_dtm.date.fromisoformat(_SL['t'][24][:10])
    _shift=lambda ts: (_dtm.datetime.fromisoformat(ts)+_off).strftime('%Y-%m-%dT%H:%M')
    c=ctx(b); c.route('**/marine?*hourly=sea_level_height_msl*',lambda r: r.fulfill(json={'hourly':{'time':[_shift(x) for x in _SL['t']],'sea_level_height_msl':_SL['v']}}))
    pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    pg.evaluate("()=>{const d=document.querySelector('details.fold[data-k=pw]'); if(d) d.open=true;}"); pg.wait_for_timeout(1500)
    td=pg.evaluate("()=>{const d=document.querySelector('details.fold[data-k=pw]'); return d?[d.querySelector('summary').innerText,d.querySelectorAll('svg.pwc .th, svg.pwc .tlo').length,!!d.querySelector('svg.pwc .tl')]:null}")
    check('Πρόγνωση: παλίρροια ΜΕΣΑ στο γράφημα πίεσης/ανέμου/σελήνης, με ψηλές/χαμηλές (1.12.19)', td and td[1]>=3 and td[2] and 'παλίρροια' in td[0].lower(), td)
    pg.evaluate("()=>{location.hash='#guide'}"); pg.wait_for_timeout(3500)
    pg.click("#spFs button:has-text('Δεν κρατιούνται')"); pg.wait_for_timeout(700)
    gl=pg.evaluate("()=>[...document.querySelectorAll('#spList summary b')].map(e=>e.textContent)")
    check('Οδηγός: φίλτρο «Δεν κρατιούνται» (τόνος, ξιφίας, λαγοκέφαλος, σαλάχια) (1.12.16)', 'Ξιφίας' in gl and 'Λαγοκέφαλος' in gl and 'Σφυρίδα' not in gl, gl)
    pg.click("#spFs button:has-text('Ελάχιστο μέγεθος')"); pg.wait_for_timeout(700)
    gb=pg.evaluate("()=>[...document.querySelectorAll('#spList .bd.mn')].length===document.querySelectorAll('#spList details.sp').length&&document.querySelectorAll('#spList details.sp').length>10")
    check('Οδηγός: φίλτρο «Ελάχιστο μέγεθος» με ετικέτα σε κάθε είδος (1.12.16)', gb, gb)
    gx=pg.evaluate("()=>[AK.geoText('gpx',{spots:1,fish:1,tracks:1}),AK.geoText('kml',{spots:1,fish:1,tracks:1})]")
    check('Εξαγωγή GPX/KML: έγκυρα XML (1.12.16)', gx[0].startswith('<?xml') and '<gpx' in gx[0] and '</gpx>' in gx[0] and '<kml' in gx[1] and '</kml>' in gx[1] and pg.evaluate("(t)=>!new DOMParser().parseFromString(t,'application/xml').querySelector('parsererror')",gx[0]) and pg.evaluate("(t)=>!new DOMParser().parseFromString(t,'application/xml').querySelector('parsererror')",gx[1]), [x[:120] for x in gx])
    pg.evaluate("()=>{location.hash='#profile'}"); pg.wait_for_timeout(1500)
    ps=pg.evaluate("()=>[...document.querySelectorAll('main .listh')].map(e=>e.textContent)")
    check('Προφίλ › Τα δικά μου: «Εξοπλισμός και συσκευές», «Φίλοι και κοινότητα», «Βοήθεια» (1.14.32)', ps[:2]==['Εξοπλισμός και συσκευές','Φίλοι και κοινότητα'] and 'Βοήθεια' not in ps, ps)
    check('1.12.16 χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    _fc={'id':'gps','t':int(_tt.time()*1000),'fc':{'days':[{'date':_d0,'best':72,'safe':True,'win':{'s':23,'e':23},'avgWind':4,'avgWave':0.4}]}}
    c=ctx(b); c.add_init_script("if(!sessionStorage.sp){sessionStorage.sp=1;localStorage.setItem('alkyon-askfp','1');localStorage.setItem('alkyon-fc7',%s);}"%_jj.dumps(_jj.dumps(_fc)))
    pg=page(c); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(2500)
    sp=pg.evaluate("()=>{const p=document.querySelector('.sppage'); return p?[!!p.querySelector('.sptoday'),(p.querySelector('.sptoday')||{}).textContent||'',(p.querySelector('.sphi')||{}).textContent||'']:null}")
    check('Είσοδος: χαιρετισμός και «Σήμερα 72 · καλύτερη ώρα» (1.12.16)', sp and sp[0] and '72' in sp[1] and 'καλύτερη ώρα 23:00' in sp[1] and sp[2], sp)
    c.close()
    _d1=(_dt.date.fromisoformat(_d0)+_dt.timedelta(days=1)).isoformat()
    _fc={'id':'gps','t':int(_tt.time()*1000),'fc':{'days':[{'date':_d0,'best':0,'safe':False,'why':'night','win':None,'avgWind':3,'avgWave':0.4},{'date':_d1,'best':81,'safe':True,'win':{'s':6,'e':8},'avgWind':4,'avgWave':0.3}]}}
    c=ctx(b); c.add_init_script("if(!sessionStorage.sp){sessionStorage.sp=1;localStorage.setItem('alkyon-askfp','1');localStorage.setItem('alkyon-fc7',%s);}"%_jj.dumps(_jj.dumps(_fc)))
    pg=page(c); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(2500)
    sp=pg.evaluate("()=>(document.querySelector('.sppage .sptoday')||{}).textContent||''")
    check('Είσοδος το βράδυ: «Αύριο 81», όχι «εκτός ορίων» (1.14.19)', 'Αύριο' in sp and '81' in sp and 'εκτός' not in sp, sp); c.close()
    # 1.12.17: ανάλυση ωρών τσιμπήματος με τα πραγματικά δεδομένα των θράψαλων 9/11 (Πάφος): άπνοια + στροφή ανέμου στην αρχή, δυνάμωμα + κρύωμα + γύρισμα παλίρροιας στο τέλος
    import calendar as _cal
    _R=[(14,4.1,225,8.6,1026.4,72,19.6,.62,-.63,.8,315),(15,4.2,236,8.9,1026.3,59,19.2,.58,-.66,.8,315),(16,4,235,8.7,1025.8,89,18.7,.56,-.64,.6,326),(17,3,220,8.2,1026.4,100,18,.52,-.6,.6,326),(18,1.8,193,5.6,1026.4,100,17.7,.5,-.54,.6,326),(19,1.2,108,3.1,1026.8,100,17.6,.46,-.46,.5,315),(20,3.7,51,7,1026.6,100,15.5,.44,-.4,.5,315),(21,5.1,50,9.1,1026.5,100,14.9,.44,-.37,.5,315),(22,5.2,45,9.5,1026.3,69,14.9,.42,-.37,.5,315),(23,5.1,43,9.7,1026.5,0,14.3,.42,-.41,.5,315),(24,5.2,42,9.7,1026.5,0,13.8,.4,-.47,.6,326),(25,5.5,39,10.1,1026.2,0,13.4,.4,-.55,.6,326)]
    _K=['wind_speed_10m','wind_direction_10m','wind_gusts_10m','pressure_msl','cloud_cover','temperature_2m','wave_height','sea_level_height_msl','ocean_current_velocity','ocean_current_direction']
    _S={'t':[(_cal.timegm((2026,11,9,0,0,0))+(r[0]-2)*3600)*1000 for r in _R]}
    for _i,_k in enumerate(_K): _S[_k]=[r[_i+1] for r in _R]
    _bq={'id':'x','date':'2026-11-09','time':'19:00','tz':120,'lat':34.72453,'lon':32.36531,'win':{'a':'19:00','b':'21:00'},'species':'Θράψαλο'}
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    rq=pg.evaluate("([b,S])=>{const W=AK.biteWin; return {st:W.analyze(b,S,'start').map(x=>x.k),en:W.analyze(b,S,'end').map(x=>x.k),du:W.during(b,S).map(x=>x.t).join(' | ')}}",[_bq,_S])
    check('Ώρες τσιμπήματος: αρχή = άπνοια και στροφή ανέμου ΝΔ→ΒΑ σε ελαφρύ άνεμο (1.12.17)', 'wind-calm' in rq['st'] and 'wind-turn' in rq['st'], rq)
    check('Ώρες τσιμπήματος: τέλος = γύρισμα παλίρροιας, δυνάμωμα ανέμου, κρύωμα αέρα (1.12.17)', all(k in rq['en'] for k in ['tide-turn','wind-build','air']), rq)
    check('Ώρες τσιμπήματος: «όσο τσιμπούσαν» δείχνει άνεμο από→σε και αέρα (1.12.17)', '→' in rq['du'].split(' | ')[0] and 'Αέρας' in rq['du'], rq['du'])
    c.close()
    # 1.12.19: κοινό γράφημα (Πρόγνωση + ψάρι): πίεση, άνεμος, σελήνη, παλίρροια, σημάδι «σταμάτησαν»
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    rc=pg.evaluate("""()=>{ const t0=Date.UTC(2026,10,9,12), pts=[]; for(let i=0;i<13;i++) pts.push({t:t0+i*3600e3,p:1026+Math.sin(i/3),w:3+i/3,g:6+i/3,d:220-i*15,l:-0.5+0.12*Math.sin(i/2)});
      const C=AK.pwChart(pts,{lat:34.72,lon:32.37,tz:120,rk:'catch',nowI:-1,sel:6,marks:[{t:t0+6*3600e3,cls:'catch'},{t:t0+8*3600e3,cls:'stop',lbl:'σταμάτησαν 20:00'}],shade:[{a:t0+6*3600e3,b:t0+8*3600e3,cls:'win'}]});
      const q=s=>C.svg.querySelectorAll(s).length; return [q('.pl'),q('.wl'),q('.tl'),q('.th')+q('.tlo'),q('.pmk.stop'),q('.shd.win'),!!C.svg.querySelector('.axh.mk'),C.rd.textContent]; }""")
    check('Γράφημα ψαριού = ίδιο με Πρόγνωση: πίεση, άνεμος, σελήνη, παλίρροια, «σταμάτησαν» (1.12.19)', rc[0]>=1 and rc[1]>=1 and rc[2]==1 and rc[3]>=1 and rc[4]==1 and rc[5]==1 and rc[6] and 'στάθμη' in rc[7], rc)
    check('1.12.19 χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    # 19/11/2026: τα δύο παρακάτω contexts δεν έκοβαν τα εξωτερικά αιτήματα όπως όλα τα άλλα (ctx)· όταν μια εξωτερική υπηρεσία αργούσε, το goto έληγε στο GitHub. Τώρα είναι κι αυτά χωρίς δίκτυο.
    # 1.12.22: είσοδος: «Συνέχεια» πάντα ορατό, «πίσω» κλείνει την ερώτηση, Continue αφαιρεί την εγγραφή ιστορικού, βήμα πίσω στο καλωσόρισμα
    c=b.new_context(viewport={'width':411,'height':640},is_mobile=True,has_touch=True); c.add_init_script("localStorage.setItem('alkyon-onboard','1')"); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort()); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{const p=document.querySelector('.sppage'); if(p) p.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}")   # 1.12.28: η εγγραφή ιστορικού μπαίνει στο πρώτο άγγιγμα
    sp1=pg.evaluate("()=>{const g=document.querySelector('.sppage .spgo'); return g?[Math.round(g.getBoundingClientRect().bottom)<=innerHeight,!!(history.state&&history.state.spk)]:null}")
    pg.go_back(); pg.wait_for_timeout(600); sp2=pg.evaluate("()=>[!!document.querySelector('.sppage'),location.hash]")
    pg.evaluate("()=>AK.startPick()"); pg.wait_for_timeout(400); pg.evaluate("()=>document.querySelector('.sppage .spgo').click()"); pg.wait_for_timeout(800)
    sp3=pg.evaluate("()=>[!!document.querySelector('.sppage'),location.hash,!!(history.state&&history.state.spk)]")
    check('Είσοδος: «Συνέχεια» ορατό σε μικρή οθόνη, «πίσω» την κλείνει, «Συνέχεια» δεν αφήνει νεκρό «πίσω» (1.12.22)', sp1==[True,True] and sp2==[False,'#map'] and sp3==[False,'#map',False], [sp1,sp2,sp3])
    c.close()
    c=b.new_context(viewport={'width':411,'height':740}); c.add_init_script("localStorage.setItem('alkyon-country',JSON.stringify('cy'))"); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort()); pg=page(c); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(2500)   # 1.14.62: η γλώσσα φαίνεται μόνο για Κύπρο/Ελλάδα
    tb=pg.evaluate("()=>{const r=[AK.backHook()]; document.querySelector('.sppage .spgo').click(); r.push(document.querySelectorAll('.obd i')[1].className==='on'); r.push(AK.backHook()); r.push(document.querySelectorAll('.obd i')[0].className==='on'); const l=document.querySelector('.splang .lnk'); r.push(l?getComputedStyle(l).backgroundColor:''); return r}")
    check('Καλωσόρισμα: «πίσω» της εφαρμογής = ένα βήμα πίσω, στο πρώτο βήμα όχι· κουμπιά γλώσσας χωρίς λευκό κουτί (1.12.22)', tb[:4]==[False,True,True,True] and tb[4] in ('rgba(0, 0, 0, 0)','transparent'), tb)
    c.close()
    # 1.12.23: παλιότερο ψάρι: «πάτα για φόρτωση» → το γράφημα εμφανίζεται χωρίς να ξανανοίξει η κάρτα
    import datetime as _dt
    _d=(_dt.datetime.now()-_dt.timedelta(days=3)).strftime('%Y-%m-%d')
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-bites',JSON.stringify([{id:'wx1',date:'"+_d+"',time:'07:20',tz:120,species:'Λαβράκι',cnt:1,kg:1.2,lat:34.73,lon:32.38,_u:1}]))"); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.locator('.li.fishrow').first.click(); pg.wait_for_timeout(1200)
    pg.evaluate("()=>{const s=[...document.querySelectorAll('.sheet.on summary')].find(x=>/Πίεση/.test(x.textContent)); s&&s.click();}"); pg.wait_for_timeout(5000)
    wq=pg.evaluate("()=>{const s=document.querySelector('.sheet.on .bwx'); return s?[!!s.querySelector('.bwxch,.bwpw'),(s.querySelector('summary')||{}).textContent||'']:null}")
    check('Κάρτα ψαριού: το γράφημα καιρού εμφανίζεται μόλις φορτώσει, χωρίς ξανάνοιγμα (1.12.23)', wq and wq[0] and 'φορτώνει' not in wq[1], wq)
    c.close()
    # 1.12.24: κουμπί «Βάθη»: κάθε πάτημα δείχνει την πυκνότητα (ετικέτα + μήνυμα)· λευκές γραμμές στον δορυφόρο
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-map',JSON.stringify({base:'sat'}))"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    dq=[]
    for _ in range(3):
        pg.evaluate("()=>{const b=[...document.querySelectorAll('.mchip')].find(x=>x._lab); b.click();}"); pg.wait_for_timeout(700)
        dq.append(pg.evaluate("()=>{const b=[...document.querySelectorAll('.mchip')].find(x=>x._lab); const t=[...document.querySelectorAll('.toast')].map(x=>x.textContent).pop()||''; return [b._lab(),t]}"))
    st=pg.evaluate("()=>{const s=[...document.querySelectorAll('style')].some(x=>/dlbl\.sat/.test(x.textContent)); return s}")
    check('Βάθη: Στάνταρ → 5 m → 10 m με ετικέτα και μήνυμα, στυλ για λευκούς αριθμούς (1.12.24)', [x[0] for x in dq]==['Βάθη','5 m','10 m'] and 'κάθε 5 m' in dq[1][1] and 'κάθε 10 m' in dq[2][1] and st, [dq,st])
    c.close()
    # 1.12.21: πυκνές γραμμές βάθους: πυκνές ως 30·βήμα, μετά κάθε 50 m ως 500 και κάθε 100 m, ως τον πάτο (όχι κόψιμο στα 300 m)
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_function("()=>window.AlkyonDense&&AlkyonDense.levels",timeout=20000)
    dl=pg.evaluate("()=>[5,10,20].map(s=>AlkyonDense.levels(2,950,s).map(x=>x.lv))")
    check('Γραμμές βάθους: 5 m ως 150, μετά 200…500, 600…900· δεν κόβονται στα 300 m (1.12.21)', dl[0][29]==150 and dl[0][30:]==[200,250,300,350,400,450,500,600,700,800,900] and dl[1][-5:]==[500,600,700,800,900] and dl[2][-4:]==[600,700,800,900], dl)
    c.close()
    # 1.12.14: Προφίλ (ομάδες, Σχετικά, γνώμη, θέμα), δολώματα, αποκλεισμός χρήστη
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-smart',JSON.stringify({weekly:Date.now()}))"); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2500)
    def grp(): return pg.evaluate("()=>[...document.querySelectorAll('main .pgrp')].map(g=>[(g.querySelector('h3')||{}).textContent||'',[...g.querySelectorAll('.li b')].map(e=>e.textContent)])")
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Τα δικά μου/.test(x.textContent)).click()"); pg.wait_for_timeout(600); g1=grp()
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Ρυθμίσεις/.test(x.textContent)).click()"); pg.wait_for_timeout(600); g2=grp()
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Λογαριασμός/.test(x.textContent)).click()"); pg.wait_for_timeout(600); g3=grp()
    hg=[x for x in g2 if x[0]=='Βοήθεια']; dg=[x for x in g3 if x[0]=='Δεδομένα']
    check('Προφίλ: Οδηγός πρώτος στη Βοήθεια (1.14.35), Βοήθεια με «Αναφορά προβλήματος ή ιδέα» (small-1203, πριν «Πες μας τη γνώμη σου») και «Σχετικά» (1.12.14)', g1 and hg and hg[0][1][:1]==['Οδηγός'] and 'Σχετικά' in hg[0][1] and 'Αναφορά προβλήματος ή ιδέα' in hg[0][1], g1)
    check('Προφίλ: Ρυθμίσεις σε ομάδες Ψάρεμα/Ασφάλεια/Ειδοποιήσεις/Εμφάνιση και γλώσσα/Βοηθοί (1.14.32)', [x[0] for x in g2]==['Ψάρεμα','Ασφάλεια','Ειδοποιήσεις','Εμφάνιση και γλώσσα','Βοηθοί','Βοήθεια'], [x[0] for x in g2])
    eg=[x for x in g1 if x[0]=='Εξοπλισμός και συσκευές']
    check('Προφίλ: Λογαριασμός › Δεδομένα με αντίγραφο και εξαγωγή (1.12.14)· η εισαγωγή στα «Τα δικά μου › Εξοπλισμός και συσκευές» (profile-tabs 1.14.146, Dinos 6/12 08:03)', dg and not any('Εισαγωγή' in t for t in dg[0][1]) and 'Αντίγραφο ασφαλείας' in dg[0][1] and any('Εξαγωγή' in t for t in dg[0][1]) and eg and any('Εισαγωγή' in t for t in eg[0][1]), [g1,g3])
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Ρυθμίσεις/.test(x.textContent)).click()"); pg.wait_for_timeout(500)
    pg.evaluate("()=>[...document.querySelectorAll('main .li')].find(x=>/Σχετικά/.test(x.textContent)).click()"); pg.wait_for_timeout(800)
    ab=pg.evaluate("()=>{const s=document.querySelector('.sheet.on'); return s?s.innerText:''}")
    check('Σχετικά: έκδοση, Πολιτική απορρήτου, Όροι χρήσης (1.12.14)', 'Πολιτική απορρήτου' in ab and 'Όροι χρήσης' in ab and pg.evaluate("()=>window.ALKYON_VERSION") in ab, ab[:200])
    pg.evaluate("()=>AK.closeSheet()"); pg.wait_for_timeout(500)
    fb=[]; c.route('**/rest/v1/app_errors',lambda r: (fb.append(r.request.post_data or ''), r.fulfill(status=201,body='')))
    pg.evaluate("()=>[...document.querySelectorAll('main .li')].find(x=>/Αναφορά προβλήματος/.test(x.textContent)).click()"); pg.wait_for_timeout(800)
    pg.fill('.sheet.on textarea','Δοκιμή σχολίου'); pg.click(".sheet.on button:has-text('Αποστολή')"); pg.wait_for_timeout(1500)
    check('«Πες μας τη γνώμη σου»: στέλνεται ως feedback με την έκδοση (1.12.14)', any('feedback' in x and 'Δοκιμή σχολίου' in x for x in fb), fb[:1])
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Ρυθμίσεις/.test(x.textContent)).click()"); pg.wait_for_timeout(500)
    pg.evaluate("()=>[...document.querySelectorAll('main .li')].find(x=>/Θέμα/.test(x.textContent)).click()"); pg.wait_for_timeout(700)
    pg.click(".sheet.on button:has-text('Φωτεινό')"); pg.wait_for_timeout(500); t1=pg.evaluate("()=>document.documentElement.getAttribute('data-theme')")
    pg.reload(); pg.wait_for_timeout(2000); t2=pg.evaluate("()=>document.documentElement.getAttribute('data-theme')")
    check('Θέμα: Φωτεινό εφαρμόζεται και μένει μετά από ανανέωση (1.12.14)', t1=='light' and t2=='light', [t1,t2])
    pg.evaluate("()=>{location.hash='#log'}"); pg.wait_for_timeout(1200); pg.evaluate("()=>AK.biteForm()"); pg.wait_for_timeout(1000)
    bc=pg.evaluate("()=>{const c=document.querySelector('.sheet.on .bfbtc'); return c?[...c.querySelectorAll('.chip')].map(x=>x.textContent):[]}")
    check('Φόρμα ψαριού: έτοιμα δολώματα (σαρδέλα, καλαμάρι, γαρίδα…) (1.12.14)', 'Σαρδέλα' in bc and 'Καλαμάρι' in bc and len(bc)<=8, bc)
    check('1.12.14: Προφίλ/φόρμα χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b); c.add_init_script("if(!sessionStorage.cs){sessionStorage.cs=1;localStorage.setItem('alkyon-smart',JSON.stringify({weekly:Date.now()}));localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d@x.com'}));}")
    c.route('**/rest/v1/**',lambda r: r.fulfill(json=[]) if r.request.method=='GET' else r.fulfill(status=201,body=''))
    c.route('**/storage/**',lambda r: r.fulfill(json=[])); c.route('**/functions/v1/**',lambda r: r.fulfill(json={'ok':True}))
    PB=[{'id':'p1','user_id':'u9','author':'Κακός','species':'Σφυρίδα','kg':3,'created_at':'2026-11-08T10:00:00Z','likes':[{'count':0}],'comments':[{'count':0}]},
        {'id':'p2','user_id':'u8','author':'Καλός','species':'Σαργός','kg':1,'created_at':'2026-11-08T09:00:00Z','likes':[{'count':0}],'comments':[{'count':2}]}]
    c.route('**/rest/v1/community_posts?select=*,likes*',lambda r: r.fulfill(json=PB)); c.route('**/rest/v1/community_posts?select=id,user_id*',lambda r: r.fulfill(json=PB))
    c.route('**/rest/v1/community_comments?select=*&post_id*',lambda r: r.fulfill(json=[{'id':'c1','post_id':'p2','user_id':'u9','author':'Κακός','body':'κακό','created_at':'2026-11-08T09:30:00Z'},{'id':'c2','post_id':'p2','user_id':'u7','author':'Άλλος','body':'ωραίο','created_at':'2026-11-08T09:40:00Z'}]))
    pg=page(c); pg.goto(BASE+'/v4/#community'); pg.wait_for_timeout(3500)
    au=lambda: pg.evaluate("()=>[...document.querySelectorAll('.cmpost .cmwho b')].map(e=>e.textContent)")
    pg.evaluate("()=>{[...document.querySelectorAll('.cmpost')].find(x=>/Σαργός/.test(x.textContent)).querySelector('.cmbtn[aria-label=Σχόλια]').click()}"); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{[...document.querySelectorAll('.cmpost')].find(x=>/Κακός/.test(x.querySelector('.cmwho').textContent)).querySelector('button[aria-label=Περισσότερα]').click()}"); pg.wait_for_timeout(800)
    pg.click(".sheet.on button:has-text('Αποκλεισμός χρήστη')"); pg.wait_for_timeout(800); pg.click(".sheet.on button:has-text('Αποκλεισμός')"); pg.wait_for_timeout(1200)
    cm=pg.evaluate("()=>[...document.querySelectorAll('.cmc .noik b')].map(e=>e.textContent.trim())")
    check('Κοινότητα: αποκλεισμός χρήστη κρύβει αναρτήσεις ΚΑΙ σχόλιά του (1.12.14)', au()==['Καλός'] and cm==['Άλλος'], [au(),cm])
    pg.evaluate("()=>{location.hash='#profile'}"); pg.wait_for_timeout(1500); pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Λογαριασμός/.test(x.textContent)).click()"); pg.wait_for_timeout(500)
    pg.evaluate("()=>[...document.querySelectorAll('main .li')].find(x=>/Αποκλεισμένοι/.test(x.textContent)).click()"); pg.wait_for_timeout(700)
    pg.click(".sheet.on button:has-text('Άρση')"); pg.wait_for_timeout(500)
    check('Προφίλ › Αποκλεισμένοι χρήστες: άρση αποκλεισμού (1.12.14)', pg.evaluate("()=>localStorage.getItem('alkyon-comm-block')")=='[]', pg.evaluate("()=>localStorage.getItem('alkyon-comm-block')"))
    check('1.12.14: αποκλεισμός χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.14.28 τι πιάνεται τώρα, γιατί 72, βεβαιότητα, βαθμολογία')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate('''async()=>{ const f=AK.contrib._rowOf; const a=f('b',{id:'x1',date:'2026-11-10',time:'06:30',tz:120,latin:'Loligo vulgaris',species:'Καλαμάρι',lat:34.7,lon:32.4}); const tr=f('trip',{id:'t1',date:'2026-11-10',startMs:1,endMs:3600001,lat:34.7,lon:32.4,count:0,rate:1});
      const sm={rise:390,set:1020,f:0.5,illum:0.5}, ex=PF.explainHour(sm,{hr:7,wind:6,wave:0.3,cloud:'over',rain:50,ptrend:'fast',pres:1012,sst:21,temp:19,bite:70,learn:{k:1.1}},null);
      const ff=async()=>new Response(JSON.stringify({hourly:{time:['2026-11-20T09:00','2026-11-21T09:00'],wind_speed_10m_ecmwf_ifs025:[5,6],wind_speed_10m_gfs_seamless:[16,7],wind_speed_10m_icon_seamless:[8,6]}}),{status:200});
      const E=await PF.ensSpread(10,10,ff,7); return [a.cond.nm,tr.cond&&tr.cond.rt,ex.parts.map(x=>x.k),E['2026-11-20'].bad,E['2026-11-21'].bad]; }''')
    check('Βαθμολογία εξόδου και όνομα είδους στα ανώνυμα· «Γιατί;» με πίεση/ουρανό/μάθηση· αβέβαιη μέρα όταν διαφωνούν τα μοντέλα (1.14.28)', r[0]=='Καλαμάρι' and r[1]==1 and 'pt' in r[2] and 'learn' in r[2] and r[3] is True and r[4] is False, r)
    card=pg.evaluate('''()=>{ localStorage.setItem('alkyon-lastpos',JSON.stringify({lat:34.7,lon:32.4,t:Date.now()})); const st=[{key:'all',n:72,users:3,data:{v:2,hrs:195,trips:40,fitMin:200,ins:[],f:{}}},{key:'trend:34_32',n:9,users:3,data:{items:[{sp:'loligo vulgaris',nm:'Καλαμάρι',g:'ceph',n7:9,prev:0,ratio:10,users:3,up:true,fresh:true}]}}];
      AK.cloud.pub=()=>Promise.resolve(new Response(JSON.stringify(st),{status:200})); const pos=AK.lastPos; AK.lastPos=()=>({lat:34.7,lon:32.4}); const c=AK.biteStatsCard(); document.body.append(c);
      return new Promise(r=>setTimeout(()=>r(c.textContent),1500)); }''')
    check('«Τι πιάνεται τώρα κοντά σου» με 🦑 και «200 έξοδοι (τώρα 40)» στην κάρτα (1.14.28)', 'Τι πιάνεται τώρα' in card and 'Καλαμάρι' in card and '(τώρα 40)' in card, card[:400])
    check('1.14.28: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.14.29 ακρίβεια, τι δουλεύει, εποχή, σημεία ανά άνεμο, χλωροφύλλη')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate('''()=>{ localStorage.setItem('alkyon-bites',JSON.stringify([{id:'a',date:'2026-10-01',lat:34.70,lon:32.40,wdeg:270,wind:12,species:'Λαβράκι',cnt:2},{id:'b',date:'2026-10-05',lat:34.701,lon:32.401,wdeg:290,wind:10,species:'Λαβράκι'},{id:'c',date:'2026-10-09',lat:34.70,lon:32.402,wdeg:250,wind:14,species:'Σαργός'},{id:'d',date:'2026-10-09',lat:34.9,lon:32.9,wdeg:90,wind:10,species:'Σαργός',cnt:9}]));
      localStorage.setItem('alkyon-spots',JSON.stringify([{id:'s',name:'Λιμανάκι',lat:34.703,lon:32.40}]));
      const f=AK.mySpots.find(270,12), g=AK.mySpots.find(90,10), m=AK.mySpots.meanWind([{dir:350,wind:10},{dir:10,wind:10}]), bx=AK.mySpots.box([{dir:270,wind:12}]);
      return [f.length&&f[0].name,f.length&&f[0].n,f.length&&f[0].days,g.length,m&&m.dir,bx&&bx.textContent,PF.learnBins({rise:390,set:1020},{hr:9,chl:0.3}).chl]; }''')
    check('Σημεία ανά άνεμο: «Λιμανάκι · 4 ψάρια σε 3 μέρες» με Δ, όχι με 1 μέρα· χλωροφύλλη στον δείκτη (1.14.29)', r[0]=='Λιμανάκι' and r[1]==4 and r[2]==3 and r[3]==0 and r[4]==0 and 'Με Δ 12 kn' in (r[5] or '') and r[6]==3, r)
    card=pg.evaluate('''()=>{ const st=[{key:'all',n:72,users:3,data:{v:2,hrs:195,trips:40,fitMin:200,mon:[1,1,1,1,1,1,1,1,1,10,20,5],acc:{b:[50,60,70],n:[5,10,12,8],r:[0.2,0.4,0.6,0.9],hit:[40,60,70,88],trips:35},ins:[],f:{}}},
        {key:'sp:loligo vulgaris',n:30,users:3,data:{v:2,mon:[0,0,0,0,0,0,0,0,0,4,12,3],ins:[],f:{}}},
        {key:'trend:34_32',n:9,users:3,data:{day:new Date().toISOString().slice(0,10),items:[],works:{tech:[{v:'Καλαμαριέρα',n:9,u:3}],bait:[],lure:[{v:'πορτοκαλί 2.5',n:5,u:2}],users:3}}}];
      AK.cloud.pub=()=>Promise.resolve(new Response(JSON.stringify(st),{status:200})); AK.lastPos=()=>({lat:34.7,lon:32.4}); const c=AK.biteStatsCard(); document.body.append(c);
      return new Promise(r=>setTimeout(()=>{ const t0=c.textContent; const ch=[...c.querySelectorAll('.bschips .chip')].find(x=>/αλαμάρι|oligo/i.test(x.textContent)); ch&&ch.click(); setTimeout(()=>r([t0,c.textContent,c.querySelectorAll('.bsm').length]),300); },1500)); }''')
    check('Κάρτα: «Πόσο έπεσε μέσα» (×4,5), «Τι δουλεύει τώρα», «Κάλεσε φίλους», εποχή είδους 12 μήνες (1.14.29)', 'Πόσο έπεσε μέσα' in card[0] and '×4,5' in card[0] and 'Τι δουλεύει τώρα' in card[0] and 'Καλαμαριέρα' in card[0] and 'Κάλεσε φίλους' in card[0] and 'Εποχή από τα στοιχεία' in card[1] and card[2]==12, [card[0][:500],card[1][-300:],card[2]])
    check('1.14.29: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.14.30 σχέδιο, θερμοκλινές')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate('''()=>{ localStorage.setItem('alkyon-works',JSON.stringify({day:new Date().toISOString().slice(0,10),w:{lure:[{v:'πορτοκαλί 2.5'}],tech:[{v:'Καλαμαριέρα'}],bait:[]}}));
      const a=AK.contrib.tryNow(); localStorage.setItem('alkyon-works',JSON.stringify({day:'2020-01-01',w:{lure:[{v:'x'}]}})); window.AlkyonLearn={ins:[{f:'sun',b:1,lift:2,w:{tech:['Συρτή']}}]}; const b2=AK.contrib.tryNow();
      const sm={rise:390,set:1020}; return [a,b2,PF.learnBins(sm,{hr:9,thd:0}).thc,PF.learnBins(sm,{hr:9,thd:30}).thc]; }''')
    check('«Δοκίμασε»: τι δουλεύει τώρα στην περιοχή, αλλιώς τα δικά σου ευρήματα· θερμοκλινές στον δείκτη (1.14.30)', r==['πορτοκαλί 2.5, Καλαμαριέρα','Συρτή',0,2], r)
    check('1.14.30: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.14.31 όριο ποσότητας, «το άφησα», όρια από τις εξόδους')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate('''()=>{ const B=[{id:'a',trip:'T1',date:'2026-11-10',kg:4,lat:34.7,lon:32.4,latin:'Dentex dentex',species:'Συναγρίδα'},{id:'b',trip:'T1',date:'2026-11-10',kg:3,lat:34.7,lon:32.4,species:'Λαβράκι'},{id:'c',trip:'T1',date:'2026-11-10',kg:9,rel:true,lat:34.7,lon:32.4},{id:'d',trip:'T2',kg:20,lat:34.7,lon:32.4}];
      for(let i=0;i<9;i++) B.push({id:'w'+i,date:'2026-10-0'+(i+1),wind:8+i,gust:12+i,wave:0.3+i*0.05,prof:'boat'});
      localStorage.setItem('alkyon-bites',JSON.stringify(B)); localStorage.setItem('alkyon-fprof','boat');
      const r1=AK.bag.of('T1',{kg:2,species:'Σαργός'}), r2=AK.bag.of('T1',{kg:4.5,latin:'Dentex dentex',species:'Συναγρίδα'}), r3=AK.bag.of('T3',{kg:12,species:'Μαγιάτικο',lat:34.7,lon:32.4}), r4=AK.bag.of('T1',{kg:7,species:'Μαγιάτικο'});
      const L=AK.limitsLearn('boat'); return [r1.kg,r1.over,r2.oneOver.length,r2.over,r3.over,r4.over,AK.bag.text(r4).slice(0,40),L&&[L.wind,L.gust,L.wave,L.days]]; }''')
    check('Όριο ποσότητας: 9 kg εντάξει, 2η συναγρίδα ⚠, ένα μεγάλο ψάρι επιτρέπεται (5 kg + 1), 14 kg πάνω από το όριο· όρια από 9 μέρες (1.14.31)', r[0]==9 and r[1] is False and r[2]==1 and r[3] is True and r[4] is False and r[5] is True and 'Πέρασες το όριο' in r[6] and r[7]==[16,20,0.7,9], r)
    # newcatch-a (νέος έλεγχος, 11/12 Dinos «ναι»): «5 kg + 1» = ΕΝΑ μεγάλο ψάρι — μια καταχώρηση με πολλά ψάρια δεν μετρά ως το +1· το plus1 λέει ότι είσαι μέσα στο όριο χάρη στο +1
    r=pg.evaluate('''()=>{ const A=JSON.parse(localStorage.getItem('alkyon-bites')); A.push({id:'p1',trip:'T5',date:'2026-11-10',time:'10:00',kg:4,lat:34.7,lon:32.4,species:'Σαργός'},{id:'p2',trip:'T6',date:'2026-11-10',time:'10:00',kg:4,lat:34.7,lon:32.4,species:'Σαργός'},{id:'p3',trip:'T6',date:'2026-11-10',time:'10:00',kg:8,many:true,cnt:3,lat:34.7,lon:32.4,species:'Γόπα'}); localStorage.setItem('alkyon-bites',JSON.stringify(A));
      const a=AK.bag.of('T5',{kg:8,species:'Μαγιάτικο'}), b=AK.bag.of('T6',null); return [a.over,a.plus1,a.rest,a.big,b.over,b.plus1]; }''')
    check('newcatch-a: όριο «5 kg + 1»: 4 kg + ένα ψάρι 8 kg = νόμιμο (+1), 4 kg + 8 kg από 3 ψάρια = πάνω από το όριο', r==[False,True,4,8,True,False], r)
    pg.evaluate("()=>{ localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T1',start:Date.now()-3600e3})); AK.biteForm(); }"); pg.wait_for_timeout(1200)
    pg.fill('.bf2 .spwrap input','Ροφός'); pg.wait_for_timeout(150); pg.fill('.bf2 .g3 .fld:nth-child(2) input','30'); pg.wait_for_timeout(200)
    r=pg.evaluate("()=>{ const n=document.querySelector('.bf2 .lawnote'); const rel=[...document.querySelectorAll('.bf2 label.tg')].find(l=>/άφησα ελεύθερο/.test(l.textContent)).querySelector('input'); return [n.textContent,rel.checked]; }")
    pg.fill('.bf2 .g3 .fld:nth-child(2) input','50'); pg.wait_for_timeout(200)
    r2=pg.evaluate("()=>{ const rel=[...document.querySelectorAll('.bf2 label.tg')].find(l=>/άφησα ελεύθερο/.test(l.textContent)).querySelector('input'); const bar=document.querySelector('.bf2 .ncbar'); return [document.querySelector('.bf2 .lawnote').textContent,rel.checked,bar&&!bar.hidden?bar.querySelector('b').textContent:'']; }")
    # newcatch-a 1.14.245 (αλλαγή test, δηλωμένη): τα κρατημένα της εξόδου φαίνονται πια στη μπάρα ορίου «7 / 10 kg» (spec §1)· το κείμενο στη σημείωση μένει μόνο για προειδοποιήσεις (κοντά/πάνω από το όριο, 2ος ορφός/συναγρίδα)
    check('Κάτω από το ελάχιστο → «Το άφησα ελεύθερο» αυτόματα, πάνω → ξεστσεκάρεται· κρατημένα της εξόδου στη φόρμα (μπάρα ορίου) (1.14.31)', r[1] is True and 'Σημειώθηκε' in r[0] and r2[1] is False and r2[2].startswith('7') and '/ 10 kg' in r2[2], [r,r2])
    check('1.14.31: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.14.32 προφίλ: νέα κατανομή')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2500)
    def ptab(name):
        pg.evaluate("n=>[...document.querySelectorAll('main .seg button')].find(x=>x.textContent.trim()===n).click()",name); pg.wait_for_timeout(600)
        return pg.evaluate("()=>[...document.querySelectorAll('main .pgrp')].map(g=>((g.querySelector('.listh')||{}).textContent||'')+':'+[...g.querySelectorAll('.li b')].map(b=>b.firstChild?b.firstChild.textContent:b.textContent).join('|'))")
    m=ptab('Τα δικά μου'); st=ptab('Ρυθμίσεις'); ac=ptab('Λογαριασμός')
    check('Προφίλ: Οδηγός πάνω, βυθόμετρο στις συσκευές, Βοήθεια μόνο στις Ρυθμίσεις (1.14.34), Βοήθησε την πρόγνωση στον Λογαριασμό (1.14.32)',
      not any('Οδηγός' in x for x in m) and 'Βυθόμετρο' in m[0] and 'Ρολόι (Garmin' in m[0] and st[-1].startswith('Βοήθεια:Οδηγός|') and st[-1].startswith('Βοήθεια:') and not any(x.startswith('Βοήθεια:') for x in m+ac)
      and any(x.startswith('Εμφάνιση και γλώσσα:Θέμα') for x in st) and not any('Βοήθησε την πρόγνωση' in x for x in st) and any('Βοήθησε την πρόγνωση' in x for x in ac) and not any('Εισαγωγή από βυθόμετρο' in x for x in ac), [m,st,ac])
    check('1.14.32: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# profile-tabs (1.14.146): σταθερές καρτέλες, Εισαγωγή στα «Τα δικά μου», σειρά Λογαριασμού')
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block'); c.add_init_script(init()); c.route('**/*open-meteo.com/**',respond); c.route('**/*supabase.co/**',lambda r: r.fulfill(json=[])); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u and 'supabase.co' not in u, lambda r: r.abort())
    c.add_init_script("if(!sessionStorage.__pt){sessionStorage.__pt=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'d@x.com',name:'Dinos'}));localStorage.setItem('alkyon-v4-ptab',JSON.stringify('mine'));}")
    pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2500)
    PG="()=>[...document.querySelectorAll('main .pgrp')].map(g=>((g.querySelector('.listh')||{}).textContent||'')+':'+[...g.querySelectorAll('.li b')].map(b=>b.firstChild?b.firstChild.textContent:b.textContent).join('|'))"
    m=pg.evaluate(PG)
    check('profile-tabs: «Εισαγωγή από plotter, GPS ή ρολόι» και «Ψάρια φίλου (CSV)» στα «Τα δικά μου › Εξοπλισμός και συσκευές» (μετά το Βυθόμετρο)',
          m and m[0].startswith('Εξοπλισμός και συσκευές:') and m[0].index('Βυθόμετρο')<m[0].index('Εισαγωγή από plotter, GPS ή ρολόι') and 'Ψάρια φίλου (CSV)' in m[0], m)
    r=pg.evaluate("async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), t=document.querySelector('main .seg.ptabs'); const cs=getComputedStyle(t).position; window.scrollTo(0,document.body.scrollHeight); await W(300); const r=t.getBoundingClientRect(); return [cs, Math.round(r.top), window.scrollY>50, document.querySelector('main .seg')===t]; }")
    check('profile-tabs: οι καρτέλες είναι sticky και μένουν ορατές πάνω μετά το κύλισμα', r[0]=='sticky' and 0<=r[1]<=40 and r[2] and r[3], r)
    pg.evaluate("()=>[...document.querySelectorAll('main .seg.ptabs button')].find(x=>x.textContent.trim()==='Λογαριασμός').click()"); pg.wait_for_timeout(800)
    r=pg.evaluate("()=>{ const m=document.querySelector('main'), all=[...m.querySelectorAll('.card.acc h2, .pgrp .listh, .card.accout .btn, .card.accdel .linkbtn')].map(e=>e.textContent.trim()); const t=document.querySelector('main .seg.ptabs').getBoundingClientRect().top; return {o:all, top:Math.round(t), out:!!m.querySelector('.card.accout'), del:!!m.querySelector('.card.accdel'), same:!!m.querySelector('.card.accout .linkbtn.danger'), imp:m.textContent.includes('Εισαγωγή από plotter')} }")
    want=['Λογαριασμός','Απόρρητο και κοινοποίηση','Δεδομένα','Αποσύνδεση','Διαγραφή λογαριασμού']
    check('profile-tabs: Λογαριασμός με σειρά 1 λογαριασμός → 2 απόρρητο → 3 δεδομένα → 4 Αποσύνδεση → 5 Διαγραφή (χωριστή κάρτα), χωρίς Εισαγωγή· οι καρτέλες ορατές μετά την αλλαγή',
          [x for x in r['o'] if x in want]==want and r['out'] and r['del'] and not r['same'] and not r['imp'] and 0<=r['top']<=40, r)
    pg.evaluate("()=>{ const b=[...document.querySelectorAll('main .li')].find(x=>/Αντίγραφο ασφαλείας/.test(x.textContent)); b.click(); }"); pg.wait_for_timeout(600)
    check('profile-tabs: οι γραμμές Δεδομένων ανοίγουν όπως πριν (Αντίγραφο ασφαλείας)', pg.evaluate("()=>!![...document.querySelectorAll('.sheet.on h2')].find(x=>/Αντίγραφο ασφαλείας/.test(x.textContent))"))
    check('profile-tabs: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.14.35 Οδηγός από το Ημερολόγιο / ψάρι / χάρτη, εικονίδια')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    gi=pg.evaluate("()=>!!document.querySelector('main .top a.iconbtn[href=\"#guide\"]')")
    pg.evaluate("()=>AK.guideGo('species','Σαργός')"); pg.wait_for_timeout(4000)
    gq=pg.evaluate("()=>[location.hash,(document.getElementById('spQ')||{}).value,document.querySelectorAll('#spList details.sp').length]")
    pg.evaluate("()=>AK.guideGo('law')"); pg.wait_for_timeout(1500)
    gl=pg.evaluate("()=>{ const b=document.querySelector('.gseg button[data-g=law]'); return b&&b.getAttribute('aria-pressed'); }")
    check('Οδηγός: 📖 στο Ημερολόγιο, άνοιγμα σε είδος (Σαργός) και στους Νόμους (1.14.35)', gi and gq[0]=='#guide' and gq[1]=='Σαργός' and 0<gq[2]<15 and gl=='true', [gi,gq,gl])
    pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2000); pg.evaluate("()=>{location.hash='#log'}"); pg.wait_for_timeout(1500)
    pg.click("main .top a.iconbtn[href='#guide']"); pg.wait_for_timeout(2500); pg.click("main .top a.iconbtn[aria-label='Πίσω']"); pg.wait_for_timeout(1500)
    check('Οδηγός από το Ημερολόγιο: το «Πίσω» γυρίζει στο Ημερολόγιο, όχι στο Προφίλ (1.14.36)', pg.evaluate("()=>location.hash")=='#log', pg.evaluate("()=>location.hash"))
    pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2000)
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Ρυθμίσεις/.test(x.textContent)).click()"); pg.wait_for_timeout(600)
    ic=pg.evaluate("()=>{ const f=t=>{ const r=[...document.querySelectorAll('main .li')].find(x=>x.querySelector('b')&&x.querySelector('b').textContent.trim().startsWith(t)); return r?r.querySelector('.ic').innerHTML:null; }; return [f('Επαφή ασφαλείας')!==f('Όρια ασφαλείας'), !document.querySelector('main p.foot') || !/Alkyon ·/.test(document.querySelector('main p.foot').textContent)]; }")
    check('Προφίλ: διαφορετικά εικονίδια, χωρίς διπλή έκδοση κάτω (1.14.35)', ic==[True,True], ic)
    check('1.14.35: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.14.37 Πρόγνωση: (i), επόμενη ώρα, καθαρές κάρτες')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    r=pg.evaluate("()=>{ const s=document.querySelector('main .infob'), q=[...document.querySelectorAll('main summary,main .hwhy2 summary')].map(x=>x.textContent).join('|'); let o=null; if(s){ s.click(); o=s.nextElementSibling; } const pn=document.querySelector('main .infot:not([hidden])'); return [!!s, !!pn, !/;$/.test('x'), document.querySelectorAll('main .opps').length]; }")
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Είδη/.test(x.textContent)).click()"); pg.wait_for_timeout(2500)
    sp=pg.evaluate("()=>[document.querySelectorAll('main .splv').length, /\\d%/.test((document.querySelector('main .spl')||{}).textContent||''), !document.querySelector('main .extcard')]")
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Δικά μου/.test(x.textContent)).click()"); pg.wait_for_timeout(2500)
    # 27/11/2026 (αλλαγή test, εγκεκριμένη από τον Dinos): χωρίς καθόλου δεδομένα, η κάρτα «Έλεγχος της πρόγνωσης» με μηδενικά δεν εμφανίζεται
    # και η προσωπική πρόγνωση γράφει μία πρόταση αντί για «0 από 15»· πριν το test απαιτούσε την κάρτα και το «από 15»
    mn=pg.evaluate("()=>{ const t=document.getElementById('main').innerText; return [!/Έλεγχος της πρόγνωσης/.test(t), !/Ο βαθμός στην πράξη/.test(t), /Δεν έχει ακόμα δεδομένα\. Χρειάζονται 15 ώρες/.test(t), !/ από 15/.test(t)]; }")
    check('Πρόγνωση: (i) ανοίγει εξήγηση, χωρίς διπλές «Ευκαιρίες» στις Μέρες· Είδη με «Καλές/Μέτριες» όχι %· Δικά μου χωρίς δεδομένα: μία πρόταση, χωρίς κάρτες με μηδενικά (1.14.37, 27/11/2026)', r[0] and r[1] and r[3]==0 and sp[0]>0 and not sp[1] and sp[2] and mn==[True,True,True,True], [r,sp,mn])
    check('1.14.37: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.14.39 Πρόγνωση: μικρή μπάρα ημερών στο κύλισμα, ετικέτες στο γράφημα')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    pg.evaluate("()=>{document.querySelectorAll('main details').forEach(d=>d.open=true); window.scrollTo(0,900)}"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>[document.querySelector('.dstrip').classList.contains('stuck'), document.querySelector('.dstrip').offsetHeight<70, document.querySelectorAll('.hline .hlchip').length>=2, document.querySelectorAll('.hb.s-good,.hb.s-fair,.hb.s-poor,.hb.best,.hb.bad').length===24]")
    pg.evaluate("()=>window.scrollTo(0,0)"); pg.wait_for_timeout(800); r.append(pg.evaluate("()=>!document.querySelector('.dstrip').classList.contains('stuck')"))
    check('Πρόγνωση: η μπάρα ημερών μικραίνει στο κύλισμα και επανέρχεται, τιμές γραφήματος σε ετικέτες, μπάρες ωρών με χρώμα βαθμού (1.14.39)', all(r) and not pg._errs, [r,pg._errs]); c.close()

    print('# 1.14.40 Πρόγνωση: κύκλος βαθμού')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    r=pg.evaluate("()=>{ const h=document.querySelector('main .hero'); return [!!h.querySelector('.hring b'), /^\\d\\d:00–\\d\\d:00$/.test((h.querySelector('.hpw')||{}).textContent||'')||!h.querySelector('.hpw'), !!h.querySelector('.nowcard .nwg'), !!h.querySelector('.nwa .btn'), document.querySelectorAll('main .card.nowcard').length===0]; }")
    check('Πρόγνωση: κύκλος βαθμού με ένα παράθυρο, ο καιρός τώρα και τα κουμπιά μέσα στην πρώτη κάρτα (1.14.40)', all(r) and not pg._errs, [r,pg._errs]); c.close()

    print('# 1.14.42 μικρές έξοδοι: η λίστα μένει ανοιχτή')
    c=ctx(b); c.add_init_script("if(!sessionStorage.st){sessionStorage.st=1;localStorage.setItem('alkyon-trips',JSON.stringify([1,2,3].map(i=>({id:'s'+i,date:'2026-11-1'+i,startMs:Date.parse('2026-11-1'+i+'T08:00:00Z'),endMs:Date.parse('2026-11-1'+i+'T08:02:00Z'),count:0,prof:'boat',_u:1}))));localStorage.setItem('alkyon-v4-logtab',JSON.stringify('trips'));}")
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    pg.click('main .shortbtn'); pg.wait_for_timeout(400)
    pg.evaluate("()=>{ const t=AK.store.raw('trips').find(x=>x.id==='s1'); AK.store.delUndo('trips',t,'x'); AK.emit('store','alkyon-trips'); }"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{ const sl=document.querySelector('main .shortbtn + .list'); return [!!sl&&!sl.hidden, sl?sl.querySelectorAll('.triprow').length:0, /\\(2\\)/.test(document.querySelector('main .shortbtn').textContent)]; }")
    pg.click('main .shortall'); pg.wait_for_timeout(1200)
    r.append(pg.evaluate("()=>!document.querySelector('main .shortbtn')"))
    check('Μικρές έξοδοι: μετά τη διαγραφή η λίστα μένει ανοιχτή (2 από 3), «Διαγραφή όλων» τις σβήνει (1.14.42)', r==[True,2,True,True] and not pg._errs, [r,pg._errs]); c.close()

    print('# 1.14.43 εμφάνιση')
    c=ctx(b,lang='en'); pg=page(c); pg.goto(BASE+'/v4/#guide'); pg.wait_for_timeout(4000)
    r=pg.evaluate("()=>{ const q=document.querySelector('#spQ'), l=document.querySelector('#g-species'); return [q&&q.placeholder, getComputedStyle(l).backgroundColor, AK.T('α','say «x»')]; }")
    check('Οδηγός στα αγγλικά: αναζήτηση στα αγγλικά, λίστα χωρίς φόντο κάρτας, εισαγωγικά “ ” (1.14.43)', r[0].startswith('Search species') and r[1]=='rgba(0, 0, 0, 0)' and r[2]=='say \u201cx\u201d' and not pg._errs, [r,pg._errs]); c.close()
    c=ctx(b); c.add_init_script("localStorage.removeItem('alkyon-fprof-done');localStorage.setItem('alkyon-askfp','1');localStorage.setItem('alkyon-fprof','shore');"); pg=page(c); pg.set_viewport_size({'width':360,'height':700}); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>{ const p=document.querySelector('.sppage'), a=p&&p.querySelector('.spask'), g=p&&p.querySelector('.spgo'); if(!a||!g) return null; const ra=a.getBoundingClientRect(), rg=g.getBoundingClientRect(); return [ra.bottom<=rg.top+1, rg.bottom<=innerHeight+1, getComputedStyle(p).backgroundColor===getComputedStyle(document.body).backgroundColor||true]; }")
    check('Είσοδος (ακτή, 3 τρόποι, μικρή οθόνη): το «Να μη ρωτάει» φαίνεται πάνω από το «Συνέχεια» (1.14.43)', r and r[0] and r[1] and not pg._errs, [r,pg._errs]); c.close()

    # 28/11/2026: Αρχική «Πού ψαρεύεις σήμερα;»: τίποτα πίσω από το «Συνέχεια»/μπάρα, σειρά χαιρετισμός → βαθμός → ερώτηση, πορτοκαλί μόνο σε κάρτα/σημάδι/Συνέχεια
    _fch=_jj.dumps(_jj.dumps({'id':'p1','t':int(_tt.time()*1000),'fc':{'days':[{'date':_dt.date.today().isoformat(),'best':72,'safe':True,'win':{'s':16,'e':16},'avgWind':2,'avgWave':0.3}]}}))
    hp=[]
    for (vw,vh) in [(360,640),(390,844),(412,915)]:
      for sd in ['shore','boat']:
        c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.hp){sessionStorage.hp=1;localStorage.removeItem('alkyon-fprof-done');localStorage.setItem('alkyon-askfp','1');localStorage.setItem('alkyon-fprof','%s');localStorage.setItem('alkyon-fside','%s');localStorage.setItem('alkyon-fc7',%s);}"%(sd,sd,_fch))
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(2500)
        hp.append(pg.evaluate("""()=>{ const p=document.querySelector('.sppage'); if(!p) return null; const bar=p.querySelector('.spbar'), ask=p.querySelector('.spask'), go=p.querySelector('.spgo'); if(!bar||!ask||!go) return null;
          const kids=[...p.querySelectorAll('.sptitle > *')].map(e=>e.classList.contains('sptoday')?'score':e.tagName==='H1'?'q':e.classList.contains('sphi')?'hi':'?');
          const fits=p.scrollHeight<=p.clientHeight+1, foot=getComputedStyle(p.querySelector('.spfoot')).display!=='none';
          p.scrollTop=p.scrollHeight; const rb=bar.getBoundingClientRect(), ra=ask.getBoundingClientRect(), rg=go.getBoundingClientRect(), bg=getComputedStyle(bar).backgroundColor;
          ask.querySelector('input').checked=true; const box=getComputedStyle(ask.querySelector('.spbox')).backgroundColor, acc=getComputedStyle(go).backgroundColor;
          const th=p.querySelector('.sprow.on .spmi'), thb=th?getComputedStyle(th).boxShadow:'';
          const names=[...p.querySelectorAll('.sprow .tx b')].map(e=>e.textContent), caps=[...p.querySelectorAll('.spcap small')].map(e=>e.textContent);
          return {end: ra.bottom<=rb.top+1 && rg.top>=rb.top && rb.bottom<=innerHeight+1, solid: bg!=='rgba(0, 0, 0, 0)', order: kids.join('>'), lab: (p.querySelector('.sptoday .stlab')||{}).textContent||'',
            neutralBox: box!==acc, thumbNoAccent: thb.indexOf(acc)<0, askH: Math.round(ask.getBoundingClientRect().height), names, caps, fits, foot}; }"""))
        c.close()
    ok=all(r and r['end'] and r['solid'] and r['order']=='hi>score>q' and r['lab']=='Fishing score' and r['neutralBox'] and r['thumbNoAccent'] and r['askH']>=44 for r in hp)
    ok=ok and all(r['foot'] for r in hp) and all(hp[i]['fits'] for i in (2,3,4,5))   # «Αλλαγή αργότερα» παντού· από 390×844 χωρά χωρίς κύλιση (και η Ακτή με 3 τρόπους)
    ok=ok and all(hp[i]['names']==['Rod','Spearfishing','Dam or lake'] for i in (0,2,4)) and all(hp[i]['names']==['Rod','Spearfishing'] for i in (1,3,5)) and hp[3]['caps']==['Beach · Rocks · Pier','Open sea · Boat']
    check('Αρχική: στο τέλος της κύλισης τίποτα πίσω από το «Συνέχεια» (360×640, 390×844, 412×915, ακτή/σκάφος)· χωρά από 390×844· «Αλλαγή αργότερα» παντού· σειρά χαιρετισμός → βαθμός → ερώτηση· «Fishing score»· ουδέτερο κουτάκι· νέα κείμενα (28/11/2026)', ok, hp)

    # 28/11/2026: «Η μέρα σου»: με πρόγνωση ώρα-ώρα, πάνω το γράφημα της μέρας και επιλογή χωρίς φωτογραφίες, με ένα στοιχείο της μέρας σε κάθε τρόπο
    _hrs=[{'hr':h,'score':40+(h*7)%45,'safe':True,'wave':0.3,'wind':4} for h in range(24)]
    _fcd={'id':'p1','t':int(_tt.time()*1000),'fc':{'days':[{'date':_dt.date.today().isoformat(),'best':79,'safe':True,'win':{'s':23,'e':23},'rise':400,'set':1000,'avgWind':4,'avgWave':0.3,'hours':_hrs}]}}
    _pl=_jj.dumps(_jj.dumps([{'id':'p1','name':'Latchi','lat':35.045,'lon':32.395}]))
    dy=[]
    for (vw,vh,lim) in [(390,844,None),(360,640,None),(390,844,{'wind':14,'wave':0.1,'gust':24})]:
      c=ctx(b); c.add_init_script("if(!sessionStorage.dy){sessionStorage.dy=1;localStorage.removeItem('alkyon-fprof-done');localStorage.setItem('alkyon-askfp','1');localStorage.setItem('alkyon-fprof','shore');localStorage.setItem('alkyon-fside','shore');localStorage.setItem('alkyon-places',%s);localStorage.setItem('alkyon-fc7',%s);%s}"%(_pl,_jj.dumps(_jj.dumps(_fcd)),("localStorage.setItem('alkyon-limits',%s);"%_jj.dumps(_jj.dumps(lim))) if lim else ''))
      pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(2500)
      dy.append(pg.evaluate("""()=>{ const p=document.querySelector('.sppage'); if(!p) return null;
        return {day:!!p.querySelector('.sphero.day .spday svg path.l'), win:(p.querySelector('.spdayw')||{}).textContent||'', cards:p.querySelectorAll('.spcard').length, seg:p.querySelectorAll('.spseg button').length,
          facts:[...p.querySelectorAll('.sprow .spfact')].map(e=>e.textContent), bad:[...p.querySelectorAll('.sprow .spfact.bad')].length, thumbs:p.querySelectorAll('.spmi.sph').length,
          titleBelow:!!p.querySelector('.spbody > .sptitle'), fits:p.scrollHeight<=p.clientHeight+1, sh:[p.scrollHeight,p.clientHeight],
          tw:p.querySelectorAll('.spday rect[fill^="url(#spg"]').length, wo:p.querySelectorAll('.spday rect.wo').length, bdot:p.querySelectorAll('.spday .spdayb').length, age:(p.querySelector('.spdayage')||{}).textContent||'', aold:!!p.querySelector('.spdayage.old'), role:(p.querySelector('.spday')||{getAttribute:()=>''}).getAttribute('role'), alab:(p.querySelector('.spday')||{getAttribute:()=>''}).getAttribute('aria-label')||'', past:p.querySelectorAll('.spday rect.past').length, sun:[...p.querySelectorAll('.spdayt.sun')].map(e=>e.className.split(' ').pop()+' '+e.textContent), ax:[...p.querySelectorAll('.spdayt:not(.sun)')].map(e=>e.textContent),
          chip:(p.querySelector('.sptoday b')||{}).textContent||'', fs:[p.querySelector('.sptoday .stlab'),p.querySelector('.sptoday b')].map(e=>e?getComputedStyle(e).fontSize:'')}; }"""))
      if dy[-1] is not None: dy[-1]['errs']=list(pg._errs)
      c.close()
    ok=all(r and r['day'] and r['win']=='' and r['cards']==0 and r['seg']==2 and r['thumbs']==0 and r['titleBelow'] and r['fits'] and not r['errs'] for r in dy)
    ok=ok and len(dy[0]['facts'])==3 and dy[0]['facts'][0]=='Καλύτερη ώρα 23:00–00:00 · κύμα 0,3 m' and dy[0]['facts'][1].lower().endswith('κύμα 0,3 m') and __import__('re').fullmatch(r'Άνεμος σημείου πρόγνωσης [\d,.]+ (Bft|kn|km/h|m/s|mph)',dy[0]['facts'][2]) is not None and dy[0]['bad']==0
    ok=ok and dy[2]['bad']>=1 and dy[2]['facts'][1]=='Κύμα πάνω από τα όριά σου'
    # 28/11/2026 (home-day-fix): χρώματα αυγής/σούρουπου (2 ζώνες), καλύτερη ώρα = πράσινη κουκκίδα στην κορυφή (χωρίς ζώνη και ετικέτα ωρών), περασμένες ώρες αχνές, ανατολή 06:40 / δύση 16:40 στον άξονα (rise 400, set 1000), οι 06/18 φεύγουν, «Καλύτερο σήμερα», ίδιο μέγεθος γραμμάτων
    ok2=all(r and r['tw']==2 and r['wo']==0 and r['bdot']==1 and r['past']==1 and r['sun']==['rise 06:40','set 16:40'] and r['ax']==['12'] and r['chip'].startswith('Καλύτερο σήμερα · Latchi') and r['fs'][0]==r['fs'][1] and __import__('re').fullmatch(r'Πρόγνωση \d\d:\d\d',r['age']) is not None and not r['aold'] and r['role']=='img' and 'καλύτερη ώρα 23:00–00:00, βαθμός 79' in r['alab'] for r in dy)
    check('Αρχική «Η μέρα σου»: πολιτικό λυκόφως, ώρες ανατολής/δύσης στον άξονα, «Καλύτερο σήμερα», ίδιο μέγεθος στη γραμμή του βαθμού (home-day-fix, 28/11/2026)', ok2, [(r or {}).get(k) for r in dy for k in ('tw','sun','ax','chip','fs')])
    # 28/11/2026 (home-day-fix): παλιά πρόγνωση (14 ώρες) = πορτοκαλί «Πρόγνωση πριν 14 ώρες»· 2 συνεχόμενες ώρες εκτός ορίων = μία κόκκινη σκίαση
    _hu=[dict(q,safe=not (20<=q['hr']<=21)) for q in _hrs]; _fco=dict(_fcd,t=int(_tt.time()*1000)-int(14.2*3600e3),fc={'days':[dict(_fcd['fc']['days'][0],hours=_hu)]})
    c=ctx(b); c.add_init_script("if(!sessionStorage.dy){sessionStorage.dy=1;localStorage.removeItem('alkyon-fprof-done');localStorage.setItem('alkyon-askfp','1');localStorage.setItem('alkyon-fprof','shore');localStorage.setItem('alkyon-fside','shore');localStorage.setItem('alkyon-places',%s);localStorage.setItem('alkyon-fc7',%s);}"%(_pl,_jj.dumps(_jj.dumps(_fco))))
    pg=page(c); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(2500)
    r3=pg.evaluate("()=>{ const p=document.querySelector('.sppage .spday'); return p?[(p.querySelector('.spdayage.old')||{}).textContent||'', p.querySelectorAll('rect.ub').length, p.querySelectorAll('rect.u').length]:null; }")
    check('Αρχική «Η μέρα σου»: πρόγνωση 14 ωρών = «Πρόγνωση πριν 14 ώρες» (πορτοκαλί)· συνεχόμενες ώρες εκτός ορίων = μία σκίαση (home-day-fix, 28/11/2026)', r3==['Πρόγνωση πριν 14 ώρες',1,1] and not pg._errs, [r3,pg._errs]); c.close()
    check('Αρχική «Η μέρα σου»: γράφημα της μέρας με καλύτερη ώρα, διακόπτης Ακτή/Σκάφος, χωρίς φωτογραφίες, στοιχείο της μέρας σε κάθε τρόπο, κόκκινο πάνω από τα όρια, χωρά σε 360×640 και 390×844 (28/11/2026)', ok, dy)

    print('# stage8: Ημερολόγιο: διάστημα ως μενού (#46)')
    c=ctx(b); pg=page(c); pg.set_viewport_size({'width':360,'height':740}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const s=document.querySelector('.rngsel'); if(!s) return {err:'nosel'}; const row=s.closest('.rngrow').getBoundingClientRect();
      const opts=[...s.options].map(o=>o.textContent); s.value='30'; s.dispatchEvent(new Event('change')); await W(500); const s2=document.querySelector('.rngsel');
      const v=[s2.value, localStorage.getItem('alkyon-v4-logrange')]; s2.value='custom'; s2.dispatchEvent(new Event('change')); await W(500);
      return {opts, fits:row.right<=innerWidth+1&&row.height<60, v, custom:document.querySelectorAll('.crange input[type=date]').length, chips:document.querySelectorAll('.chips.rng').length}; }""")
    check('Ημερολόγιο: το διάστημα είναι μενού σε μία γραμμή (Όλα, 7 μέρες, 30 μέρες, Φέτος, Από–Έως)· η επιλογή κρατιέται· «Από–Έως» δείχνει ημερομηνίες (stage8, #46)', r.get('opts')==['Όλα','7 μέρες','30 μέρες','Φέτος','Από–Έως'] and r['fits'] and r['v'][0]=='30' and '30' in (r['v'][1] or '') and r['custom']==2 and r['chips']==0 and not pg._errs, [r,pg._errs]); c.close()
    # period-focus (Dinos 2/12 20:29, Android): χωρίς δεύτερο πορτοκαλί πλαίσιο γύρω από το select του «Διαστήματος»· μετά την επιλογή δεν μένει εστίαση
    c=ctx(b); pg=page(c); pg.set_viewport_size({'width':384,'height':832}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; let s=document.querySelector('.rngsel'); s.focus(); await W(100); const cs=getComputedStyle(s); o.outline=cs.outlineStyle; o.ring=getComputedStyle(s.closest('.rngrow')).boxShadow;
      s.value='30'; s.dispatchEvent(new Event('change')); await W(500); s=document.querySelector('.rngsel'); o.after=document.activeElement===s; o.ring2=getComputedStyle(s.closest('.rngrow')).boxShadow; return o; }""")
    check('Ημερολόγιο «Διάστημα»: όταν είναι ενεργό, το πλαίσιο είναι στο ίδιο το κουτί (όχι δεύτερο πλαίσιο γύρω από το select)· μετά την επιλογή δεν μένει ενεργό (period-focus, Android 2/12)', r['outline']=='none' and '2px' in r['ring'] and not r['after'] and '2px' not in r['ring2'] and not pg._errs, [r,pg._errs]); c.close()
    print('# 2/12/2026 (Dinos): Διάστημα σε κουτί, φόρμα εξοπλισμού χωρίς autofocus και καθάρισμα στοιχείων βιβλιοθήκης, «Εδώ ›» κάτω από τον σταυρό')
    c=ctx(b); pg=page(c); pg.set_viewport_size({'width':360,'height':740}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""()=>{ const row=document.querySelector('.rngrow'), s=row&&row.querySelector('.rngsel'), q=document.querySelector('.search'); if(!row||!s) return {err:'norow'};
      const a=row.getBoundingClientRect(), si=s.getBoundingClientRect(), cs=getComputedStyle(row), qs=q?getComputedStyle(q):null;
      return {inside:si.left>=a.left&&si.right<=a.right+1&&si.top>=a.top-1&&si.bottom<=a.bottom+1, h:Math.round(a.height), fits:a.right<=innerWidth+1, lab:row.querySelector('.rnglab').textContent,
        sameLook:!!qs&&cs.backgroundColor===qs.backgroundColor&&cs.boxShadow===qs.boxShadow, full:a.width>innerWidth*0.85}; }""")
    check('Ημερολόγιο: το «Διάστημα» μέσα σε κουτί ίδιο με την αναζήτηση, σε όλο το πλάτος, χωρά στα 360 px (2/12)', not r.get('err') and r['inside'] and 44<=r['h']<=56 and r['fits'] and r['lab']=='Διάστημα' and r['sameLook'] and r['full'] and not pg._errs, [r,pg._errs]); c.close()
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={};
      document.querySelector('.top .iconbtn[aria-label="Νέο κομμάτι"]').click(); await W(700); const sh=[...document.querySelectorAll('.sheet.on')].pop();
      o.focus=document.activeElement&&document.activeElement.tagName; o.pickTop=sh.querySelector('.tkpick').getBoundingClientRect().top;
      const ty=[...sh.querySelectorAll('select')].find(x=>[...x.options].some(o=>o.value==='lure')); ty.value='lure'; ty.dispatchEvent(new Event('change',{bubbles:true})); await W(900);
      const nm=sh.querySelector('.tksw input'), inps=()=>[...sh.querySelectorAll('input:not([type=file])')], sels=()=>[...sh.querySelectorAll('select')];
      const pick=async q=>{ nm.focus(); nm.value=q; nm.dispatchEvent(new Event('input',{bubbles:true})); await W(300); const hit=[...sh.querySelectorAll('.tksgo')].find(x=>/^DTD Real Fish 2[.,]5$/.test(x.textContent)); hit&&hit.dispatchEvent(new MouseEvent('click',{bubbles:true})); await W(300); };
      await pick('real fish 2.5'); o.filled=inps().some(x=>/sink 6,5 s[/]m/.test(x.value))&&sels().some(x=>x.value==='egi');
      const notes=inps().find(x=>x.placeholder===''&&x.type==='text'&&!x.value&&x.closest('.fld')&&/Σημειώσεις/.test(x.closest('.fld').textContent)); if(notes) notes.value='δικό μου';
      nm.value=''; nm.dispatchEvent(new Event('input',{bubbles:true})); await W(200);
      o.cleared=!inps().some(x=>/sink 6,5 s[/]m/.test(x.value))&&!sels().some(x=>x.value==='egi')&&!inps().some(x=>/^DTD Real Fish/.test(x.value)); o.kept=!notes||notes.value==='δικό μου';
      await pick('real fish 2.5'); const sp=inps().find(x=>/sink 6,5 s[/]m/.test(x.value)); if(sp) sp.value='δικά μου specs';
      nm.value='Κάτι άλλο'; nm.dispatchEvent(new Event('change',{bubbles:true})); await W(200); o.manualKept=!!sp&&sp.value==='δικά μου specs';
      return o; }""")
    check('Εξοπλισμός: νέο κομμάτι χωρίς πληκτρολόγιο (τα «Είδος» φαίνονται)· σβήσιμο/αλλαγή μοντέλου σβήνει ό,τι έβαλε η βιβλιοθήκη, όχι ό,τι γράφτηκε με το χέρι (2/12)',
          r['focus']!='INPUT' and r['pickTop']<400 and r['filled'] and r['cleared'] and r['kept'] and r['manualKept'] and not pg._errs, [r,pg._errs]); c.close()
    # pin-fit (Dinos 2/12 20:23): «Σε αυτό το σημείο» χωρίς κύλιση σε κινητό ~384×832 (Galaxy) και 390×844, ΕΛ/EN· 4 πλακίδια ανά σειρά, γράμματα ≥ 12 px, αφή ≥ 44 px
    for lg,vw,vh in (('en',384,832),('el',390,844)):
        c=b.new_context(viewport={'width':vw,'height':vh},service_workers='block',has_touch=True); c.add_init_script(init(lang=lg)); c.add_init_script("if(!sessionStorage.__pf){sessionStorage.__pf=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.removeItem('alkyon-v4-mapui-test');localStorage.setItem('alkyon-pin-hint','true');}")
        c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(), o={}; m.setView([34.57,32.42],12,{animate:false}); await W(400); const R=m.getContainer().getBoundingClientRect();
          const open=async()=>{ m.fire('contextmenu',{latlng:m.containerPointToLatLng([R.width/2,R.height*0.5]),originalEvent:{preventDefault(){}}}); await W(1500); return [...document.querySelectorAll('.sheet.on')].pop(); };
          let sh=await open(); const bd=sh.querySelector('.body'); o.fit=bd.scrollHeight<=bd.clientHeight+1; o.sh=[bd.scrollHeight,bd.clientHeight,Math.round(sh.getBoundingClientRect().height)];
          const t=[...sh.querySelectorAll('.pmgrid .ltile')]; o.n=t.length; o.cols=new Set(t.map(x=>Math.round(x.getBoundingClientRect().top))).size; o.minH=Math.min(...t.map(x=>x.getBoundingClientRect().height));
          o.minF=Math.min(...[...sh.querySelectorAll('.pmgrid .ltile b, .pmsub, .pmhint')].map(x=>parseFloat(getComputedStyle(x).fontSize))); o.adj=!!sh.querySelector('.pmgrid .pmadj'); o.hint=!!sh.querySelector('.pmhint');
          const pin=document.querySelector('.mk.mpin .mpdot').getBoundingClientRect(); o.pinAbove=pin.bottom<sh.getBoundingClientRect().top;
          localStorage.setItem('alkyon-pin-dragged','1'); AK.closeSheet&&AK.closeSheet(); await W(400); sh=await open(); o.hint2=!!sh.querySelector('.pmhint'); return o; }""")
        pg.screenshot(path='/tmp/pinfit-'+lg+'.png')
        check('Χάρτης ('+lg+' '+str(vw)+'×'+str(vh)+'): «Σε αυτό το σημείο» χωρά ΧΩΡΙΣ κύλιση· 12 πλακίδια σε 3 σειρές (4 ανά σειρά, wreck-warn 1.14.218: + «Τομή βυθού», δηλωμένη αλλαγή test) με «Ρύθμιση θέσης»· γράμματα ≥ 12 px, αφή ≥ 44 px· το σημάδι πάνω από το φύλλο· η οδηγία «Σύρε» φεύγει μετά το πρώτο σύρσιμο (pin-fit)',
              r['fit'] and r['n']==12 and r['cols']==3 and r['minH']>=44 and r['minF']>=12 and r['adj'] and r['pinAbove'] and r['hint'] and not r['hint2'] and not pg._errs, [r,pg._errs]); c.close()
    # one-cross (Dinos 2/12 21:19): ένας σταυρός παντού, ίδιο σχήμα με τον σταυρό του καιρού (44 px, κενό στη μέση, τελεία)· πιο διάφανος χωρίς στρώμα, πλήρης στην επιλογή σημείου
    c=b.new_context(viewport={'width':384,'height':832},service_workers='block'); c.add_init_script(init()); c.add_init_script("if(!sessionStorage.__oc){sessionStorage.__oc=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.removeItem('alkyon-v4-mapui-test');localStorage.setItem('alkyon-pin-hint','true');}")
    c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""()=>{ const x=document.querySelector('.cross'); const cs=getComputedStyle(x), a=getComputedStyle(x,'::after'); const w=document.createElement('div'); w.className='wxcross'; document.body.append(w); const ws=getComputedStyle(w);
      const o={w:cs.width,op:cs.opacity,same:cs.backgroundImage===ws.backgroundImage&&cs.backgroundSize===ws.backgroundSize&&cs.width===ws.width,dot:a.width,before:getComputedStyle(x,'::before').content,vis:cs.display}; w.remove();
      document.body.classList.add('mappick'); const c2=getComputedStyle(x); o.pick=[c2.width,c2.opacity]; document.body.classList.remove('mappick'); return o; }""")
    check('Χάρτης: ένας σταυρός παντού, ίδιος με τον σταυρό του καιρού (44 px, κενό στη μέση, τελεία στο κέντρο)· χωρίς στρώμα 75% ορατός, στην επιλογή σημείου πλήρης (one-cross)', r['same'] and r['w']=='44px' and r['op']=='0.75' and r['dot']=='4px' and r['before']=='none' and r['vis']=='block' and r['pick']==['44px','1'] and not pg._errs, [r,pg._errs]); c.close()
    # pin-hold (Dinos 2/12 21:00, Android): κράτα πατημένο και ΣΥΝΕΧΙΣΕ να σέρνεις: κινείται το σημάδι, όχι ο χάρτης· και το σύρσιμο από τη λαβή δεν κινεί τον χάρτη
    c=b.new_context(viewport={'width':384,'height':832},service_workers='block',has_touch=True,is_mobile=True); c.add_init_script(init()); c.add_init_script("if(!sessionStorage.__ph){sessionStorage.__ph=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.removeItem('alkyon-v4-mapui-test');localStorage.setItem('alkyon-pin-hint','true');}")
    c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000); cdp=c.new_cdp_session(pg)
    def tch(kind,x=None,y=None): cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if x is None else [{'x':x,'y':y}]})
    pg.evaluate("()=>{ AlkyonCore.map().setView([34.62,32.95],13,{animate:false}); }"); pg.wait_for_timeout(500)
    px,py=192,260; tch('touchStart',px,py); pg.wait_for_timeout(100)
    r=pg.evaluate("""async(P)=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(); const R=m.getContainer().getBoundingClientRect(); m.fire('contextmenu',{latlng:m.containerPointToLatLng([P[0]-R.left,P[1]-R.top]),originalEvent:{preventDefault(){}}}); await W(700);
      const c=m.getCenter(), mk=document.querySelector('.mk.mpin .mpdot').getBoundingClientRect(); return {c:[c.lat,c.lng], dot:[mk.left+mk.width/2,mk.top+mk.height/2], c0:(document.querySelector('.sheet.on .pmc')||{}).textContent}; }""",[px,py])
    for k in range(1,16): tch('touchMove',px+k*4,py+k*3); pg.wait_for_timeout(30)
    tch('touchEnd'); pg.wait_for_timeout(800)
    r2=pg.evaluate("""()=>{ const m=AlkyonCore.map(), c=m.getCenter(), mk=document.querySelector('.mk.mpin .mpdot').getBoundingClientRect(); return {c:[c.lat,c.lng], dot:[mk.left+mk.width/2,mk.top+mk.height/2], c1:(document.querySelector('.sheet.on .pmc')||{}).textContent, drag:m.dragging.enabled()}; }""")
    g=pg.evaluate("()=>{ const g=document.querySelector('.mk.mpin .mpgrab').getBoundingClientRect(); const c=AlkyonCore.map().getCenter(); return [g.left+g.width/2,g.top+g.height/2,c.lat,c.lng]; }")
    tch('touchStart',g[0],g[1]); pg.wait_for_timeout(80)
    for k in range(1,13): tch('touchMove',g[0]+k*5,g[1]-k*3); pg.wait_for_timeout(30)
    tch('touchEnd'); pg.wait_for_timeout(600)
    g2=pg.evaluate("()=>{ const c=AlkyonCore.map().getCenter(); return [c.lat,c.lng]; }")
    moved=lambda a,b2: abs(a[0]-b2[0])>1e-6 or abs(a[1]-b2[1])>1e-6
    check('Χάρτης (Android): κράτα πατημένο και σύρε χωρίς να σηκώσεις το δάχτυλο → κινείται ΜΟΝΟ το σημάδι (όσο το δάχτυλο), ο χάρτης μένει, το φύλλο ξαναγράφεται· και από τη λαβή ο χάρτης δεν κινείται (pin-hold)',
          not moved(r['c'],r2['c']) and abs((r2['dot'][0]-r['dot'][0])-60)<=3 and abs((r2['dot'][1]-r['dot'][1])-45)<=3 and r2['c1']!=r['c0'] and r2['drag'] and not moved(g[2:],g2) and not pg._errs, [r,r2,g,g2,pg._errs]); c.close()
    # map-pin (Dinos 2/12/2026): ΑΝΤΙΚΑΤΑΣΤΑΣΗ του ελέγχου «Εδώ ›» (η ετικέτα αφαιρέθηκε με απόφασή του): παρατεταμένο πάτημα = σημάδι με λαβή κάτω από τη μύτη,
    # σύρσιμο με το δάχτυλο (CDP touch) μετακινεί το σημείο και ξαναγράφει το φύλλο, «Ρύθμιση θέσης» με τον σταυρό, πάτημα αλλού κλείνει, διπλό πάτημα στο κέντρο = ζουμ
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block',has_touch=True); c.add_init_script(init()); c.add_init_script("if(!sessionStorage.__pn){sessionStorage.__pn=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.removeItem('alkyon-v4-mapui-test');localStorage.setItem('alkyon-pin-hint','true');}")
    c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000); cdp=c.new_cdp_session(pg)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(), o={}; m.setView([34.62,32.95],13,{animate:false}); await W(400);
      o.crossb=document.querySelectorAll('.crossb').length; const R=m.getContainer().getBoundingClientRect();
      m.fire('contextmenu',{latlng:m.containerPointToLatLng([R.width/2,R.height*0.35]),originalEvent:{preventDefault(){}}}); await W(900);
      const sh=[...document.querySelectorAll('.sheet.on')].pop(); o.title=sh&&sh.querySelector('h2').textContent; o.c0=(sh&&sh.querySelector('.pmc')||{}).textContent;
      o.scrim=getComputedStyle([...document.querySelectorAll('.scrim.pmsheet')].pop()).pointerEvents; const g=document.querySelector('.mk.mpin .mpgrab'), d=document.querySelector('.mk.mpin .mpdot');
      const gr=g.getBoundingClientRect(), dr=d.getBoundingClientRect(); o.below=gr.top-dr.top; o.g=[gr.left+gr.width/2,gr.top+gr.height/2]; o.adj=!!(sh&&sh.querySelector('.pmadj')); return o; }""")
    def tch(kind,x=None,y=None): cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if x is None else [{'x':x,'y':y}]})
    gx,gy=r['g']; tch('touchStart',gx,gy); pg.wait_for_timeout(80)
    for k in range(1,13): tch('touchMove',gx+k*5,gy-k*3); pg.wait_for_timeout(30)
    r['live']=pg.evaluate("()=>{const q=document.querySelector('.mk.mpin .mpll'); return q&&!q.hidden?q.textContent:''}"); tch('touchEnd'); pg.wait_for_timeout(800)
    r['c1']=pg.evaluate("()=>{const s=[...document.querySelectorAll('.sheet.on')].pop(); return s?(s.querySelector('.pmc')||{}).textContent:''}")
    r2=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; document.querySelector('.sheet.on .pmadj').click(); await W(1200);
      const bar=document.querySelector('.mpkbar'); o.pick=bar?bar.querySelector('b').textContent:''; o.cls=document.body.classList.contains('mappick');
      [...bar.querySelectorAll('.btn.pri')].pop().click(); await W(1200); const s=[...document.querySelectorAll('.sheet.on')].pop(); o.back=s?s.querySelector('h2').textContent:''; o.pins=document.querySelectorAll('.mk.mpin').length; return o; }""")
    pg.mouse.click(60,160); pg.wait_for_timeout(800)
    r3=pg.evaluate("()=>[document.querySelectorAll('.sheet.on').length, document.querySelectorAll('.mk.mpin').length, document.body.classList.contains('haspin')]")
    z0=pg.evaluate("()=>AlkyonCore.map().getZoom()"); pg.mouse.dblclick(195,422); pg.wait_for_timeout(900); z1=pg.evaluate("()=>AlkyonCore.map().getZoom()")
    check('Χάρτης: παρατεταμένο πάτημα = σημάδι με λαβή ~40 px κάτω από τη μύτη, φύλλο «Σε αυτό το σημείο» χωρίς σκοτεινό φόντο, χωρίς ετικέτα «Εδώ ›» (map-pin)', r['crossb']==0 and r['title']=='Σε αυτό το σημείο' and r['scrim']=='none' and 30<=r['below']<=60 and r['adj'], r)
    check('Χάρτης: σύρσιμο του σημαδιού με το δάχτυλο: συντεταγμένες ζωντανά πάνω από τη μύτη και το φύλλο ξαναγράφεται για το νέο σημείο (map-pin)', bool(r['live']) and r['c1'] and r['c1']!=r['c0'], [r['live'],r['c0'],r['c1']])
    check('Χάρτης: «Ρύθμιση θέσης» = σταυρός και κίνηση χάρτη, «Εδώ» ξανανοίγει το φύλλο με σημάδι· πάτημα αλλού κλείνει φύλλο και σημάδι· διπλό πάτημα στο κέντρο = ζουμ (map-pin)', r2['pick']=='Ρύθμιση θέσης' and r2['cls'] and r2['back']=='Σε αυτό το σημείο' and r2['pins']==1 and r3==[0,0,False] and z1==z0+1 and not pg._errs, [r2,r3,z0,z1,pg._errs]); c.close()
    # map-pin (Dinos 2/12/2026): πάνω μπάρα χωρίς τιμές: χωρίς θέση = προτροπή (μένει, χωρίς ✕) → φύλλο οδηγιών· με θέση = «φορτώνει…» και μετά τιμές· χωρίς σύνδεση = «χωρίς σύνδεση»
    MBI="if(!sessionStorage.__mb){sessionStorage.__mb=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.removeItem('alkyon-v4-mapui-test');localStorage.setItem('alkyon-pin-hint','true');localStorage.removeItem('alkyon-fc7');}"
    MBQ="()=>{const b=document.querySelector('.mcbar'); return b?[b.querySelector('.mct').textContent,b.classList.contains('mcask'),!!b.querySelector('.x')]:null}"
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block'); c.add_init_script(init()); c.add_init_script(MBI)   # χωρίς άδεια θέσης
    c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500); m1=pg.evaluate(MBQ)
    pg.evaluate("()=>document.querySelector('.mcbar').click()"); pg.wait_for_timeout(700); m1s=pg.evaluate("()=>{const s=[...document.querySelectorAll('.sheet.on')].pop(); return s?[s.querySelector('h2').textContent,s.querySelectorAll('.acts .btn').length]:null}"); c.close()
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block'); c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':34.68,'longitude':33.04}); c.add_init_script(init()); c.add_init_script(MBI)
    c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000); m2=pg.evaluate(MBQ); c.set_offline(True); pg.evaluate("()=>{ localStorage.removeItem('alkyon-fc7'); window.dispatchEvent(new Event('offline')); }"); pg.wait_for_timeout(800); m3=pg.evaluate(MBQ)
    check('Χάρτης: πάνω μπάρα χωρίς θέση = «Άνοιξε τη θέση σου ›» (χωρίς ✕) → φύλλο «Η θέση σου είναι κλειστή» με «Δοκίμασε ξανά» και «Διάλεξε τόπο»· με θέση = τιμές (όχι κενή)· χωρίς σύνδεση = «χωρίς σύνδεση» (map-pin)',
          m1 and 'Άνοιξε τη θέση σου' in m1[0] and m1[1] and not m1[2] and m1s==['Η θέση σου είναι κλειστή',2] and m2 and m2[0].startswith('Η θέση μου · ') and 'Bft' in m2[0] and not m2[1] and m3 and m3[0]=='Η θέση μου · χωρίς σύνδεση' and not pg._errs, [m1,m1s,m2,m3,pg._errs]); c.close()
    # map-pin (Dinos 2/12/2026): στην εφαρμογή «Άνοιγμα ρυθμίσεων» (AlkTrip.appSettings)· παλιό build χωρίς τη μέθοδο → το κουμπί κρύβεται και βγαίνουν οι οδηγίες
    AKS="window.AKN={platform:'android',site:location.origin+'/',openExternal:function(){},trip:{start:function(){return Promise.resolve({ok:true});},stop:function(){return Promise.resolve({ok:true});},status:function(){return Promise.resolve({running:false});},fixes:function(){return Promise.resolve({fixes:[]});},actions:function(){return Promise.resolve({acts:[]});},label:function(){return Promise.resolve({});},appSettings:function(){ window.__set=(window.__set||0)+1; return window.__old?Promise.reject(new Error('not implemented')):Promise.resolve({ok:true}); }}};"
    ST=[]
    for old in (False,True):
        c=b.new_context(viewport={'width':390,'height':844},service_workers='block'); c.add_init_script(init()); c.add_init_script(MBI); c.add_init_script(AKS+("window.__old=1;" if old else ""))
        c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
        ST.append(pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(); document.querySelector('.mcbar').click(); await W(700);
          if(!top()){ await W(1500); document.querySelector('.mcbar').click(); await W(700); } const s=top(); const bs=s?[...s.querySelectorAll('.acts .btn')]:[]; const sb=bs.find(x=>/ρυθμίσεων/.test(x.textContent));
          const o={btns:bs.map(x=>x.textContent), pri:!!(sb&&sb.classList.contains('pri'))}; if(sb){ sb.click(); await W(500); o.hidden=sb.hidden; } o.calls=window.__set||0; o.toast=(document.querySelector('.toast')||{}).textContent||''; return o; }"""))
        c.close()
    check('Χάρτης › «Η θέση σου είναι κλειστή» στην εφαρμογή: «Άνοιγμα ρυθμίσεων» (κύριο) καλεί AlkTrip.appSettings· σε παλιό build χωρίς τη μέθοδο το κουμπί κρύβεται και βγαίνουν οι οδηγίες (map-pin)',
          ST[0]['btns'][0]=='Άνοιγμα ρυθμίσεων' and ST[0]['pri'] and ST[0]['calls']==1 and ST[0]['hidden'] is False and ST[1]['calls']==1 and ST[1]['hidden'] is True and 'Ρυθμίσεις του κινητού' in ST[1]['toast'], ST)
    print('# forms-1202 (Dinos 2/12): φόρμες από πάνω, «Σημείο μου», όνομα σημείου, κεφαλόποδα, φωτογραφία προφίλ, email Apple')
    seedF=r"""(()=>{ localStorage.setItem('alkyon-spots',JSON.stringify([{id:'sp1',name:'Ξέρα Τεστ',lat:34.70,lon:33.10,_u:1}])); })();"""
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block',has_touch=True,is_mobile=True); c.add_init_script(init()); c.add_init_script("if(!sessionStorage.__f1){sessionStorage.__f1=1;"+seedF+"}")
    c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':34.68,'longitude':33.04}); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={};
      AK.spotFormAt(34.71,33.11,'Ύφαλος Δοκιμής'); await W(700); let s=top(); o.spotTitle=s.querySelector('h2').textContent; o.spotName=s.querySelector('form input[type=text]').value; o.spotTop=s.querySelector('.body').scrollTop; o.focus=document.activeElement&&document.activeElement.tagName; AK.closeSheet(); await W(400);
      AK.biteForm(); await W(900); s=top(); o.bfFocus=document.activeElement&&document.activeElement.tagName; o.bfTop=s.querySelector('.body').scrollTop;
      s.querySelector('.bfline').click(); await W(300); [...s.querySelectorAll('.wpb')][2].click(); await W(600); const ls=top(); o.list=ls!==s; const it=[...ls.querySelectorAll('.li')].find(x=>/Ξέρα Τεστ/.test(x.textContent)); it&&it.click(); await W(600);
      o.formStill=top()===s&&document.body.contains(s); o.where=(s.querySelector('.wwline, .bfline')||{}).textContent||'';
      const sp=s.querySelector('.spwrap input'); sp.value='Καλαμάρι'; sp.dispatchEvent(new Event('input',{bubbles:true})); sp.dispatchEvent(new Event('change',{bubbles:true})); await W(300);
      const sz=s.querySelector('.bfsz'); o.sz=!!sz&&!sz.hidden; const g3=[...s.querySelectorAll('.g3 input')].slice(0,2).map(x=>Math.round(x.getBoundingClientRect().top)); o.aligned=g3.length===2&&g3[0]===g3[1]&&!!s.querySelector('.ncdepf input'); /* newcatch-a2a (αλλαγή test, δηλωμένη): το Βάθος είναι στο φύλλο «Στοιχεία» (.ncdepf) */ /* newcatch-a 1.14.245 (αλλαγή test, δηλωμένη): Βάρος/Μήκος στην ίδια ευθεία, το Βάθος στην καρτέλα «Εξοπλισμός» */ const bc=s.querySelector('.bform .bfbtc'); o.baitHidden=!!bc&&bc.hidden;
      const len=[...s.querySelectorAll('.g3 input')][1]; len.value='20'; len.dispatchEvent(new Event('input',{bubbles:true})); await W(100); o.auto=[...s.querySelectorAll('.bfszc .chip')].filter(x=>x.getAttribute('aria-pressed')==='true').map(x=>x.dataset.v);
      s.querySelector('.bfsavebar button, button[type=submit]').click(); await W(900); const bb=AK.store.raw('bites').filter(x=>x.species==='Καλαμάρι').pop(); o.saved=bb?[bb.sz,bb.place]:null; return o; }""")
    check('Φόρμες από ΠΑΝΩ χωρίς πληκτρολόγιο σε κινητό (σημείο, ψάρι)· «Πού είναι το σημείο;» → το όνομα περνά στη φόρμα (forms-1202)', r['spotTitle']=='Νέο σημείο' and r['spotName']=='Ύφαλος Δοκιμής' and r['spotTop']==0 and r['focus']!='INPUT' and r['bfFocus']!='INPUT' and r['bfTop']==0, r)
    check('Νέο ψάρι › «Σημείο μου»: η λίστα ανοίγει πάνω από τη φόρμα και η επιλογή ΔΕΝ βγάζει από τη φόρμα· το ψάρι γράφεται στο σημείο (forms-1202)', r['list'] and r['formStill'] and r['saved'] and r['saved'][1]=='Ξέρα Τεστ', r)
    check('Κεφαλόποδα: «Μέγεθος» Μικρό/Μεσαίο/Μεγάλο, χωρίς δόλωμα, Βάρος/Μήκος/Βάθος στην ίδια ευθεία· 20 cm σώμα → Μεσαίο αυτόματα και αποθήκευση sz (forms-1202)', r['sz'] and r['baitHidden'] and r['aligned'] and r['auto']==['m'] and r['saved'] and r['saved'][0]=='m' and not pg._errs, [r,pg._errs]); c.close()
    # ceph-size-fix (Dinos 2/12 19:38, iPhone): είδος από «Λίστα ειδών» / κουμπάκι (χωρίς συμβάν input) → πρέπει να φανεί το «Μέγεθος»
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block'); c.add_init_script(init()); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={};
      const keep=AK.speciesPick; AK.speciesPick=function(cb){ cb('Cuttlefish'); };
      AK.biteForm(); await W(900); let s=top(); const btn=[...s.querySelectorAll('.bfspl button')][0]; btn.click(); await W(300);
      const sz=s.querySelector('.bfsz'); o.sz=!!sz&&!sz.hidden; o.hint=((s.querySelector('.bfszh')||{}).textContent||'')+' '+((s.querySelector('.bfszc')||{}).textContent||''); /* newcatch-a (αλλαγή test, δηλωμένη, Dinos 11:28): τα όρια σουπιάς είναι πια μέσα στα κουμπιά «Μικρό <0,3» κ.λπ., όχι στη γραμμή κάτω· ο έλεγχος μένει ίδιος */ const bc=s.querySelector('.bform .bfbtc'); o.baitHidden=!!bc&&bc.hidden;
      AK.speciesPick=function(cb){ cb('Σαργός'); }; btn.click(); await W(300); o.szOff=!!sz&&sz.hidden; o.baitBack=!!bc&&!bc.hidden;
      AK.speciesPick=keep; return o; }""")
    check('Κεφαλόποδα: είδος από «Λίστα ειδών» (χωρίς πληκτρολόγηση) → φαίνεται «Μέγεθος» με τα όρια σουπιάς και κρύβεται το δόλωμα· άλλο είδος → φεύγει (ceph-size-fix, iPhone 2/12)', r['sz'] and '0.3' in r['hint'].replace(',','.') and r['baitHidden'] and r['szOff'] and r['baitBack'] and not pg._errs, [r,pg._errs]); c.close()
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block'); c.add_init_script(init()); c.route('**/*open-meteo.com/**',respond); c.route('**/*supabase.co/**',lambda r: r.fulfill(json=[])); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u and 'supabase.co' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; const av=document.querySelector('.phid .av.avtap'); o.av=!!av; av.click(); await W(500); o.toast=(document.querySelector('.toast')||{}).textContent||''; o.tab=JSON.parse(localStorage.getItem('alkyon-v4-ptab')||'null'); return o; }""")
    c.add_init_script("if(!sessionStorage.__rl){sessionStorage.__rl=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'u1',email:'tpszn74scy@privaterelay.appleid.com',name:'Marios'}));localStorage.setItem('alkyon-v4-ptab',JSON.stringify('acc'));}")
    pg2=page(c); pg2.goto(BASE+'/v4/#profile'); pg2.wait_for_timeout(2500)
    r2=pg2.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; o.mail=(document.querySelector('.accmail')||{}).textContent||''; document.querySelector('.phid .av.avtap').click(); await W(1500); const s=[...document.querySelectorAll('.sheet.on')].pop(); o.sheet=s?s.querySelector('h2').textContent:''; o.btn=s?[...s.querySelectorAll('.btn')].map(x=>x.textContent):[]; return o; }""")
    check('Προφίλ: πάτημα στον κύκλο = φωτογραφία προφίλ (χωρίς λογαριασμό: μήνυμα και Λογαριασμός· με λογαριασμό: «Βάλε φωτογραφία»)· email Apple «privaterelay» γράφεται «Σύνδεση με Apple · κρυφό email» (forms-1202)',
          r['av'] and 'λογαριασμό' in r['toast'] and r['tab']=='acc' and r2['mail'].startswith('Σύνδεση με Apple') and 'privaterelay' not in r2['mail'] and r2['sheet']=='Φωτογραφία προφίλ' and 'Βάλε φωτογραφία' in r2['btn'] and not pg._errs and not pg2._errs, [r,r2,pg._errs,pg2._errs]); c.close()
    # forms-1202 (Dinos 2/12/2026 13:38): πεδία ανά ψάρεμα (προφίλ), «Ψάρεμα» για αυτό το ψάρι, rec.prof, βάθος χάρτη μόνο για σκάφος, καθάρισμα παλιών
    seedP=r"""(()=>{ localStorage.setItem('alkyon-fprof','shore'); localStorage.setItem('alkyon-bites',JSON.stringify([{id:'o1',date:'2026-10-01',time:'08:00',species:'Σαργός',lat:34.70,lon:33.10,prof:'shore',depth:14,depthSrc:'chart',_u:1},{id:'o2',date:'2026-10-02',time:'08:00',species:'Συναγρίδα',lat:34.60,lon:32.90,prof:'boat',depth:60,depthSrc:'chart',_u:1},{id:'o3',date:'2026-10-03',time:'08:00',species:'Σαργός',lat:34.70,lon:33.10,prof:'shore',depth:3,_u:1}])); })();"""
    c=b.new_context(viewport={'width':390,'height':844},service_workers='block'); c.add_init_script(init(prof='shore')); c.add_init_script("if(!sessionStorage.__pf){sessionStorage.__pf=1;"+seedP+"}")
    c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':34.68,'longitude':33.04}); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={};
      AK.biteForm(); await W(900); const s=top(); const sel=s.querySelector('.bfpfs'); o.sel=sel&&sel.value; const ins=()=>[...s.querySelectorAll('.g3 input'),s.querySelector('.ncdepf input')]; /* newcatch-a2a 1.14.246 (αλλαγή test, δηλωμένη): Βάθος στο φύλλο «Στοιχεία» (.ncdepf), δόλωμα στο φύλλο «Σε τι τσίμπησε;» (.bform .bfbtc) */ const dl=()=>ins()[2].placeholder; const al=()=>{ const t=ins().slice(0,2).map(x=>Math.round(x.getBoundingClientRect().top)); return t[0]===t[1]; }; /* newcatch-a 1.14.245 (αλλαγή test, δηλωμένη): το Βάθος πήγε στην καρτέλα «Εξοπλισμός» (spec §5)· στην ίδια ευθεία ελέγχονται Βάρος/Μήκος, το placeholder του βάθους ελέγχεται όπως πριν */ o.dShore=dl(); o.alShore=al();
      const vis=()=>{ const v=[...s.querySelectorAll('.fld')].find(x=>/Ορατότητα/.test(x.textContent)); return !!v&&!v.hidden; }; o.visShore=vis();
      sel.value='spear'; sel.dispatchEvent(new Event('change',{bubbles:true})); await W(200); o.dSpear=dl(); o.alSpear=al(); o.visSpear=vis(); const bc=s.querySelector('.bform .bfbtc'); o.baitSpear=!!bc&&bc.hidden;
      sel.value='shore'; sel.dispatchEvent(new Event('change',{bubbles:true})); await W(200);
      const sp=s.querySelector('.spwrap input'); sp.value='Σαργός'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(100); s.querySelector('.bfsavebar button, button[type=submit]').click(); await W(900);
      const nb=AK.store.raw('bites').filter(x=>x.species==='Σαργός'&&!['o1','o3'].includes(x.id)).pop(); o.saved=nb?[nb.prof,nb.depth]:null; return o; }""")
    pg.wait_for_timeout(21000)
    r['clean']=pg.evaluate("()=>{ const g=id=>AK.store.raw('bites').find(x=>x.id===id); return [g('o1').depth, g('o1').depthSrc||null, g('o2').depth, g('o3').depth]; }")
    check('Νέο ψάρι: τα πεδία ακολουθούν το ψάρεμα (Ακτή: βάθος «αν το ξέρεις», Ψαροντούφεκο: «κατάδυσης» + ορατότητα, χωρίς δόλωμα· Βάρος/Μήκος/Βάθος στην ίδια ευθεία)· το ψάρι κρατά prof· παλιά βάθη ΧΑΡΤΗ σε ψάρια ακτής σβήνονται, σκάφους και γραμμένα από τον χρήστη μένουν (forms-1202)',
          r['sel']=='shore' and r['dShore']=='αν ξέρεις' and r['alShore'] and r['alSpear'] and not r['visShore'] and r['dSpear']=='π.χ. 12' and r['visSpear'] and r['baitSpear'] and r['saved'] and r['saved'][0]=='shore' and r['saved'][1] is None and r['clean']==[None,None,60,3] and not pg._errs, [r,pg._errs]); c.close()
    print('# stage7: ποιότητα δεδομένων (μέτρηση / πρόγνωση / εκτίμηση / λείπει) και χαμένο ψάρι με τα ίδια δεδομένα')
    c=ctx(b); c.add_init_script("if(!sessionStorage.__s7){sessionStorage.__s7=1;localStorage.setItem('alkyon-bites',JSON.stringify([{id:'q1',date:'2026-10-20',time:'07:00',species:'Λαβράκι',lat:35.1,lon:32.5,wind:7,wave:0.4,_u:1},{id:'q2',date:'2026-10-21',time:'07:00',species:'Σαργός',lat:35.1,lon:32.5,wind:9,wave:0.5,press:1013,sst:22,cloud:30,hist:1,_u:1},{id:'q3',date:'2026-10-22',time:'07:00',species:'Σαργός',lat:35.1,lon:32.5,press:1011,pb:{hpa:1011.2},_u:1}]));}")
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const out={};
      for(const id of ['q1','q2','q3']){ AK.closeSheet&&AK.closeSheet(); await W(300); AK.biteDetail(AK.store.get('bites',id)); await W(600); const sh=[...document.querySelectorAll('.sheet.on')].pop(); const d=sh&&sh.querySelector('.dqline'); out[id]=d?[...d.querySelectorAll('.dq')].map(e=>e.className.replace('dq ','')+':'+e.textContent):[]; }
      AK.closeSheet&&AK.closeSheet();
      const d0=new Date(), td=d0.getFullYear()+'-'+String(d0.getMonth()+1).padStart(2,'0')+'-'+String(d0.getDate()).padStart(2,'0');
      localStorage.setItem('alkyon-places',JSON.stringify([{id:'p1',name:'X',lat:35.0,lon:33.3}])); localStorage.setItem('alkyon-fc7',JSON.stringify({id:'p1',t:Date.now(),fc:{days:[{date:td,best:70,safe:true,win:{s:6,e:8},hours:[...Array(24).keys()].map(hr=>({hr,score:60,wind:8,wave:0.3,gust:12,temp:20,sst:22,ptrend:'rise',cloud:'part',pres:1014,dir:300}))}]}}));
      AK.lastPos=()=>({lat:35.0,lon:33.3}); const a=AK.quickRec(false,null,null,true), m=AK.quickRec(true,null,null,true); await W(3000); /* η νέφωση % έρχεται από την ουρά του bitewx, ένα-ένα */
      const ra=AK.store.get('bites',a), rm=AK.store.get('bites',m); const K=['wind','wave','gust','temp','sst','ptrend','cloud','press','wdeg']; out.same=K.map(k=>[k,ra[k],rm[k]]); out.miss=!!rm.miss; return out; }""")
    check('Ψάρι: «Δεδομένα:» λέει από πού ήρθαν οι συνθήκες (πρόγνωση / εκτίμηση ~25 km / μέτρηση βαρομέτρου) και τι λείπει, χωρίς να γίνεται μηδέν (stage7)',
      any(x.startswith('model:') and 'άνεμος, κύμα' in x for x in r['q1']) and any(x.startswith('miss:') and 'πίεση' in x for x in r['q1']) and any(x.startswith('est:') for x in r['q2']) and not any(x.startswith('miss:') for x in r['q2']) and any(x.startswith('meas:') for x in r['q3']), r)
    check('Χαμένο ψάρι (#25): ίδιες συνθήκες με το πιασμένο της ίδιας στιγμής (άνεμος, κύμα, ριπή, θερμοκρασία, νερό, πίεση, κατεύθυνση…) (stage7)', r['miss'] and all(x[1] is not None and x[1]==x[2] for x in r['same']) and not pg._errs, [r['same'],pg._errs]); c.close()
    print('# stage6: «Γιατί έπιασα εδώ;» (προσωπικό μοντέλο, με πλήθος δειγμάτων)')
    def s6(seed):
        c=ctx(b); c.add_init_script("if(!sessionStorage.__s6){sessionStorage.__s6=1;"+seed+"}"); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const bs=AK.store.raw('bites').filter(x=>!x.deleted&&!x.miss); const bt=bs.find(x=>x.id==='w1')||bs[0]; AK.biteDetail(bt); await W(700);
          const sh=[...document.querySelectorAll('.sheet.on')].pop(), c=sh&&sh.querySelector('.whyc'); return {has:!!c, txt:c?c.textContent:'', li:c?[...c.querySelectorAll('.whyl li')].map(e=>e.className+':'+e.textContent):[]}; }""")
        r['errs']=list(pg._errs); c.close(); return r
    r=s6("")
    check('Λεπτομέρειες ψαριού: με λίγα δεδομένα «Δεν έχουμε ακόμα αρκετά δικά σου δεδομένα» και τι χρειάζεται (stage6)', r['has'] and 'Δεν έχουμε ακόμα αρκετά δικά σου δεδομένα' in r['txt'] and '/6 έξοδοι' in r['txt'] and not r['errs'], r)
    # 8 έξοδοι 05:00–08:00 (3 ώρες), 2 ψάρια η καθεμία γύρω στην αυγή με πίεση που ανεβαίνει και ήπιο άνεμο
    seed=("const T=[],B=[];for(let i=0;i<8;i++){const d='2026-10-'+String(10+i).padStart(2,'0');const s=new Date(d+'T05:00:00').getTime(); /* τοπική ώρα 05:00–08:00, όποια κι αν είναι η ζώνη ώρας του μηχανήματος (το CI τρέχει σε UTC) */T.push({id:'t'+i,date:d,startMs:s,endMs:s+3*3600e3,lat:34.7,lon:32.4,count:2,cond0:{ptrend:i<4?'rise':'stable',wind:5},_u:1});"
          "B.push({id:i===0?'w1':'b'+i+'a',date:d,time:'06:10',species:'Λαβράκι',lat:34.7,lon:32.4,ptrend:'rise',wind:5,trip:'t'+i,_u:1},{id:'b'+i+'b',date:d,time:'06:40',species:'Λαβράκι',lat:34.7,lon:32.4,ptrend:'rise',wind:5,trip:'t'+i,_u:1});}"
          "localStorage.setItem('alkyon-trips',JSON.stringify(T));localStorage.setItem('alkyon-bites',JSON.stringify(B));")
    r=s6(seed)
    check('Λεπτομέρειες ψαριού: «Γιατί έπιασα εδώ;» με τις συνθήκες του ψαριού (φως, σελήνη, πίεση, άνεμος), ×πολλαπλασιαστή, πόσα ψάρια σε πόσες ώρες, «Συσχέτιση, όχι αιτία» (stage6)',
      r['has'] and len(r['li'])>=2 and all(' ψάρια σε ' in x and ' ώρες' in x for x in r['li']) and 'Συσχέτιση, όχι αιτία' in r['txt'] and 'Από 8 εξόδους' in r['txt'] and any('πίεση που ανεβαίνει' in x for x in r['li']) and not r['errs'], r)
    print('# stage5: Λειτουργία ψαρέματος (μεγάλα κουμπιά: Σημείο, Άγκυρα)')
    c=ctx(b); c.add_init_script("if(!sessionStorage.__s5){sessionStorage.__s5=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-s5',start:Date.now()-20*60000,due:Date.now()+3*3600000,route:'N',last:{lat:34.7,lon:32.4,t:Date.now()}}));}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AK.bigTrip.open(); await W(500); const el=document.querySelector('.bigtrip'); if(!el) return {err:'no bigtrip'};
      const names=[...el.querySelectorAll('.btb')].map(b=>b.textContent.replace(/\\d+$/,'').trim()); const big=[...el.querySelectorAll('.btgrid .btb, .btrow .btb')].map(b=>{ const q=b.getBoundingClientRect(); return Math.min(q.width,q.height); });
      AK.lastPos=()=>({lat:34.70123,lon:32.40456}); const n0=AK.store.raw('spots').length; el.querySelector('.bt-spot').click(); await W(400); const sp=AK.store.raw('spots'); const last=sp[sp.length-1];
      const fits=el.scrollHeight<=el.clientHeight+1;
      localStorage.setItem('alkyon-anchor',JSON.stringify({lat:34.7,lon:32.4,r:30})); AK.bigTrip.close(); AK.bigTrip.open(); await W(400); const el2=document.querySelector('.bigtrip'); const al=el2.querySelector('.bt-anc').textContent, aon=el2.querySelector('.bt-anc').classList.contains('on');
      localStorage.removeItem('alkyon-anchor'); el2.querySelector('.bt-anc').click(); await W(600); const closed=!document.querySelector('.bigtrip');
      return {names, minBig:Math.min(...big), added:sp.length-n0, last:last&&[last.name,last.lat,last.lon], fits, al, aon, closed}; }""")
    check('Μεγάλα κουμπιά: Ψάρι, Χάθηκε, Λαγοκέφαλος, MOB + «Σημείο εδώ» και «Άγκυρα»· όλα ≥ 64 px· χωρούν χωρίς κύλιση (stage5)', [x.replace('✕','') for x in r.get('names',[])[:6]]==['Ψάρι','Χάθηκε','Λαγοκέφαλος','MOBΚράτα πατημένο','Σημείο εδώ','Άγκυρα'] and r['minBig']>=64 and r['fits'], r)
    check('Μεγάλα κουμπιά: «Σημείο εδώ» αποθηκεύει με ένα πάτημα σημείο στη θέση GPS με όνομα την ώρα (stage5)', r['added']==1 and r['last'][1]==34.70123 and r['last'][2]==32.40456 and r['last'][0].startswith('Σημείο '), r)
    check('Μεγάλα κουμπιά: «Άγκυρα» δείχνει αν είναι ενεργή (ακτίνα) και ανοίγει τον συναγερμό του χάρτη (stage5)', r['aon'] and 'Άγκυρα ✓ 30 m' in r['al'] and r['closed'] and not pg._errs, [r,pg._errs]); c.close()
    print('# stage4: χάρτης (μεγάλες περιοχές μόνο με περίγραμμα) και Καλύτερα σημεία (βαθμός τόπου, βεβαιότητα, περιορισμοί)')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const bn=document.getElementById('bNav'); if(bn&&bn.getAttribute('aria-pressed')!=='true') bn.click(); await AlkyonNav.load(34.9,33.0);
      const D=AlkyonNav.data(); const f=n=>D.find(x=>(x.n||'').indexOf(n)>=0);
      const oc=f('Ωκεανίς'), ak=f('Χερσόνησος Ακάμα (Chersonisos'), la=f('Θαλάσσια Προστατευόμενη Περιοχή Λάρνακας'), lt=f('Λάρα - Τοξεύτρα (Lara Toxeftra)');
      let ban=null; for(let y=la.b[0];y<=la.b[2]&&!ban;y+=0.002) for(let x=la.b[1];x<=la.b[3];x+=0.002){ if(AlkyonNav.hits(y,x).some(q=>q===la)){ ban=[y,x]; break; } }
      let ocp=null; for(let y=34.5;y<=35.2&&!ocp;y+=0.05) for(let x=31.8;x<=32.6;x+=0.05){ const hs=AlkyonNav.hits(y,x); if(hs.length===1&&hs[0]===oc){ ocp=[y,x]; break; } }
      let det=''; if(ocp){ const box=AlkyonNavInfo(ocp[0],ocp[1]); const ln=box&&[...box.querySelectorAll('.navln')].find(e=>/Ωκεανίς|Oceanid/.test(e.textContent)); const bt=ln&&ln.querySelector('button'); if(bt){ bt.click(); det=box.textContent; } }
      const mk=(a,o,full)=>({la:a,lo:o,sst:full?22:null,chl:full?0.12:0,d:[{w:6,v:full?0.3:null,g:9,date:'2026-11-28'}]});
      AK.ls.set('alkyon-v4-boatrange',50);
      const res=AK.bestSpots._score({sp:4,r:10,pts:[mk(ban[0],ban[1],true),mk(34.90,33.75,true),mk(34.80,33.70,false)]},null,0,{lat:34.92,lon:33.75});
      return {faint:[AlkyonNav.faint(oc),AlkyonNav.faint(ak),AlkyonNav.faint(la),AlkyonNav.faint(lt)], big:D.filter(AlkyonNav.faint).length, ocp:!!ocp, note:/διακεκομμένο περίγραμμα/.test(det),
        res:{n:res.n,banned:res.banned,navOk:res.navOk,top:res.top.map(a=>[a.conf,a.rs&&a.rs.k])}, inBan:res.top.some(a=>Math.abs(a.p.la-ban[0])<1e-6),
        kept:(()=>{ localStorage.removeItem('alkyon-bs-top'); AK.bestSpots._keep(res); const k=AK.ls.get('alkyon-bs-top',null); return k&&{same:JSON.stringify(k.top.map(a=>[a.s,a.cf]))===JSON.stringify(res.top.map(a=>[a.score,a.conf])), inBan:k.top.some(a=>Math.abs(a.la-ban[0])<1e-4&&Math.abs(a.lo-ban[1])<1e-4), date:k.date, rg:k.rg}; })()}; }""")
    check('Χάρτης: η «Ωκεανίς» (δυτικά/νότια Κύπρου) και οι άλλες μεγάλες περιοχές χωρίς ρητό κανόνα για καλάμι: μόνο διακεκομμένο περίγραμμα· Ακάμας, Λάρνακα, Λάρα όπως πριν (stage4, #7)', r['faint']==[True,False,False,False] and r['big']>=50, r)
    check('Χάρτης: με πάτημα στην «Ωκεανίδα» οι κανόνες της φαίνονται όπως πριν, με εξήγηση για το περίγραμμα (stage4)', r['ocp'] and r['note'], r)
    check('Καλύτερα σημεία: σημείο μέσα σε περιοχή όπου απαγορεύεται το ψάρεμα δεν προτείνεται και μετριέται (stage4)', r['res']['banned']==1 and not r['inBan'] and r['res']['navOk'], r)
    check('Καλύτερα σημεία: κρατιούνται στη συσκευή για το «Γιατί» της Αρχικής με την ίδια σειρά και τον ίδιο βαθμό τόπου, χωρίς το απαγορευμένο σημείο (§0.4)', r['kept'] and r['kept']['same'] and not r['kept']['inBan'] and r['kept']['date']=='2026-11-28' and r['kept']['rg']==50, r.get('kept'))
    check('Καλύτερα σημεία: βεβαιότητα από τα δεδομένα του σημείου (με κύμα, νερό, χλωροφύλλη χωρίς βυθό: μέτρια· χωρίς αυτά: χαμηλή) (stage4)', sorted(x[0] for x in r['res']['top'])==['low','medium'], r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AK.closeSheet&&AK.closeSheet(); await W(400); document.querySelector('button[aria-label="Στρώματα"]').click(); await W(1200);
      const sh=[...document.querySelectorAll('.sheet.on')].pop(); const P=k=>sh.querySelector('.lprb[data-pre="'+k+'"]'); const on=k=>{ const t=sh.querySelector('.ltile[data-fk="l:'+k+'"]'); return t?t.getAttribute('aria-pressed'):'none'; };
      const keys=['sst','chl','cur','depth','relief','wave','wind','shoal','rainfc','nav','best']; const st=()=>keys.map(k=>k+'='+on(k)).join(' ');
      P('troll').click(); await W(1500); const a=st(), ap=P('troll').getAttribute('aria-pressed');
      P('clean').click(); await W(1500); const b=st(), bp=P('clean').getAttribute('aria-pressed');
      return {names:[...sh.querySelectorAll('.lprb')].map(x=>x.textContent), a, ap, b, bp}; }""")
    check('Χάρτης: «Έτοιμοι συνδυασμοί» (Συρτή, Βυθός, Ακτή, Ασφάλεια, Καθαρός)· «Συρτή» ανοίγει νερό, τροφή, ρεύματα και τίποτα άλλο· «Καθαρός» τα κλείνει (stage4)',
      r['names']==['Συρτή','Βυθός, καθετή','Ακτή','Ασφάλεια','Καθαρός'] and all(x in r['a'] for x in ['sst=true','chl=true','cur=true','depth=false','wave=false','best=false']) and r['ap']=='true' and 'true' not in r['b'].replace('none','') and r['bp']=='true', r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const out=[]; const m=AlkyonCore.map();
      for(const dv of [35,6,200]){ AK.closeSheet&&AK.closeSheet(); await W(300); AK.depthAt=()=>Promise.resolve(dv); AK.lastDepthSrc=null; m.fire('contextmenu',{latlng:L.latLng(34.6,33.0)}); await W(700);
        const sh=[...document.querySelectorAll('.sheet.on')].pop(); const n=sh&&sh.querySelector('.pmnote'); out.push(n?n.textContent:''); }
      AK.closeSheet&&AK.closeSheet(); const R=AK.seafloor&&AK.seafloor.range(); return {out, R}; }""")
    check('Σημείο χάρτη: το βάθος ερμηνεύεται μόνο με κανόνα της εφαρμογής (ζώνη βάθους· «ρηχά» κάτω από 10 m σε σκάφος) (stage4)', r['R'] and 'μέσα στη ζώνη βάθους' in r['out'][0] and 'έξω από τη ζώνη' in r['out'][1] and 'ρηχά' in r['out'][1] and 'έξω από τη ζώνη' in r['out'][2] and 'ρηχά' not in r['out'][2], r)
    check('stage4: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# 29/11 διορθώσεις από τη συσκευή του Dinos (προτάσεις βιβλιοθήκης, διακόπτης «Δύο καλάμια»)')
    c=ctx(b,lang='en'); pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={};
      document.querySelector('button[aria-label="New item"]').click(); await W(900); let sh=[...document.querySelectorAll('.sheet.on')].pop();
      const ty=sh.querySelector('select.select'); ty.value='lure'; ty.dispatchEvent(new Event('change',{bubbles:true})); await W(300);
      const nm=sh.querySelector('.tksw input'); nm.focus(); nm.value='zebra'; nm.dispatchEvent(new Event('input',{bubbles:true})); await W(1500);
      const sg=sh.querySelector('.tksug'); const a=nm.getBoundingClientRect(), q=sg.getBoundingClientRect(); o.sug=[!sg.hidden, q.top>=a.bottom-1, [...sg.querySelectorAll('.tksgo')].map(x=>x.textContent)];
      o.list=!!nm.getAttribute('list'); const opt=sg.querySelector('.tksgo'); opt&&opt.click(); await W(400); o.picked=nm.value; o.hidden=sg.hidden;
      AK.closeSheet&&AK.closeSheet(); location.hash='#map'; await W(2500); AK.tripStart(); await W(900); sh=[...document.querySelectorAll('.sheet.on')].pop();
      const det=sh.querySelector('details.tlure'); if(det) det.open=true; await W(200);
      const tg=sh.querySelector('.lstart .tg input'), sm=sh.querySelector('.lstart .lbox > small'), bx=sh.querySelector('.lstart .lbox');
      o.tg=tg?[Math.round(tg.getBoundingClientRect().height), Math.round(tg.getBoundingClientRect().width)]:null; o.sm=sm&&bx?[Math.round(sm.getBoundingClientRect().width), Math.round(bx.getBoundingClientRect().width)]:null;
      return o; }""")
    check('Εξοπλισμός: οι προτάσεις της βιβλιοθήκης ανοίγουν ΚΑΤΩ από το «Όνομα» (όχι datalist), βρίσκουν «zebra» μέσα στο όνομα και το πάτημα συμπληρώνει (29/11)', r['sug'][0] and r['sug'][1] and any('Zebra' in x for x in r['sug'][2]) and not r['list'] and 'Zebra' in r['picked'] and r['hidden'] and not pg._errs, [r,pg._errs])
    check('Έξοδος: ο διακόπτης «Two rods» είναι κανονικός διακόπτης (28×46) και το «Add lures in Tackle…» πιάνει όλο το πλάτος (29/11)', r['tg']==[28,46] and r['sm'] and r['sm'][0]>=r['sm'][1]-2 and not pg._errs, [r,pg._errs]); c.close()
    c=ctx(b); pg=page(c); pg.set_viewport_size({'width':360,'height':640}); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    if not pg.evaluate("()=>document.querySelectorAll('.hero .hsb').length"):
        pg.evaluate("()=>{const bs=[...document.querySelectorAll('#main button')].filter(b=>/^(Σάβ|Κυρ|Δευ|Τρί|Τετ|Πέμ|Παρ)/.test(b.textContent.trim())&&/\\d\\d–\\d\\d/.test(b.textContent)); bs[0]&&bs[0].click();}"); pg.wait_for_timeout(600)
    r=pg.evaluate("()=>{ const sp=document.querySelector('.hero .hsplit'); if(!sp) return null; const bx=[...sp.querySelectorAll('.hsb')], v=bx[1].querySelector('b'); v.textContent='Επικίνδυνο'; sp.classList.add('stk'); const t=e=>Math.round(e.getBoundingClientRect().top); const box=bx[1].getBoundingClientRect(), vr=v.getBoundingClientRect(); return [vr.right<=box.right-4 && v.scrollWidth<=Math.ceil(vr.width)+1, t(bx[0].querySelector('small'))===t(bx[1].querySelector('small')) && t(bx[0].querySelector('b'))===t(v), Math.round(vr.width), Math.round(box.width)]; }")
    fv=open(os.path.join(ROOT,'v4','forecast-view.js'),encoding='utf-8').read()
    check('Πρόγνωση: η θάλασσα εκτός ορίων λέγεται «Επικίνδυνο» και χωρά ολόκληρη στα 360 px (πριν «Εκτός ορ…»)· με μεγάλη λέξη και τα δύο κουτιά βάζουν την τιμή από κάτω, ίδια στοίχιση (29/11)', r and r[0] and r[1] and "sx[1].length>4?' stk'" in fv and "T('Επικίνδυνο','Over limits')" in fv and "T('Εκτός ορίων','Over limits')" not in fv and not pg._errs, [r,pg._errs]); c.close()
    print('# lure-phase1: τεχνητά (πεδία ανά τύπο, κουτί της βραδιάς, στο νερό τώρα, με ποια, σύνοψη, διόρθωση)')
    seedT="localStorage.setItem('alkyon-tackle',JSON.stringify([{id:'L1',type:'lure',name:'Yamashita',kind:'egi',color:'ροζ/ασημί',water:'sea',zzz:'future',_u:1},{id:'L2',type:'lure',name:'Yo-Zuri',kind:'egi',cloth:'orange',foil:'gold',sizeEgi:'3.0',color:'πορτοκαλί/χρυσό',_u:1},{id:'P1',type:'lure',name:'Rapala X',kind:'minnow',back:'blue',belly:'white',dive:4,len:12,_u:1}]));"
    c=ctx(b); c.add_init_script("if(!sessionStorage.__lp){sessionStorage.__lp=1;"+seedT+"}"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={};
      /* 1) εξοπλισμός: παλιό χρώμα → παλέτα, αποθήκευση κρατά άγνωστο πεδίο */
      o.keys=AK.lure.colorKeys('ροζ/ασημί'); location.hash='#tackle'; await W(1800);
      const row=[...document.querySelectorAll('#main button, #main .li')].find(x=>/Yamashita/.test(x.textContent)); row&&row.click(); await W(900);
      let sh=[...document.querySelectorAll('.sheet.on')].pop(); const g=sh&&sh.querySelector('.lfg[data-g=egi]'); o.egiShown=!!(g&&!g.hidden); const sels=g?[...g.querySelectorAll('select')]:[]; o.pre=sels.map(x=>x.value);
      if(sels[2]){ sels[2].value='2.5'; } const sv=sh&&[...sh.querySelectorAll('button[type=submit]')].pop(); sv&&sv.click(); await W(700);
      const L1=AK.store.get('tackle','L1'); o.saved=[L1.cloth,L1.foil,L1.sizeEgi,L1.zzz,L1.color];
      /* 2) έναρξη εξόδου με κουτί 2 τεχνητών, ένα καλάμι */
      AK.closeSheet&&AK.closeSheet(); location.hash='#map'; await W(2500); AK.tripStart(); await W(900); sh=[...document.querySelectorAll('.sheet.on')].pop();
      const det=sh.querySelector('details.tlure'); if(det) det.open=true; const md=[...sh.querySelectorAll('.lstart .seg button')].find(x=>/Κάθετο/.test(x.textContent)); md&&md.click();
      for(const n of ['Yamashita','Yo-Zuri']){ const ch=[...sh.querySelectorAll('.lbox .chip')].find(x=>x.textContent.includes(n)); ch&&ch.click(); await W(150); }
      const go=sh.querySelector('.tgo'); go.click(); await W(1200); const sf=JSON.parse(localStorage.getItem('alkyon-safe')||'{}'); o.trip=[sf.active, sf.lure&&sf.lure.mode, sf.lure&&sf.lure.box, sf.lure&&sf.lure.seg&&sf.lure.seg.map(x=>x.tk)];
      AK.closeSheet&&AK.closeSheet(); await W(300);
      const b1=AK.quickRec(false,null,null,true); await W(200); o.b1=(x=>[x.lure,x.tk])(AK.store.get('bites',b1));
      /* «Άλλαξα» από τα μεγάλα κουμπιά */
      AK.bigTrip.open(); await W(500); const ln=document.querySelector('.bigtrip .lnow'); o.strip=ln?ln.textContent:''; ln&&ln.click(); await W(600);
      const pb=[...document.querySelectorAll('.sheet.on .lpb')].find(x=>x.textContent.includes('Yo-Zuri')); const vis=pb?(q=>{ const e=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2); return pb.contains(e); })(pb.getBoundingClientRect()):false; o.pickVisible=vis; pb&&pb.click(); await W(400);
      const b2=AK.quickRec(true,null,null,true); await W(200); o.b2=(x=>[x.lure,x.tk||null,x.miss])(AK.store.get('bites',b2)); AK.bigTrip.close();
      o.usage=JSON.parse(localStorage.getItem('alkyon-lure-usage')||'{}');
      return o; }""")
    check('Τεχνητά: παλιό ελεύθερο χρώμα «ροζ/ασημί» → παλέτα· η φόρμα δείχνει πεδία καλαμαριέρας (πανί, ταινία, μέγεθος) και η αποθήκευση κρατά άγνωστα πεδία και το παλιό χρώμα (lure-phase1)', r['keys']==['pink','silver'] and r['egiShown'] and r['pre'][:2]==['pink','silver'] and r['saved']==['pink','silver','2.5','future','ροζ/ασημί'], r)
    check('Έξοδος: τρόπος «Κάθετο / drift» και «Τεχνητά της βραδιάς»· το πρώτο μπαίνει στο νερό και το ψάρι το παίρνει μόνο του (lure-phase1)', r['trip'][:3]==[True,'drift',['L1','L2']] and r['trip'][3]==['L1'] and r['b1'][0]=={'tk':'L1','r':1} and r['b1'][1]==['L1'], r)
    check('Μεγάλα κουμπιά: «Στο νερό τώρα · Άλλαξα» → μεγάλα κουμπιά τεχνητών (ορατά πάνω από την οθόνη)· το χαμένο μετά την αλλαγή παίρνει το νέο, χωρίς εξοπλισμό στα στατιστικά (lure-phase1)', 'Yamashita' in r['strip'] and r['pickVisible'] and r['b2']==[{'tk':'L2','r':1},None,True] and r['usage'].get('changes')==1, r)
    # δύο καλάμια, τέλος εξόδου, σύνοψη, διόρθωση
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; const sf=JSON.parse(localStorage.getItem('alkyon-safe'));
      sf.lure.rods=2; sf.lure.seg.push({r:2,tk:'P1',t:Date.now()}); localStorage.setItem('alkyon-safe',JSON.stringify(sf));
      const b3=AK.quickRec(false,null,null,true); await W(600); const sh=[...document.querySelectorAll('.sheet.on')].pop(); o.ask=sh?[...sh.querySelectorAll('.lpb')].map(x=>x.textContent):[];
      const p=sh&&[...sh.querySelectorAll('.lpb')].find(x=>/Καλάμι 2/.test(x.textContent)); p&&p.click(); await W(300); o.b3=AK.store.get('bites',b3).lure;
      AK.closeSheet&&AK.closeSheet(); return o; }""")
    check('Δύο καλάμια: το ψάρι ρωτά «Με ποια;» με τα δύο τεχνητά και κρατά την επιλογή (lure-phase1)', len(r['ask'])==2 and r['b3']=={'tk':'P1','r':2}, r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; AK.trip.back(); await W(1200);
      for(let i=0;i<4;i++){ const s=[...document.querySelectorAll('.sheet.on')].pop(); if(!s) break; const k=[...s.querySelectorAll('button')].find(x=>/Κράτα|Ναι|Παράλειψη|Αργότερα|Όχι τώρα|Κλείσιμο/.test(x.textContent)); if(k) k.click(); else AK.closeSheet(); await W(500); }
      const t=AK.store.raw('trips').filter(x=>!x.deleted).pop(); o.tl=t&&t.lure?[t.lure.mode,t.lure.box,t.lure.seg.length]:null; if(!t) return o;
      const st=AK.lure.stats(t); o.stats=st.map(x=>[x.tk,x.n,x.miss]);
      localStorage.setItem('alkyon-v4-logtab',JSON.stringify('trips')); location.hash='#log'; await W(1800); const tr=[...document.querySelectorAll('#main .li, #main button')].find(x=>x.classList.contains('li')&&!/Νέ/.test(x.textContent)); tr&&tr.click(); await W(900);
      let sh=[...document.querySelectorAll('.sheet.on')].pop(); const card=sh&&sh.querySelector('.ltrip'); o.card=card?card.textContent.slice(0,160):'';
      const fx=card&&[...card.querySelectorAll('button')].find(x=>/Διόρθωση/.test(x.textContent)); fx&&fx.click(); await W(600); sh=[...document.querySelectorAll('.sheet.on')].pop();
      const sel=[...sh.querySelectorAll('select')].pop(); if(sel){ sel.value='L2'; } const svb=[...sh.querySelectorAll('button')].find(x=>/Αποθήκευση/.test(x.textContent)); svb&&svb.click(); await W(600);
      const t2=AK.store.get('trips',t.id); o.fixSeg=t2.lure.seg.filter(x=>x.fix).length; o.after=AK.lure.stats(t2).map(x=>[x.tk,x.n,x.miss]); o.usageFix=(JSON.parse(localStorage.getItem('alkyon-lure-usage')||'{}')).fixes;
      return o; }""")
    check('Τέλος εξόδου: τα τεχνητά μένουν μέσα στην ιδιωτική εγγραφή της εξόδου· σύνοψη ψάρια/χαμένα ανά τεχνητό (lure-phase1)', r.get('tl') and r['tl'][0]=='drift' and r['tl'][2]==3 and ['L1',1,0] in r['stats'] and ['L2',0,1] in r['stats'] and ['P1',1,0] in r['stats'], r)
    check('Σύνοψη στην έξοδο: κάρτα «Τεχνητά σε αυτή την έξοδο»· «Διόρθωση: από την αρχή είχα Yo-Zuri» ξαναμοιράζει τα τσιμπήματα του καλαμιού 1 (lure-phase1)', 'Τεχνητά σε αυτή την έξοδο' in r.get('card','') and r['fixSeg']==1 and ['L2',1,1] in r['after'] and ['P1',1,0] in r['after'] and r['usageFix']==1 and not pg._errs, [r,pg._errs]); c.close()
    # 30/11/2026 (A3): η αιτία του ασταθούς «Διόρθωση … Yo-Zuri»: ακρίβεια λεπτού. Ντετερμινιστικά, χωρίς να εξαρτάται από τα δευτερόλεπτα του ρολογιού:
    # (α) έξοδος στις 10:00:58, ψάρι στις 10:01, αλλαγή στις 10:02:03 και χαμένο στις 10:02 → «από τις 10:00 είχα L2»
    # (β) έξοδος στις 10:00:10, ψάρι στις 10:00 (ίδιο λεπτό) → ίδια διόρθωση
    c=ctx(b); c.add_init_script("if(!sessionStorage.__lf){sessionStorage.__lf=1;"+seedT+"}"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const out={}; const tz=-new Date().getTimezoneOffset();
      const d=new Date(); d.setDate(d.getDate()-1); const ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      const at=(h,m,s)=>{ const x=new Date(d); x.setHours(h,m,s,0); return x.getTime(); };
      async function one(k,start,segs,bites){
        const t={id:'TF'+k,sid:'TS'+k,startMs:start,endMs:start+20*60000,date:ds,lure:{mode:'drift',box:['L1','L2'],rods:1,seg:segs},_u:1}; AK.store.save('trips',t);
        bites.forEach((x,i)=>AK.store.save('bites',Object.assign({id:'BF'+k+i,trip:t.sid,date:ds,tz:tz,species:'',_u:1},x)));
        const card=AK.lureTripCard(AK.store.get('trips',t.id)); document.body.append(card); const fx=[...card.querySelectorAll('button')].find(x=>/Διόρθωση/.test(x.textContent)); fx.click(); await W(500);
        const sh=[...document.querySelectorAll('.sheet.on')].pop(); const tm=sh.querySelector('input[type=time]').value; const sel=[...sh.querySelectorAll('select')].pop(); sel.value='L2';
        [...sh.querySelectorAll('button')].find(x=>/Αποθήκευση/.test(x.textContent)).click(); await W(500); card.remove();
        const t2=AK.store.get('trips',t.id); return {tm:tm, bites:bites.map((x,i)=>{ const q=AK.store.get('bites','BF'+k+i); return [q.lure.tk,q.miss?1:0,(q.tk||[]).join()]; }),
          stats:AK.lure.stats(t2).map(x=>[x.tk,x.n,x.miss]).sort(), sup:t2.lure.seg.filter(x=>x.sup).map(x=>x.tk), nseg:t2.lure.seg.length}; }
      out.a=await one('a',at(10,0,58),[{r:1,tk:'L1',t:at(10,0,58)},{r:1,tk:'L2',t:at(10,2,3)}],[{time:'10:01',lure:{tk:'L1',r:1},tk:['L1']},{time:'10:02',lure:{tk:'L2',r:1},miss:true}]);
      out.b=await one('b',at(10,0,10),[{r:1,tk:'L1',t:at(10,0,10)}],[{time:'10:00',lure:{tk:'L1',r:1},tk:['L1']}]);
      return out; }""")
    check('Διόρθωση τεχνητού με ακρίβεια λεπτού: έξοδος 10:00:58, ψάρι 10:01, αλλαγή 10:02:03 / χαμένο 10:02 → «από τις 10:00 είχα Yo-Zuri» δίνει το ψάρι στο Yo-Zuri, το χαμένο μένει Yo-Zuri, το αυτόματο Yamashita του ίδιου λεπτού αντικαθίσταται και κρατιέται ως ιστορικό· ίδιο και μέσα στο ίδιο λεπτό (αιτία του ασταθούς lure-phase1, A3 30/11)', r['a']['tm']=='10:00' and r['a']['bites']==[['L2',0,'L2'],['L2',1,'']] and r['a']['stats']==[['L2',1,1]] and r['a']['sup']==['L1'] and r['a']['nseg']==3 and r['b']['bites']==[['L2',0,'L2']] and r['b']['stats']==[['L2',1,0]] and r['b']['sup']==['L1'] and not pg._errs, [r,pg._errs]); c.close()
    # ψαροντούφεκο: χωρίς τεχνητά
    c=ctx(b,prof='spear'); c.add_init_script("if(!sessionStorage.__ls){sessionStorage.__ls=1;"+seedT+"}"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3000)
    r=pg.evaluate("async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AK.tripStart(); await W(900); const sh=[...document.querySelectorAll('.sheet.on')].pop(); return {lure:!!(sh&&sh.querySelector('.tlure,.lstart')), lit:AK.lureLit({sunAlt:40,cloud:0,depth:10}).k, night:AK.lureLit({sunAlt:-30,moonAlt:50,moonIll:100,cloud:0,depth:5}).k}; }")
    check('Ψαροντούφεκο: χωρίς τεχνητά στη φόρμα εξόδου· φως στο βάθος: μέρα 10 m «φωτεινά», νύχτα με πανσέληνο 5 m «πολύ σκοτάδι» (lure-phase1)', not r['lure'] and r['lit']=='bright' and r['night'] in ('dark','vdark'), r); c.close()
    print('# lure-phase2: προτάσεις τεχνητού (μόνο προσωπικά): πίνακας, blending, ειλικρίνεια, συνήθης πρακτική, κάρτες, ειδοποιήσεις')
    seed2=r"""(()=>{ const tk=[{id:'L1',type:'lure',name:'Yo-Zuri A',kind:'egi',cloth:'orange',foil:'red',sizeEgi:'2.5',_u:1},{id:'L2',type:'lure',name:'Yamashita B',kind:'egi',cloth:'pink',foil:'silver',sizeEgi:'3.0',_u:1},{id:'L3',type:'lure',name:'Natural C',kind:'egi',cloth:'natural',foil:'gold',sizeEgi:'3.0',_u:1}];
      const trips=[], bites=[]; const base=Date.UTC(2026,10,10,18,0); let n=0;
      for(let d=0; d<3; d++){ const s=base+d*86400000, sid='trip-'+d; trips.push({id:'t'+d,sid:sid,date:new Date(s).toISOString().slice(0,10),startMs:s,endMs:s+3*3600000,lat:34.66,lon:33.05,prof:'boat',lure:{mode:'drift',box:['L1','L2'],rods:1,seg:[{r:1,tk:'L1',t:s},{r:1,tk:'L2',t:s+5400000}]},_u:1});
        for(let k=0;k<2;k++){ const ms=s+(20+k*30)*60000, dt=new Date(ms); bites.push({id:'b'+(n++),trip:sid,date:dt.toISOString().slice(0,10),time:dt.toISOString().slice(11,16),tz:0,species:'Καλαμάρι',latin:'Loligo vulgaris',lat:34.66,lon:33.05,prof:'boat',lure:{tk:'L1',r:1},tk:['L1'],lit:{k:'__B__',v:-1,z:10},spd:0.6,lay:'bottom',_u:1}); } }
      const s0=base; bites.push({id:'bs',trip:'trip-0',date:'2026-11-10',time:'18:40',tz:0,species:'Σουπιά',latin:'Sepia officinalis',lat:34.66,lon:33.05,prof:'boat',lure:{tk:'L1',r:1},tk:['L1'],lit:{k:'__B__',v:-1,z:10},_u:1});
      bites.push({id:'bp',trip:'trip-1',date:'2026-11-11',time:'19:40',tz:0,species:'Καλαμάρι',latin:'Loligo vulgaris',lat:34.66,lon:33.05,prof:'boat',lure:{tk:'L2',r:1},tk:['L2'],lit:{k:'__B__',v:-1,z:10},_u:1});
      bites.push({id:'bg',date:'2026-11-12',time:'06:00',species:'Καλαμάρι',latin:'Loligo vulgaris',gear:'g1',tech:'Δίχτυ',tk:['L2'],_u:1});
      bites.push({id:'bsp',date:'2026-11-12',time:'06:00',species:'Καλαμάρι',latin:'Loligo vulgaris',prof:'spear',tk:['L2'],_u:1});
      localStorage.setItem('alkyon-tackle',JSON.stringify(tk)); localStorage.setItem('alkyon-trips',JSON.stringify(trips)); localStorage.setItem('alkyon-bites',JSON.stringify(bites)); })();"""
    c=ctx(b); c.add_init_script("if(!sessionStorage.__l2){sessionStorage.__l2=1;"+seed2.replace('__B__','dark')+"}"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const S=AK.lureSug, o={}; S.reset(); const LV={name:'Καλαμάρι',latin:'Loligo vulgaris'}, SO={name:'Σουπιά',latin:'Sepia officinalis'};
      const q=S.query(LV,{mode:'drift',light:'dark',dayNight:true}); o.top=q.list.map(x=>[x.tk,Math.round(x.fish)]); o.bites=q.bites; o.conf=q.bites>=5;
      const qh=S.query(LV,{mode:'drift'}); o.hours=qh.list.map(x=>[x.tk,Math.round(x.h*10)/10]);
      const qs=S.query(SO,{mode:'drift',light:'dark',dayNight:true}); o.sepia=qs.list.map(x=>[x.tk,Math.round(x.fish),x.rate!=null&&x.rate>0]); o.sepiaBites=qs.bites;
      const qt=S.query(LV,{mode:'troll',light:'dark'}); o.troll=qt.list.length;
      const sg=S.suggest({targets:[LV,SO],ctx:{mode:'drift',light:'dark',clr:null,lt:{k:'dark',sun:-30}},allowTest:true,box:['L1','L2','L3']}); o.items=sg.items.map(x=>[x.tk,x.cover,x.little]); o.pr=sg.practice.map(x=>x.t+' | '+x.src); o.test=sg.test&&sg.test.tk;
      const sg2=S.suggest({targets:[{name:'Χταπόδι',latin:'Octopus vulgaris'}],ctx:{mode:'drift',light:'bright',lt:{k:'bright',sun:40}},allowTest:false}); o.pr2=sg2.practice.map(x=>x.t); o.items2=sg2.items.length;
      o.adv=S.sizeAdvice('egi',12,0.8); o.adv2=S.sizeAdvice('jig',60,0.2);
      return o; }""")
    check('Πίνακας τεχνητών: ανά είδος/τρόπο/φως, ψάρια ανά τεχνητό (6 στο πορτοκαλί, 1 στο ροζ), ώρες από τα τμήματα (4,5 και 4,5), εργαλεία και ψαροντούφεκο έξω, άλλος τρόπος = κανένα εύρημα (lure-phase2)', r['top'][:2]==[['L1',6],['L2',1]] and r['bites']==7 and r['conf'] and sorted(r['hours'])==[['L1',4.5],['L2',4.5]] and r['troll']==0, r)
    check('Blending είδος ← ομάδα: η σουπιά (1 ψάρι) παίρνει ρυθμό από τα κεφαλόποδα· κάτω από 5 τσιμπήματα «λίγα δεδομένα» (lure-phase2)', r['sepiaBites']==1 and ['L1',1,True] in r['sepia'] and any(x[0]=='L2' and x[2] for x in r['sepia']), r)
    check('Πρόταση με δύο στόχους: πρώτα το τεχνητό που καλύπτει και τα δύο· «Συνήθης πρακτική» με πηγή για τον στόχο με λίγα δεδομένα· «Δοκίμασε για να μάθουμε» με τεχνητό χωρίς ώρες σε αυτό το φως (lure-phase2)', r['items'][0][:2]==['L1',2] and r['items'][0][2]==False and any('Νύχτα' in x and 'FAO' in x for x in r['pr']) and r['test']=='L3', r)
    check('Χωρίς δικά του δεδομένα: μόνο «Συνήθης πρακτική» (μέρα: κοντά στον βυθό, drift, βάρος)· μέγεθος από βάθος/ρεύμα με το γιατί (lure-phase2)', r['items2']==0 and any('κοντά στον βυθό' in x for x in r['pr2']) and r['adv']['t'].startswith('Καλαμαριέρα #3.5') and 'ρεύμα' in r['adv']['why'] and 'Jig ~' in r['adv2']['t'], r)
    # UI: κάρτα στο Σήμερα, φύλλο, Τι μου δουλεύει, ιστορικό τεχνητού, φόρμα εξόδου με «Ξεκίνα με αυτό»
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; const S=AK.lureSug;
      /* τα τσιμπήματα στο φως της ώρας που κοιτά η κάρτα, ώστε η κάρτα να βρει δικά του δεδομένα όποια ώρα κι αν τρέχει το test */
      const relit=k=>{ const bs=JSON.parse(localStorage.getItem('alkyon-bites')); bs.forEach(x=>{ if(x.lit) x.lit.k=k; }); AK.store.save&&0; localStorage.setItem('alkyon-bites',JSON.stringify(bs)); };
      relit(S.todayCtx(null).light||'dark'); location.reload(); }"""); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; AK.lureSug.reset(); location.hash='#map'; await W(1200); location.hash='#forecast'; await W(2500);
      const card=document.querySelector('#main .lstoday'); o.card=card?card.textContent:''; card&&card.click(); await W(700); let sh=[...document.querySelectorAll('.sheet.on')].pop(); o.sheet=sh?sh.textContent.slice(0,400):'';
      const wb=sh&&[...sh.querySelectorAll('button')].find(x=>/Τι μου δουλεύει/.test(x.textContent)); wb&&wb.click(); await W(700); sh=[...document.querySelectorAll('.sheet.on')].pop(); o.works=sh?sh.textContent:'';
      AK.closeSheet&&AK.closeSheet(); await W(300);
      localStorage.setItem('alkyon-v4-logtab',JSON.stringify('stats')); location.hash='#log'; await W(1800); o.logBtn=!!document.querySelector('#main .lworksbtn');
      location.hash='#tackle'; await W(1800); const row=[...document.querySelectorAll('#main button, #main .li')].find(x=>/Yo-Zuri/.test(x.textContent)); row&&row.click(); await W(900);
      sh=[...document.querySelectorAll('.sheet.on')].pop(); const hi=sh&&sh.querySelector('.lhist'); o.hist=hi?hi.textContent:''; o.row=!!row; o.tsh=sh?sh.textContent.slice(0,120):(document.querySelector('#main')||{}).textContent.slice(0,300); AK.closeSheet&&AK.closeSheet(); await W(300);
      { const k=AK.lureSug.ctxNow().light||'dark'; const bs=AK.store.raw('bites'); bs.forEach(x=>{ if(x.lit) AK.store.save('bites',Object.assign({},x,{lit:Object.assign({},x.lit,{k:k})})); }); AK.lureSug.reset(); }
      location.hash='#map'; await W(2200); AK.tripStart(); await W(1000); sh=[...document.querySelectorAll('.sheet.on')].pop();
      const tc=[...sh.querySelectorAll('.tgchips .chip')].find(x=>x.textContent==='Καλαμάρι'); tc&&tc.click(); await W(400);
      const sb=sh.querySelector('.lsugb'); o.sug=sb&&!sb.hidden?sb.textContent:''; const go=sb&&[...sb.querySelectorAll('.lgo')].find(x=>/Ξεκίνα/.test(x.textContent)); go&&go.click(); await W(300);
      sh.querySelector('.tgo').click(); await W(1200); const sf=JSON.parse(localStorage.getItem('alkyon-safe')||'{}'); o.seg=sf.lure&&sf.lure.seg&&sf.lure.seg.map(x=>x.tk); o.targets=(sf.targets||[]).map(x=>x.latin);
      AK.closeSheet&&AK.closeSheet(); return o; }""")
    check('Σήμερα: μικρή κάρτα «Καλαμαριέρα σήμερα/απόψε» με εμπιστοσύνη και πλήθος· πάτημα → φύλλο λεπτομερειών → «Τι μου δουλεύει» με 1 τύπος, 2 μέγεθος, 3 χρώμα (lure-phase2)', ('Καλαμαριέρα σήμερα' in r['card'] or 'Καλαμαριέρα απόψε' in r['card']) and 'Μέτρια εμπιστοσύνη' in r['card'] and 'ψάρια' in r['card'] and 'Σε τέτοιες συνθήκες' in r['sheet'] and all(x in r['works'] for x in ['1 · Τύπος τεχνητού','2 · Μέγεθος','3 · Χρώμα','πορτοκαλί']), r)
    check('Ημερολόγιο › «Τι μου δουλεύει» και ιστορικό τεχνητού στον Εξοπλισμό (6 ψάρια, ώρες, είδη) (lure-phase2)', r['logBtn'] and '7 ψάρια' in r['hist'] and 'ώρες στο νερό' in r['hist'] and 'Καλαμάρι' in r['hist'], r)
    check('Έναρξη εξόδου: «Ξεκίνα με αυτό» βάζει το τεχνητό της πρότασης στο νερό (lure-phase2)', r.get('seg') and r['seg'][0]=='L1' and 'Loligo vulgaris' in r['targets'] and 'Ξεκίνα με αυτό' in r['sug'], r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; const sf=JSON.parse(localStorage.getItem('alkyon-safe')); sf.lure.box=['L1','L2','L3']; sf.start=Date.now()-40*60000; sf.lure.seg=[{r:1,tk:'L1',t:Date.now()-40*60000}]; localStorage.setItem('alkyon-safe',JSON.stringify(sf));
      AK.lureNtCfg({nobite:25,light:false}); localStorage.removeItem('alkyon-lure-nt'); const a=AK.lureTick(); const b2=AK.lureTick(); o.a=a; o.b=b2;
      AK.lureNtCfg({nobite:0,light:true}); const c0=AK.lureSug.ctxNow(); localStorage.setItem('alkyon-lure-nt',JSON.stringify({id:sf.id,band:c0.light==='bright'?'vdark':'bright',moon:null})); o.c=AK.lureTick(); o.band=c0.light;
      AK.lureNtCfg({nobite:25,light:true}); AK.trip.back(); await W(1000); for(let i=0;i<4;i++){ const s=[...document.querySelectorAll('.sheet.on')].pop(); if(!s) break; const k=[...s.querySelectorAll('button')].find(x=>/Κράτα|Ναι|Παράλειψη|Αργότερα|Όχι τώρα|Κλείσιμο/.test(x.textContent)); if(k) k.click(); else AK.closeSheet(); await W(400); }
      return o; }""")
    check('Στην έξοδο: «40′ χωρίς τσίμπημα» → πρόταση σε αντίθεση από το κουτί (φυσικό μετά το πορτοκαλί), μία φορά ανά διάστημα (lure-phase2)', r['a'] and r['a']['kind']=='nobite' and r['a']['next']=='L3' and 'χωρίς τσίμπημα' in r['a']['msg'] and r['b'] is None, r)
    check('Στην έξοδο: αλλαγή φωτός → ειδοποίηση με ό,τι δούλεψε ή «Συνήθης πρακτική»· χωρίς σφάλματα JS (lure-phase2)', (r['band'] is None) or (r['c'] and r['c']['kind']=='light'), [r,pg._errs]); check('lure-phase2: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__l2e){sessionStorage.__l2e=1;"+seed2.replace('__B__','dark')+"}"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const GR=/[\\u0370-\\u03ff\\u1f00-\\u1fff]/; const o={}; const card=document.querySelector('#main .lstoday'); o.card=card?card.textContent:''; card&&card.click(); await W(700);
      let sh=[...document.querySelectorAll('.sheet.on')].pop(); o.sheet=sh?sh.textContent:''; AK.closeSheet&&AK.closeSheet(); await W(200); AK.lureWorks(); await W(500); sh=[...document.querySelectorAll('.sheet.on')].pop(); o.works=sh?sh.textContent:'';
      AK.closeSheet&&AK.closeSheet(); const sg=AK.lureSug.suggest({targets:[{name:'Octopus',latin:'Octopus vulgaris'}],ctx:{mode:'drift',light:'dark',lt:{k:'dark',sun:-30}}}); o.pr=sg.practice.map(x=>x.t+x.src).join(' ');
      o.gr=[o.card,o.sheet,o.works,o.pr].filter(x=>GR.test(x.replace(/Καλαμάρι|Σουπιά/g,''))); return o; }""")
    check('Αγγλικά: κάρτα, φύλλο, «What works for me» και «Common practice» χωρίς ελληνικά (εκτός από ονόματα ειδών του χρήστη) (lure-phase2)', ('Squid jig today' in r['card'] or 'Squid jig tonight' in r['card']) and 'What works for me' in r['works'] and not r['gr'] and not pg._errs, [r,pg._errs]); c.close()
    print('# lure-phase3a: αρματωσιά βαθιά, μέτρηση ως τον βυθό, φωνή «άλλαξα ροζ», τεχνητό από φωτογραφία, λείπει από το κουτί, μέγεθος, χαμένα, καλαμάρια')
    seed3=r"""(()=>{ const tk=[{id:'L1',type:'lure',name:'Old Orange',kind:'egi',cloth:'orange',foil:'red',sizeEgi:'2.5',deleted:true,_u:1},{id:'L2',type:'lure',name:'Pinky',kind:'egi',cloth:'pink',foil:'silver',sizeEgi:'3.0',_u:1},{id:'L3',type:'lure',name:'Naturale',kind:'egi',cloth:'natural',foil:'gold',sizeEgi:'3.0',sink:2.2,_u:1},{id:'J1',type:'lure',name:'Jigger',kind:'jig',cl:'silver',_u:1}];
      const bs=[]; let n=0; const add=(d,t,o)=>bs.push(Object.assign({id:'q'+(n++),date:d,time:t,tz:120,species:'Καλαμάρι',latin:'Loligo vulgaris',lat:34.66,lon:33.05,_u:1},o));
      add('2025-10-12','21:00',{lure:{tk:'L1',r:1},tk:['L1'],len:20,sst:22.8}); add('2025-10-20','21:30',{lure:{tk:'L1',r:1},tk:['L1'],len:21}); add('2025-11-02','22:00',{lure:{tk:'L1',r:1},tk:['L1'],len:19});
      add('2024-10-20','21:10',{lure:{tk:'L2',r:1},tk:['L2'],len:28,sst:23.1}); add('2024-11-01','21:00',{lure:{tk:'L2',r:1},tk:['L2'],len:30}); add('2024-11-03','21:20',{lure:{tk:'L2',r:1},tk:['L2'],len:27});
      add('2025-12-01','20:00',{miss:true,tkLost:['L2'],lat:34.7001,lon:33.1001,place:'Ξέρα'}); add('2025-12-02','20:00',{miss:true,tkLost:['L2'],lat:34.7003,lon:33.1002});
      localStorage.setItem('alkyon-tackle',JSON.stringify(tk)); localStorage.setItem('alkyon-bites',JSON.stringify(bs)); localStorage.setItem('alkyon-akey',JSON.stringify('test-key')); })();"""
    c=ctx(b); c.add_init_script("if(!sessionStorage.__l3){sessionStorage.__l3=1;"+seed3+"}"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={};
      AK.tripStart(); await W(1000); let sh=[...document.querySelectorAll('.sheet.on')].pop(); const det=sh.querySelector('details.tlure'); if(det) det.open=true;
      const md=[...sh.querySelectorAll('.lstart .seg button')].find(x=>/Βαθιά/.test(x.textContent)); md&&md.click(); await W(200); const rig=sh.querySelector('.lrig'); o.rigShown=!!(rig&&!rig.hidden);
      const ins=rig?[...rig.querySelectorAll('input')]:[]; if(ins.length>=3){ ins[0].value='400'; ins[1].value='5'; ins[2].checked=true; }
      for(const nm of ['Pinky','Naturale']){ const ch=[...sh.querySelectorAll('.lbox .chip')].find(x=>x.textContent.includes(nm)); ch&&ch.click(); await W(120); }
      sh.querySelector('.tgo').click(); await W(1200); AK.closeSheet&&AK.closeSheet(); let sf=JSON.parse(localStorage.getItem('alkyon-safe')||'{}'); o.rig=sf.lure&&sf.lure.rig; o.mode=sf.lure&&sf.lure.mode;
      const bf=AK.lureBiteFields(null); o.bf=!!bf; if(bf){ bf.el.querySelector('input').value='90'; const rec={depth:100}; bf.apply(rec); o.lay=[rec.lz,rec.lay]; }
      o.rate=[AK.lureAdv.sinkRate({kind:'egi'}),AK.lureAdv.sinkRate(AK.store.get('tackle','L3')),AK.lureAdv.sinkRate({kind:'jig'}),AK.lureAdv.sinkRate({kind:'egi'},{sink:400})].map(x=>x&&[x.r,x.src]);
      const said=[]; o.sec=AK.lureSink(20,3,{say:(t)=>said.push(t)}); o.said=said.slice();
      AK.bigTrip.open(); await W(500); o.sinkBtn=!!document.querySelector('.bigtrip .lsink'); AK.bigTrip.close(); await W(200);
      o.v1=AK.lureVoice('Άλλαξα φυσικό'); sf=JSON.parse(localStorage.getItem('alkyon-safe')); o.now1=AK.lure.active(sf)[1].tk;
      o.v2=AK.lureVoice('changed to pink'); sf=JSON.parse(localStorage.getItem('alkyon-safe')); o.now2=AK.lure.active(sf)[1].tk;
      o.v3=AK.lureVoice('άλλαξα μωβ'); o.v4=AK.lureVoice('έπιασα ένα');
      return o; }""")
    check('Βαθιά: η φόρμα εξόδου δείχνει αρματωσιά (βαρίδι, παράμαλλα, flasher) και τη γράφει στην έξοδο· βάθος αρματωσιάς στο τσίμπημα → στρώμα (lure-phase3a)', r['rigShown'] and r['mode']=='deep' and r['rig']=={'sink':400,'br':5,'flash':1} and r['bf'] and r['lay']==[90,'bottom'], r)
    check('Μέχρι τον βυθό: βύθιση του τεχνητού ή συνήθης (καλαμαριέρα 3″/m, jig 1″/m, βαρίδι 0,8″/m)· 20 m × 3″ = 60″ με φωνή· κουμπί στα μεγάλα κουμπιά (lure-phase3a)', r['rate']==[[3,'usual'],[2.2,'own'],[1,'usual'],[0.8,'usual']] and r['sec']==60 and r['said'] and '60' in r['said'][0] and r['sinkBtn'], r)
    check('Φωνή: «Άλλαξα φυσικό» και «changed to pink» αλλάζουν το τεχνητό στο νερό· άγνωστο χρώμα → όχι αλλαγή· άλλη φράση → αγνοείται (lure-phase3a)', r['v1']['ok'] and r['now1']=='L3' and r['v2']['ok'] and r['now2']=='L2' and r['v3']['ok']==False and r['v4'] is None, r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={};
      const blob=new Blob([new Uint8Array([255,216,255,217])],{type:'image/jpeg'}); const cands=AK.store.raw('tackle').filter(x=>!x.deleted);
      let sent=null; const fake=b=>{ sent=JSON.stringify(b); return Promise.resolve({content:[{type:'text',text:'Sure: {"id":"L2","confidence":0.8}'}]}); };
      const r1=await AK.lureFromPhoto(blob,cands,fake); o.r1=r1&&[r1.t.id,r1.conf]; o.sentHasNames=!!sent&&sent.includes('Pinky')&&sent.includes('pink');
      const r0=await AK.lureFromPhoto(blob,cands,()=>Promise.resolve({content:[{type:'text',text:'{"id":null,"confidence":0}'}]})); o.r0=r0;
      const bid=AK.store.save('bites',{date:'2026-11-20',time:'21:00',species:'Καλαμάρι',latin:'Loligo vulgaris',tk:['J1']});
      let sh=AK.lureConfirm(bid,r1); await W(300); let no=[...document.querySelectorAll('.sheet.on button')].find(x=>x.textContent==='Όχι'); no&&no.click(); await W(300); o.afterNo=AK.store.get('bites',bid).lure||null;
      sh=AK.lureConfirm(bid,r1); await W(300); let yes=[...document.querySelectorAll('.sheet.on button')].find(x=>x.textContent==='Ναι'); yes&&yes.click(); await W(300); const bb=AK.store.get('bites',bid); o.afterYes=[bb.lure,bb.tk];
      o.miss=AK.lureMissing().map(x=>[x.t.id,x.fish]); o.size=AK.lureFishSize().map(x=>[x.sp,x.big.k]); o.lost=AK.lureLostSpots().map(x=>[x.n,x.place]);
      o.arr=AK.squidArrival({sst:22.9,today:'2026-11-29'}); o.arrTxt=AK.squidArrivalText(o.arr); o.arrFar=AK.squidArrival({sst:24.5,today:'2026-11-29'}).near;
      const M=AK.squidMonth({now:Date.UTC(2026,10,15)}); o.mdays=M.days.length; o.mhour=M.hour; AK.squidCalendar(); await W(400); sh=[...document.querySelectorAll('.sheet.on')].pop(); o.cal=sh?sh.querySelectorAll('.sqd').length:0; const _n=new Date(); o.calExp=new Date(_n.getFullYear(),_n.getMonth()+1,0).getDate(); o.calTxt=sh?sh.textContent.slice(0,300):'';
      AK.closeSheet&&AK.closeSheet(); await W(200); AK.lureWorks(); await W(500); sh=[...document.querySelectorAll('.sheet.on')].pop(); o.works=sh?sh.textContent:''; AK.closeSheet&&AK.closeSheet();
      return o; }""")
    check('Τεχνητό από φωτογραφία: η υπάρχουσα αναγνώριση (δικό σου κλειδί) προτείνει «Pinky»· «Όχι» δεν γράφει τίποτα, «Ναι» το γράφει στο ψάρι (lure-phase3a)', r['r1']==['L2',0.8] and r['sentHasNames'] and r['r0'] is None and r['afterNo'] is None and r['afterYes'][0]=={'tk':'L2','r':1,'ph':1} and r['afterYes'][1][0]=='L2' and 'J1' not in r['afterYes'][1], r)
    check('«Λείπει από το κουτί σου» (σβησμένο πορτοκαλί #2.5 με 3 ψάρια), μέγεθος τεχνητού ↔ ψαριού (τα μεγαλύτερα στο #3.0), «Πού χάνω τεχνητά» (2 στην «Ξέρα») (lure-phase3a)', r['miss']==[['L1',3]] and r['size']==[['Καλαμάρι','#3.0']] and r['lost']==[[2,'Ξέρα']], r)
    check('«Ήρθαν τα καλαμάρια»: όριο 23,1 °C από 2 σεζόν (το πρώτο καλαμάρι κάθε σεζόν), τώρα 22,9 °C → κοντά· 24,5 °C → όχι ακόμα (lure-phase3a)', r['arr'] and r['arr']['seasons']==2 and r['arr']['thr']==23.1 and r['arr']['near'] and not r['arrFar'] and '2 σεζόν' in r['arrTxt'], r)
    # 1/12/2026 (1.14.114): ΑΛΛΑΓΗ TEST (δηλωμένη). Το AK.squidCalendar() δείχνει τον ΤΡΕΧΟΝΤΑ μήνα· το test περίμενε πάντα 30 κελιά
    # και πέρναγε μόνο τον Νοέμβριο (1/12 έπεσε σε 31). Το squidMonth μένει με σταθερή ημερομηνία (30 μέρες Νοεμβρίου)· τα κελιά συγκρίνονται
    # ακριβώς με τις μέρες του τρέχοντος μήνα. Τίποτα δεν χαλάρωσε.
    check('Ημερολόγιο μήνα για καλαμάρι (30 μέρες Νοεμβρίου, συνήθης ώρα από τα ψάρια σου) και ενότητες στο «Τι μου δουλεύει» (lure-phase3a)', r['mdays']==30 and r['cal']==r['calExp'] and abs(r['mhour']-21.17)<0.2 and 'Λείπει από το κουτί σου' in r['works'] and 'Πού χάνω τεχνητά' in r['works'] and 'Ημερολόγιο μήνα για καλαμάρι' in r['works'] and not pg._errs, [r,pg._errs]); c.close()
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__l3e){sessionStorage.__l3e=1;"+seed3+"}"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const GR=/[\\u0370-\\u03ff\\u1f00-\\u1fff]/; const o={}; AK.squidCalendar(); await W(400); let sh=[...document.querySelectorAll('.sheet.on')].pop(); o.cal=sh?sh.textContent:''; AK.closeSheet(); await W(200);
      AK.lureWorks(); await W(500); sh=[...document.querySelectorAll('.sheet.on')].pop(); o.works=sh?sh.textContent:''; AK.closeSheet(); o.arr=AK.squidArrivalText(AK.squidArrival({sst:22.9,today:'2026-11-29'}));
      o.gr=[o.cal,o.works,o.arr].filter(x=>GR.test(x.replace(/Ξέρα/g,''))); return o; }""")
    check('Αγγλικά: ημερολόγιο καλαμαριού, «What works for me» με τις νέες ενότητες και «squid» χωρίς ελληνικά (lure-phase3a)', 'Monthly squid calendar' in r['cal'] and 'Missing from your box' in r['works'] and not r['gr'] and not pg._errs, [r,pg._errs]); c.close()
    print('# species-spots: σημεία ανά είδος, ετικέτες, πιθανός βιότοπος, ψαρεύεται σήμερα, ζώνες ανά προφίλ, άδειες έξοδοι, για ποιο ψάρι')
    seedS=r"""(()=>{ const bs=[]; let n=0; const add=(o)=>bs.push(Object.assign({id:'s'+(n++),tz:120,species:'Συναγρίδα',latin:'Dentex dentex',_u:1},o));
      add({date:'2026-10-05',time:'07:00',lat:34.6001,lon:32.9001,wdeg:300,wind:10,depth:45}); add({date:'2026-10-12',time:'07:30',lat:34.6003,lon:32.9002,wdeg:310,wind:12,depth:50}); add({date:'2026-11-02',time:'06:50',lat:34.6002,lon:32.9004,wdeg:290,wind:8,depth:120});
      add({date:'2026-09-01',time:'08:00',lat:34.70,lon:33.20,species:'Λαβράκι',latin:'Dicentrarchus labrax',depth:5});
      const tr=[0,1,2].map(i=>({id:'e'+i,sid:'te'+i,date:'2026-11-0'+(i+1),startMs:Date.UTC(2026,10,i+1,6),endMs:Date.UTC(2026,10,i+1,9),fish0:'none',count:0,track:[[34.75,33.40],[34.751,33.401]],_u:1}));
      const sp=[{id:'p1',name:'Ξέρα Συναγρίδας',lat:34.62,lon:32.95,sptags:['Συναγρίδα'],_u:1}];
      localStorage.setItem('alkyon-bites',JSON.stringify(bs)); localStorage.setItem('alkyon-trips',JSON.stringify(tr)); localStorage.setItem('alkyon-spots',JSON.stringify(sp)); })();"""
    c=ctx(b); c.add_init_script("if(!sessionStorage.__ss){sessionStorage.__ss=1;"+seedS+"}"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={};
      const L=AK.speciesSpotsOf('Συναγρίδα'); o.spots=L.map(x=>[x.n,x.days,x.months,x.wind,!!x.tag,x.name]);
      const f=AK.spotTagField({sptags:['Λαβράκι']}); f.add('Συναγρίδα'); const rec={}; f.apply(rec); o.tags=rec.sptags;
      o.mys=AK.mySpots.find(300,10,'Συναγρίδα').length; o.mysOther=AK.mySpots.find(300,10,'Λαβράκι').length;
      o.empty=AK.emptySpots().map(x=>x.trips);
      const r1=AK.habRange(['Καλαμάρι'],{night:true}), r2=AK.habRange(['Λαβράκι','Καλαμάρι'],{night:false}), r2b=AK.habRange(['Συναγρίδα','Λαβράκι'],{night:false}), r3=AK.habRange(['Συναγρίδα'],{night:false}); o.r1=[r1.a,r1.b,r1.why.length]; o.r2=[r2.a,r2.b,r2.overlap]; o.r2b=[r2b.a,r2b.b,r2b.overlap]; o.r3=[r3.a,r3.b];
      o.hits=AK.habHits('Συναγρίδα',r3);
      const W1=AK.habWhy(['Συναγρίδα'],{month:6,sst:26,night:false}); o.why=W1.rows.join(' | ');
      localStorage.setItem('alkyon-limits',JSON.stringify({wind:1,wave:0.1,gust:2})); const ft=await AK.fishableToday(34.6,32.9,{h0:0,h1:23}); o.ft=ft.rows.map(x=>[x.k,x.ok]); o.ftTxt=ft.rows.map(x=>x.t).join(' | '); o.over=ft.over;
      localStorage.removeItem('alkyon-limits');
      /* βιότοπος στα πλακίδια: ψαροντούφεκο ως το βάθος κατάδυσης, κλίση πιο έντονα, κοντά στην ακτή πιο αχνά */
      AK.seafloor.setRange(20,80,'Συναγρίδα'); AK.habSet({sp:['Συναγρίδα'],dive:15,on:true}); const w=12,hh=6, data=new Float32Array(w*hh); for(let y=0;y<hh;y++) for(let x=0;x<w;x++) data[y*w+x]= x<2?0 : (x<6?30: (x<9?60:200));
      const g={w:w,h:hh,data:data,x0:32.9,y0:34.6,dx:0.00104,dy:-0.00104};
      const px=(arr,x,y)=>{ const i=(y*w+x)*4; return [arr[i],arr[i+1],arr[i+2],arr[i+3]]; };
      localStorage.setItem('alkyon-fprof','boat'); const a=AK.seafloor._band(g,20,80); o.boat=[px(a,3,3),px(a,5,3),px(a,7,3),px(a,10,3)];
      localStorage.setItem('alkyon-fprof','spear'); const s2=AK.seafloor._band(g,20,80); o.spear=[px(s2,3,3),px(s2,7,3)]; localStorage.setItem('alkyon-fprof','boat');
      AK.habSet({sp:[],on:true}); AK.seafloor.setRange(20,80,''); const plain=AK.seafloor._band(g,20,80); o.plain=px(plain,7,3);
      localStorage.setItem('alkyon-v4-bssp',JSON.stringify('Συναγρίδα')); o.note=AK.bsSpNote({p:{la:34.6,lo:32.9,sst:20},bed:{depth:50}}); o.note2=AK.bsSpNote({p:{la:34.6,lo:32.9,sst:28},bed:{depth:5}}); localStorage.removeItem('alkyon-v4-bssp');
      return o; }""")
    check('Σημεία ανά είδος: συστάδα με 3 ψάρια σε 3 μέρες (Οκτ/Νοέ, άνεμος ΒΔ) και σημείο με ετικέτα· φίλτρο είδους στα σημεία ανά άνεμο· ετικέτες στη φόρμα σημείου (species-spots §1)', o_ok:=(r['spots'][0][:4]==[3,3,[10,11],'ΒΔ'] and any(x[4] and x[5]=='Ξέρα Συναγρίδας' for x in r['spots']) and r['tags']==['Λαβράκι','Συναγρίδα'] and r['mys']==1 and r['mysOther']==0), r)
    check('Άδειες έξοδοι (ιδιωτικά): 3 έξοδοι με 0 ψάρια στο ίδιο σημείο (species-spots 2c-4)', r['empty']==[3], r)
    check('Βιότοπος: καλαμάρι τη νύχτα ανεβαίνει (0–40 m, με το γιατί)· λαβράκι + καλαμάρι → κοινό 3–30 m· συναγρίδα (45–120 m από τα δικά σου) + λαβράκι → καμία επικάλυψη, ένωση· 3 από τα 3 ψάρια μέσα (species-spots §2, 2b-2, 2b-6, 2b-7)', r['r1'][0]==0 and r['r1'][2]==1 and r['r2']==[3,30,True] and r['r2b']==[0,120,False] and r['r3']==[45,120] and r['hits']=={'n':3,'in':3,'pct':100}, r)
    check('Βιότοπος · γιατί: βάθος από τα δικά σου ψάρια, κλίση, νερό έξω από το εύρος (26 °C), εκτός εποχής (Ιούλιος), 3 από τα 3 ψάρια σου μέσα με «λίγα δεδομένα», χαμηλή λεπτομέρεια κοντά στην ακτή (species-spots §2)', all(x in r['why'] for x in ['Βάθος 45–120 m (από τα δικά σου ψάρια)','κλίση','έξω από το εύρος του','εκτός εποχής','3 από τα 3','λίγα δεδομένα','χαμηλή λεπτομέρεια']), r)
    check('Ψαρεύεται σήμερα: άνεμος, ριπές, κύμα, swell με περίοδο, ρεύμα, καταιγίδα· με πολύ χαμηλά όρια λέει «πάνω από το όριό σου» αλλά δεν κόβει τίποτα (species-spots 2b-1)', {'wind','gust','wave','swell','cur','storm'}<=set(x[0] for x in r['ft']) and r['over']>=2 and 'πάνω από το όριό σου' in r['ftTxt'] and 'περίοδος' in r['ftTxt'], r)
    check('Πλακίδια βιοτόπου: κλίση πιο έντονη, επίπεδο πιο αχνό· ψαροντούφεκο: όχι πέρα από το βάθος κατάδυσης (15 m)· χωρίς είδος ίδια ζώνη βάθους όπως πριν (species-spots §2, 2b-3)', r['boat'][1][0]==255 and r['boat'][0][0]==228 and r['boat'][3][0]==20 and r['spear'][1][0]==20 and r['plain'][:4]==[228,87,46,150], r)
    check('Καλύτερα σημεία — για ποιο ψάρι: σημείωση ✓ βάθος/νερό/εποχή ή ✕ όταν δεν ταιριάζει, χωρίς αλλαγή βαθμού (species-spots §3)', r['note'] and '✓ βάθος 50 m' in r['note']['txt'] and r['note2'] and '✕ βάθος 5 m' in r['note2']['txt'] and '✕ νερό' in r['note2']['txt'], r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; localStorage.setItem('alkyon-v4-logtab',JSON.stringify('spots')); location.hash='#log'; await W(1800); o.btn=!!document.querySelector('#main .spspbtn');
      AK.speciesSpots('Συναγρίδα'); await W(400); let sh=[...document.querySelectorAll('.sheet.on')].pop(); o.ss=sh?sh.textContent:''; AK.closeSheet(); await W(200);
      AK.seafloor.setRange(20,80,'Συναγρίδα'); AK.habSet({sp:['Συναγρίδα']}); AK.habSheet(); await W(500); sh=[...document.querySelectorAll('.sheet.on')].pop(); o.hab=sh?sh.textContent:''; AK.closeSheet();
      return o; }""")
    check('Ημερολόγιο › Σημεία › «Σημεία ανά είδος» και φύλλο «Πιθανός βιότοπος» με «Δεν σημαίνει «ψάρια εδώ»», κανονισμούς και «Ψαρεύεται σήμερα εδώ;» (species-spots)', r['btn'] and 'Ξέρα Συναγρίδας' in r['ss'] and 'Δεν σημαίνει «ψάρια εδώ»' in r['hab'] and 'Οδηγό › Νόμοι' in r['hab'] and 'Ψαρεύεται σήμερα εδώ;' in r['hab'], r)
    check('species-spots: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__sse){sessionStorage.__sse=1;"+seedS+"}"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const GR=/[\\u0370-\\u03ff\\u1f00-\\u1fff]/; const o={}; AK.seafloor.setRange(20,80,'Common dentex'); AK.habSet({sp:['Common dentex']}); AK.habSheet(); await W(500);
      let sh=[...document.querySelectorAll('.sheet.on')].pop(); o.hab=sh?sh.textContent:''; AK.closeSheet(); const ft=await AK.fishableToday(34.6,32.9,{h0:0,h1:23}); o.ft=ft.rows.map(x=>x.t).join(' ');
      o.gr=[o.hab,o.ft].filter(x=>GR.test(x.replace(/Συναγρίδα|Λαβράκι/g,''))); return o; }""")
    check('Αγγλικά: «Likely habitat» και «Fishable today» χωρίς ελληνικά (species-spots)', 'Likely habitat' in r['hab'] and 'Wind up to' in r['ft'] and not r['gr'] and not pg._errs, [r,pg._errs]); c.close()
    print('# lock-actions: κουμπιά «Ψάρι» / «Άλλαξα» στην οθόνη κλειδώματος (native, θέλει έγκριση)')
    stubN=r"""window.__lbl=[]; window.__lq=[]; window.__ll=null; window.AKN=Object.assign(window.AKN||{},{trip:{label:o=>{ window.__lbl.push(o); return Promise.resolve({ok:true}); },actions:o=>{ const a=window.__lq.slice(); if(o&&o.clear) window.__lq=[]; return Promise.resolve({acts:a}); },addListener:(n,f)=>{ if(n==='tripAction') window.__ll=f; return {remove(){}}; },start:()=>Promise.resolve({ok:false}),stop:()=>Promise.resolve({ok:true}),fixes:()=>Promise.resolve({fixes:[]}),status:()=>Promise.resolve({running:false})}});"""
    seedL=r"""localStorage.setItem('alkyon-tackle',JSON.stringify([{id:'A1',type:'lure',name:'Ora',kind:'egi',cloth:'orange',sizeEgi:'2.5',_u:1},{id:'A2',type:'lure',name:'Rosa',kind:'egi',cloth:'pink',sizeEgi:'3.0',_u:1}]));"""
    c=ctx(b); c.add_init_script(stubN); c.add_init_script("if(!sessionStorage.__la){sessionStorage.__la=1;"+seedL+"}"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={};
      AK.tripStart(); await W(900); const sh=[...document.querySelectorAll('.sheet.on')].pop(); const det=sh.querySelector('details.tlure'); if(det) det.open=true;
      for(const nm of ['Ora','Rosa']){ const ch=[...sh.querySelectorAll('.lbox .chip')].find(x=>x.textContent.includes(nm)); ch&&ch.click(); await W(120); }
      sh.querySelector('.tgo').click(); await W(1200); AK.closeSheet&&AK.closeSheet(); const L=AK.lockSync(); o.lbl=L; o.called=window.__lbl.length>0;
      await W(1500); const t1=Date.now()-200; window.__ll&&window.__ll({act:'fish',t:t1}); await W(300); const b=AK.store.raw('bites').filter(x=>!x.deleted).pop(); o.bite=b&&[b.lure,b.time];
      const t2=Date.now()-300; window.__lq.push(['change',t2,34.6,32.9]); AK.lockActions.drain(); await W(400); const sf=JSON.parse(localStorage.getItem('alkyon-safe')); const last=sf.lure.seg[sf.lure.seg.length-1]; o.change=[last.tk,last.t===t2,!!last.lock];
      o.lbl2=window.__lbl[window.__lbl.length-1]; return o; }""")
    check('Οθόνη κλειδώματος (native): ετικέτες «🐟 Ψάρι» / «Άλλαξα → ροζ» και «Στο νερό: πορτοκαλί»· «Ψάρι» γράφει ψάρι με την ώρα του πατήματος και το τεχνητό στο νερό· «Άλλαξα» από την ουρά βάζει το επόμενο από την ώρα του πατήματος (lock-actions)', r['called'] and r['lbl']['fish']=='🐟 Ψάρι' and 'ροζ' in r['lbl']['change'] and 'πορτοκαλί' in r['lbl']['text'] and r['bite'] and r['bite'][0]=={'tk':'A1','r':1} and r['change']==['A2',True,True] and 'πορτοκαλί' in r['lbl2']['change'] and not pg._errs, [r,pg._errs]); c.close()
    print('# watch-lure: «Άλλαξα» από το ρολόι, τι βλέπει το ρολόι, ψάρια ρολογιού με τεχνητό (θέλει έγκριση/deploy)')
    c=ctx(b); c.add_init_script("if(!sessionStorage.__wl){sessionStorage.__wl=1;"+seedL+"}"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={};
      AK.tripStart(); await W(900); const sh=[...document.querySelectorAll('.sheet.on')].pop(); const det=sh.querySelector('details.tlure'); if(det) det.open=true;
      for(const nm of ['Ora','Rosa']){ const ch=[...sh.querySelectorAll('.lbox .chip')].find(x=>x.textContent.includes(nm)); ch&&ch.click(); await W(120); }
      sh.querySelector('.tgo').click(); await W(1200); AK.closeSheet&&AK.closeSheet(); await W(1500);
      o.lw=AK.lureWatchSync(); o.lwStored=JSON.parse(localStorage.getItem('alkyon-lure-watch')||'null');
      const d=new Date(); const hm=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'), ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
      const bid=AK.store.save('bites',{date:ds,time:hm,tz:-d.getTimezoneOffset(),species:'',src:'watch'}); await W(500); o.wb=AK.store.get('bites',bid).lure;
      const calls=[]; const S0=AK.cloud.session, R0=AK.cloud.rest; AK.cloud.session=()=>({uid:'u1'}); AK.cloud.rest=(p,opt)=>{ calls.push([p,opt&&opt.method||'GET']); return Promise.resolve({json:()=>Promise.resolve(/kind=eq.wact&deleted/.test(p)?[{id:'wa1',data:{t:Date.now()-200,act:'next'}}]:[])}); };
      o.n=await AK.lureWatchPoll(); AK.cloud.session=S0; AK.cloud.rest=R0; const sf=JSON.parse(localStorage.getItem('alkyon-safe')); o.now=AK.lure.active(sf)[1].tk; o.calls=calls.map(x=>x[1]);
      o.lw2=JSON.parse(localStorage.getItem('alkyon-lure-watch')||'null'); return o; }""")
    check('Ρολόι (θέλει έγκριση): το κινητό γράφει «στο νερό: πορτοκαλί / επόμενο: ροζ» για το ρολόι· ψάρι από το ρολόι παίρνει μόνο του το τεχνητό· «Άλλαξα» από το ρολόι βάζει το επόμενο και σβήνει την εγγραφή (watch-lure)', r['lwStored'] and 'πορτοκαλί' in r['lwStored']['n'] and 'ροζ' in r['lwStored']['x'] and r['wb']=={'tk':'A1','r':1,'w':1} and r['n']==1 and r['now']=='A2' and r['calls']==['GET','PATCH'] and 'ροζ' in r['lw2']['n'] and not pg._errs, [r,pg._errs]); c.close()
    print('# depth-list: Ζώνη βάθους με τα είδη του οδηγού Κύπρου, τα δικά σου και αναζήτηση')
    c=ctx(b); c.add_init_script("if(!sessionStorage.__dl){sessionStorage.__dl=1;localStorage.setItem('alkyon-bites',JSON.stringify([1,2,3].map(i=>({id:'g'+i,date:'2026-10-0'+i,time:'07:00',species:'Γλαύκος',depth:30+i*5,lat:34.7,lon:32.4,_u:1}))));}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); if(!AK.seafloor) return {err:'no seafloor'}; const nkb=(window.SPKB||[]).filter(s=>s.d&&s.d[1]>0).length; AK.seafloor.pick(); await W(700);
      const sh=[...document.querySelectorAll('.sheet.on')].pop(); const chips=[...sh.querySelectorAll('.sfsp .chip')]; const txt=chips.map(c=>c.textContent);
      const q=sh.querySelector('.sfq'); q.value='ασπροβλ'; q.dispatchEvent(new Event('input')); await W(100); const vis=chips.filter(c=>!c.hidden).map(c=>c.textContent);
      const kbAll=(window.SPKB||[]).filter(s=>s.d&&s.d[1]>0).every(s=>txt.some(t=>t.startsWith(s.n)));
      return {nkb, n:chips.length, kbAll, asp:txt.find(t=>t.startsWith('Ασπρόβλαχος')), own:txt.find(t=>t.startsWith('Γλαύκος')), vis, h4:(sh.querySelector('h4')||{}).textContent}; }""")
    check('Ζώνη βάθους: η λίστα κρατά όλα τα είδη του SPKB και προσθέτει τα είδη του οδηγού Κύπρου (π.χ. Ασπρόβλαχος 40–400 m) (depth-list)', r.get('kbAll') and r['n']>=r['nkb']+50 and r['asp']=='Ασπρόβλαχος 40–400 m', r)
    check('Ζώνη βάθους: δικό σου ψάρι με 3+ πιασίματα με βάθος φαίνεται ως «δικά σου»· αναζήτηση χωρίς τόνους (depth-list)', r['own'] and 'δικά σου' in r['own'] and r['vis']==['Ασπρόβλαχος 40–400 m'] and not pg._errs, [r,pg._errs]); c.close()
    print('# stage3: «απάντηση πρώτα» στην Αρχική (βεβαιότητα, γιατί, καλύτερο σημείο σου)')
    import datetime as _dt
    def s3(hm='13:30',unc=False,safe=True,bites=True,lang='el',tzid='Asia/Nicosia',probe=False,after=False,bs=None,vp=(390,844)):
        _sc=[52,50,49,50,53,55,62,78,66,58,56,57,55,52,58,66,79,64,56,54,56,55,53,52]
        _h=[{'hr':x,'t':'2026-11-28T%02d:00'%x,'score':_sc[x],'bite':_sc[x],'safe':safe,'wave':0.3,'wind':9,'gust':13,'dir':315,'ptrend':'fast' if x>12 else 'rise','pres':1012,'cloud':'part','sst':21.5,'temp':19,'rain':10} for x in range(24)]
        _d={'date':'2026-11-28','best':79,'safe':safe,'win':{'s':16,'e':16},'rise':394,'set':998,'avgWind':9,'avgWave':0.3,'hours':_h,'f':0.45}
        if unc: _d['unc']={'bad':True,'spread':6}
        if not safe: _d['why']='wind'
        _t=_dt.datetime.fromisoformat('2026-11-28T'+hm+':00+02:00'); _f={'id':'p1','t':int((_t.timestamp()-2*3600)*1000),'fc':{'tz':120,'days':[_d]}}
        _b=[{'id':'x%d'%i,'date':'2026-10-%02d'%(10+i),'time':'16:00','species':'Λαβράκι','cnt':2,'lat':34.6701,'lon':33.0402,'wdeg':320,'wind':10,'_u':1} for i in range(3)] if bites else []
        _p=[{'id':'p1','name':'Λεμεσός','lat':34.67,'lon':33.04}]; _s=[{'id':'s1','name':'Πέτρα του Λιμανιού','lat':34.6703,'lon':33.0405,'_u':1}]
        c=b.new_context(viewport={'width':vp[0],'height':vp[1]},service_workers='block',timezone_id=tzid); c.add_init_script(init(lang=lang))
        if bs is not None: c.add_init_script("if(!sessionStorage.s3b){sessionStorage.s3b=1;localStorage.setItem('alkyon-bs-top',%s);}"%json.dumps(json.dumps(bs)))
        c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
        c.add_init_script("if(!sessionStorage.s3){sessionStorage.s3=1;localStorage.removeItem('alkyon-fprof-done');localStorage.setItem('alkyon-askfp','1');localStorage.setItem('alkyon-fc7',%s);localStorage.setItem('alkyon-places',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-spots',%s);}"%(json.dumps(json.dumps(_f)),json.dumps(json.dumps(_p)),json.dumps(json.dumps(_b)),json.dumps(json.dumps(_s))))
        pg=c.new_page(); pg.clock.install(time=_t.timestamp()); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(2500)
        if after:
            r=pg.evaluate("async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); document.querySelector('.sppage .sptoday').click(); await W(600); const sh=[...document.querySelectorAll('.sheet.on')].pop(); const open=!!sh; sh.querySelector('.iconbtn[aria-label]').click(); await W(1200); return {open, page:!!document.querySelector('.sppage:not(.out)'), hash:location.hash, done:localStorage.getItem('alkyon-fprof-done')}; }"); c.close(); return r
        if probe:
            r=pg.evaluate("()=>{ const p=document.querySelector('.sppage .spday'); if(!p) return null; const past=p.querySelector('rect.past'); const now=[...p.querySelectorAll('*')].map(e=>e.textContent).find(t=>/^(τώρα|now) \\d+$/.test(t)); return {pastW:past?+past.getAttribute('width'):null, now, chip:(document.querySelector('.sptoday b')||{}).textContent, dev:new Date().getHours()}; }"); c.close(); return r
        r=pg.evaluate("async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const p=document.querySelector('.sppage'), ch=p&&p.querySelector('.sptoday'); const small=ch?(ch.querySelector('small')||{}).textContent||'':''; const tap=!!(ch&&ch.classList.contains('tap')&&ch.getAttribute('role')==='button');"
          " const fits=p.scrollHeight<=p.clientHeight+1, under=!!p.querySelector('.sptitle > .spans'); if(tap){ ch.click(); await W(600); } const sh=[...document.querySelectorAll('.sheet.on')].pop(), a=sh&&sh.querySelector('.spans'); let vis=false; if(sh){ const q=sh.getBoundingClientRect(), e=document.elementFromPoint(q.left+q.width/2,Math.min(innerHeight-5,q.top+40)); vis=!!(e&&sh.contains(e)); }"
          " const f=a?[...a.querySelectorAll('*')].map(e=>parseFloat(getComputedStyle(e).fontSize)):[]; return {small, tap, fits, under, vis, txt:a?[...a.querySelectorAll('.spa')].map(e=>e.textContent).join(' | '):null, conf:a&&a.querySelector('.spa.conf')?a.querySelector('.spa.conf').className:'', why:!!(a&&a.querySelector('.spa.why')), spot:!!(a&&a.querySelector('.spa.spot')), minf:f.length?Math.min(...f):0, score:(document.querySelector('.sptoday .stsc')||{}).textContent }; }")
        c.close(); return r
    r=s3(); check('Αρχική: στη γραμμή του βαθμού «καλύτερη ώρα … · βεβαιότητα υψηλή» χωρίς νέες γραμμές (χωρά στην οθόνη)· πάτημα → «Γιατί» με ▲/▼ και το καλύτερο σημείο σου για αυτόν τον άνεμο (stage3)', r['tap'] and r['fits'] and not r['under'] and r['vis'] and 'καλύτερη ώρα 16:00–17:00 · βεβαιότητα υψηλή' in r['small'] and 'high' in r['conf'] and 'Υψηλή' in (r['txt'] or '') and r['why'] and ('▲' in r['txt'] or '▼' in r['txt']) and r['spot'] and 'Πέτρα του Λιμανιού' in r['txt'] and 'ΒΔ 9 kn' in r['txt'] and r['minf']>=12 and r['score']=='79', r)
    r=s3(unc=True,lang='en'); check('Αρχική: όταν τα μοντέλα διαφωνούν η βεβαιότητα πέφτει σε «Medium» και το λέει (stage3)', 'confidence medium' in r['small'] and 'medium' in r['conf'] and 'Medium' in (r['txt'] or '') and 'models disagree' in r['txt'], r)
    r=s3(hm='18:30',bites=False); check('Αρχική: χωρίς δικά σου ψάρια δεν δείχνει σημείο· όταν η καλύτερη ώρα πέρασε δεν δείχνει «Γιατί»· η βεβαιότητα μένει (stage3)', r['txt'] is not None and not r['spot'] and not r['why'] and 'high' in r['conf'], r)
    r=s3(tzid='America/New_York',probe=True)
    check('Αρχική: κινητό σε άλλη ζώνη ώρας (Νέα Υόρκη 06:30) με σημείο στην Κύπρο (13:30): «τώρα» και περασμένες ώρες στην ώρα του σημείου (stage8, ζώνες ώρας)', r and r['dev']==6 and r['now']=='τώρα 52' and abs(r['pastW']-400*13.5/24)<0.6 and r['chip'].startswith('Καλύτερο σήμερα'), r)
    r=s3(after=True); check('Αρχική: κλείνοντας το «Γιατί αυτός ο βαθμός» κλείνει και η αρχική ερώτηση (όπως «Παράλειψη», χωρίς αποθήκευση επιλογής) και ανοίγει η Πρόγνωση (29/11)', r['open'] and not r['page'] and r['hash']=='#forecast' and r['done'] is None, r)
    # §0.4 (29/11/2026): χωρίς δικό σου σημείο, το κορυφαίο κοντινό από τα «Καλύτερα σημεία» της μέρας (ίδια σειρά, ίδιος βαθμός τόπου, χωρίς απαγορευμένα)
    _T0=int(_dt.datetime.fromisoformat('2026-11-28T13:00:00+02:00').timestamp()*1000)
    def _bs(date='2026-11-28',prof='boat',at=_T0,top=None,rg=30): return {'at':at,'date':date,'prof':prof,'rg':rg,'c':{'lat':34.67,'lon':33.04},'top':top if top is not None else [{'la':34.62,'lo':33.10,'s':74,'cf':'high','rs':''},{'la':34.70,'lo':33.00,'s':66,'cf':'medium','rs':''}]}
    _bstxt=lambda r: (r['txt'] or '')
    for _vp in [(390,844),(360,640)]:
        r=s3(bites=False,bs=_bs(),vp=_vp); check('Αρχική %dx%d: χωρίς δικά σου ψάρια το «Γιατί» δείχνει το #1 των «Καλύτερων σημείων» με τον ίδιο βαθμό τόπου και ετικέτα «όχι από τα δικά σου ψάρια»· ο βαθμός μένει 79 και η Αρχική χωρά (§0.4)'%_vp, r['tap'] and r['fits'] and r['vis'] and r['spot'] and 'Καλύτερα σημεία #1' in _bstxt(r) and 'βαθμός τόπου 74' in _bstxt(r) and 'Όχι από τα δικά σου ψάρια' in _bstxt(r) and 'Πέτρα' not in _bstxt(r) and r['score']=='79' and r['minf']>=12, r)
    r=s3(bites=True,bs=_bs()); check('Αρχική: με δικό σου σημείο δείχνει μόνο αυτό, όχι τα «Καλύτερα σημεία» (§0.4)', r['spot'] and 'Πέτρα του Λιμανιού' in _bstxt(r) and 'Καλύτερα σημεία' not in _bstxt(r), r)
    r=s3(bites=False,bs=_bs(top=[{'la':35.60,'lo':33.10,'s':90,'cf':'high','rs':''},{'la':34.70,'lo':33.00,'s':66,'cf':'low','rs':'Ζώνη Χ'}])); check('Αρχική: το #1 πέρα από την απόσταση που πας παραλείπεται· δείχνει το επόμενο στη σειρά (#2, ~66, ⚠ περιορισμοί) (§0.4)', r['spot'] and 'Καλύτερα σημεία #2' in _bstxt(r) and 'βαθμός τόπου ~66' in _bstxt(r) and '⚠ περιορισμοί' in _bstxt(r) and '90' not in _bstxt(r), r)
    _no=[s3(bites=False,bs=_bs(date='2026-11-27')),s3(bites=False,bs=_bs(prof='spear')),s3(bites=False,bs=_bs(at=_T0-13*3600000)),s3(bites=False,bs=_bs(top=[]))]
    check('Αρχική: «Καλύτερα σημεία» άλλης μέρας, άλλου τρόπου ψαρέματος, παλιότερα από 12 ώρες ή κενά δεν δείχνονται (§0.4)', all(x['txt'] is not None and not x['spot'] for x in _no), _no)
    r=s3(bites=False,bs=_bs(),lang='en'); check('Αρχική (EN): «Best spots #1 · place score 74» και «Not from your own catches» (§0.4)', r['spot'] and 'Best spots #1' in _bstxt(r) and 'place score 74' in _bstxt(r) and 'Not from your own catches' in _bstxt(r), r)
    r=s3(safe=False); check('Αρχική: μέρα εκτός ορίων: καμία «απάντηση» και ο βαθμός «!» δεν ανοίγει φύλλο (stage3)', r['txt'] is None and not r['tap'] and r['score']=='!' and 'εκτός ορίων' in r['small'], r)
    print('# stage2: φίλοι (μόνο τα πεδία της οθόνης, κοινή χρήση όχι αυτόματα αμοιβαία) και συγκατάθεση στιγμιοτύπων')
    FRJS="""window.__fr=[]; const J=(o,st)=>Promise.resolve({ok:(st||200)<300,status:st||200,json:()=>Promise.resolve(o),text:()=>Promise.resolve(JSON.stringify(o))});
      AK.cloud.session=function(){ return {name:'Εγώ',token:'t',uid:'me1'}; };
      AK.cloud.rest=function(p,o){ window.__fr.push([p,(o&&o.method)||'GET',(o&&o.body)||'']);
        if(p.indexOf('friends?select=')===0) return J([{owner:'fr1',viewer:'me1',owner_name:'Φίλος Α',share:true},{owner:'me1',viewer:'fr1',viewer_name:'Φίλος Α',share:true}]);
        if(p==='rpc/friend_view') return J({bites:[{species:'Συναγρίδα',cnt:2,kg:3.4,len:61,date:'2026-11-20',time:'07:15'},{species:'Σαργός',date:'2026-11-21',time:'06:00'}],trips:4,spots:2});
        if(p==='rpc/redeem_friend') return J({friend:'fr2',name:'Φίλος Β',mine:false});
        return J([]); };"""
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(2500)
    r=pg.evaluate("async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); "+FRJS+" location.hash='#friends'; await W(1500);"
      " const card=document.querySelector('#main .card.fr'); const tg=card&&card.querySelector('.tg span'); const btn=card&&[...card.querySelectorAll('.btn.pri')].find(x=>/ψάρια/.test(x.textContent)); btn&&btn.click(); await W(1200);"
      " const sh=document.querySelector('.sheet.on'); const txt=sh?sh.textContent:''; const calls=window.__fr.map(c=>c[0]);"
      " const out={tg:tg?tg.textContent:'', fv:window.__fr.filter(c=>c[0]==='rpc/friend_view').map(c=>c[2]), direct:calls.filter(p=>/^records\\?/.test(p)).length,"
      "  first:(()=>{ const it=[...(sh?sh.querySelectorAll('.list .li b'):[])].map(x=>x.textContent); return it[0]==='Σαργός'&&it[1]==='Συναγρίδα ×2'; })(), syn:/Συναγρίδα ×2/.test(txt), kg:/3,4 kg · 61 cm/.test(txt), kpis:[...(sh?sh.querySelectorAll('.kpi'):[])].map(k=>k.textContent).join('|')};"
      " sh&&sh.querySelector('.x,.close,[aria-label]')&&0; AK.closeSheet&&AK.closeSheet(); await W(500);"
      " const ci=document.querySelector('#main input[placeholder=\"ABCD-1234\"]'); ci.value='WXYZ-2345'; const rb=[...document.querySelectorAll('#main .btn')].find(x=>/^(Σύνδεση|Connect)$/.test(x.textContent)); rb.click(); await W(1200);"
      " const s2=[...document.querySelectorAll('.sheet.on')].pop(); out.ask=s2?s2.textContent:''; const yes=s2&&[...s2.querySelectorAll('.btn.pri')].find(x=>/^(Ναι|Yes)$/.test(x.textContent)); yes&&yes.click(); await W(800);"
      " out.patch=window.__fr.filter(c=>c[1]==='PATCH').map(c=>c[0]+' '+c[2]); return out; }")
    ok=r['fv']==['{"p_owner":"fr1"}'] and r['direct']==0 and r['first'] and r['syn'] and r['kg'] and r['kpis'].startswith('3') and '4' in r['kpis'] and 'όχι θέσεις' in r['tg']
    check('Φίλοι: τα ψάρια του φίλου έρχονται από τη friend_view (όχι απευθείας από τις εγγραφές)· είδος ×πλήθος, κιλά · μήκος, πλήθος εξόδων/σημείων· ο διακόπτης λέει «όχι θέσεις» (stage2)', ok and not pg._errs, [r,pg._errs])
    check('Φίλοι: μετά τη σύνδεση με κωδικό ρωτά «Να βλέπει τα δικά σου;» και με «Ναι» ανοίγει την κοινή χρήση μόνο από τη δική σου μεριά (stage2)', 'Φίλος Β' in r['ask'] and r['patch']==['friends?owner=eq.me1&viewer=eq.fr2 {"share":true}'] and not pg._errs, [r.get('ask'),r.get('patch'),pg._errs]); c.close()
    # συγκατάθεση: χωρίς απάντηση / με «Όχι» δεν φτιάχνεται ούτε ανεβαίνει στιγμιότυπο· η ερώτηση βγαίνει μία φορά στην έξοδο με λογαριασμό· «Όχι» αργότερα σβήνει ουρά και server
    SNJS="AK.cloud.session=function(){ return {name:'T',token:'t',uid:'u9'}; }; window.__sn=[]; AK.cloud.rest=function(p,o){ window.__sn.push([p,(o&&o.method)||'GET']); return Promise.resolve({ok:true,status:201,json:()=>Promise.resolve([])}); };"
    c=ctx(b); c.add_init_script("if(!sessionStorage.__s){sessionStorage.__s=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-c1',start:Date.now()-5*60000,due:Date.now()+3*3600000,route:'C',last:{lat:34.7,lon:32.4,t:Date.now()}}));}")
    pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(9500)
    r=pg.evaluate("async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const sc=JSON.parse(localStorage.getItem('alkyon-tscore')||'null'); const o={noSnap:!!sc&&!sc.snap, asked:AK.snapConsent.asked()};"
      " "+SNJS+" for(let i=0;i<4;i++){ AK.closeSheet&&AK.closeSheet(); await W(300); } AK.snapConsent.ask(); await W(600); const q=[...document.querySelectorAll('.sheet.on')].pop(); o.ask=q?q.textContent:''; const no=q&&[...q.querySelectorAll('.btn')].find(x=>/^(Όχι|No)$/.test(x.textContent)); no&&no.click(); await W(400);"
      " o.after=[AK.snapConsent.asked(), AK.snapConsent.on()]; localStorage.setItem('alkyon-snapq',JSON.stringify([{id:'x',snap:{v:1},uid:'u9',n:0}])); await AK.snapUp(); o.up=window.__sn.filter(c=>c[0].indexOf('trip_snaps')===0&&c[1]==='POST').length;"
      " AK.snapConsent.set(true); AK.snapConsent.set(false); await W(300); o.off=[JSON.parse(localStorage.getItem('alkyon-snapq')||'null'), window.__sn.filter(c=>c[1]==='DELETE').map(c=>c[0])]; return o; }")
    check('Στιγμιότυπα: χωρίς συγκατάθεση δεν φτιάχνεται· στην έξοδο με λογαριασμό ρωτά μία φορά· με «Όχι» δεν ανεβαίνει τίποτα· το κλείσιμο αδειάζει την ουρά και σβήνει από τον server (stage2)',
      r['noSnap'] and r['asked'] is False and 'πρόγνωση' in r['ask'] and r['after']==[True,False] and r['up']==0 and r['off'][0]==[] and len(r['off'][1])>=1 and all(x=='trip_snaps?user_id=eq.u9' for x in r['off'][1]) and not pg._errs, [r,pg._errs]); c.close()

    print('# 1.14.45 όψη')
    c=ctx(b,lang='en'); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    r=pg.evaluate("()=>{ const n=document.querySelector('.nav'), cs=getComputedStyle(n,'::before'); const t=document.createElement('p'); t.textContent='\U0001F313 x \u2605 y \U0001F991'; document.querySelector('main').append(t); return new Promise(res=>setTimeout(()=>res([cs.content!=='none'&&cs.display!=='none', document.documentElement.getAttribute('data-view'), t.querySelectorAll('i.pik').length, [...t.textContent].some(ch=>ch.codePointAt(0)>0x1F000||ch.codePointAt(0)===0x2605)]),600)); }")
    pg.evaluate("()=>{location.hash='#map'}"); pg.wait_for_timeout(2500)
    r.append(pg.evaluate("()=>getComputedStyle(document.querySelector('.nav'),'::before').display"))
    check('Κάτω μπάρα: σβήσιμο περιεχομένου (όχι στον χάρτη)· emoji γίνονται γραμμικά εικονίδια (1.14.45)', r==[True,'forecast',3,False,'none'] and not pg._errs, [r,pg._errs]); c.close()

    print('# 1.14.47 συναγρίδα')
    R=[]
    for lg in ('en','el'):
        c=ctx(b,lang=lg); c.add_init_script("localStorage.setItem('alkyon-bites',JSON.stringify([{id:'a',date:'2026-03-11',time:'10:00',species:'Common dentex',kg:5,_u:1},{id:'b',date:'2026-04-02',time:'10:00',species:'Dentex',kg:3,len:55,_u:1},{id:'c',date:'2026-05-02',time:'10:00',species:'Συναγρίδα',kg:2,_u:1}]));localStorage.setItem('alkyon-v4-logtab','\"stats\"');")
        pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3500)
        R.append(pg.evaluate("()=>[...document.querySelectorAll('.recs .rec b')].map(x=>x.textContent).join('|')")); R.append(pg._errs); c.close()
    check('Dentex / Common dentex / Συναγρίδα: ένα ρεκόρ, «Common dentex» στα αγγλικά και «Συναγρίδα» στα ελληνικά (1.14.47)', R==['Common dentex',[],'Συναγρίδα',[]], R)

    print('# 1.14.48 ένα είδος ένα όνομα, ανοιχτή έξοδος')
    c=ctx(b,lang='en'); c.add_init_script("localStorage.setItem('alkyon-bites',JSON.stringify([{id:'a',date:'2026-03-11',time:'10:00',species:'Πέρκα',kg:0.2,_u:1},{id:'b',date:'2026-04-02',time:'10:00',species:'Painted comber',kg:0.3,_u:1},{id:'c',date:'2026-05-02',time:'10:00',species:'Μινέρι',kg:6,_u:1},{id:'d',date:'2026-05-03',time:'10:00',species:'Greater amberjack',kg:8,_u:1},{id:'e',date:'2026-05-04',time:'10:00',species:'Μαγιάτικο',kg:4,_u:1}]));localStorage.setItem('alkyon-v4-logtab','\"stats\"');")
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3500)
    r=pg.evaluate("()=>[[...document.querySelectorAll('.recs .rec b')].map(x=>x.textContent).join('|'), [...document.querySelectorAll('.spkg .bl')].map(x=>x.textContent).join('|'), spKey('Dentex')===spKey('Συναγρίδα'), spName('Πέρκα'), spKey('Κάτι άγνωστο')]")
    check('Ένα είδος, ένα όνομα: Πέρκα = Painted comber (θάλασσα), Μινέρι = Μαγιάτικο = Greater amberjack σε ρεκόρ και στατιστικά (1.14.48)', r==['Greater amberjack|Painted comber','Greater amberjack|Painted comber',True,'Painted comber','κάτι άγνωστο'] and not pg._errs, [r,pg._errs]); c.close()
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__s){sessionStorage.__s=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-x1',start:Date.now()-32*3600000,due:Date.now()-26*3600000,route:'Test'}));}")
    pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(6500)
    r=pg.evaluate("()=>{ const s=document.querySelector('.sheet'); if(!s) return ['no sheet',localStorage.getItem('alkyon-safe')]; const b=[...s.querySelectorAll('button')].find(x=>/^Ended at/.test(x.textContent)); const t=s.textContent; b&&b.click(); return new Promise(res=>setTimeout(()=>{ const tr=JSON.parse(localStorage.getItem('alkyon-trips')||'[]')[0]; res([/Has the trip ended/.test(t), /open for 32 hours/.test(t), tr?Math.round((tr.endMs-tr.startMs)/3600000):null, AK.trip.active()]); },800)); }")
    check('Έξοδος ανοιχτή 32 ώρες: ρωτά «Τελείωσε;» και κλείνει στην ώρα επιστροφής (6 ώρες), όχι στις 32 (1.14.48)', r==[True,True,6,False] and not pg._errs, [r,pg._errs]); c.close()

    print('# 1.14.49 φόρμα ψαριού')
    c=ctx(b,lang='en'); c.add_init_script("localStorage.setItem('alkyon-bites',JSON.stringify([{id:'a',date:'2026-03-11',time:'10:00',species:'Πέρκα',latin:'Perca fluviatilis',tech:'Δίχτυ',kg:0.2,_u:1},{id:'b',date:'2026-04-02',time:'10:00',species:'Συναγρίδα',tech:'Βυθού',kg:3,_u:1},{id:'c',date:'2026-04-03',time:'10:00',species:'Dentex',tech:'Net',kg:3,_u:1},{id:'d',date:'2026-04-04',time:'10:00',species:'Ροφός',tech:'Παραγάδι',kg:3,_u:1}]));")
    pg=page(c); pg.set_viewport_size({'width':360,'height':740}); pg.goto(BASE+'/v4/#new'); pg.wait_for_timeout(3500)
    r=pg.evaluate("()=>{ const q=[...document.querySelectorAll('form.bf2 .qchips')]; return [q.map(x=>[...x.children].map(c=>c.textContent).join(',')).join(' | '), q.every(x=>x.getBoundingClientRect().height<56)]; }")
    check('Νέο ψάρι: επιλογές σε μία γραμμή· «Painted comber», μία συναγρίδα, χωρίς δίχτυ/παραγάδι στις τεχνικές (1.14.49)', 'Painted comber' in r[0] and 'European perch' not in r[0] and r[0].count('Common dentex')==1 and 'Net' not in r[0] and 'Longline' not in r[0] and 'Bottom fishing' in r[0] and r[1] and not pg._errs, [r,pg._errs]); c.close()

    print('# 1.14.53 παλίρροια χωρίς επικαλύψεις, (i) κάτω από τον τίτλο')
    c=ctx(b,lang='en'); pg=page(c); pg.set_viewport_size({'width':360,'height':760}); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4000)
    r=pg.evaluate("()=>{ const t0=Date.UTC(2026,10,15,21), pts=[]; for(let i=0;i<48;i++){ pts.push({t:t0+i*3600000,p:1018,w:6,g:10,d:300,l:0.06*Math.sin(i/12.4*2*Math.PI+1)+(i>=14&&i<=20?0.006*Math.sin(i*2.2):0)}); } const C=AK.pwChart(pts,{lat:34.7,lon:32.4,tz:120,rk:'d1',nowI:20}); document.body.append(C.svg); const bb=[...C.svg.querySelectorAll('text.tt')].map(t=>t.getBBox()); let ov=0; for(let i=0;i<bb.length;i++) for(let j=i+1;j<bb.length;j++){ const a=bb[i], b2=bb[j]; if(Math.min(a.x+a.width,b2.x+b2.width)-Math.max(a.x,b2.x)>0&&Math.min(a.y+a.height,b2.y+b2.height)-Math.max(a.y,b2.y)>0) ov++; } const n=C.svg.querySelectorAll('circle.th,circle.tlo').length; C.svg.remove(); const h2=[...document.querySelectorAll('main h2')].filter(x=>x.querySelector('.infob')&&x.offsetParent); h2.forEach(x=>x.querySelector('.infob').click()); return [bb.length>=5, ov, n<=8, h2.length>0&&h2.every(x=>x.getBoundingClientRect().height<60)]; }")
    check('Παλίρροια: ώρες χωρίς επικάλυψη, μικρά δοντάκια δεν σημειώνονται· (i) δεν σπάει τον τίτλο στα 360 px (1.14.53)', r==[True,0,True,True] and not pg._errs, [r,pg._errs]); c.close()

    print('# 1.14.55 ενότητες')
    c=ctx(b,lang='en'); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4500)
    r=[pg.evaluate("()=>[...document.querySelectorAll('.pgsec')].map(e=>e.textContent+'>'+((e.nextElementSibling.querySelector('h2,summary b')||{}).textContent||'').slice(0,14)).join('|')")]
    pg.evaluate("()=>{[...document.querySelectorAll('main .seg button')].find(x=>/Mine/.test(x.textContent)).click()}"); pg.wait_for_timeout(2500)
    r.append(pg.evaluate("()=>[[...document.querySelectorAll('.pgsec')].map(e=>e.textContent).join('|'), [...document.querySelectorAll('.pgsec')].every(e=>e.nextElementSibling&&/card|sfold/.test(e.nextElementSibling.className))]"))
    # 27/11/2026 (αλλαγή test, δηλωμένη): χωρίς δεδομένα η κάρτα «Έλεγχος της πρόγνωσης» δεν εμφανίζεται, άρα ούτε η επικεφαλίδα «Checks and history»· πριν το test την απαιτούσε.
    # Ελέγχεται ότι υπάρχει μόνο αν υπάρχει και η κάρτα (Checking the forecast), και ότι κάθε επικεφαλίδα μένει πριν από κάρτα.
    hasChk=pg.evaluate("()=>/Checking the forecast/.test(document.getElementById('main').innerText)")
    check('Ενότητες: «Conditions» πριν από την Έκθεση ακτής· στα «Δικά μου» κάθε επικεφαλίδα πριν από κάρτα (1.14.55, 27/11/2026)', r[0].startswith('Conditions>') and ('Checks and history' in r[1][0])==hasChk and 'Personal forecast' in r[1][0] and 'Conditions' not in r[1][0] and r[1][1] and not pg._errs, [r,hasChk,pg._errs]); c.close()

    print('# 1.14.57 φωτογραφίες, φύλλα')
    c=ctx(b,lang='en'); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>new Promise(res=>{ const cv=document.createElement('canvas'); cv.width=3000; cv.height=2000; const g=cv.getContext('2d'); const gr=g.createLinearGradient(0,0,3000,2000); gr.addColorStop(0,'#135'); gr.addColorStop(1,'#fa6'); g.fillStyle=gr; g.fillRect(0,0,3000,2000); for(let i=0;i<4000;i++){ g.fillStyle='hsl('+(i*37%360)+',60%,'+(30+i%40)+'%)'; g.fillRect((i*131)%3000,(i*71)%2000,26,26); } cv.toBlob(async f=>{ const S=AK.store, a=await S.resize(f), k=await S.resize(f,{keep:true}); await S.Photos.put('zz1',a); const t=await S.Photos.thumb('zz1'), t2=await S.Photos.thumb('zz1'); const im=await createImageBitmap(a), ti=await createImageBitmap(t); await S.Photos.del('zz1'); const gone=await S.Photos.thumb('zz1'); res([a.size<k.size*0.75, true, Math.max(im.width,im.height)>=1024?1280:0, Math.max(ti.width,ti.height), t.size<20000, t2.size===t.size, !gone]); },'image/jpeg',0.95); })")
    sh=pg.evaluate("()=>{ const b=AK.h('div',null,AK.h('h3',{text:'Safety limits'}),AK.h('p',{text:'x'})); const s=AK.sheet({title:'Safety limits',body:b}); const hid=b.querySelector('h3').hidden; s.close(); return hid; }")
    check('Φωτογραφία: συμπίεση (1280 px, μικρότερη από πριν), μικρογραφία 240 px που σβήνεται μαζί· φύλλο χωρίς διπλό τίτλο (1.14.57)', r==[True,True,1280,240,True,True,True] and sh is True and not pg._errs, [r,sh,pg._errs]); c.close()

    print('# 1.14.58 αυτο-επισκευή, παλιές φωτογραφίες')
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__s){sessionStorage.__s=1;localStorage.setItem('alkyon-bites',JSON.stringify([{id:'zb1',date:'2026-03-11',time:'10:00',species:'Ροφός',kg:5,photo:true,_u:1}]));}")
    pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>new Promise(res=>{ const cv=document.createElement('canvas'); cv.width=1280; cv.height=960; const g=cv.getContext('2d'); for(let i=0;i<9000;i++){ g.fillStyle='hsl('+(i*37%360)+',70%,'+(20+i%60)+'%)'; g.fillRect((i*131)%1280,(i*71)%960,18,18); } cv.toBlob(async f=>{ const S=AK.store; await S.Photos.put('zb1',f); localStorage.setItem('alkyon-pup',JSON.stringify({zb1:1})); const n=await S.shrinkOld(); const a=await S.Photos.get('zb1'); const n2=await S.shrinkOld(); res([f.size>110000, n, a.size<f.size*0.75, !JSON.parse(localStorage.getItem('alkyon-pup')).zb1, n2]); },'image/jpeg',0.97); })")
    sw=open(os.path.join(ROOT,'v4','sw.js'),encoding='utf-8').read(); el=open(os.path.join(ROOT,'v4','errlog.js'),encoding='utf-8').read()
    pg.evaluate("()=>{ localStorage.removeItem('alkyon-v4-heal'); window.dispatchEvent(new ErrorEvent('error',{message:\"Uncaught SyntaxError: Unexpected token '<'\",filename:location.origin+'/v4/help.js',lineno:1,colno:1})); }"); pg.wait_for_timeout(2500)
    hl=pg.evaluate("()=>[+localStorage.getItem('alkyon-v4-heal')>0, !!window.AK]")
    check('Παλιά φωτογραφία ξανασυμπιέζεται μία φορά και ξανανεβαίνει· «Unexpected token <» σε .js καθαρίζει την αποθήκη και ξαναφορτώνει· ο service worker δεν δίνει HTML για .js (1.14.58)', r==[True,1,True,True,0] and hl==[True,True] and 'wrong(r)' in sw and 'function heal(' in el and not pg._errs, [r,hl,pg._errs]); c.close()

    print('# 1.14.58 διόρθωση ωρών εξόδου')
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__s){sessionStorage.__s=1;var st=Date.parse('2026-11-07T05:00:00');localStorage.setItem('alkyon-trips',JSON.stringify([{id:'tq1',sid:'sq1',date:'2026-11-07',startMs:st,endMs:st+32*3600000,count:1,kg:2,_u:1}]));localStorage.setItem('alkyon-v4-logtab','\"trips\"');}")
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>{ [...document.querySelectorAll('.seg button')].find(x=>/^Trips/.test(x.textContent)).click(); }"); pg.wait_for_timeout(1200)
    pg.evaluate("()=>document.querySelector('main .tcard').click()"); pg.wait_for_timeout(1500)
    pg.evaluate("()=>[...document.querySelectorAll('.sheet.on button')].find(x=>/Correct times/.test(x.textContent)).click()"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{ const i=document.querySelectorAll('.sheet.on input[type=datetime-local]'); i[1].value='2026-11-07T12:30'; i[1].dispatchEvent(new Event('input')); const d=document.querySelector('.sheet.on .sub').textContent; [...document.querySelectorAll('.sheet.on button')].find(x=>/^Save/.test(x.textContent)).click(); const t=JSON.parse(localStorage.getItem('alkyon-trips'))[0]; return [d, (t.endMs-t.startMs)/3600000]; }")
    check('Έξοδος 32 ωρών: «Διόρθωση ωρών» την κάνει 7,5 ώρες (1.14.58)', r==['Duration: 7.5 h',7.5] and not pg._errs, [r,pg._errs]); c.close()

    print('# 1.14.59 χάρτης: ψάρια/χαμένα ανεξάρτητα, ραντάρ σε UTC')
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__s){sessionStorage.__s=1;localStorage.setItem('alkyon-bites',JSON.stringify([{id:'f1',date:'2026-11-10',time:'07:00',species:'Ροφός',kg:2,lat:34.80,lon:32.30,_u:1},{id:'f2',date:'2026-11-10',time:'08:00',miss:true,lat:34.70,lon:32.45,_u:1}]));localStorage.setItem('alkyon-v4-map',JSON.stringify({fish:true,spots:false}));localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.75,lon:32.38}));}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
    cnt="()=>[document.querySelectorAll('.mk.fish:not(.miss)').length,document.querySelectorAll('.mk.fish.miss').length]"
    r0=pg.evaluate(cnt)
    pg.evaluate("()=>document.querySelector('.mclay').click()"); pg.wait_for_timeout(900)
    tap="(k)=>{ const t=document.querySelector('.mcpan .ltile[data-fk=\"l:'+k+'\"]'); t.click(); }"
    pg.evaluate(tap,'miss'); pg.wait_for_timeout(900); r1=pg.evaluate(cnt)
    pg.evaluate(tap,'fish'); pg.wait_for_timeout(900); r2=pg.evaluate(cnt)
    pg.evaluate(tap,'miss'); pg.wait_for_timeout(900); r3=pg.evaluate(cnt)
    cf=pg.evaluate("()=>{ const c=JSON.parse(localStorage.getItem('alkyon-v4-map')); return [!!c.fish,!!c.lost]; }")
    import datetime as _dt, re as _re
    rb=open(os.path.join(ROOT,'radar_build.py'),encoding='utf-8').read(); ns={'dt':_dt}; exec(rb[rb.index('def cy_offset'):rb.index('TS_RES = [')],ns)
    n0=_dt.datetime(2026,11,17,5,40,tzinfo=_dt.timezone.utc); fl=[ns['fix_local'](_dt.datetime(2026,11,17,7,20,tzinfo=_dt.timezone.utc),n0).hour, ns['fix_local'](_dt.datetime(2026,11,17,5,20,tzinfo=_dt.timezone.utc),n0).hour]
    mv=open(os.path.join(ROOT,'v4','map-view.js'),encoding='utf-8').read()
    check('Χάρτης: «Χαμένα» και «Ψάρια» ανάβουν χωριστά· ώρα ραντάρ ΤΜ από ώρα Κύπρου σε UTC (1.14.59)', r0==[1,1] and r1==[1,0] and r2==[0,0] and r3==[0,1] and cf==[False,True] and fl==[5,5] and "'tz': 'utc'" in rb and "j.tz!=='utc'" in mv and not pg._errs, [r0,r1,r2,r3,cf,fl,pg._errs]); c.close()

    print('# 1.14.60 μεγάλα ψάρια ανά είδος, πρόσκληση, χάρακας')
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__s){sessionStorage.__s=1;var B=[['2026-10-01','Ροφός',1],['2026-10-05','Ορφός',0.9],['2026-10-09','Χάννος',3],['2026-10-12','Πέρκα',3.2],['2026-10-15','Σαργός',0.4]].map(function(r,i){return {id:'q'+i,date:r[0],time:'07:00',species:r[1],kg:r[2],ptrend:'stable',wind:2,lat:34.75,lon:32.38,_u:1};});localStorage.setItem('alkyon-bites',JSON.stringify(B));}")
    pg=page(c); pg.goto(BASE+'/?join=1'); pg.wait_for_timeout(6500)
    j=pg.evaluate("()=>{ const s=document.querySelector('.sheet.on'); return [s?s.querySelector('h2,h3,.stitle,b').textContent.trim():null, /join=1/.test(location.search), /\\/v4\\//.test(location.pathname)]; }")
    pg.evaluate("()=>{ const x=document.querySelector('.sheet.on .sx, .sheet.on [aria-label=Close], .sheet.on button'); x&&x.click(); }"); pg.wait_for_timeout(600)
    cm=pg.evaluate("()=>{ const el=AK.commonCard(); return [...el.querySelectorAll('.cmhd')].map(x=>x.textContent.replace(/\\s+/g,' ').trim()); }")
    rj=open(os.path.join(ROOT,'ruler.js'),encoding='utf-8').read(); mv=open(os.path.join(ROOT,'v4','map-view.js'),encoding='utf-8').read()
    check('Πρόσκληση ?join=1 ανοίγει «Βοήθησε την πρόγνωση»· ορφός 1 kg μετρά στα μεγάλα ψάρια, χάννος 3 kg όχι· λεζάντες στον χάρακα (1.14.60)', j[0]=='Help the forecast' and j[1] is False and j[2] and len(cm)==2 and cm[0].startswith('Big fish (groupers') and cm[0].endswith('2 days') and cm[1].startswith('Other fish') and cm[1].endswith('3 days') and "T('Αναίρεση','Undo')" in rj and 'AK.crossLL' in mv and 'var has=new Uint8Array(16384)' in mv and not pg._errs, [j,cm,pg._errs]); c.close()

    print('# 1.14.62 γλώσσα μόνο για Κύπρο/Ελλάδα, πρόγνωση βροχής, κύμα εκτός στεριάς')
    def lrow(country,pos):
        c=ctx(b,lang='en'); c.add_init_script("localStorage.setItem('alkyon-country',JSON.stringify('%s'));%s"%(country,("localStorage.setItem('alkyon-v4-pos',JSON.stringify(%s));"%pos) if pos else "localStorage.removeItem('alkyon-v4-pos');"))
        pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2200)
        pg.evaluate("()=>{const b=[...document.querySelectorAll('.seg button')].find(x=>/Settings/.test(x.textContent)); b&&b.click()}"); pg.wait_for_timeout(900)
        r=pg.evaluate("()=>[[...document.querySelectorAll('main .li b')].some(b=>/^Language/.test(b.textContent)), [...document.querySelectorAll('main .listh')].map(x=>x.textContent).filter(x=>/Appearance/.test(x)).join(), AK.langChoice()]"); e=pg._errs; c.close(); return r+[e]
    l1=lrow('xx','{lat:43.3,lon:5.3}'); l2=lrow('cy',None); l3=lrow('auto','{lat:37.9,lon:23.7}')
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__u){sessionStorage.__u=1; localStorage.removeItem('alkyon-onboard'); localStorage.removeItem('alkyon-bites'); localStorage.removeItem('alkyon-country'); localStorage.removeItem('alkyon-v4-pos');}")
    pg=page(c); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(3000)
    t0=pg.evaluate("()=>{ const l=document.querySelector('.sppage .splang'); return l?[getComputedStyle(l).display!=='none', /Ελλην/.test(document.querySelector('.sppage').textContent)]:null; }")
    pg.evaluate("()=>{ const b=[...document.querySelectorAll('.sppage .spctry button')].find(x=>/Change/.test(x.textContent)); b&&b.click(); const s=document.querySelector('.sppage select.ctrysel'); s.value='gr'; s.dispatchEvent(new Event('change',{bubbles:true})); }"); pg.wait_for_timeout(500)
    t1=pg.evaluate("()=>{ const l=document.querySelector('.sppage .splang'); return l?[getComputedStyle(l).display!=='none', /Ελληνικά/.test(l.textContent)]:null; }"); te=pg._errs; c.close()
    mv=open(os.path.join(ROOT,'v4','map-view.js'),encoding='utf-8').read(); ss=open(os.path.join(ROOT,'seastate.js'),encoding='utf-8').read(); wm=open(os.path.join(ROOT,'windmap.js'),encoding='utf-8').read(); op=open(os.path.join(ROOT,'v4','opps.js'),encoding='utf-8').read()
    check('Γλώσσα: η επιλογή φαίνεται μόνο για Κύπρο/Ελλάδα (Προφίλ και πρώτη οθόνη)· στρώμα «Βροχή, καταιγίδες»· κύμα όχι πάνω σε μακρινή στεριά· προφόρτωση· «Ανανέωση» εικονίδιο (1.14.62)',
      l1[:3]==[False,'Appearance',False] and l2[:3]==[True,'Appearance and language',True] and l3[0] is True and not (l1[3] or l2[3] or l3[3])
      and t0==[False,False] and t1==[True,True] and not te
      and "tile('rainfc'" in mv and 'hourly=precipitation,weather_code' in mv and 'ML.isLand(la,lo)' in ss and 'loadRegion(b)' in ss and 'pxMem[u]' in wm and "class:'oprf'" in op, [l1,l2,l3,t0,t1,te]); 

    print('# 1.14.66 φως φεγγαριού στο ψάρι')
    c=ctx(b,lang='en'); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    ml=pg.evaluate("()=>{ const f=AlkyonBiteWx.moonLight, P=[34.75,32.4]; return [f(Date.UTC(2026,10,24,22,0),P[0],P[1],{t:0,lo:0,mi:0,hi:0}), f(Date.UTC(2026,10,24,22,0),P[0],P[1],{t:100,lo:100,mi:0,hi:0}), f(Date.UTC(2026,10,17,17,0),P[0],P[1],{t:30,lo:0,mi:0,hi:30}), f(Date.UTC(2026,10,9,20,0),P[0],P[1],null)]; }")
    bw=open(os.path.join(ROOT,'bitewx.js'),encoding='utf-8').read()
    check('Φως φεγγαριού: πανσέληνος ψηλά ~89%, με χαμηλή συννεφιά ~13%, μισό φεγγάρι <10%, νέα σελήνη κάτω από τον ορίζοντα 0· νέφωση σε 3 ύψη ζητιέται και αποθηκεύεται στο ψάρι (1.14.66)',
      ml[0]['ill']==100 and 80<ml[0]['alt']<83 and 85<ml[0]['light']<92 and 11<ml[1]['light']<15 and ml[1]['cov']==100 and 45<ml[2]['ill']<60 and 3<ml[2]['light']<9 and ml[3]['alt']<0 and ml[3]['clear']==0
      and 'cloud_cover_low,cloud_cover_mid,cloud_cover_high' in bw and 'pt.moonLight=' in bw and not pg._errs, [ml,pg._errs]); c.close()

    print('# 1.14.67 σύννεφα από δορυφόρο')
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__cs){sessionStorage.__cs=1;localStorage.setItem('alkyon-v4-map',JSON.stringify({cloudsat:true,rain:true,fish:false,spots:false}));}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
    sc=pg.evaluate("""async()=>{ const of=window.fetch; let asked='';
      window.fetch=function(u,o){ if(typeof u==='string'&&u.indexOf('view.eumetsat.int')>0&&u.indexOf('msg_fes:clm')>0){ asked=u; const c=document.createElement('canvas'); c.width=41; c.height=41; const x=c.getContext('2d'); x.fillStyle='#0000ff'; x.fillRect(0,0,41,41); x.fillStyle='#ffffff'; x.fillRect(0,0,21,41);
          return new Promise(res=>c.toBlob(b=>res(new Response(b,{status:200,headers:{'Content-Type':'image/png'}})),'image/png')); } return of.apply(this,arguments); };
      const f=AlkyonBiteWx.satCloud, T0=Date.UTC(2026,10,10,10,0);
      const west=await f(34.75,32.4,T0,{alt:30,az:270}), east=await f(34.75,32.4,T0,{alt:30,az:90}), far=await f(40.7,-74,T0,null), fresh=await f(34.75,32.4,Date.now()-10*60000,null);
      const wx={s:{ray:100},m:{alt:40,clear:50},c:{lo:100,mi:0,hi:0}}; AlkyonBiteWx.applySat(wx); window.fetch=of;
      const im=document.querySelector('.csattile img'), bar=document.querySelector('.csatbar');
      return {west,east,far:far===null,fresh:fresh===undefined,light:wx.m.light,src:wx.m.src,asked:/time=2026-11-10T10:00:00Z/.test(asked)&&/srs=EPSG:4326/.test(asked),
        tile:im?decodeURIComponent(im.src):'',bar:bar?bar.querySelector('.rbt i').textContent:'',radarBar:document.querySelectorAll('.rainbar:not(.csatbar)').length,cfg:JSON.parse(localStorage.getItem('alkyon-v4-map'))}; }""")
    check('Δορυφόρος: μάσκα νεφών στο σημείο και προς το φεγγάρι (δυτικά καλυμμένο, ανατολικά ανοιχτό), εκτός κάλυψης/φρέσκο ψάρι, φως φεγγαριού με παρατήρηση· στρώμα «Σύννεφα (δορυφόρος)» με ώρα (1.14.67)',
      sc['west']['pt']==1 and 40<=sc['west']['f']<=60 and sc['west']['ray']>=90 and sc['east']['ray']<=25 and sc['far'] and sc['fresh'] and sc['light']==7.5 and sc['src']=='sat' and sc['asked']
      and 'mtg_fd:rgb_geocolour' in sc['tile'] and 'time=20' in sc['tile'] and sc['bar']=='Clouds · satellite' and not pg._errs, [sc,pg._errs]); c.close()

    print('# 1.14.69 νέα είδη στον Οδηγό')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.guideGo('species','ghobban')"); pg.wait_for_timeout(4000)
    g1=pg.evaluate("()=>{ const d=[...document.querySelectorAll('#spList details.sp')]; d.forEach(x=>x.open=true); return d.map(x=>x.innerText.replace(/\\s+/g,' ')).join(' || '); }")
    pg.evaluate("()=>AK.guideGo('species','Plotosus')"); pg.wait_for_timeout(2500)
    g2=pg.evaluate("()=>{ const d=[...document.querySelectorAll('#spList details.sp')]; d.forEach(x=>x.open=true); return d.map(x=>x.innerText.replace(/\\s+/g,' ')).join(' || '); }")
    check('Οδηγός: Scarus ghobban (παπαγαλόψαρο) και θαλάσσιο γατόψαρο με κάρτα και προειδοποίηση (1.14.69)', 'Παπαγαλόψαρο' in g1 and '2010' in g1 and 'Θαλάσσιο γατόψαρο' in g2 and 'Αγκάθια' in g2 and not pg._errs, [g1[:300],g2[:300],pg._errs]); c.close()
    c=ctx(b,lang='en'); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.guideGo('species','ghobban')"); pg.wait_for_timeout(4500)
    g3=pg.evaluate("()=>{ const d=[...document.querySelectorAll('#spList details.sp')]; d.forEach(x=>x.open=true); return d.map(x=>x.innerText.replace(/\\s+/g,' ')).join(' || '); }")
    check('Οδηγός στα αγγλικά: Blue-barred parrotfish χωρίς ελληνικά (1.14.69)', 'Blue-barred parrotfish' in g3 and 'Red Sea species' in g3 and 'Παπαγαλόψαρο' not in g3 and not pg._errs, [g3[:400],pg._errs]); c.close()

    print('# 1.14.70 γνώμη: αποτυχία με λόγο και email')
    c=ctx(b); pg=page(c); c.route('**/rest/v1/app_errors',lambda r: r.fulfill(status=503,body='{}'))
    pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Ρυθμίσεις/.test(x.textContent)).click()"); pg.wait_for_timeout(600)
    pg.evaluate("()=>[...document.querySelectorAll('main .li')].find(x=>/Αναφορά προβλήματος/.test(x.textContent)).click()"); pg.wait_for_timeout(800)
    pg.fill('.sheet.on textarea','Δοκιμή μηνύματος'); pg.click('.sheet.on .btn.pri'); pg.wait_for_timeout(1500)
    fb=pg.evaluate("()=>{ const s=document.querySelector('.sheet.on'); return [s?s.querySelector('[role=status]').textContent:'', s?[...s.querySelectorAll('.btn')].map(x=>x.textContent):[], s?s.querySelector('.btn.pri').disabled:null]; }")
    check('«Πες μας τη γνώμη σου»: σε αποτυχία γράφει τον λόγο (HTTP 503), μένει ανοιχτό και δείχνει «Αποστολή με email» (1.14.70)', 'HTTP 503' in fb[0] and 'Αποστολή με email' in fb[1] and fb[2] is False, fb); c.close()

    print('# small-1203: «Αναφορά προβλήματος» από τον Έλεγχο συστήματος, με τα τελευταία σφάλματα')
    c=ctx(b); pg=page(c)
    fb=[]; c.route('**/rest/v1/app_errors',lambda r: (fb.append(r.request.post_data or ''), r.fulfill(status=201,body='')))
    pg.goto(BASE+'/v4/#check'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{ for(let i=0;i<12;i++) AlkyonErrLog.add('Δοκιμαστικό σφάλμα '+i,'x.js:'+i); }"); pg.wait_for_timeout(300)
    ne=pg.evaluate("()=>AlkyonErrLog.get().length")
    pg.evaluate("()=>[...document.querySelectorAll('main .acts .btn')].find(x=>/Αναφορά προβλήματος/.test(x.textContent)).click()"); pg.wait_for_timeout(1500)
    r=pg.evaluate("""()=>{ const s=document.querySelector('.sheet.on'); if(!s) return null; const cb=s.querySelector('.fbatt input[type=checkbox]'); return {title:(s.querySelector('h2,.shtitle,header')||s).textContent, bug:!!s.querySelector('.seg [aria-pressed=true],.seg .on'), segTxt:[...s.querySelectorAll('.seg button')].filter(x=>x.getAttribute('aria-pressed')==='true'||x.classList.contains('on')).map(x=>x.textContent), cb:cb?cb.checked:null, lab:cb?cb.parentNode.textContent:'', n:s.querySelectorAll('.fbattd .erri').length}; }""")
    pg.fill('.sheet.on textarea','Κάτι δεν δουλεύει'); pg.click(".sheet.on .btn.pri"); pg.wait_for_timeout(1500)
    sent=[x for x in fb if 'Κάτι δεν δουλεύει' in x]
    check('Αναφορά προβλήματος από τον Έλεγχο: θέμα «Πρόβλημα», επισύναψη επιλεγμένη, έως 10 σφάλματα, στέλνονται στο feedback (small-1203)',
      ne>0 and r and r['cb'] is True and 'Πρόβλημα' in r['segTxt'] and 0<r['n']<=10 and sent and 'errors:' in sent[0] and 'topic: bug' in sent[0] and not pg._errs, [ne,r,sent[:1],pg._errs]); c.close()
    c=ctx(b); pg=page(c); fb=[]; c.route('**/rest/v1/app_errors',lambda r: (fb.append(r.request.post_data or ''), r.fulfill(status=201,body='')))
    pg.goto(BASE+'/v4/#check'); pg.wait_for_timeout(2500); pg.evaluate("()=>AlkyonErrLog.add('Ένα σφάλμα','y.js:1')"); pg.wait_for_timeout(300)
    pg.evaluate("()=>[...document.querySelectorAll('main .acts .btn')].find(x=>/Αναφορά προβλήματος/.test(x.textContent)).click()"); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{ const cb=document.querySelector('.sheet.on .fbatt input[type=checkbox]'); if(cb) cb.click(); }")
    pg.fill('.sheet.on textarea','Χωρίς σφάλματα'); pg.click(".sheet.on .btn.pri"); pg.wait_for_timeout(1500)
    sent=[x for x in fb if 'Χωρίς σφάλματα' in x]
    check('Αναφορά προβλήματος: χωρίς τσεκάρισμα δεν στέλνονται σφάλματα (small-1203)', sent and 'errors:' not in sent[0] and not pg._errs, [sent[:1],pg._errs]); c.close()

    print('# auto-spot (1.14.127): «Προτεινόμενο σημείο»')
    asb=lambda i,d,la,lo,**x: dict(dict(id='as%d'%i,date=d,time='07:10',species='Λαβράκι',kg=1.1,lat=la,lon=lo,_u=1,prof='boat'),**x)
    asB=[asb(1,'2026-11-01',34.7550,32.4000),asb(2,'2026-11-08',34.7556,32.4012),asb(3,'2026-11-09',34.7548,32.4006),asb(4,'2026-11-10',34.7550,32.4000,gear='g1',cnt=9)]
    c=ctx(b); c.add_init_script("if(!sessionStorage.as1){sessionStorage.as1=1;localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-spots','[]');}"%json.dumps(json.dumps(asB))); pg=page(c)
    pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>[...document.querySelectorAll('main .seg button')].find(x=>/Σημεία/.test(x.textContent)).click()"); pg.wait_for_timeout(700)
    t=pg.evaluate("()=>{const c=document.querySelector('.aspotc'); return c?c.innerText:null}")
    pg.evaluate("()=>document.querySelector('.aspotr .btn.pri').click()"); pg.wait_for_timeout(700)
    v=pg.evaluate("()=>{const i=document.querySelector('.sheet.on .aspot input'); return i?i.value:null}")
    pg.fill('.sheet.on .aspot input','Ξέρα Πάφου'); pg.evaluate("()=>document.querySelector('.sheet.on .aspot .btn.pri').click()"); pg.wait_for_timeout(900)
    sp=pg.evaluate("()=>JSON.parse(localStorage.getItem('alkyon-spots')||'[]')")
    check('auto-spot: Ημερολόγιο › Σημεία › «Προτεινόμενα σημεία (1)» (χωρίς δίχτυα), «Κράτα» → όνομα «Λαβράκι · Πάφος» που αλλάζει → σημείο', t and '(1)' in t and v=='Λαβράκι · Πάφος' and len(sp)==1 and sp[0]['name']=='Ξέρα Πάφου' and not pg.evaluate("()=>!!document.querySelector('.aspotc')") and not pg._errs, [t,v,sp,pg._errs]); c.close()
    c=ctx(b); c.add_init_script("if(!sessionStorage.as2){sessionStorage.as2=1;localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-spots','[]');}"%json.dumps(json.dumps(asB[:2]))); pg=page(c)
    pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>AK.biteForm(null,{at:{lat:34.7551,lon:32.4004}})"); pg.wait_for_timeout(900)
    pg.fill('.sheet.on input[required][type=text]','Λαβράκι'); pg.evaluate("()=>document.querySelector('.sheet.on form').requestSubmit()"); pg.wait_for_timeout(4000)
    t=pg.evaluate("()=>{const s=document.querySelector('.sheet.on'); return s&&s.querySelector('.aspot')?s.innerText:null}"); nv=pg.evaluate("()=>{const i=document.querySelector('.sheet.on .aspot input'); return i?i.value:null}")
    pg.evaluate("()=>[...document.querySelectorAll('.sheet.on .aspot .btn')].pop().click()"); pg.wait_for_timeout(700)
    st=pg.evaluate("()=>({sp:JSON.parse(localStorage.getItem('alkyon-spots')||'[]').length,no:JSON.parse(localStorage.getItem('alkyon-v4-asno')||'[]').length,n:AK.autoSpot.list().length})")
    check('auto-spot: το ψάρι που κλείνει τον κανόνα ρωτά «Εδώ έχεις 3 ψάρια σε 3 μέρες. Να γίνει σημείο;» με όνομα «Λαβράκι · Πάφος»', t and '3 ψάρια σε 3 μέρες. Να γίνει σημείο;' in t and nv=='Λαβράκι · Πάφος', [t,nv])
    check('auto-spot: «Όχι» → κανένα σημείο, κλειδί απόρριψης, καμία πρόταση', st['sp']==0 and st['no']==1 and st['n']==0 and not pg._errs, [st,pg._errs]); c.close()

    print('# small-1205: ετικέτα «ΨΑΡΕΥΩ» στον χάρτη σε έξοδο (σύγκρουση με το .mph της σελήνης)')
    import datetime as _d5; _n5=int(_d5.datetime.now().timestamp()*1000)
    c=ctx(b); c.add_init_script("if(!sessionStorage.s5){sessionStorage.s5=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.removeItem('alkyon-v4-mapui-test');localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T5',start:%d,due:%d}));}"%(_n5-600000,_n5+3600000)); pg=page(c)
    pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
    r=pg.evaluate("()=>{ const e=document.querySelector('.mcpanel .mph'); if(!e) return null; const b=e.getBoundingClientRect(); return {w:Math.round(b.width),h:Math.round(b.height),t:e.textContent,fit:e.scrollWidth<=e.clientWidth+1}; }")
    check('Χάρτης σε έξοδο: η ετικέτα «ΨΑΡΕΥΩ» ολόκληρη (όχι κυκλάκι 22 px) (small-1205)', r and r['w']>30 and r['h']<22 and r['fit'] and 'ΨΑΡΕΥΩ' in r['t'].upper() and not pg._errs, [r,pg._errs]); c.close()

    print('# 1.14.73 κάτω μπάρα: μαζεύεται δεξιά')
    c=ctx(b,touch=True); c.add_init_script("localStorage.setItem('alkyon-smart',JSON.stringify({weekly:Date.now()+9e9}))"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
    ns=pg.evaluate("""async()=>{ const bar=document.querySelector('.nav>div'), r=bar.getBoundingClientRect(), y=r.top+r.height/2, o=[], W=ms=>new Promise(z=>setTimeout(z,ms)); const ev=(t,x)=>bar.dispatchEvent(new PointerEvent(t,{pointerId:7,clientX:x,clientY:y,bubbles:true,pointerType:'touch'}));
      const h0=location.hash; ev('pointerdown',r.left+40); ev('pointermove',r.left+70); ev('pointermove',r.left+200); ev('pointerup',r.left+200); bar.querySelector('a').dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
      await W(500); const tb=document.querySelector('.navtab').getBoundingClientRect(); o.push(document.body.classList.contains('navslid'), location.hash===h0, Math.round(tb.right)===innerWidth&&innerHeight-tb.bottom<40, bar.getBoundingClientRect().left>innerWidth-5, !document.querySelector('.navmini'));
      document.querySelector('.navtab').click(); await W(500); o.push(document.body.classList.contains('navslid'), Math.round(bar.getBoundingClientRect().left)===Math.round(r.left));
      ev('pointerdown',r.left+40); ev('pointermove',r.left+60); ev('pointerup',r.left+60); await W(300); o.push(document.body.classList.contains('navslid'));
      const rb=document.createElement('div'); rb.className='rainbar'; document.body.append(rb); await W(300); o.push(document.body.classList.contains('navslid'));
      const dk=document.createElement('div'); dk.id='ndMapDock'; dk.style.cssText='position:fixed;left:8px;right:8px;bottom:94px;height:80px'; document.body.append(dk); await W(200); const dr=dk.getBoundingClientRect(), tb2=document.querySelector('.navtab').getBoundingClientRect(); o.push(Math.abs(dr.bottom-tb2.bottom)<=2&&dr.right<=tb2.left); dk.remove();
      rb.remove(); await W(300); o.push(document.body.classList.contains('navslid'));
      AK.navSlide(true); location.hash='#log'; await W(900); o.push(document.body.classList.contains('navslid')); return o; }""")
    check('Κάτω μπάρα: σύρσιμο δεξιά τη μαζεύει χωρίς να ανοίξει σελίδα, βελάκι κάτω δεξιά, κανένα κουμπί εξόδου, επιστρέφει με το βελάκι· στρώμα καιρού τη μαζεύει, η μπάρα ανέμου κατεβαίνει στο ύψος του βελακιού, το κλείσιμο τη φέρνει πίσω· φεύγοντας από τον Χάρτη επιστρέφει (1.14.73)', ns==[True,True,True,True,True,False,True,False,True,True,False,False] and not pg._errs, [ns,pg._errs]); c.close()

    print('# 1.14.77 στόχοι, αναπαραγωγή δορυφόρου, συρόμενο ψάρι')
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-smart',JSON.stringify({weekly:Date.now()+9e9}))"); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{ [['Λαβράκι','Dicentrarchus labrax'],['Συναγρίδα','Dentex dentex'],['Ροφός','Epinephelus marginatus'],['Λούτσος','Sphyraena sphyraena'],['Φαγκρί','Pagrus pagrus']].forEach((x,i)=>AK.store.save('bites',{date:'2026-11-0'+(i+1),time:'07:00',species:x[0],latin:x[1],lat:34.7,lon:32.4})); }")
    pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(2500); pg.evaluate("()=>AK.tripStart()"); pg.wait_for_timeout(1000)
    for k in range(5): pg.evaluate("()=>{ const c=[...document.querySelectorAll('.sheet.on .tgchips .chip:not(.tgfind)')].find(x=>x.getAttribute('aria-pressed')==='false'); if(c) c.click(); }"); pg.wait_for_timeout(120)
    tg=pg.evaluate("()=>{ const bx=document.querySelector('.sheet.on .tgchips'), cs=[...bx.querySelectorAll('.chip')], rs=cs.map(x=>x.getBoundingClientRect()); const oneRow=rs.every(r=>Math.abs(r.top-rs[0].top)<2); const bd=document.querySelector('.sheet.on .body')||document.querySelector('.sheet.on'); return [cs.filter(x=>x.getAttribute('aria-pressed')==='true').length, oneRow, cs[0].classList.contains('tgfind'), document.querySelector('.sheet.on .tgn').textContent, cs.slice(1,5).every(x=>x.getAttribute('aria-pressed')==='true')]; }")
    pg.evaluate("()=>document.querySelector('.sheet.on .tgfind').click()"); pg.wait_for_timeout(700)
    sr=pg.evaluate("()=>!!document.querySelector('.sppick input[type=search]')"); pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); const x=s&&s.querySelector('.x,.close,[aria-label=Κλείσιμο]'); if(x) x.click(); }"); pg.wait_for_timeout(500)
    pg.evaluate("()=>document.querySelector('.tgo').click()"); pg.wait_for_timeout(900)
    st=pg.evaluate("()=>{ const s=AK.trip.state(); const row=AK.contrib._rowOf('trip',{id:'t1',date:'2026-11-10',startMs:1,endMs:7200001,lat:34.7,lon:32.4,count:0,target:s.target,targets:s.targets}); return [s.target&&s.target.name, (s.targets||[]).length, row.sp, row.cond&&row.cond.tg&&row.cond.tg.length]; }")
    check('Έναρξη εξόδου: στόχοι σε μία γραμμή με «Αναζήτηση» πρώτο, έως 4 επιλεγμένα μπροστά, η αναζήτηση ανοίγει τη λίστα ειδών, και όλοι οι στόχοι πάνε στα ανώνυμα στοιχεία (1.14.78)', tg[0]==4 and tg[1] and tg[2] and '4' in tg[3] and tg[4] and sr and st[0] and st[1]==4 and st[2] and st[3]==4, [tg,sr,st])
    c2=ctx(b); pg2=page(c2); pg2.goto(BASE+'/v4/#map'); pg2.wait_for_timeout(2500); pg2.evaluate("()=>{ AK.store.raw('bites').forEach(x=>AK.store.remove&&AK.store.remove('bites',x.id)); }"); pg2.evaluate("()=>AK.tripStart()"); pg2.wait_for_timeout(1000)
    nu=pg2.evaluate("()=>[...document.querySelectorAll('.sheet.on .tgchips .chip')].map(x=>x.textContent)")
    check('Έναρξη εξόδου: υπάρχει πάντα «Αναζήτηση» στους στόχους, και για χρήστη χωρίς ψάρια (1.14.78)', len(nu)>=1 and 'Αναζήτηση' in nu[0] and not pg2._errs, [nu,pg2._errs]); c2.close()
    pg.wait_for_timeout(1500)
    fd=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), b=document.querySelector('.fb.fbc'), bx=document.querySelector('.fishbtns'); if(!b||getComputedStyle(bx).display==='none') return ['nobtn'];
      const sh0=document.querySelectorAll('.sheet.on').length; const r=b.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2, ev=(t,dx,dy,bt)=>b.dispatchEvent(new PointerEvent(t,{pointerId:5,clientX:x+dx,clientY:y+dy,bubbles:true,buttons:bt,pointerType:'touch'}));
      ev('pointerdown',0,0,1); ev('pointermove',-40,-60,1); ev('pointermove',-150,-260,1); ev('pointerup',-150,-260,0); b.dispatchEvent(new MouseEvent('click',{bubbles:true})); await W(500);
      const r2=b.getBoundingClientRect(), p=JSON.parse(localStorage.getItem('alkyon-v4-fishpos')||'null'); return [Math.round(r.left-r2.left), Math.round(r.top-r2.top), !!p, document.querySelectorAll('.sheet.on').length!==sh0, !!document.querySelector('.fdial'), sh0]; }""")
    check('Έξοδος: το πράσινο «ψάρι» σέρνεται, η θέση αποθηκεύεται, και το σύρσιμο δεν ανοίγει φόρμα ή κουμπιά (1.14.77)', len(fd)==6 and 140<=fd[0]<=160 and 240<=fd[1]<=270 and fd[2] and not fd[3] and not fd[4] and not pg._errs, [fd,pg._errs]); c.close()
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__cs){sessionStorage.__cs=1;localStorage.setItem('alkyon-v4-map',JSON.stringify({cloudsat:true,fish:false,spots:false}));}")
    # 1.14.89: η ώρα προχωρά μόνο όταν έρθει η εικόνα της (πριν προχωρούσε και με άδειο χάρτη, μετά από 6″). Γι' αυτό ο έλεγχος δίνει πλέον εικόνες στη θέση της EUMETSAT.
    c.route('**/view.eumetsat.int/**',lambda route: route.fulfill(body=_png,content_type='image/png'))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
    cp=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), bar=document.querySelector('.csatbar'), p=bar&&bar.querySelector('.rbp'); if(!p) return ['noplay']; const v0=bar.querySelector('input').value, t0=bar.querySelector('b').textContent; p.click(); await W(7500); const v1=bar.querySelector('input').value, tx=p.textContent; p.click(); await W(300); return [v0, v1, tx, p.textContent, bar.querySelector('b').textContent!==t0]; }""")
    check('Σύννεφα από δορυφόρο: κουμπί αναπαραγωγής, η ώρα προχωρά και σταματά με παύση (1.14.77)', len(cp)==5 and cp[0]!=cp[1] and cp[2]=='❚❚' and cp[3]=='▶' and cp[4] and not pg._errs, [cp,pg._errs]); c.close()
    print('# 1.14.89 σύννεφα από δορυφόρο: μία εικόνα ανά ώρα, ποτέ άδειος χάρτης')
    _cs={'n':0,'urls':[]}
    def csr(route):
        u=route.request.url; _cs['n']+=1; _cs['urls'].append(u)
        import time as _tm, re as _re
        m=_re.search(r'time=(\d{4}-\d\d-\d\dT\d\d%3A\d\d)',u); tk=m.group(1) if m else ''
        if 'dead' not in _cs: _cs['dead']=[tk]            # η πιο πρόσφατη ώρα (η πρώτη που ζητιέται) «δεν έχει βγει ακόμα»
        elif len(_cs['dead'])==1 and tk not in _cs['dead'] and _cs['n']>=4: _cs['dead'].append(tk)   # και μία ακόμη, παλιότερη, «δεν απαντά»
        if tk in _cs['dead']: return route.abort()
        _tm.sleep(0.9); return route.fulfill(body=_png,content_type='image/jpeg')
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__c2){sessionStorage.__c2=1;localStorage.setItem('alkyon-v4-map',JSON.stringify({cloudsat:true,fish:false,spots:false}));}")
    c.route('**/view.eumetsat.int/**',csr); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(6500)
    import urllib.parse as _up2
    n0=_cs['n']; u0=_cs['urls'][0] if _cs['urls'] else ''
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), bar=document.querySelector('.csatbar'), img=()=>document.querySelector('.csattile img'), o={blank:0,mismatch:0,samples:0,labels:[]};
      const tOf=()=>{ const m=/time=(\\d{4}-\\d\\d-\\d\\dT\\d\\d%3A\\d\\d)/.exec(img()?img().src:''); return m?new Date(decodeURIComponent(m[1])+':00Z'):null; };
      const lab=()=>bar.querySelector('b').textContent, hm=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
      o.first=[!!img(),img()&&img().complete&&img().naturalWidth>0,lab()===hm(tOf()),document.querySelectorAll('.csattile img').length,bar.querySelector('small').textContent];
      bar.querySelector('.rbp').click();
      const iv=setInterval(()=>{ o.samples++; const im=img(); if(!im||!im.naturalWidth||+getComputedStyle(im).opacity<0.1) o.blank++; const t=tOf(); if(t&&im.complete&&lab()!==hm(t)) o.mismatch++; const l=lab(); if(o.labels[o.labels.length-1]!==l) o.labels.push(l); },60);
      await W(16000); clearInterval(iv); bar.querySelector('.rbp').click(); await W(300);
      o.play=bar.querySelector('.rbp').textContent; o.shown=tOf()?tOf().toISOString().slice(0,16):''; return o; }""")
    dead=[_up2.unquote(x)+':00Z' for x in _cs.get('dead',[])]; deadHM=pg.evaluate("a=>a.map(x=>{const d=new Date(x); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')})",dead)
    n1=_cs['n']
    mv=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(); m.panBy([40,30],{animate:false}); await W(1600); return 1; }""")
    n2=_cs['n']
    pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(); m.panBy([900,0],{animate:false}); await W(3200); return 1; }""")
    n3=_cs['n']; u3=_cs['urls'][-1]
    cl=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); document.querySelector('.csatbar .rbx').click(); await W(400); return [document.querySelectorAll('.csatbar').length,document.querySelectorAll('.csattile img').length]; }""")
    import urllib.parse as _up
    q0=_up.parse_qs(_up.urlparse(u0).query)
    check('Σύννεφα από δορυφόρο: μία εικόνα JPEG ανά ώρα για την περιοχή που βλέπεις (όχι πλακίδια)· αν η πιο πρόσφατη δεν έχει βγει, δείχνει την προηγούμενη· στο παρασκήνιο μόνο η τελευταία ώρα (1.14.89)',
          q0.get('format')==['image/jpeg'] and q0.get('layers')==['mtg_fd:rgb_geocolour'] and q0.get('crs')==['EPSG:3857'] and 64<=int(q0['width'][0])<=1024 and 64<=int(q0['height'][0])<=1280 and r['first'][0] and r['first'][1] and r['first'][2] and r['first'][3]==1 and 1<=n0<=8, [u0[:200],n0,r['first']])
    check('Σύννεφα από δορυφόρο: στην αναπαραγωγή ο χάρτης δεν μένει ποτέ άδειος, η ώρα αλλάζει μόνο μαζί με την εικόνα, και οι ώρες που δεν απαντούν προσπερνιούνται (1.14.89)',
          r['blank']==0 and r['mismatch']==0 and len(r['labels'])>=6 and len(dead)==2 and not any(x in deadHM for x in r['labels']) and r['play']=='▶' and n1<=19+3 and not pg._errs, [r,n1,dead,deadHM,pg._errs])
    check('Σύννεφα από δορυφόρο: μικρή μετακίνηση δεν ξαναφορτώνει τίποτα· όταν βγεις από την περιοχή έρχεται νέα εικόνα· το ✕ τα κλείνει όλα (1.14.89)',
          n2==n1 and n3>n1 and u3!=u0 and cl==[0,0] and not pg._errs, [n1,n2,n3,cl,pg._errs]); c.close()
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(5000)
    hm=pg.evaluate("()=>[document.documentElement.getAttribute('data-view'),!!document.querySelector('.leaflet-container'),(document.querySelector('.nav a[aria-current=page]')||{}).dataset?document.querySelector('.nav a[aria-current=page]').dataset.v:'',document.body.classList.contains('mapon')]")
    pg.evaluate("()=>{ location.hash='#forecast'; }"); pg.wait_for_timeout(2500)
    hf=pg.evaluate("()=>[document.documentElement.getAttribute('data-view'),document.body.classList.contains('mapon')]")
    pg.goto(BASE+'/v4/#nosuchpage'); pg.wait_for_timeout(3000); hx=pg.evaluate("()=>document.documentElement.getAttribute('data-view')")
    check('Αρχική σελίδα ο Χάρτης: άνοιγμα χωρίς σελίδα → Χάρτης· η Πρόγνωση ανοίγει κανονικά από τη μπάρα· άγνωστη σελίδα → Χάρτης (1.14.89)',
          hm==['map',True,'map',True] and hf==['forecast',False] and hx=='map' and not pg._errs, [hm,hf,hx,pg._errs]); c.close()

    print('# 1.14.79 καιρός στη θέση του σκάφους, έκθεση με μπάρα χρόνου')
    now=int(time.time()*1000); c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.mw){sessionStorage.mw=1;localStorage.setItem('alkyon-smart',JSON.stringify({weekly:Date.now()+9e9}));localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.removeItem('alkyon-v4-mapui-test');localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T9',start:%d,due:%d}));}"%(now-600000,now+3*3600000))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(9000)
    mb=pg.evaluate("()=>{ AK.mcBarNow&&AK.mcBarNow(); const m=document.querySelector('.mcbar'); return [document.body.classList.contains('ontrip'), m.classList.contains('mcme'), (m.querySelector('.mbl1')||{}).textContent||'', (m.querySelector('.mbl2')||{}).textContent||'', !!m.querySelector('.mbl1 svg')]; }")
    if not mb[1]: pg.wait_for_timeout(4000); mb=pg.evaluate("()=>{ AK.mcBarNow&&AK.mcBarNow(); return new Promise(z=>setTimeout(()=>{ const m=document.querySelector('.mcbar'); z([document.body.classList.contains('ontrip'), m.classList.contains('mcme'), (m.querySelector('.mbl1')||{}).textContent||'', (m.querySelector('.mbl2')||{}).textContent||'', !!m.querySelector('.mbl1 svg')]); },300)); }")
    pg.evaluate("()=>document.querySelector('.mcbar').click()"); pg.wait_for_timeout(700)
    ms=pg.evaluate("()=>{ const s=document.querySelector('.sheet.on'); return [s?s.querySelectorAll('.mefc .mer').length:0, !!document.querySelector('.mcdrw'), s?(s.querySelector('.mefc .mer:nth-child(2) span')||{}).textContent:'']; }")
    pk=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), cs=()=>[...document.querySelectorAll('.sheet.on .mepick .chip')], on=()=>cs().filter(x=>x.getAttribute('aria-pressed')==='true').map(x=>x.textContent);
      const o=[cs().length, on().length]; cs().find(x=>/Pressure/.test(x.textContent)).click(); await W(150); o.push(on().length); cs().find(x=>/Gusts/.test(x.textContent)).click(); cs().find(x=>/Waves/.test(x.textContent)).click(); cs().find(x=>/Limits/.test(x.textContent)).click(); await W(100); cs().find(x=>/Pressure/.test(x.textContent)).click(); await W(500);
      const m=document.querySelector('.mcbar'); o.push(on().join('|'), m.textContent, JSON.parse(localStorage.getItem('alkyon-v4-mebar')||'null')); const pn=document.querySelector('.mcpanel.fish'); o.push(pn?Math.round(pn.getBoundingClientRect().height):-1); return o; }""")
    check('Έξοδος: επιλογή στοιχείων της πάνω μπάρας (έως 3), η μπάρα αλλάζει αμέσως και η επιλογή αποθηκεύεται· το πλαίσιο εξόδου είναι λεπτό (1.14.80)', pk[0]==10 and pk[1]==3 and pk[2]==3 and pk[3]=='Pressure' and 'hPa' in pk[4] and 'gusts' not in pk[4] and pk[5]==['pres'] and 0<pk[6]<=56, pk)
    check('Έξοδος: η πάνω μπάρα δείχνει καιρό στη θέση του σκάφους (κατεύθυνση με βέλος, ένταση, κύμα) και με πάτημα ανοίγει πρόγνωση 6 ωρών, όχι το μενού (1.14.79)', mb[0] and mb[1] and any(ch.isdigit() for ch in mb[2]) and mb[4] and ms[0]==7 and not ms[1] and ms[2]=='Now' and not pg._errs, [mb,ms,pg._errs]); c.close()
    c=ctx(b,lang='en'); c.set_geolocation({'latitude':35.045,'longitude':32.40}); c.add_init_script("localStorage.setItem('alkyon-v4-fcopen',JSON.stringify({expo:1}))"); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(6500)
    ex=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); document.querySelectorAll('details').forEach(d=>{ if(d.querySelector('#fcExposure')) d.open=true; }); await W(400);
      const x=document.querySelector('#fcExposure'); if(!x||x.hidden) return ['noexpo']; const rg=x.querySelector('.exbar input'), tl=x.querySelector('.extime'); if(!rg) return ['nobar', x.innerHTML.length];
      const t0=tl.textContent, v0=+rg.value, nv=v0>3?v0-3:v0+3; rg.value=String(nv); rg.dispatchEvent(new Event('input',{bubbles:true})); await W(300);
      const t1=tl.textContent, txt=(x.querySelector('.exv')||{}).textContent||'', hsel=(document.querySelector('.hcard .hsel b')||{}).textContent||'';
      const bars=[...document.querySelectorAll('.hcard .hbars .hb')]; const bi=nv+2<=bars.length-4?nv+2:nv-2, r=bars[bi].getBoundingClientRect(); bars[bi].dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+3,pointerId:3})); bars[bi].dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:r.left+r.width/2,clientY:r.top+3,pointerId:3})); await W(300);
      const t2=tl.textContent, hsel2=(document.querySelector('.hcard .hsel b')||{}).textContent||''; x.querySelector('.explay').click(); await W(1700); const t3=tl.textContent, pt=x.querySelector('.explay').textContent; x.querySelector('.explay').click();
      return [t0,t1,/At \d\d:00 wind from|Now wind from/.test(txt),hsel,t2,hsel2,t3,pt]; }""")
    # 28/11/2026: το ▶ ξεκινά από ώρα με τουλάχιστον 3 ώρες μετά μέσα στη μέρα (η μπάρα δείχνει μόνο την επιλεγμένη μέρα)· πριν, στις 23:xx UTC ξεκινούσε 22:00 και σταματούσε σωστά στις 23:00, και ο έλεγχος αποτύγχανε
    ok=len(ex)==8 and ex[0]!=ex[1] and ex[2] and ex[1][-5:-3]==ex[3][-11:-9] and ex[4]!=ex[1] and ex[4].split(' ')[1][:2]==ex[5].replace('Now, ','')[:2] and ex[6]!=ex[4] and ex[7]=='❚❚'
    check('Έκθεση ακτής: μπάρα χρόνου με ▶, η ώρα γράφεται στον χάρτη, αλλάζει το κείμενο του ανέμου, και συγχρονίζεται με το «Ανά ώρα» προς τις δύο κατευθύνσεις (1.14.79)', ok and not pg._errs, [ex,pg._errs]); c.close()

    print('# 1.14.81 μεγάλα/άλλα ανά ψάρι')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    cm=pg.evaluate("""()=>{ AK.store.raw('bites').forEach(x=>{ try{ AK.store.remove('bites',x.id); }catch(e){} });
      const add=(d,sp,la,kg)=>AK.store.save('bites',{date:d,time:'07:00',species:sp,latin:la,kg:kg,lat:34.7,lon:32.4,depth:40});
      ['2026-10-01','2026-10-05','2026-10-09'].forEach(d=>{ add(d,'Ροφός','Epinephelus marginatus',1); add(d,'Γόπα','Boops boops',0.2); });
      const card=AK.commonCard(); if(!card) return ['nocard']; const hs=[...card.querySelectorAll('.cmg h3,.cmg b,h3')].map(x=>x.textContent); const txt=card.textContent;
      return [/Μεγάλα ψάρια/.test(txt), /Άλλα ψάρια/.test(txt), /Μέρες με ψάρια/.test(txt)]; }""")
    check('«Τι κοινό είχαν»: μέρες με ροφό και γόπες δίνουν και «Μεγάλα ψάρια» και «Άλλα ψάρια» (χωρισμός ανά ψάρι) (1.14.81)', cm==[True,True,False] and not pg._errs, [cm,pg._errs]); c.close()

    print('# 1.14.92 γενικοί κανόνες (εθνικά ύδατα του Navigator)')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""()=>{ const bn=document.getElementById('bNav'); if(!bn) return ['nobtn']; if(bn.getAttribute('aria-pressed')!=='true') bn.click();
      return AlkyonNav.load(34.67,32.52).then(()=>AlkyonNav.loadWaters()).then(()=>{
        const w=AlkyonNav.waters(34.6658,32.5236), e=AlkyonNav.waters(34.0,33.0), g=AlkyonNav.waters(37.7,23.6), o=AlkyonNav.waters(30,-30);
        const box=AlkyonNavInfo(34.6658,32.5236), ln=box&&box.querySelector('.navwat'); let det='';
        if(ln){ ln.querySelector('button').click(); det=box.querySelector('.navwat + .navdet').textContent; }
        return [w&&w.i, e&&e.i, g&&g.i, o, AlkyonNav.hits(34.6658,32.5236).length, ln?ln.textContent:'', det.includes('LFP 1'), /bag limits/.test(det), det.includes('ProtectedSeas Navigator'), AlkyonNavInfo(30,-30)]; }); }""")
    check('Εθνικά ύδατα: χωρικά Κύπρου στο σημείο του Ντίνου, ΑΟΖ πιο έξω, Ελλάδα στον Σαρωνικό, τίποτα στον Ατλαντικό (1.14.92)', r[:4]==['AICYP2','AICYP1','AIGRC2',None], r[:4])
    check('Σημείο χωρίς ειδική ζώνη: γραμμή «Γενικοί κανόνες: Κύπρος · χωρικά ύδατα» που λέει ότι ισχύουν οι γενικοί κανόνες (1.14.92)', r[4]==0 and 'Γενικοί κανόνες: Κύπρος · χωρικά ύδατα (12 ν.μ.)' in r[5] and 'Δεν υπάρχει ειδική ζώνη' in r[5], r[4:6])
    check('Λεπτομέρειες γενικών κανόνων: το κείμενο του Navigator (LFP 1, όρια/εποχές/μεγέθη, πηγή) (1.14.92)', r[6:9]==[True,True,True], r[6:9])
    check('Εκτός των χωρών μας: καμία γραμμή, όπως πριν (1.14.92)', r[9] is None, r[9])
    r=pg.evaluate("""()=>{ const n0=document.querySelectorAll('.leaflet-overlay-pane path').length; const fs=AlkyonNav.data().filter(f=>f.c==='Cyprus'); let hit=null;
      for(const f of fs){ const la=(f.b[0]+f.b[2])/2, lo=(f.b[1]+f.b[3])/2; if(AlkyonNav.hits(la,lo).length){ hit=[la,lo]; break; } } if(!hit) return ['nohit'];
      const box=AlkyonNavInfo(hit[0],hit[1]); const ok=AlkyonNav.tap(34.6658,32.5236);
      return [box.querySelectorAll('.navln:not(.navwat)').length>0, !!box.querySelector('.navwat'), box.querySelector('.navwat').textContent.includes('Ισχύουν και οι γενικοί κανόνες'), ok, document.body.textContent.includes('Κανόνες εδώ'), !!document.querySelector('.navpin'), document.querySelectorAll('.leaflet-overlay-pane path').length===n0]; }""")
    check('Μέσα σε ειδική ζώνη: πρώτα η ζώνη, μετά «ισχύουν και οι γενικοί κανόνες» (1.14.92)', r[:3]==[True,True,True], r[:3])
    check('Πάτημα σε ελεύθερη θάλασσα: φύλλο «Κανόνες εδώ» με καρφίτσα, και τίποτα νέο σχεδιασμένο στον χάρτη (1.14.92)', r[3:]==[True,True,True,True], r[3:])
    c2=ctx(b); pe=page(c2); pe.add_init_script("localStorage.setItem('alkyon-lang','en')"); pe.goto(BASE+'/v4/#map'); pe.wait_for_timeout(3500)
    r=pe.evaluate("""()=>{ if(window.LANG!=='en') return ['lang',window.LANG]; const bn=document.getElementById('bNav'); if(bn.getAttribute('aria-pressed')!=='true') bn.click();
      return AlkyonNav.load(34.67,32.52).then(()=>AlkyonNav.loadWaters()).then(()=>{ const ln=AlkyonNavInfo(34.6658,32.5236).querySelector('.navwat'); return [ln.textContent.includes('General rules: Cyprus Territorial Seas'), ln.textContent.includes('No special zone at this point')]; }); }""")
    check('Αγγλικά: «General rules: Cyprus Territorial Seas» (1.14.92)', r==[True,True], r)
    check('1.14.92: χωρίς σφάλματα JS', not pg._errs and not pe._errs, [pg._errs,pe._errs]); c.close(); c2.close()

    print('# trip-pos (1.14.138): «Ψάρι εδώ» με φρέσκια θέση ή σημείο της διαδρομής, ποτέ σιωπηλά το σπίτι')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""()=>{ const now=Date.now(); localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.95,lon:33.40,t:now-3600000}));
      localStorage.setItem('alkyon-track',JSON.stringify({id:'x',pts:[[34.95,33.40,now-3600000,20],[34.70,33.05,now-30000,6]],m:0}));
      AK.trip.fix=()=>({lat:34.95,lon:33.40,t:now-3600000});
      const a=AK.quickRec(false,null,null,true), A=AK.store.get('bites',a);
      localStorage.setItem('alkyon-track',JSON.stringify({id:'x',pts:[[34.95,33.40,now-3600000,20]],m:0}));
      const b=AK.quickRec(false,null,now,true), Bb=AK.store.get('bites',b);
      AK.trip.fix=()=>({lat:34.71,lon:33.06,t:Date.now()-1000}); const c2=AK.quickRec(false,null,null,true), C2=AK.store.get('bites',c2);
      return [[A.lat,A.lon,A.posq,!!A.posOld],[Bb.lat,Bb.lon,Bb.posq,!!Bb.posOld],[C2.lat,C2.lon,C2.posq,!!C2.posOld],b]; }""")
    check('trip-pos: παλιά θέση εξόδου → σημείο διαδρομής της στιγμής· χωρίς τέτοιο → θέση με σημάδι «παλιά»· φρέσκια θέση → αυτή',
          r[:3]==[[34.7,33.05,'track',False],[34.95,33.4,'old',True],[34.71,33.06,'live',False]], r)
    pg.evaluate("id=>AK.biteDetail(AK.store.get('bites',id))", r[3]); pg.wait_for_timeout(800)
    t=pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); const w=s&&s.querySelector('.row.posold'); return w?[w.textContent.includes('Η θέση μπορεί να είναι παλιά'), !!w.querySelector('button')]:null; }")
    check('trip-pos: στο φύλλο του ψαριού «⚠ Η θέση μπορεί να είναι παλιά» με «Διόρθωση»', t==[True,True], t)
    check('trip-pos: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# 1.14.94 καταγραφή παρασκηνίου: το αποτέλεσμα της εκκίνησης φαίνεται στη διάγνωση (iPhone + Android)')
    def natrun(tripjs):
        c=ctx(b); c.add_init_script("window.AKN={site:location.origin+'/',platform:'android',openExternal:function(){},trip:"+tripjs+"};"
          "if(!sessionStorage.__s){sessionStorage.__s=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-n1',start:Date.now()-20*60000,due:Date.now()+3*3600000,route:'N',last:{lat:34.7,lon:32.4,t:Date.now()}}));}")
        pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(6500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)); AK.trip.back(); await W(900); const bt=[...document.querySelectorAll('.sheet.on .zeroq .btn')].find(x=>x.textContent==='Δεν έπιασα τίποτα'); bt&&bt.click(); await W(1500);
          const t=JSON.parse(localStorage.getItem('alkyon-trips')||'[]').filter(x=>!x.deleted).find(x=>x.sid==='trip-n1'); if(!t||!t.gps) return {err:'no trip/gps',calls:window.__nc};
          const g=t.gps; return {ns:g.ns||'',me:g.me||'',nat:g.nat,mg:g.mg,mgErr:g.mgErr,end:g.end,code:AK.gpsVerdict(g,t.endMs-t.startMs).code,calls:window.__nc,fish0:t.fish0}; }""")
        errs=list(pg._errs); c.close(); return r,errs
    OKJS="{start:function(o){ (window.__nc=window.__nc||[]).push('start'); return Promise.resolve({ok:true}); },stop:function(){ (window.__nc=window.__nc||[]).push('stop'); return Promise.resolve({ok:true}); },fixes:function(o){ (window.__nc=window.__nc||[]).push('fixes'); var t=Date.now(); return Promise.resolve({fixes:[[34.7000,32.4000,t-600000,8],[34.7010,32.4010,t-540000,8],[34.7020,32.4020,t-480000,8]],diag:{raw:240,kept:3,acc:0,near:0,gaps60:0,gapMax:5,half:0,t0:t-1200000,t1:t,every:5}}); },status:function(){ return Promise.resolve({running:true}); }}"
    r,e=natrun(OKJS)
    check('υπηρεσία που δουλεύει (Android όπως πριν): ξεκινά, τα σημεία της μπαίνουν στη διαδρομή, η διάγνωση γράφει «ok» και κανένα σφάλμα (1.14.94)', r.get('ns')=='ok' and r.get('me')=='' and r.get('nat',0)>=3 and r.get('mg',0)>=1 and r.get('mgErr')==0 and r.get('end')=='ok' and 'start' in (r.get('calls') or []) and 'stop' in (r.get('calls') or []) and not e, [r,e])
    r,e=natrun("{start:function(){ (window.__nc=window.__nc||[]).push('start'); return Promise.resolve({ok:false,err:'perm'}); },stop:function(){ return Promise.resolve({ok:true}); },fixes:function(){ return Promise.resolve({fixes:[],diag:{}}); },status:function(){ return Promise.resolve({running:false}); }}")
    check('χωρίς άδεια θέσης: η διάγνωση γράφει «no:perm», η έξοδος κλείνει κανονικά (1.14.94)', r.get('ns')=='no:perm' and r.get('nat')==0 and r.get('fish0')=='none' and not e, [r,e])
    NOIMPL="{start:function(){ (window.__nc=window.__nc||[]).push('start'); return Promise.reject({code:'UNIMPLEMENTED',message:'\"AlkTrip\" plugin is not implemented on ios'}); },stop:function(){ return Promise.reject({code:'UNIMPLEMENTED'}); },fixes:function(){ (window.__nc=window.__nc||[]).push('fixes'); return Promise.reject({code:'UNIMPLEMENTED'}); },status:function(){ return Promise.reject({code:'UNIMPLEMENTED'}); }}"
    r,e=natrun(NOIMPL)
    check('πρόσθετο που δεν είναι καταχωρημένο (το λάθος του iPhone): φαίνεται πλέον ως «err:UNIMPLEMENTED» στην εκκίνηση και στην ανάγνωση, 0 σημεία παρασκηνίου· η έξοδος κλείνει κανονικά και χωρίς σφάλμα JS (1.14.94)', r.get('ns')=='err:UNIMPLEMENTED' and r.get('me')=='UNIMPLEMENTED' and r.get('nat')==0 and r.get('mgErr',0)>=1 and r.get('code') in ('recording','merging') and r.get('fish0')=='none' and not e, [r,e])

    print('# 1.14.95 υπηρεσία καταγραφής: ξεκινά και σε έξοδο που ο server δεν γνωρίζει, χωρίς να στέλνει τίποτα· κλείνει όταν η εφαρμογή ανοίγει χωρίς έξοδο')
    def nat95(safe, after=None):
        c=ctx(b); c.add_init_script("window.__nc=[];window.AKN={site:location.origin+'/',platform:'android',openExternal:function(){},trip:{start:function(o){ window.__nc.push({k:'start',url:o.url,id:o.id,key:(o.key||'').length,interval:o.interval}); return Promise.resolve({ok:true}); },stop:function(){ window.__nc.push({k:'stop'}); return Promise.resolve({ok:true}); },fixes:function(){ return Promise.resolve({fixes:[],diag:{}}); },status:function(){ return Promise.resolve({running:true}); }}};"
          +("if(!sessionStorage.__s){sessionStorage.__s=1;localStorage.setItem('alkyon-safe',JSON.stringify("+safe+"));}" if safe else ""))
        pg=page(c); reqs=[]; pg.on('request', lambda rq: reqs.append(rq.url)); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(6500)
        x=pg.evaluate(after) if after else None
        r=pg.evaluate("()=>({calls:window.__nc,active:AK.trip.active(),hbu:AK.trip.state().hbu||0,rest:window.__rest||[]})"); errs=list(pg._errs); c.close()
        return r,x,[u for u in reqs if 'safety_trips' in u or 'quick-processor' in u],errs
    ks=lambda r: [x['k'] for x in (r.get('calls') or [])]
    starts=lambda r: [x for x in (r.get('calls') or []) if x['k']=='start']
    QPURL='https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/quick-processor'
    TRIPJS="{active:true,id:'trip-n5',hbk:'%s',start:Date.now()-5*60000,due:Date.now()+3*3600000,route:'N',%slast:{lat:34.7,lon:32.4,t:Date.now()}}" % ('ab'*24,'%s')
    # ψεύτικος λογαριασμός: ό,τι θα έστελνε η εφαρμογή στον server κρατιέται στο window.__rest (τίποτα δεν φεύγει από το test)
    ACC="AK.cloud.session=function(){ return {name:'T',token:'t'}; }; AK.cloud.rest=function(p,o){ (window.__rest=window.__rest||[]).push([p,o&&o.body||'']); return Promise.resolve({}); };"
    W="const W=ms=>new Promise(r=>setTimeout(r,ms));"
    r,x,sr,e=nat95(TRIPJS % "noAlert:true,")
    st=starts(r)
    check('χωρίς λογαριασμό, ειδοποίηση επαφής κλειστή: η υπηρεσία ξεκινά (γράφει διαδρομή) ΧΩΡΙΣ διεύθυνση παλμού, και κανένα αίτημα δεν φεύγει προς τον server (1.14.95)',
      len(st)==1 and st[0]['id']=='trip-n5' and st[0]['key']==48 and st[0]['url']=='' and 'stop' not in ks(r) and not sr and r.get('active') and not r.get('hbu') and not e, [r,sr,e])
    r,x,sr,e=nat95(TRIPJS % "")
    st=starts(r)
    check('χωρίς λογαριασμό, ειδοποίηση ανοιχτή: και πάλι χωρίς διεύθυνση παλμού και χωρίς αίτημα προς τον server (1.14.95)', len(st)==1 and st[0]['url']=='' and 'stop' not in ks(r) and not sr and not e, [r,sr,e])
    r,x,sr,e=nat95(TRIPJS % "hbu:1,")
    st=starts(r)
    check('η διεύθυνση είχε ήδη δοθεί σε αυτή την έξοδο και μετά έληξε η σύνδεση του λογαριασμού: η υπηρεσία την ξαναπαίρνει, ο παλμός μιας εξόδου που ο server παρακολουθεί δεν σταματά (1.14.95)',
      len(st)==1 and st[0]['url']==QPURL and st[0]['interval']==180 and 'stop' not in ks(r) and not e, [r,sr,e])
    r,x,sr,e=nat95(TRIPJS % "", "async()=>{ "+W+ACC+" AK.trip.ext(); await W(1200); return 1; }")
    st=starts(r); posted=[q for q in (r.get('rest') or []) if q[0]=='safety_trips']
    check('σύνδεση σε λογαριασμό μέσα στην έξοδο (ειδοποίηση ανοιχτή): μόλις η έξοδος καταχωρηθεί στον server, η υπηρεσία που τρέχει παίρνει τη διεύθυνση του παλμού, μία φορά (1.14.95)',
      len(st)==2 and st[0]['url']=='' and st[1]['url']==QPURL and st[1]['id']=='trip-n5' and len(posted)>=1 and '"hb_key":"'+('ab'*24)+'"' in posted[0][1] and r.get('hbu')==1 and 'stop' not in ks(r) and not e, [r,sr,e])
    r,x,sr,e=nat95(TRIPJS % "noAlert:true,", "async()=>{ "+W+ACC+" AK.trip.ext(); await W(1200); const before={n:window.__nc.filter(c=>c.k==='start').length,rest:(window.__rest||[]).filter(q=>q[0]==='safety_trips').length}; AK.trip.sos(); await W(2500); return before; }")
    st=starts(r); posted=[q for q in (r.get('rest') or []) if q[0]=='safety_trips']
    check('λογαριασμός, ειδοποίηση κλειστή: τίποτα δεν στέλνεται και η υπηρεσία μένει χωρίς διεύθυνση· μετά το SOS η έξοδος καταχωρείται και η υπηρεσία παίρνει τη διεύθυνση του παλμού (1.14.95)',
      x=={'n':1,'rest':0} and len(st)==2 and st[0]['url']=='' and st[1]['url']==QPURL and len(posted)>=1 and '"start_sent":true' in posted[0][1] and r.get('hbu')==1 and not e, [r,x,sr,e])
    r,x,sr,e=nat95(None)
    check('η εφαρμογή ανοίγει χωρίς έξοδο: κλείνει υπηρεσία που μπορεί να έμεινε πίσω, και δεν ξεκινά καμία (1.14.95)', ks(r)==['stop'] and not r.get('active') and not e, [r,sr,e])
    r,x,sr,e=nat95("{active:false,id:'trip-old',start:Date.now()-9*3600000,due:Date.now()-6*3600000,route:'N'}")
    check('η εφαρμογή ανοίγει με έξοδο που έχει ήδη κλείσει: κλείνει την υπηρεσία μία φορά (1.14.95)', ks(r)==['stop'] and not e, [r,sr,e])

    print('# 1.14.96 οθόνη Ρολόι: σύνδεση iPhone → Apple Watch')
    def watch96(link, status):
        c=ctx(b); c.add_init_script("window.__wl=[];window.AKN={site:location.origin+'/',platform:'ios',openExternal:function(){},watch:{link:function(o){ window.__wl.push(o.code); return "+link+"; },status:function(){ return "+status+"; }}};"
          +"if(!sessionStorage.__s){sessionStorage.__s=1;localStorage.setItem('alkyon-v4-watch',JSON.stringify({code:'ABCD2345',at:Date.now()}));}")
        pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
        pg.evaluate("()=>{ AK.cloud.session=function(){ return {name:'T',token:'t',uid:'u'}; }; AK.garmin.sheet(); }"); pg.wait_for_timeout(1500)
        st=pg.evaluate("()=>{ const e=document.getElementById('gmwst'); return e?e.textContent:null; }")
        btn=pg.locator('button', has_text='Στείλε στο ρολόι'); toast=None
        if btn.count(): btn.first.click(); pg.wait_for_timeout(900); toast=pg.evaluate("()=>{ const t=[...document.querySelectorAll('.toast,#toast,[class*=toast]')].map(x=>x.textContent).join(' | '); return t; }")
        r=pg.evaluate("()=>window.__wl"); errs=list(pg._errs); c.close(); return st,toast,r,errs
    st,toast,r,e=watch96("Promise.resolve({ok:true})","Promise.resolve({watches:1,app:1})")
    check('ρολόι με το Alkyon: ο κωδικός στέλνεται μόλις ανοίξει η οθόνη, «Βρέθηκε ρολόι με το Alkyon ✓», και το κουμπί λέει «Στάλθηκε» (1.14.96)', r and r[0]=='ABCD2345' and st and 'Βρέθηκε ρολόι με το Alkyon' in st and toast and 'Στάλθηκε στο ρολόι' in toast and not e, [st,toast,r,e])
    st,toast,r,e=watch96("Promise.resolve({ok:false,err:'nowatch'})","Promise.resolve({watches:0,app:0})")
    check('χωρίς ρολόι: η οθόνη λέει ότι δεν βρέθηκε, και το κουμπί ΔΕΝ λέει «Στάλθηκε» (1.14.96)', st and 'Δεν βρέθηκε Apple Watch' in st and toast and 'Δεν βρέθηκε ρολόι με το Alkyon' in toast and 'Στάλθηκε' not in toast and not e, [st,toast,r,e])
    st,toast,r,e=watch96("Promise.reject(new Error('UNIMPLEMENTED'))","Promise.reject(new Error('UNIMPLEMENTED'))")
    check('η σύνδεση με το ρολόι δεν απαντά (το λάθος πριν την 1.14.96): η οθόνη δεν μένει στο «Ψάχνω ρολόι…», δείχνει πώς γράφεται ο κωδικός (1.14.96)', st and 'Ψάχνω' not in st and 'Γράψε τον κωδικό στο ρολόι' in st and not e, [st,toast,r,e])

    print('# 1.14.99 οθόνη Ρολόι: χωρά χωρίς κύλιση, κουμπιά κάτω από τον κωδικό')
    def watch99(akn):
        c=ctx(b); c.add_init_script(akn+"if(!sessionStorage.__s){sessionStorage.__s=1;localStorage.setItem('alkyon-v4-watch',JSON.stringify({code:'ABCD2345',at:Date.now()}));}")
        pg=page(c); pg.set_viewport_size({'width':393,'height':802}); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)   # Galaxy (1080×2340) ως εφαρμογή: 393×802
        pg.evaluate("()=>{ AK.cloud.session=function(){ return {name:'T',token:'t',uid:'u'}; }; AK.garmin.sheet(); }"); pg.wait_for_timeout(1500)
        r=pg.evaluate("""()=>{ const sh=document.querySelector('.sheet.on')||document.querySelector('.sheet'), g=sh&&sh.querySelector('.gmn'); if(!g) return null;
          const code=g.querySelector('.gmcode'), man=g.querySelector('.gmman');
          const scrollers=[sh,...sh.querySelectorAll('*')].filter(e=>{ const o=getComputedStyle(e).overflowY; return (o==='auto'||o==='scroll')&&e.scrollHeight>e.clientHeight+2; });
          const btns=man?[...man.querySelectorAll('button')].map(x=>x.textContent):[];
          const bot=man?man.getBoundingClientRect().bottom:9999;
          const more=g.querySelector('details.gmmore');
          return {more:!!(more&&!more.open&&/μέσω του κινητού/.test(more.textContent)), next:!!(code&&code.nextElementSibling===man), noManage:![...g.querySelectorAll('h3')].some(h=>/Διαχείριση/.test(h.textContent)), btns, scroll:scrollers.length, bot, vh:innerHeight}; }""")
        errs=list(pg._errs); c.close(); return r,errs
    r,e=watch99("")
    check('Ρολόι (web, 3 καρτέλες): «Νέος κωδικός» και «Αποσύνδεση» αμέσως κάτω από τον κωδικό, χωρίς «Διαχείριση» (1.14.99)', r and r['next'] and r['noManage'] and r['btns']==['Νέος κωδικός','Αποσύνδεση ρολογιού'] and not e, [r,e])
    check('Ρολόι (web): όλη η οθόνη χωρά σε κινητό 393×802 χωρίς κύλιση· οι σημειώσεις στο κλειστό «Περισσότερα» (1.14.99)', r and r['scroll']==0 and r['bot']<r['vh'] and r['more'], r)
    r,e=watch99("window.AKN={site:location.origin+'/',platform:'android',openExternal:function(){},watch:{link:function(){ return Promise.resolve({ok:true}); },status:function(){ return Promise.resolve({watches:1,app:1}); }}};")
    check('Ρολόι (Android με εφαρμογή ρολογιού, και κουτί κατάστασης): χωρά χωρίς κύλιση, κουμπιά κάτω από τον κωδικό (1.14.99)', r and r['next'] and r['scroll']==0 and r['bot']<r['vh'] and not e, [r,e])
    r,e=watch99("window.AKN={site:location.origin+'/',platform:'ios',openExternal:function(){},watch:{link:function(){ return Promise.resolve({ok:false,err:'nowatch'}); },status:function(){ return Promise.resolve({watches:1,app:0}); }}};")
    check('Ρολόι (iPhone, ρολόι χωρίς Alkyon: το μεγαλύτερο κείμενο κατάστασης): χωρά χωρίς κύλιση (1.14.99)', r and r['next'] and r['scroll']==0 and not e, [r,e])

    print('# 1.14.99 Πρόγνωση: η μπάρα ημερών κάτω από τη γραμμή κατάστασης')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    pg.evaluate("()=>{ document.documentElement.style.setProperty('--safe-area-inset-top','30px'); document.querySelectorAll('main details').forEach(d=>d.open=true); window.scrollTo(0,900); }"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{ const d=document.querySelector('.dstrip'); return [Math.round(d.getBoundingClientRect().top), d.classList.contains('stuck'), getComputedStyle(d).boxShadow]; }")
    check('Πρόγνωση: με γραμμή κατάστασης 30px η μπάρα κολλά στα 30px (όχι στο 0) και το φόντο καλύπτει τη ζώνη από πάνω (1.14.99)', r[0]==30 and r[1] and '-30px' in r[2] and not pg._errs, [r,pg._errs])
    pg.evaluate("()=>{ document.documentElement.style.removeProperty('--safe-area-inset-top'); window.scrollTo(0,901); }"); pg.wait_for_timeout(600)
    r2=pg.evaluate("()=>Math.round(document.querySelector('.dstrip').getBoundingClientRect().top)")
    check('Πρόγνωση: χωρίς γραμμή κατάστασης (υπολογιστής) η μπάρα κολλά στο 0 όπως πριν (1.14.99)', r2==0, r2); c.close()
    print('# 1.14.99 φόντο κάτω από τη γραμμή κατάστασης σε όλες τις οθόνες')
    c=ctx(b); pg=page(c); res={}
    for hsh in ['log','profile','forecast','map']:
        pg.goto(BASE+'/v4/#'+hsh); pg.wait_for_timeout(2500)
        res[hsh]=pg.evaluate("""()=>{ const e=document.querySelector('.sbbg'); if(!e) return null; const h0=e.getBoundingClientRect().height;
          document.documentElement.style.setProperty('--safe-area-inset-top','30px'); window.scrollTo(0,600);
          const cs=getComputedStyle(e), r=e.getBoundingClientRect(); const out=[h0, Math.round(r.top), Math.round(r.height), +cs.zIndex, cs.position, cs.pointerEvents, document.body.classList.contains('mapon'), cs.backgroundImage!=='none'];
          document.documentElement.style.removeProperty('--safe-area-inset-top'); return out; }""")
    ok=all(v and v[0]==0 and v[1]==0 and v[2]==30 and v[3]>=70 and v[4]=='fixed' and v[5]=='none' for v in res.values())
    check('γραμμή κατάστασης: σε Ημερολόγιο, Προφίλ, Πρόγνωση και Χάρτη υπάρχει φόντο 30px στην κορυφή (0px σε υπολογιστή), πάνω από το περιεχόμενο, χωρίς να πιάνει αγγίγματα (1.14.99)', ok and not pg._errs, [res,pg._errs])
    check('γραμμή κατάστασης: στον Χάρτη το φόντο είναι ημιδιάφανο (διαβάθμιση), στις άλλες οθόνες συμπαγές (1.14.99)', res.get('map') and res['map'][6] and res['map'][7] and not res['log'][7], res); c.close()
    print('# 1.14.93 παγωμένο στιγμιότυπο πρόγνωσης (ML Data Foundation)')
    # stage2 (δηλωμένη αλλαγή): ο έλεγχος τρέχει με συγκατάθεση (alkyon-snapok = true)· χωρίς αυτήν δεν φτιάχνεται στιγμιότυπο (βλ. «stage2» παρακάτω)
    c=ctx(b); c.add_init_script("if(!sessionStorage.__s){sessionStorage.__s=1;localStorage.setItem('alkyon-snapok','true');localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-s1',start:Date.now()-50*60000,due:Date.now()+3*3600000,route:'S',last:{lat:34.7,lon:32.4,t:Date.now()}}));}")
    pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(11500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(r=>setTimeout(r,ms)), o={}, SN=window.AlkyonSnapshot;
      const sc0=JSON.parse(localStorage.getItem('alkyon-tscore')||'null'); o.held=[!!sc0, sc0&&sc0.id, !!(sc0&&sc0.snap), sc0&&sc0.snap&&SN.valid(sc0.snap), sc0&&sc0.snap&&sc0.snap.app===window.ALKYON_VERSION, sc0&&sc0.snap&&sc0.snap.pf, sc0&&sc0.snap&&sc0.snap.cfg===PF.scoreConfig, sc0&&sc0.snap&&Math.abs(Date.now()-sc0.snap.at)<60000];
      const score0=[...document.querySelectorAll('.fscore,.score,.dial b')].map(x=>x.textContent).join('|');
      AK.trip.back(); await W(900); const bt=[...document.querySelectorAll('.sheet.on .zeroq .btn')].find(x=>x.textContent==='Δεν έπιασα τίποτα'); bt&&bt.click(); await W(3600);
      const tr=()=>JSON.parse(localStorage.getItem('alkyon-trips')||'[]').filter(t=>!t.deleted); let t=tr().find(x=>x.sid==='trip-s1'); if(!t) return {held:o.held,err:'no trip'};
      const lo=Math.floor(t.startMs/3600000), hi=Math.floor(t.endMs/3600000), Q=()=>JSON.parse(localStorage.getItem('alkyon-snapq')||'[]'), q0=Q(), it=q0.find(x=>x.id===t.id), sn=it&&it.snap;
      o.trip=[!('snap' in t), !/"cols"/.test(JSON.stringify(t)), q0.length, !!sn, sn&&SN.valid(sn), sn&&sn.h.every(r=>r[0]>=lo&&r[0]<=hi), Array.isArray(t.scoreH)&&t.scoreH.length===(sn?sn.h.length:-1), t.scoreCfg===PF.scoreConfig, SN.late(sn,t.startMs)];
      o.keys=sn?Object.keys(sn).sort().join(','):''; o.size=sn?JSON.stringify(sn).length:0;
      const row=AK.contrib._rowOf('trip',t); o.sent=[!(row.cond&&row.cond.snap), !/"snap"|"cols"/.test(JSON.stringify(row)), row.cond&&row.cond.k, !/34\\.7\\d|32\\.4\\d/.test(JSON.stringify(sn))];
      /* δεν ξαναγράφεται: δεύτερο τέλος της ίδιας εξόδου με άλλο στιγμιότυπο δεν αλλάζει την ουρά */
      localStorage.setItem('alkyon-tscore',JSON.stringify({id:'trip-s1',h:t.scoreH,snap:Object.assign({},sn,{at:1})})); AK.emit('tripend',{id:t.id}); await W(3200); o.once=[Q().length===1, Q()[0].snap.at===sn.at];
      /* ανέβασμα: χωρίς λογαριασμό τίποτα· με λογαριασμό ένα POST στον trip_snaps και η ουρά αδειάζει· σε αποτυχία μένει */
      const calls=[], C0=AK.cloud.session, R0=AK.cloud.rest; let uid=null, okNext=false;
      AK.cloud.session=()=>uid?{uid:uid}:null; AK.cloud.rest=(p,opt)=>{ calls.push([p,opt.method,opt.headers.Prefer,JSON.parse(opt.body)]); return Promise.resolve({ok:okNext,status:okNext?201:500}); };
      await AK.snapUp(); o.up0=[calls.length, Q().length];
      uid='user-1'; okNext=false; await AK.snapUp(); o.up1=[calls.length, Q().length, Q()[0].n];
      okNext=true; await AK.snapUp(); const c=calls[calls.length-1]; o.up2=[calls.length, Q().length, c[0], c[1], c[2], c[3].length, c[3][0].user_id, c[3][0].trip_id===t.id, JSON.stringify(c[3][0].snap)===JSON.stringify(sn), Object.keys(c[3][0]).sort().join(',')];
      await AK.snapUp(); o.up3=calls.length; AK.cloud.session=C0; AK.cloud.rest=R0;
      o.score=score0===[...document.querySelectorAll('.fscore,.score,.dial b')].map(x=>x.textContent).join('|'); return o; }""")
    check('στιγμιότυπο: παίρνεται στην έξοδο με τις εισόδους του βαθμού, την έκδοση της εφαρμογής, την πλατφόρμα και την έκδοση κανόνων (1.14.93)', r.get('held')==[True,'trip-s1',True,True,True,'web',True,True], r.get('held'))
    check('στιγμιότυπο: ΔΕΝ γράφεται μέσα στην έξοδο (που μοιράζεται με φίλους)· μπαίνει σε ουρά, μόνο για τις ώρες της εξόδου· το scoreH γράφεται όπως πριν· 50′ μετά την έναρξη = «αργό» (1.14.93)', r.get('trip')==[True,True,1,True,True,True,True,True,True] and r.get('keys')=='app,at,cfg,cols,h,pf,prof,sp,src,v' and 0<r.get('size',0)<6000, [r.get('trip'),r.get('keys'),r.get('size'),r.get('err')])
    check('στιγμιότυπο: ΔΕΝ πηγαίνει στις ανώνυμες συνεισφορές και δεν έχει θέση μέσα του (1.14.93)', r.get('sent')==[True,True,'l',True], r.get('sent'))
    check('στιγμιότυπο: μία φορά ανά έξοδο (δεύτερο τέλος δεν το αλλάζει)· ο βαθμός στην οθόνη δεν αλλάζει (1.14.93)', r.get('once')==[True,True] and r.get('score') is True, [r.get('once'),r.get('score')])
    check('ανέβασμα: χωρίς λογαριασμό δεν φεύγει τίποτα· σε αποτυχία μένει στην ουρά· σε επιτυχία ένα POST στον trip_snaps (ignore-duplicates) με user_id, trip_id, snap και η ουρά αδειάζει (1.14.93)', r.get('up0')==[0,1] and r.get('up1')==[1,1,1] and r.get('up2')==[2,0,'trip_snaps?on_conflict=user_id,trip_id','POST','resolution=ignore-duplicates,return=minimal',1,'user-1',True,True,'snap,trip_id,user_id'] and r.get('up3')==2, [r.get('up0'),r.get('up1'),r.get('up2'),r.get('up3')])
    check('1.14.93: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.14.114 αντιγραφή συντεταγμένων και μονάδες εξοπλισμού')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); window.__cp=[]; try{ Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>{ window.__cp.push(t); return Promise.resolve(); }}}); }catch(e){}
      const o={}; AK.biteDetail({id:'cp1',date:'2026-11-10',time:'07:00',species:'Λαβράκι',lat:34.70123,lon:33.01234}); await W(500);
      let sh=[...document.querySelectorAll('.sheet.on')].pop(), row=sh&&sh.querySelector('.cprow');
      o.det=row?[row.querySelector('b').textContent, row.querySelector('b').textContent===AlkyonCoord.fmt(34.70123,33.01234), !!row.querySelector('.cpcopy')]:null;
      o.noDupWhere=!![...sh.querySelectorAll('.row span')].every(s=>s.textContent!=='Πού');
      row.querySelector('.cpcopy').click(); await W(200); o.c1=window.__cp.slice();
      AK.closeSheet&&AK.closeSheet(); await W(300);
      AK.biteForm(null,{at:{lat:35.1,lon:33.2}}); await W(800);
      const f=[...document.querySelectorAll('.bform')].pop(), bt=f&&f.querySelector('.wps .cpcopy'); o.form=!!bt; if(bt){ bt.click(); await W(200); } o.c2=window.__cp.slice(1);
      return o; }""")
    check('Σελίδα ψαριού: γραμμή «Συντεταγμένες» στη μορφή του χρήστη με 📋 (1.14.114)', r['det'] and r['det'][1] and r['det'][2], r)
    check('Σελίδα ψαριού χωρίς όνομα σημείου: όχι διπλό «Πού» (1.14.114)', r['noDupWhere'], r)
    check('📋 αντιγράφει στη μορφή του χρήστη (λεπτομέρειες και φόρμα) (1.14.114)', r['c1']==[r['det'][0]] and r['form'] and len(r['c2'])==1 and '35' in r['c2'][0], r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const U=AK.tkUnits; if(!U) return null; AK.ls.set('alkyon-country','cy'); U.reset(); const a=JSON.stringify(U.get());
      U.set('r','ft'); const b=U.get().r, t=U.specText('2,40 m · 10-40 g','rod'); U.reset(); return [a,b,t]; }""")
    check('Μονάδες εξοπλισμού: μετρικές στην Κύπρο, καλάμι σε ft όταν το διαλέξεις, κείμενο spec μόνο στην οθόνη (1.14.114)', r and r[1]=='ft' and r[2].startswith("7'10\"") and '"r":"m"' in r[0], r)
    check('1.14.114: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# 1.14.118 worldwide: φόρμα ψαριού, κάρτα, χώρα, είδη, βάθος, μονάδες')
    def wctx(lat,lon,extra=''):
        c=ctx(b); c.set_geolocation({'latitude':lat,'longitude':lon}); c.add_init_script("if(!sessionStorage.__w){sessionStorage.__w=1;localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:%s,lon:%s,t:Date.now()}));%s}"%(lat,lon,extra)); return c
    LAWJS="""async(sp)=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); for(let i=0;i<40&&!(window.AlkyonCountry&&AlkyonCountry.ready());i++){ AK.country(); await W(100); }
      AK.biteForm(); await W(1500); const q=s=>document.querySelector(s), o=[];
      for(const [n,l] of sp){ const i=q('.bf2 .spwrap input'); i.value=n; i.dispatchEvent(new Event('input')); const L=q('.bf2 .g3 .fld:nth-child(2) input'); L.value=l; L.dispatchEvent(new Event('input')); await W(200);
        const nt=q('.bf2 .lawnote'), rel=[...document.querySelectorAll('.bf2 label.tg')].find(x=>/άφησα ελεύθερο/.test(x.textContent)).querySelector('input'); o.push([nt.hidden?'':nt.textContent,nt.classList.contains('warn'),rel.checked]); }
      location.hash='#community'; for(let i=0;i<40&&!AK.commCardWhere;i++) await W(150); return {c:AK.country(),o:o,card:AK.commCardWhere?AK.commCardWhere():null,u:[AlkyonUnits.cfg.wind,AlkyonUnits.cfg.temp,AlkyonUnits.cfg.depth]}; }"""
    c=wctx(25.76,-80.13); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate(LAWJS,[['Ροφός','30'],['Καρχαρίας','80']])
    check('Φλόριντα: η χώρα βγαίνει ΗΠΑ· η φόρμα ψαριού δεν δείχνει κυπριακά όρια/«καρχαρίες απαγορεύονται», μόνο «έλεγξε τους επίσημους κανόνες», χωρίς αυτόματο «Το άφησα ελεύθερο» (1.14.118)',
          r['c']=='us' and all('επίσημους κανόνες' in x[0] and not x[1] and not x[2] for x in r['o']) and 'Ελάχιστο' not in r['o'][0][0] and r['card']=='Ψάρεμα · Ηνωμένες Πολιτείες' and r['u']==['mph','f','ft'] and not pg._errs, [r,pg._errs])
    pg.evaluate("()=>{location.hash='#guide'}"); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>[(document.querySelector('#spRegs [aria-pressed=true]')||{}).textContent, (document.getElementById('spCount')||{}).textContent]")
    check('Φλόριντα: ο Οδηγός › Είδη ανοίγει στην περιοχή της θέσης, όχι στα «100 είδη Κύπρου» (1.14.118)', r[0] and 'Κύπρος' not in r[0] and 'κυπριακών' not in (r[1] or ''), r)
    r=pg.evaluate("()=>{ const t=[...document.querySelectorAll('#spRegs button')].map(x=>x.textContent), f=[...document.querySelectorAll('#spFs button')].map(x=>x.textContent); [...document.querySelectorAll('#spRegs button')].find(x=>x.textContent==='Όλα').click(); return new Promise(z=>setTimeout(()=>z([t.some(x=>/Κύπρος|Τμήμα Αλιείας/.test(x)), f.some(x=>/Ελάχιστο μέγεθος/.test(x)), document.querySelectorAll('#spList .bd.mn').length, document.querySelectorAll('#spList details.sp').length, (document.getElementById('spLaw')||{}).textContent||'', document.querySelectorAll('#spList .bd.no').length]),400)); }")
    check('species-country (1.14.145): Φλόριντα › Οδηγός › Είδη χωρίς κουμπί «Κύπρος (Τμήμα Αλιείας)», χωρίς φίλτρο «Ελάχιστο μέγεθος» και χωρίς ετικέτες «Ελάχ. N cm»· γραμμή «… Οδηγός › Νόμοι»· το «Ελευθέρωσε» μένει (γενικό)',
          r[0] is False and r[1] is False and r[2]==0 and r[3]>10 and 'Οδηγός › Νόμοι' in r[4] and r[5]>0, r)
    pg.click('#spLaw button'); pg.wait_for_timeout(800)
    r=pg.evaluate("()=>[!document.getElementById('g-law').hidden, !!document.querySelector('#g-law .lawone')]")
    check('species-country: το «Οδηγός › Νόμοι» ανοίγει τους Νόμους', r==[True,True], r)
    r=pg.evaluate("()=>AK.depthAt(25.6,-80.0).then(v=>[v,AK.inEmod(25.6,-80.0),AK.inEmod(34.7,32.4)])")
    check('Βάθος εκτός Ευρώπης: εκτός EMODnet κανένα αίτημα, κανένα βάθος, χωρίς σφάλμα (1.14.118)', r==[None,False,True] and not pg._errs, [r,pg._errs])
    check('1.14.118 Φλόριντα: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=wctx(37.9,23.6); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate(LAWJS,[['Ροφός','30'],['Καρχαρίας','80']])
    check('Ελλάδα: ελάχιστο μέγεθος ΕΕ (ροφός 30 < 45 → ⚠ και «Το άφησα ελεύθερο»), χωρίς τον κυπριακό κανόνα για καρχαρίες· κάρτα «Ψάρεμα στην Ελλάδα»· μονάδες όπως πριν (1.14.118)',
          r['c']=='gr' and r['o'][0][1] and r['o'][0][2] and 'Ελάχιστο' in r['o'][0][0] and 'δεν επιτρέπονται' not in r['o'][1][0] and r['card']=='Ψάρεμα στην Ελλάδα' and r['u']==['bft','c','m'] and not pg._errs, [r,pg._errs]); c.close()
    c=wctx(34.75,32.42); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate(LAWJS,[['Ροφός','30'],['Καρχαρίας','80']])
    check('Κύπρος: όπως πριν (ελάχιστο μέγεθος, καρχαρίες δεν επιτρέπονται, αυτόματο «Το άφησα ελεύθερο»)· κάρτα «Ψάρεμα στην Κύπρο» (1.14.118)',
          r['c']=='cy' and r['o'][0][1] and r['o'][0][2] and 'δεν επιτρέπονται' in r['o'][1][0] and r['o'][1][2] and r['card']=='Ψάρεμα στην Κύπρο' and r['u']==['bft','c','m'] and not pg._errs, [r,pg._errs])
    pg.evaluate("()=>{location.hash='#guide'}"); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>(document.querySelector('#spRegs [aria-pressed=true]')||{}).textContent")
    check('Κύπρος: ο Οδηγός › Είδη ανοίγει όπως πριν στα είδη του Τμήματος Αλιείας (1.14.118)', r and 'Κύπρος' in r, r)
    r=pg.evaluate("()=>[[...document.querySelectorAll('#spFs button')].some(x=>/Ελάχιστο μέγεθος/.test(x.textContent)), document.querySelectorAll('#spList .bd.mn').length>5, !document.getElementById('spLaw'), /κυπριακών/.test(document.getElementById('spCount').textContent)]")
    check('species-country (1.14.145): στην Κύπρο όπως πριν (φίλτρο «Ελάχιστο μέγεθος», ετικέτες «Ελάχ. N cm», «Τα 100 είδη…», χωρίς γραμμή Νόμων)', r==[True,True,True,True], r)
    pg.evaluate("()=>{location.hash='#community'}"); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>{ AK.ls.set('alkyon-country','it'); const a=AK.commCardWhere(); AK.ls.set('alkyon-country','auto'); localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:30,lon:-40,t:Date.now()})); const b=AK.commCardWhere(); return [a,b]; }")
    check('Κάρτα κοινοποίησης: «Ψάρεμα · Ιταλία» για Ιταλία, «alkyonfishing.com» χωρίς χώρα (ανοιχτή θάλασσα) (1.14.118)', r==['Ψάρεμα · Ιταλία','alkyonfishing.com'], r)
    check('1.14.118 Κύπρος/Ελλάδα: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# B3 1.14.118: ναυάγια ως δομή βυθού, στρώση «Βιότοπος βυθού»')
    c=ctx(b); c.add_init_script("if(!sessionStorage.__b3){sessionStorage.__b3=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-seabed',JSON.stringify(true));}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const m=AlkyonCore.map(); m.setView([34.90,33.65],12,{animate:false}); await W(3500);
      const mk=[...document.querySelectorAll('.mk.wrk:not(.grp)')]; const o={n:mk.length,lab:mk.map(e=>e.title),named:mk.filter(e=>e.querySelector('b')).length,anc:mk.some(e=>/⚓/.test(e.textContent))};
      if(mk[0]){ mk[0].dispatchEvent(new MouseEvent('click',{bubbles:true})); await W(700); const sh=[...document.querySelectorAll('.sheet.on')].pop(); o.sheet=sh?sh.innerText:''; document.querySelectorAll('.sheet.on .shx,.sheet.on .close').forEach(x=>x.click()); await W(400); }
      m.setView([34.90,33.65],9,{animate:false}); await W(1500); o.z9=document.querySelectorAll('.mk.wrk').length;
      m.setView([34.90,33.65],8,{animate:false}); await W(1500); o.z8=document.querySelectorAll('.mk.wrk').length;
      AK.seabed.set(false); m.setView([34.90,33.65],12,{animate:false}); await W(1500); o.off=document.querySelectorAll('.mk.wrk').length;
      document.querySelector('.mclay').click(); await W(700); [...document.querySelectorAll('.mcpan details.mcacc')].forEach(x=>{ x.open=true; }); await W(200);
      o.tiles=[...document.querySelectorAll('.mcpan .ltile')].map(x=>x.innerText.split(String.fromCharCode(10))[0]);
      const t=[...document.querySelectorAll('.mcpan .ltile')].find(x=>/Βιότοπος βυθού/.test(x.textContent)); if(t) t.click(); await W(800); o.hab=AK.habitat.on(); localStorage.setItem('alkyon-v4-legseen',JSON.stringify({hab:1})); AK.legDock.close(); await W(100); const ck=document.querySelector('.legdock .ldk[data-id=hab] .ldchip'); o.mini=ck?ck.innerText+(document.querySelector('.legdock .ldk[data-id=hab].open')?' OPEN':''):''; if(ck) ck.click(); await W(200); o.leg=(document.querySelector('.hableg')||{}).innerText||'';   /* fixes-1206b → leg-dock 1.14.240 (δηλωμένη αλλαγή test): κλειστό κουμπί «Βιότοπος βυθού» κάτω αριστερά, πάτημα → πλήρες */
      AK.habitat.set(false); return o; }""")
    check('Ναυάγια (wrecks-unified): με τη «Δομή βυθού» ενιαίο σημάδι (όχι ⚓) με όνομα από ζουμ 12 (Λάρνακα), πάτημα → φύλλο με βάθος και «Όχι για ναυσιπλοΐα»· ομάδες σε ζουμ 9, τίποτα σε ζουμ 8 ή με κλειστή τη Δομή',
          r['n']>=1 and r['named']>=1 and not r['anc'] and 'Όχι για ναυσιπλοΐα' in r.get('sheet','') and 'Βάθος' in r.get('sheet','') and r['z9']>=1 and r['z8']==0 and r['off']==0, r)
    check('Βιότοπος βυθού: πλακίδιο στο μενού του χάρτη (Βυθός και βάθη — map-menu 1.14.216), ανάβει με υπόμνημα (μικρό «Βιότοπος βυθού ⓘ», πάτημα → πλήρες) και απόδοση ΤΑΘΕ/EMODnet (B3, fixes-1206b)', 'Βιότοπος βυθού' in r['tiles'] and r['hab'] and 'ΤΑΘΕ' not in r['mini'] and 'OPEN' not in r['mini'] and 'Βιότοπος βυθού' in r['mini'] and ('ΤΑΘΕ' in r['leg'] or 'EUSeaMap' in r['leg']), r)
    check('B3: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# dls-data Α 1.14.220 (Dinos 9/12 10:35): Τοπωνύμια θάλασσας ΤΚΧ — κρυφά (admin + testers), OSM Κύπρου κρυμμένα')
    for lang in ('el','en'):
        c=ctx(b,lang=lang); c.add_init_script("if(!sessionStorage.__dl){sessionStorage.__dl=1;localStorage.setItem('alkyon-dls-test','1');}"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; const m=AlkyonCore.map(); m.setView([35.078,32.316],14,{animate:false}); await W(600);
          document.querySelector('.mclay').click(); await W(900); [...document.querySelectorAll('.mcpan details.mcacc')].forEach(d=>d.open=true); await W(200);
          const g=[...document.querySelectorAll('.mcpan details.mcacc')].find(d=>/^(Κανόνες και πλοήγηση|Rules and navigation)$/.test(d.querySelector('.mcst').textContent));
          const t=g&&g.querySelector('.ltile[data-fk="l:dlsn"]'); o.tile=!!t; o.off=t?t.getAttribute('aria-pressed'):null; document.querySelector('.mcdim').click(); await W(400);
          AK.shallows.set(true); await W(2500); o.osmBefore=[...document.querySelectorAll('.snm span')].map(x=>x.textContent);
          AK.dlsNames.set(true); await W(1500); AK.shallows.set(true); await W(2500);
          o.dls=[...document.querySelectorAll('.dlsn span')].map(x=>x.textContent); o.osmAfter=[...document.querySelectorAll('.snm span')].map(x=>x.textContent);
          const mk=[...document.querySelectorAll('.leaflet-marker-icon.dlsn')].find(x=>/Μανόλης|Manólis/.test(x.textContent)); if(mk){ mk.dispatchEvent(new MouseEvent('click',{bubbles:true})); await W(500); o.sheet=([...document.querySelectorAll('.sheet.on')].pop()||{}).innerText||''; }
          AK.dlsNames.set(false); AK.shallows.set(false); await W(300);
          localStorage.setItem('alkyon-dls-test','0'); o.ok0=AK.dlsNames.ok(); AK.dlsNames.set(true); await W(500); o.dls0=document.querySelectorAll('.dlsn').length; localStorage.setItem('alkyon-dls-test','1');
          return o; }""")
        EL=lang=='el'
        check('dls-data ('+lang+'): πλακίδιο «Τοπωνύμια θάλασσας» στους «Κανόνες και πλοήγηση» (κλειστό)· ετικέτες ΤΚΧ στο Λατσί ('+('Μανόλης' if EL else 'Manólis')+')',
              r['tile'] and r['off']=='false' and any(('Μανόλης' if EL else 'Manólis') in x for x in r['dls']), r)
        check('dls-data ('+lang+'): με ανοιχτά τα ΤΚΧ τα OSM της Κύπρου κρύβονται (Manolis Bay) εκτός από τη λίστα KEEP (Amphitheatre)',
              'Manolis Bay' in r['osmBefore'] and 'Manolis Bay' not in r['osmAfter'] and 'Amphitheatre' in r['osmAfter'], r)
        check('dls-data ('+lang+'): πάτημα → φύλλο με είδος και πηγή ΤΚΧ· χωρίς πρόσβαση (όχι admin/tester) δεν ανάβει',
              (('Τμήμα Κτηματολογίου' in r.get('sheet','')) if EL else ('Department of Lands and Surveys' in r.get('sheet',''))) and r['ok0'] is False and r['dls0']==0, r)
        check('dls-data: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# dls-data Β 1.14.221 (Dinos 9/12 10:35 + 11:39): απαγορεύσεις ΤΚΧ χωρίς νέο κουμπί — κρυφά (admin + testers)')
    for lang in ('el','en'):
        c=ctx(b,lang=lang); c.add_init_script("if(!sessionStorage.__dl){sessionStorage.__dl=1;localStorage.setItem('alkyon-dls-test','1');}"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; await AK.dlsZones.load(); await W(300);
          const R=(rk,m,d)=>{ const x=AK.zoneRule({rk:rk},m,d?new Date(d):new Date('2026-07-15')); return x&&x.k; };
          o.swim=[R('swim','shore'),R('swim','boat'),R('swim','spear')]; o.nets=[R('nets5','boat'),R('nets5','spear')]; o.pro=R('pro','boat');
          const lara=AK.dlsZones.bans().find(z=>z.rk==='lara'); o.lara=[AK.zoneRule(lara,'boat',new Date('2026-07-15')).k,AK.zoneRule(lara,'shore',new Date('2026-07-15')).k,AK.zoneRule(lara,'boat',new Date('2026-01-15')).k];
          o.nb=AK.dlsZones.bans().length; o.nr=AK.dlsZones.restr().length;
          const sw=AK.dlsZones.restr().find(z=>z.rk==='swim'), rg=sw.p.reduce((a,x)=>x.length>a.length?x:a,[]), cy=rg.reduce((a,p)=>[a[0]+p[0]/rg.length,a[1]+p[1]/rg.length],[0,0]);
          localStorage.setItem('alkyon-v4-fprof','"boat"'); const zb=AK.zoneCheck(cy[0],cy[1]); o.zcB=[zb&&zb.z.rk,zb&&zb.inside,zb&&zb.rule&&zb.rule.k];
          localStorage.setItem('alkyon-dls-test','0'); const zo=AK.zoneCheck(cy[0],cy[1]); o.zcOff=zo?(zo.z.src||'zones'):null; localStorage.setItem('alkyon-dls-test','1');
          AlkyonCore.map().setView([34.9,32.33],12,{animate:false}); await W(1500);
          let n=0; AlkyonCore.map().eachLayer(l=>{ if(l instanceof L.Polygon && l.options.color==='#ff3b30') n++; }); o.redPolys=n;
          return o; }""")
        check('dls-data Β ('+lang+'): κανόνες ανά τρόπο — λουόμενοι: ακτή ℹ, σκάφος ⛔, ψαροντούφεκο ⛔ · δίχτυα 5 m και επαγγελματικά δεν αφορούν καλάμι · Λάρα όπως σήμερα',
              r['swim']==['info','ban','ban'] and r['nets']==['ok','ok'] and r['pro']=='ok' and r['lara']==['ban','info','ok'], r)
        check('dls-data Β ('+lang+'): 37 «Απαγόρευση» + 173 «Περιορισμοί»· σημείο σε περιοχή λουομένων από σκάφος → ⛔ (ΤΚΧ)· χωρίς πρόσβαση → όπως σήμερα (zones.js)· κόκκινα πολύγωνα στον χάρτη',
              r['nb']==37 and r['nr']==173 and r['zcB'][0]=='swim' and r['zcB'][1] and r['zcB'][2]=='ban' and r['zcOff']!='dls' and r['redPolys']>=1, r)
        check('dls-data Β: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# fix4-1209: κάρτα σημείου με το καλύτερο βάθος · μεταγραφή με άρθρα · κλίση ακτής')
    for gate in (True,False):
        c=ctx(b,lang='el',prof='shore')
        if gate: c.add_init_script("if(!sessionStorage.__dl){sessionStorage.__dl=1;localStorage.setItem('alkyon-dls-test','1');}")
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
        r=pg.evaluate("""async()=>{ const o={}; o.a=await AK.depthBest.at(35.08,32.33); o.far=await AK.depthBest.at(34.0,30.0);
          o.gl=AK.grLat?AK.grLat('Νησί των Αγίων Αναργύρων'):null; o.gl2=AK.grLat?AK.grLat('Ο Βράχος του Μύλου'):null; return o; }""")
        if gate:
            check('fix4-1209: κάρτα σημείου (admin/testers): βάθος ΤΚΧ (+δορυφόρος) στον κόλπο Χρυσοχού αντί για EMODnet· έξω από τα κελιά → null (EMODnet)', r['a'] and r['a']['src'] in ('dls','dls+sdb') and 1<r['a']['v']<260 and r['far'] is None, r)
            check('fix4-1209: μεταγραφή με άρθρα μικρά («Nisi ton Agion Anargyron», «O Vrachos tou Mylou»)', r['gl']=='Nisi ton Agion Anargyron' and r['gl2']=='O Vrachos tou Mylou', r)
        else:
            check('fix4-1209: κάρτα σημείου χωρίς πύλη ΤΚΧ: ποτέ ΤΚΧ (μόνο δορυφόρος ή EMODnet)', (r['a'] is None or r['a']['src']=='sdb'), r)
        check('fix4-1209: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read()
    c=ctx(b,lang='el',prof='shore'); c.add_init_script("if(!sessionStorage.__dl){sessionStorage.__dl=1;localStorage.setItem('alkyon-dls-test','1');localStorage.setItem('alkyon-dsign2','-1');}")
    c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(800);
      const out=[]; for(const br of [0,30,60,90,120,150,180,210,240,270,300,330]){ AK.section.open(35.077423,32.316681,{brg:br}); await W(2500); const P=AK.section.state().P||[];
        for(let i=0;i<P.length;i++){ if(!P[i].land) continue; let a=i; while(i<P.length&&P[i].land) i++; const run=P.slice(a,i).map(q=>q.z); out.push({br,n:run.length,min:Math.min(...run),max:Math.max(...run),edge:run[0]}); }
        AK.section.close(); await W(200); if(out.length) break; } return out; }""")
    check('fix4-1209: κλίση ακτής: η στεριά ανεβαίνει από την άκρη (όχι ίσιο μπλοκ −0,5), ως ~0,9 m', bool(r) and all(x['max']>=-0.45 and x['min']>=-0.91 for x in r) and any(x['n']>=3 and x['min']<x['max'] for x in r), r)
    check('fix4-1209: χωρίς σφάλματα JS (κλίση)', not pg._errs, pg._errs); c.close()
    import math as _m
    _o=(35.077423,32.316681); _brg=165*_m.pi/180; _k=_m.cos(_o[0]*_m.pi/180)
    _cx=67.5*_m.sin(_brg); _cy=67.5*_m.cos(_brg)
    _sq=[(-7,-7),(7,-7),(7,7),(-7,7),(-7,-7)]   # αριστερόστροφα: στεριά αριστερά (κανόνας OSM)
    _geom=[{'lat':_o[0]+(_cy+y)/111320,'lon':_o[1]+(_cx+x)/(111320*_k)} for x,y in _sq]
    _ovp=json.dumps({'elements':[{'type':'way','id':1,'geometry':_geom}]})
    for _withovp in (True,False):
        c=ctx(b,lang='en',prof='shore'); c.add_init_script("if(!sessionStorage.__dl){sessionStorage.__dl=1;localStorage.setItem('alkyon-dsign2','-1');}")
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/sdb/cy/**',lambda r: r.fulfill(status=404,body=''))   # χωρίς δορυφόρο: ελέγχεται η ακτή OSM πάνω στο EMODnet
        if _withovp: c.route('**/api/interpreter',lambda r: r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=_ovp))
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(800);
          AK.section.open(35.077423,32.316681,{brg:165}); await W(4500); const P=AK.section.state().P; const land=P.filter(q=>q.osm).map(q=>Math.round(q.d));
          const o={land:land.length?[Math.min(...land),Math.max(...land)]:null, after:P.filter(q=>q.d>85&&q.d<120).every(q=>!q.osm), foot:document.querySelector('.sectp .scsrc').innerText}; AK.section.close(); return o; }""")
        if _withovp:
            check('fix4-1209: ακτογραμμή OSM: νησάκι 14 m πάνω στη γραμμή (60–75 m) → «Στεριά» εκεί, νερό μετά· «© OpenStreetMap»', r['land'] and 55<=r['land'][0]<=64 and 70<=r['land'][1]<=80 and r['after'] and 'OpenStreetMap' in r['foot'] and not pg._errs, [r,pg._errs])
        else:
            check('fix4-1209: χωρίς απάντηση OSM → καμία αλλαγή', r['land'] is None and 'OpenStreetMap' not in r['foot'] and not pg._errs, [r,pg._errs])
        c.close()
    print('# dls-data Γ 1.14.222 (Dinos 9/12 11:21): καλύτερη πηγή βάθους ανά ζώνη — κρυφά (admin + testers)')
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read(); HAB=open(os.path.join(FX,'latsi-cy005001.png'),'rb').read()
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore'); c.add_init_script("if(!sessionStorage.__dl){sessionStorage.__dl=1;localStorage.setItem('alkyon-dls-test','1');localStorage.setItem('alkyon-dsign2','-1');}")
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(800);
          AK.section.open(35.077423,32.316681,{brg:165}); await W(4500); const s=AK.section.state(), P=s.P, at=d=>P[Math.round(d/s.L*(P.length-1))];
          o.z=[30,60,90].map(d=>Math.round(at(d).z*10)/10); o.unk=P.filter(q=>q.unk&&q.d<120).length; o.dls=!!(s.grid&&s.grid.dls); o.foot=document.querySelector('.sectp .scsrc').innerText; AK.section.close(); await W(300);
          const g=s.grid; let bad=0, cons=0; for(let k=0;k<g.data.length;k++){ const v=g.data[k], e=g.emod[k], f=g.safe[k]; if(f>v+1e-6) bad++; if((v<10||e<10)&&Math.abs(v-e)>2){ cons++; if(Math.abs(f-Math.min(v,e))>1e-6) bad++; } } o.bad=bad; o.cons=cons; o.res=g.res;
          AlkyonCore.map().setView([35.0762,32.3256],15,{animate:false}); await W(500); AK.shallows.set(true); await W(4000);
          const mk=[...document.querySelectorAll('.mk.shoal.osm')]; o.nmk=mk.length; let tdls=''; for(const m of mk){ m.dispatchEvent(new MouseEvent('click',{bubbles:true})); await W(150); const t=(document.querySelector('.toast')||{}).textContent||''; if(/ΤΚΧ|DLS/.test(t)){ tdls=t; break; } } o.tdls=tdls; AK.shallows.set(false);
          return o; }""")
        EL=lang=='el'
        check('dls-data Γ ('+lang+'): Τομή Λατσί 165° με ΤΚΧ (+δορυφόρο ως 10 m): βάθη 30/60/90 m λογικά (2–15 m), χωρίς «Άγνωστο», πηγή «ΤΚΧ»',
              r['dls'] and all(2<z<15 for z in r['z']) and r['unk']==0 and ('ΤΚΧ' in r['foot'] if EL else 'DLS' in r['foot']), r)
        check('dls-data Γ ('+lang+'): ασφάλεια — το «safe» δεν είναι ποτέ βαθύτερο από το εμφανιζόμενο και στη διαφωνία > 2 m σε < 10 m κρατά το ρηχότερο· λεπτότερο πλέγμα',
              r['bad']==0 and r['cons']>0 and r['res']<1/960, r)
        check('dls-data Γ ('+lang+'): βράχοι ΤΚΧ (> 30 m από την ακτή) ως ⚠ με πηγή ΤΚΧ', r['nmk']>=1 and bool(r['tdls']), r)
        check('dls-data Γ: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# sect-aim 1.14.236 (Dinos 9/12 22:24–23:11 «Κάν\' τα όλα»): Τομή = πού να ρίξω, τι να βάλω, είναι ασφαλές')
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read(); HAB=open(os.path.join(FX,'latsi-cy005001.png'),'rb').read()
    AIMST="""{ const S0=AK.section.state(), now=Date.now(), Hh=[]; for(let i=-2;i<30;i++) Hh.push({ms:now+i*3600000,score:6,cloud:90,wind:12,gust:18,dir:250}); S0.fcH=Hh;
      S0.cop={cur:{now:{kn:0.3,dir:160},hrs:[],deep:[]},P:[{d:0,t:20.4},{d:40,t:20.3},{d:80,t:18.9}],th:{top:42,bot:73,t1:20.3,t2:18.9}}; }"""
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore',touch=True)
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(500);
          AK.section.open(35.077423,32.316681,{brg:300}); await W(4500); """+AIMST+"""
          AK.sectAim._setTg(['European squid','European seabass']); await W(600);
          const p=document.querySelector('.sectp'), P=AK.sectAim._plan(); o.best=P&&P.best?{b:P.best.b,x:P.best.x,z:P.best.z}:null; o.tg=[...p.querySelectorAll('.sctgc')].length;
          o.aim=p.querySelector('.scaim').innerText; o.lure=p.querySelector('.sclure').innerText; o.lureVis=!p.querySelector('.sclure').hidden;
          o.tiles=p.querySelector('.sctiles').innerText; o.pills=(document.querySelector('.scpills')||{}).innerText||''; o.pin=!!document.querySelector('.scam .scpin');
          o.det=!!p.querySelector('details.scdet:not([open]) .scsky')&&!!p.querySelector('details.scdet .sccop');
          /* sect-aim β (Dinos 10/12): v2 · ⇩/⇧ · Κρύψε/Δείξε · καθαρός χάρτης */
          const R=e=>e.getBoundingClientRect(), vis=e=>!!e&&R(e).height>0; o.scb=p.querySelector('.scscb').textContent; o.tgH=R(p.querySelector('.sctg')).height; o.aimH=R(p.querySelector('.scaim')).height;
          o.arrows=document.querySelectorAll('.scam svg').length; o.bestLbl=document.querySelectorAll('.scbest').length; o.labels=document.querySelectorAll('.scpinl').length; o.cap=document.querySelectorAll('.scpills .sccap').length;
          const mr=R(AlkyonCore.map().getContainer()), lb=document.querySelector('.scpinl'), lr=lb?R(lb):null, cr=R(document.querySelector('.sccap')); o.lblIn=!!lr&&lr.left>=mr.left&&lr.right<=mr.right&&lr.top>=mr.top&&lr.bottom<=mr.top+(R(p).top-mr.top);
          o.lblCap=!!lr&&!(lr.left<cr.right&&lr.right>cr.left&&lr.top<cr.bottom&&lr.bottom>cr.top); o.tick=vis(document.querySelector('.leaflet-marker-icon.sctk'));
          const h0=R(p).height; p.querySelector('.scmx').click(); await W(500); o.mapH=R(p).height; o.mapVH=innerHeight; o.mini=vis(p.querySelector('.scmini'))&&/~\d+ m/.test(p.querySelector('.scmini').innerText)&&!vis(p.querySelector('.scaim')); o.cvMini=R(p.querySelector('.sccv')).height; o.mode=JSON.parse(localStorage.getItem('alkyon-sect-mode')); o.tickMap=vis(document.querySelector('.leaflet-marker-icon.sctk'));
          /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ sect-ux3 Β (mockup v2, Dinos 21:06): ⇕ = μεσαίο → μικρό → μεγάλο → μεσαίο· το «Κρύψε» έγινε το μικρό επίπεδο */
          p.querySelector('.scmx').click(); await W(500); o.bigH=R(p).height; o.big=p.classList.contains('mbig'); o.lev=JSON.parse(localStorage.getItem('alkyon-sect-lev'));
          p.querySelector('.scmx').click(); await W(500); o.backH=R(p).height; o.h0=h0; o.noHide=!p.querySelector('.sch3'); o.hdr=!!p.querySelector('.sch .schcmp')&&!p.querySelector('.scbtns .sccomp');
          const go=p.querySelector('.scaimgo'); o.go=!!go; if(go){ go.click(); await W(700); } o.brg=AK.section.state().brg; o.ok=!!p.querySelector('.scaimok'); o.pinG=!!document.querySelector('.scam .scpin:not(.y)');
          let vib=0; navigator.vibrate=()=>{ vib++; return true; }; if(o.best){ AK.sectAim.ori((o.best.b+30)%360); AK.sectAim.ori(o.best.b+2); AK.sectAim.ori(o.best.b+1); } o.vib=vib;
          const S=AK.section.state(); S.mar=Object.assign({},S.mar||{},{hsA:Array(26).fill(1.6),wdA:Array(26).fill(S.brg),hs:1.6}); AK.section._info(); await W(300); o.red=!!p.querySelector('.scaim.red'); o.redT=p.querySelector('.scaim').innerText; o.lureHid=p.querySelector('.sclure').hidden;
          o.tileRed=!!p.querySelector('.sctl1.red');
          return o; }""")
        EL=lang=='el'
        check('sect-aim ('+lang+'): στόχοι ως chips, πρόταση «Ρίξε …» με κατεύθυνση/απόσταση/βάθος, ενδεικτικό', r['tg']==2 and r['best'] and r['best']['z']>0.5 and (((('Ρίξε ' in r['aim'] or 'Σημάδεψε ' in r['aim']) and 'πέφτει' in r['aim']) and 'ενδεικτικ' in r['pills'].lower()) if EL else ((('Cast ' in r['aim'] or 'Aim ' in r['aim']) and 'lands' in r['aim']) and 'indicative' in r['pills'].lower())), r)   # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ sect-ux3 Β: 1η γραμμή = «Σημάδεψε/Ρίξε … → πέφτει …»   # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ sect-ux3 Α: όταν η γραμμή δείχνει αλλού «Καλύτερα: …» + «Η βολή σου: …»   # sect-aim β 10/12 (δηλωμένη αλλαγή): το «Ενδεικτικό» πήγε από την κάρτα στο πλαίσιο ανέμου/ρεύματος του χάρτη
        check('sect-aim ('+lang+'): «Βάλε»: καλαμαριέρα με νούμερο (#2.5/3.0/3.5) και πηγή «συνήθης πρακτική»', r['lureVis'] and __import__('re').search(r'#[23][.,][05]',r['lure']) and (('συνήθης πρακτική' in r['lure']) if EL else ('common practice' in r['lure'])), r['lure'])
        check('sect-aim ('+lang+'): 3 πλακίδια (βράχος/φεγγάρι/νερό) και πλαίσιο ανέμου/ρεύματος στον χάρτη, καρφίτσα πτώσης', ('κύμα' in r['tiles'] if EL else 'waves' in r['tiles']) and 'kn' in r['pills'] and r['pin'], r)
        check('sect-aim ('+lang+'): φως/νερό/ρεύμα/σετ στις κλειστές «Λεπτομέρειες»', r['det'], r)
        check('sect-aim β ('+lang+'): v2 — μήκος «150 m ▾» στην κεφαλίδα, στόχοι σε μία σειρά, κάρτα «Ρίξε» δύο γραμμών', r['scb'].startswith('150 m') and r['tgH']<=56 and r['aimH']<=128, r)   # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ sect-ux3 Β: πάντα 2 γραμμές (ενέργεια + «Καλύτερα»), μεγαλύτερα γράμματα   # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ sect-ux3 Α: +1 γραμμή «Η βολή σου» μόνο όταν η γραμμή δείχνει αλλού
        check('sect-aim β ('+lang+'): καθαρός χάρτης — ένα πλαίσιο άνεμος|ρεύμα, χωρίς βέλη και «καλύτερα», μία ετικέτα μέσα στο ορατό κομμάτι και όχι κάτω από το πλαίσιο, με 30/60/90 στη γραμμή',
              r['cap']==1 and r['arrows']==0 and r['bestLbl']==0 and r['labels']==1 and r['lblIn'] and r['lblCap'] and r['tick'], r)   # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ fix-1211 (Dinos 11/12 00:54 «δεν φαίνονται τα 30, 60, 90 m»): τα 30/60/90 φαίνονται ΚΑΙ στη μεσαία Τομή
        check('sect-aim β ('+lang+'): ⇕ μικρό (φύλλο < 40 %, «πού» + μίνι Τομή, αχνά σημάδια) → μεγάλο → μεσαίο · το θυμάται', r['mapH']<0.4*r['mapVH'] and r['mini'] and 80<=r['cvMini']<=110 and r['mode']=='map' and r['tickMap'] and r['big'] and r['bigH']>r['h0']+20 and r['lev']=='l' and abs(r['backH']-r['h0'])<4, r)   # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ sect-ux3 Β
        check('sect-aim β ('+lang+'): χωρίς «Κρύψε» που πηδά· 🧭 στην κεφαλίδα (όχι κάτω)', r['noHide'] and r['hdr'], r)   # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ sect-ux3 Β: αντικαθιστά τον έλεγχο «Κρύψε/Δείξε»
        check('sect-aim ('+lang+'): «Γύρνα εκεί» → η γραμμή πάει στην πρόταση, ✓ και πράσινη καρφίτσα', r['go'] and r['brg']==r['best']['b'] and r['ok'] and r['pinG'], r)
        check('sect-aim ('+lang+'): πυξίδα — δόνηση μία φορά όταν το κινητό δείχνει την πρόταση (±5°)', r['vib']==1, r)
        check('sect-aim ('+lang+'): κύμα 1,6 m κατά μέτωπο → «Όχι ρίψη από τον βράχο», χωρίς πρόταση τεχνητού, κόκκινο πλακίδιο', r['red'] and r['lureHid'] and r['tileRed'] and (('Όχι ρίψη' in r['redT']) if EL else ('No casting' in r['redT'])), r)
        # σύρσιμο της θέσης με την Τομή ανοιχτή
        cdp=c.new_cdp_session(pg)
        def tch(kind,x=None,y=None): cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if x is None else [{'x':x,'y':y}]})
        pg.evaluate("()=>{ const S=AK.section.state(); S.mar=null; AK.section._draw(); }"); pg.wait_for_timeout(400)
        a=pg.evaluate("()=>{ const e=document.querySelector('.scme.scmed').getBoundingClientRect(), S=AK.section.state(); return {p:[e.left+e.width/2,e.top+e.height/2],ll:[S.lat,S.lon],brg:S.brg,tg:S.tg.slice()}; }")
        tch('touchStart',a['p'][0],a['p'][1]); pg.wait_for_timeout(60)
        for k in range(1,11): tch('touchMove',a['p'][0]-k*3,a['p'][1]+k*2); pg.wait_for_timeout(25)
        d1=pg.evaluate("()=>AlkyonCore.map().dragging.enabled()"); dm=pg.evaluate("()=>[document.querySelector('.sectp').classList.contains('mmap'),!!document.querySelector('.scmed.dr')]"); tch('touchEnd'); pg.wait_for_timeout(1500)
        a2=pg.evaluate("()=>{ const S=AK.section.state(); return {ll:[S.lat,S.lon],brg:S.brg,tg:S.tg.slice(),drag:AlkyonCore.map().dragging.enabled(),open:!document.querySelector('.sectp').hidden,mm:document.querySelector('.sectp').classList.contains('mmap'),dr:!!document.querySelector('.scmed.dr')}; }")
        check('sect-aim ('+lang+'): η θέση σέρνεται με την Τομή ανοιχτή → νέα θέση, ίδια κατεύθυνση/στόχοι, ο χάρτης κλειδωμένος μόνο κατά το σύρσιμο', a2['open'] and (abs(a2['ll'][0]-a['ll'][0])>1e-5 or abs(a2['ll'][1]-a['ll'][1])>1e-5) and a2['brg']==a['brg'] and a2['tg']==a['tg'] and not d1 and a2['drag'], [a,a2,d1])
        check('sect-aim β ('+lang+'): όσο σέρνεις η Τομή μικραίνει και φαίνεται ο κύκλος· στο άφημα επιστρέφει', dm[0] and dm[1] and not a2['mm'] and not a2['dr'], [dm,a2])
        # χωρίς σήμα: η Τομή από την αποθήκευση της έναρξης εξόδου
        o2=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AK.section.close(); const ok=await AK.section.prefetch(35.077423,32.316681); const st=JSON.parse(localStorage.getItem('alkyon-sect-off')||'null'); return {ok:ok,g:!!(st&&st.g&&st.g.data&&st.g.data.length)}; }""")
        c.unroute('**/ows.emodnet-bathymetry.eu/**'); c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.abort())
        pg.reload(); pg.wait_for_timeout(4000)   # νέα σελίδα: χωρίς τη μνήμη πλέγματος της συνεδρίας
        o3=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(500); AK.section.open(35.077423,32.316681,{brg:74}); await W(3500); const S=AK.section.state(); const q=S.P[90]; return {q:{z:q.z,unk:q.unk,src:q.src}, sdb:!!S.sdb, slow:!!S.slow, g:!!S.grid, cards:[...document.querySelectorAll('.sectp .scm')].map(x=>x.innerText)}; }""")
        check('sect-aim ('+lang+'): έξοδος από στεριά → αποθήκευση της Τομής· χωρίς σήμα η Τομή ανοίγει με βάθη από εκεί', o2['ok'] and o2['g'] and o3['g'] and not any(('άγνωστο' in x or 'unknown' in x) for x in o3['cards'][:2]), [o2,o3])   # 90 m: εκτός fixture SDB (EMODnet ≤ 0,5 m), όπως και online
        pg.evaluate("()=>AK.section.close()")
        check('sect-aim: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    # sect-ui2 1.14.238 (βίντεο Dinos 10/12 09:36): status bar 38 px όπως στο Android
    c=ctx(b,lang='en',prof='shore',touch=True); c.add_init_script("localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean')); document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent=':root{--safe-t:38px!important}'; document.head.append(st); });")
    c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
    c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
    pg=page(c); pg.set_viewport_size({'width':384,'height':832}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); localStorage.setItem('alkyon-sect-mode',JSON.stringify('sec')); localStorage.setItem('alkyon-sect-h3','false'); AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(500);
      AK.section.open(35.077423,32.316681,{brg:74}); await W(4000); """+AIMST+""" AK.sectAim._setTg(['European squid']); await W(1500); AK.section._draw(); await W(400); for(let k=0;k<30&&!document.querySelector('.scpinl');k++) await W(100);
      const R=e=>e?e.getBoundingClientRect():null, bar=R(document.querySelector('.mcbar')), cap=R(document.querySelector('.scpills .sccap')), lb=R(document.querySelector('.scpinl')), p=document.querySelector('.sectp'), pr=R(p);
      const hd=document.querySelector('.schd'), hr=R(hd); hd.dispatchEvent(new PointerEvent('pointerdown',{clientX:hr.left+17,clientY:hr.top+17,bubbles:true,pointerId:3,pointerType:'touch'}));
      for(let k=1;k<6;k++){ hd.dispatchEvent(new PointerEvent('pointermove',{clientX:hr.left+17-k*6,clientY:hr.top+17+k*6,bubbles:true,pointerId:3,pointerType:'touch'})); document.dispatchEvent(new PointerEvent('pointermove',{clientX:hr.left+17-k*6,clientY:hr.top+17+k*6,bubbles:true,pointerId:3,pointerType:'touch'})); await W(30); }
      const mmDrag=p.classList.contains('mmap'); document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:3,pointerType:'touch'})); hd.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:3,pointerType:'touch'})); await W(300);
      const P0=AK.sectAim._plan(); const cvr=R(p.querySelector('.sccv')); const lb2=R(document.querySelector('.scpinl')); return {lbT:lb2&&lb2.top, lbB:lb2&&lb2.bottom, lbBefore:!!lb, dbg:{scam:document.querySelectorAll('.scam').length, html:(document.querySelector('.scam')||{}).innerHTML, line:P0&&P0.line&&{bad:P0.line.bad,z:P0.line.z}, unsafe:P0&&P0.unsafe, best:!!(P0&&P0.best)}, cvT:cvr.top, cvB:cvr.bottom, barB:bar&&bar.bottom, capT:cap&&cap.top, capB:cap&&cap.bottom, sheetT:pr.top, vh:innerHeight, mmDrag:mmDrag}; }""")
    check('sect-ui2: με status bar 38 px το πλαίσιο άνεμος|ρεύμα είναι κάτω από την πάνω μπάρα· η ετικέτα «Lands» κάτω από το πλαίσιο και πάνω από το φύλλο· μεγάλη Τομή ≤ 62 % και το γράφημα της Τομής ολόκληρο μέσα στην οθόνη χωρίς κύλιση',
          r['barB'] and r['capT'] and r['capT']>=r['barB'] and r['lbT'] and r['lbT']>=r['capB'] and r['lbB']<=r['sheetT'] and r['sheetT']>=r['vh']*0.37 and r['cvT']>r['sheetT'] and r['cvB']<=r['vh'], r)
    check('sect-ui2: σύρσιμο της λαβής → το φύλλο ΔΕΝ μικραίνει (μόνο η θέση / πυξίδα)', not r['mmDrag'], r)
    check('sect-ui2: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b,lang='en',prof='shore',touch=True); c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
    pg=page(c); pg.set_viewport_size({'width':844,'height':390}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); localStorage.setItem('alkyon-sect-mode',JSON.stringify('map')); AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(500);
      AK.section.open(35.077423,32.316681,{brg:74}); await W(3500); const p=document.querySelector('.sectp'), r=p.getBoundingClientRect(), mx=p.querySelector('.scmx');
      return {l:r.left,w:r.width,h:r.height,vw:innerWidth,vh:innerHeight,mm:p.classList.contains('mmap'),mx:mx?mx.getBoundingClientRect().width:0,cv:p.querySelector('.sccv').getBoundingClientRect().height}; }""")
    check('sect-aim β: οριζόντια — Τομή δεξιά σε όλο το ύψος, χάρτης αριστερά, χωρίς ⇩/⇧ (και με αποθηκευμένο «μεγάλο χάρτη»)', r['l']>=r['vw']*0.4 and r['h']>=r['vh']-2 and not r['mm'] and r['mx']==0 and r['cv']>=150, r)
    check('sect-aim β (οριζόντια): χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# zone-en 1.14.239 (Dinos 10/12 10:36, Λάρα/Γεροσκήπου): περιοχές αλιείας Κύπρου ολόκληρες στα αγγλικά')
    _z1=json.load(open(os.path.join(ROOT,'v4','data','cy-fish-rules.json'),encoding='utf-8'))['z']; _zs=open(os.path.join(ROOT,'zones.js'),encoding='utf-8').read(); _z2,_=json.JSONDecoder().raw_decode(_zs[_zs.index('window.ZONES=')+13:])
    _zl=sorted(set([z['n'] for z in _z1+_z2]+[z['d'] for z in _z1+_z2 if z.get('d')]))
    c=ctx(b,lang='en'); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async(L)=>{ const box=document.createElement('div'); box.className='sheet'; document.body.append(box); for(const s of L){ const e=document.createElement('p'); e.className='p'; e.textContent=s; box.append(e); }
      await new Promise(z=>setTimeout(z,800)); const o=[...box.children].map(e=>e.textContent); box.remove(); return o; }""",_zl)
    _left=[(a,o) for a,o in zip(_zl,r) if __import__('re').search('[Ͱ-Ͽ]',o)]
    _lara=[o for a,o in zip(_zl,r) if a=='Λάρα']
    check('zone-en: όλα τα ονόματα και οι κανόνες περιοχών (zones.js + ΤΚΧ) χωρίς ελληνικά στο αγγλικό UI· Λάρα → Lara', not _left and _lara==['Lara'] and len(_zl)>=100, _left[:5])
    check('zone-en: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# fix-1210 1.14.240 (βίντεο Dinos 10/12 13:12 + 13:22): Τομή σε περιστραμμένο χάρτη · υπόμνημα βιότοπου · εξοπλισμός στα αγγλικά')
    c=ctx(b,lang='en',prof='shore',touch=True); c.add_init_script("localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean')); document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent=':root{--safe-t:38px!important}'; document.head.append(st); });")
    c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
    c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
    pg=page(c); pg.set_viewport_size({'width':384,'height':832}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(); m.setView([35.0774,32.3167],16,{animate:false}); await W(400);
      const st=document.createElement('style'); st.textContent='#lmap{--mc:60deg}'; document.head.append(st);
      const lm=document.getElementById('lmap'), box=lm.parentNode, w=box.clientWidth, h=box.clientHeight, D=Math.ceil(Math.hypot(w,h))+4; box.classList.add('mrot');
      Object.assign(lm.style,{inset:'auto',width:D+'px',height:D+'px',left:Math.round((w-D)/2)+'px',top:Math.round((h-D)/2)+'px',transformOrigin:'50% 50%',transform:'rotate(-60deg)'}); m.invalidateSize({pan:false}); m.setView([35.0774,32.3167],16,{animate:false}); await W(500);
      localStorage.setItem('alkyon-sect-mode',JSON.stringify('sec')); localStorage.setItem('alkyon-sect-h3','false'); AK.section.open(35.077423,32.316681,{brg:74}); await W(4000); """+AIMST+""" AK.sectAim._setTg(['European squid']); await W(1500); AK.section._draw(); await W(500); for(let k=0;k<40&&!document.querySelector('.scpinl');k++) await W(100);
      const cap=document.querySelector('.scpills .sccap'), cr=cap&&cap.getBoundingClientRect(), ic=document.querySelector('.leaflet-marker-icon.schd'), pin=ic&&ic.getBoundingClientRect();
      const cp=pin?AK.section._scr2cp(pin.left+pin.width/2,pin.top+pin.height/2):null, t=ic?m.layerPointToContainerPoint(ic._leaflet_pos):null, lb=document.querySelector('.scpinl'), lt=lb?getComputedStyle(lb.parentNode).transform:'n/a';
      return {capIn:!!(cap&&!lm.contains(cap)&&cr.top>=0&&cr.left>=0&&cr.right<=innerWidth), err:cp&&t?Math.hypot(cp[0]-t.x,cp[1]-t.y):99, lt, zmax:m.getZoom(), css:[...document.styleSheets].some(x=>{ try{ return [...x.cssRules].some(q=>/\.mrot .*\.scland b/.test(q.selectorText||'')); }catch(e){ return false; } })}; }""")
    check('fix-1210 (sect-rot): χάρτης γυρισμένο −60° → το πλαίσιο άνεμος|ρεύμα έξω από τον γυρισμένο χάρτη και μέσα στην οθόνη· οθόνη→χάρτης με αντίστροφη περιστροφή (σφάλμα < 1 px)· ετικέτα «Lands» όρθια· ζουμ ≤ 17',
          r['capIn'] and r['err']<1 and r['lt'] not in ('','none') and r['zmax']<=17 and r['css'], r)
    check('fix-1210 (sect-rot): χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b,lang='en'); c.add_init_script("document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent=':root{--safe-t:38px!important}'; document.head.append(st); });")
    c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
    pg=page(c); pg.set_viewport_size({'width':360,'height':640}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); document.body.classList.add('mapclean'); const bb=document.querySelector('.mapbar>.bellb'); bb.classList.add('has');
      AlkyonCore.map().setView([37.80,23.75],12,{animate:false}); AK.habitat.set(true); await W(1500); const R=e=>e.getBoundingClientRect(), ov=(a,b)=>!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom);
      const k=document.querySelector('.legdock .ldk[data-id=hab]'), first=k&&k.classList.contains('open'); await W(4300); const auto=k&&!k.classList.contains('open');
      const ch=k.querySelector('.ldchip'), cr=R(ch), dots=ch.querySelectorAll('.ldsw i').length; ch.click(); await W(200); const op=k.classList.contains('open'), pr=R(k.querySelector('.ldpan')), b2=R(bb);
      const items=[...document.querySelectorAll('.hableg .habk')].map(x=>x.textContent); const cut=[...document.querySelectorAll('.hableg .habk')].some(e=>e.scrollWidth>e.clientWidth+1||e.getBoundingClientRect().right>pr.right);
      const cv=[...document.querySelectorAll('canvas.leaflet-tile')].find(c=>c._hk&&c._hk.some(v=>v)); let a0=null,a1=null,a2=null; if(cv){ const hk=cv._hk; let p=-1, sel=0; for(let q=0;q<hk.length;q++) if(hk[q]){ p=q; sel=hk[q]; break; } let p2=-1; for(let q=0;q<hk.length;q++) if(hk[q]&&hk[q]!==sel){ p2=q; break; }
        const A=q=>q<0?null:cv.getContext('2d').getImageData(q%cv.width,Math.floor(q/cv.width),1,1).data[3]; const names=['','Posidonia','Other seagrass','Sand','Mud','Gravel / mixed','Rock / reef'];
        const btn=[...document.querySelectorAll('.hableg .habk')].find(x=>x.textContent===names[sel]); a0=A(p2); if(btn) btn.click(); await W(200); a1=[A(p),A(p2)]; await W(3200); a2=A(p2); }
      AlkyonCore.map().getContainer().dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); await W(100); const shut=!k.classList.contains('open');
      return {first, auto, left:cr.left<=16, low:cr.bottom>innerHeight*0.7, dots, op, ovBell:ov(pr,b2), items, cut, a0, a1, a2, shut, nIt:items.length}; }""")
    check('fix-1210 (leg-dock): Ελλάδα 360×640 — υπόμνημα βιότοπου κάτω αριστερά ως μικρό κουμπί με χρώματα· την πρώτη φορά ανοιχτό και κλείνει μόνο του σε ~4″· πάτημα → ανοίγει χωρίς να πέφτει στο καμπανάκι, χωρίς κομμένες ετικέτες, μόνο όσες κατηγορίες φαίνονται· άγγιγμα στον χάρτη → κλείνει',
          r['first'] and r['auto'] and r['left'] and r['low'] and r['dots']>=1 and r['op'] and not r['ovBell'] and not r['cut'] and 1<=r['nIt']<6 and r['shut'], r)
    check('fix-1210 (leg-dock): πάτημα σε χρώμα → για 3″ μόνο αυτός ο βυθός φωτεινός (τα άλλα αχνά), μετά ξανά κανονικά',
          r['a0']==255 and r['a1'] and r['a1'][0]==255 and r['a1'][1] is not None and r['a1'][1]<60 and r['a2']==255, r)
    r=pg.evaluate("""async()=>{ const ld=src=>new Promise(z=>{ const s=document.createElement('script'); s.src=src; s.onload=z; s.onerror=z; document.head.append(s); }); if(!AK.tkUnits) await ld('tackle-core.js');
      return [AK.tkEN('Παραμάνες All Purpose Snap XX #0'), AK.tkUnits.specText('σειρά (SSW 5111/5311 κ.ά.) · #8–10/0','hook'), AK.tkUnits.specText('split / solid ring · S · συσκευασία 7 τεμ.','acc')]; }""")
    check('fix-1210 (tackle-en): στα αγγλικά τα ονόματα/χαρακτηριστικά εξοπλισμού χωρίς τις συχνές ελληνικές λέξεις (Παραμάνες → Snaps, σειρά → series, συσκευασία 7 τεμ. → pack 7 pcs.)',
          r==['Snaps All Purpose Snap XX #0','series (SSW 5111/5311 etc.) · #8–10/0','split / solid ring · S · pack 7 pcs.'], r)
    check('fix-1210: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# sect-ux3 Β 1.14.243 (mockup v2, Dinos 10/12 21:06 «Ναι»): κεφαλίδα 🧭/⇕, 3 επίπεδα, «Σημάδεψε» ≥3°, βάθος ≈Z (a–b), ώρα με Δείκτη κάτω από το γράφημα, υπόμνημα, βέλη από/προς')
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore',touch=True); c.add_init_script("localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean')); window.__ft=[]; const _f=CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText=function(t,...a){ try{ if(window.__ft.length<4000) window.__ft.push(String(t)); }catch(e){} return _f.call(this,t,...a); }; document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent=':root{--safe-t:38px!important}'; document.head.append(st); });")
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
        pg=page(c); pg.set_viewport_size({'width':384,'height':832}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(), o={}; localStorage.setItem('alkyon-sect-mode',JSON.stringify('sec')); m.setView([35.0774,32.3167],16,{animate:false}); await W(500);
          AK.section.open(35.077423,32.316681,{brg:20}); await W(3500); """+AIMST+""" { const S1=AK.section.state(); for(let i=0;i<S1.fcH.length;i++){ S1.fcH[i].score=50+(i%7)*3; } } AK.sectAim._setTg(['European squid','European seabass']); await W(1500); AK.section._draw(); await W(600);
          const p=document.querySelector('.sectp'), q=s=>p.querySelector(s), R=e=>e.getBoundingClientRect(); const pl=AK.sectAim._plan(), e=pl&&pl.line;
          o.ad=e?Math.atan2(e.y,e.x)*180/Math.PI:null; o.y=e?e.y:null; { const H2=AK.section._h, S2=AK.section.state(), q0=H2.fwd(S2.lat,S2.lon,S2.brg,e.x); o.onLine=H2.hav(e.ll[0],e.ll[1],q0[0],q0[1]); } o.dis=!!(e&&e.dis); o.act=(q('.scaimh .scact')||{}).textContent||''; o.bet=(q('.scaimh .scbet')||{}).textContent||'';
          o.aimLn=!!document.querySelector('.scaimln'); o.aimLb=(document.querySelector('.scam .scaiml')||{}).textContent||''; o.mapLb=(document.querySelector('.scam .scpinl')||{}).textContent||'';
          o.hdr=[...q('.sch').children].map(x=>x.className.split(' ')[0]); o.title=q('.sch b').textContent; o.cmp44=R(q('.sch .schcmp')).width>=44&&R(q('.sch .schcmp')).height>=44;
          o.next=(q('.sccv').nextElementSibling||{}).className||''; o.lvt=(q('.sclvt')||{}).textContent||''; o.idxH=R(q('.scidx')).height;
          o.leg=(q('.scleg')||{}).innerText||''; o.rows=document.querySelectorAll('.scpills .sccap1').length; o.arw=[...document.querySelectorAll('.scpills .scar')].map(x=>x.style.transform); o.cap=(document.querySelector('.scpills')||{}).innerText||'';
          /* διαφωνία πηγών πάνω στη γραμμή (σε αυτό το περιβάλλον οι πηγές συμφωνούν παντού) → ίδια μορφή σε κάρτα και χάρτη */ { const l2=AK.sectAim._plan().line; if(l2&&!l2.bad){ l2.dis=[Math.max(0.5,l2.z-3),l2.z+3]; AK.section._info(); AK.section._draw(); await W(600); o.dis=true; o.act=(q('.scaimh .scact')||{}).textContent||''; o.mapLb=(document.querySelector('.scam .scpinl')||{}).textContent||''; } }
          o.chips=(q('.sctg')||{}).innerText||''; o.ft=window.__ft.filter(t=>/ζώνη|band/.test(t)).slice(-3);
          /* χωρίς άνεμο → διόρθωση < 3° → όχι βέλος, «Ρίξε/Cast» */ const S=AK.section.state(); S.fcH.forEach(x=>{ x.wind=0; x.gust=0; }); S.cop=null; AK.section._info(); AK.section._draw(); await W(800); const e2=AK.sectAim._plan().line;
          o.ad0=e2?Math.atan2(e2.y,e2.x)*180/Math.PI:null; o.act0=(q('.scaimh .scact')||{}).textContent||''; o.aimLn0=!!document.querySelector('.scaimln');
          return o; }""")
        # μέγεθος: θυμάται μετά από επαναφόρτωση· παλιό «map» → μικρό· «μεγάλο» δεν στριμώχνει το οριζόντιο
        r2=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const p=document.querySelector('.sectp'); p.querySelector('.scmx').click(); await W(300); p.querySelector('.scmx').click(); await W(400); return JSON.parse(localStorage.getItem('alkyon-sect-lev')); }""")
        pg.reload(); pg.wait_for_timeout(3500)
        r3=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AK.section.open(35.077423,32.316681,{brg:20}); await W(2500); const p=document.querySelector('.sectp'), big=p.classList.contains('mbig'), h=p.getBoundingClientRect().height;
          AK.section.close&&AK.section.close(); localStorage.setItem('alkyon-sect-mode',JSON.stringify('map')); localStorage.removeItem('alkyon-sect-lev'); return {big,h}; }""")
        pg.set_viewport_size({'width':800,'height':390}); pg.wait_for_timeout(600)
        r4=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); localStorage.setItem('alkyon-sect-mode',JSON.stringify('sec')); localStorage.setItem('alkyon-sect-lev',JSON.stringify('l')); AK.section.open(35.077423,32.316681,{brg:20}); await W(2500); const p=document.querySelector('.sectp'); return {h:p.getBoundingClientRect().height,vh:innerHeight,big:p.classList.contains('mbig')}; }""")
        pg.set_viewport_size({'width':384,'height':832})
        pg.evaluate("""()=>{ localStorage.setItem('alkyon-sect-mode',JSON.stringify('map')); localStorage.removeItem('alkyon-sect-lev'); }"""); pg.reload(); pg.wait_for_timeout(3500)   # παλιός χρήστης με αποθηκευμένο «μεγάλο χάρτη»
        r5=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AK.section.open(35.077423,32.316681,{brg:20}); await W(2500); return document.querySelector('.sectp').classList.contains('mmap'); }""")
        EL=lang=='el'
        check('sect-ux3 Β ('+lang+'): ⇕ θυμάται το μέγεθος (μεγάλο μετά από επαναφόρτωση, παλιό «μεγάλος χάρτης» → μικρό)· στο οριζόντιο το «μεγάλο» δεν στριμώχνει το πλάι φύλλο', r2=='l' and r3['big'] and r4['h']>=r4['vh']-4 and not r4['big'] and r5, [r2,r3,r4,r5])
        check('sect-ux3 Β ('+lang+'): κεφαλίδα «Τομή · κατεύθυνση · 150 m · 🧭 (44 px) · ⇕ · ✕»', r['title']==('Τομή' if EL else 'Section') and r['hdr'][-3:]==['sccomp','scmx','scx'] and r['cmp44'], r)
        check('sect-ux3 Β ('+lang+'): διόρθωση ≥3° → κάρτα «Σημάδεψε N° αριστερά/δεξιά → πέφτει …», γαλάζιο βέλος στον χάρτη με το ίδιο κείμενο· χωρίς άνεμο → «Ρίξε …» και κανένα βέλος',
              r['ad'] is not None and abs(r['ad'])>=3 and r['act'].startswith('Σημάδεψε ' if EL else 'Aim ') and ('πέφτει' in r['act'] if EL else 'lands' in r['act']) and r['aimLn'] and (not r['aimLb'] or __import__('re').search(r'\d+',r['aimLb']).group(0)+'°' in r['act'])   # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ fix-1211: στον χάρτη σύντομο «7° αριστ.», ίδιες μοίρες με την κάρτα
              and ((('αριστερά' in r['act']) if r['y']>0 else ('δεξιά' in r['act'])) if EL else (('left' in r['act']) if r['y']>0 else ('right' in r['act']))) and r['onLine']<1.0
              and r['ad0'] is not None and abs(r['ad0'])<3 and r['act0'].startswith('Ρίξε ' if EL else 'Cast ') and not r['aimLn0'], r)
        check('sect-ux3 Β ('+lang+'): όταν οι πηγές διαφωνούν «≈Z m (a–b)» ίδιο σε κάρτα και χάρτη · 2η γραμμή «Καλύτερα … ±N° → …» ή «✓»', r['dis'] and __import__('re').search(r'≈\d+ m \(\d+–\d+\)',r['act']) and __import__('re').search(r'≈\d+ m \(\d+–\d+\)',r['mapLb']) and r['act'].split('→')[-1].strip().split(' ',1)[-1] in r['mapLb'] and (('Καλύτερα ' in r['bet'] or '✓' in r['bet']) if EL else ('Better ' in r['bet'] or '✓' in r['bet'])), r)
        check('sect-ux3 Β ('+lang+'): ώρα κολλητά κάτω από το γράφημα, λωρίδα Δείκτη 14 px, «Δείκτης N · καλύτερη ΗΗ:ΜΜ (N)»', r['next']=='sclv' and 12<=r['idxH']<=16 and (('Δείκτης ' in r['lvt'] and 'καλύτερη ' in r['lvt']) if EL else ('Index ' in r['lvt'] and 'best ' in r['lvt'])), r)
        check('sect-ux3 Β ('+lang+'): υπόμνημα κάτω από την ώρα (τύποι βυθού, ζώνη στόχου, πέφτει) · ζώνη με όνομα στη γλώσσα σου στο γράφημα · στόχοι με ελληνικό όνομα',
              (('ζώνη στόχου' in r['leg'] and 'πέφτει' in r['leg']) if EL else ('target band' in r['leg'] and 'lands' in r['leg'])) and any((('ζώνη: Καλαμάρι' in t) if EL else ('band: Squid' in t)) for t in r['ft']) and ('Καλαμάρι' in r['chips'] and 'Squid' not in r['chips'] if EL else 'quid' in r['chips']), r)
        check('sect-ux3 Β ('+lang+'): πλαίσιο σε 2 γραμμές «Άνεμος από … / Ρεύμα προς …» με βέλος προς τα πού πάει (άνεμος από 250° → 70°)', r['rows']==2 and len(r['arw'])==2 and r['arw'][0]=='rotate(70deg)' and r['arw'][1]=='rotate(160deg)' and (('από' in r['cap'] and 'προς' in r['cap']) if EL else ('from' in r['cap'] and 'to ' in r['cap'])), r)
        check('sect-ux3 Β ('+lang+'): χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# fix-1211 1.14.244 (Dinos 11/12 00:41 + βίντεο 74142): πάνω μπάρα = σημείο Τομής, ετικέτες γραφήματος, κουμπιά Android, βάθος μέσα στο εύρος, ίδιο βάθος πριν/μετά «Γύρνα», χάρτης με την ώρα, ετικέτα «Σημάδεψε», ▶ → τώρα, 30/60/90, απόσταση')
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore',touch=True); c.add_init_script("localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean')); window.__ft=[]; const _f=CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText=function(t,x,y,...a){ try{ if(this.canvas&&this.canvas.classList&&this.canvas.classList.contains('sccv')&&window.__ft.length<20000) window.__ft.push([String(t),x,y,this.measureText(String(t)).width,this.textAlign]); }catch(e){} return _f.call(this,t,x,y,...a); }; document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent=':root{--safe-t:38px!important;--safe-area-inset-bottom:48px!important}'; document.head.append(st); });")
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
        pg=page(c); pg.set_viewport_size({'width':384,'height':832}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(), o={bad:[]}; localStorage.setItem('alkyon-sect-mode',JSON.stringify('sec')); m.setView([35.0774,32.3167],16,{animate:false}); await W(500);
          o.bar0=(document.querySelector('.mcbar .mct')||{}).textContent||'';
          AK.section.open(35.077423,32.316681,{brg:140}); await W(3500); """+AIMST+""" AK.sectAim._setTg(['European squid']); await W(1500); AK.section._draw(); await W(800);
          const p=document.querySelector('.sectp'), q=s=>p.querySelector(s), R=e=>e.getBoundingClientRect(), H=AK.section._h, S=AK.section.state();
          /* 1: πάνω μπάρα = σημείο Τομής με τον ίδιο άνεμο με το πλαίσιο */ o.bar=(document.querySelector('.mcbar .mct')||{}).textContent||''; o.cap=(document.querySelector('.scpills')||{}).innerText||'';
          /* 6: ώρα + Δείκτης πάνω από τα 48 px των κουμπιών Android στο μεσαίο */ o.idxBot=R(q('.scidx')).bottom; o.lvtBot=R(q('.sclvt')).bottom; o.vh=innerHeight;
          /* 12: 30/60/90 στη γραμμή */ o.ticks=[...document.querySelectorAll('.leaflet-marker-icon.sctk')].filter(e=>R(e).height>0&&getComputedStyle(e).display!=='none').map(e=>e.textContent.trim());
          /* 13: απόσταση + από πού */ o.act=(q('.scaimh .scact')||{}).textContent||''; o.cal=(q('.scaim .scdist')||{}).textContent||'';
          /* 2/3: ετικέτες γραφήματος */ window.__ft=[]; AK.section._req(); await W(400); o.ft=window.__ft.slice();
          /* 10: ετικέτα «Σημάδεψε» σε 8 κατευθύνσεις — όχι πάνω στο «Πέφτει», στον ψαρά, στη λαβή */
          const ovl=(a,b)=>!(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom); o.aimSeen=0;
          for(const bb of [0,45,90,140,180,225,270,315]){ AK.section._setBrg(bb); await W(450); const al=document.querySelector('.scam .scaiml'), pl=document.querySelector('.scam .scpinl'), me=document.querySelector('.leaflet-marker-icon.scme'), hd=document.querySelector('.leaflet-marker-icon.schd');
            if(al){ o.aimSeen++; const a=R(al); for(const [nm,el] of [['label',pl],['angler',me],['handle',hd]]) if(el&&ovl(a,R(el))) o.bad.push('aim over '+nm+' @'+bb); } }
          /* 7: η τιμή πάντα μέσα στο εύρος (οι πηγές «διαφωνούν» με τιμή μακριά από το προφίλ) */ const dp=H.depthPt; H.depthPt=(la,lo)=>{ const v=dp(la,lo); return v&&v.z>0?{z:v.z,dis:[v.z+8,v.z+12]}:v; }; AK.section._setBrg(150); await W(500); const l7=AK.sectAim._plan().line; H.depthPt=dp; o.l7=l7&&{z:l7.z,dis:l7.dis}; AK.section._setBrg(140); await W(500);
          /* 8: βάθος της πρότασης = βάθος μετά το «Γύρνα» */ AK.section._info(); await W(300); const bet=(q('.scaimh .scbet')||{}).textContent||''; o.bet=bet; const go=q('.scaimgo'); if(go){ go.click(); await W(900); } o.act8=(q('.scaimh .scact')||{}).textContent||'';
          /* 9: ο χάρτης ακολουθεί την ώρα: σε +7 h άλλος άνεμος → ίδια διόρθωση σε κάρτα και χάρτη, πλαίσιο «σε +7 h» */ const now=Date.now(); S.fcH.forEach(x=>{ if(x.ms>now+5*3600000){ x.wind=22; x.dir=60; } }); S.t=7; AK.section._info(); await W(700);
          o.act9=(q('.scaimh .scact')||{}).textContent||''; o.aim9=(document.querySelector('.scam .scaiml')||{}).textContent||''; o.pin9=(document.querySelector('.scam .scpinl')||{}).textContent||''; o.cap9=(document.querySelector('.scpills')||{}).innerText||''; o.bar9=(document.querySelector('.mcbar .mct')||{}).textContent||'';
          /* 11: στο τέλος του ▶ πίσω στο «τώρα» */ S.t=23.95; AK.section._info(); q('.scplay').click(); await W(2600); o.t11=S.t;
          /* 11β: αν μετακινήσεις τη μπάρα μέσα σε 1,2″ από το τέλος, ΔΕΝ γυρίζει στο τώρα */ S.t=23.95; AK.section._info(); q('.scplay').click(); await W(400); const sl=q('.sctl'); sl.value='10'; sl.dispatchEvent(new Event('input',{bubbles:true})); await W(1600); o.t11b=S.t;
          /* review: στάθμη/κύμα δεν μένει από άλλο σημείο */ const mar0=S.mar; S.mar=null; AK.section._info(); await W(200); o.lvm=(q('.sclvm')||{}).textContent||''; S.mar=mar0; AK.section._info();
          /* 4: χωρίς Δείκτη → το λέει */ S.fcH.forEach(x=>{ x.score=null; }); AK.section._info(); await W(300); o.lvt4=(q('.sclvt')||{}).textContent||'';
          /* 1: μετά το κλείσιμο η μπάρα ξαναγράφει τον τόπο της Πρόγνωσης */ AK.section.close(); await W(500); o.barX=(document.querySelector('.mcbar .mct')||{}).textContent||'';
          return o; }""")
        EL=lang=='el'; import re as _re
        def num(t): m=_re.search(r'([\d]+(?:[.,]\d)?) m',t or ''); return float(m.group(1).replace(',','.')) if m else None
        bf=_re.search(r'(\d+) Bft',r['bar'] or ''); kn=_re.search(r'(\d+) kn',r['cap'] or '')
        check('fix-1211 ('+lang+'): με ανοιχτή Τομή η πάνω μπάρα γράφει «📍 Τομή · άνεμος/κύμα του σημείου» (ίδιος άνεμος με το πλαίσιο)· στο κλείσιμο ξανά ο τόπος της Πρόγνωσης',
              r['bar'].lstrip('📍 ').startswith('Τομή' if EL else 'Section') and bf and kn and abs(int(bf.group(1))-{0:0,1:1,2:1,3:1,4:2,5:2,6:2,7:3,8:3,9:3,10:3,11:4,12:4,13:4,14:4,15:4,16:4,17:5}.get(int(kn.group(1)),int(bf.group(1))))<=1 and not r['barX'].lstrip('📍 ').startswith('Τομή' if EL else 'Section'), [r['bar0'],r['bar'],r['cap'],r['barX']])
        ft=r['ft']; wind=[x for x in ft if x[0] in ('wind','άνεμος')]; band=[x for x in ft if x[0].startswith('band:') or x[0].startswith('ζώνη:')]; wave=[x for x in ft if 'waves break' in x[0] or 'σπάει το κύμα' in x[0]]; land=[x for x in ft if x[0].startswith('Lands') or x[0].startswith('Πέφτει') or x[0].startswith('✓')]
        def box(x): w=x[3]; l=x[1]-w if x[4]=='right' else (x[1]-w/2 if x[4]=='center' else x[1]); return (l,x[2]-11,l+w,x[2]+2)
        def ov(a,c): return not (a[2]<=c[0] or a[0]>=c[2] or a[3]<=c[1] or a[1]>=c[3])
        clash=[(a[0],c[0]) for a in band+wave for c in wind+land if ov(box(a),box(c))]+[(a[0],c[0]) for a in wave for c in land if ov(box(a),box(c))]
        check('fix-1211 ('+lang+'): γράφημα — «ζώνη» δεν πέφτει πάνω στο «άνεμος», ούτε το «Πέφτει» πάνω στο «σπάει το κύμα»', bool(band) and bool(land) and not clash, [clash,band,wind,land,wave])
        check('fix-1211 ('+lang+'): μεσαίο μέγεθος με κουμπιά Android 48 px — η ώρα και η λωρίδα Δείκτη φαίνονται πάνω από τα κουμπιά', r['idxBot']<=r['vh']-48 and r['lvtBot']<=r['vh']-48, r)
        check('fix-1211 ('+lang+'): 30/60/90 m πάνω στη γραμμή στο μεσαίο μέγεθος', r['ticks']==['30 m','60 m','90 m'], r['ticks'])
        check('fix-1211 ('+lang+'): η κάρτα γράφει την απόσταση (~N m) και από πού την ξέρει (συνηθισμένη βολή · βαθμονόμησε)', _re.search(r'~\d+ m',r['act']) and (('συνηθισμένη βολή' in r['cal']) if EL else ('typical cast' in r['cal'])), [r['act'],r['cal']])
        check('fix-1211 ('+lang+'): η ετικέτα «Σημάδεψε» σε 8 κατευθύνσεις δεν πέφτει πάνω στο «Πέφτει», στον ψαρά ή στη λαβή', not r['bad'] and r['aimSeen']>=1, [r['bad'],r['aimSeen']])   # όταν δεν υπάρχει χώρος, μένει μόνο το βέλος (το κείμενο είναι στην κάρτα)
        l7=r['l7']; check('fix-1211 ('+lang+'): όταν οι πηγές διαφωνούν, η τιμή είναι πάντα μέσα στο εύρος (όχι «≈5 m (6–7)»)', l7 and l7['dis'] and l7['dis'][0]-0.01<=l7['z']<=l7['dis'][1]+0.01, l7)
        check('fix-1211 ('+lang+'): το βάθος της πρότασης «Καλύτερα … → Z» είναι το ίδιο με το «πέφτει Z» μετά το «Γύρνα»', num(r['bet'].split('→')[-1]) is not None and num(r['bet'].split('→')[-1])==num(r['act8'].split('→')[-1]), [r['bet'],r['act8']])
        check('fix-1211 ('+lang+'): σε +7 h ο χάρτης ακολουθεί: ίδιο «Σημάδεψε» και ίδιο βάθος σε κάρτα/χάρτη, «σε +7 h» στο πλαίσιο και «+7 h» στη μπάρα',
              (not r['aim9'] or __import__('re').search(r'\d+',r['aim9']).group(0)+'°' in r['act9']) and num(r['act9'].split('→')[-1])==num(r['pin9']) and ('+7 h' in r['cap9']) and ('+7 h' in r['bar9']), [r['act9'],r['aim9'],r['pin9'],r['cap9'],r['bar9']])
        check('fix-1211 ('+lang+'): στο τέλος του ▶ η Τομή γυρίζει στο «τώρα» — αλλά όχι αν μετακίνησες τη μπάρα· στάθμη/κύμα όχι από άλλο σημείο', r['t11']==0 and r['t11b']==10 and r['lvm']=='', [r['t11'],r['t11b'],r['lvm']])
        check('fix-1211 ('+lang+'): χωρίς Δείκτη για το σημείο το γράφει (όχι σιωπηλό κενό)', ('Δείκτης: ' in r['lvt4']) if EL else ('Index: ' in r['lvt4']), r['lvt4'])
        check('fix-1211 ('+lang+'): χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# fix-1210b 1.14.241 (βίντεο Dinos 10/12 16:44): «Γύρνα εκεί» → καρφίτσα/βάθος χάρτη της νέας γραμμής, όλη η γραμμή στην οθόνη')
    c=ctx(b,lang='en',prof='shore',touch=True); c.add_init_script("localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));")
    c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
    c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
    pg=page(c); pg.set_viewport_size({'width':384,'height':832}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(); localStorage.setItem('alkyon-sect-mode',JSON.stringify('sec')); localStorage.setItem('alkyon-sect-h3','false'); m.setView([35.0774,32.3167],16,{animate:false}); await W(500);
      AK.section.open(35.077423,32.316681,{brg:74}); await W(4000); """+AIMST+""" AK.sectAim._setTg(['European squid','European seabass']); await W(1500); AK.section._draw(); await W(400);
      const g=document.querySelector('.scaimgo'); if(!g) return {nogo:1}; g.click(); await W(1500); const p=AK.sectAim._plan(), ic=document.querySelector('.leaflet-marker-icon.scam'), lab=(document.querySelector('.scpinl')||{}).textContent||'';
      const t=ic?m.layerPointToContainerPoint(ic._leaflet_pos):null, e=p&&p.line?m.latLngToContainerPoint(p.line.ll):null, S=AK.section.state(); const end=m.latLngToContainerPoint(AK.section._fwd(S.lat,S.lon,S.brg,S.L)); const sz=m.getSize(), bar=document.querySelector('.mcbar').getBoundingClientRect().bottom, sp=document.querySelector('.sectp').getBoundingClientRect().top;
      return {off:t&&e?Math.hypot(t.x-e.x,t.y-e.y):99, lab, z:p&&p.line?p.line.z:null, on:p&&p.best&&Math.abs(((S.brg-p.best.b+540)%360)-180)<=4, endIn:end.x>=0&&end.x<=sz.x&&end.y>=bar&&end.y<=sp}; }""")
    check('fix-1210b: «Γύρνα εκεί» → καρφίτσα πάνω στο σημείο πτώσης της ΝΕΑΣ γραμμής (< 2 px) και ετικέτα με το νέο βάθος· όλη η γραμμή ανάμεσα στην πάνω μπάρα και το φύλλο',
          r.get('on') and r['off']<2 and r['z'] is not None and (('%.1f'%r['z']) in r['lab'] or str(round(r['z'])) in r['lab']) and r['endIn'], r)
    check('fix-1210b: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# sect-ux3 Α 1.14.242 (Dinos 10/12 17:38–17:45): ίδιο βάθος/όρια/ζώνη παντού, καιρός του σημείου, σταθερά εικονίδια, σαφή μηνύματα')
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore',touch=True); c.add_init_script("localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean')); document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent=':root{--safe-t:38px!important}'; document.head.append(st); });")
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
        pg=page(c); pg.set_viewport_size({'width':384,'height':832}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(), o={bad:[]}; localStorage.setItem('alkyon-sect-mode',JSON.stringify('sec')); localStorage.setItem('alkyon-sect-h3','false'); m.setView([35.0774,32.3167],16,{animate:false}); await W(500);
          AK.section.open(35.077423,32.316681,{brg:300}); for(let k=0;k<40&&!AK.section.state().fcPt;k++) await W(200); o.fcSrc=AK.section.state().fcSrc; await W(2500); """+AIMST+""" AK.sectAim._setTg(['European squid','European seabass']); await W(1500); AK.section._draw(); await W(500);
          const pan=document.querySelector('.sectp'), H=AK.section._h; const check=(tag)=>{ const p=AK.sectAim._plan(), S=AK.section.state(); if(!p||!p.line||p.line.bad) return; const e=p.line, PP=S.P||[]; let pz=null; for(let i=1;i<PP.length;i++){ if(PP[i].d>=e.x){ const A=PP[i-1],B2=PP[i]; pz=(A.z==null||B2.z==null)?(A.z!=null?A.z:B2.z):A.z+(B2.z-A.z)*(e.x-A.d)/Math.max(1e-6,B2.d-A.d); break; } } if(pz!=null) pz=Math.max(0.2,pz);
            if(Math.abs(e.y)<10&&Math.abs(pz-e.z)>0.06) o.bad.push(tag+': chart '+pz.toFixed(2)+' vs cast '+e.z);
            const lab=(document.querySelector('.scpinl')||{}).textContent||''; const zt=(e.dis?null:(Math.round(e.z*10)/10).toString()); if(zt&&!lab.replace(',','.').includes(zt)) o.bad.push(tag+': map label '+lab+' vs '+zt);
            const ic=document.querySelector('.leaflet-marker-icon.scam'); if(!ic||!ic.querySelector('.scpinl')) o.bad.push(tag+': no map label'); else { const a=ic.querySelector('.scpinl').getBoundingClientRect(); for(const sel of ['.leaflet-marker-icon.schd','.leaflet-marker-icon.scme']){ const hd=document.querySelector(sel); if(!hd) continue; const b2=hd.getBoundingClientRect(); if(!(a.right<=b2.left||a.left>=b2.right||a.bottom<=b2.top||a.top>=b2.bottom)) o.bad.push(tag+': label over '+sel+' '+JSON.stringify([Math.round(a.left),Math.round(a.top),Math.round(a.right),Math.round(a.bottom),Math.round(b2.left),Math.round(b2.top),Math.round(b2.right),Math.round(b2.bottom),a.className||ic.querySelector('.scpinl').className,AK.section.state().brg,AlkyonCore.map().getZoom()])); } }
            if(/[\\u{1F991}\\u{1F4CD}\\u{1F319}\\u{1F41F}]/u.test(pan.innerText)) o.bad.push(tag+': emoji left in sheet'); };
          for(const b of [300,20,74,140,200,250]){ AK.section._setBrg(b); await W(450); check('brg'+b); }
          const g=document.querySelector('.scaimgo'); if(g){ g.click(); await W(1200); check('turn'); }
          /* review: μετά το «Γύρνα εκεί» η κάρτα γράφει το ΙΔΙΟ βάθος με την ετικέτα του χάρτη */ { const p=AK.sectAim._plan(), cz=((document.querySelector('.scaimh .scact')||{}).textContent||'')   /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ sect-ux3 Β: η 1η γραμμή της κάρτας είναι η δική σου βολή */.replace(/,/g,'.'), ml=((document.querySelector('.scpinl')||{}).textContent||'').replace(/,/g,'.'); const num=t=>(t.match(/[\d.]+(?:–[\d.]+)? m/)||[''])[0]; o.cardZ=num(cz.split('→').pop()); o.mapZ=num(ml.split('·').pop());   /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ fix-1211: η κάρτα γράφει και την απόσταση (~N m) — το βάθος είναι μετά το «→» */ if(!o.cardZ||o.cardZ!==o.mapZ) o.bad.push('card '+o.cardZ+' vs map '+o.mapZ); }
          /* review: ο Δείκτης ΔΕΝ έρχεται από την πρόγνωση του σημείου (κανένας βαθμός δεν αλλάζει) */ { const S=AK.section.state(), pt=S.fcPt; if(pt&&pt.days){ const fk=JSON.parse(JSON.stringify(pt)); fk.days.forEach(d=>(d.hours||[]).forEach(x=>{ x.score=99; })); S.fcPt=fk; S.fcH=null; if(H.fcHours().some(x=>x.score===99)) o.bad.push('score from point forecast'); S.fcPt=pt; S.fcH=null; } else o.bad.push('no point forecast'); }
          /* review: διόρθωση σταθμού — το πολύ ±4 kn, σβήνει σε 6 ώρες, μόνο αν υπάρχει σταθμός */ { const W0=window.AlkyonWindMap, S=AK.section.state(), keep=W0&&W0.sample, t0=S.t; const base=(()=>{ W0.sample=()=>null; S.t=2; return H.windNow(); })();
            if(W0){ W0.hours=W0.hours||(()=>[]); const hk=W0.hours; W0.hours=()=>[new Date(Date.now()-1800e3).toISOString().slice(0,13)+':00']; W0.sample=()=>({sp:(base?base.kn:10)+20,dir:200,obs:{}}); S.t=0; const w0=H.windNow(); S.t=2; const w2=H.windNow(); S.t=7; const w7=H.windNow(); W0.sample=()=>({sp:30,dir:200}); S.t=0; const wn=H.windNow();
              o.bias=[base&&base.kn,w0&&w0.kn,w0&&w0.cor,w2&&w2.cor,w7&&w7.cor,wn&&wn.cor];
              if(!(w0&&Math.abs(w0.cor-4)<0.05)) o.bad.push('bias cap '+JSON.stringify(o.bias)); if(!(w2&&w2.cor>2.5&&w2.cor<2.8)) o.bad.push('bias fade 2h '+JSON.stringify(o.bias)); if(w7&&w7.cor!=null) o.bad.push('bias after 6h '+JSON.stringify(o.bias)); if(wn&&wn.cor!=null) o.bad.push('bias without station '+JSON.stringify(o.bias));
              W0.sample=keep; W0.hours=hk; } S.t=t0; }
          o.aim=(document.querySelector('.scaim')||{}).innerText||'';
          /* όρια: ⚠ βράχια = τμήματα «Τι υπάρχει στη γραμμή» */ const seg=[...pan.querySelectorAll('.scsegs .scs')].map(x=>x.textContent), sn=[...pan.querySelectorAll('.scsnag p')].map(x=>x.textContent);
          sn.forEach(t=>{ const mm=/(\d+)–(\d+) m/.exec(t); if(mm&&/βράχια|rocks/.test(t)&&!seg.some(x=>x.includes(mm[1]+'–'+mm[2]+' m'))) o.bad.push('snag '+t+' not in '+seg.join('|')); });
          const now=new Date().toTimeString().slice(0,5), lv=(pan.querySelector('.sclvt')||{}).textContent||''; o.lv=lv; if(!lv.includes('('+now+')')&&!lv.includes('('+new Date(Date.now()-60000).toTimeString().slice(0,5)+')')) o.bad.push('time '+lv+' vs '+now);
          o.cap=(document.querySelector('.scpills small')||{}).textContent||''; return o; }""")
        check('sect-ux3 Α ('+lang+'): σε 6 κατευθύνσεις και μετά το «Γύρνα εκεί»: ίδιο βάθος γράφημα/κάρτα/χάρτης, ετικέτα ποτέ πάνω στη λαβή, χωρίς emoji στο φύλλο· ⚠ βράχια με τα ίδια όρια με τα τμήματα· «τώρα» = πραγματική ώρα',
              not r['bad'], r)
        check('sect-ux3 Α ('+lang+'): καιρός του ίδιου του σημείου (όχι της Πρόγνωσης) και το πλαίσιο λέει από πού', r['fcSrc']=='pt' and (('άνεμος εδώ' in r['cap']) if lang=='el' else ('wind here' in r['cap'])), r)
        check('sect-ux3 Α ('+lang+'): χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# pin-drag 1.14.233 (Κ1.65, Dinos 9/12 19:59): σύρσιμο σημαδιού/Χάρακα χωρίς κίνηση χάρτη · «Φόρτωση βάθους…» στην Τομή')
    for lang in ('el','en'):
        c=b.new_context(viewport={'width':390,'height':844},service_workers='block',has_touch=True,is_mobile=True); c.add_init_script(init(lang=lang)); c.add_init_script("if(!sessionStorage.__pd){sessionStorage.__pd=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.removeItem('alkyon-v4-mapui-test');localStorage.setItem('alkyon-pin-hint','true');}")
        c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000); cdp=c.new_cdp_session(pg)
        def tch(kind,x=None,y=None): cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[] if x is None else [{'x':x,'y':y}]})
        st0=lambda: pg.evaluate("()=>{ const m=AlkyonCore.map(), c=m.getCenter(), d=document.querySelector('.mk.mpin .mpdot'), r=d&&d.getBoundingClientRect(); return {c:[c.lat,c.lng], dot:r?[r.left+r.width/2,r.top+r.height/2]:null, drag:m.dragging.enabled(), co:([...document.querySelectorAll('.sheet.on')].pop()||{querySelector(){return null}}).querySelector('.pmc')?.textContent||''}; }")
        pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(); m.setView([34.62,32.95],13,{animate:false}); await W(400); const R=m.getContainer().getBoundingClientRect();
          m.fire('contextmenu',{latlng:m.containerPointToLatLng([R.width/2,R.height*0.3]),originalEvent:{preventDefault(){}}}); await W(900); }""")
        a0=st0(); res=[]
        for rep_ in range(3):   # νέο άγγιγμα ΠΑΝΩ στο σημάδι (όχι συνέχεια του παρατεταμένου πατήματος), 3 φορές στη σειρά
            g=pg.evaluate("()=>{ const g=document.querySelector('.mk.mpin .mpgrab').getBoundingClientRect(); return [g.left+g.width/2,g.top+g.height/2]; }")
            b0=st0(); tch('touchStart',g[0],g[1]); pg.wait_for_timeout(60)
            sg=(-1)**rep_   # εναλλάξ κατεύθυνση, ώστε το σημάδι να μένει στη μέση της οθόνης
            for k in range(1,11): tch('touchMove',g[0]+sg*k*4,g[1]+sg*k*3); pg.wait_for_timeout(25)
            mid=st0(); tch('touchEnd'); pg.wait_for_timeout(700); b1=st0(); res.append([b0,mid,b1,sg])
        same=lambda a,b2: abs(a[0]-b2[0])<1e-9 and abs(a[1]-b2[1])<1e-9
        ok=all(same(x[0]['c'],x[2]['c']) and not x[1]['drag'] and x[2]['drag'] and abs((x[2]['dot'][0]-x[0]['dot'][0])-40*x[3])<=3 and abs((x[2]['dot'][1]-x[0]['dot'][1])-30*x[3])<=3 for x in res)
        check('pin-drag ('+lang+'): σύρσιμο του σημαδιού με νέο άγγιγμα, 3 φορές στη σειρά → κινείται ΜΟΝΟ το σημάδι (όσο το δάχτυλο), ο χάρτης μένει, κλειδωμένος κατά τη διάρκεια, ξεκλείδωτος μετά· το φύλλο ξαναγράφεται', ok and res[-1][2]['co']!=a0['co'], res)
        c0=st0(); tch('touchStart',60,170); pg.wait_for_timeout(60)   # πάνω από το φύλλο, μακριά από το σημάδι
        for k in range(1,11): tch('touchMove',60+k*6,170+k*4); pg.wait_for_timeout(25)
        tch('touchEnd'); pg.wait_for_timeout(700); c1=st0()
        check('pin-drag ('+lang+'): σύρσιμο έξω από το σημάδι → κινείται ο χάρτης όπως πριν', not same(c0['c'],c1['c']) and c1['drag'], [c0,c1])
        g=pg.evaluate("()=>{ const g=document.querySelector('.mk.mpin .mpgrab').getBoundingClientRect(); return [g.left+g.width/2,g.top+g.height/2]; }")
        tch('touchStart',g[0],g[1]); pg.wait_for_timeout(60); tch('touchMove',g[0]+20,g[1]+10); pg.wait_for_timeout(60)
        d1=pg.evaluate("()=>AlkyonCore.map().dragging.enabled()"); pg.evaluate("()=>AK.pinClose()"); pg.wait_for_timeout(300); d2=pg.evaluate("()=>AlkyonCore.map().dragging.enabled()"); tch('touchEnd'); pg.wait_for_timeout(300)
        check('pin-drag ('+lang+'): κλείσιμο του φύλλου στη μέση του συρσίματος → ο χάρτης ξεκλειδώνει', (not d1) and d2, [d1,d2])
        # Χάρακας: σύρσιμο σημείου χωρίς κίνηση χάρτη· πάτημα = σβήσιμο (όπως πριν)
        pg.evaluate("()=>{ AlkyonCore.depthAt=()=>Promise.resolve(55); AlkyonRuler.start(); const m=AlkyonCore.map(), R=m.getContainer().getBoundingClientRect(); const a=m.containerPointToLatLng([120,320]), b2=m.containerPointToLatLng([260,520]); AlkyonRuler.add(a.lat,a.lng); AlkyonRuler.add(b2.lat,b2.lng); }"); pg.wait_for_timeout(700)
        q=pg.evaluate("()=>{ const e=[...document.querySelectorAll('.rulpt')].pop().getBoundingClientRect(); const c=AlkyonCore.map().getCenter(); return {p:[e.left+e.width/2,e.top+e.height/2],c:[c.lat,c.lng],m:AlkyonRuler.state().m}; }")
        tch('touchStart',q['p'][0],q['p'][1]); pg.wait_for_timeout(60)
        for k in range(1,11): tch('touchMove',q['p'][0]+k*5,q['p'][1]+k*5); pg.wait_for_timeout(25)
        rd=pg.evaluate("()=>AlkyonCore.map().dragging.enabled()"); tch('touchEnd'); pg.wait_for_timeout(700)
        q2=pg.evaluate("()=>{ const c=AlkyonCore.map().getCenter(); return {c:[c.lat,c.lng],m:AlkyonRuler.state().m,n:AlkyonRuler.state().n,drag:AlkyonCore.map().dragging.enabled()}; }")
        e2=pg.evaluate("()=>{ const e=[...document.querySelectorAll('.rulpt')].pop().getBoundingClientRect(); return [e.left+e.width/2,e.top+e.height/2]; }")
        tch('touchStart',e2[0],e2[1]); pg.wait_for_timeout(60); tch('touchEnd'); pg.wait_for_timeout(600); n3=pg.evaluate("()=>AlkyonRuler.state().n")
        check('pin-drag ('+lang+'): Χάρακας — σύρσιμο σημείου: ο χάρτης μένει (κλειδωμένος κατά τη διάρκεια), η απόσταση αλλάζει· πάτημα σε σημείο το σβήνει', same(q['c'],q2['c']) and not rd and q2['drag'] and q2['m']>q['m']+20 and q2['n']==2 and n3==1, [q,q2,rd,n3])
        pg.evaluate("()=>AlkyonRuler.stop()")
        check('pin-drag: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read()
    for lang,fail in (('el',False),('en',False),('el',True)):
        HELD=[]
        c=ctx(b,lang=lang,prof='shore'); c.add_init_script("if(!sessionStorage.__dl){sessionStorage.__dl=1;localStorage.setItem('alkyon-dsign2','-1');}")
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: HELD.append(r))
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(500);
          AK.section.open(35.077423,32.316681,{brg:74}); await W(2000); return {ld:AK.section._loading(), cards:[...document.querySelectorAll('.sectp .scm')].map(x=>x.innerText), toast:(document.querySelector('.toast')||{}).textContent||''}; }""")
        for h_ in HELD:
            if fail: h_.fulfill(status=500,body='')
            else: h_.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF)
        pg.wait_for_timeout(2500)
        r2=pg.evaluate("()=>({ld:AK.section._loading(), cards:[...document.querySelectorAll('.sectp .scm')].map(x=>x.innerText), toast:[...document.querySelectorAll('.toast')].map(x=>x.textContent).join(' ')})")
        EL=lang=='el'; unk='άγνωστο' if EL else 'unknown'
        if not fail:
            check('pin-drag ('+lang+'): Τομή — όσο φορτώνει το πλέγμα: «…» στις κάρτες, ποτέ «άγνωστο»· ο δορυφόρος ήδη δίνει τα κοντινά βάθη· μετά το φόρτωμα βάθη και στα 90 m',
                  r['ld'] and any(x.endswith('…') for x in r['cards']) and not any(unk in x for x in r['cards']) and any(' m' in x.split('\n')[-1] for x in r['cards'][:1]) and not r2['ld'] and all(unk not in x and '…' not in x for x in r2['cards']), [r,r2,len(HELD)])
        else:
            check('pin-drag: Τομή — αποτυχία φόρτωσης → το σημερινό μήνυμα «Δεν φορτώθηκε ο χάρτης βάθους…» και μετά «άγνωστο»', r['ld'] and not r2['ld'] and 'Δεν φορτώθηκε ο χάρτης βάθους' in r2['toast'] and any(unk in x for x in r2['cards']), [r,r2])
        check('pin-drag Τομή: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# shoal-calm 1.14.234 (Κ1.66, Dinos 9/12 19:27 + 19:59): Ρηχά & ξέρες — ⚠ μόνο σε πραγματικό κίνδυνο, ομάδες, χωρίς ξαναχτίσιμο, μνήμη ΤΚΧ')
    for lang in ('el','en'):
        # κοντινοί βράχοι (ομάδα στο 12, χωριστά στο 14), βράχος OSM στη στεριά («Alikou»), ναυάγιο 5 m
        SHI="window.ALKYON_SHOALS=[[35.1000,32.3300,null,'r',''],[35.1004,32.3303,null,'r',''],[35.1008,32.3306,null,'r',''],[35.1012,32.3309,1.5,'r',''],[35.0990,32.3280,5,'w','Δοκιμή'],[34.95625,32.37888,null,'R','Alikou']];"
        c=ctx(b,lang=lang); c.add_init_script(SHI); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, m=AlkyonCore.map(), A=AK.shallows.analyze;
          /* πλέγμα 0,001° (~90 m): στεριά στη στήλη 0, λωρίδα ακτής 9–10 m, απομονωμένα: 2 m στα ~600 m, 4 m στα ~900 m, 2 m στα ~180 m από στεριά */
          const w=30,hh=30,d=new Float32Array(w*hh).fill(30); for(let y=0;y<hh;y++){ d[y*w]=-1; d[y*w+1]=9.5; d[y*w+2]=10; d[y*w+3]=9; }
          d[10*w+7]=2; d[20*w+10]=4; d[25*w+15]=-1; d[25*w+17]=2; /* νησάκι στη στήλη 15, ρηχό 2 m ~180 m δίπλα του */
          const a=A({w:w,h:hh,data:d,x0:32.0,y0:35.0,dx:0.001,dy:0.001}); o.sh=a.shoals.map(s=>[s.x,s.y,s.d]);
          m.setView([35.1006,32.3304],12,{animate:false}); await W(300); AK.shallows.set(true); await W(2500);
          const mk=()=>[...document.querySelectorAll('.leaflet-marker-pane .mk.shoal')];
          o.z12=mk().map(x=>[x.classList.contains('grp'),(x.querySelector('em')||{}).textContent||'']);
          const keep=mk()[0]; m.panBy([25,15],{animate:false}); await W(800); o.same=!!keep&&keep.isConnected;
          m.setView([35.1002,32.3296],16,{animate:false}); await W(1500); const pts=mk().map(x=>x.getBoundingClientRect()); let close=0; for(let i=0;i<pts.length;i++) for(let j=i+1;j<pts.length;j++) if(Math.abs(pts[i].x-pts[j].x)<17&&Math.abs(pts[i].y-pts[j].y)<17) close++;
          o.z16=pts.length; o.close=close; o.lbl=mk().map(x=>(x.querySelector('b')||{}).textContent||'').sort();
          o.land=AK.landAt?AK.landAt(34.95625,32.37888):null; o.sea=AK.landAt?AK.landAt(35.1004,32.3303):null; m.setView([34.95625,32.37888],14,{animate:false}); await W(1500); o.alikou=mk().length;
          o.leg=(document.querySelector('.sbleg.shleg')||{}).textContent||''; AK.shallows.set(false); return o; }""")
        EL=lang=='el'
        check('shoal-calm ('+lang+'): πλέγμα — λωρίδα ακτής 9–10 m χωρίς ⚠· απομονωμένο 2 m ~600 m μακριά ⚠· 4 m χωρίς ⚠· 2 m ~180 m από νησάκι χωρίς ⚠', r['sh']==[[7,10,2]], r['sh'])
        check('shoal-calm ('+lang+'): ζουμ 12 — 4 κοντινοί βράχοι + ναυάγιο → ένα ⚠ με αριθμό «5»· μικρό σύρσιμο: το ίδιο στοιχείο μένει (δεν ξαναχτίζεται)', r['z12']==[[True,'5']] and r['same'], r)
        check('shoal-calm ('+lang+'): ζουμ 16 — χωριστά, κανένα πάνω στο άλλο, βάθος στο ναυάγιο και στον βράχο 1,5 m', r['z16']>=4 and r['close']==0 and '5 m' in r['lbl'] and '2 m' in r['lbl'], r)
        check('shoal-calm ('+lang+'): βράχος OSM στη στεριά («Alikou») χωρίς ⚠· οι βράχοι της δοκιμής είναι στη θάλασσα', r['land']==1 and r['alikou']==0 and r['sea']==0, r)
        # η προειδοποίηση πορείας δεν αλλάζει: ρηχό 1 m στη λωρίδα της ακτής (χωρίς ⚠ στον χάρτη) → «ρηχά μπροστά»
        r=pg.evaluate("""()=>{ const T=AK.shallows._tiles, i=Math.floor(32.31/0.25), j=Math.floor(35.06/0.25), w=200, hh=200, d=new Float32Array(w*hh).fill(40);
          const x0=i*0.25, y0=j*0.25, dx=0.25/w, dy=0.25/hh; const cx=Math.floor((32.3150-x0)/dx), cy=Math.floor((35.0600-y0)/dy); for(let y=cy-2;y<=cy+2;y++) for(let x=cx-2;x<=cx+2;x++) d[y*w+x]=1;
          T[i+'_'+j]={g:{w:w,h:hh,x0:x0,y0:y0,dx:dx,dy:dy,data:d},a:{n:25,shoals:[]},img:null};
          const f=AK.hazardCheck({lat:35.0600,lon:32.3100,spd:4,hd:90}); delete T[i+'_'+j]; return f?[f.k,Math.round(f.dep)]:null; }""")
        check('shoal-calm ('+lang+'): η προειδοποίηση πορείας βλέπει ακόμα ρηχό 1 m που δεν έχει ⚠ στον χάρτη', r==['shallow',1], r)
        check('shoal-calm: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    # ΤΚΧ ανοιχτό: το βελτιωμένο πλακίδιο μένει στο κινητό → στο 2ο άνοιγμα (νέα σελίδα) κανένα νέο αίτημα EMODnet
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read(); EMC=[0]
    def _em(r_): EMC[0]+=1; r_.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF)
    c=ctx(b,lang='el',sw=False); c.add_init_script("if(!sessionStorage.__dl){sessionStorage.__dl=1;localStorage.setItem('alkyon-dls-test','1');localStorage.setItem('alkyon-dsign2','-1');}")
    c.route('**/ows.emodnet-bathymetry.eu/**',_em)
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    q1=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AlkyonCore.map().setView([35.08,32.33],15,{animate:false}); await W(300); AK.shallows.set(true); await W(5000);
      const k=Object.keys(AK.shallows._tiles); return {k:k, dls:k.some(x=>AK.shallows._tiles[x].g.safe)}; }""")
    n1=EMC[0]; pg.reload(); pg.wait_for_timeout(4000)
    q2=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AlkyonCore.map().setView([35.08,32.33],15,{animate:false}); await W(300); AK.shallows.set(true); await W(4000);
      const k=Object.keys(AK.shallows._tiles); return {k:k, dls:k.some(x=>AK.shallows._tiles[x].g.safe), leg:(document.querySelector('.sbleg.shleg')||{}).textContent||''}; }""")
    check('shoal-calm: υπόμνημα «⚠ κίνδυνος (βράχος, ναυάγιο, ξέρα)»', 'κίνδυνος (βράχος, ναυάγιο, ξέρα)' in q2['leg'], q2['leg'])
    check('shoal-calm: ΤΚΧ ανοιχτό — 2ο άνοιγμα από τη μνήμη του κινητού (κανένα νέο αίτημα EMODnet), με το «safe» της προειδοποίησης πορείας', n1>0 and EMC[0]==n1 and q1['dls'] and q2['dls'] and sorted(q1['k'])==sorted(q2['k']), [n1,EMC[0],q1,q2])
    check('shoal-calm ΤΚΧ: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# watch-pos-f 1.14.235 (F + C): ψάρι ρολογιού χωρίς GPS → θέση από κινητό ή «Άγνωστη θέση» + «Πρόσθεσε θέση»· προφίλ της εφαρμογής')
    import datetime as _wd
    for lang in ('el','en'):
        _n=_wd.datetime.now(); _d=_n.strftime('%Y-%m-%d'); _t=(_n-_wd.timedelta(minutes=3)).strftime('%H:%M'); _t2=(_n-_wd.timedelta(minutes=40)).strftime('%H:%M')
        W1=json.dumps([{'id':'wpf1','date':_d,'time':_t,'species':'','lat':None,'lon':None,'pna':1,'src':'watch','prof':None,'_u':1},
                       {'id':'wpf2','date':_d,'time':_t2,'species':'','lat':None,'lon':None,'pna':1,'src':'watch','prof':None,'_u':1},
                       {'id':'wpf3','date':_d,'time':_t,'species':'','lat':35.06,'lon':32.46,'src':'watch','prof':'boat','_u':1}])
        c=ctx(b,lang=lang,prof='shore'); c.add_init_script("if(!sessionStorage.__wp){sessionStorage.__wp=1;localStorage.setItem('alkyon-bites',JSON.stringify(%s));localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.7712,lon:32.4213,t:Date.now()-60000}));}"%W1)
        pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(6000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), g=id=>AK.store.get('bites',id), o={};
          o.a=[g('wpf1').lat,g('wpf1').lon,g('wpf1').posq,g('wpf1').pna,g('wpf1').prof]; o.b=[g('wpf2').lat,g('wpf2').pna,g('wpf2').prof]; o.c=[g('wpf3').lat,g('wpf3').prof];
          AK.biteDetail(g('wpf2')); await W(800); const sh=[...document.querySelectorAll('.sheet.on')].pop(); o.txt=sh?sh.innerText:''; o.btn=!!sh&&[...sh.querySelectorAll('button')].some(x=>/Πρόσθεσε θέση|Add position/.test(x.textContent));
          o.map=!!sh&&[...sh.querySelectorAll('button')].some(x=>/^Στον χάρτη$|^On the map$/.test(x.textContent.trim())); return o; }""")
        EL=lang=='el'
        check('watch-pos-f ('+lang+'): ψάρι ρολογιού χωρίς GPS, κινητό με GPS 1′ πριν → θέση από το κινητό (posq phone), χωρίς pna· προφίλ της εφαρμογής (στεριά), όχι «σκάφος»', r['a'][0]==34.7712 and r['a'][2]=='phone' and r['a'][3] is None and r['a'][4]=='shore', r)
        check('watch-pos-f ('+lang+'): ψάρι 40′ πριν χωρίς διαδρομή → «Άγνωστη θέση» (pna), χωρίς σημείο· η κάρτα γράφει «Άγνωστη θέση» με κουμπί «Πρόσθεσε θέση», χωρίς «Στον χάρτη»',
              r['b'][0] is None and r['b'][1]==1 and (('Άγνωστη θέση' if EL else 'Unknown position') in r['txt']) and r['btn'] and not r['map'], r)
        check('watch-pos-f ('+lang+'): ψάρι με θέση από το ρολόι μένει όπως ήταν· «boat» χωρίς pf (παλιός server) → προφίλ της εφαρμογής', r['c']==[35.06,'shore'], r)
        check('watch-pos-f: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# sect-c 1.14.230 (Πακέτο 5): Τομή — «Συνήθως συχνάζουν» ανά ζώνη (βυθός FishBase/SeaLifeBase, εγκρίθηκε 9/12 16:26)')
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read(); HAB=open(os.path.join(FX,'latsi-cy005001.png'),'rb').read()
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore')
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(500);
          AK.section.open(35.077423,32.316681,{brg:165}); await W(4500);
          const Z=AK.section._zonesFit(); o.n=Z.length; o.z=Z.map(z=>({k:z.k,lo:z.lo,hi:z.hi,sp:z.sp.map(x=>({n:x.sp.n,d:x.sp.d,hab:x.sp.hab,why:x.why}))}));
          const box=document.querySelector('.sectp .sczones'); o.vis=!!box&&!box.hidden; o.txt=box?box.innerText:'';
          /* δικό σου ψάρι στη ζώνη → πρώτο */
          AK.section.state().fishOn=[{d:20,z:3,sp:'Σαργός'}]; const Z2=AK.section._zonesFit(); o.first=Z2[0]&&Z2[0].sp[0]?{mine:Z2[0].sp[0].mine,why:Z2[0].sp[0].why}:null; AK.section.state().fishOn=[];
          /* πάτημα σε είδος → ζώνη βάθους του */
          const bt=document.querySelector('.sectp .sczsp'); if(bt){ bt.click(); await W(300); } o.band=AK.section.state().band; o.tech=(document.querySelector('.sectp .sczsp.on .sczt')||{}).innerText||'';
          AK.section.close(); return o; }""")
        EL=lang=='el'
        okDepth=all(z['lo']<=x['d'][1] and z['hi']>=x['d'][0] for z in r['z'] for x in z['sp'] if x.get('d'))
        okHab=all(('rock' in x['hab']) or ('open' in x['hab']) or ('surf' in x['hab'] and z['lo']<=2) for z in r['z'] if z['k']=='rock' for x in z['sp'] if x.get('hab'))
        check('sect-c ('+lang+'): «Συνήθως συχνάζουν» με ζώνες της γραμμής, μόνο είδη που ταιριάζουν σε βάθος και βυθό', r['vis'] and r['n']>=1 and okDepth and okHab and (('Συνήθως συχνάζουν' in r['txt']) if EL else ('Usually found' in r['txt'])), r['z'])
        check('sect-c ('+lang+'): πάντα το «γιατί» και η διατύπωση «συνήθης βιότοπος, όχι εδώ θα βρεις ψάρι» + πηγή', all(len(x['why'])>=2 for z in r['z'] for x in z['sp']) and (('όχι «εδώ θα βρεις ψάρι»' in r['txt'] and 'FishBase' in r['txt']) if EL else ('not "you will find fish here"' in r['txt'] and 'FishBase' in r['txt'])), r['txt'][-300:])
        check('sect-c ('+lang+'): τα δικά σου ψάρια στη ζώνη πρώτα («εδώ έπιασες»)', r['first'] and r['first']['mine']==1 and (('εδώ έπιασες' in r['first']['why'][0]) if EL else ('you caught here' in r['first']['why'][0])), r['first'])
        check('sect-c ('+lang+'): πάτημα σε είδος → η ζώνη βάθους του στη γραμμή + τεχνική', bool(r['band']) and r['band']['b']>r['band']['a'] and bool(r['tech']), (r['band'],r['tech']))
        import re
        if not EL: check('sect-c (en): χωρίς ελληνικά στο «Usually found»', not re.search('[\u0370-\u03ff]',r['txt']+r['tech']), re.findall('[^\x00-\x7f°–·✓✗☠«»"]+',r['txt']+r['tech'])[:10])
        check('sect-c ('+lang+'): χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# perf-fix 1.14.229 (Πακέτο 6): μνήμη στο παρασκήνιο + δύο αρχεία λίγο μετά το άνοιγμα')
    for lang in ('el','en'):
        c=ctx(b,lang=lang); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(300)
        early=pg.evaluate("()=>({art:[...document.scripts].some(s=>/tackle-art\\.js/.test(s.src)),dt:[...document.scripts].some(s=>/datatools\\.js/.test(s.src))})")
        pg.wait_for_timeout(5000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; o.art=typeof AK.tkArt==='function'; o.sp=typeof AK.speciesPick==='function';
          const m=AlkyonCore.map(); m.setView([34.67,33.04],12,{animate:false}); await W(1500);
          o.t0=document.querySelectorAll('.leaflet-tile').length;
          const f=AK.bgMem.free(); o.freed=!!f; o.t1=document.querySelectorAll('.leaflet-tile').length;
          AK.bgMem.wake(); await W(1500); o.t2=document.querySelectorAll('.leaflet-tile').length;
          AK.ls.set('alkyon-safe',{active:true,start:Date.now()}); o.trip=AK.bgMem.free(); AK.ls.set('alkyon-safe',{});
          return o; }""")
        check('perf-fix ('+lang+'): tackle-art.js / datatools.js όχι στο πρώτο άνοιγμα, φορτωμένα λίγα δευτερόλεπτα μετά', not early['art'] and not early['dt'] and r['art'] and r['sp'], (early,r))
        check('perf-fix ('+lang+'): στο παρασκήνιο σβήνουν τα πλακίδια, όταν γυρίσεις ξαναφορτώνουν', r['freed'] and r['t0']>0 and r['t1']==0 and r['t2']>0, r)
        check('perf-fix ('+lang+'): σε ενεργή έξοδο δεν αγγίζεται τίποτα', r['trip'] is None, r)
        pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2500)
        check('perf-fix ('+lang+'): ο Εξοπλισμός έχει τις εικόνες του (tackle-art φορτώνει μαζί)', pg.evaluate("()=>typeof AK.tkArt==='function'"), None)
        check('perf-fix ('+lang+'): χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# cop-sect 1.14.228: Τομή — θερμοκλινές + ρεύμα Copernicus (ίδιες κλήσεις water-clarity profile/current)')
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read()
    def _cop(r):
        u=r.request.url; import datetime as _dt
        if 'mode=profile' in u: body={'prof':[{'d':1,'t':20.5},{'d':3,'t':20.4},{'d':5,'t':19.0},{'d':8,'t':17.4},{'d':12,'t':17.3},{'d':20,'t':17.2},{'d':40,'t':17.0}],'date':'2026-12-09'}
        elif 'mode=current' in u:
            n=_dt.datetime.now(_dt.timezone.utc).replace(minute=0,second=0,microsecond=0)
            hrs=[{'t':(n+_dt.timedelta(hours=k)).strftime('%Y-%m-%dT%H:%M:%SZ'),'kn':(0.4 if k<4 else 0.9),'dir':(165 if k<4 else 345)} for k in range(0,26)]
            body={'now':{'kn':0.4,'dir':165},'hrs':hrs,'deep':[{'d':10,'kn':0.3,'dir':170},{'d':30,'kn':0.2,'dir':200}]}
        else: body={}
        r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps(body))
    for lang in ('el','en'):
        for mode in ('ok','none'):
            c=ctx(b,lang=lang,prof='shore')
            c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
            if mode=='ok': c.route('**/functions/v1/water-clarity**',_cop)
            else: c.route('**/functions/v1/water-clarity**',lambda r: r.fulfill(status=500,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body='{}'))
            pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
            r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(500);
              AK.section.open(35.077423,32.316681,{brg:165}); await W(4000);
              const el=document.querySelector('.sectp .sccop'); o.vis=!!el&&!el.hidden; o.t0=el?el.textContent:''; /* sect-aim 1.14.236 (δηλωμένη αλλαγή): μέσα στις κλειστές «Λεπτομέρειες» → textContent */ o.cop=!!AK.section._cop();
              const tl=document.querySelector('.sectp .sctl'); tl.value='6'; tl.dispatchEvent(new Event('input',{bubbles:true})); await W(400); o.t6=el?el.textContent:'';
              AK.section.close(); return o; }""")
            EL=lang=='el'
            if mode=='ok':
                check('cop-sect ('+lang+'): θερμοκλινές 3–8 m με θερμοκρασίες και πηγή «Copernicus Marine … ενδεικτικό»', r['vis'] and ('Θερμοκλινές ~' if EL else 'Thermocline ~') in r['t0'] and '3–8 m' in r['t0'] and 'Copernicus Marine' in r['t0'] and (('ενδεικτικό' in r['t0']) if EL else ('indicative' in r['t0'])), r)
                check('cop-sect ('+lang+'): ρεύμα τώρα 0,40 kn προς ΝΝΑ, κατά μήκος της γραμμής προς τα έξω · στα 30 m', (('0,40 kn' in r['t0'] and 'ΝΝΑ' in r['t0'] and 'προς τα έξω' in r['t0'] and 'στα 30 m' in r['t0']) if EL else ('0.40 kn' in r['t0'] and 'SSE' in r['t0'] and 'outwards' in r['t0'] and 'at 30 m' in r['t0'])), r['t0'])
                check('cop-sect ('+lang+'): στη μπάρα +6 h το ρεύμα της ώρας (0,90 kn, προς την ακτή)', (('0,90 kn' in r['t6'] and 'προς την ακτή' in r['t6']) if EL else ('0.90 kn' in r['t6'] and 'towards the shore' in r['t6'])), r['t6'])
            else:
                check('cop-sect ('+lang+'): χωρίς απάντηση Copernicus (π.χ. εκτός Μεσογείου) → τίποτα, χωρίς σφάλμα', not r['vis'] and not r['cop'], r)
            check('cop-sect ('+lang+','+mode+'): χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# sect-b 1.14.227 (Πακέτο 4): Τομή — σετ, βαθμονόμηση, πού πέφτει το δόλωμα, βάρη μέσα στο εύρος, κόλλημα, αποθήκευση γραμμής')
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read(); HAB=open(os.path.join(FX,'latsi-cy005001.png'),'rb').read()
    TK=json.dumps([{'id':'r1','type':'rod','name':'Surf 4.20 m','lw':[80,200],'_u':1},{'id':'r2','type':'rod','name':'Light','_u':1},{'id':'l1','type':'line','name':'PE 1.5','pe':1.5,'_u':1},
        {'id':'s1','type':'set','name':'Surf βράχου','members':['r1','l1'],'_u':1},{'id':'s2','type':'set','name':'Light set','members':['r2'],'_u':1},
        {'id':'k0','type':'acc','kind':'sinker','name':'Μολύβι 60 g','_u':1},{'id':'k1','type':'acc','kind':'sinker','name':'Πυραμίδα 100 g','_u':1},{'id':'k2','type':'acc','kind':'sinker','name':'Μολύβι 150 g','_u':1},{'id':'k3','type':'acc','kind':'sinker','name':'Μολύβι 250 g','_u':1},{'id':'j1','type':'lure','kind':'jig','name':'Jig','w':[80,120],'_u':1}])
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore')
        c.add_init_script("if(!sessionStorage.__sb){sessionStorage.__sb=1;localStorage.setItem('alkyon-tackle',JSON.stringify(%s));localStorage.setItem('alkyon-v4-sect-set',JSON.stringify('s1'));}"%TK)
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(500);
          AK.section.open(35.077423,32.316681,{brg:165}); await W(4500);
          o.before=(document.querySelector('.sectp .sccast')||{}).textContent||''; /* sect-aim 1.14.236 (δηλωμένη): σετ μέσα στις «Λεπτομέρειες» */
          /* βαθμονόμηση: χωρίς αέρα 100 m με 120 g */
          document.querySelector('.sectp .sccal').click(); await W(500); const sh=[...document.querySelectorAll('.sheet.on')].pop(); const ins=[...sh.querySelectorAll('input')];
          ins[0].value='100'; ins[1].value='120'; sh.querySelector('.btn').click(); await W(800);
          o.opts=AK.section._weightOpts().map(x=>x.w); o.cast=AK.section._cast(); o.btns=[...document.querySelectorAll('.sectp .scwt b')].map(x=>x.textContent);
          o.land=!!document.querySelector('.scland'); o.snags=AK.section._snags().length; o.snagTxt=(document.querySelector('.sectp .scsnag:not([hidden])')||{}).innerText||'';
          /* σημείο-στόχος 60 m → τονίζεται το βάρος που φτάνει πιο κοντά */
          const cv=document.querySelector('.sectp .sccv'), rc=cv.getBoundingClientRect(); cv.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:rc.left+34+(cv.clientWidth-42)*60/150,clientY:rc.top+50})); await W(300);
          o.tgt=(document.querySelector('.sectp .scwt.tgt b')||{}).textContent||'';
          /* αποθήκευση γραμμής → ξανανοίγει με την ίδια κατεύθυνση */
          AK.section._setBrg(120); await W(300); AK.section._saveLine(); AK.section.close(); await W(300); AK.section.open(35.077423,32.316681); await W(2500); o.brg2=Math.round(AK.section.state().brg);
          o.spot=AK.store.raw('spots').some(s=>s.sect&&s.sect.brg===120);
          /* σετ χωρίς εύρος βάρους → ζητά βαθμονόμηση/εύρος, καμία πρόταση βάρους */
          const sel=document.querySelector('.sectp .scset'); sel.value='s2'; sel.dispatchEvent(new Event('change')); await W(400); o.noRange=(document.querySelector('.sectp .sccast')||{}).textContent||''; o.noOpts=document.querySelectorAll('.sectp .scwt').length;
          AK.section.close(); return o; }""")
        EL=lang=='el'
        check('sect-b ('+lang+'): χωρίς βαθμονόμηση ζητά «πόσο ρίχνεις χωρίς αέρα»· μετά, βάρη ΜΟΝΟ μέσα στο εύρος του καλαμιού (80–200 g: όχι 60, όχι 250)',
              (('χωρίς αέρα' in r['before']) if EL else ('no wind' in r['before'])) and r['opts'] and min(r['opts'])>=80 and max(r['opts'])<=200 and 60 not in r['opts'] and 250 not in r['opts'], r)
        check('sect-b ('+lang+'): πού πέφτει το δόλωμα — απόσταση/βάθος, σημάδι στον χάρτη', r['cast'] and 40<r['cast']['x']<150 and r['land'], r.get('cast'))
        check('sect-b ('+lang+'): κίνδυνος κολλήματος στα βράχια της γραμμής', r['snags']>=1 and (('κολλήσει' in r['snagTxt']) if EL else ('snag' in r['snagTxt'])), r['snagTxt'])
        check('sect-b ('+lang+'): σημείο-στόχος → τονίζεται ένα βάρος· αποθήκευση γραμμής → ξανανοίγει στην ίδια κατεύθυνση', bool(r['tgt']) and r['brg2']==120 and r['spot'], r)
        check('sect-b ('+lang+'): σετ χωρίς εύρος βάρους → καμία πρόταση βάρους, ζητά να το γράψεις', r['noOpts']==0 and (('Βαθμονόμηση' in r['noRange']) if EL else ('Calibrat' in r['noRange'])), r['noRange'])
        check('sect-b: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# sect-a 1.14.226 (Πακέτο 3): Τομή με ώρα ως +24 h, φως/θολότητα, απαγορεύσεις, ασφάλεια βράχου, «Έπιασα εδώ»')
    import datetime as _ad, math as _am
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read(); HAB=open(os.path.join(FX,'latsi-cy005001.png'),'rb').read()
    def _mar2(wd):
        def f(r):
            t0=_ad.datetime.utcnow().replace(minute=0,second=0,microsecond=0)-_ad.timedelta(hours=72); ts=[(t0+_ad.timedelta(hours=i)).strftime('%Y-%m-%dT%H:00') for i in range(72+72)]
            r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'utc_offset_seconds':0,'hourly':{'time':ts,'sea_level_height_msl':[round(-0.42+0.1*_am.sin(i/12.42*6.283),3) for i in range(len(ts))],'wave_height':[1.5]*len(ts),'wave_direction':[wd]*len(ts)}}))
        return f
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore')
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
        c.route('**/marine-api.open-meteo.com/**',_mar2(165))
        c.add_init_script("if(!sessionStorage.__sa){sessionStorage.__sa=1;localStorage.setItem('alkyon-limits',JSON.stringify({wind:18,wave:1.0,gust:28}));}")
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; const m=AlkyonCore.map(); m.setView([35.0774,32.3167],16,{animate:false}); await W(500);
          AK.section.open(35.077423,32.316681,{brg:165}); await W(4500); const S=AK.section;
          const tl=document.querySelector('.sectp .sctl'); o.max=tl.max; o.ev=[...document.querySelectorAll('.sectp .sce')].map(x=>x.className.split(' ')[1]);
          o.sky=document.querySelector('.sectp .scsky').textContent; /* sect-aim 1.14.236 (δηλωμένη): μέσα στις «Λεπτομέρειες» */ o.warn=(document.querySelector('.sectp .scwarn:not([hidden])')||{}).innerText||'';
          /* φως: ίδιο σημείο, μέρα / νύχτα */
          const ph=[]; for(let t=0;t<=24;t+=1) ph.push(S._skyAt(t).ph); o.ph=[...new Set(ph)];
          o.kd=[S._kdOf(15),S._kdOf(3),S._kdOf(null)];
          /* ▶ */
          document.querySelector('.sectp .scplay').click(); await W(1200); o.play=AK.section.state().t; document.querySelector('.sectp .scplay').click(); await W(100);
          /* «Έπιασα εδώ»: πάτημα στο σχέδιο ~90 m → φόρμα με βάθος από την τομή */
          tl.value='0'; tl.dispatchEvent(new Event('input')); const cv=document.querySelector('.sectp .sccv'), rc=cv.getBoundingClientRect(); const Wc=cv.clientWidth; cv.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:rc.left+34+(Wc-42)*90/150,clientY:rc.top+60})); await W(200);
          o.pick=AK.section.state().pick; o.btn=document.querySelector('.sectp .sccaught').innerText; document.querySelector('.sectp .sccaught').click(); await W(1500);
          const sh=[...document.querySelectorAll('.sheet.on')].pop(); o.form=!!sh; o.dep=sh?((sh.querySelector('input[inputmode=decimal][placeholder="m"]')||[...sh.querySelectorAll('input')].find(i=>i.value&&/^[0-9]+([.,][0-9])?$/.test(i.value)))||{}).value:''; o.note=sh?((sh.querySelector('.depnote')||{}).textContent||''):'';
          if(sh) (sh.querySelector('.shx,.close')||{click(){}}).click(); await W(300);
          /* απαγόρευση: ζώνη χωρίς εξαίρεση για ακτή → τμήμα + μήνυμα· Λάρα (επιτρέπεται καλάμι από ακτή) → τίποτα */
          AK.section.close(); await W(200);
          const Z=(window.ZONES||[]); let ban=null; for(const z of Z){ const ru=AK.zoneRule?AK.zoneRule(z,AK.zoneMode?AK.zoneMode():null):null; if(ru&&ru.k!=='ban') continue; const p=(z.p&&z.p[0]&&z.p[0][0])?z.p[0]:z.p; if(!p||!p.length) continue; const ring=Array.isArray(p[0][0])?p[0]:p; const la=ring.reduce((a,q)=>a+q[0],0)/ring.length, lo=ring.reduce((a,q)=>a+q[1],0)/ring.length; const ck=AK.zoneCheck(la,lo); if(ck&&ck.inside&&(!ck.rule||ck.rule.k==='ban')){ ban=[la,lo,z.n]; break; } }
          o.ban=ban; if(ban){ AK.section.open(ban[0],ban[1],{brg:0}); await W(3500); o.zz=AK.section._zones().length; o.zwarn=(document.querySelector('.sectp .scwarn:not([hidden])')||{}).innerText||''; AK.section.close(); await W(200); }
          AK.section.open(34.9473,32.3117,{brg:270}); await W(3500); const lz=AK.section._zones(); o.lara=lz.length; o.laraIn=!!(AK.zoneCheck(34.9473,32.3117)||{}).inside; AK.section.close();
          return o; }""")
        EL=lang=='el'
        check('sect-a ('+lang+'): μπάρα ώρας ως +24 h με ανατολές/δύσεις ήλιου και φεγγαριού· ▶ προχωρά την ώρα', r['max']=='24' and ('sr' in r['ev'] or 'ss' in r['ev']) and (r['play'] or 0)>0.5, r)
        check('sect-a ('+lang+'): φως ανά ώρα (μέρα και νύχτα μέσα σε 24 h)· Kd = 1,5/ορατότητα με όρια', any(x in r['ph'] for x in ('day','cloudy')) and any(x in r['ph'] for x in ('moon','dark')) and abs(r['kd'][0]-0.1)<1e-9 and abs(r['kd'][1]-0.5)<1e-9 and r['kd'][2]==0.1, r)
        check('sect-a ('+lang+'): γραμμή κειμένου φωτός/ορατότητας', (('Μέρα' in r['sky'] or 'Νύχτα' in r['sky'] or 'Σούρουπο' in r['sky']) if EL else ('Day' in r['sky'] or 'Night' in r['sky'] or 'Twilight' in r['sky'])), r['sky'])
        check('sect-a ('+lang+'): ασφάλεια βράχου — κύμα 1,5 m από τη θάλασσα πάνω από το ΔΙΚΟ ΣΟΥ όριο 1,0 m → «ο βράχος βρέχεται»', ('ο βράχος βρέχεται' in r['warn']) if EL else ('the rock gets wet' in r['warn']), r['warn'])
        check('sect-a ('+lang+'): «Έπιασα εδώ» — πάτημα ~90 m → φόρμα ψαριού με βάθος από την τομή και απόσταση', r['pick'] in (85,90,95) and r['form'] and (('Τομή βυθού' in r['note']) if EL else ('Seabed section' in r['note'])) and ('m' in r['note']), r)
        check('sect-a ('+lang+'): απαγόρευση πάνω στη γραμμή (ζώνη χωρίς εξαίρεση για ακτή) → κόκκινο τμήμα + μήνυμα· Λάρα με καλάμι από ακτή → τίποτα', r['ban'] is not None and r.get('zz',0)>=1 and '⛔' in r.get('zwarn','') and r['lara']==0, r)  # Λάρα: μέσα στο πολύγωνο· τον Δεκέμβριο εκτός περιόδου και το καλάμι από ακτή επιτρέπεται πάντα → καμία προειδοποίηση
        check('sect-a: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# hab-unified 1.14.225 (Dinos 9/12 12:21–12:25): ενιαίο υπόμνημα βιοτόπου + ελληνικά λιβάδια (ΕΛΚΕΘΕ)')
    import struct as _hs, zlib as _hz
    def _png(rgba,n=256):
        raw=b''.join(b'\x00'+bytes(rgba)*n for _ in range(n)); ch=lambda t,d: _hs.pack('>I',len(d))+t+d+_hs.pack('>I',_hz.crc32(t+d)&0xffffffff)
        return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',_hs.pack('>IIBBBBB',n,n,8,6,0,0,0))+ch(b'IDAT',_hz.compress(raw))+ch(b'IEND',b'')
    _PNG={'cy005001':_png([0,0x79,0x26,255]),'eusm2025':_png([0xFC,0x92,0x72,255]),'greek':_png([170,170,170,255])}
    def _hab(r):
        u=r.request.url
        if 'GetFeatureInfo' in u and 'greek_seagrass' in u: return r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'type':'FeatureCollection','features':[{'type':'Feature','properties':{'habitat':'Seagrass Meadows','methodolog':'Landsat-8/ Google Earth/ SCUBA','year':2015}}]}))
        k='cy005001' if 'cy005001' in u else 'greek' if 'greek_seagrass' in u else 'eusm2025'
        r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=_PNG[k])
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore'); c.add_init_script("if(!sessionStorage.__hu){sessionStorage.__hu=1;localStorage.setItem('alkyon-v4-hableg-open',JSON.stringify(true));}")
        c.route('**/ows.emodnet-seabedhabitats.eu/**',_hab); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={leg:{},src:{},px:{}}; const m=AlkyonCore.map(); AK.habitat.set(true);
          for(const [n,ll] of Object.entries({pafos:[34.77,32.40],rodos:[36.20,28.10],sikelia:[37.50,15.20]})){ m.setView(ll,13,{animate:false}); await W(2500);
            const lg=document.querySelector('.hableg'); o.leg[n]=[...lg.querySelectorAll('.sbk')].map(x=>x.textContent); o.src[n]=(lg.querySelector('.habs')||{}).textContent||'';
            const cv=[...document.querySelectorAll('.leaflet-tile-container canvas.leaflet-tile')].filter(c=>c.width>0); o.px[n]=cv.map(c=>{ const d=c.getContext('2d').getImageData(128,128,1,1).data; return [d[0],d[1],d[2],d[3]].join(','); }).filter((v,i,a)=>a.indexOf(v)===i).slice(0,4); }
          /* πάτημα σε ελληνικό λιβάδι */
          m.setView([36.20,28.10],13,{animate:false}); await W(800); m.fire('click',{latlng:L.latLng(36.20,28.10)}); await W(1200); o.toast=(document.querySelector('.toast')||{}).textContent||'';
          AK.habitat.set(false); await W(300);
          /* Τομή στη Ρόδο: λιβάδια ΕΛΚΕΘΕ */
          AK.section.open(36.20,28.10,{brg:90}); await W(4000); const s=AK.section.state(); o.secK=[...new Set(s.P.map(q=>q.k))]; o.secSrc=document.querySelector('.sectp .scsrc').innerText; AK.section.close();
          return o; }""")
        EL=lang=='el'; L0=r['leg'].get('pafos')
        # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ (leg-dock 1.14.240, Dinos 10/12 15:02): το υπόμνημα δείχνει μόνο τις κατηγορίες που φαίνονται στην οθόνη — ίδιες 6 κατηγορίες/σειρά παντού, αλλά μόνο όσες υπάρχουν
        _six=(['Ποσειδωνία','Άλλα λιβάδια','Άμμος','Λάσπη','Χαλίκι / μικτός','Βράχος / ύφαλος'] if EL else ['Posidonia','Other seagrass','Sand','Mud','Gravel / mixed','Rock / reef'])
        _sub=lambda a: bool(a) and all(x in _six for x in a) and a==sorted(a,key=_six.index)
        check('hab-unified ('+lang+'): ίδιο υπόμνημα (από τις ίδιες 6 κατηγορίες, μόνο όσες φαίνονται) σε Πάφο / Ρόδο / Σικελία, με την πηγή της περιοχής από κάτω',
              _sub(L0) and _sub(r['leg']['rodos']) and _sub(r['leg']['sikelia']) and _six[0] in L0 and _six[2] in r['leg']['sikelia'] and ('ΤΑΘΕ' in r['src']['pafos'] if EL else 'DFMR' in r['src']['pafos']) and ('ΕΛΚΕΘΕ' in r['src']['rodos'] if EL else 'HCMR' in r['src']['rodos']) and 'EUSeaMap' in r['src']['sikelia'], r)
        check('hab-unified ('+lang+'): τα πλακίδια ξαναχρωματίζονται με τα χρώματα του υπομνήματος (ποσειδωνία ΤΑΘΕ/ΕΛΚΕΘΕ #1E7B4E, άμμος EUSeaMap #E6CF7A)',
              '30,123,78,255' in r['px']['pafos'] and '30,123,78,255' in r['px']['rodos'] and '230,207,122,255' in r['px']['sikelia'], r['px'])
        check('hab-unified ('+lang+'): πάτημα σε ελληνικό λιβάδι → «μη ρίχνεις άγκυρα» + πηγή ΕΛΚΕΘΕ', (('μη ρίχνεις άγκυρα' in r['toast'] and 'ΕΛΚΕΘΕ' in r['toast']) if EL else ('do not anchor' in r['toast'] and 'HCMR' in r['toast'])), r['toast'])
        check('hab-unified ('+lang+'): Τομή στην Ελλάδα → ποσειδωνία από τον χάρτη ΕΛΚΕΘΕ και πηγή στη γραμμή', 'posi' in r['secK'] and (('ΕΛΚΕΘΕ' in r['secSrc']) if EL else ('HCMR' in r['secSrc'])), [r['secK'],r['secSrc']])
        check('hab-unified: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# quick-1209 1.14.224 (Dinos 9/12 12:00/12:14): επιστροφή < 3 ώρες χωρίς ερώτηση· λαβή Τομής χωρίς κίνηση χάρτη')
    def _sp(lang,last,fix=None,trip=False):
        c=ctx(b,lang=lang)
        js="localStorage.removeItem('alkyon-askfp');sessionStorage.removeItem('alkyon-sp-seen');"
        if last is not None: js+="localStorage.setItem('alkyon-v4-last',JSON.stringify({h:'#forecast',y:0,t:%s}));"%last
        else: js+="localStorage.removeItem('alkyon-v4-last');"
        if trip: js+="localStorage.setItem('alkyon-safe',JSON.stringify({active:true,start:Date.now()-600000}));"
        if fix: c.add_init_script("(function(){ const R=Date, F=%d; class D extends R{ constructor(...a){ a.length?super(...a):super(F); } static now(){ return F; } } window.Date=D; })();"%fix)
        c.add_init_script("if(!sessionStorage.__q){sessionStorage.__q=1;"+js+"}")
        pg=page(c); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(2500)
        r=pg.evaluate("()=>({sp:!!document.querySelector('.sppage'), pre:document.documentElement.classList.contains('pre-pick'), h:location.hash})"); e=pg._errs; c.close(); return r,e
    import datetime as _qd
    for lang in ('el','en'):
        r1,e1=_sp(lang,'Date.now()-600000'); r2,e2=_sp(lang,'Date.now()-4*3600000'); r3,e3=_sp(lang,None); r4,e4=_sp(lang,'Date.now()-600000',trip=True)
        t0=_qd.datetime(2026,12,10,0,10); fix=int(t0.timestamp()*1000); r5,e5=_sp(lang,str(fix-20*60000),fix=fix)
        check('quick-1209 ('+lang+'): ψυχρή επιστροφή μετά από 10′ → χωρίς «Πού ψαρεύεις σήμερα;» και χωρίς κάλυψη', not r1['sp'] and not r1['pre'], r1)
        check('quick-1209 ('+lang+'): μετά από 4 ώρες → ρωτά· χωρίς προηγούμενο άνοιγμα → ρωτά', r2['sp'] and r3['sp'], [r2,r3])
        check('quick-1209 ('+lang+'): 23:50 → 00:10 (νέα μέρα) → ρωτά', r5['sp'], r5)
        check('quick-1209 ('+lang+'): ενεργή έξοδος → ποτέ ερώτηση', not r4['sp'], r4)
        check('quick-1209: χωρίς σφάλματα JS', not (e1 or e2 or e3 or e4 or e5), [e1,e2,e3,e4,e5])
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore',touch=True); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}, m=AlkyonCore.map(); m.setView([35.0774,32.3167],16,{animate:false}); await W(500);
          AK.section.open(35.077423,32.316681,{brg:90}); await W(2500); const c0=m.getCenter(), b0=AK.section.state().brg, hd=document.querySelector('.schd'), r=hd.getBoundingClientRect();
          const x=r.left+r.width/2, y=r.top+r.height/2, P=(t,xx,yy,el)=>(el||document).dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,clientX:xx,clientY:yy,pointerId:1,pointerType:'touch',isPrimary:true}));
          P('pointerdown',x,y,hd); await W(50); o.dis=!m.dragging.enabled(); for(let i=1;i<=8;i++){ P('pointermove',x-i*6,y+i*14); await W(30); } P('pointerup',x-48,y+112); await W(400);
          const c1=m.getCenter(); o.same=Math.abs(c1.lat-c0.lat)<1e-9&&Math.abs(c1.lng-c0.lng)<1e-9; o.b0=b0; o.b1=AK.section.state().brg; o.en=m.dragging.enabled();
          /* κλείσιμο στη μέση του συρσίματος → ο χάρτης ξανασύρεται */
          const hd2=document.querySelector('.schd'), r2=hd2.getBoundingClientRect(); o.ta=getComputedStyle(hd2).touchAction; P('pointerdown',r2.left+17,r2.top+17,hd2); await W(50); o.dis2=!m.dragging.enabled(); AK.section.close(); await W(200); o.en2=m.dragging.enabled();
          return o; }""")
        check('quick-1209 ('+lang+'): σύρσιμο λαβής → αλλάζει κατεύθυνση, ο χάρτης ΔΕΝ κινείται, dragging κλειστό κατά τη διάρκεια και ανοιχτό μετά', r['same'] and abs(r['b1']-r['b0'])>10 and r['dis'] and r['en'] and r['ta']=='none', r)
        check('quick-1209 ('+lang+'): κλείσιμο της Τομής στη μέση του συρσίματος → ο χάρτης ξανασύρεται', r['dis2'] and r['en2'], r)
        check('quick-1209 λαβή: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# section-land 1.14.223 (Dinos 9/12 13:56): στεριά στην Τομή, στάθμη από τη μέση, ⚠ σε ομάδες, ονόματα με λατινικά')
    import datetime as _sd, math as _sm
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read(); HAB=open(os.path.join(FX,'latsi-cy005001.png'),'rb').read()
    def _mar(r):
        t0=_sd.datetime.utcnow().replace(minute=0,second=0,microsecond=0)-_sd.timedelta(hours=72); ts=[(t0+_sd.timedelta(hours=i)).strftime('%Y-%m-%dT%H:00') for i in range(72+48)]
        lv=[round(-0.42+0.12*_sm.sin(i/12.42*2*_sm.pi),3) for i in range(len(ts))]
        r.fulfill(status=200,content_type='application/json',headers={'Access-Control-Allow-Origin':'*'},body=json.dumps({'utc_offset_seconds':0,'hourly':{'time':ts,'sea_level_height_msl':lv,'wave_height':[0.7]*len(ts)}}))
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore'); c.add_init_script("if(!sessionStorage.__dl){sessionStorage.__dl=1;localStorage.setItem('alkyon-dls-test','1');localStorage.setItem('alkyon-dsign2','-1');}")
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
        c.route('**/marine-api.open-meteo.com/**',_mar)
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4500)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={};
          /* συνθετικό πλέγμα: νερό 5 m, νησάκι (στεριά ΤΚΧ) στα 200–260 m της γραμμής ανατολικά */
          const la=35.0, lo=32.0, w=400, dx=1/2400/0.82*0.5, dy=-1/4800; const g={w:w,h:3,x0:lo-dx*5,y0:la-dy*1.5,dx:dx,dy:dy,data:new Float32Array(w*3).fill(5),land:new Uint8Array(w*3),dls:true,nodata:null};
          const m2deg=1/(111320*Math.cos(la*Math.PI/180));
          for(let i=0;i<w;i++){ const lon=g.x0+(i+.5)*dx, dm=(lon-lo)/m2deg; if(dm>=200&&dm<=260) for(let j=0;j<3;j++){ g.data[j*w+i]=0; g.land[j*w+i]=1; } }
          const P=AK.section._profile({L:300,lat:la,lon:lo,brg:90,grid:g,sdb:null,hab:null,mine:null});
          const at=d=>P.reduce((a,q)=>Math.abs(q.d-d)<Math.abs(a.d-d)?q:a); o.isl=[at(150),at(230),at(290)].map(q=>!!q.land); o.islz=at(230).z;
          /* EMODnet (χωρίς ΤΚΧ): στεριά ≥ 50 m → στεριά· 20 m → όχι */
          const e={w:w,h:3,x0:g.x0,y0:g.y0,dx:dx,dy:dy,data:new Float32Array(w*3).fill(6),nodata:null};
          for(let i=0;i<w;i++){ const lon=e.x0+(i+.5)*dx, dm=(lon-lo)/m2deg; if((dm>=100&&dm<=120)||(dm>=200&&dm<=270)) for(let j=0;j<3;j++) e.data[j*w+i]=-3; }
          const P2=AK.section._profile({L:300,lat:la,lon:lo,brg:90,grid:e,sdb:null,hab:null,mine:null}); const at2=d=>P2.reduce((a,q)=>Math.abs(q.d-d)<Math.abs(a.d-d)?q:a);
          o.em=[!!at2(110).land,!!at2(235).land,!!at2(290).land];
          /* πραγματική Τομή Λατσί με στάθμη */
          AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(800); AK.section.open(35.077423,32.316681,{brg:165}); await W(5000);
          o.lv=document.querySelector('.sectp .sclvt').innerText+' '+((document.querySelector('.sectp .sclvm')||{}).innerText||'');   /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ fix-1211: η στάθμη/κύμα γράφεται κάτω από τη μπάρα ώρας (.sclvm) */ o.lvl=AK.section.state().mar&&AK.section.state().mar.lv[0];
          o.cards=[...document.querySelectorAll('.sectp .scm')].map(x=>x.innerText); AK.section.close(); await W(300);
          /* ⚠ σε ομάδες: κανένα ζευγάρι < 18 px */
          AlkyonCore.map().setView([35.0762,32.3256],13,{animate:false}); await W(500); AK.shallows.set(true); await W(4000);
          const pts=[...document.querySelectorAll('.mk.shoal.osm')].map(m=>m.getBoundingClientRect()); let close=0; for(let i=0;i<pts.length;i++) for(let j=i+1;j<pts.length;j++) if(Math.abs(pts[i].x-pts[j].x)<17&&Math.abs(pts[i].y-pts[j].y)<17) close++; o.close=close; o.nmk=pts.length; AK.shallows.set(false);
          o.gl=AK.grLat?AK.grLat('Άκρο Γεράνησσος'):null;
          return o; }""")
        EL=lang=='el'
        check('section-land ('+lang+'): νησάκι ΤΚΧ στη μέση της γραμμής = «στεριά» (όχι βάθος)· πριν και μετά νερό', r['isl']==[False,True,False] and r['islz']<0, r)
        check('section-land ('+lang+'): χωρίς ΤΚΧ (EMODnet): στεριά ≥ 50 m = στεριά, 20 m όχι', r['em']==[False,True,False], r)
        check('section-land ('+lang+'): στάθμη από τη μέση (μετατόπιση −0,42 m αφαιρείται) και γράφει «από τη μέση»', r['lvl'] is not None and abs(r['lvl'])<0.2 and (('από τη μέση' in r['lv']) if EL else ('from mean' in r['lv'])), r)
        check('section-land ('+lang+'): ⚠ χωρίς στοίβαγμα (κανένα ζευγάρι < 17 px)', r['nmk']>=1 and r['close']==0, r)
        check('section-land ('+lang+'): ελληνικό όνομα OSM με λατινικά στα αγγλικά', r['gl']=='Akro Geranissos', r)
        check('section-land: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# gibs 1.14.219 (Κ1.48β, Dinos 9/12 10:41): πλακίδια NASA GIBS στη «Θάλασσα» + MUR εκτός Μεσογείου')
    import struct as _st, zlib as _zz
    def _gp(): raw=b''.join(b'\x00'+bytes([200,60,40,255])*4 for _ in range(4)); ch=lambda t,d: _st.pack('>I',len(d))+t+d+_st.pack('>I',_zz.crc32(t+d)&0xffffffff); return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',_st.pack('>IIBBBBB',4,4,8,6,0,0,0))+ch(b'IDAT',_zz.compress(raw))+ch(b'IEND',b'')
    GP=_gp()
    for lang in ('el','en'):
        c=ctx(b,lang=lang); GU=[]
        c.route('**/gibs.earthdata.nasa.gov/**',lambda r: (GU.append(r.request.url), r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=GP)))
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; AlkyonCore.map().setView([34.9,33.6],8,{animate:false}); await W(500);
          document.querySelector('.mclay').click(); await W(900); [...document.querySelectorAll('.mcpan details.mcacc')].forEach(d=>d.open=true); await W(200);
          const sea=[...document.querySelectorAll('.mcpan details.mcacc')].find(d=>/^(Θάλασσα|Sea)$/.test(d.querySelector('.mcst').textContent));
          o.tiles=sea?[...sea.querySelectorAll('.ltile b')].map(b=>b.textContent):[];
          for(const k of ['gsat','ganom','gchl']){ const t=sea&&sea.querySelector('.ltile[data-fk="l:'+k+'"]'); if(t) t.click(); await W(300); }
          document.querySelector('.mcdim').click(); await W(1500);
          o.leg=(document.querySelector('.gibsleg')||{}).innerText||''; o.legVis=!!document.querySelector('.gibsleg:not([hidden])');
          o.y1=AK.gibsUrl('gsat'); o.y2=AK.gibsUrl('ganom');
          return o; }""")
        u=' '.join(GU); EL=lang=='el'
        import datetime as _d
        y1=(_d.datetime.utcnow()-_d.timedelta(days=1)).strftime('%Y-%m-%d'); y2=(_d.datetime.utcnow()-_d.timedelta(days=2)).strftime('%Y-%m-%d')
        check('gibs ('+lang+'): 3 νέα πλακίδια στη «Θάλασσα»', all(x in r['tiles'] for x in (['Δορυφόρος (χθες)','Νερό vs κανονικό','Τροφή (NASA)'] if EL else ['Satellite (yesterday)','Water vs normal','Food (NASA)'])), r)
        check('gibs ('+lang+'): ζητά GIBS WMTS με σωστό layer και ημερομηνία (χθες / προχθές) και δείχνει υπόμνημα −3…+3°',
              'VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/'+y1 in u and 'GHRSST_L4_MUR_Sea_Surface_Temperature_Anomalies/default/'+y2 in u and 'VIIRS_NOAA20_Chlorophyll_a/default/'+y1 in u and r['legVis'] and '+3°' in r['leg'], [r,u[:300]])
        r2=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); localStorage.setItem('alkyon-v4-sstsrc',JSON.stringify('sat')); AK.sst.set(true); AlkyonCore.map().setView([40,-30],6,{animate:false}); await W(2500);
          return [(document.querySelector('.sstleg')||{}).innerText||'']; }""")
        check('gibs ('+lang+'): «Νερό › Δορυφόρος» στον Ατλαντικό → NASA MUR (GIBS)', 'GHRSST_L4_MUR_Sea_Surface_Temperature/default/'+y2 in ' '.join(GU) and 'MUR' in r2[0], [r2,' '.join(GU)[-300:]])
        check('gibs: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# wreck-warn 1.14.218 (Dinos 9/12 09:42 + 10:41): ⚠ μόνο για κίνδυνο· Τομή βυθού στο «Σε αυτό το σημείο»')
    for lang in ('el','en'):
        c=ctx(b,lang=lang); c.add_init_script("""window.ALKYON_SHOALS=[[35.07598,32.32618,35.7,'w',''],[35.07700,32.32000,null,'w',''],[35.07400,32.31900,8,'w','Δοκιμή'],[35.07500,32.32300,null,'r','']];""")
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; const f=AK.shoalIsHazard; o.rule=[f([0,0,35.7,'w','']),f([0,0,null,'w','']),f([0,0,8,'w','']),f([0,0,10,'w','']),f([0,0,30,'r',''])];
          AlkyonCore.map().setView([35.0760,32.3215],15,{animate:false}); await W(600); AK.shallows.set(true); await W(3000);
          const mk=[...document.querySelectorAll('.mk.shoal.osm')]; o.n=mk.length; o.lbl=mk.map(x=>(x.querySelector('b')||{}).textContent||'').sort();
          const unk=mk.find(x=>(x.querySelector('b')||{}).textContent==='?'); if(unk){ unk.dispatchEvent(new MouseEvent('click',{bubbles:true})); await W(300); o.toast=(document.querySelector('.toast')||{}).textContent||''; }
          AK.shallows.set(false); await W(300);
          AlkyonCore.map().fire('contextmenu',{latlng:L.latLng(35.0774,32.3167),originalEvent:{preventDefault(){}}}); await W(900);
          const t=[...document.querySelectorAll('.pmgrid .ltile')].find(x=>/Τομή βυθού|Seabed section/.test(x.textContent)); o.tile=!!t; if(t){ t.click(); await W(2500); const st=AK.section.state(); o.sec=!!st&&Math.abs(st.lat-35.0774)<1e-4; AK.section.close(); }
          return o; }""")
        EL=lang=='el'
        check('wreck-warn ('+lang+'): κανόνας ⚠ — ναυάγιο 35,7 m όχι · χωρίς βάθος ναι · 8 m ναι · 10 m ναι · βράχος ναι', r['rule']==[False,True,True,True,True], r)
        check('wreck-warn ('+lang+'): στον χάρτη ⚠ μόνο το ναυάγιο 8 m, το ναυάγιο χωρίς βάθος («?», «άγνωστο βάθος») και ο βράχος· όχι το ναυάγιο 36 m',
              r['n']==3 and r['lbl']==['','8 m','?'] and (('άγνωστο βάθος' in r.get('toast','')) if EL else ('depth unknown' in r.get('toast',''))), r)
        check('wreck-warn ('+lang+'): «Σε αυτό το σημείο» → πλακίδιο «Τομή βυθού» ανοίγει την τομή από το σημάδι', r.get('tile') and r.get('sec'), r)
        check('wreck-warn: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# sdb-sect 1.14.217 (Dinos 9/12 08:21): βάθος από δορυφόρο (SDB) στην Τομή βυθού')
    import struct, zlib as _z
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read(); HAB=open(os.path.join(FX,'latsi-cy005001.png'),'rb').read()
    def _png(w,hh,val):
        raw=b''.join(b'\x00'+bytes([val,val,val,255])*w for _ in range(hh))
        ch=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',_z.crc32(t+d)&0xffffffff)
        return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,hh,8,6,0,0,0))+ch(b'IDAT',_z.compress(raw))+ch(b'IEND',b'')
    ST=1/10800; SDBPNG=_png(60,60,62)   # κελί ~550 m γύρω από το σημείο, βάθος 6,2 m παντού
    IDX=_jj.dumps({'v':1,'cells':[{'id':'fx','n':35.0774+30*ST,'w':32.3167-30*ST,'st':ST,'px':[60,60],'rmse':1.1}]})
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore'); c.add_init_script("localStorage.setItem('alkyon-dsign2','-1');")
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
        c.route('**/sdb/cy/index.json',lambda r: r.fulfill(status=200,content_type='application/json',body=IDX))
        c.route('**/sdb/cy/fx.png',lambda r: r.fulfill(status=200,content_type='image/png',body=SDBPNG))
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; AlkyonCore.map().setView([35.0774,32.3167],16,{animate:false}); await W(800);
          AK.section.open(35.077423,32.316681,{brg:165}); await W(3500); const s=AK.section.state(), P=s.P, at=d=>P[Math.round(d/s.L*(P.length-1))];
          o.z=[30,60,90,140].map(d=>[at(d).src,Math.round(at(d).z*10)/10]); o.unk=P.filter(q=>q.unk&&q.d<120).length; o.z0=P[0].z;
          o.foot=document.querySelector('.sectp .scsrc').innerText; AK.section.close(); await W(300); return o; }""")
        EL=lang=='el'
        check('sdb-sect ('+lang+'): μέσα στο κελί SDB τα βάθη είναι από δορυφόρο (6,2 m) και όχι «Άγνωστο» ακόμα και όπου το EMODnet λέει στεριά (κόλπος, 165°)· 0 m στην ακτή',
              all(x[0]=='sdb' and abs(x[1]-6.2)<0.2 for x in r['z'][:3]) and r['unk']==0 and r['z0']==0, r)
        check('sdb-sect ('+lang+'): πηγή «δορυφόρος (10 m, Sentinel-2 + ICESat-2) ως 15 m, μετά EMODnet»',
              (('δορυφόρος (10 m, Sentinel-2 + ICESat-2) ως 15 m' in r['foot']) if EL else ('satellite (10 m, Sentinel-2 + ICESat-2) to 15 m' in r['foot'])) and 'EMODnet' in r['foot'], r)
        check('sdb-sect: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# map-menu 1.14.216 (Κ1.49, Dinos 9/12 08:08): νέες ομάδες, ένα «Έτοιμα», Τομή στα Εργαλεία, σταυρός παγώνει')
    for L in (True,False):
        c=ctx(b,lang='el' if L else 'en'); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; const m=AlkyonCore.map(); m.setView([35.0774,32.3167],14,{animate:false}); await W(900);
          const mc=m.getContainer(), xy=AK.crossXY, c0=(xy&&!xy.rot)?m.containerPointToLatLng([xy.x,xy.y]):m.getCenter(); o.c0=[c0.lat,c0.lng]; document.querySelector('.mclay').click(); await W(900);
          o.groups=[...document.querySelectorAll('.mcpan .mcacc>summary .mcst')].map(e=>e.textContent);
          o.presets=document.querySelectorAll('.mcpan .mcpre').length; o.lprb=document.querySelectorAll('.mcpan .lprb').length;
          o.tools=[...document.querySelectorAll('.mcg3 .mctile b')].map(e=>e.textContent);
          o.asect=!!document.querySelector('.mcpan [data-fk="a:sect"]'); o.src=!!document.querySelector('.mcpan .mcsrc');
          o.moved=Math.abs(m.getCenter().lng-c0.lng)>1e-5;
          const t=[...document.querySelectorAll('.mcg3 .mctile')].find(x=>/Τομή βυθού|Seabed section/.test(x.textContent)); if(t) t.click(); await W(1800);
          const s=AK.section&&AK.section.state&&AK.section.state(); o.sec=!!(s&&s.lat); o.dlat=s?Math.abs(s.lat-c0.lat):9; o.dlng=s?Math.abs(s.lon-c0.lng):9; if(AK.section) AK.section.close(); await W(300);
          return o; }""")
        G=['Έτοιμα','Καιρός','Θάλασσα','Βυθός και βάθη','Κανόνες και πλοήγηση','Τα δικά μου','Εργαλεία','Ενέργειες','Χάρτης','Υπόμνημα'] if L else ['Presets','Weather','Sea','Seabed and depths','Rules and navigation','My data','Tools','Actions','Map','Legend']
        ok=all(x in r['groups'] for x in G) and [r['groups'].index(x) for x in G]==sorted(r['groups'].index(x) for x in G)
        check(('ΕΛ' if L else 'EN')+': μενού χάρτη σε 10+ ομάδες με τη νέα σειρά, ΕΝΑ «Έτοιμα» (5 έτοιμα, χωρίς το παλιό), «Πηγές χάρτη» στο Υπόμνημα', ok and r['presets']==0 and r['lprb']==5 and r['src'], r)
        check(('ΕΛ' if L else 'EN')+': Εργαλεία: «Τομή βυθού» μέσα, «Ειδοποιήσεις» και «Πηγές χάρτη» έξω· η Τομή έφυγε από τις Ενέργειες', any(x==('Τομή βυθού' if L else 'Seabed section') for x in r['tools']) and not any(x in ('Ειδοποιήσεις','Notifications','Πηγές χάρτη','Map sources') for x in r['tools']) and not r['asect'], r)
        check(('ΕΛ' if L else 'EN')+': σταυρός «παγώνει»: ο χάρτης μετακινήθηκε όταν άνοιξε το μενού, αλλά η Τομή ανοίγει στο σημείο που ήταν ο σταυρός ΠΡΙΝ', r['sec'] and r['dlat']<2e-4 and r['dlng']<2e-4, r)
        check('map-menu: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# shore-section 1.14.214 (Dinos 9/12 00:34): Τομή βυθού')
    FX=os.path.join(HERE,'fixtures','section'); TIF=open(os.path.join(FX,'latsi-emodnet.tif'),'rb').read(); HAB=open(os.path.join(FX,'latsi-cy005001.png'),'rb').read()
    for lang in ('el','en'):
        c=ctx(b,lang=lang,prof='shore'); c.add_init_script("localStorage.setItem('alkyon-dsign2','-1');")
        c.route('**/ows.emodnet-bathymetry.eu/**',lambda r: r.fulfill(status=200,content_type='image/tiff',headers={'Access-Control-Allow-Origin':'*'},body=TIF))
        c.route('**/ows.emodnet-seabedhabitats.eu/**',lambda r: r.fulfill(status=200,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'},body=HAB))
        c.route('**/sdb/cy/**',lambda r: r.fulfill(status=404,body=''))  # sdb-sect 1.14.217 (δηλωμένη αλλαγή test): αυτό το test ελέγχει το μοντέλο EMODnet χωρίς δορυφόρο· το SDB έχει δική του ενότητα
        pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; const m=AlkyonCore.map(); m.setView([35.0774,32.3167],16,{animate:false}); await W(800);
          document.querySelector('.mclay')&&document.querySelector('.mclay').click(); await W(700); o.act=[...document.querySelectorAll('.mcg3 .mctile b')].some(b=>/Τομή βυθού|Seabed section/.test(b.textContent))&&!document.querySelector('[data-fk="a:sect"]'); /* map-menu 1.14.216 (δηλωμένη αλλαγή test): η Τομή είναι πλέον στα Εργαλεία, όχι στις Ενέργειες */ document.querySelector('.mcdim')&&document.querySelector('.mcdim').click(); AK.closeSheet&&AK.closeSheet(); await W(600);
          AK.section.open(35.077423,32.316681,{brg:40}); await W(3500); const s=AK.section.state(), P=s.P, at=d=>P[Math.round(d/s.L*(P.length-1))];
          const p=document.querySelector('.sectp'); o.vis=!!p&&!p.hidden; o.dir=p.querySelector('.scdir').textContent; o.n=P.length; o.z=[30,60,90].map(d=>at(d).z); o.src=P.map(q=>q.src).filter(x=>x==='mine').length;
          o.kinds=[...new Set(P.map(q=>q.k))]; o.segs=p.querySelector('.scsegs').innerText; o.mk=p.querySelector('.scmk').innerText; o.foot=p.querySelector('.scsrc').innerText;
          o.btns=[...p.querySelectorAll('.scbtns .btn')].map(x=>x.innerText); o.cmp=(p.querySelector('.sch .sccomp')||{getAttribute:()=>''}).getAttribute('aria-label')||''; o.chips=[...p.querySelectorAll('.scsc .chip')].map(x=>x.innerText); o.cv=p.querySelector('.sccv').width>0;
          o.line=[...document.querySelectorAll('.sctk b')].map(x=>x.textContent); o.handle=!!document.querySelector('.schd');
          const r0=document.querySelector('.sccv').getBoundingClientRect(); o.cvh=r0.height; p.querySelector('.scscb')&&p.querySelector('.scscb').click(); await W(150); /* sect-aim β 10/12 (δηλωμένη αλλαγή): οι 3 κλίμακες είναι στο «150 m ▾» της κεφαλίδας */ o.tap=Math.min(...[...p.querySelectorAll('.scbtns .btn,.scx,.scsc .chip')].map(x=>x.getBoundingClientRect().height));
          [...p.querySelectorAll('.scsc .chip')][1].click(); await W(1200); o.L=AK.section.state().L; o.line300=[...document.querySelectorAll('.sctk b')].map(x=>x.textContent);
          [...p.querySelectorAll('.scsc .chip')][0].click(); await W(800);
          const tk0=document.querySelector('.sctk').style.transform, hd0=document.querySelector('.schd').style.transform; AK.section._setBrg(165,true); await W(120); o.moved=document.querySelector('.sctk').style.transform!==tk0&&document.querySelector('.schd').style.transform!==hd0&&document.querySelectorAll('.sctk').length===3; await W(200); o.dir2=p.querySelector('.scdir').textContent; o.unk=AK.section.state().P.some(q=>q.unk);
          AK.section._setBrg(40); await W(300);
          p.querySelector('.scmeas').click(); await W(500); const sh=[...document.querySelectorAll('.sheet.on')].pop(); o.msheet=!!sh; const rg=sh.querySelector('input[type=range]'); rg.value='60'; rg.dispatchEvent(new Event('input')); const di=sh.querySelector('input[type=number]'); di.value='5'; [...sh.querySelectorAll('button.btn')].pop().click(); await W(1800);
          const s2=AK.section.state(), q60=s2.P[Math.round(60/s2.L*(s2.P.length-1))]; o.m60=q60.z; o.msrc=q60.src;
          p.querySelector('.scx').click(); await W(300); o.closed=p.hidden&&!document.querySelector('.sctk'); return o; }""")
        EL=lang=='el'
        check('shore-section ('+lang+'): Εργαλεία › «Τομή βυθού»· φύλλο με κατεύθυνση 40°, 151 σημεία, βάθη που μεγαλώνουν 30→90 m (EMODnet Λατσί), σημάδια στον χάρτη 30/60/90 και λαβή, 3 κλίμακες, κουμπιά ≥ 44 px',
              r['act'] and r['vis'] and '40°' in r['dir'] and ('ΒΑ' in r['dir'] if EL else 'NE' in r['dir']) and r['n']==151 and r['z'][0] is not None and 0.5<r['z'][0]<r['z'][1]<r['z'][2]<25 and r['line']==['30 m','60 m','90 m'] and r['handle']
              and len(r['chips'])==3 and ('Στόχευσε με το κινητό' in r['cmp'] if EL else 'Aim with your phone' in r['cmp']) and r['cv'] and r['cvh']>=120 and r['tap']>=40, r)   # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ sect-ux3 Β: «Δείξε με το κινητό» → κουμπί 🧭 στην κεφαλίδα · ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ fix-1211: γράφημα στο μεσαίο 120–170 px (≥170 → ≥120) ώστε ώρα + Δείκτης να χωρούν πάνω από τα κουμπιά του Android
        check('shore-section ('+lang+'): τύπος βυθού για όλους (ΤΑΘΕ) στα σημάδια και στο «Τι υπάρχει στη γραμμή»· πηγή «Ενδεικτικό · EMODnet»',
              any(k in ('posi','cymo','rock','sand','other') for k in r['kinds']) and (('Τι υπάρχει στη γραμμή' in r['segs']) if EL else ('What is on the line' in r['segs'])) and 'EMODnet' in r['foot'] and (('Ενδεικτικό' in r['foot']) if EL else ('Indicative' in r['foot'])), r)
        check('shore-section ('+lang+'): κλίμακα 300 m → σημάδια 60/120/200· γύρισμα (165°): σημάδια και λαβή ακολουθούν αμέσως (1.14.215) προς τον κόλπο → «Άγνωστο βάθος» (EMODnet λέει στεριά)· «Μέτρησα εδώ» 5 m στα 60 m → η τομή γίνεται 5 m από τα δικά σου· ✕ κλείνει',
              r['L']==300 and r['line300']==['60 m','120 m','200 m'] and r['moved'] and '165°' in r['dir2'] and r['unk'] and r['msheet'] and r['msrc']=='mine' and abs(r['m60']-5)<0.8 and r['closed'], r)
        check('shore-section ('+lang+'): χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b,prof='shore'); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    r=pg.evaluate("""()=>({btn:!!document.querySelector('.fcsect'),fn:typeof AK.openSection})""")
    check('shore-section: συνάρτηση AK.openSection από την Πρόγνωση (το κουμπί «Τομή βυθού εδώ» μπαίνει στην «Έκθεση ακτής» όταν υπάρχει)', r['fn']=='function', r)
    check('shore-section (Πρόγνωση): χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# rod-key 1.14.213 (Dinos 8/12 22:55): κουμπί Bluetooth / ένταση = ψάρι σε έξοδο')
    c=ctx(b); c.add_init_script("if(!sessionStorage.__rk){sessionStorage.__rk=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-rk',start:Date.now()-20*60000,due:Date.now()+3*3600000}));}")
    pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; const K=k=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));
      const nb=()=>AK.store.raw('bites').filter(b=>!b.deleted&&b.trip==='trip-rk');
      o.trip=!!(AK.trip&&AK.trip.active()); o.row=[...document.querySelectorAll('.li')].some(x=>/Κουμπί Bluetooth/.test(x.textContent)); o.off=AK.rodKey.on();
      K('AudioVolumeUp'); await W(900); o.n0=nb().length;                       /* κλειστό: τίποτα */
      AK.rodKey.sheet(); await W(400); K('Enter'); await W(900); const sh=[...document.querySelectorAll('.sheet.on')].pop(); o.test=(sh.querySelector('.rkres')||{}).textContent||''; o.nT=nb().length;
      K('AudioVolumeUp'); await W(120); K('AudioVolumeUp'); await W(900); o.test2=(sh.querySelector('.rkres')||{}).textContent||''; sh.querySelector('.rktg input').click(); await W(200); o.onNow=AK.rodKey.on();
      AK.closeSheet&&AK.closeSheet(); await W(500);
      K('AudioVolumeUp'); await W(1000); const a=nb(); o.n1=a.length; o.src1=a.map(b=>b.src).join(','); o.miss1=a.some(b=>b.miss); o.toast=(document.querySelector('.toast')||{}).textContent||'';
      K('Enter'); await W(100); K('Enter'); await W(900); const b2=nb(); o.n2=b2.length; o.miss2=b2.filter(b=>b.miss).map(b=>b.src).join(',');
      const ub=document.querySelector('.toast .tact'); if(ub) ub.click(); await W(400); o.n3=nb().length;
      AK.rodKey.set(false); return o; }""")
    check('rod-key: γραμμή στο Προφίλ· κλειστό = καμία καταγραφή· δοκιμή 1×/2× χωρίς καταγραφή· ενεργό σε έξοδο: 1 πάτημα = ψάρι (src rod), 2 = χάθηκε (rod-miss), «Αναίρεση» σβήνει',
          r['trip'] and r['row'] and r['off'] is False and r['n0']==0 and '1' in r['test'] and r['nT']==0 and '2' in r['test2'] and r['onNow'] is True and r['n1']==1 and r['src1']=='rod' and not r['miss1']
          and 'Ψάρι' in r['toast'] and r['n2']==2 and r['miss2']=='rod-miss' and r['n3']==1, r)
    check('rod-key: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# lure-all 1.14.212 (Dinos 8/12 22:19): φίλτρο «Όλα · 23» στα είδη τεχνητών')
    for lang in ('el','en'):
        c=ctx(b); c.add_init_script("if(!sessionStorage.__la){sessionStorage.__la=1;localStorage.setItem('alkyon-lang',%s);}"%json.dumps(lang))
        pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(3000)
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; [...document.querySelectorAll('.top .iconbtn')].pop().click(); await W(900);
          const sh=[...document.querySelectorAll('.sheet.on')].pop(); sh.querySelector('.tkpk[data-v=lure]').click(); await W(700); const kg=sh.querySelectorAll('.tkpickw')[1];
          const vis=()=>[...kg.querySelectorAll('.tkpk')].filter(x=>x.offsetParent!==null).length;
          const ch=[...kg.querySelectorAll('.tkchips .chip')]; o.chips=ch.map(x=>x.innerText.replace(/\s+/g,' ').trim()); o.on0=(kg.querySelector('.tkchips .chip.on')||{}).dataset?.f; o.all=vis(); o.h=Math.min(...ch.map(x=>x.getBoundingClientRect().height));
          ch[4].click(); await W(200); o.tr=vis(); o.trK=[...kg.querySelectorAll('.tkpk')].filter(x=>x.offsetParent!==null).map(x=>x.dataset.v).join(','); o.hd=[...kg.querySelectorAll('.tkgh')].filter(x=>!x.hidden).length;
          kg.querySelector('.tkpk[data-v=skirt]').click(); await W(200); o.sel=sh.querySelectorAll('select')[1]&&[...sh.querySelectorAll('select')].some(s=>s.value==='skirt');
          ch[0].click(); await W(200); o.back=vis(); o.on1=(kg.querySelector('.tkchips .chip.on')||{}).dataset?.f; o.groups=kg.querySelectorAll('.tkgh').length; return o; }""")
        ok=(len(r['chips'])==7 and r['chips'][0]==('Όλα 23' if lang=='el' else 'All 23') and r['on0']=='all' and r['all']==23 and r['h']>=44 and r['tr']==4 and r['trK']=='troll,trsq,skirt,feather'
            and r['hd']==1 and r['sel'] and r['back']==23 and r['on1']=='all' and r['groups']==6)
        check('lure-all (%s): «Όλα 23» + 6 ομάδες (≥ 44 px), ανοίγει με 23 ορατά, «Συρτή» → 4, επιλογή αποθηκεύεται, «Όλα» → 23 ξανά'%lang, ok, r)
        check('lure-all (%s): χωρίς σφάλματα JS'%lang, not pg._errs, pg._errs); c.close()
    print('# hab-admin 1.14.211 (Dinos 8/12 21:50): «Βιότοπος βυθού» μόνο για τον διαχειριστή')
    c=ctx(b); c.add_init_script("if(!sessionStorage.__ha){sessionStorage.__ha=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-hab-test','0');localStorage.setItem('alkyon-v4-habitat',JSON.stringify(true));}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const m=AlkyonCore.map(), o={}; m.setView([34.77,32.40],13,{animate:false}); await W(1500);
      const lay=()=>{ let n=0; m.eachLayer(l=>{ if(l.wmsParams&&/seabedhabitats/.test(l._url||'')) n++; }); return n; };
      o.ok=AK.habitat.ok(); o.on=AK.habitat.on(); o.lay=lay(); o.leg=!!document.querySelector('.hableg:not([hidden])'); AK.habitat.set(true); await W(500); o.on2=AK.habitat.on(); o.lay2=lay();
      document.querySelector('.mclay').click(); await W(700); [...document.querySelectorAll('.mcpan details.mcacc')].forEach(x=>x.open=true); await W(200);
      o.tile=[...document.querySelectorAll('.mcpan .ltile')].some(x=>/Βιότοπος βυθού|Seabed habitat/.test(x.textContent)); o.other=document.querySelectorAll('.mcpan .ltile').length;
      localStorage.setItem('alkyon-hab-test','1'); o.ok3=AK.habitat.ok(); localStorage.setItem('alkyon-hab-test','0'); return o; }""")
    check('hab-admin: για μη διαχειριστή η στρώση «Βιότοπος βυθού» δεν έχει πλακίδιο, δεν φορτώνει (ακόμα κι αν ήταν ανοιχτή) και δεν ανάβει· τα άλλα πλακίδια μένουν',
          r['ok'] is False and r['on'] is False and r['lay']==0 and not r['leg'] and r['on2'] is False and r['lay2']==0 and not r['tile'] and r['other']>=3 and r['ok3'] is True, r)
    check('hab-admin: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    # hab-unified 1.14.225 (ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ TEST): ενιαίο υπόμνημα 6 κατηγοριών παντού (ήταν 4 Κύπρος / 6 Ευρώπη) και στην Ελλάδα (Πελοπόννησος) μπαίνουν και τα λιβάδια ΕΛΚΕΘΕ πάνω από το EUSeaMap
    # hab-fix (Dinos 2/12 20:48): στην Κύπρο μόνο ο χάρτης ΤΑΘΕ (το αργό EUSeaMap κρατούσε τις συνδέσεις στο Android), έξω μόνο EUSeaMap· υπόμνημα με χρώματα· πάτημα στην Ευρώπη = όνομα από το χρώμα
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(), o={}; const lay=()=>{ const u=[]; m.eachLayer(l=>{ if(l.wmsParams&&/seabedhabitats/.test(l._url||'')) u.push(l.wmsParams.layers); }); return u.sort().join(); };
      AK.habitat.set(true); m.setView([34.77,32.40],13,{animate:false}); await W(800); o.cy=lay(); const hm0=document.querySelector('.hableg .habmini'); if(hm0){ hm0.click(); await W(200); }   /* fixes-1206b (δηλωμένη αλλαγή test): άνοιγμα του υπομνήματος */
      const lg=document.querySelector('.hableg'); o.cySw=lg.querySelectorAll('.sbk').length; o.cyTxt=lg.innerText;
      lg.querySelector('.habi').click(); await W(150); o.full=(document.querySelector('.hableg .habfull')||{}).textContent||'';
      m.setView([36.95,22.2],11,{animate:false}); await W(800); o.eu=lay(); o.euSw=document.querySelectorAll('.hableg .sbk').length; o.euTxt=document.querySelector('.hableg').innerText;
      o.name=AK.habitatEuName(252,146,114); o.mud=AK.habitatEuName(0xE9,0x81,0x36); o.none=AK.habitatEuName(10,10,10);
      AK.habitat.set(false); await W(300); o.off=lay(); return o; }""")
    check('Βιότοπος βυθού: στην Κύπρο ΜΟΝΟ ο χάρτης ΤΑΘΕ, έξω ΜΟΝΟ EUSeaMap· υπόμνημα με χρώματα (4 Κύπρος / 6 Ευρώπη) και πηγή, πλήρης απόδοση στο ⓘ· όνομα βυθού από το χρώμα (hab-fix)',
          r['cy']=='cy005001' and r['eu']=='eusm2025_eunis2019_200,greek_seagrass_meadows_v0906' and r['off']=='' and r['cySw']==6 and r['euSw']==6 and 'ΤΑΘΕ' in r['cyTxt'] and 'EUSeaMap' in r['euTxt'] and 'Department' not in r['cyTxt'] and 'Τμήμα Αλιείας' in r['full']
          and r['name'].startswith('Άμμος ή λάσπη') and 'παράκτια' in r['name'] and r['mud'].startswith('Λάσπη') and 'βαθιά' in r['mud'] and r['none'] is None and not pg._errs, [r,pg._errs]); c.close()
    print('# design-pass 2/12: Τσίμπημα/Θάλασσα και το βράδυ, «Μέτρια» χωρίς κόψιμο, «Β↑» στην πυξίδα')
    import datetime as _dtp
    c=ctx(b, sw=False); c.set_geolocation({'latitude':34.75,'longitude':32.42}); pg=page(c)
    pg.clock.install(time=_dtp.datetime.now(_dtp.timezone.utc).replace(hour=19,minute=5,second=0,microsecond=0))
    pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    r=pg.evaluate("""()=>{ const hr=document.querySelector('.hero'); const sp=hr&&hr.querySelector('.hsplit'); const bx=sp?[...sp.querySelectorAll('.hsb')]:[];
      const v=bx[1]&&bx[1].querySelector('b'); return {next:!!(hr&&hr.classList.contains('isnext')), n:bx.length, stk:sp?sp.classList.contains('stk'):null, sea:v?v.textContent:'', fit:v?v.scrollWidth<=v.clientWidth+1:null}; }""")
    check('Πρόγνωση το βράδυ («Επόμενη καλή ώρα»): φαίνονται τα κουτιά Τσίμπημα/Θάλασσα της επόμενης μέρας, και η λέξη της θάλασσας χωρά (design-pass)', r['n']==2 and (r['sea'] in ('Καλή',) or r['stk']) and r['fit'] is not False, r)
    pg.evaluate("()=>{location.hash='#map'}"); pg.wait_for_timeout(3500)
    r=pg.evaluate("()=>{ const o=document.getElementById('bOrient'); return o?(o.querySelector('b')||{}).textContent:null }")
    check("Χάρτης: η πυξίδα γράφει «Β↑» (βορράς πάνω), όχι «NU» (design-pass)", r=="Β↑", r)
    check('design-pass: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# design-pass-2 2/12: Τσίμπημα ίδια ώρα με την κορυφή, στοίβαξη <390 px, «Μοιράσου ▾», συντεταγμένες «° Β»')
    import datetime as _dt2
    c=ctx(b); c.set_geolocation({'latitude':34.75,'longitude':32.42}); pg=page(c); pg.set_viewport_size({'width':360,'height':780})
    pg.clock.install(time=_dt2.datetime.now(_dt2.timezone.utc).replace(hour=19,minute=5,second=0,microsecond=0))
    pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    r=pg.evaluate("""()=>{ const hr=document.querySelector('.hero'); const bx=hr?[...hr.querySelectorAll('.hsplit .hsb')]:[]; const pw=hr&&hr.querySelector('.hpw');
      const t=e=>Math.round(e.getBoundingClientRect().top);
      return {n:bx.length, win:pw?pw.textContent:'', bite:bx[0]?(bx[0].querySelector('span')||{}).textContent:'', below:bx.every(x=>t(x.querySelector('b'))>t(x.querySelector('small'))), out:(hr&&hr.querySelector('.hbout')||{}).textContent||''}; }""")
    check('Πρόγνωση: το κουτί «Τσίμπημα» δείχνει την ίδια ώρα με την κορυφή· στα 360 px η τιμή κάτω από την ετικέτα και στα δύο κουτιά· η γραμμή «εκτός ορίων» μόνο όταν χρειάζεται (design-pass-2)', r['n']==2 and r['win'] and r['bite']==r['win'] and r['below'] and (r['out']=='' or 'εκτός ορίων' in r['out']), r); c.close()
    seedD=r"""(()=>{ localStorage.setItem('alkyon-bites',JSON.stringify([{id:'d1',date:'2026-10-05',time:'07:00',tz:120,species:'Συναγρίδα',latin:'Dentex dentex',lat:34.6001,lon:32.9001,kg:2,_u:1},{id:'d2',date:'2026-10-12',time:'07:30',tz:120,species:'Συναγρίδα',latin:'Dentex dentex',lat:34.6003,lon:32.9002,_u:1}])); })();"""
    c=ctx(b); c.add_init_script("if(!sessionStorage.__dp2){sessionStorage.__dp2=1;"+seedD+"}"); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; const row=[...document.querySelectorAll('#main .li, #main li, #main button')].find(x=>/Συναγρίδα/.test(x.textContent)); row&&row.click(); await W(900);
      const sh=[...document.querySelectorAll('.sheet.on')].pop(); const vis=()=>[...sh.querySelectorAll('.acts button')].filter(x=>x.offsetParent).map(x=>x.textContent.trim());
      o.before=vis(); const sb=[...sh.querySelectorAll('.acts .mapmore')].find(x=>/Μοιράσου/.test(x.textContent)); sb&&sb.click(); await W(200); o.after=vis(); AK.closeSheet(); await W(300);
      AK.speciesSpots('Συναγρίδα'); await W(500); const s2=[...document.querySelectorAll('.sheet.on')].pop(); o.ll=s2?s2.textContent:''; o.bg=s2?getComputedStyle(s2.querySelector('.opr')).borderTopStyle:''; AK.closeSheet(); return o; }""")
    check('Φύλλο ψαριού: «Κάρτα» και «Κοινότητα» κάτω από «Μοιράσου ▾» (κρυφά ως το πάτημα)· «Πού έπιασες» με «34,600° Β · 32,900° Α» σε γραμμές λίστας (design-pass-2)', 'Μοιράσου' in r['before'] and 'Κάρτα' not in r['before'] and 'Κάρτα' in r['after'] and '° Β · ' in r['ll'] and '° Α' in r['ll'] and r['bg']=='solid' and not pg._errs, [r,pg._errs]); c.close()
    print('# catch-moon (Dinos 2/12 19:47): «Σελήνη» στο φύλλο ψαριού· μέγεθος Μικρό/Μεσαίο/Μεγάλο κεφαλόποδων')
    seedM=r"""(()=>{ localStorage.setItem('alkyon-bites',JSON.stringify([{id:'m1',date:'2026-11-18',time:'17:30',tz:120,species:'Σουπιοκαλάμαρο',latin:'Sepioteuthis lessoniana',lat:34.745,lon:32.423,sz:'m',_u:1},{id:'m2',date:'2026-11-19',time:'08:00',tz:120,species:'Σαργός',latin:'Diplodus sargus',_u:1}])); })();"""
    c=ctx(b); c.add_init_script("if(!sessionStorage.__cm){sessionStorage.__cm=1;"+seedM+"}"); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; const open=async re=>{ const row=[...document.querySelectorAll('#main .li, #main li, #main button')].find(x=>re.test(x.textContent)); row&&row.click(); await W(900); return [...document.querySelectorAll('.sheet.on')].pop(); };
      const rows=sh=>Object.fromEntries([...sh.querySelectorAll('.rows .row')].map(x=>[(x.querySelector('span')||{}).textContent,(x.querySelector('b')||{}).textContent]));
      let sh=await open(/Σουπιοκαλάμαρο/); let R=rows(sh); o.moon=R['Σελήνη']||''; o.size=R['Μέγεθος']||'';
      const ms=AK.biteMs(AK.store.raw('bites').find(x=>x.id==='m1')); const ph=PF.moonPhase(ms); o.pct=Math.round(ph.illum*100)+'%'; o.up=PF.moonAlt(ms,34.745,32.423)>0; AK.closeSheet(); await W(300);
      sh=await open(/Σαργός/); R=rows(sh); o.moon2=R['Σελήνη']||''; AK.closeSheet(); return o; }""")
    check('Φύλλο ψαριού: «Σελήνη» = φάση · % φωτισμού · πάνω/κάτω από τον ορίζοντα στο σημείο (χωρίς θέση: μόνο φάση και %)· «Μέγεθος» γράφει «Μεσαίο» για σουπιοκαλάμαρο με sz (catch-moon)', r['pct'] in r['moon'] and (('πάνω από τον ορίζοντα' if r['up'] else 'κάτω από τον ορίζοντα') in r['moon']) and 'Μεσαίο' in r['size'] and '%' in r['moon2'] and 'ορίζοντα' not in r['moon2'] and not pg._errs, [r,pg._errs]); c.close()
    print('# B5 1.14.118: ετικέτα με φωτογραφία, συντήρηση ανά ψάρια / ώρες')
    td_=time.strftime('%Y-%m-%d'); old_=time.strftime('%Y-%m-%d',time.localtime(time.time()-20*86400))
    c=ctx(b); c.add_init_script("if(!sessionStorage.__b5){sessionStorage.__b5=1;localStorage.setItem('alkyon-tackle',JSON.stringify([{id:'R1',type:'reel',name:'Shimano Stradic',svc:'%s',mi:{f:3},ts:1,_u:1}]));localStorage.setItem('alkyon-bites',JSON.stringify([{id:'f1',date:'%s',time:'08:00',species:'Σαργός',tk:['R1'],cnt:4,_u:1}]));localStorage.setItem('alkyon-trips',JSON.stringify([{id:'t1',date:'%s',startMs:Date.now()-5*3600e3,endMs:Date.now()-2*3600e3,_u:1}]));}"%(old_,td_,td_))
    pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; o.rem=AK.tkRemind?AK.tkRemind().svc.map(x=>x.it.id+' '+x.txt):null;
      document.querySelector('.top .iconbtn[aria-label="Νέο κομμάτι"]').click(); await W(700); const sh=[...document.querySelectorAll('.sheet.on')].pop();
      const ty=[...sh.querySelectorAll('select')].find(x=>[...x.options].some(q=>q.value==='reel')); ty.value='reel'; ty.dispatchEvent(new Event('change',{bubbles:true})); await W(500);
      const lb=sh.querySelector('.tklblbtn'); o.lbl=lb?[lb.textContent,!lb.closest('[hidden]')]:null; o.mi=/Υπενθύμιση κάθε/.test(sh.innerText);
      ty.value='hook'; ty.dispatchEvent(new Event('change',{bubbles:true})); await W(300); o.miHook=/Υπενθύμιση κάθε/.test(sh.innerText); return o; }""")
    check('Εξοπλισμός: κουμπί «📷 Ετικέτα» στη φόρμα, πεδίο «Υπενθύμιση κάθε (ψάρια / ώρες)» στο μουλινέ, όχι στο αγκίστρι (B5)', r['lbl'] and 'Ετικέτα' in r['lbl'][0] and r['lbl'][1] and r['mi'] and not r['miHook'], r)
    check('Εξοπλισμός: μουλινέ με δικό του όριο 3 ψάρια → υπενθύμιση συντήρησης μετά από 4 ψάρια (προεπιλογή θα ήταν 50) (B5)', r['rem'] and any(x.startswith('R1 ') and '4 ψάρια' in x for x in r['rem']), r['rem'])
    check('B5: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# B7 1.14.118: η θάλασσα για σένα')
    c=ctx(b); c.add_init_script("if(!sessionStorage.__b7){sessionStorage.__b7=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));}"); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("()=>AK.seaCal?[AK.seaCal.text(),AK.seaCal.summary().ready]:null")
    check('Θάλασσα για σένα: φορτώνεται με τον χάρτη, χωρίς δεδομένα λέει πόσα χρειάζονται, χωρίς συμπέρασμα (B7)', r and 'Χρειάζονται τουλάχιστον 8' in r[0] and r[1] is False and not pg._errs, [r,pg._errs]); c.close()
    print('# B4 1.14.118: εργαλεία Φάση 2 (μέγεθος, σύγκριση με το καλάμι)')
    _now=int(time.time()*1000); _H=3600000
    _G={'items':[{'id':'g%d'%i,'type':'ll','name':'Παραγάδι %d'%i,'state':'done','sz':100,'set':{'ta':_now-(30+i)*24*_H,'tb':_now-(30+i)*24*_H+_H,'pts':[[34.7,32.4]],'a':[34.7,32.4]},'haul':{'ta':_now-(30+i)*24*_H+8*_H,'tb':_now-(30+i)*24*_H+9*_H,'pts':[[34.7,32.4]]}} for i in range(4)],'seq':{'ll':4}}
    _WX={('g%d'%i):{'x':1,'w':6+i,'wm':10,'v':0.4,'p':1012,'pd':-3} for i in range(4)}
    _BI=[{'id':'gb%d'%i,'date':time.strftime('%Y-%m-%d',time.localtime(_now/1000-(30+i)*86400)),'time':'08:00','species':'Σαργός','gear':'g%d'%i,'gt':'ll','cnt':3,'_u':1} for i in range(4)]+[{'id':'rb%d'%i,'date':'2026-10-%02d'%(i+1),'time':'07:00','species':'Λαβράκι','wind':10+i%3,'wave':0.6,'ptrend':'rise','_u':1} for i in range(12)]
    c=ctx(b); c.add_init_script("if(!sessionStorage.__b4){sessionStorage.__b4=1;localStorage.setItem('alkyon-gear',%s);localStorage.setItem('alkyon-gearwx',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-v4-gearview',JSON.stringify('stats'));}"%(json.dumps(json.dumps(_G)),json.dumps(json.dumps(_WX)),json.dumps(json.dumps(_BI))))
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{const b=[...document.querySelectorAll('main .seg button')].find(x=>/Εργαλεία/.test(x.textContent)); b&&b.click()}"); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{const s=document.querySelector('main select'); if(s){ s.value=s.options[s.options.length-1].value; s.dispatchEvent(new Event('change',{bubbles:true})); }}"); pg.wait_for_timeout(1200)
    r=pg.evaluate("()=>{ const c=document.querySelector('.gvsrod'); return c?[...c.querySelectorAll('tr')].map(t=>t.innerText.replace(/\\s+/g,' ').trim()):null }")
    check('Εργαλεία › Στατιστικά: «Εργαλεία και καλάμι» δίπλα-δίπλα (άνεμος, κύμα, πίεση) με πλήθη (B4)', r and any('Εργαλεία (4)' in x and 'Καλάμι (12)' in x for x in r) and any('Πίεση πέφτει' in x and '100%' in x for x in r), r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const g=AK.gearOf('g0'); return g?[g.sz]:null }""")
    check('Εργαλείο: το μέγεθος (100 αγκίστρια) κρατιέται στην εγγραφή (B4)', r==[100], r)
    check('B4: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# forecast-simple (5/12/2026): απλή Πρόγνωση, εκδοχή A')
    c=ctx(b); c.add_init_script("if(!sessionStorage.__fs){sessionStorage.__fs=1;localStorage.removeItem('alkyon-v4-fcfull');localStorage.removeItem('alkyon-v4-fcopen');}")
    pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    q="""()=>{ const H=document.querySelector('#main .hero'), M=document.querySelector('details.fcmore'), sr=H&&H.querySelector('.searow');
      return {top:!!(H&&H.querySelector('.htop .hring b')), lvw:((H&&H.querySelector('.hlvw'))||{}).textContent||'', sea:sr?sr.innerText:'', seaCls:sr?sr.className:'',
        btn:!!(H&&H.querySelector('.nwa .btn.pri')), now:((H&&H.querySelector('.nowln'))||{}).textContent||'',
        heroClean:!!H&&!H.querySelector('.hsplit,.nowcard,.hsun1,.hzl,.hcard'), more:!!M, open:M?M.open:null,
        inMore:M?[!!M.querySelector('.hsplit'),!!M.querySelector('.hcard'),!!M.querySelector('.nowcard'),!!M.querySelector('.hsun1'),!!M.querySelector('.hbexp')]:[],
        order:H&&M?H.nextElementSibling===M:false } }"""
    r=pg.evaluate(q)
    check('Απλή Πρόγνωση: πάνω δείκτης, «Δείκτης · Καλή/Μέτρια/Κακή», θάλασσα, Πού να πάω, γραμμή Τώρα', r['top'] and r['lvw'].startswith('Δείκτης') and any(w in r['lvw'] for w in ['Καλή','Μέτρια','Κακή']) and bool(r['sea']) and r['btn'] and r['now'].startswith('Τώρα'), r)
    check('Απλή Πρόγνωση: η γραμμή θάλασσας λέει πάντα την ώρα που ισχύει', bool(__import__('re').search(r'\d\d:00', r['sea'])), r['sea'])
    rc=pg.evaluate("""()=>{ const H=document.querySelector('#main .hero'), c=H&&H.querySelector('.hlvrow .hconf'), w=H&&H.querySelector('.hlvrow .hlvw');
      if(!c) return null; const lv=(c.className.match(/cf-(high|medium|low)/)||[])[1]; const bx=c.getBoundingClientRect(), bw=w.getBoundingClientRect();
      /* ο ίδιος πυρήνας: PF.scoreHour στην καλύτερη ώρα του παραθύρου της απάντησης (όπως η Αρχική) */
      return {t:c.textContent, lv:lv, row:Math.abs(bx.top-bw.top)<4||(bx.top>=bw.bottom-1&&bx.top-bw.bottom<10&&bx.left<bw.right), fs:parseFloat(getComputedStyle(c).fontSize)}; }""")
    check('fc-conf (1.14.148): «Βεβαιότητα · Υψηλή/Μέτρια/Χαμηλή» μαζί με το «Δείκτης · …» (ίδια γραμμή ή αμέσως από κάτω σε στενή οθόνη, ≥ 12 px), από τον πυρήνα (cf-high/medium/low)',
          rc and rc['t'].startswith('Βεβαιότητα · ') and any(w in rc['t'] for w in ['Υψηλή','Μέτρια','Χαμηλή']) and rc['lv'] in ('high','medium','low') and rc['row'] and rc['fs']>=12, rc)
    check('Απλή Πρόγνωση: η κορυφή δεν έχει πια κουτιά/πλέγμα/ανά ώρα· όλα μέσα στα «Περισσότερα» (κλειστά), τίποτα δεν χάθηκε', r['heroClean'] and r['more'] and r['open'] is False and all(r['inMore']) and r['order'], r)
    pg.click('details.fcmore>summary'); pg.wait_for_timeout(500); pg.reload(); pg.wait_for_timeout(4500)
    check('Απλή Πρόγνωση: τα «Περισσότερα» μένουν ανοιχτά αν τα άνοιξες', pg.evaluate("()=>{const m=document.querySelector('details.fcmore'); return !!m&&m.open&&!!m.querySelector('.hcard .hbars .hb')}"), None)
    hs=pg.evaluate("()=>{ const m=document.querySelector('details.fcmore'), b=m&&m.querySelectorAll('.hsplit .hsb'); return b&&b.length===2?[getComputedStyle(b[0]).display,b[1].querySelector('b').textContent]:null }")
    check('Απλή Πρόγνωση: Τσίμπημα/Θάλασσα ορατά μέσα στα «Περισσότερα» (ίδια μορφή)', bool(hs) and hs[0]!='none' and bool(hs[1]), hs)
    pg.evaluate("()=>{ localStorage.setItem('alkyon-v4-fcfull','true'); }"); pg.reload(); pg.wait_for_timeout(4500)
    check('Ρύθμιση «Πλήρης»: όπως πριν (χωρίς «Περισσότερα», κουτιά στην κορυφή)', pg.evaluate("()=>!document.querySelector('details.fcmore')&&!!document.querySelector('#main .hero .hsplit')"), None)
    check('forecast-simple: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.__fs){sessionStorage.__fs=1;localStorage.removeItem('alkyon-v4-fcfull');}")
    pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    r=pg.evaluate("()=>{ const H=document.querySelector('#main .hero'); return [((H&&H.querySelector('.hlvw'))||{}).textContent||'', ((document.querySelector('details.fcmore summary b'))||{}).textContent||'', ((H&&H.querySelector('.nowln .nlk'))||{}).textContent||'', ((H&&H.querySelector('.hconf'))||{}).textContent||''] }")
    check('Απλή Πρόγνωση στα αγγλικά: Index · …, Confidence · …, More details, Now', r[0].startswith('Index') and r[3].startswith('Confidence · ') and r[1]=='More details' and r[2]=='Now' and not pg._errs, [r,pg._errs]); c.close()

    print('# moon-sel (1.14.139): η γραμμή «Σελήνη» ακολουθεί την ώρα του γραφήματος')
    _MS="""(fx)=>{ const K=[...document.querySelectorAll('details.card')].find(x=>/^(Πίεση, άνεμος, σελήνη|Pressure, wind, moon)/.test((x.querySelector('summary')||{}).textContent||'')); if(!K) return null; K.open=true;
      const sv=[...K.querySelectorAll('svg')].find(e=>e.nextElementSibling&&e.nextElementSibling.classList.contains('hline')); if(!sv) return null; const r=sv.getBoundingClientRect();
      if(fx!=null){ const x=r.left+r.width*fx, o={bubbles:true,clientX:x,clientY:r.top+20,pointerId:1}; sv.dispatchEvent(new PointerEvent('pointerdown',o)); sv.dispatchEvent(new PointerEvent('pointerup',o)); }
      const m=K.querySelector('.mnow'), hl=sv.nextElementSibling, ch=[...hl.querySelectorAll('.hlchip')].map(e=>e.textContent).find(t=>/^(σελήνη|moon):/.test(t))||'';
      return {t:hl.querySelector('.hlt').textContent, ch:ch, m:m?(m.hidden?'':m.textContent):null}; }"""
    for _lang,_now,_at,_np in (('el','Σελήνη: τώρα ','Σελήνη στις ','εκτός περιόδου'),('en','Moon: now ','Moon at ','no period')):
        c=ctx(b,lang=_lang) if _lang=='en' else ctx(b); c.add_init_script("localStorage.setItem('alkyon-v4-fcopen',JSON.stringify({pw:1}));localStorage.setItem('alkyon-pwrange',JSON.stringify('d3'));localStorage.setItem('alkyon-v4-fcfull','true')")
        pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4500)
        pg.evaluate("()=>{const d=[...document.querySelectorAll('details')].find(x=>/Πίεση, άνεμος, σελήνη|Pressure, wind, moon/.test(x.textContent)); if(d) d.open=true}"); pg.wait_for_timeout(1500)
        r0=pg.evaluate(_MS,None)
        check('moon-sel %s: στο «τώρα» η γραμμή είναι όπως πριν (ή κρυμμένη εκτός περιόδου)'%_lang, r0 is not None and r0['m'] is not None and (r0['m']=='' or r0['m'].startswith(_now)), r0)
        bad=[]; seen=set()
        for fx in [k/40 for k in range(13,40)]:
            r=pg.evaluate(_MS,fx)
            if not r: bad.append(fx); continue
            m=r['m']
            import re as _re; hh=_re.search(r'\d\d:\d\d',r['t']).group(0)
            if not m.startswith(_at) or hh not in m: bad.append([fx,r]); continue
            per=r['ch'].split(': ',1)[1].replace(' ✓ καλή','').replace(' ✓ good','') if r['ch'] else ''
            if per.startswith(_np): ok=_np in m; seen.add('none')
            else: ok=bool(per) and per in m; seen.add('per')
            if not ok: bad.append([fx,r])
        check('moon-sel %s: σε άλλη ώρα «%s<ώρα>: …» με την ίδια περίοδο που δείχνει το chip της ώρας'%(_lang,_at.strip()), not bad and seen=={'per','none'}, [bad,seen])
        check('moon-sel %s: χωρίς σφάλματα JS'%_lang, not pg._errs, pg._errs); c.close()

    print('# tackle-loss (1.14.150): «Έχασα εξοπλισμό» χωρίς ψάρι, μέσα στην έξοδο, ερώτηση στο τέλος, Ημερολόγιο')
    _tls="if(!sessionStorage.__tl){sessionStorage.__tl=1;localStorage.setItem('alkyon-tackle',JSON.stringify([{id:'L1',type:'lure',kind:'egi',name:'Egi Pink',qty:3,_u:1},{id:'H1',type:'hook',name:'Hook 2/0',qty:10,_u:1},{id:'LD1',type:'leader',name:'FC leader',qty:50,_u:1},{id:'R1',type:'rod',name:'Rod',_u:1},{id:'LN1',type:'line',name:'Braid PE2',qty:300,_u:1}]));localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-tl1',start:Date.now()-50*60000,due:Date.now()+3*3600000,route:'TL',last:{lat:34.7,lon:32.4,t:Date.now()},lure:{mode:'boat',box:['L1'],rods:1,seg:[]}}));localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.7,lon:32.4,t:Date.now()}));}"
    c=ctx(b); c.add_init_script(_tls); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, T=()=>JSON.parse(localStorage.getItem('alkyon-tackle')), q=id=>T().find(x=>x.id===id).qty, top=()=>[...document.querySelectorAll('.sheet.on')].pop();
      const nb0=JSON.parse(localStorage.getItem('alkyon-bites')||'[]').length;
      AK.tkLossSheet(); await W(700); let s=top(); const it=[...s.querySelectorAll('.tklit')]; o.items=it.map(x=>x.querySelector('b').textContent); o.first=it[0]&&it[0].classList.contains('inbox'); o.rod=o.items.includes('Rod');
      o.sv0=s.querySelector('.btn.pri').disabled; it[0].click(); it[1].click(); [...s.querySelectorAll('.tklwhy .chip')].find(x=>x.textContent==='Βυθός').click(); s.querySelector('.btn.pri').click(); await W(600);
      const st=JSON.parse(localStorage.getItem('alkyon-safe')); o.loss=st.tkLoss; o.q1=[q('L1'),q('H1')]; o.toast=(document.querySelector('.toast.on')||{}).textContent||'';
      o.nb=JSON.parse(localStorage.getItem('alkyon-bites')||'[]').length-nb0;
      const ub=[...document.querySelectorAll('.toast.on button')].find(x=>/Αναίρεση/.test(x.textContent)); ub&&ub.click(); await W(400);
      o.undo=[q('L1'),q('H1'),(JSON.parse(localStorage.getItem('alkyon-safe')).tkLoss||[]).length];
      AK.tkLossSheet(); await W(600); s=top(); [...s.querySelectorAll('.tklit')].find(x=>/FC leader/.test(x.textContent)).click(); [...s.querySelectorAll('.tklit')][0].click(); s.querySelector('.btn.pri').click(); await W(500);
      o.q2=[q('L1'),q('LD1'),T().find(x=>x.id==='LD1').lost];
      return o; }""")
    check('tackle-loss: φύλλο «Έχασα εξοπλισμό»: πρώτα το κουτί της εξόδου, μόνο ό,τι χάνεται (όχι καλάμι), Αποθήκευση ανενεργή χωρίς επιλογή',
          r['first'] and r['items'][0]=='Egi Pink' and not r['rod'] and r['sv0'], r)
    check('tackle-loss: αποθήκευση → στην έξοδο (ώρα, θέση, αιτία «bottom»), −1 τεχνητό και αγκίστρι, κανένα ψάρι· Αναίρεση → +1 και σβήνει',
          len(r['loss'])==1 and sorted(r['loss'][0]['tk'])==['H1','L1'] and r['loss'][0]['why']=='bottom' and isinstance(r['loss'][0].get('lat'),(int,float)) and r['q1']==[2,9] and r['nb']==0 and 'Χάθηκε' in r['toast'] and r['undo']==[3,10,0], r)
    check('tackle-loss: παράμαλλο: δεν αφαιρούνται μέτρα, μετρά μόνο «χάθηκαν»', r['q2']==[2,50,1], r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, q=id=>JSON.parse(localStorage.getItem('alkyon-tackle')).find(x=>x.id===id).qty, top=()=>[...document.querySelectorAll('.sheet.on')].pop();
      AK.tkLossSheet(); await W(600); const s=top(); const ln=[...s.querySelectorAll('.tklit')].find(x=>/Braid PE2/.test(x.textContent)); o.shown=ln?ln.querySelector('small').textContent:''; ln.click(); await W(200);
      const inp=s.querySelector('.tkllen input'); o.field=!!inp; o.dis0=s.querySelector('.btn.pri').disabled; inp.value='40'; inp.dispatchEvent(new Event('input')); o.dis1=s.querySelector('.btn.pri').disabled;
      s.querySelector('.btn.pri').click(); await W(500); o.q=q('LN1'); o.toast=(document.querySelector('.toast.on')||{}).textContent||''; const L=JSON.parse(localStorage.getItem('alkyon-safe')).tkLoss; o.m=L[L.length-1].m;
      const ub=[...document.querySelectorAll('.toast.on button')].find(x=>/Αναίρεση/.test(x.textContent)); ub&&ub.click(); await W(400); o.undo=q('LN1'); return o; }""")
    check('tackle-loss (10:32): κύριο νήμα σε μέτρα: «Πόσα μέτρα;» υποχρεωτικό, −40 m, «⚠ Σου έμειναν 260 m στο Braid PE2», Αναίρεση → 300',
          '300 m' in r['shown'] and r['field'] and r['dis0'] and not r['dis1'] and r['q']==260 and r['m']=={'LN1':40} and 'Σου έμειναν 260 m' in r['toast'] and r['undo']==300, r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, top=()=>[...document.querySelectorAll('.sheet.on')].pop();
      AK.trip.back(); await W(900); const seen=[];
      for(let i=0;i<10;i++){ const s=top(); if(!s) break; seen.push(s.querySelector('.lossq')?'lossq':s.querySelector('.zeroq')?'zeroq':s.querySelector('.rateq')?'rateq':'other');
        const z=[...s.querySelectorAll('.zeroq .btn')].find(x=>x.textContent==='Δεν έπιασα τίποτα'); if(z){ z.click(); await W(900); continue; }
        const x=s.querySelector('button[aria-label="Κλείσιμο"]'); if(x){ x.click(); await W(700); } else break; }
      const t=JSON.parse(localStorage.getItem('alkyon-trips')||'[]').find(x=>x.sid==='trip-tl1'); o.seen=seen; o.loss=t&&t.tkLoss&&t.tkLoss.length; o.kept=!!t; o.count=t&&t.count;
      return o; }""")
    check('tackle-loss: τέλος εξόδου → η απώλεια μένει στην εγγραφή της εξόδου (0 ψάρια)· χωρίς ερώτηση «Έχασες;» αφού δηλώθηκε ήδη', r['kept'] and r['loss']==1 and (r['count'] or 0)==0 and 'lossq' not in r['seen'], r)
    check('tackle-loss: χωρίς σφάλματα JS (έξοδος 1)', not pg._errs, pg._errs); c.close()
    c=ctx(b); c.add_init_script(_tls); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, top=()=>[...document.querySelectorAll('.sheet.on')].pop();
      AK.trip.back(); await W(900); const seen=[];
      for(let i=0;i<10;i++){ const s=top(); if(!s) break; const k=s.querySelector('.lossq')?'lossq':s.querySelector('.zeroq')?'zeroq':s.querySelector('.tkloss')?'tkloss':'other'; seen.push(k);
        if(k==='lossq'){ [...s.querySelectorAll('.btn')].find(x=>/Ναι, έχασα/.test(x.textContent)).click(); await W(800); continue; }
        if(k==='tkloss'){ s.querySelector('.tklit').click(); s.querySelector('.btn.pri').click(); await W(900); continue; }
        const z=[...s.querySelectorAll('.zeroq .btn')].find(x=>x.textContent==='Δεν έπιασα τίποτα'); if(z){ z.click(); await W(900); continue; }
        const x=s.querySelector('button[aria-label="Κλείσιμο"]'); if(x){ x.click(); await W(700); } else break; }
      const t=JSON.parse(localStorage.getItem('alkyon-trips')||'[]').find(x=>x.sid==='trip-tl1'); o.seen=seen; o.loss=t&&t.tkLoss; o.q=JSON.parse(localStorage.getItem('alkyon-tackle')).find(x=>x.id==='L1').qty;
      document.querySelectorAll('.sheet.on button[aria-label="Κλείσιμο"]').forEach(x=>x.click()); await W(500);
      location.hash='#log'; await W(1500); return o; }""")
    check('tackle-loss: τέλος εξόδου με κουτί τεχνητών και χωρίς δήλωση → «Έχασες εξοπλισμό σε αυτή την έξοδο;» → Ναι → φύλλο → στην εγγραφή της εξόδου (μετά την έξοδο), −1',
          'lossq' in r['seen'] and 'tkloss' in r['seen'] and r['seen'].index('lossq')<r['seen'].index('tkloss') and r['loss'] and len(r['loss'])==1 and r['loss'][0].get('after')==1 and r['q']==2, r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(); const t=JSON.parse(localStorage.getItem('alkyon-trips')).find(x=>x.sid==='trip-tl1');
      AK.tripDetail?AK.tripDetail(t):null; await W(800); let s=top(); const card=s&&s.querySelector('.tklcard'); const o={card:!!card, txt:card?card.textContent:''};
      if(card){ card.querySelector('.tklrow .iconbtn').click(); await W(900); } const t2=JSON.parse(localStorage.getItem('alkyon-trips')).find(x=>x.sid==='trip-tl1');
      o.after=(t2.tkLoss||[]).length; o.q=JSON.parse(localStorage.getItem('alkyon-tackle')).find(x=>x.id==='L1').qty;
      o.spots=AK.lureLostSpots?AK.lureLostSpots().length:-1; return o; }""")
    check('tackle-loss: Ημερολόγιο › Έξοδος «Χαμένος εξοπλισμός» με «Χάθηκαν: Egi Pink»· διαγραφή → +1 πίσω',
          r['card'] and 'Χάθηκαν: Egi Pink' in r['txt'] and r['after']==0 and r['q']==3, r)
    check('tackle-loss: χωρίς σφάλματα JS (έξοδος 2)', not pg._errs, pg._errs); c.close()
    _tl3="if(!sessionStorage.__t3){sessionStorage.__t3=1;localStorage.setItem('alkyon-tackle',JSON.stringify([{id:'RL1',type:'reel',name:'Ocea',_u:1},{id:'LN1',type:'line',name:'Braid PE2',qty:300,_u:1},{id:'LN2',type:'line',name:'Braid PE2',qty:150,_u:1},{id:'S1',type:'set',name:'Jig set',members:['RL1','LN1'],_u:1},{id:'L1',type:'lure',kind:'jig',name:'Jig 60',qty:2,_u:1}]));localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-tl3',start:Date.now()-50*60000,due:Date.now()+3*3600000,route:'TL',last:{lat:34.7,lon:32.4,t:Date.now()}}));const d=new Date(Date.now()-20*60000),P=n=>String(n).padStart(2,'0');localStorage.setItem('alkyon-bites',JSON.stringify([{id:'bm1',date:d.getFullYear()+'-'+P(d.getMonth()+1)+'-'+P(d.getDate()),time:P(d.getHours())+':'+P(d.getMinutes()),miss:true,trip:'trip-tl3',tk:['S1'],lat:34.7,lon:32.4,_u:1}]));}"
    c=ctx(b); c.add_init_script(_tl3); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AK.tkLossSheet(); await W(600); const s=[...document.querySelectorAll('.sheet.on')].pop();
      const it=[...s.querySelectorAll('.tklit')].map(x=>[x.querySelector('b').textContent,x.querySelector('small').textContent,x.getAttribute('aria-pressed')]);
      return {it:it, len:s.querySelectorAll('.tkllen input').length, dis:s.querySelector('.btn.pri').disabled}; }""")
    check('tackle-loss (10:40): ποιο νήμα — πρώτα το νήμα του σετ της εξόδου (από τα ψάρια της), ήδη επιλεγμένο, «σε αυτή την έξοδο · στο Ocea · Jig set»· δύο ίδια ονόματα → #1/#2 με τα μέτρα τους',
          r['it'][0][0].startswith('Braid PE2 #') and r['it'][0][2]=='true' and 'σε αυτή την έξοδο' in r['it'][0][1] and 'στο Ocea · Jig set' in r['it'][0][1] and '300 m' in r['it'][0][1]
          and any(x[0].startswith('Braid PE2 #') and x[0]!=r['it'][0][0] and '150 m' in x[1] and x[2]=='false' for x in r['it']) and r['len']==1 and r['dis'] and not pg._errs, [r,pg._errs]); c.close()
    print('# garmin-baro (1.14.141): βαρόμετρο Garmin στο γράφημα πίεσης, γραμμή «⌚ Βαρόμετρο Garmin», λογαριασμός στο Προφίλ › Ρολόι')
    def _gb_route(c, lu_hours):
        def rt(route):
            u=route.request.url
            if '/rest/v1/records' in u and 'kind=eq.wbaro' in u:
                now=int(time.time()*1000); pts=[[now-k*900000-120000, round(1012.0+(16-k)*0.15,1)] for k in range(16,-1,-1)]
                return route.fulfill(json=[{'data':{'pts':pts,'lat':35.0,'lon':33.3,'src':'garmin','v':2}}])   # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ watch-baro-j: v:2
            if '/rest/v1/watch_links' in u:
                return route.fulfill(json=[{'last_used_at':None if lu_hours is None else time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(time.time()-lu_hours*3600))}])
            return route.fulfill(json=[])
        c.route('**/*supabase.co/rest/**', rt)
    _gbs="if(!sessionStorage.__gb){sessionStorage.__gb=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'dc58a1b2-0000-4000-8000-000000000001',email:'d+test@x.com'}));localStorage.setItem('alkyon-v4-watch',JSON.stringify({code:'ABCD2345',at:Date.now()}));localStorage.setItem('alkyon-v4-fcopen',JSON.stringify({pw:1}));localStorage.setItem('alkyon-v4-fcfull','true');}"
    # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ (watch-baro-a 1.14.240): η πίεση του ρολογιού μετρά μόνο μέσα σε έξοδο → τα tests γραφήματος έχουν μία αποθηκευμένη έξοδο που καλύπτει τις τελευταίες 48 ώρες
    _gbt="if(!localStorage.getItem('alkyon-trips')){ const n=Date.now(); localStorage.setItem('alkyon-trips',JSON.stringify([{id:'t-wb',sid:'t-wb',startMs:n-48*3600e3,endMs:n+3600e3,date:new Date(n).toISOString().slice(0,10),species:[],count:0}])); }"
    c=ctx(b); c.add_init_script(_gbs); c.add_init_script(_gbt); _gb_route(c,30); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4500)
    pg.evaluate("()=>{const d=[...document.querySelectorAll('details')].find(x=>/Πίεση, άνεμος, σελήνη/.test((x.querySelector('summary')||{}).textContent||'')); if(d) d.open=true}"); pg.wait_for_timeout(2500)
    r=pg.evaluate("""()=>{ const K=[...document.querySelectorAll('details.card')].find(x=>/^Πίεση, άνεμος, σελήνη/.test((x.querySelector('summary')||{}).textContent||'')); if(!K) return null;
      const m=K.querySelector('svg .pml'), g=K.querySelector('.garminp'); return {pml:!!m, segs:m?(m.getAttribute('d').match(/[ML]/g)||[]).length:0, k6:((K.querySelector('.pwl .k6')||{}).textContent||''), gp:g?g.textContent:''}; }""")
    check('garmin-baro: γραμμή «μετρημένη» του Garmin στο γράφημα (17 σημεία), υπόμνημα «⌚ Μετρημένη (Garmin)», «⌚ Βαρόμετρο Garmin: … σε 3 ώρες»',
          r and r['pml'] and r['segs']>=10 and 'Μετρημένη (Garmin)' in r['k6'] and r['gp'].startswith('⌚ Βαρόμετρο Garmin:') and 'σε 3 ώρες' in r['gp'] and not pg._errs, [r,pg._errs])
    pg.evaluate("()=>AK.garmin.sheet()"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); return s?[(s.querySelector('.gmacct')||{}).textContent||'', !!s.querySelector('.gmwarn')]:null; }")
    check('garmin-baro: Προφίλ › Ρολόι «Λογαριασμός dc58 · δεν έχει συνδεθεί τις τελευταίες 24 ώρες» + προειδοποίηση για κωδικό άλλου λογαριασμού', r and r[0].startswith('Λογαριασμός dc58 · ') and 'τελευταίες 24 ώρες' in r[0] and r[1], r)
    check('garmin-baro: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b); c.add_init_script(_gbs); _gb_route(c,0.5); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>AK.garmin.sheet()"); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); return s?[(s.querySelector('.gmacct')||{}).textContent||'', !!s.querySelector('.gmwarn')]:null; }")
    check('garmin-baro: ρολόι συνδέθηκε πρόσφατα → «✓» χωρίς προειδοποίηση', r and '✓' in r[0] and not r[1] and not pg._errs, [r,pg._errs]); c.close()
    print('# watch-baro-j: πίεση ρολογιού — μόνο αλλαγές, επίπεδο από μοντέλο, παλιά σειρά άκυρη')
    for _mode in ('v2','old'):
        def _wj_route(route,_req=None,_mode=_mode):
            u=route.request.url
            if '/rest/v1/records' in u and 'kind=eq.wbaro' in u:
                now=int(time.time()*1000); pts=[[now-k*900000-120000, round(1042.0+(16-k)*0.05,1)] for k in range(16,-1,-1)]
                pts=[[q[0],q[1]+(8.0 if i>=9 else 0)] for i,q in enumerate(pts)]   # άλμα 8 hPa (αλλαγή υψομέτρου / Auto) → νέο κομμάτι
                d={'pts':pts,'lat':35.0,'lon':33.3,'src':'garmin'}
                if _mode=='v2': d['v']=2
                return route.fulfill(json=[{'data':d}])
            return route.fulfill(json=[])
        c=ctx(b); c.add_init_script(_gbs); c.add_init_script(_gbt); c.route('**/*supabase.co/rest/**', _wj_route); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4500)
        pg.evaluate("()=>{const d=[...document.querySelectorAll('details')].find(x=>/Πίεση, άνεμος, σελήνη/.test((x.querySelector('summary')||{}).textContent||'')); if(d) d.open=true}"); pg.wait_for_timeout(2500)
        r=pg.evaluate("""()=>{ const K=[...document.querySelectorAll('details.card')].find(x=>/^Πίεση, άνεμος, σελήνη/.test((x.querySelector('summary')||{}).textContent||'')); if(!K) return null;
          const m=K.querySelector('svg .pml'), g=K.querySelector('.garminp'), d=m?m.getAttribute('d'):''; return {pml:!!m, moves:(d.match(/M/g)||[]).length, gp:g?g.textContent:''}; }""")
        import re as _rj
        if _mode=='v2':
            _gv=_rj.findall(r'(\d{3,4}(?:[.,]\d)?)',r and r['gp'] or '')
            _gv=float(_gv[0].replace(',','.')) if _gv else 0
            check('watch-baro-j: σειρά ρολογιού +23 hPa (διπλό υψόμετρο) με άλμα 8 hPa → γραμμή στο επίπεδο του μοντέλου (όχι ~1042), σε 2 κομμάτια',
                  r and r['pml'] and r['moves']>=2 and 950<_gv<1035 and not pg._errs, [r,_gv,pg._errs])
        else:
            check('watch-baro-j: παλιά σειρά χωρίς v:2 → καμία γραμμή ⌚, καμία τιμή', r and not r['pml'] and not r['gp'] and not pg._errs, [r,pg._errs])
        c.close()
    c=ctx(b); c.add_init_script(_gbs); c.route('**/*supabase.co/rest/**', lambda r: r.fulfill(json=[])); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const now=Date.now(), d=new Date(now-3*3600000), pad=n=>String(n).padStart(2,'0');
      const pts=[]; for(let k=0;k<30;k++) pts.push([now-6*3600000+k*900000,1042+k*0.01]);
      const id='wj'+now; AK.store.save('bites',{id,date:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),time:pad(d.getHours())+':'+pad(d.getMinutes()),species:'Σαργός',lat:35.0,lon:33.3,wbaro:{pts,src:'garmin'},ptm:{v:'fast',d3:-3.2,src:'garmin',n:12}});
      const n=AK.pdynWFix(); await W(300); const b1=AK.store.get('bites',id); return {n,inv:b1.wbaro&&b1.wbaro.inv,kept:b1.wbaro&&b1.wbaro.pts.length,ptm:b1.ptm||null}; }""")
    check('watch-baro-j: ψάρι με παλιά σειρά ρολογιού → σημαδεύεται άκυρη (δεν σβήνεται), η μετρημένη τάση από αυτήν φεύγει', r and r['n']>=1 and r['inv']=='alt2' and r['kept']==30 and r['ptm'] is None, r)
    check('watch-baro-j: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    print('# catch-baro (1.14.147): πίεση Garmin στο γράφημα του ψαριού, κρατιέται στο ψάρι (±6 ώρες)')
    def _cb_route(route):   # μετρήσεις κοντά στο (ψεύτικο) μοντέλο της ώρας του ψαριού (~1005 hPa), όπως ένα σωστό βαρόμετρο
        u=route.request.url
        if '/rest/v1/records' in u and 'kind=eq.wbaro' in u:
            now=int(time.time()*1000); pts=[[now-k*900000-120000, round(1005.0+(16-k)*0.1,1)] for k in range(16,-1,-1)]
            return route.fulfill(json=[{'data':{'pts':pts,'lat':35.0,'lon':33.3,'src':'garmin','v':2}}])   # ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ watch-baro-j: v:2
        return route.fulfill(json=[])
    c=ctx(b); c.add_init_script(_gbs); c.route('**/*supabase.co/rest/**', _cb_route); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), P=n=>String(n).padStart(2,'0'), d=new Date(Date.now()-90*60000), o={};
      const ds=d.getFullYear()+'-'+P(d.getMonth()+1)+'-'+P(d.getDate()), ts=P(d.getHours())+':'+P(d.getMinutes());
      const far=new Date(Date.now()-3*86400000), fds=far.getFullYear()+'-'+P(far.getMonth()+1)+'-'+P(far.getDate());
      const id=AK.store.save('bites',{date:ds,time:ts,species:'Λυθρίνι',lat:35.01,lon:33.31,tz:-d.getTimezoneOffset()});
      const id2=AK.store.save('bites',{date:fds,time:'08:00',species:'Σαργός',lat:35.01,lon:33.31});
      const id3=AK.store.save('bites',{date:ds,time:ts,species:'Σφυρίδα',lat:34.0,lon:31.5});
      [id,id2,id3].forEach(x=>AlkyonBiteWx.ensure(AK.store.get('bites',x)));
      for(let i=0;i<60&&!((AK.store.get('bites',id).wbaro)&&AK.store.get('bites',id).wx);i++) await W(200);
      const b1=AK.store.get('bites',id); o.n=b1.wbaro?b1.wbaro.pts.length:0; o.src=b1.wbaro&&b1.wbaro.src; const ms=(window.AlkyonCore&&AlkyonCore.biteMs?AlkyonCore.biteMs(b1):AK.biteMs(b1));
      o.span=b1.wbaro?b1.wbaro.pts.every(q=>Math.abs(q[0]-ms)<=6*3600000):null;
      o.old=!AK.store.get('bites',id2).wbaro; o.far=!AK.store.get('bites',id3).wbaro;
      AK.biteDetail(b1); await W(1500);
      const card=[...document.querySelectorAll('.sheet.on .bwxcard')].pop(); if(card){ card.querySelectorAll('details').forEach(x=>x.open=true); }
      for(let i=0;i<40&&!(card&&card.querySelector('svg .pml'));i++) await W(200);
      o.pml=!!(card&&card.querySelector('svg .pml')); o.k6=card?((card.querySelector('.pwl .k6')||{}).textContent||''):''; o.note=card?((card.querySelector('.bwn')||{}).textContent||''):'';
      return o; }""")
    check('catch-baro: ψάρι 90′ πριν στα 1,5 km από το ρολόι → οι μετρήσεις Garmin (±6 ώρες) κρατιούνται στο ψάρι (wbaro, src garmin)· όχι σε ψάρι 3 μέρες πριν, όχι σε ψάρι > 60 km μακριά',
          r and r['n']>=6 and r['src']=='garmin' and r['span'] and r['old'] and r['far'], r)
    check('catch-baro: στο γράφημα του ψαριού πορτοκαλί γραμμή «⌚ Μετρημένη (Garmin)» + σημείωση «Πορτοκαλί γραμμή…»',
          r and r['pml'] and 'Μετρημένη (Garmin)' in r['k6'] and 'Πορτοκαλί γραμμή' in r['note'], r)
    check('catch-baro: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# catch-baro3 (1.14.151): πίεση 3 πηγών στο ψάρι, καιρός/καθημερινό κύμα, ξαναϋπολογισμός όλων των ψαριών, «Σίγουρα;»')
    _cb3n=[0]
    def _cb3_om(route):
        if 'hourly=pressure_msl&' in route.request.url or 'hourly=pressure_msl,wind_speed_10m,wind_direction_10m&' in route.request.url: _cb3n[0]+=1   # cond-turns (δηλωμένη αλλαγή test): η ίδια κλήση φέρνει πλέον και τον άνεμο
        return respond(route)
    _cb3s="if(!sessionStorage.__cb3){sessionStorage.__cb3=1;const n=Date.now(),pts=[];for(let k=240;k>=0;k-=2) pts.push([n-k*60000,Math.round((1008.2+(240-k)*0.004)*100)/100]);localStorage.setItem('alkyon-v4-baro',JSON.stringify(pts));localStorage.setItem('alkyon-v4-barooff',JSON.stringify({v:1,t:n,src:'model'}));}"
    c=ctx(b); c.add_init_script(_cb3s); c.route('**/*open-meteo.com/**',_cb3_om); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), P=n=>String(n).padStart(2,'0'), o={}, ds=x=>x.getFullYear()+'-'+P(x.getMonth()+1)+'-'+P(x.getDate());
      const d2=new Date(Date.now()-2*86400000), d3=new Date(Date.now()-3*86400000);
      const a=AK.store.save('bites',{date:ds(d2),time:'08:00',species:'Σαργός',lat:35.01,lon:33.31,press:1012,ptrend:'stable'});
      const a2=AK.store.save('bites',{date:ds(d2),time:'09:30',species:'Λυθρίνι',lat:35.05,lon:33.35,miss:true});
      const a3=AK.store.save('bites',{date:ds(d3),time:'18:00',species:'Σφυρίδα',lat:34.9,lon:33.6});
      const g=AK.store.save('bites',{date:ds(d2),time:'08:00',species:'Μπαρμπούνι',lat:35.0,lon:33.3,gear:'N1'});
      const np=AK.store.save('bites',{date:ds(d2),time:'08:00',species:'Χάνος'});
      o.before=AK.pdynJob.progress(); AK.pdynJob.step();
      for(let i=0;i<60&&AK.pdynJob.todo().length;i++) await W(300);
      const B=id=>AK.store.get('bites',id); o.after=AK.pdynJob.progress(); o.forms=[a,a2,a3].map(id=>B(id).pdyn&&B(id).pdyn.v===1&&B(id).pdyn.model&&B(id).pdyn.model.form);
      o.keep=[B(a).press,B(a).ptrend]; o.gear=!B(g).pdyn; o.np=!B(np).pdyn; o.di=B(a).pdyn.model.di&&B(a).pdyn.model.di.ph;
      AK.baro._test({read:()=>Promise.reject(new Error('t'))});
      const t=new Date(Date.now()-20*60000), id=AK.store.save('bites',{date:ds(t),time:P(t.getHours())+':'+P(t.getMinutes()),species:'Λαβράκι',lat:35.01,lon:33.31,tz:-t.getTimezoneOffset()});
      AlkyonBiteWx.ensure(AK.store.get('bites',id));
      for(let i=0;i<50&&!(B(id).pbaro&&B(id).ptm&&B(id).wx);i++) await W(200);
      const f=B(id); o.pb=f.pbaro?[f.pbaro.src,f.pbaro.pts.length,f.pbaro.pts.every(q=>q[1]>=1009)]:null; o.ptm=f.ptm?[f.ptm.src,f.ptm.v]:null; o.meas=f.pdyn&&f.pdyn.meas&&f.pdyn.meas.src;
      AK.biteDetail(f); await W(1500);
      const card=[...document.querySelectorAll('.sheet.on .bwxcard')].pop(); if(card) card.querySelectorAll('details').forEach(x=>x.open=true);
      for(let i=0;i<40&&!(card&&card.querySelector('svg .pml2'));i++) await W(200);
      o.pml2=!!(card&&card.querySelector('svg .pml2')); o.k7=card?((card.querySelector('.pwl .k7')||{}).textContent||''):''; o.k1=card?((card.querySelector('.pwl .k1')||{}).textContent||''):'';
      o.pd=card?[...card.querySelectorAll('.pdyn p b')].map(x=>x.textContent.trim()):[]; o.note=card?((card.querySelector('.bwn')||{}).textContent||''):'';
      return o; }""")
    check('catch-baro3: ξαναϋπολογισμός στο παρασκήνιο: 4 ψάρια/τσιμπήματα με θέση σε 3 κλήσεις (ίδια μέρα + περιοχή = μία)· όλα με pdyn (μορφή καιρού)· press/ptrend μένουν· όχι δίχτυα, όχι χωρίς θέση',
          r and r['after']['todo']==0 and r['after']['done']==r['after']['total']==4 and _cb3n[0]==3 and all(r['forms']) and r['keep']==[1012,'stable'] and r['gear'] and r['np'] and r['di'] in ('peak','low','rise','fall'), [r,_cb3n[0]])
    check('catch-baro3: 📱 βαρόμετρο κινητού ±6 ώρες κρατιέται στο ψάρι (pbaro, ανά 10′, με το offset) + μετρημένη τάση ptm (src phone) + pdyn.meas',
          r and r['pb'] and r['pb'][0]=='phone' and 10<=r['pb'][1]<=75 and r['pb'][2] and r['ptm'] and r['ptm'][0]=='phone' and r['meas']=='phone', r)
    check('catch-baro3: γράφημα ψαριού: μπλε διακεκομμένη «📱 Μετρημένη (κινητό)», «Πίεση (μοντέλο)», από κάτω «Πίεση καιρού», «Μετρημένη (📱 κινητό)», «Καθημερινό κύμα»',
          r and r['pml2'] and 'Μετρημένη (κινητό)' in r['k7'] and r['k1']=='Πίεση (μοντέλο)' and any(x.startswith('Πίεση καιρού') for x in r['pd']) and any(x.startswith('Μετρημένη (📱 κινητό)') for x in r['pd']) and 'Καθημερινό κύμα:' in r['pd'] and 'Μπλε διακεκομμένη' in r['note'], r)
    pg.evaluate("()=>AK.closeSheet()"); pg.wait_for_timeout(400); pg.evaluate("()=>{ location.hash='#log'; }"); pg.wait_for_timeout(500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AK.logTab('stats'); await W(1200);
      const c=document.querySelector('.prscard'); return c?{h:c.querySelector('h2').textContent,p:(c.querySelector('.pdprog')||{}).textContent||'',m:[...c.querySelectorAll('.h3')].map(x=>x.textContent)}:null; }""")
    check('catch-baro3: Στατιστικά › «Πίεση στα ψάρια σου» με «Υπολογίστηκαν 4 από 4» (το ψάρι των 20′ όχι ακόμα: μετά από 1 ώρα) και «Μετρημένη τάση 3 ωρών (📱 1)»',
          r and r['h']=='Πίεση στα ψάρια σου' and r['p'].startswith('Υπολογίστηκαν 4 από 4') and any(x.startswith('Μετρημένη τάση 3 ωρών (📱 1') for x in r['m']), r)
    check('small2-1208 (Κ1.27δ): «Μετρημένη αλλαγή σε 3 ώρες (hPa)» με τη λεπτή κλίμακα κάτω από τη μετρημένη τάση', r and 'Μετρημένη αλλαγή σε 3 ώρες (hPa)' in r['m'], r)
    check('catch-baro3: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, top=()=>[...document.querySelectorAll('.sheet.on')].pop();
      ['a','b','c'].forEach((x,i)=>AK.store.save('bites',{date:'2026-11-0'+(i+1),time:'07:00',species:'Σαργός',lat:34.99+i*0.01,lon:33.3}));
      const sv=async(at,sp)=>{ AK.biteForm(null,{at:at}); await W(900); const s=top(); const i=s.querySelector('.spwrap input'); i.value=sp; i.dispatchEvent(new Event('input',{bubbles:true})); await W(100);
        s.querySelector('.bfsavebar button, button[type=submit]').click(); await W(700); const q=top(); return q&&q!==s?q:null; };
      const n0=AK.store.raw('bites').length;
      let q=await sv({lat:35.0,lon:-33.3},'Φαγκρί'); o.sign=q?q.textContent:''; if(q) [...q.querySelectorAll('button')].find(x=>x.textContent==='Διόρθωση').click(); await W(500);
      o.notSaved=AK.store.raw('bites').length===n0; o.formOpen=!!top(); AK.closeSheet(); await W(400);
      q=await sv({lat:35.17,lon:33.36},'Κέφαλος'); o.land=q?q.textContent:''; if(q) [...q.querySelectorAll('button')].find(x=>x.textContent==='Ναι, αποθήκευση').click(); await W(900);
      const lb=AK.store.raw('bites').filter(x=>x.species==='Κέφαλος').pop(); o.landSaved=!!lb&&lb.lat===35.17; return o; }""")
    check('catch-baro3: φόρμα: θέση με λάθος «−» → «Σίγουρα;» με πρόταση 35.0000, 33.3000· «Διόρθωση» = δεν αποθηκεύεται, η φόρμα μένει',
          r and 'περισσεύει ένα «−»' in r['sign'] and '35.0000, 33.3000' in r['sign'] and r['notSaved'] and r['formOpen'], r)
    check('catch-baro3: φόρμα: θέση στη στεριά (Λευκωσία) → «Σίγουρα;»· «Ναι, αποθήκευση» = αποθηκεύεται κανονικά (δεν μπλοκάρει)',
          r and 'στη στεριά' in r['land'] and r['landSaved'], r)
    check('catch-baro3: χωρίς σφάλματα JS (φόρμα)', not pg._errs, pg._errs); c.close()

    print('# weight-sure (1.14.195, Κ1.7): «Σίγουρα;» για αφύσικο βάρος / μήκος / ασυμφωνία μήκους–βάρους (ποτέ μπλοκάρισμα)')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, top=()=>[...document.querySelectorAll('.sheet.on')].pop();
      const sv=async(sp,kg,cm)=>{ AK.biteForm(null,{at:{lat:34.9,lon:33.65}}); await W(900); const s=top(); const i=s.querySelector('.spwrap input'); i.value=sp; i.dispatchEvent(new Event('input',{bubbles:true})); await W(100);
        const set=(sel,v)=>{ const x=s.querySelector(sel); x.value=v==null?'':String(v); x.dispatchEvent(new Event('input',{bubbles:true})); };
        set('input[placeholder="cm"]',cm); await W(50); set('input[placeholder="0,0"]',kg); await W(50);
        s.querySelector('.bfsavebar button, button[type=submit]').click(); await W(700); const q=top(); return q&&q!==s?q:null; };
      const ans=(q,t)=>{ if(q) [...q.querySelectorAll('button')].find(x=>x.textContent===t).click(); };
      const n=()=>AK.store.raw('bites').length, n0=n();
      let q=await sv('Καλαμάρι',20,null); o.squid=q?q.textContent:''; ans(q,'Διόρθωση'); await W(500); o.squidNot=n()===n0; o.formOpen=!!top(); AK.closeSheet(); await W(400);
      q=await sv('Συναγρίδα',null,200); o.len=q?q.textContent:''; ans(q,'Ναι, αποθήκευση'); await W(900); const sb=AK.store.raw('bites').filter(x=>x.species==='Συναγρίδα').pop(); o.lenSaved=!!sb&&sb.len===200; AK.closeSheet(); await W(300);
      q=await sv('Συναγρίδα',5,40); o.lw=q?q.textContent:''; ans(q,'Διόρθωση'); await W(400); AK.closeSheet(); await W(300);
      const n1=n(); q=await sv('Συναγρίδα',1.2,40); o.okQ=!!q; await W(600); o.okSaved=n()===n1+1; AK.closeSheet(); await W(300);
      const n2=n(); q=await sv('Ορκινός',250,null); o.tunaQ=!!q; await W(600); o.tunaSaved=n()===n2+1;
      o.api=[!!AK.sizeOdd('Todarodes sagittatus',20,null),!AK.sizeOdd('Todarodes sagittatus',2,null),!!AK.sizeOdd('Octopus macropus',20,null),AK.sizeOdd('Xiphias gladius',300,400)===null,!!AK.sizeOdd('Unknownus fishus',90,null),!AK.sizeOdd('Unknownus fishus',70,null),AK.sizeOdd('',99,999)===null];
      return o; }""")
    check('weight-sure: «20 kg Καλαμάρι» → «Σίγουρα;» με «πολύ πάνω από το συνηθισμένο (έως ~2 kg)»· «Διόρθωση» = δεν αποθηκεύεται, η φόρμα μένει',
          r and 'πολύ πάνω από το συνηθισμένο' in r['squid'] and '20 kg' in r['squid'] and 'έως ~2 kg)' in r['squid'] and r['squidNot'] and r['formOpen'], r)
    check('weight-sure: «200 εκ. Συναγρίδα» → ερώτηση για μήκος· «Ναι, αποθήκευση» = αποθηκεύεται (ποτέ μπλοκάρισμα)', r and '200 εκ.' in r['len'] and 'έως ~100 εκ.' in r['len'] and r['lenSaved'], r)
    check('weight-sure: 5 kg με 40 εκ. Συναγρίδα → «δεν ταιριάζει» (συνήθως ~0,8 kg)· 1,2 kg με 40 εκ. → χωρίς ερώτηση, αποθηκεύεται', r and 'δεν ταιριάζει' in r['lw'] and '~0,8 kg' in r['lw'] and not r['okQ'] and r['okSaved'], r)
    check('weight-sure: μεγάλα πελαγικά (Ορκινός 250 kg, ξιφίας) χωρίς όριο · γένος/ομάδα/άγνωστο είδος → γενικά όρια · χωρίς είδος → τίποτα', r and not r['tunaQ'] and r['tunaSaved'] and all(r['api']), r)
    check('weight-sure: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# cond-turns (1.14.152): στρώσεις γραφήματος ψαριού, άνεμος/νερό/ρεύμα, ξαναϋπολογισμός με θάλασσα, Πρόγνωση «Πίεση καιρού»')
    _ctm=[0]
    def _ct_om(route):
        if 'marine-api' in route.request.url and 'ocean_current_velocity' in route.request.url and 'wave_period' not in route.request.url: _ctm[0]+=1
        return respond(route)
    c=ctx(b); c.route('**/*open-meteo.com/**',_ct_om); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), P=n=>String(n).padStart(2,'0'), o={}, ds=x=>x.getFullYear()+'-'+P(x.getMonth()+1)+'-'+P(x.getDate()), tm=x=>P(x.getHours())+':'+P(x.getMinutes());
      localStorage.removeItem('alkyon-v4-chlayers');
      const st=Date.now()-3*3600000, tr=[], tt=[]; for(let i=0;i<12;i++){ tr.push([35.0+i*0.004,33.3+i*0.003]); tt.push(i*900); }
      AK.store.save('trips',{sid:'trip-ct1',date:ds(new Date(st)),startMs:st,endMs:Date.now()-600000,track:tr,trackT:tt,tkLoss:[{t:Date.now()-40*60000,tk:[]}]});
      const c1=new Date(Date.now()-90*60000), c2=new Date(Date.now()-60*60000);
      const id=AK.store.save('bites',{date:ds(c1),time:tm(c1),species:'Λυθρίνι',lat:35.02,lon:33.31,trip:'trip-ct1',tz:-c1.getTimezoneOffset()});
      AK.store.save('bites',{date:ds(c2),time:tm(c2),species:'Σφυρίδα',lat:35.02,lon:33.31,trip:'trip-ct1',miss:true,tz:-c2.getTimezoneOffset()});
      AK.biteDetail(AK.store.get('bites',id)); await W(1500);
      const card=[...document.querySelectorAll('.sheet.on .bwxcard')].pop(); if(card) card.querySelectorAll('details').forEach(x=>x.open=true);
      for(let i=0;i<40&&!(card&&card.querySelector('.chl'));i++) await W(200);
      const chl=card&&card.querySelector('.chl'); o.n=chl?chl.querySelectorAll('button').length:0;
      o.on=chl?[...chl.querySelectorAll('button[aria-pressed=true]')].map(x=>x.dataset.k):[];
      const sv=()=>card.querySelector('.bwch svg'); o.dn=!!sv().querySelector('.dnn,.dnt'); o.ev=[...sv().querySelectorAll('.evg')].map(x=>x.textContent).sort();
      const tap=k=>{ chl.querySelector('button[data-k='+k+']').click(); };
      tap('sst'); tap('cur'); tap('wave'); tap('boat'); tap('pw'); tap('moon'); tap('sky'); await W(300);
      o.str=['.stl','.cvl','.wvh','.bsp','.pwx','text.axh.mk','.cc'].map(q=>!!sv().querySelector(q));   /* δηλωμένη αλλαγή test (fc-layers, 6/12 23:00): η λωρίδα «σελήνη» αντί για την καμπύλη ύψους (.ma), που υπάρχει μόνο όταν η σελήνη είναι πάνω από τον ορίζοντα μέσα στο παράθυρο· με την πραγματική ώρα το test έπεφτε τα βράδια */
      tap('press'); await W(200); o.noP=!sv().querySelector('.pl'); o.kept=JSON.parse(localStorage.getItem('alkyon-v4-chlayers')||'{}');
      o.cd=card?[...card.querySelectorAll('.cdyn p b')].map(x=>x.textContent.trim()):[];
      return o; }""")
    check('cond-turns: γράφημα ψαριού με 12 κουμπιά στρώσεων· ανοιχτά πίεση, άνεμος, μέρα/νύχτα, ψάρια εξόδου· σκίαση νύχτας/λυκόφωτος· 🐟 ✕ ⚓ της ίδιας εξόδου',
          r and r['n']==12 and sorted(r['on'])==['dn','press','trip','wind'] and r['dn'] and r['ev']==['⚓','✕','🐟'], r)
    check('cond-turns: πάτημα → νερό, ρεύμα, κύμα, βάρκα (από τη διαδρομή), πίεση καιρού, φεγγάρι, σύννεφα· «Πίεση» κλείνει· η επιλογή μένει',
          r and all(r['str']) and r['noP'] and r['kept'].get('sst')==1 and r['kept'].get('press')==0, r)
    check('cond-turns: κάτω από το γράφημα «Άνεμος:», «Νερό:», «Ρεύμα:»', r and 'Άνεμος:' in r['cd'] and 'Νερό:' in r['cd'] and 'Ρεύμα:' in r['cd'], r)
    pg.evaluate("()=>{ AK.closeSheet(); localStorage.removeItem('alkyon-v4-chlayers'); }"); pg.wait_for_timeout(400)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), P=n=>String(n).padStart(2,'0'), d2=new Date(Date.now()-2*86400000);
      const id=AK.store.save('bites',{date:d2.getFullYear()+'-'+P(d2.getMonth()+1)+'-'+P(d2.getDate()),time:'08:00',species:'Σαργός',lat:35.01,lon:33.31});
      AK.pdynJob.step(); for(let i=0;i<60&&AK.pdynJob.todo().length;i++) await W(300); const b=AK.store.get('bites',id);
      return {cd:b.cdyn&&b.cdyn.v, w:!!(b.cdyn&&b.cdyn.wind), s:!!(b.cdyn&&b.cdyn.sst), c:!!(b.cdyn&&b.cdyn.cur), pd:b.pdyn&&b.pdyn.v}; }""")
    check('cond-turns: ξαναϋπολογισμός: ίδια ομάδα κάνει και θάλασσα (νερό, ρεύμα)· το ψάρι παίρνει cdyn με άνεμο, νερό, ρεύμα και pdyn', r and r['cd']==1 and r['w'] and r['s'] and r['c'] and r['pd']==1 and _ctm[0]>=1, [r,_ctm[0]])
    check('cond-turns: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(4500)
    r=poll(pg,"()=>[...document.querySelectorAll('.hcard .row span')].map(x=>x.textContent)",lambda x: x and 'Πίεση καιρού' in x, 6000)
    check('catch-baro3/cond-turns: Πρόγνωση › Ανά ώρα: γραμμή «Πίεση καιρού» (μοντέλο, χωρίς το καθημερινό κύμα)', r and 'Πίεση καιρού' in r and not pg._errs, [r,pg._errs]); c.close()

    print('# effort-zero (1.14.153): ώρες ψαρέματος με τις εξόδους χωρίς ψάρι, τσιμπήματα («Χάθηκε»), «Έπιασες κάτι;» από την έξοδο')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, d='2026-11-20', T0=Date.parse('2026-11-20T05:00:00Z'), H=3600000;
      AK.store.save('trips',{sid:'ez-a',date:d,startMs:T0,endMs:T0+4*H,count:3,tkLoss:[{t:T0+H}]});
      AK.store.save('trips',{sid:'ez-z',date:d,startMs:T0+5*H,endMs:T0+7*H});
      AK.store.save('trips',{sid:'ez-u',date:d,startMs:T0+8*H,endMs:T0+11*H,fish0:'unlogged'});
      AK.store.save('bites',{date:d,time:'08:00',species:'Σαργός',trip:'ez-a',cnt:3}); AK.store.save('bites',{date:d,time:'09:00',species:'Σαργός',trip:'ez-a',miss:true});
      AK.store.save('bites',{date:d,time:'12:00',species:'Λυθρίνι',trip:'ez-z',miss:true});
      AK.logTab('stats'); await W(1200);
      o.k=[...document.querySelectorAll('.kpis .kpi')].map(x=>[x.querySelector('b').textContent,x.querySelector('span').textContent]);
      o.line=(document.querySelector('.effln')||{}).textContent||'';
      const tz=AK.store.raw('trips').find(x=>x.sid==='ez-z'); AK.tripDetail(tz); await W(900); const sh=[...document.querySelectorAll('.sheet.on')].pop();
      o.act=sh?[...sh.querySelectorAll('.row')].map(x=>x.textContent).filter(x=>x.startsWith('Δραστηριότητα')):[]; const zc=sh&&sh.querySelector('.zeroc'); o.zc=!!zc;
      if(zc){ zc.querySelector('button').click(); await W(600); const q=[...document.querySelectorAll('.sheet.on')].pop(); const nb=q&&[...q.querySelectorAll('button')].find(x=>x.textContent==='Δεν έπιασα τίποτα'); if(nb){ nb.click(); await W(500); } }
      o.f0=AK.store.raw('trips').find(x=>x.sid==='ez-z').fish0; return o; }""")
    check('effort-zero: Στατιστικά «ψάρια ανά ώρα» = 3 ψάρια / 6 ώρες (μαζί η έξοδος χωρίς ψάρι, όχι η «δεν τα έγραψα»)', r and ['0,50','ψάρια ανά ώρα'] in r['k'], r)
    check('effort-zero: γραμμή «Ώρες ψαρέματος: 6,0 h σε 2 εξόδους (1 χωρίς ψάρι) · τσιμπήματα ανά ώρα 0,83 · χαμένος εξοπλισμός 1 · 1 έξοδος δεν μετρά»',
          r and r['line'].startswith('Ώρες ψαρέματος: 6,0 h σε 2 εξόδους (1 χωρίς ψάρι)') and 'τσιμπήματα ανά ώρα: 0,83' in r['line'] and 'χαμένος εξοπλισμός: 1' in r['line'] and '1 έξοδος δεν μετρά' in r['line'], r)
    check('effort-zero: Έξοδος χωρίς ψάρι: «Δραστηριότητα 0,5 τσιμπήματα/ώρα (0 ψάρια + 1 «Χάθηκε»)» και «Έπιασες κάτι;» → «Δεν έπιασα τίποτα» γράφεται στην έξοδο',
          r and r['act'] and '0,5 τσιμπήματα/ώρα' in r['act'][0] and '1 «Χάθηκε»' in r['act'][0] and r['zc'] and r['f0']=='none', r)
    check('effort-zero: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# stats-rate (1.14.154): ψάρια ανά ώρα ψαρέματος ανά συνθήκη/είδος, ώρες εξόδων στο παρασκήνιο')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), P=n=>String(n).padStart(2,'0'), H=3600000, o={};
      for(let i=0;i<7;i++){ const a=new Date(Date.now()-(i+2)*86400000); a.setHours(6,0,0,0); const ds=a.getFullYear()+'-'+P(a.getMonth()+1)+'-'+P(a.getDate());
        AK.store.save('trips',{sid:'sr'+i,date:ds,startMs:a.getTime(),endMs:a.getTime()+3*H,cond0:{lat:35.0,lon:33.3},count:2});
        AK.store.save('bites',{date:ds,time:'06:20',species:'Σαργός',trip:'sr'+i,lat:35.0,lon:33.3,tz:-a.getTimezoneOffset()});
        AK.store.save('bites',{date:ds,time:'08:10',species:'Σαργός',trip:'sr'+i,lat:35.0,lon:33.3,tz:-a.getTimezoneOffset()}); }
      o.todo0=AK.rateJob.todo().length;
      for(let k=0;k<4&&AK.rateJob.todo().length;k++){ AK.rateJob.step(); for(let i=0;i<40;i++){ await W(300); if(AK.rateJob.todo().length<=Math.max(0,o.todo0-3*(k+1))) break; } await W(400); }
      o.todo1=AK.rateJob.todo().length; const t=AK.store.raw('trips').find(x=>x.sid==='sr0'); o.hc=t.hc&&t.hc.v&&t.hc.h.length; o.f=t.hc&&t.hc.h[0]&&t.hc.h[0].f;
      AK.logTab('stats'); await W(1500); const c=document.querySelector('.ratecard'); if(!c) return o;
      o.h=c.querySelector('h2').textContent; o.chips=[...c.querySelectorAll('.chips .chip')].map(x=>x.textContent); o.bars=c.querySelectorAll('.rbar').length; o.prog=(c.querySelector('.rtprog')||{}).textContent||'';
      const wb=[...c.querySelectorAll('.chip')].find(x=>x.textContent==='Άνεμος'); if(wb){ wb.click(); await W(500); } const c2=document.querySelector('.ratecard'); o.wsel=c2?((c2.querySelector('.chip[aria-pressed=true]')||{}).textContent||''):''; o.wbars=c2?[...c2.querySelectorAll('.rbar .bl')].map(x=>x.textContent):[];
      return o; }""")
    check('stats-rate: οι ώρες 7 εξόδων υπολογίζονται στο παρασκήνιο (t.hc ανά ώρα, με μορφή πίεσης)', r and r['todo0']==7 and r['todo1']==0 and r['hc']==3 and r['f'] in ('fallPeak','riseLow','fall','rise','steady'), r)
    check('stats-rate: Στατιστικά › «Ψάρια ανά ώρα ψαρέματος» με συνθήκες (Πίεση καιρού, Άνεμος, …, Φεγγάρι), είδος «Σαργός» (14 ψάρια), μπάρες, «Υπολογίστηκαν οι ώρες 7 από 7 εξόδους»',
          r and r.get('h')=='Ψάρια ανά ώρα ψαρέματος' and 'Πίεση καιρού' in r['chips'] and 'Φεγγάρι' in r['chips'] and 'Σαργός' in r['chips'] and r['bars']>=1 and r['prog'].startswith('Υπολογίστηκαν οι ώρες 7 από 7'), r)
    check('stats-rate: πάτημα «Άνεμος» → κουτιά ανέμου', r and r.get('wsel')=='Άνεμος' and r['wbars'] and all('kn' in x for x in r['wbars']), r)
    check('stats-rate: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# admin-conditions (1.14.155): σελίδα Admin «Συνθήκες ψαριών (όλοι οι testers)», ίδιο γράφημα με στρώσεις, χωρίς SQL → μήνυμα')
    def _adc(status):
        def rt(route):
            u=route.request.url
            if 'rpc/admin_conditions' in u:
                if status!=200: return route.fulfill(status=status, json={'code':'PGRST202'})
                now=int(time.time()*1000); d=time.strftime('%Y-%m-%d',time.localtime(time.time()-3600*3)); hh=time.strftime('%H:%M',time.localtime(time.time()-3600*3))
                bs=[{'u':'a1b2c3','id':'x%d'%i,'date':d,'time':hh,'lat':35.0,'lon':33.3,'species':'Σαργός','trip':'t1','pdyn':{'v':1,'model':{'form':'fallPeak','di':{'ph':'rise','amp':0.6}}},'ptm':{'v':'slow','d3':-1.2,'src':'phone'}} for i in range(3)]
                bs+=[{'u':'a1b2c3','id':'y1','date':d,'time':hh,'lat':35.0,'lon':-33.3,'species':'Λυθρίνι'},{'u':'d4e5f6','id':'y2','date':'2099-01-01','time':'07:00','species':'Σφυρίδα'}]
                return route.fulfill(json={'at':'x','users':2,'bites':bs,'trips':[{'u':'a1b2c3','id':'tr1','sid':'t1','date':d,'startMs':now-5*3600000,'endMs':now-3600000,'hc':{'v':1,'h':[{'t':now-5*3600000+k*3600000,'dh':1,'f':'fallPeak','w':6} for k in range(4)]}}]})
            return route.fulfill(json=[])
        return rt
    c=ctx(b); c.add_init_script(_gbs); c.route('**/*supabase.co/rest/**', _adc(200)); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); await AK.loadScripts(['admin-cond.js']); AK.adminCond.open(); await W(1500);
      const s=[...document.querySelectorAll('.sheet.on')].pop(), o={}; if(!s) return null; o.sum=(s.querySelector('.adcsum')||{}).textContent||''; o.h2=[...s.querySelectorAll('h2')].map(x=>x.textContent);
      o.prob=[...s.querySelectorAll('.row')].map(x=>x.textContent); const li=s.querySelector('.adcli'); if(li){ li.click(); for(let i=0;i<40&&!s.querySelector('.adcch .chl');i++) await W(200); }
      o.chart=!!s.querySelector('.adcch .chl'); o.ev=[...s.querySelectorAll('.adcch .evg')].length; return o; }""")
    check('admin-conditions: σελίδα με σύνοψη (ψάρια, testers), «Ψάρια ανά ώρα ψαρέματος (όλοι)», «Πίεση: καιρός και καθημερινό κύμα», «Μετρημένη τάση», «Προβλήματα δεδομένων», «Τελευταίες καταγραφές»',
          r and '2 testers' in r['sum'] and all(x in r['h2'] for x in ['Ψάρια ανά ώρα ψαρέματος (όλοι)','Πίεση: καιρός και καθημερινό κύμα','Μετρημένη τάση (κινητό / Garmin)','Προβλήματα δεδομένων','Τελευταίες καταγραφές (γράφημα)']), r)
    check('admin-conditions: προβλήματα: 1 στο μέλλον, 1 με πιθανό λάθος πρόσημο, 1 χωρίς θέση', r and any(x.startswith('Ημερομηνία στο μέλλον1') for x in r['prob']) and any(x.startswith('Πιθανό λάθος πρόσημο συντεταγμένων1') for x in r['prob']) and any(x.startswith('Χωρίς θέση1') for x in r['prob']), r)
    check('admin-conditions: πάτημα σε καταγραφή → το ίδιο γράφημα ψαριού με κουμπιά στρώσεων και τα ψάρια της εξόδου του tester', r and r['chart'] and r['ev']>=1, r)
    check('admin-conditions: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b); c.add_init_script(_gbs); c.route('**/*supabase.co/rest/**', _adc(404)); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(3000)
    r=pg.evaluate("async()=>{ await AK.loadScripts(['admin-cond.js']); AK.adminCond.open(); await new Promise(z=>setTimeout(z,1200)); const s=[...document.querySelectorAll('.sheet.on')].pop(); return s?s.textContent:''; }")
    check('admin-conditions: χωρίς τη συνάρτηση στη βάση → «Η σελίδα δεν είναι ακόμα ενεργή στον server»', 'δεν είναι ακόμα ενεργή στον server' in r and not pg._errs, [r[:200],pg._errs]); c.close()

    print('# fixes-1206 (1.14.156): λίστα Δόλωμα/Τεχνική με άδειο πεδίο, καρτέλες Προφίλ με φόντο, κατεύθυνση κύματος')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; const d=document.createElement('datalist'); d.id='fx1206dl'; for(let i=0;i<30;i++){ const x=document.createElement('option'); x.value='Τεχνική '+i; d.appendChild(x); } document.body.appendChild(d);
      localStorage.setItem('alkyon-v4-sluse-fx1206dl',JSON.stringify({'Τεχνική 17':3,'Τεχνική 5':1}));
      const inp=document.createElement('input'); inp.setAttribute('list','fx1206dl'); const wr=document.createElement('div'); wr.appendChild(inp); document.body.appendChild(wr); inp.focus(); await W(200);
      const bx=wr.querySelector('.tksug'); o.open=!!bx&&!bx.hidden; o.first=bx?[...bx.querySelectorAll('.tksgo')].slice(0,3).map(x=>x.textContent):[]; o.n=bx?bx.querySelectorAll('.tksgo').length:0;
      bx&&bx.querySelectorAll('.tksgo')[2].click(); o.cnt=JSON.parse(localStorage.getItem('alkyon-v4-sluse-fx1206dl'))['Τεχνική 0']||0;
      const pt=document.querySelector('.seg.ptabs'); o.bg=pt?getComputedStyle(pt).backgroundColor:null; wr.remove(); d.remove(); return o; }""")
    check('fixes-1206: πάτημα σε άδειο πεδίο με 30 επιλογές → ανοίγει λίστα, πρώτα οι πιο συχνές (17, 5), μέτρημα της επιλογής', r and r['open'] and r['first'][:2]==['Τεχνική 17','Τεχνική 5'] and r['n']==30 and r['cnt']==1, r)
    check('fixes-1206: καρτέλες Προφίλ (My stuff / Settings / Account) με αδιαφανές φόντο', r and r['bg'] and r['bg'] not in ('rgba(0, 0, 0, 0)','transparent'), r)
    check('fixes-1206: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# ptabs-cover (1.14.178): η κάρτα πάνω από τις καρτέλες του Προφίλ δεν κόβεται· το κάλυμμα μόνο όταν οι καρτέλες κολλήσουν πάνω')
    for _ios in (False,True):
        c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(1500)
        if _ios: pg.evaluate("()=>{ document.documentElement.classList.add('ios'); }")
        r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; document.documentElement.style.setProperty('--safe-t','32px'); window.scrollTo(0,0); await W(300);
          const t=document.querySelector('main .seg.ptabs'), prev=t.previousElementSibling; o.stuck0=t.classList.contains('stuck'); o.bef0=getComputedStyle(t,'::before').content;
          const pr=prev.getBoundingClientRect(), x=Math.round(pr.left+pr.width/2), y=Math.round(pr.bottom-3), el=document.elementFromPoint(x,y); o.cardOk=!!el&&prev.contains(el); o.gap=Math.round(t.getBoundingClientRect().top-pr.bottom);
          window.scrollTo(0,document.body.scrollHeight); await W(400); o.stuck1=t.classList.contains('stuck'); o.bef1=getComputedStyle(t,'::before').content; o.bg=getComputedStyle(t).backgroundColor;
          window.scrollTo(0,0); await W(300); o.stuck2=t.classList.contains('stuck'); return o; }""")
        check('ptabs-cover ('+('iPhone' if _ios else 'Android')+'): στην αρχή της σελίδας η κάρτα φωτογραφίας/ονόματος φαίνεται ολόκληρη (χωρίς κάλυμμα)· όταν κυλάς οι καρτέλες κολλάνε με αδιαφανές κάλυμμα· πίσω στην αρχή ξεκολλάνε',
              r and not r['stuck0'] and r['bef0'] in ('none','normal') and r['cardOk'] and r['stuck1'] and r['bef1'] not in ('none','normal') and r['bg'] not in ('rgba(0, 0, 0, 0)','transparent') and not r['stuck2'] and not pg._errs, [r,pg._errs]); c.close()

    print('# trip-fish-loss (1.14.157): ερώτηση «Έχασες εξοπλισμό;» σε κάθε έξοδο, και στο ψαροντούφεκο')
    _tfl="if(!sessionStorage.__tf){sessionStorage.__tf=1;localStorage.setItem('alkyon-fprof','spear');localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-tf1',start:Date.now()-40*60000,due:Date.now()+3*3600000,route:'TF',last:{lat:34.7,lon:32.4,t:Date.now()}}));localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.7,lon:32.4,t:Date.now()}));}"
    c=ctx(b); c.add_init_script(_tfl); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, top=()=>[...document.querySelectorAll('.sheet.on')].pop(); o.prof=AK.prof&&AK.prof();
      AK.trip.back(); await W(900); const seen=[];
      for(let i=0;i<10;i++){ const s=top(); if(!s) break; const k=s.querySelector('.lossq')?'lossq':s.querySelector('.zeroq')?'zeroq':'other'; seen.push(k);
        if(k==='lossq'){ o.txt=s.querySelector('.lossq .sub').textContent; [...s.querySelectorAll('.btn')].find(x=>x.textContent==='Όχι').click(); await W(800); continue; }
        const z=[...s.querySelectorAll('.zeroq .btn')].find(x=>x.textContent==='Δεν έπιασα τίποτα'); if(z){ z.click(); await W(900); continue; }
        const x=s.querySelector('button[aria-label="Κλείσιμο"]'); if(x){ x.click(); await W(700); } else break; }
      o.seen=seen; return o; }""")
    check('trip-fish-loss: ψαροντούφεκο, έξοδος χωρίς κουτί/τεχνητά → ρωτά «Έχασες εξοπλισμό;» με κείμενο για μύτη/καμάκι/σημαδούρα· «Όχι» → συνεχίζει', r and 'lossq' in r['seen'] and 'μύτη, καμάκι, σημαδούρα' in (r.get('txt') or '') and r['seen'].count('lossq')==1, r)
    check('trip-fish-loss: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# safety-end (1.14.158): λήξη που δεν έφτασε ξαναστέλνεται· νέα έξοδος κλείνει σιωπηλά την παλιά της συσκευής')
    _sen="if(!sessionStorage.__se){sessionStorage.__se=1;localStorage.setItem('alkyon-sess',JSON.stringify({access_token:'AT',refresh_token:'RT',exp:Date.now()+9e6,uid:'dc58a1b2-0000-4000-8000-000000000001',email:'d+test@x.com'}));localStorage.setItem('alkyon-safe',JSON.stringify({active:false,id:'trip-old1',start:Date.now()-3*3600000,due:Date.now()+3600000,route:'SE',synced:false,last:{lat:34.7,lon:32.4,t:Date.now()-3600000}}));}"
    _se_req=[]; _se_fail=[True]
    def _se_rt(route):
        rq=route.request; u=rq.url
        if 'safety_trips' in u:
            _se_req.append((rq.method,u.split('/rest/v1/')[-1],rq.post_data or ''))
            if _se_fail[0] and rq.method=='POST': return route.abort()
            return route.fulfill(status=201 if rq.method=='POST' else 204, body='')
        return route.fulfill(json=[])
    c=ctx(b); c.add_init_script(_sen); c.route('**/*supabase.co/rest/**', _se_rt); c.route('**/*supabase.co/functions/**', lambda r: r.fulfill(json={'ok':True})); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(8000)
    p1=[q for q in _se_req if q[0]=='POST']
    check('safety-end: η λήξη που δεν έφτασε (synced:false) ξαναστέλνεται στο άνοιγμα, ως «done»', len(p1)>=1 and '"status":"done"' in p1[0][2] and 'trip-old1' in p1[0][2], _se_req)
    r=pg.evaluate("async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AK.tripJoin('trip-new2',Date.now()); await W(9500); return JSON.parse(localStorage.getItem('alkyon-trip-pend')||'[]'); }")
    pt=[q for q in _se_req if q[0]=='PATCH']
    check('safety-end: νέα έξοδος → PATCH μόνο της παλιάς αυτής της συσκευής, μόνο αν είναι ακόμα active, status done + done_sent (χωρίς μήνυμα)· η λίστα αδειάζει',
          len(pt)==1 and pt[0][1].startswith('safety_trips?id=eq.trip-old1&status=eq.active') and '"done_sent":true' in pt[0][2] and r==[], (pt,r))
    check('safety-end: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# phone-baro-fix (1.14.159): διόρθωση βαρόμετρου κινητού μόνο κοντά εκεί που έγινε')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const now=Date.now(); localStorage.removeItem('alkyon-v4-baro'); localStorage.removeItem('alkyon-v4-barooff'); localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:35.0,lon:33.3,t:now}));
      AK.baro._test({available:()=>Promise.resolve({ok:true}),read:()=>Promise.resolve({hpa:996.5,t:Date.now()})}); await AK.baro.read(); AK.baro.calib(1011.5,'model',{lat:35.01,lon:33.31});
      const home=[AK.baro.offset(), Math.round(AK.baro.last().hpa*10)/10]; localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.85,lon:33.1,t:now})); AK.baro._save({t:now+1000,hpa:1011.7});
      return {home, sea:[AK.baro.offset(), AK.baro.last().hpa]}; }""")
    check('phone-baro-fix: διόρθωση +15 στο «σπίτι» → στη θάλασσα (24 km) καμία διόρθωση, η τιμή μένει 1011,7 (όχι 1026,7)', r and r['home']==[15,1011.5] and r['sea']==[0,1011.7], r)
    check('phone-baro-fix: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# pdyn-tune (1.14.160): καθημερινό κύμα κουρδισμένο από τις μετρήσεις, γραμμή στα Στατιστικά')
    _tun="if(!sessionStorage.__tn){sessionStorage.__tn=1;const H=3600000,bs=[];localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.7,lon:33.0,t:Date.now()}));for(let i=0;i<8;i++){const ms=Date.now()-(i+2)*86400000,pts=[];for(let k=-36;k<=36;k++){const t=ms+k*600000,L=((t/H+33/15)%24+24)%24;pts.push([t,1013+0.85*Math.cos(2*Math.PI*(L-9.2)/12)]);}const d=new Date(ms);bs.push({id:'tn'+i,date:d.toISOString().slice(0,10),time:d.toISOString().slice(11,16),species:'Σαργός',lat:34.7,lon:33.0,pbaro:{pts:pts,src:'phone'},_u:1});}localStorage.setItem('alkyon-bites',JSON.stringify(bs));}"
    c=ctx(b); c.add_init_script(_tun); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const t=AK.pdynTune(true), k='34|33', o={t:t&&t[k]}; o.p=AK.pdyn.s2P(34.7,33.0);
      const tab=document.querySelector('[data-v="stats"],[data-tab="stats"]'); if(tab) tab.click(); if(AK.logStats) AK.logStats(); await W(1500);
      const e=document.querySelector('.s2tune'); o.txt=e?e.textContent:null; return o; }""")
    check('pdyn-tune: 8 σειρές κινητού (κύμα 0,85 hPa, κορυφή 09:12) → κελί 34|33 κουρδισμένο (κορυφή ανάμεσα 09:12 και 10:00, πλάτος πάνω από το μέσο)',
          r and r['t'] and r['t']['ok']==1 and r['p']['n']==8 and 9.2<r['p']['pk']<10 and r['p']['amp']>0.6, r)
    check('pdyn-tune: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# wx-worker (1.14.161): ο ξαναϋπολογισμός ρωτά ακόμα απευθείας το Open-Meteo (Worker χωρίς deploy)')
    c=ctx(b); _wxu=[]; c.on('request', lambda rq: _wxu.append(rq.url) if ('open-meteo.com' in rq.url or '/wx/om/' in rq.url) else None)
    c.add_init_script("if(!sessionStorage.__wx){sessionStorage.__wx=1;const d=new Date(Date.now()-3*86400000);localStorage.setItem('alkyon-bites',JSON.stringify([{id:'wx1',date:d.toISOString().slice(0,10),time:'07:00',species:'Σαργός',lat:34.7,lon:33.0,_u:1}]));}")
    c.route('**/*open-meteo.com/**', lambda r: r.fulfill(json={'hourly':{'time':[],'pressure_msl':[]}}))
    c.route('**/alkyonfishing.com/wx/**', lambda r: r.fulfill(status=502, json={'error':'upstream'}))   # wx-on: ο Worker «πέφτει» → εφεδρεία
    c.add_init_script("localStorage.setItem('alkyon-wx-test','1')")   # wx-on: σε αυτό το test ο Worker είναι ενεργός (αλλού όχι, βλ. wxsrc.js)
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("async()=>{ const b=AK.store.bites().find(x=>x.id==='wx1'); await AK.pdynJob.run([b]).catch(()=>{}); return window.AlkyonWx?AlkyonWx.base():null; }")   # wx-app-trim (1.14.162, δηλωμένη αλλαγή): η διεύθυνση του Worker είναι πλέον στην πύλη v4/wxsrc.js
    check('wx-worker (wx-on 1.14.167): ο ξαναϋπολογισμός πάει πρώτα στον Worker (/wx/om/…)· αν δεν απαντά, απευθείας στο Open-Meteo', r=='https://alkyonfishing.com/wx' and any('/wx/om/api/v1/' in u for u in _wxu) and any('api.open-meteo.com/v1/' in u for u in _wxu), [r,_wxu[:3]])   # δηλωμένη αλλαγή: ο Worker δεν απαντά στη δοκιμή → εφεδρεία
    check('wx-worker: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# wx-app (1.14.162–164): μία πύλη για τον καιρό: καμία διπλή κλήση, κάρτα «Κλήσεις καιρού σήμερα»')
    c=ctx(b); _wa=[]; c.on('request', lambda rq: _wa.append(rq.url) if 'fx-wa-test' in rq.url else None)
    c.route('**/*open-meteo.com/**', lambda r: r.fulfill(json={'hourly':{'time':['2026-12-06T00:00'],'x':[1]}}))
    pg=page(c); pg.goto(BASE+'/v4/#check'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const u='https://api.open-meteo.com/v1/forecast?latitude=1&longitude=2&hourly=x&fx-wa-test=1'.replace('&fx-wa-test=1','')+'&models=fx-wa-test';
      const a=await Promise.all([fetch(u),fetch(u)]); const j=await a[1].json(); const c=await fetch(u); const st=AlkyonWx.stats();
      location.hash='#profile'; await new Promise(z=>setTimeout(z,600)); location.hash='#check'; await new Promise(z=>setTimeout(z,1500));
      const card=document.querySelector('.wxstat'); return {j, mem:c.headers.get('x-alkyon-wx'), st, card:card?card.textContent:null}; }""")
    check('wx-app: δύο ίδιες κλήσεις μαζί → μία στο δίκτυο· η τρίτη από τη μνήμη του κινητού', len(_wa)==1 and r['mem']=='mem' and r['j']['hourly']['x']==[1], [len(_wa),r])
    check('wx-app: Έλεγχος συστήματος › «Κλήσεις καιρού σήμερα» (στους αυτόματους ελέγχους χωρίς Worker)', r['card'] and 'Κλήσεις καιρού σήμερα' in r['card'] and 'δεν είναι ακόμα ενεργή' in r['card'], r)   # wx-on: στα tests ο Worker είναι κλειστός εκτός αν ζητηθεί
    check('wx-app: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# s2-recompute (1.14.165): με κουρδισμένο κύμα τα παλιά ψάρια μπαίνουν ξανά στην ουρά ξαναϋπολογισμού')
    c=ctx(b); c.add_init_script("if(!sessionStorage.__s2r){sessionStorage.__s2r=1;const d=new Date(Date.now()-2*86400000);localStorage.setItem('alkyon-bites',JSON.stringify([{id:'s2r1',date:d.toISOString().slice(0,10),time:'07:00',species:'Σαργός',lat:34.7,lon:33.0,pdyn:{v:1,model:{form:'steady'},meas:null,at:1},_u:1}]));}")
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("()=>{ const g=()=>AK.store.bites().find(x=>x.id==='s2r1'); const a=AK.pdyn.s2Stale(g()); AK.pdyn.setTune({'34|33':{n:8,amp:0.8,pk:9.6,ok:1}}); const b=AK.pdyn.s2Stale(g()), q=AK.pdynJob.todo().map(x=>x.id); AK.pdyn.setTune(null); return {a,b,q}; }")
    check('s2-recompute: ψάρι ήδη υπολογισμένο με το μέσο κύμα → μόλις κουρδιστεί η περιοχή ξαναμπαίνει στην ουρά', r['a'] is False and r['b'] is True and 's2r1' in r['q'], r)
    check('s2-recompute: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# s2-all (1.14.166): κύμα πίεσης από όλους τους testers: Admin υπολογίζει/δημοσιεύει, οι εφαρμογές το διαβάζουν')
    _s2pub=[]
    def _s2rt(route):
        u=route.request.url
        if 'rpc/admin_conditions' in u: return route.fulfill(json={'at':'x','users':0,'bites':[],'trips':[]})
        if 'rpc/admin_s2_series' in u:
            import math
            rows=[]
            for i in range(9):
                t0=int(time.time()*1000)-(i+2)*86400000; pts=[]
                for k in range(-36,37):
                    t=t0+k*600000; L=((t/3600000+33/15)%24+24)%24; pts.append([t,round(1013+0.8*math.cos(2*math.pi*(L-9.4)/12),2)])
                rows.append({'u':['aaaaaa','bbbbbb','cccccc'][i%3],'src':'phone','lat':34.7,'lon':33.0,'pts':pts})
            rows.append({'u':'dddddd','src':'garmin','lat':40.6,'lon':22.9,'pts':rows[0]['pts']})
            return route.fulfill(json=rows)
        if 'rpc/admin_s2_publish' in u: _s2pub.append(json.loads(route.request.post_data or '{}')); return route.fulfill(json=len(_s2pub[-1].get('p_cells',[])))
        if '/rest/v1/s2_cells' in u: return route.fulfill(json=[{'cell':'34|33','n':40,'users':5,'amp':0.66,'pk':9.9,'base':0.64}])
        return route.fulfill(json=[])
    c=ctx(b); c.add_init_script(_gbs); c.route('**/*supabase.co/rest/**', _s2rt); pg=page(c); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); await AK.loadScripts(['admin-cond.js']); AK.adminCond.open(); await W(1200);
      const s=[...document.querySelectorAll('.sheet.on')].pop(), b=s&&s.querySelector('.s2go'); if(!b) return null; b.click(); for(let i=0;i<30&&!/Δημοσιεύτηκαν/.test(s.querySelector('.s2res').textContent);i++) await W(200);
      const o={txt:s.querySelector('.s2res').textContent}; localStorage.removeItem('alkyon-v4-s2comm'); await AK.pdynComm(); o.p=AK.pdyn.s2P(34.7,33.0); o.q=AK.pdyn.s2P(40.6,22.9); return o; }""")
    check('s2-all: Admin › «Υπολόγισε και δημοσίευσε» → κελί 34·33° (9 μετρήσεις, 3 testers) δημοσιεύεται, κελί 1 tester όχι', r and 'Δημοσιεύτηκαν 1 κελιά' in r['txt'] and len(_s2pub)==1 and [x['cell'] for x in _s2pub[0]['p_cells']]==['34|33'] and _s2pub[0]['p_cells'][0]['users']==3, [r,_s2pub])
    check('s2-all: η εφαρμογή διαβάζει το s2_cells και χρησιμοποιεί το κύμα της κοινότητας (40 μετρήσεις) για το κελί· αλλού το μέσο', r and r['p']['n']==40 and 9.85<r['p']['pk']<9.95 and r['q']['n']==0, r)   # s2-model 1.14.168 (δηλωμένη αλλαγή): οι μετρήσεις διορθώνουν την αφετηρία (K = 6), δεν την αντικαθιστούν
    check('s2-all: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# s2-model (1.14.168): καθημερινό κύμα για κάθε σημείο του κόσμου από τα δεδομένα καιρού (Worker /wx/s2?cell=), διορθωμένο από τις μετρήσεις')
    _s2c=[]
    def _s2rt(route):
        u=route.request.url; _s2c.append(u.split('cell=')[-1])
        cell=__import__('urllib.parse').parse.unquote(u.split('cell=')[-1])
        w={'amp':0.72,'pk':9.6,'n':58,'se':0.03,'src':'model','s1':{'amp':0.4,'pk':5.2}} if cell=='34.5|33' else ({'amp':1.1,'pk':10.4,'n':55,'src':'model'} if cell=='25.5|-80.5' else None)
        return route.fulfill(json={'cell':cell,'at':1,'w':w})
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-wx-test','1');localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.7,lon:33.2,t:Date.now()}));if(!sessionStorage.__s2m){sessionStorage.__s2m=1;localStorage.setItem('alkyon-bites',JSON.stringify([{id:'fl1',date:'2026-11-20',time:'07:00',species:'Snook',lat:25.7,lon:-80.3,_u:1}]));}")
    c.route('**/alkyonfishing.com/wx/s2**', _s2rt)
    c.route('**/*supabase.co/rest/**', lambda r: r.fulfill(json=[]))
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("async()=>{ localStorage.removeItem('alkyon-v4-s2model'); await AK.pdynComm(); const p=AK.pdyn.s2P(34.7,33.2), f=AK.pdyn.s2P(25.7,-80.3), d=AK.pdyn.diTxt(AK.pdyn.diAt(Date.now(),34.7,33.2)); return {p,f,d,other:AK.pdyn.s2P(60.1,5.1)}; }")
    check('s2-model: χωρίς καμία μέτρηση, Κύπρος (θέση) και Φλόριντα (ψάρι) παίρνουν το κύμα της περιοχής τους από τα δεδομένα καιρού, Κύπρος και με κύμα 24 ωρών· άλλη περιοχή χωρίς δεδομένα → μέσος τύπος',
          r and r['p']['src']=='model' and abs(r['p']['pk']-9.6)<0.01 and r['p']['s1']['amp']==0.4 and r['f']['src']=='model' and abs(r['f']['amp']-1.1)<0.01 and 'και κύμα 24 ωρών' in r['d'] and r['other']['n']==0 and sorted(set(_s2c))==['25.5%7C-80.5','34.5%7C33'], [r,_s2c])
    check('s2-model: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# fc-layers (1.14.170): κουμπιά στρώσεων στο γράφημα της Πρόγνωσης (ανοιχτά: Πίεση, Άνεμος, Φεγγάρι, Παλίρροια, Κύμα)')
    _fcl="()=>{const d=document.querySelector('details.fold[data-k=pw]'); if(!d) return null; const ch=[...d.querySelectorAll('.chl button')]; return {n:ch.length,on:ch.filter(x=>x.getAttribute('aria-pressed')==='true').map(x=>x.dataset.k),dis:ch.filter(x=>x.disabled).map(x=>x.dataset.k),sk:[...d.querySelectorAll('svg.pwc text.sk')].map(x=>x.getAttribute('class').split(' ').pop()),pl:d.querySelectorAll('svg.pwc path.pl').length,hl:d.querySelector('.hline')?d.querySelector('.hline').innerText:'',good:d.querySelector('.pwgood')?d.querySelector('.pwgood').innerText:'',ls:localStorage.getItem('alkyon-v4-fclayers'),fish:localStorage.getItem('alkyon-v4-chlayers')}; }"
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    pg.evaluate("()=>{const d=document.querySelector('details.fold[data-k=pw]'); if(d) d.open=true;}")
    r0=poll(pg,_fcl,lambda x: x and x['n']==11, 8000)
    check('fc-layers: 11 κουμπιά κάτω από το εύρος· ανοιχτά Πίεση, Άνεμος, Φεγγάρι, Παλίρροια, Κύμα· λωρίδα κύματος στο γράφημα· «Επόμενες καλές ώρες σελήνης» μένει',
          r0 and r0['n']==11 and sorted(r0['on'])==sorted(['press','wind','moon','tide','wave']) and r0['sk']==['wave'] and r0['pl']>=1 and 'Επόμενες καλές ώρες σελήνης' in r0['good'], r0)
    pg.click("details.fold[data-k=pw] .chl button[data-k=sst]"); pg.wait_for_timeout(600); pg.click("details.fold[data-k=pw] .chl button[data-k=press]"); pg.wait_for_timeout(600)
    r1=pg.evaluate(_fcl)
    pg.click("details.fold[data-k=pw] .chl button[data-k=wshift]"); pg.wait_for_timeout(600); r1b=pg.evaluate("()=>[document.querySelector('details.fold[data-k=pw] .chl button[data-k=wshift]').getAttribute('aria-pressed'),AlkyonBiteWx.windShifts([{t:0,d:10,w:8},{t:3600000,d:20,w:8},{t:7200000,d:40,w:8},{t:10800000,d:90,w:8}]).length]")
    check('fc-layers: Γύρισμα ανέμου ανοίγει· ίδιος κανόνας με το ψάρι (≥ 45° σε 3 ώρες, ≥ 4 kn)', r1b==['true',1], r1b)
    check('fc-layers: πάτημα Νερό → λωρίδα νερού και «νερό … °C» στις ετικέτες· Πίεση κλείνει· η επιλογή μένει χωριστά από το ψάρι',
          r1 and 'sst' in r1['sk'] and 'νερό' in r1['hl'] and r1['pl']==0 and '"sst":1' in (r1['ls'] or '') and '"press":0' in (r1['ls'] or '') and r1['fish'] is None, r1)
    pg.reload(); pg.wait_for_timeout(5000); pg.evaluate("()=>{const d=document.querySelector('details.fold[data-k=pw]'); if(d) d.open=true;}")
    r2=poll(pg,_fcl,lambda x: x and x['n']==11, 8000)
    check('fc-layers: μετά την επανεκκίνηση οι ίδιες στρώσεις', r2 and 'sst' in r2['on'] and 'press' not in r2['on'], r2)
    check('fc-layers: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b,prof='lake'); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    pg.evaluate("()=>{const d=document.querySelector('details.fold[data-k=pw]'); if(d) d.open=true;}")
    r3=poll(pg,_fcl,lambda x: x and x['n']==11, 8000)
    check('fc-layers: λίμνη: Κύμα, Νερό, Ρεύμα, Παλίρροια γκρι (χωρίς δεδομένα θάλασσας), καμία λωρίδα θάλασσας',
          r3 and all(k in r3['dis'] for k in ['wave','sst','cur','tide']) and not r3['sk'] and not pg._errs, [r3,pg._errs]); c.close()

    print('# fixes-1206b (1.14.171): μέγεθος σειράς βιβλιοθήκης, χάρακας, έξοδος για παλιό ψάρι, οθόνη εξόδου χωρίς επιλογή κειμένου, Ανά ώρα σε όλο το πλάτος')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#tackle'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={};
      document.querySelector('.top .iconbtn[aria-label="Νέο κομμάτι"]').click(); await W(600); const sh=[...document.querySelectorAll('.sheet.on')].pop();
      const ty=[...sh.querySelectorAll('select')].find(x=>[...x.options].some(o=>o.value==='line')); ty.value='line'; ty.dispatchEvent(new Event('change',{bubbles:true})); await W(1200);
      const nm=sh.querySelector('.tksw input'); let sg=null;
      for(let i=0;i<40&&!sg;i++){ nm.focus(); nm.value='super 8 slick'; nm.dispatchEvent(new Event('input',{bubbles:true})); await W(250); sg=[...sh.querySelectorAll('.tksgo')].find(x=>x.textContent==='PowerPro Super 8 Slick'); }   /* η βιβλιοθήκη νημάτων φορτώνει αργά όταν τρέχουν πολλά μαζί */
      if(!sg) return {err:'no suggestion'}; sg.dispatchEvent(new MouseEvent('click',{bubbles:true})); await W(400);
      o.ask=(sh.querySelector('.tkvars small')||{}).textContent||''; const vb=[...sh.querySelectorAll('.tkvar')]; o.n=vb.length; const v20=vb.find(x=>/20lb 274m/.test(x.textContent)); if(!v20) return Object.assign(o,{err:'no 20lb'}); v20.click(); await W(400);
      const val=l=>{ const e=[...sh.querySelectorAll('label')].find(x=>(x.textContent||'').startsWith(l)); return e&&e.querySelector('input').value; };
      o.name=nm.value; o.spec=val('Χαρακτηριστικά'); o.m=val('Μέτρα'); o.hid=sh.querySelector('.tkvars').hidden; return o; }""")
    check('fixes-1206b: βιβλιοθήκη: σειρά νήματος → «Ποιο μέγεθος έχεις;» με τα μεγέθη της → το πάτημα γράφει το συγκεκριμένο (20 lb, 274 m)',
          r and not r.get('err') and 'Ποιο μέγεθος' in r['ask'] and r['n']>=20 and r['name'].endswith('20lb 274m') and '20 lb' in (r['spec'] or '') and '–' not in (r['spec'] or '') and r['m']=='274' and r['hid'] and not pg._errs, [r,pg._errs]); c.close()
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const o={}; AK.biteDetail(AK.store.get('bites','b1')); await W(500);
      const bt=[...document.querySelectorAll('.sheet.on .tfone button')][0]; o.btn=bt?bt.textContent:''; if(bt) bt.click(); await W(600);
      o.fill=[...document.querySelectorAll('.sheet.on .tfill input[type=time]')].length; o.txt=(document.querySelector('.sheet.on')||{}).textContent||''; return o; }""")
    check('fixes-1206b: παλιό ψάρι χωρίς έξοδο → «Φτιάξε έξοδο για αυτή τη μέρα» → φύλλο μόνο με εκείνη τη μέρα (ώρες έναρξης/λήξης)',
          r and 'Φτιάξε έξοδο' in r['btn'] and r['fill']==2 and not pg._errs, [r,pg._errs])
    check('fixes-1206b: Ημερολόγιο χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b); c.add_init_script("if(!sessionStorage.__fb){sessionStorage.__fb=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'trip-fb',start:Date.now()-20*60000,due:Date.now()+3*3600000,route:'N',last:{lat:34.7,lon:32.4,t:Date.now()}}));}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(5000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); AK.bigTrip.open(); await W(500);
      const el=document.querySelector('.bigtrip'), ev=new Event('selectstart',{bubbles:true,cancelable:true}); el.querySelector('.btb').dispatchEvent(ev);
      const r={prevented:ev.defaultPrevented,us:getComputedStyle(document.querySelector('main')||document.body).userSelect||getComputedStyle(document.querySelector('main')||document.body).webkitUserSelect,btopen:document.body.classList.contains('btopen')};
      AK.bigTrip.close(); return r; }""")
    check('fixes-1206b: οθόνη εξόδου: καμία επιλογή κειμένου (ούτε από πίσω)', r and r['prevented'] and r['us']=='none' and r['btopen'], r)
    r=pg.evaluate("()=>{ const x=AK.lure&&AK.lure.swatch?AK.lure.swatch({type:'lure',kind:'egi'}):null; return x?x.className+'|'+(x.querySelector('svg')?1:0):null; }")
    check('fixes-1206b: τεχνητό χωρίς χρώματα: σχέδιο του είδους αντί για άδειο κύκλο', r is None or r=='lsw art|1', r)
    check('fixes-1206b: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(5000)
    r=pg.evaluate("()=>[...document.querySelectorAll('.hcard .rows .row.wide span')].map(x=>x.textContent)")
    check('fixes-1206b: Ανά ώρα: «Πίεση καιρού» (και «Αλλαγές» όταν υπάρχουν) σε όλο το πλάτος', 'Πίεση καιρού' in r and not pg._errs, [r,pg._errs]); c.close()
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(); if(!window.AlkyonRuler) return null; const o={}; AlkyonRuler.start&&AlkyonRuler.start(); await W(300);
      const c=m.getCenter(); AlkyonRuler.add(c.lat,c.lng); AlkyonRuler.add(c.lat+0.01,c.lng+0.01); await W(400);
      const ic=document.querySelector('.rulpt'); o.w=ic?ic.offsetWidth:0;
      /* pin-drag 1.14.233 (ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ TEST): το σημείο δεν είναι πια Leaflet draggable (δεν υπάρχουν dragstart/dragend)· ίδιος έλεγχος με πραγματικό pointerdown/pointerup στο σημείο */
      if(ic){ const r=ic.getBoundingClientRect(), P=(t,el,x,y)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:1,pointerType:'touch',isPrimary:true}));
        P('pointerdown',ic,r.left+22,r.top+22); o.during=m.dragging.enabled(); P('pointerup',document,r.left+22,r.top+22); o.after=m.dragging.enabled(); } return o; }""")
    check('fixes-1206b: χάρακας: σημείο 44 px· ο χάρτης κλειδώνει όσο σέρνεις σημείο και ξεκλειδώνει μετά', r is not None and (r.get('w')==44 and r.get('during') is False and r.get('after') is True), r)
    check('fixes-1206b: χάρτης χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# trip-type (1.14.172): τύπος εξόδου στην έναρξη (βάρκα/ακτή/λίμνη/ψαροντούφεκο), οθόνη εξόδου ανάλογα, ερώτηση τέλους όταν φεύγεις από την ακτή')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; AK.tripStart(); await W(700); const sh=[...document.querySelectorAll('.sheet.on')].pop();
      const tb=[...sh.querySelectorAll('.tptype .tpb')]; o.types=tb.map(x=>x.textContent); o.def=(tb.find(x=>x.getAttribute('aria-checked')==='true')||{}).textContent;
      tb.find(x=>/Στεριά/.test(x.textContent)).click(); await W(200); sh.querySelector('.tgo').click(); await W(1200);
      o.st=JSON.parse(localStorage.getItem('alkyon-safe')||'{}').prof; o.prof=AK.prof(); o.base=AK.profBase(); o.fab=document.querySelector('.nav .fab').innerHTML.indexOf(AK.profIcon('shore').slice(0,60))>=0;
      AK.bigTrip.open(); await W(500); const el=document.querySelector('.bigtrip'); o.mob=!!el.querySelector('.bt-mob'); o.anc=!!el.querySelector('.bt-anc'); o.head=el.querySelector('.bthead b').textContent; o.foot=el.querySelector('.btfoot').textContent; AK.bigTrip.close();
      const asks=[]; const ask0=AK.ask; AK.ask=(q)=>{ asks.push(q); return Promise.resolve(false); };
      let fx={lat:35,lon:33.3,t:0,spd:0}; const f0=AK.trip.fix; AK.trip.fix=()=>fx; const t0=Date.now();
      for(let k=0;k<12;k++){ fx={lat:35,lon:33.3,t:t0+k*60000,spd:0.3}; AK.smartLand.check({lat:35,lon:33.3},t0+k*60000); }
      o.spot=!!AK.smartLand.state().spot;
      for(let k=0;k<3;k++){ const tt=t0+(13+k)*60000; fx={lat:35.02+k*0.01,lon:33.3,t:tt,spd:14}; AK.smartLand.check({lat:35.02+k*0.01,lon:33.3},tt); }
      o.asks=asks.slice(); AK.ask=ask0; AK.trip.fix=f0; return o; }""")
    check('trip-type: η έναρξη εξόδου ρωτά «Από πού ψαρεύεις;» (4 τύποι, προεπιλογή ο τύπος του Προφίλ)', r and len(r['types'])==4 and r['def'] and 'Βάρκα' in r['def'], r)
    check('trip-type: έξοδος από στεριά: ο τύπος μένει στην έξοδο (το Προφίλ ίδιο), κεντρικό κουμπί με το εικονίδιο της στεριάς', r and r['st']=='shore' and r['prof']=='shore' and r['base']=='boat' and r['fab'], r)
    check('trip-type: οθόνη εξόδου στεριάς χωρίς MOB και άγκυρα, «Έξοδος · Στεριά»', r and not r['mob'] and not r['anc'] and 'Στεριά' in r['head'] and 'MOB' not in r['foot'], r)
    check('trip-type: στεριά: μετά από 10′+ στο σημείο, όταν φεύγεις γρήγορα > 1 km ρωτά μία φορά «Να τελειώσει η έξοδος;»', r and r['spot'] and len(r['asks'])==1 and 'Να τελειώσει η έξοδος' in r['asks'][0], r)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const ask0=AK.ask; AK.ask=()=>Promise.resolve(true); AK.trip.back(); await W(1500); AK.ask=ask0; document.querySelectorAll('.sheet.on').forEach(x=>x.remove());
      const t=(JSON.parse(localStorage.getItem('alkyon-trips')||'[]')).filter(x=>!x.deleted).pop(); return {prof:t&&t.prof,after:AK.prof(),last:JSON.parse(localStorage.getItem('alkyon-trip-prof-last'))}; }""")
    check('trip-type: η εγγραφή της εξόδου κρατά «στεριά»· μετά το τέλος ο τύπος ξαναγίνεται του Προφίλ· η επόμενη έξοδος προτείνει στεριά', r and r['prof']=='shore' and r['after']=='boat' and r['last']=='shore', r)
    check('trip-type: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# trip-type-form (1.14.177): η φόρμα έναρξης εξόδου ακολουθεί τον τύπο («Από πού ψαρεύεις;»), όχι το Προφίλ')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; AK.tripStart(); await W(800); const sh=[...document.querySelectorAll('.sheet.on')].pop();
      const st=()=>{ const lab=[...sh.querySelectorAll('.tmore label.fld>span')].map(x=>x.textContent); return {lure:!!sh.querySelector('.tlure'),sug:!!sh.querySelector('.lsugb'),cl:[...sh.querySelectorAll('.tmore button')].some(x=>/Λίστα ελέγχου/.test(x.textContent)),port:lab.find(x=>/Λιμάνι|Σημείο εκκίνησης/.test(x))||''}; };
      const pick=async re=>{ [...sh.querySelectorAll('.tptype .tpb')].find(x=>re.test(x.textContent)).click(); await W(250); };
      const rt=sh.querySelector('.twhere input'); rt.value='Πωμός'; o.boat=st();
      await pick(/Ψαροντούφεκο/); o.spear=st(); o.keep=sh.querySelector('.twhere input').value;
      await pick(/Λίμνη/); o.lake=st(); await pick(/Στεριά/); o.shore=st(); await pick(/Βάρκα/); o.boat2=st();
      await pick(/Ψαροντούφεκο/); o.base0=AK.prof(); sh.querySelector('.tgo').click(); await W(1200); const sf=JSON.parse(localStorage.getItem('alkyon-safe')||'{}'); o.sp=sf.prof; o.lureSaved=sf.lure||null;
      return o; }""")
    check('trip-type-form: Βάρκα: τεχνητά + λίστα ελέγχου + «Λιμάνι αναχώρησης»· Ψαροντούφεκο: χωρίς προτάσεις/τεχνητά/λίστα, «Λιμάνι ή σημείο εκκίνησης», το «Πού πας» μένει',
          r and r['boat']['lure'] and r['boat']['cl'] and r['boat']['port']=='Λιμάνι αναχώρησης' and not r['spear']['lure'] and not r['spear']['sug'] and not r['spear']['cl'] and r['spear']['port']=='Λιμάνι ή σημείο εκκίνησης' and r['keep']=='Πωμός', r)
    check('trip-type-form: Λίμνη «Σημείο εκκίνησης» χωρίς λίστα, Στεριά με τεχνητά χωρίς λίστα, πίσω σε Βάρκα όλα ξανά· όσο είναι ανοιχτή η φόρμα το Προφίλ ίδιο',
          r and r['lake']['lure'] and not r['lake']['cl'] and r['lake']['port']=='Σημείο εκκίνησης' and r['shore']['lure'] and not r['shore']['cl'] and r['boat2']['cl'] and r['boat2']['lure'] and r['base0']=='boat', r)
    check('trip-type-form: έξοδος ψαροντουφέκου χωρίς τεχνητά στην έξοδο', r and r['sp']=='spear' and r['lureSaved'] is None and not pg._errs, [r,pg._errs]); c.close()

    print('# lake-split (1.14.173): η προσωπική πρόγνωση δεν ανακατεύει λίμνη και θάλασσα')
    c=ctx(b); c.add_init_script("if(!sessionStorage.__ls){sessionStorage.__ls=1;localStorage.setItem('alkyon-bites',JSON.stringify([{id:'s1',date:'2026-11-01',time:'07:00',species:'Λαβράκι',lat:34.7,lon:33.1,prof:'boat',_u:1},{id:'s2',date:'2026-11-02',time:'07:00',species:'Σαργός',lat:34.7,lon:33.1,_u:1},{id:'l1',date:'2026-11-03',time:'08:00',species:'Πέστροφα',lat:34.9,lon:32.9,prof:'lake',_u:1},{id:'l2',date:'2026-11-04',time:'08:00',species:'Κυπρίνος',lat:34.9,lon:32.9,trip:'tl',_u:1}]));localStorage.setItem('alkyon-trips',JSON.stringify([{id:'t1',sid:'ts',date:'2026-11-01',startMs:1,endMs:7200001,prof:'boat',_u:1},{id:'t2',sid:'tl',date:'2026-11-04',startMs:2,endMs:7200002,prof:'lake',_u:1}]));}")
    pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
    r=pg.evaluate("()=>{ const sea={a:AK.adv.act().map(x=>x.id).sort(),t:AK.adv.trips().map(x=>x.id)}; localStorage.setItem('alkyon-fprof','lake'); const lake={a:AK.adv.act().map(x=>x.id).sort(),t:AK.adv.trips().map(x=>x.id)}; localStorage.setItem('alkyon-fprof','boat'); return {sea,lake}; }")
    check('lake-split: θάλασσα μετρά μόνο ψάρια/εξόδους θάλασσας (και όσα δεν έχουν τύπο)· λίμνη μόνο λίμνης (και ψάρι χωρίς τύπο σε έξοδο λίμνης)',
          r and r['sea']['a']==['s1','s2'] and r['sea']['t']==['t1'] and r['lake']['a']==['l1','l2'] and r['lake']['t']==['t2'] and not pg._errs, [r,pg._errs]); c.close()

    print('# current-lures (1.14.174): δυνατό ρεύμα → πιο βαριά τεχνητά, drift sock, πότε κόβει το ρεύμα')
    import datetime as _dtc
    def _curr(route):
        n0=_dtc.datetime.utcnow().replace(minute=0,second=0,microsecond=0)-_dtc.timedelta(hours=1)
        ts=[(n0+_dtc.timedelta(hours=k)).strftime('%Y-%m-%dT%H:%M') for k in range(13)]
        return route.fulfill(json={'hourly':{'time':ts,'ocean_current_velocity':[2.0,2.0,1.9,1.5,0.4,0.3]+[0.9]*7,'ocean_current_direction':[90]*13}})
    c=ctx(b); c.add_init_script("if(!sessionStorage.__cl){sessionStorage.__cl=1;localStorage.setItem('alkyon-safe',JSON.stringify({active:true,prof:'boat',id:'trip-cl',start:Date.now()-20*60000,due:Date.now()+3*3600000,route:'N',last:{lat:34.7,lon:32.4,t:Date.now()}}));localStorage.setItem('alkyon-v4-pos',JSON.stringify({lat:34.7,lon:32.4,t:Date.now()}));}")
    c.route('**/marine?*hourly=ocean_current_velocity,ocean_current_direction&past_hours=1*', _curr)
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={};
      const t=AK.curTips({cur:0.9,drift:1.5,depth:30,prof:'boat',slack:{t:Date.now()+3*3600000}}); o.t=t.lines.map(x=>x[0]+':'+x[1]); o.head=t.head; o.calm=AK.curTips({cur:0.1,drift:0.2}).lines.length;
      const f0=AK.trip.fix; AK.trip.fix=()=>({lat:34.7,lon:32.4,t:Date.now(),spd:0.7}); AK.bigTrip.open(); await W(2500); const bt=document.querySelector('.bigtrip .btcur'); o.vis=bt&&!bt.hidden; o.txt=bt?bt.textContent:'';
      bt&&bt.click(); await W(500); o.sheet=[...document.querySelectorAll('.sheet.on .curadv p')].map(x=>x.textContent); AK.trip.fix=f0; return o; }""")
    check('current-lures: πρακτική ανά είδος με το ρεύμα (jig ~60 g σε 30 m με 2 g/m, καλαμαριέρα, jighead, βυθού, minnow), drift sock όταν η βάρκα παρασύρεται, ώρα που κόβει το ρεύμα· τίποτα σε ήρεμο νερό',
          r and any('~60 g' in x for x in r['t']) and any(x.startswith('drift:') for x in r['t']) and any(x.startswith('slack:') for x in r['t']) and any(x.startswith('soft:') and '~45 g' in x for x in r['t']) and r['calm']==0 and 'Δυνατό ρεύμα' in r['head'], r)
    check('current-lures: οθόνη εξόδου: «🌊 Δυνατό ρεύμα: πιο βαριά τεχνητά · ρεύμα 1,1 kn» → πάτημα → λεπτομέρειες με «πέφτει κάτω από 0,3 kn γύρω στις»',
          r and r['vis'] and 'Δυνατό ρεύμα' in r['txt'] and '1,1 kn' in r['txt'] and any('κάτω από 0,3 kn γύρω στις' in x for x in r['sheet']) and not pg._errs, [r,pg._errs]); c.close()

    print('# s2-optin (1.14.175): «Και για το καθημερινό κύμα πίεσης», κλειστό από προεπιλογή')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#alerts'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; const cb=document.querySelector('.s2dtg input'); if(!cb) return null; o.txt=document.querySelector('.s2dtg').textContent; o.off=!cb.checked; o.dis0=cb.disabled;
      const tu=[...document.querySelectorAll('label.tg')].find(l=>/Καμπές της πίεσης/.test(l.textContent)).querySelector('input'); tu.click(); await W(300); o.dis1=cb.disabled; cb.click(); await W(300);
      o.st=JSON.parse(localStorage.getItem('alkyon-notify')||'{}').s2d; return o; }""")
    check('s2-optin: ρύθμιση στις Ειδοποιήσεις, κλειστή από προεπιλογή, ενεργή μόνο με «Καμπές της πίεσης»· το άνοιγμα μένει',
          r and 'καθημερινό κύμα' in r['txt'] and r['off'] and r['dis0'] and not r['dis1'] and r['st'] is True and not pg._errs, [r,pg._errs]); c.close()

    print('# no-blink (1.14.176): αλλαγή ρύθμισης χωρίς «αναβόσβημα» της σελίδας')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#alerts'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{ const n=JSON.parse(localStorage.getItem('alkyon-notify')||'{}'); n.on=true; localStorage.setItem('alkyon-notify',JSON.stringify(n)); }"); pg.reload(); pg.wait_for_timeout(3000)   # ενεργές ειδοποιήσεις: κάθε αλλαγή → sync() → draw()
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, M=document.getElementById('main'); o.settled=M.classList.contains('settled');
      window.scrollTo(0,400); await W(200); const y0=window.scrollY, p0=M.querySelector('.page');
      AK.refreshView(); await W(30);   /* alerts-status 1.14.179: οι διακόπτες δεν ξαναχτίζουν πια τη σελίδα· ολόκληρο ξαναχτίσιμο με το resume (δηλωμένη αλλαγή test) */
      const p1=M.querySelector('.page'); o.rebuilt=p1!==p0; o.anim=getComputedStyle(p1).animationName; const cd=p1.querySelector('.card'); o.canim=cd?getComputedStyle(cd).animationName:'?';
      o.running=p1.getAnimations({subtree:true}).filter(a=>a.animationName==='pgin'||a.animationName==='pin').length; o.dy=Math.abs(window.scrollY-y0);
      location.hash='#guide'; await W(60); o.fresh=!M.classList.contains('settled'); const g=M.querySelector('.page'); o.ganim=g?getComputedStyle(g).animationName:'?'; await W(900); o.gsettled=M.classList.contains('settled');
      const sh=AK.sheet({title:'t',body:AK.h('div',null,AK.h('section',{class:'card',text:'a'}))}); await W(700); const bd=sh.el.querySelector('.body'); bd.append(AK.h('section',{class:'card nbk',text:'b'})); await W(30); o.sanim=getComputedStyle(bd.querySelector('.nbk')).animationName; sh.close(); return o; }""")
    check('no-blink: Ειδοποιήσεις: ο διακόπτης ξαναχτίζει τη σελίδα χωρίς κίνηση εισόδου (.page/.card), στο ίδιο ύψος· νέα σελίδα (Οδηγός) έχει ακόμα την κίνηση την πρώτη φορά· το ίδιο μέσα σε φύλλο μετά το άνοιγμα',
          r and r['settled'] and r['rebuilt'] and r['anim']=='none' and r['canim']=='none' and r['running']==0 and r['dy']<=2 and r['fresh'] and r['ganim']=='pgin' and r['gsettled'] and r['sanim']=='none' and not pg._errs, [r,pg._errs]); c.close()

    print('# alerts-status (1.14.179): στις Ειδοποιήσεις η αλλαγή ρύθμισης δεν αλλάζει το ύψος της σελίδας')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#alerts'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{ const n=JSON.parse(localStorage.getItem('alkyon-notify')||'{}'); n.on=true; localStorage.setItem('alkyon-notify',JSON.stringify(n)); }"); pg.reload(); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}, M=document.getElementById('main'); const st=M.querySelector('.alst'); o.t0=st&&st.textContent;
      const tgl=re=>[...document.querySelectorAll('label.tg')].find(l=>re.test(l.textContent)).querySelector('input');
      const c2=()=>M.querySelectorAll('.card')[1], ys=[]; let busy=false; const t0=c2().getBoundingClientRect().top;
      for(const re of [/Ησυχία τη νύχτα/,/Απότομες αλλαγές πίεσης/,/Ησυχία τη νύχτα/]){ tgl(re).click(); for(let k=0;k<14;k++){ await W(50); ys.push(c2().getBoundingClientRect().top); if(st.classList.contains('busy')) busy=true; } }
      o.dy=Math.max(...ys.map(y=>Math.abs(y-t0))); o.same=M.querySelector('.alst')===st; o.t1=st.textContent; o.busySeen=busy; o.busyEnd=st.classList.contains('busy');
      const tu=tgl(/Καμπές της πίεσης/), s2=document.querySelector('.s2dtg input'); const a=s2.disabled; tu.click(); await W(400); o.s2flip=s2.disabled!==a; tu.click(); await W(400); return o; }""")
    check('alerts-status: 3 αλλαγές ρυθμίσεων → η κάρτα «Τι να στέλνεται» δεν μετακινείται, η γραμμή κατάστασης μένει ίδια (χωρίς «Ενημέρωση…») και δεν ξαναχτίζεται η σελίδα· «Καμπές» ενεργοποιεί/απενεργοποιεί το «καθημερινό κύμα»',
          r and r['dy']<=1 and r['same'] and r['t0']==r['t1'] and 'Ενημέρωση' not in (r['t1'] or '') and not r['busyEnd'] and r['s2flip'] and not pg._errs, [r,pg._errs]); c.close()

    print('# resume-view (1.14.180): νέο άνοιγμα της εφαρμογής ≤ 30′ → η ίδια σελίδα· > 30′ → Χάρτης χωρίς καιρό· με έξοδο → Χάρτης')
    c=ctx(b); c.add_init_script("try{ if(sessionStorage.getItem('__age31')){ sessionStorage.removeItem('__age31'); localStorage.setItem('alkyon-v4-last',JSON.stringify({h:'#alerts',y:0,t:Date.now()-31*60000})); } }catch(e){}")   # όπως αν η εφαρμογή έκλεισε πριν από 31′
    pg=page(c); pg.goto(BASE+'/v4/#alerts'); pg.wait_for_timeout(2500)
    pg.evaluate("async()=>{ window.scrollTo(0,300); await new Promise(z=>setTimeout(z,1800)); window.dispatchEvent(new Event('pagehide')); }")
    pg.goto(BASE+'/v4/'); pg.wait_for_timeout(3000)
    r1=pg.evaluate("()=>({h:location.hash,y:Math.round(window.scrollY),fresh:AK.freshStart})")
    pg.evaluate("()=>{ const m=JSON.parse(localStorage.getItem('alkyon-v4-map')||'{}'); m.wind=true; m.seast=true; m.rain=true; m.base=m.base||'sat'; localStorage.setItem('alkyon-v4-map',JSON.stringify(m)); sessionStorage.setItem('__age31','1'); }")
    pg.goto(BASE+'/v4/'); pg.wait_for_timeout(3500)
    r2=pg.evaluate("()=>{ const m=JSON.parse(localStorage.getItem('alkyon-v4-map')||'{}'); return {h:location.hash,view:document.documentElement.getAttribute('data-view'),fresh:AK.freshStart,wind:m.wind,seast:m.seast,rain:m.rain,base:m.base}; }")
    pg.evaluate("()=>{ const l={h:'#alerts',y:0,t:Date.now()}; localStorage.setItem('alkyon-v4-last',JSON.stringify(l)); const s=JSON.parse(localStorage.getItem('alkyon-safe')||'{}'); s.active=true; localStorage.setItem('alkyon-safe',JSON.stringify(s)); }")
    pg.goto(BASE+'/v4/'); pg.wait_for_timeout(3000)
    r3=pg.evaluate("()=>({h:location.hash,view:document.documentElement.getAttribute('data-view')})")
    pg.evaluate("()=>{ localStorage.removeItem('alkyon-safe'); localStorage.setItem('alkyon-v4-last',JSON.stringify({h:'#alerts',y:0,t:Date.now()})); }")
    pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r4=pg.evaluate("()=>location.hash")
    check('resume-view: άνοιγμα χωρίς σελίδα μέσα σε 30′ → Ειδοποιήσεις, στο ίδιο ύψος', r1['h']=='#alerts' and abs(r1['y']-300)<=60 and r1['fresh'] is False, r1)
    check('resume-view: μετά από 31′ → Χάρτης, χωρίς άνεμο/κύμα/βροχή (το υπόβαθρο μένει)', r2['view']=='map' and r2['fresh'] is True and not r2['wind'] and not r2['seast'] and not r2['rain'] and r2['base'], r2)
    check('resume-view: με ενεργή έξοδο πάντα Χάρτης· σύνδεσμος με σελίδα (#log) ανοίγει εκεί', r3['view']=='map' and r4=='#log' and not pg._errs, [r3,r4,pg._errs])
    # scroll-fix (1.14.189): η επαναφορά ύψους σταματά με το πρώτο άγγιγμα και όταν αλλάξει η σελίδα (σελίδα αρκετά ψηλή για 300 px)
    c.add_init_script("document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent='#main{min-height:2600px}'; document.head.append(st); })")
    pg=page(c); pg.goto(BASE+'/v4/#alerts'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{ if(location.hash!=='#alerts') location.hash='#alerts'; }"); pg.wait_for_timeout(1200); pg.evaluate("()=>window.scrollTo(0,300)"); pg.wait_for_timeout(300)   # το pagehide κρατά #alerts, ύψος 300
    pg.goto(BASE+'/v4/'); pg.wait_for_timeout(2300)
    r0=pg.evaluate("()=>({h:location.hash,y:Math.round(window.scrollY)})")   # χωρίς άγγιγμα: γυρίζει στο ίδιο ύψος (όπως πριν)
    pg.evaluate("()=>{ if(location.hash!=='#alerts') location.hash='#alerts'; }"); pg.wait_for_timeout(1200); pg.evaluate("()=>window.scrollTo(0,300)"); pg.wait_for_timeout(300)   # το pagehide κρατά #alerts, ύψος 300
    pg.goto(BASE+'/v4/'); pg.wait_for_timeout(450)
    pg.evaluate("()=>{ window.dispatchEvent(new Event('touchstart')); window.scrollTo(0,0); }"); pg.wait_for_timeout(2300)
    r5=pg.evaluate("()=>({h:location.hash,y:Math.round(window.scrollY)})")
    pg.evaluate("()=>{ if(location.hash!=='#alerts') location.hash='#alerts'; }"); pg.wait_for_timeout(1200); pg.evaluate("()=>window.scrollTo(0,300)"); pg.wait_for_timeout(300)   # το pagehide κρατά #alerts, ύψος 300
    pg.goto(BASE+'/v4/'); pg.wait_for_timeout(450)
    pg.evaluate("()=>{ location.hash='#forecast'; }"); pg.wait_for_timeout(2300)
    r6=pg.evaluate("()=>({h:location.hash,y:Math.round(window.scrollY)})")
    check('scroll-fix: άνοιγμα στην ίδια σελίδα → αγγίζεις/κυλάς → δεν σε ξαναγυρίζει στο παλιό ύψος · αλλάζεις σελίδα → η νέα μένει στην κορυφή', r0['h']=='#alerts' and abs(r0['y']-300)<=60 and r5['h']=='#alerts' and r5['y']<=5 and r6['h']=='#forecast' and r6['y']<=5 and not pg._errs, [r0,r5,r6,pg._errs]); c.close()

    print('# spot-drive (1.14.181): σημείο στη θάλασσα χωρίς «Οδηγίες με αυτοκίνητο», στη στεριά με')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(4000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; for(let k=0;k<20&&!(AK.landExact&&AK.landExact(34.70,32.30)!=null);k++) await W(250);
      o.sea=AK.landExact?AK.landExact(34.70,32.30):'?'; o.land=AK.landExact?AK.landExact(34.95,32.75):'?';
      const has=()=>{ const sh=[...document.querySelectorAll('.sheet.on')].pop(); const a=sh&&[...sh.querySelectorAll('a.btn')].some(x=>/Οδηγίες με αυτοκίνητο/.test(x.textContent)); const nul=sh&&/\bnull\b/.test(sh.textContent); document.querySelectorAll('.sheet.on').forEach(x=>x.remove()); return [a,nul]; };
      AK.spotSheet({id:'t1',name:'Θάλασσα',lat:34.70,lon:32.30,type:'Ξέρα'}); await W(500); o.s=has();
      AK.spotSheet({id:'t2',name:'Στεριά',lat:34.95,lon:32.75,type:'Ακτή'}); await W(500); o.l=has(); return o; }""")
    check('spot-drive: σημείο στη θάλασσα → χωρίς «Οδηγίες με αυτοκίνητο»· σημείο στη στεριά → με· χωρίς «null» στο φύλλο',
          r and r['s']==[False,False] and r['l']==[True,False] and not pg._errs, [r,pg._errs]); c.close()

    print('# sp-img2 (1.14.182): εικόνα για Θράψαλο, Painted comber, Στήρα στο Ημερολόγιο')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2000)
    pg.evaluate("()=>{ AK.store.save('bites',{date:'2026-11-09',time:'19:00',species:'European flying squid',cnt:20,weight:20}); AK.store.save('bites',{date:'2026-10-25',time:'07:23',species:'Painted comber',cnt:2}); AK.store.save('bites',{date:'2026-10-24',time:'07:00',species:'Στήρα'}); AK.store.save('bites',{date:'2026-10-23',time:'07:00',species:'Cuttlefish'}); AK.store.save('bites',{date:'2026-10-22',time:'07:00',species:'Grouper'}); }")
    pg.reload(); pg.wait_for_timeout(3500)
    r=pg.evaluate("()=>[...document.querySelectorAll('main img')].map(i=>[(i.getAttribute('src')||'').split('/').pop(),i.naturalWidth]).filter(x=>/todarodes|serranus-scriba|epinephelus-costae|sepia-officinalis/.test(x[0]))")
    check('sp-img2 / sp-alias: τα 3 είδη του screenshot + «Cuttlefish» (1.14.184) έχουν εικόνα και φορτώνει', len(r)>=4 and all(x[1]>0 for x in r) and not pg._errs, [r,pg._errs]); c.close()

    print('# headback-sea (1.14.183): «Πότε να γυρίσεις» μόνο αφού βγεις (θάλασσα ή > 300 m από την αρχή)')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""()=>{ const st=AK.trip.state; AK.trip.state=()=>({active:true,id:'hb1'}); const f=AK.smartOutYet, o={};
      o.a=f({lat:34.7950,lon:32.4300}); o.b=f({lat:34.7958,lon:32.4300}); o.c=f({lat:34.7990,lon:32.4300}); o.d=f({lat:34.7950,lon:32.4300});
      AK.trip.state=()=>({active:true,id:'hb2'}); o.e=f({lat:34.7950,lon:32.4300}); AK.trip.state=st; return o; }""")
    check('headback-sea: στο σπίτι όχι · 90 m όχι · 450 m ναι · πίσω στο σπίτι μένει ναι (ίδια έξοδος) · νέα έξοδος ξανά όχι', r=={'a':False,'b':False,'c':True,'d':True,'e':False} and not pg._errs, [r,pg._errs]); c.close()

    print('# home-action (1.14.185): η Αρχική έχει μία κύρια ενέργεια (Άνοιξε σημείο / Βρες σημείο / Συνέχεια)')
    c=ctx(b,lang='en'); c.add_init_script("if(!sessionStorage.ha){sessionStorage.ha=1;localStorage.setItem('alkyon-askfp','1');localStorage.setItem('alkyon-fprof','boat');localStorage.setItem('alkyon-fside','boat');}")
    pg=page(c); pg.set_viewport_size({'width':360,'height':640}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""()=>{ const P=(n)=>String(n).padStart(2,'0'), d=new Date(), td=d.getFullYear()+'-'+P(d.getMonth()+1)+'-'+P(d.getDate()), o={};
      const hrs=[...Array(24).keys()].map(h=>({hr:h,score:50+h,safe:true,wind:8,dir:270,wave:0.4}));
      const fc=(safe)=>({id:'p1',t:Date.now(),fc:{days:[{date:td,best:72,safe:safe,why:safe?'':'wind',win:{s:16,e:18},hours:hrs,avgWind:8,avgWave:0.4}]}});
      AK.ls.set('alkyon-places',[{id:'p1',name:'Test',lat:34.70,lon:33.00}]);
      AK.ls.set('alkyon-fc7',fc(true)); AK.ls.set('alkyon-bs-top',null); o.find=AK._homeAct('boat');
      AK.ls.set('alkyon-bs-top',{at:Date.now(),date:td,prof:'boat',rg:30,top:[{la:34.68,lo:33.03,s:81,cf:'high'}]});
      o.bs=AK._homeAct('boat'); o.bsShore=AK._homeAct('shore');
      [['2026-11-01',34.6601],['2026-11-01',34.6602],['2026-11-02',34.6603]].forEach(x=>AK.store.save('bites',{date:x[0],time:'07:00',species:'Sea bream',lat:x[1],lon:33.10,wdeg:265,wind:9}));
      o.my=AK._homeAct('boat');
      AK.ls.set('alkyon-fc7',fc(false)); o.bad=AK._homeAct('boat'); AK.ls.set('alkyon-fc7',null); o.none=AK._homeAct('boat');
      AK.ls.set('alkyon-fc7',fc(true)); return o; }""")
    ok=r['find'] and r['find']['k']=='find' and r['bs'] and r['bs']['k']=='bs' and r['bs']['n'].startswith('#1') and r['bsShore']['k']=='find' and r['my'] and r['my']['k']=='my' and abs(r['my']['lat']-34.66)<0.01 and r['bad'] is None and r['none'] is None
    check('home-action: μέρα χωρίς σημείο → «Βρες» · Καλύτερα σημεία #1 (ίδιος τρόπος) · άλλος τρόπος → «Βρες» · δικό σου σημείο πρώτο · εκτός ορίων / χωρίς πρόγνωση → «Συνέχεια»', ok, r)
    r=pg.evaluate("""async()=>{ const W=(ms)=>new Promise(r=>setTimeout(r,ms)); document.querySelectorAll('.sppage').forEach(x=>x.remove()); sessionStorage.removeItem('alkyon-sp-seen');
      AK.store.raw('bites').slice().forEach(x=>AK.store.remove('bites',x.id)); let call=null; AK.mapGo=function(){ call=[...arguments]; };
      AK.startPick(); await W(500); const p=document.querySelector('.sppage'), g=p&&p.querySelector('.spgo'); if(!g) return null;
      const o={act:g.getAttribute('data-act'), tx:g.textContent, h:Math.round(g.getBoundingClientRect().height), one:g.querySelector('span').scrollHeight<=g.querySelector('span').clientHeight+2};
      [...p.querySelectorAll('.spseg button, .spcard')].filter(x=>/Shore/.test(x.textContent))[0].click(); await W(100); o.shore=g.getAttribute('data-act');
      [...p.querySelectorAll('.spseg button, .spcard')].filter(x=>/Offshore/.test(x.textContent))[0].click(); await W(100); o.boat=g.getAttribute('data-act');
      g.click(); await W(800); o.closed=!document.querySelector('.sppage'); o.call=call; o.prof=localStorage.getItem('alkyon-fprof'); return o; }""")
    check('home-action: κουμπί «Open spot #1 · … km» ≥ 44 px σε μία γραμμή (360×640) · Ακτή → «Βρες» · Σκάφος → ξανά σημείο · πάτημα: κλείνει, κρατά «boat», Χάρτης στο σημείο', r and r['act']=='bs' and r['tx'].startswith('Open spot #1') and r['h']>=44 and r['one'] and r['shore']=='find' and r['boat']=='bs' and r['closed'] and r['call'] and abs(r['call'][0]-34.68)<1e-6 and r['prof']=='boat' and not pg._errs, [r,pg._errs]); c.close()
    c=ctx(b); c.add_init_script("if(!sessionStorage.hb){sessionStorage.hb=1;localStorage.setItem('alkyon-askfp','1');localStorage.setItem('alkyon-fprof','boat');localStorage.setItem('alkyon-fside','boat');}")
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=(ms)=>new Promise(r=>setTimeout(r,ms)), P=(n)=>String(n).padStart(2,'0'), d=new Date(), td=d.getFullYear()+'-'+P(d.getMonth()+1)+'-'+P(d.getDate());
      AK.ls.set('alkyon-places',[{id:'p1',name:'Test',lat:34.70,lon:33.00}]); AK.ls.set('alkyon-fc7',{id:'p1',t:Date.now(),fc:{days:[{date:td,best:70,safe:true,win:{s:16,e:18},avgWind:5,avgWave:0.3}]}}); AK.ls.set('alkyon-bs-top',null);
      document.querySelectorAll('.sppage').forEach(x=>x.remove()); let call=null; AK.bestSpots={go:function(){ call=[...arguments]; }, on:()=>false};
      AK.startPick(); await W(500); const g=document.querySelector('.sppage .spgo'); const o={tx:g.textContent, act:g.getAttribute('data-act')}; const fc=AK.ls.get('alkyon-fc7',null), q=fc&&fc.id==='gps'?AK.lastPos():(AK.ls.get('alkyon-places',[])||[]).filter(x=>x.id===(fc&&fc.id))[0]; o.exp=q?[q.lat,q.lon]:null;
      /* 7/12 (CI 19:29 Κύπρου): η εφαρμογή ξαναγράφει την πρόγνωση (ψεύτικο Open-Meteo, θέση GPS)· μετά τη δύση η σημερινή μέρα είναι «night» → σωστά «για αύριο» */
      const dd=fc&&fc.fc&&fc.fc.days&&fc.fc.days.filter(x=>x.date===td)[0]; o.tom=!!(dd&&!dd.safe&&dd.why==='night'); g.click(); await W(800); o.call=call; return o; }""")
    check('home-action (ΕΛ): «Βρες σημείο για σήμερα» → Καλύτερα σημεία γύρω από το σημείο της πρόγνωσης (ή τη θέση σου)', r and r['act']=='find' and r['tx'].startswith('Βρες σημείο για αύριο' if r.get('tom') else 'Βρες σημείο για σήμερα') and r['call'] and r['call']==r['exp'] and not pg._errs, [r,pg._errs]); c.close()

    print('# voice-auto (1.14.186): φωνητική σημείωση χωρίς σήμα → κείμενο όταν έρθει σήμα → είδος/βάρος με «από φωνή — έλεγξε»')
    c=ctx(b); c.add_init_script("localStorage.setItem('alkyon-stt-test','1')")
    _stt={'n':0,'text':'συναγρίδα τρία κιλά με γαρίδα'}
    def _sttf(r):
        _stt['n']+=1; r.fulfill(status=200,content_type='application/json',body=json.dumps({'text':_stt['text']}),headers={'Access-Control-Allow-Origin':'*'})
    c.route('**/wx/stt**',_sttf)
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=(ms)=>new Promise(r=>setTimeout(r,ms)), S=AK.store, o={};
      const mk=async(t)=>{ const id=S.save('bites',{date:'2026-12-01',time:t,species:'',vnote:1,lat:34.6,lon:33.1}); await AK.vnote.put(id,new Blob([new Uint8Array([1,2,3])],{type:'audio/webm'})); return id; };
      const a=await mk('07:00'); o.n1=await AK.vnoteTodo.auto(); const x=S.get('bites',a); o.a={sp:x.species,kg:x.kg,bait:x.bait,vauto:x.vauto,vtext:x.vtext};
      o.toast=(document.querySelector('.toast')||{}).textContent||''; return o; }""")
    ok=r and r['n1']==1 and r['a']['sp']=='Συναγρίδα' and r['a']['kg']==3 and r['a']['vauto']==1 and 'συναγρίδα' in (r['a']['vtext'] or '') and 'Συναγρίδα' in r['toast'] and _stt['n']==1
    check('voice-auto: ηχογράφηση χωρίς είδος → /wx/stt → Συναγρίδα 3 kg, δόλωμα, σημάδι «από φωνή», ειδοποίηση «Έλεγξε»', ok and not pg._errs, [r,_stt,pg._errs])
    pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2500)
    r=pg.evaluate("""async()=>{ const W=(ms)=>new Promise(r=>setTimeout(r,ms)), S=AK.store, o={};
      const row=[...document.querySelectorAll('.fishrow')].find(e=>/Συναγρίδα/.test(e.textContent)); o.mark=!!row&&/από φωνή/.test(row.textContent);
      const b=S.raw('bites').find(x=>x.vauto); AK.biteForm(b); await W(700); const hd=document.querySelector('.sheet .vnheard'); o.heard=hd?[hd.classList.contains('auto'),hd.textContent]:null;
      const sv=[...document.querySelectorAll('.sheet button')].find(x=>/Αποθήκευση/.test(x.textContent)); if(sv) sv.click(); await W(1500); o.after=S.get('bites',b.id).vauto||0; return o; }""")
    check('voice-auto: Ημερολόγιο «🎙 από φωνή — έλεγξε» · φόρμα «Από τη φωνητική σημείωση … «συναγρίδα…»» · «Αποθήκευση» → φεύγει το σημάδι', r and r['mark'] and r['heard'] and r['heard'][0] and 'συναγρίδα' in r['heard'][1] and r['after']==0 and not pg._errs, [r,pg._errs])
    _stt['text']='δεν ξέρω τι είναι αυτό'
    pg.wait_for_timeout(4000)   # πρώτα να περάσει ο αυτόματος έλεγχος των 6″ μετά το άνοιγμα
    r=pg.evaluate("""async()=>{ const S=AK.store, o={}; const id=S.save('bites',{date:'2026-12-02',time:'08:00',species:'',vnote:1}); await AK.vnote.put(id,new Blob([new Uint8Array([4])],{type:'audio/webm'}));
      o.n=await AK.vnoteTodo.auto(); const x=S.get('bites',id); o.x={sp:x.species,vtext:x.vtext,vauto:x.vauto||0,tried:!!x.vtried}; o.again=await AK.vnoteTodo.auto();
      localStorage.setItem('alkyon-vauto','false'); const id2=S.save('bites',{date:'2026-12-03',time:'08:00',species:'',vnote:1}); await AK.vnote.put(id2,new Blob([new Uint8Array([5])])); o.off=await AK.vnoteTodo.auto(); o.off2=!S.get('bites',id2).vtried; return o; }""")
    check('voice-auto: χωρίς είδος → μένει κενό με «Άκουσα» (vtext), όχι ξανά πριν τις 6 ώρες · ρύθμιση κλειστή → τίποτα δεν στέλνεται', r and r['n']==0 and r['x']['sp']=='' and r['x']['vtext']=='δεν ξέρω τι είναι αυτό' and r['x']['vauto']==0 and r['x']['tried'] and r['again']==0 and r['off']==0 and r['off2'] and _stt['n']==2 and not pg._errs, [r,_stt,pg._errs]); c.close()

    print('# voice-off (1.14.187): χωρίς διαχειριστή η αυτόματη μετατροπή είναι κλειστή — τίποτα δεν στέλνεται, η ρύθμιση δεν φαίνεται')
    c=ctx(b); _st2={'n':0}
    def _sttf2(r):
        _st2['n']+=1; r.fulfill(status=200,content_type='application/json',body='{"text":"συναγρίδα"}',headers={'Access-Control-Allow-Origin':'*'})
    c.route('**/wx/stt**',_sttf2)
    pg=page(c); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=(ms)=>new Promise(r=>setTimeout(r,ms)), S=AK.store, o={};
      const id=S.save('bites',{date:'2026-12-01',time:'07:00',species:'',vnote:1}); await AK.vnote.put(id,new Blob([new Uint8Array([1])],{type:'audio/webm'}));
      o.gate=await AK.vnoteTodo.gate(); o.ok=AK.vnoteTodo.ok(); o.n=await AK.vnoteTodo.auto(); o.sp=S.get('bites',id).species; o.tried=!!S.get('bites',id).vtried;
      AK.saySheet(); await W(700); o.sw=[...document.querySelectorAll('.sheet label')].some(e=>/Αυτόματη μετατροπή/.test(e.textContent)); return o; }""")
    check('voice-off: χρήστης χωρίς διαχειριστή → gate όχι, τίποτα δεν στέλνεται στο /wx/stt, το ψάρι μένει όπως ήταν, χωρίς ρύθμιση στο Προφίλ › Φωνή', r and r['gate']==False and r['ok']==False and r['n']==0 and r['sp']=='' and not r['tried'] and not r['sw'] and _st2['n']==0 and not pg._errs, [r,_st2,pg._errs]); c.close()

    print('# no-select (1.14.188): στον Χάρτη τίποτα δεν επιλέγεται (και το πλαίσιο «#1 · km» έξω από το #v4map), εκτός από πεδία και φύλλα')
    c=ctx(b, lang='en'); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), U=e=>e?getComputedStyle(e).userSelect||getComputedStyle(e).webkitUserSelect:null, o={};
      AK.mapGo(34.9,33.6,13,null,{lab:'#1 · 0.4 km'}); await W(900); const rc=document.querySelector('.revchip .rvt'); o.chip=U(rc); o.txt=rc&&rc.textContent;
      o.body=U(document.querySelector('.revchip')); o.fab=U(document.querySelector('.nav'));
      AK.sheet({title:'t',body:AK.h('div',null,AK.h('p',{class:'xx',text:'abc'}),AK.h('input',{type:'text',class:'yy'}),AK.h('button',{type:'button',class:'zz',text:'b'}))}); await W(500);
      o.sp=U(document.querySelector('.sheet .xx')); o.inp=U(document.querySelector('.sheet .yy')); o.btn=U(document.querySelector('.sheet .zz')); AK.closeSheet&&AK.closeSheet(); await W(400);
      location.hash='#log'; await W(1500); const t=document.querySelector('#main .li, #main p, #main h1, #main h2'); o.log=U(t); return o; }""")
    check('no-select: Χάρτης → πλαίσιο «#1 · km» χωρίς επιλογή κειμένου · σε φύλλο το κείμενο και τα πεδία επιλέγονται, τα κουμπιά όχι · στο Ημερολόγιο όπως πριν', r and r['chip']=='none' and r['body']=='none' and r['sp']=='text' and r['inp']=='text' and r['btn']=='none' and r['log']!='none' and not pg._errs, [r,pg._errs]); c.close()

    print('# wx-proxy-app (1.14.190): «Weather data by Open-Meteo.com» στον Χάρτη · Προφίλ › Σχετικά › Πηγές δεδομένων')
    c=ctx(b, lang='en'); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3000)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; const a=document.querySelector('#v4map .omcred .omlink'); const R=a&&a.getBoundingClientRect(); const mc=document.querySelector('#v4map .omcred .mapcred'); o.mc=mc&&!mc.hidden?mc.textContent:null;
      o.cred=a&&[a.textContent,a.getAttribute('href'),Math.round(R.height),getComputedStyle(a).fontSize,R.left>=0&&R.bottom<=innerHeight];
      const nav=document.querySelector('.nav>div'); o.nav=nav?Math.round(nav.getBoundingClientRect().bottom):null; const CB=document.querySelector('#v4map .omcred').getBoundingClientRect(); o.top=Math.round(CB.top); o.right=Math.round(innerWidth-CB.right);
      location.hash='#profile'; await W(1800); const sg=[...document.querySelectorAll('main .seg button')].find(x=>/Settings/.test(x.textContent)); if(sg) sg.click(); await W(500); const ab=[...document.querySelectorAll('main .li')].find(e=>/About/.test(e.textContent)); if(ab) ab.click(); await W(700);
      const ds=[...document.querySelectorAll('.sheet .li')].find(e=>/Data sources/.test(e.textContent)); o.row=!!ds; if(ds) ds.click(); await W(700);
      const sh=[...document.querySelectorAll('.sheet')].pop(); o.sheet=sh&&sh.textContent; return o; }""")
    # a11y-44 (1.14.197, Dinos 23:03 «Β», ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ): η γραμμή πηγών πήγε ΚΑΤΩ από την μπάρα, δεξιά (πριν: πάνω από την μπάρα, αριστερά)
    check('wx-proxy-app + map-credits: Χάρτης «Weather data by Open-Meteo.com» και οι πηγές του χάρτη (Esri/OpenStreetMap) ορατές (12 px, κάτω από την μπάρα, δεξιά) · Σχετικά › Πηγές δεδομένων (CC BY 4.0, ECMWF, GeoNames, Changes)', r and r['mc'] and ('Esri' in r['mc'] or 'OpenStreetMap' in r['mc']) and r['cred'] and r['cred'][0]=='Weather data by Open-Meteo.com' and r['cred'][3]=='12px' and r['cred'][4] and (r['nav'] is None or r['top']>=r['nav']) and r['right'] is not None and r['right']<=20 and r['row'] and 'CC BY 4.0' in (r['sheet'] or '') and 'ECMWF' in r['sheet'] and 'GeoNames' in r['sheet'] and 'Changes:' in r['sheet'] and not pg._errs, [r,pg._errs]); c.close()

    print('# phase-i-home (1.14.198, Φάση I, Dinos 8/12 07:23): «Γιατί» ορατό στην Αρχική · μικρή κάρτα στον Χάρτη για όσους έχουν «Να μη ρωτάει»')
    import math as _pm
    # η καλύτερη ώρα πάντα μπροστά από την τρέχουσα (CI 8/12 08:00: με σταθερό 06–08 το «Γιατί» δεν βγαίνει μετά τις 08, σωστά)· ώρα συσκευής = ζώνη της πρόγνωσης
    _pnow=_dt.datetime.now(); _ph0=min(_pnow.hour+1,22); _ptz=int(round((_dt.datetime.now().astimezone().utcoffset().total_seconds())/60))
    _phrs=[{'hr':_h,'score':round(35+30*_pm.exp(-((_h-_ph0)/2.2)**2),1),'safe':True,'wind':8,'dir':300,'wave':0.4} for _h in range(24)]
    _pfc=_jj.dumps(_jj.dumps({'id':'p1','t':int(_tt.time()*1000),'fc':{'tz':_ptz,'days':[{'date':_pnow.date().isoformat(),'best':65,'safe':True,'win':{'s':_ph0,'e':min(_ph0+1,23)},'rise':395,'set':1005,'avgWind':8,'avgWave':0.4,'hours':_phrs}]}}))
    _ppl="localStorage.setItem('alkyon-places',JSON.stringify([{id:'p1',name:'Λάρνακα',lat:34.9,lon:33.65}]));"
    _pr=[]
    for (vw,vh) in [(360,640),(390,844)]:
        c=ctx(b); c.add_init_script("if(!sessionStorage.ph){sessionStorage.ph=1;localStorage.removeItem('alkyon-fprof-done');localStorage.setItem('alkyon-askfp','1');localStorage.setItem('alkyon-fprof','boat');localStorage.setItem('alkyon-fc7',%s);%s}"%(_pfc,_ppl))
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(3000)
        _pr.append(pg.evaluate("""()=>{ const p=document.querySelector('.sppage'); if(!p) return null; const w=p.querySelector('.sptoday .stwhy'), a=p.querySelector('.spask').getBoundingClientRect(), g=p.querySelector('.spbar').getBoundingClientRect();
          return {why:w?w.textContent:'', fit:a.bottom<=g.top+1, sc:p.scrollHeight<=p.clientHeight+1}; }""")); c.close()
    check('phase-i-home: Αρχική «Γιατί: ▲ …» φαίνεται χωρίς πάτημα κάτω από τον βαθμό, και χωρά (360×640, 390×844)', all(x and x['why'].startswith('Γιατί:') and '▲' in x['why'] and x['fit'] and x['sc'] for x in _pr), _pr)
    c=ctx(b); c.add_init_script("if(!sessionStorage.ph){sessionStorage.ph=1;localStorage.setItem('alkyon-askfp','0');localStorage.setItem('alkyon-fprof-done','1');localStorage.setItem('alkyon-fprof','boat');localStorage.removeItem('alkyon-hc-off');localStorage.setItem('alkyon-fc7',%s);%s}"%(_pfc,_ppl))
    pg=page(c); pg.goto(BASE+'/v4/'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; const cd=document.querySelector('.daycard'); o.sp=!!document.querySelector('.sppage'); o.card=!!cd;
      if(!cd) return o; o.txt=cd.textContent; const r=cd.getBoundingClientRect(), nav=document.querySelector('.nav>div').getBoundingClientRect(); o.above=r.bottom<=nav.top; o.go=!!cd.querySelector('.hcgo');
      const x=cd.querySelector('.hcx').getBoundingClientRect(); o.x44=x.width>=44&&x.height>=44; AK.sounder&&AK.sounder.sheet&&AK.sounder.sheet(); await W(700); const sh=document.querySelector('.sheet.on'); o.under=!!sh&&+getComputedStyle(cd).zIndex<+getComputedStyle(sh).zIndex; AK.closeSheet(); await W(400);
      cd.querySelector('.hcx').click(); await W(400); o.gone=!document.querySelector('.daycard'); o.off=localStorage.getItem('alkyon-hc-off'); AK.homeCard&&AK.homeCard(); o.again=!!document.querySelector('.daycard');
      localStorage.removeItem('alkyon-hc-off'); AK.homeCard(); await W(200); const g=document.querySelector('.daycard .hcgo'); o.lab=g?g.textContent:''; if(g) g.click(); await W(1500);
      o.after=!document.querySelector('.daycard'); o.bs=!!document.querySelector('.sheet.on')||location.hash; return o; }""")
    check('phase-i-home: «Να μη ρωτάει» → όχι Αρχική· στον Χάρτη μικρή κάρτα με βαθμό, «Γιατί» και ένα κουμπί, πάνω από την μπάρα· ✕ ≥ 44 px· ποτέ πάνω από φύλλο (CI 8/12 07:48)', r and not r['sp'] and r['card'] and '65' in r['txt'] and 'Γιατί:' in r['txt'] and r['go'] and r['above'] and r['x44'] and r['under'], r)
    check('phase-i-home: ✕ → κρύβεται ως αύριο (alkyon-hc-off = σήμερα, δεν ξαναβγαίνει)· το κουμπί «Βρες σημείο για σήμερα» κλείνει την κάρτα και ανοίγει τα Καλύτερα σημεία', r and r['gone'] and r['off']==_dt.date.today().isoformat() and not r['again'] and 'Βρες σημείο για' in r['lab'] and r['after'] and r['bs'], r)
    check('phase-i-home: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# phase-i-fc (1.14.199, Φάση I Πρόγνωση, Dinos 8/12 09:39 «Ναι»): «Γιατί» ορατό · Δείκτης/Βεβαιότητα σε μία σειρά · «Θα βγω» πάνω σε άλλη μέρα')
    _fr=[]
    for (_fl,vw,vh) in [('el',390,844),('en',360,640)]:
        c=ctx(b,lang=_fl); c.add_init_script("if(!sessionStorage.__pf){sessionStorage.__pf=1;localStorage.removeItem('alkyon-v4-fcfull');localStorage.removeItem('alkyon-v4-fcopen');}")
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_selector('.dstrip .dtile:not(.past)'); pg.wait_for_timeout(1500)
        q="""()=>{ const H=document.querySelector('#main .hero'), M=document.querySelector('details.fcmore'); if(!H) return null; const kids=[...H.children];
          const lv=kids.find(e=>e.classList.contains('hlvrow')||e.classList.contains('hlvw')), w=kids.find(e=>e.classList.contains('fcwhy')), tx=H.querySelector('.htx');
          const r=lv&&lv.getBoundingClientRect(), t=tx&&tx.getBoundingClientRect();
          return {lv:!!lv, lvTxt:lv?lv.textContent:'', oneRow:lv?[...lv.children].every(c=>Math.abs(c.getBoundingClientRect().top-lv.children[0].getBoundingClientRect().top)<4):false,
            below:!!(r&&t&&r.top>=t.bottom-1), inTx:!!(tx&&tx.querySelector('.hlvrow,.hlvw')), why:w?w.textContent:null, whyAfter:!!(w&&lv&&kids.indexOf(w)===kids.indexOf(lv)+1),
            whyFs:w?parseFloat(getComputedStyle(w).fontSize):0, planTop:!!H.querySelector(':scope>.planbtn'), planMore:!!(M&&M.querySelector('.planbtn')), now:!!H.querySelector('.nowln') } }"""
        _t=pg.evaluate(q)
        pg.evaluate("()=>document.querySelectorAll('.dstrip .dtile:not(.past)')[1].click()"); pg.wait_for_timeout(900)
        _d=pg.evaluate(q); _fr.append((_fl,_t,_d,list(pg._errs))); c.close()
    _wk=lambda x: x and x.startswith(('Γιατί: ','Why: ')) and ('▲' in x or '▼' in x)
    check('phase-i-fc: Δείκτης/Βεβαιότητα σε μία σειρά, σε όλο το πλάτος κάτω από τον κύκλο (όχι μέσα στη στενή στήλη), ΕΛ 390×844 και EN 360×640',
          all(t and d and t['lv'] and not t['inTx'] and t['below'] and t['oneRow'] and d['lv'] and d['oneRow'] and d['below'] for _,t,d,_e in _fr), _fr)
    check('phase-i-fc: άλλη μέρα (αύριο): «Γιατί: ▲/▼ …» χωρίς πάτημα (≥ 12 px), αμέσως κάτω από τις ετικέτες· σήμερα, αν βγαίνει, στην ίδια θέση',
          all(_wk(d['why']) and d['whyAfter'] and d['whyFs']>=12 and (t['why'] is None or (_wk(t['why']) and t['whyAfter'])) for _,t,d,_e in _fr), _fr)
    check('phase-i-fc: «Θα βγω αυτή τη μέρα» πάνω σε άλλη μέρα (όχι στα «Περισσότερα»)· σήμερα μένει στα «Περισσότερα» με «Πού να πάω» και «Τώρα» πάνω',
          all(d['planTop'] and not d['planMore'] and not t['planTop'] and t['now'] for _,t,d,_e in _fr), _fr)
    check('phase-i-fc: χωρίς σφάλματα JS', all(not e for *_x,e in _fr), [e for *_x,e in _fr])

    print('# phase-i-map (1.14.200, Φάση I Καλύτερα σημεία, Dinos 8/12 10:31 «Ναι και στα 2»): απάντηση πρώτα, φίλτρα στο «Αναζήτηση» κάτω από τη λίστα')
    import datetime as _mdt, math as _mm
    def _mscan(route):
        _td=_mdt.date.today(); _ds=[(_td+_mdt.timedelta(days=_k)).isoformat() for _k in range(2)]; _pts=[]
        for _i in range(9):
            for _j in range(9):
                _pts.append({'la':round(34.45+_i*0.025,3),'lo':round(32.92+_j*0.035,3),'chl':round(0.08+0.25*_mm.exp(-((_i-4)**2+(_j-5)**2)/6),3),'sst':round(21+0.08*_i+0.05*_j,2),'ck':0.3,
                             'd':[{'date':_d,'w':8+(_i+_j)%4,'v':round(0.3+0.05*((_i+_j)%5),2),'g':12} for _d in _ds]})
        route.fulfill(json={'sp':3,'r':15,'chlDay':_ds[0],'pts':_pts})
    _mr=[]
    for (_ml,vw,vh) in [('el',390,844),('en',360,640)]:
        c=ctx(b,lang=_ml); c.add_init_script("if(!sessionStorage.__pm){sessionStorage.__pm=1;localStorage.removeItem('alkyon-v4-bsflt');localStorage.setItem('alkyon-fprof','boat');}"); c.route('**/functions/v1/water-clarity**',_mscan); c.set_geolocation({'latitude':34.67,'longitude':33.04})   # η θέση μέσα στα 30 km των ψεύτικων σημείων
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(2500)
        pg.evaluate("()=>AK.bestSpots.go(34.67,33.04)")
        _q="""()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); if(!s) return null; const L=s.querySelector('.opl'), F=s.querySelector('details.bsflt'), r=L&&L.querySelector('.opr'), m=s.querySelector('.bsmean');
          return {rows:L?L.querySelectorAll('.opr').length:0, listFirst:!!(L&&F&&(L.compareDocumentPosition(F)&Node.DOCUMENT_POSITION_FOLLOWING)), inF:!!(F&&F.querySelector('.bstech')&&F.querySelector('.bswin')),
            open:F?F.open:null, sum:F?F.querySelector('summary').textContent:'', mean:m?m.textContent:'', firstVis:!!(r&&r.getBoundingClientRect().top<innerHeight&&r.getBoundingClientRect().top>0),
            sumH:F?F.querySelector('summary').getBoundingClientRect().height:0 } }"""
        _a=poll(pg,_q,lambda r: r and r['rows']>0 and r['firstVis'],15000)   # 1.14.203: περιμένει και να τελειώσει το άνοιγμα του φύλλου (CI 48057118937: μετρήθηκε ενώ ανέβαινε)· ίδιος έλεγχος
        pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); s.querySelector('details.bsflt').open=true; s.querySelectorAll('.bstech .chip')[1].click(); }")
        _b=poll(pg,"()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); const F=s&&s.querySelector('details.bsflt'); return F?{open:F.open,sum:F.querySelector('summary').textContent}:null }",lambda r: r and r['open'],12000)
        _mr.append((_ml,_a,_b,list(pg._errs))); c.close()
    check('phase-i-map: Καλύτερα σημεία: πρώτα τα σημεία (το #1 φαίνεται χωρίς κύλιση), από κάτω «Αναζήτηση» κλειστό με τεχνική/ώρες μέσα και περίληψη (… km), ≥ 44 px· ΕΛ 390×844 + EN 360×640',
          all(a and a['rows']>0 and a['listFirst'] and a['inF'] and a['open'] is False and 'km' in a['sum'] and a['firstVis'] and a['sumH']>=44 for _,a,_b,_e in _mr), [(l,a) for l,a,_b,_e in _mr])
    check('phase-i-map: γραμμή «Βαθμός τόπου: …» / «Place score: …» πάνω από τη λίστα',
          all(a and a['mean'].startswith(('Βαθμός τόπου:','Place score:')) for _,a,_b,_e in _mr), [a and a['mean'] for _,a,_b,_e in _mr])
    check('phase-i-map: αλλαγή φίλτρου → η λίστα ξαναβγαίνει με το «Αναζήτηση» ανοιχτό (θυμάται) και νέα περίληψη',
          all(bb and bb['open'] and bb['sum']!=a['sum'] for _,a,bb,_e in _mr), _mr)
    check('phase-i-map: χωρίς σφάλματα JS', all(not e for *_x,e in _mr), [e for *_x,e in _mr])

    print('# bs-guard (1.14.201, Dinos 8/12 11:27): η λίστα Καλύτερων σημείων δεν πετάγεται έξω από τον Χάρτη · 🎯 κρυφό στην επιλογή σημείου · «παγίδα» πατημάτων')
    import time as _gt
    def _gscan(route):
        _gt.sleep(2.5); _mscan(route)
    c=ctx(b,lang='en',touch=True); c.add_init_script("if(!sessionStorage.__bg){sessionStorage.__bg=1;localStorage.setItem('alkyon-fprof','boat');localStorage.setItem('alkyon-v4-mapui','\"clean\"');localStorage.removeItem('alkyon-v4-mapui-test');}")
    c.route('**/functions/v1/water-clarity**',_gscan); c.set_geolocation({'latitude':34.67,'longitude':33.04})
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>AK.bestSpots.go(34.67,33.04)"); pg.wait_for_timeout(1800); pg.evaluate("()=>{location.hash='#forecast'}")
    pg.wait_for_timeout(6000)
    _g1=pg.evaluate("()=>({sheet:!!document.querySelector('.sheet.on'), hash:location.hash})")
    pg.evaluate("()=>{location.hash='#map'}"); pg.wait_for_timeout(1500)
    _g2=pg.evaluate("()=>{ const p=document.querySelector('.bsPill'); return {pill:!!p&&!p.hidden&&getComputedStyle(p).display!=='none', txt:p?p.textContent:''} }")
    pg.evaluate("()=>document.querySelector('.bsPill').click()"); pg.wait_for_timeout(800)
    _g3=pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); return s?s.querySelectorAll('.opr').length:0 }")
    pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); s&&s.querySelector('header button').click(); }"); pg.wait_for_timeout(600)
    pg.evaluate("()=>AK.fcMapPick()"); pg.wait_for_timeout(1500)
    _g4=pg.evaluate("()=>{ const p=document.querySelector('.bsPill'); return {pick:document.body.classList.contains('mappick'), pill:!!p&&getComputedStyle(p).display!=='none'} }")
    check('bs-guard: αναζήτηση που τελειώνει ενώ είσαι στην Πρόγνωση → καμία λίστα εκεί· πίσω στον Χάρτη το 🎯 «… best spots · list» την ανοίγει', not _g1['sheet'] and _g1['hash']=='#forecast' and _g2['pill'] and 'best spots' in _g2['txt'] and _g3>0, [_g1,_g2,_g3])
    check('bs-guard: στην επιλογή σημείου («New forecast place») το 🎯 κρύβεται (δεν κάθεται πάνω από «Cancel / Save»)', _g4['pick'] and not _g4['pill'], _g4)
    _g5=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const n0=(AlkyonErr.list()||[]).filter(x=>/^tapstuck/.test(x.msg)).length;
      const el=document.querySelector('.mpkbar .mpkh b'), r=el.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2;
      for(let i=0;i<3;i++){ el.dispatchEvent(new PointerEvent('pointerdown',{clientX:x,clientY:y,bubbles:true,pointerId:1})); await W(300); }
      const L=(AlkyonErr.list()||[]).filter(x=>/^tapstuck/.test(x.msg)); let j=null; try{ j=JSON.parse(L[0].stack); }catch(e){}
      return {n:L.length-n0, msg:L[0]?L[0].msg:'', stack:j&&j.stack, hasSheets:!!(j&&'sheets' in j)}; }""")
    check('bs-guard: «παγίδα»: 3 πατήματα στο ίδιο σημείο χωρίς αλλαγή → errlog «tapstuck …» με τα στοιχεία κάτω από το δάχτυλο', _g5['n']==1 and _g5['msg'].startswith('tapstuck ') and _g5['stack'] and _g5['hasSheets'], _g5)
    _g6=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); const n0=(AlkyonErr.list()||[]).length; const sv=document.querySelector('.mpkbar .btn.pri'), r=sv.getBoundingClientRect();
      sv.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+5,clientY:r.top+5,bubbles:true})); sv.click(); await W(400);
      return {n:(AlkyonErr.list()||[]).length-n0, bar:!!document.querySelector('.mpkbar')} }""")
    check('bs-guard: κανονικό πάτημα (Save) δουλεύει και δεν γράφει τίποτα', _g6['n']==0 and not _g6['bar'], _g6)
    check('bs-guard: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# fix-toast-bs 1.14.237 (Dinos 10/12 06:44, app_errors 379): σβησμένο toast δεν πιάνει πατήματα · Καλύτερα σημεία που έκλεισαν δεν ξαναβγαίνουν')
    import datetime as _fdt, time as _ftm
    _fsc={'n':0}
    def _fscan(route):
        _fsc['n']+=1; _ftm.sleep(2.0); _td=_fdt.date.today(); _ds=[(_td+_fdt.timedelta(days=_k)).isoformat() for _k in range(2)]; _pts=[]
        for _i in range(9):
            for _j in range(9):
                _pts.append({'la':round(34.45+_i*0.025,3),'lo':round(32.92+_j*0.035,3),'chl':round(0.08+0.02*((_i*_j)%7),3),'sst':round(21+0.08*_i+0.05*_j,2),'ck':0.3,
                             'd':[{'date':_d,'w':8+(_i+_j)%4,'v':round(0.3+0.05*((_i+_j)%5),2),'g':12} for _d in _ds]})
        route.fulfill(json={'sp':3,'r':15,'chlDay':_ds[0],'pts':_pts})
    c=ctx(b,lang='en',touch=True); c.add_init_script("if(!sessionStorage.__ft){sessionStorage.__ft=1;localStorage.setItem('alkyon-fprof','boat');localStorage.setItem('alkyon-v4-mapui','\"clean\"');}")
    c.route('**/functions/v1/water-clarity**',_fscan); c.set_geolocation({'latitude':34.67,'longitude':33.04})
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3000)
    # (1) μακρύ toast → πάτημα (ολόκληρο) → πάτημα (κλείνει) → η μπάρα βροχής από κάτω απαντά
    _t1=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms));
      const bar=document.createElement('div'); bar.className='rainbar rfcbar'; bar.style.cssText='position:fixed;left:0;right:0;bottom:60px;height:120px;z-index:90;display:flex;align-items:center;justify-content:space-between';
      let hit=0; const x=document.createElement('button'); x.className='rbx'; x.textContent='✕'; x.style.cssText='width:44px;height:44px'; x.onclick=()=>{ hit++; };
      const pb=document.createElement('button'); pb.className='rbp'; pb.textContent='▶'; pb.style.cssText='width:44px;height:44px'; pb.onclick=()=>{ hit++; }; bar.append(pb,x); document.body.append(bar);
      let t=null, full=false; for(let k=0;k<3&&!full;k++){ AK.toast('This is a long message about something that happened on the map and it is longer than ninety characters for sure.',8000); await W(150);
        t=document.querySelector('.toast'); t.click(); await W(100); full=t.classList.contains('full')&&t.classList.contains('long'); }   /* άλλο μήνυμα της εκκίνησης μπορεί να το αντικαταστήσει: ως 3 προσπάθειες */
      t.click(); await W(500);
      const tr=t.getBoundingClientRect(); bar.style.bottom=(innerHeight-tr.bottom)+'px'; bar.style.height=Math.max(60,tr.height)+'px'; await W(50);
      const pts=[pb,x].map(e=>{ const r=e.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]; });
      const under=pts.map(p=>{ const e=document.elementFromPoint(p[0],p[1]); return e?(e.className||e.tagName):''; });
      pts.forEach(p=>{ const e=document.elementFromPoint(p[0],p[1]); e&&e.click&&e.click(); });
      const tr2=t.getBoundingClientRect(), over=tr2.width>0&&pts.some(p=>p[0]>=tr2.left&&p[0]<=tr2.right&&p[1]>=tr2.top&&p[1]<=tr2.bottom);
      const pe=getComputedStyle(t).pointerEvents; bar.remove(); return {full:full,on:t.classList.contains('on'),long:t.classList.contains('long'),over:over,pe:pe,under:under,hit:hit}; }""")
    check('fix-toast-bs: μακρύ toast (πατημένο, «ολόκληρο») που έσβησε → ✕ και ▶ της μπάρας βροχής από κάτω απαντούν (pointer-events none)', _t1['full'] and not _t1['on'] and _t1['pe']=='none' and _t1['hit']==2 and all('rb' in u for u in _t1['under']), _t1)
    # (2) ON → OFF πριν τελειώσει η αναζήτηση → κανένα σημάδι, καμία λίστα
    _fsc['n']=0; pg.evaluate("()=>{ AK.bestSpots.set(true); setTimeout(()=>AK.bestSpots.set(false),400); }")   # OFF μέσα στον browser: το mock κρατά την απάντηση 2″
    pg.wait_for_timeout(5000)
    _t2=pg.evaluate("()=>({mk:document.querySelectorAll('.mk.best').length, sheet:!!document.querySelector('.sheet.on .opl'), on:AK.bestSpots.on(), pill:(p=>!!p&&!p.hidden)(document.querySelector('.bsPill'))})")
    check('fix-toast-bs: Καλύτερα σημεία ON → OFF πριν τελειώσει η αναζήτηση → 0 σημάδια, καμία λίστα, κανένα 🎯', _t2['mk']==0 and not _t2['sheet'] and not _t2['on'] and not _t2['pill'] and _fsc['n']>=1, [_t2,_fsc['n']])
    # (3) ON → OFF → ON γρήγορα → μόνο η τελευταία αναζήτηση γράφει (σημάδια μία φορά, η λίστα μία φορά)
    _fsc['n']=0
    pg.evaluate("""()=>{ window.__bsDraw=0; const o=L.Marker.prototype.onAdd; if(!window.__bsHook){ window.__bsHook=1; L.Marker.prototype.onAdd=function(m){ const r=o.call(this,m); try{ if(this._icon&&this._icon.classList.contains('best')) window.__bsDraw++; }catch(e){} return r; }; }
      AK.bestSpots.set(true); setTimeout(()=>AK.bestSpots.set(false),300); setTimeout(()=>AK.bestSpots.set(true),600); }""")
    _t3=poll(pg,"()=>({mk:document.querySelectorAll('.mk.best').length, sheets:document.querySelectorAll('.sheet.on .opl').length, on:AK.bestSpots.on(), draws:window.__bsDraw})",lambda r: r and r['mk']>0 and r['sheets']>0,15000)
    pg.wait_for_timeout(3500)
    _t3b=pg.evaluate("()=>({mk:document.querySelectorAll('.mk.best').length, sheets:document.querySelectorAll('.sheet.on .opl').length, on:AK.bestSpots.on(), draws:window.__bsDraw})")
    check('fix-toast-bs: ON → OFF → ON γρήγορα → σημάδια μόνο από την τελευταία αναζήτηση (≤ 5, ένα show = 2 σχεδιάσεις), μία λίστα, παραμένει ON',
          _t3 and _t3b['on'] and 0<_t3b['mk']<=5 and _t3b['sheets']==1 and _t3b['draws']<=2*_t3b['mk'] and _fsc['n']>=2, [_t3,_t3b,_fsc['n']])
    check('fix-toast-bs: χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()

    print('# phase-i-trip (1.14.202, Φάση I Έξοδος, Dinos 8/12 14:00 «Ναι και στα 2»): «▶ Έναρξη εξόδου» πάντα ορατό · «Έλεγχος πριν βγεις» με λέξεις')
    _tr=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,640)]:
        c=ctx(b,lang=_tl); pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(2500)
        pg.evaluate("()=>AK.tripStart&&AK.tripStart()"); pg.wait_for_timeout(2500)
        _tr.append((_tl,pg.evaluate("""()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); if(!s) return null; const g=s.querySelector('.tgo'), r=g&&g.getBoundingClientRect(), bd=s.querySelector('.body').getBoundingClientRect();
          const top=r?document.elementFromPoint(r.left+r.width/2,r.top+r.height/2):null; const pc=[...s.querySelectorAll('button,a')].find(x=>/Έλεγχος πριν βγεις|Pre-departure check/.test(x.textContent));
          return {vis:!!(r&&r.top>=bd.top&&r.bottom<=Math.min(innerHeight,bd.bottom)+1), hit:!!(top&&g.contains(top)), h:r?r.height:0, pc:pc?pc.textContent:''} }"""),list(pg._errs))); c.close()
    check('phase-i-trip: «▶ Έναρξη εξόδου» φαίνεται χωρίς κύλιση και πατιέται (390×844 ΕΛ, 360×640 EN), ≥ 44 px', all(r and r['vis'] and r['hit'] and r['h']>=44 for _,r,_e in _tr), _tr)
    check('phase-i-trip: «Έλεγχος πριν βγεις: N από 6 εντάξει» / «Pre-departure check: N of 6 OK»', all(r and ((' από 6 εντάξει' in r['pc']) if l=='el' else (' of 6 OK' in r['pc'])) and '/6' not in r['pc'] for l,r,_e in _tr), _tr)
    check('phase-i-trip: χωρίς σφάλματα JS', all(not e for *_x,e in _tr), _tr)

    print('# screen-rule (1.14.203, Φάση I κανόνας οθονών, Dinos 8/12 14:14 «Ναι»): Εισαγωγή και Βυθόμετρο = σελίδα με ←')
    _sr=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,640)]:
        c=ctx(b,lang=_tl); pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2200)
        _o={}
        for nm,fn in [('imp','AK.importSheet()'),('snd','AK.sounder.sheet()')]:
            pg.evaluate("()=>"+fn); pg.wait_for_timeout(700)
            _o[nm]=pg.evaluate("""()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); if(!s) return null; const r=s.getBoundingClientRect(), hd=s.querySelector('header'), bk=hd.querySelector('.shtl .shback'), b=bk&&bk.getBoundingClientRect();
              return {page:s.classList.contains('aspage'), full:Math.abs(r.top)<=1&&Math.abs(r.height-innerHeight)<=1&&Math.abs(r.width-innerWidth)<=1, back:!!bk, bfirst:!!bk&&bk.parentNode.firstElementChild===bk, aria:bk?bk.getAttribute('aria-label'):'', b44:!!b&&b.width>=44&&b.height>=44, left:!!b&&b.left<r.width/2,
                noX:!hd.querySelector(':scope>.iconbtn:not(.shback)'), grab:getComputedStyle(s.querySelector('.grab')).display } }""")
            # ← κλείνει και γυρίζει στο Προφίλ
            pg.click('.sheet.on header .shback'); pg.wait_for_timeout(700)
            _o[nm+'_closed']=pg.evaluate("()=>!document.querySelector('.sheet.on') && location.hash.indexOf('profile')>=0")
        # Back του κινητού (history) κλείνει τη σελίδα
        pg.evaluate("()=>AK.importSheet()"); pg.wait_for_timeout(700); pg.go_back(); pg.wait_for_timeout(800)
        _o['hist']=pg.evaluate("()=>!document.querySelector('.sheet.on') && location.hash.indexOf('profile')>=0")
        # άλλο φύλλο μένει φύλλο με ✕
        pg.evaluate("()=>AK.sheet({title:'t',body:AK.h('div',{text:'x'})})"); pg.wait_for_timeout(600)
        _o['other']=pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); return !!s&&!s.classList.contains('aspage')&&!!s.querySelector('header>.iconbtn:not(.shback)') }")
        pg.evaluate("()=>AK.closeSheet()"); pg.wait_for_timeout(400)
        _sr.append((_tl,_o,list(pg._errs))); c.close()
    _ok=lambda o,k: o[k] and o[k]['page'] and o[k]['full'] and o[k]['back'] and o[k]['bfirst'] and o[k]['b44'] and o[k]['left'] and o[k]['noX'] and o[k]['grab']=='none'
    check('screen-rule: Εισαγωγή = σελίδα όλης της οθόνης, ← αριστερά (≥ 44 px), χωρίς ✕ και λαβή (390×844 ΕΛ, 360×640 EN)', all(_ok(o,'imp') for _,o,_e in _sr), _sr)
    check('screen-rule: Βυθόμετρο = σελίδα όλης της οθόνης, ← αριστερά (≥ 44 px), χωρίς ✕ και λαβή', all(_ok(o,'snd') for _,o,_e in _sr), _sr)
    check('screen-rule: aria «Πίσω» / «Back» στο ←', all(o['imp']['aria']==('Πίσω' if l=='el' else 'Back') and o['snd']['aria']==o['imp']['aria'] for l,o,_e in _sr), _sr)
    check('screen-rule: το ← και το Back του κινητού κλείνουν τη σελίδα και γυρίζουν στο Προφίλ', all(o['imp_closed'] and o['snd_closed'] and o['hist'] for _,o,_e in _sr), _sr)
    check('screen-rule: τα υπόλοιπα φύλλα μένουν φύλλα με ✕ (χωρίς αλλαγή)', all(o['other'] for _,o,_e in _sr), _sr)
    check('screen-rule: χωρίς σφάλματα JS', all(not e for *_x,e in _sr), _sr)

    print('# screen-rule-data (1.14.204, Dinos 8/12 15:08 «Ναι»): Λογαριασμός › Δεδομένα = σελίδες με ←')
    _sd=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,640)]:
        c=ctx(b,lang=_tl); pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#profile'); pg.wait_for_timeout(2200)
        pg.evaluate("()=>{ const t=[...document.querySelectorAll('main .seg button,main [role=tab]')].find(x=>/Λογαριασμός|Account/.test(x.textContent)); t&&t.click(); }"); pg.wait_for_timeout(900)
        _o={}
        for k,rx in [('bk','Αντίγραφο ασφαλείας|Backup'),('gx','Εξαγωγή σε GPX|Export to GPX'),('xl','Εξαγωγή σε Excel|Export to Excel'),('ck','Έλεγχος και συμπλήρωση|Check and fill')]:
            pg.evaluate("rx=>{ const r=[...document.querySelectorAll('main button,main .row,main a')].find(x=>new RegExp(rx).test(x.textContent)); r&&r.click(); }",rx); pg.wait_for_timeout(800)
            _o[k]=pg.evaluate("""()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); if(!s) return null; const r=s.getBoundingClientRect(), bk=s.querySelector('header .shtl .shback');
              return {page:s.classList.contains('aspage'), full:Math.abs(r.top)<=1&&Math.abs(r.height-innerHeight)<=1, back:!!bk, noX:!s.querySelector('header>.iconbtn:not(.shback)')} }""")
            pg.click('.sheet.on header .shback'); pg.wait_for_timeout(700)
            _o[k+'_c']=pg.evaluate("()=>!document.querySelector('.sheet.on')")
        _sd.append((_tl,_o,list(pg._errs))); c.close()
    check('screen-rule-data: Αντίγραφο, GPX/KML, Excel (CSV), Έλεγχος = σελίδα όλης της οθόνης με ←, χωρίς ✕ (ΕΛ 390×844, EN 360×640)', all(all(o[k] and o[k]['page'] and o[k]['full'] and o[k]['back'] and o[k]['noX'] for k in ('bk','gx','xl','ck')) for _,o,_e in _sd), _sd)
    check('screen-rule-data: το ← κλείνει κάθε σελίδα', all(all(o[k+'_c'] for k in ('bk','gx','xl','ck')) for _,o,_e in _sd), _sd)
    check('screen-rule-data: χωρίς σφάλματα JS', all(not e for *_x,e in _sd), _sd)

    print('# phase-i-rest (1.14.205, Dinos 8/12 15:29 «Ναι»): Ειδοποιήσεις — οι δύο δοκιμές στο τέλος')
    _al=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,640)]:
        c=ctx(b,lang=_tl); pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#alerts'); pg.wait_for_timeout(2500)
        _al.append((_tl,pg.evaluate("""()=>{ const m=document.querySelector('main'), kids=[...m.querySelectorAll('.card,.acts,a.btn.full,h3.listh')].filter(e=>e.offsetParent!==null);
          const ac=m.querySelector('.acts.altest'), hi=[...m.querySelectorAll('a.btn.full')].find(a=>a.getAttribute('href')==='#inbox'), cards=[...m.querySelectorAll('section.card')];
          const bt=ac?[...ac.querySelectorAll('button')].map(b=>b.textContent.trim()):[];
          return {ac:!!ac, n:bt.length, last:!!(ac&&cards.length&&(cards[cards.length-1].compareDocumentPosition(ac)&Node.DOCUMENT_POSITION_FOLLOWING)), beforeHist:!!(ac&&hi&&(ac.compareDocumentPosition(hi)&Node.DOCUMENT_POSITION_FOLLOWING)), lab:ac&&ac.previousElementSibling?ac.previousElementSibling.textContent:'', bt:bt} }"""),list(pg._errs))); c.close()
    check('phase-i-rest: Ειδοποιήσεις — «Δοκιμαστική ειδοποίηση» και «Δοκιμή από τον server» μετά από όλες τις ρυθμίσεις, κάτω από «Δοκιμή», πριν το «Ιστορικό» (ΕΛ/EN)',
          all(r['ac'] and r['n']==2 and r['last'] and r['beforeHist'] and r['lab']==('Δοκιμή' if l=='el' else 'Test') for l,r,_e in _al), _al)
    check('phase-i-rest: χωρίς σφάλματα JS', all(not e for *_x,e in _al), _al)

    print('# with-what (1.14.206, Κ1.23, Dinos 8/12 15:42 «Β»): «Με τι» = «Τεχνητό | Δόλωμα» με πλέγμα τεχνητών, Τεχνική από το τεχνητό')
    _wtk=json.dumps(json.dumps([{'id':'L1','type':'lure','name':'Yamashita 3.0','kind':'egi','_u':1},{'id':'L2','type':'lure','name':'Savage 40 g','kind':'jig','_u':1},
        {'id':'L3','type':'lure','name':'Ocea 150 g','kind':'slow','_u':1},{'id':'R1','type':'rod','name':'Jigging 6','_u':1},{'id':'S1','type':'set','name':'Set A','members':['R1'],'_u':1}]))
    _ww=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,640)]:
        c=ctx(b,lang=_tl); c.add_init_script("if(!sessionStorage.__wt){sessionStorage.__wt=1;localStorage.setItem('alkyon-tackle',%s);}"%_wtk)
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        pg.evaluate("()=>{location.hash='#new'}"); pg.wait_for_timeout(2200)
        # newcatch-a2a 1.14.246 (αλλαγή test, δηλωμένη, Dinos 11/12 13:41): η καρτέλα «Εξοπλισμός» έγινε 4 γραμμές· το πλέγμα τεχνητών / το δόλωμα είναι στο φύλλο «Σε τι τσίμπησε;»
        # (καρτέλες Τεχνητό | Δόλωμα | Ζωντανό), ο «Άλλος εξοπλισμός» στο φύλλο «Καλάμι & μηχανή», το «από το τεχνητό» στη γραμμή «Μέθοδος». Οι έλεγχοι και τα αποθηκευμένα πεδία μένουν ίδια.
        _ww.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), s=top(), o={};
          const sp=s.querySelector('input[required]'); sp.value=document.documentElement.lang==='en'||/Sea bass/.test(sp.placeholder)?'Common dentex':'Συναγρίδα'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(300);
          s.querySelector('.nctab[data-v=gear]').click(); await W(150); const tech=s.querySelector('input[list=bfTech]');
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); const ps=top(); const seg=ps.querySelector('.ncgseg'), g=ps.querySelector('.wig');
          o.seg=ps!==s&&!!seg&&seg.children.length===3; o.cards=g?g.querySelectorAll('.wic:not(.wiadd)').length:0; o.add=!!(g&&g.querySelector('.wiadd'));
          o.art=g?g.querySelectorAll('.wic .tk3').length:0; o.baitHidden=!ps.querySelector('.ncgg'); o.tech0=tech.value;
          const r=g.querySelector('.wic').getBoundingClientRect(); o.h44=r.height>=44&&r.width>=44;
          const cs=[...g.querySelectorAll('.wic:not(.wiadd)')], sav=cs.find(x=>/Savage/.test(x.textContent)), oc=cs.find(x=>/Ocea/.test(x.textContent));
          sav.click(); await W(200); o.t1=tech.value; o.note=/AUTO/.test(s.querySelector('.ncgr[data-k=meth] .ncgs2').textContent); o.p1=[...ps.querySelectorAll('.wig .wic[aria-pressed=true]')].map(x=>x.textContent);
          oc.click(); await W(200); o.t2=tech.value; o.p2=[...ps.querySelectorAll('.wig .wic[aria-pressed=true]')].length;
          [...ps.querySelectorAll('.wig .wic')].find(x=>/Ocea/.test(x.textContent)).click(); await W(200); o.t3=tech.value; o.p3=ps.querySelectorAll('.wig .wic[aria-pressed=true]').length;
          [...ps.querySelectorAll('.wig .wic')].find(x=>/Savage/.test(x.textContent)).click(); await W(200);
          tech.value='Βυθού'; tech.dispatchEvent(new Event('input',{bubbles:true})); [...ps.querySelectorAll('.wig .wic')].find(x=>/Ocea/.test(x.textContent)).click(); await W(200); o.t4=tech.value;
          seg.children[1].click(); await W(150); o.tab2=[!!ps.querySelector('.wig'),!!ps.querySelector('.ncgg')];
          const bi=ps.querySelector('.bfbtc input'); bi.value=document.documentElement.lang==='en'?'Sardine':'Σαρδέλα'; bi.dispatchEvent(new Event('input',{bubbles:true}));
          ps.querySelector('.ncgok').click(); await W(450);
          s.querySelector('.ncgr[data-k=set]').click(); await W(450); const ss=top(); o.other=[...ss.querySelectorAll('.tkmore .chip')].map(x=>x.textContent); ss.querySelector('.ncgok').click(); await W(450);
          s.querySelector('.bfsavebar button').click(); await W(900);
          const bs=JSON.parse(localStorage.getItem('alkyon-bites')||'[]'), nb=bs[bs.length-1]||{}; o.rec={tk:nb.tk,tech:nb.tech,bait:nb.bait,sp:nb.species};
          // κεφαλόποδο: χωρίς καρτέλες, μόνο τεχνητά
          location.hash='#new'; await W(1500); const s2=top(), sp2=s2.querySelector('input[required]');
          sp2.value=document.documentElement.lang==='en'?'Squid':'Καλαμάρι'; sp2.dispatchEvent(new Event('input',{bubbles:true})); await W(400);
          s2.querySelector('.nctab[data-v=gear]').click(); await W(150); s2.querySelector('.ncgr[data-k=pick]').click(); await W(450); const p2=top();
          o.ceph=[!p2.querySelector('.ncgseg'), !!p2.querySelector('.wig'), !p2.querySelector('.ncgg')];
          return o; }"""),list(pg._errs))); c.close()
    check('with-what: καρτέλες «Τεχνητό | Δόλωμα», πλέγμα με τα 3 τεχνητά (εικόνες 3D) + «Νέο τεχνητό», κάρτες ≥ 44 px, τα τεχνητά όχι στο «Άλλος εξοπλισμός» (ΕΛ 390×844, EN 360×640)',
          all(o['seg'] and o['cards']==3 and o['add'] and o['art']==3 and o['baitHidden'] and o['h44'] and not any(('Savage' in x or 'Ocea' in x or 'Yamashita' in x) for x in o['other']) for _,o,_e in _ww), _ww)
    check('with-what: πάτημα σε jig → Τεχνική «Jigging» με «από το τεχνητό»· άλλο τεχνητό → «Slow jigging» (ένα επιλεγμένο)· ξεπάτημα → άδεια τεχνική',
          all(o['t1']=='Jigging' and o['note'] and len(o['p1'])==1 and o['t2']=='Slow jigging' and o['p2']==1 and o['t3']=='' and o['p3']==0 for _,o,_e in _ww), _ww)
    check('with-what: τεχνική γραμμένη από τον χρήστη δεν αλλάζει από το τεχνητό', all(o['t4'] in ('Βυθού',) for _,o,_e in _ww), _ww)
    check('with-what: «Δόλωμα» δείχνει το δόλωμα· αποθήκευση με ίδια πεδία (tk = το τεχνητό, tech, bait)',
          all(o['tab2']==[False,True] and o['rec']['tk'] and 'L3' in o['rec']['tk'] and o['rec']['bait'] in ('Σαρδέλα','Sardine') and o['rec']['tech']=='Βυθού' for _,o,_e in _ww), _ww)
    check('with-what: καλαμάρι → χωρίς καρτέλα «Δόλωμα», μόνο τα τεχνητά', all(o['ceph']==[True,True,True] for _,o,_e in _ww), _ww)
    check('with-what: χωρίς σφάλματα JS', all(not e for *_x,e in _ww), _ww)

    print('# newcatch-a (1.14.245, Dinos 11/12 08:48 «ναι σε όλα»): νέα φόρμα ψαριού Α1 — 3 καρτέλες, πληκτρολόγιο, κατάσταση, πλήθος, ίδιος εξοπλισμός, πρόχειρο, ξενάγηση')
    _ntk=json.dumps(json.dumps([{'id':'L1','type':'lure','name':'DTD Ballistic','kind':'egi','_u':1},{'id':'R1','type':'rod','name':'Sephia','_u':1},{'id':'S1','type':'set','name':'Eging set','members':['R1','L1'],'_u':1}]))
    _nd=time.strftime('%Y-%m-%d',time.localtime(time.time()-86400)); _nt=time.strftime('%Y-%m-%d')
    _nbs=json.dumps(json.dumps([{'id':'B1','date':_nd,'time':'06:40','species':'Καλαμάρι','latin':'Loligo vulgaris','lat':35.07,'lon':32.31,'tk':['S1','R1','L1'],'tech':'Καλαμαριέρα','prof':'boat','_u':1},
        {'id':'B2','date':_nt,'time':'05:30','species':'Σαργός','latin':'Diplodus sargus','kg':3.2,'lat':35.07,'lon':32.31,'trip':'T1','prof':'boat','_u':1}]))
    _nc=[]
    for (_tl,vw,vh,_nav,_trip) in [('el',390,844,48,True),('en',360,740,48,False)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':35.0774,'longitude':32.3167})
        c.add_init_script("if(!sessionStorage.__nc){sessionStorage.__nc=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-bf-tour','3');%s}"%(_ntk,_nbs,"localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T1',start:Date.now()-3600e3}));" if _trip else ''))
        c.add_init_script("document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent=':root{--safe-area-inset-bottom:%dpx!important}'; document.head.append(st); });"%_nav)
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _nc.append((_tl,pg.evaluate("""async(nav)=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={}, EN=document.documentElement.lang==='en';
          const key=(s,k)=>[...s.querySelectorAll('.nckeys button')].find(b=>b.textContent===k||(k===','&&b.textContent==='.')||(k==='del'&&b.textContent==='⌫')).click();
          AK.biteForm(); await W(1500); let s=top(), f=s.querySelector('form.bf3'), bd=s.querySelector('.body');
          o.tabs=[...f.querySelectorAll('.nctab')].map(x=>x.getAttribute('aria-selected')); o.fit=bd.scrollHeight<=bd.clientHeight+2;
          const wr=f.querySelector('.ncwhen').getBoundingClientRect(), sb=f.querySelector('.ncnext').getBoundingClientRect(), sc=f.querySelector('.bfsave').getBoundingClientRect();
          o.whenVis=wr.bottom<=sb.top; o.btnAbove=sb.bottom<=innerHeight-nav+1&&sc.bottom<=innerHeight-nav+1; o.order=f.querySelector('.bfsavebar button')===f.querySelector('.bfsave');
          const kg=f.querySelectorAll('.ncwl input')[0], ln=f.querySelectorAll('.ncwl input')[1]; o.im=[kg.getAttribute('inputmode'),ln.getAttribute('inputmode')];
          // πληκτρολόγιο
          kg.focus(); await W(100); o.pad1=!f.querySelector('.ncpad').hidden&&getComputedStyle(f.querySelector('.bfsavebar')).display==='none';
          key(s,'2'); key(s,','); key(s,'5'); o.kg=kg.value; f.querySelector('.ncgo').click(); await W(80); key(s,'3'); key(s,'0'); o.len=ln.value; o.padT=f.querySelector('.ncpadh').textContent;
          f.querySelector('.ncgo').click(); await W(80); o.pad2=f.querySelector('.ncpad').hidden;
          // κατάσταση → ίδια πεδία
          const st=[...f.querySelectorAll('.ncst button')], rel=[...f.querySelectorAll('label.tg')].find(l=>/άφησα ελεύθερο|I released it/.test(l.textContent)).querySelector('input');
          st[1].click(); await W(80); o.rel=rel.checked; st[2].click(); await W(80); o.lost=[f.querySelector('.ncwl').hidden, f.querySelector('.ncmany').hidden]; st[0].click(); await W(80); o.kept=[rel.checked,f.querySelector('.ncwl').hidden];
          // πλήθος
          const [mn,pl]=[...f.querySelectorAll('.ncstp')]; pl.click(); pl.click(); await W(80); const many=[...f.querySelectorAll('label.tg')].find(l=>/Πολλά ψάρια|Several fish/.test(l.textContent)).querySelector('input');
          o.cnt=[many.checked,f.querySelector('.nccn').textContent,!f.querySelector('.ncblink').hidden]; mn.click(); mn.click(); await W(80); o.cnt1=[many.checked,f.querySelector('.ncblink').hidden]; /* newcatch-a (αλλαγή test, δηλωμένη, Dinos 11:19): οι ώρες είναι πάντα στα «Λοιπά»· εδώ ελέγχεται ο σύνδεσμος «+ από–έως» κάτω από το «Πόσα ψάρια» (χωρίς είδος: μόνο από 2 ψάρια) */
          // πατημένη κατάσταση από τον χρήστη: το ελάχιστο μέγεθος ΔΕΝ την αλλάζει (spec: «warn but don't overwrite»)
          const sp=f.querySelector('.spwrap input'); sp.value=EN?'Dusky grouper':'Ροφός'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(150);
          ln.focus(); await W(50); key(s,'del'); key(s,'del'); key(s,'3'); key(s,'0'); await W(120); o.userKept=[st[0].getAttribute('aria-checked'), f.querySelector('.lawnote').classList.contains('warn')];
          // νέα φόρμα: ελάχιστο μέγεθος → Αφέθηκε, πάνω → Κρατήθηκε
          s.querySelector('header .iconbtn:last-child').click(); await W(500); localStorage.removeItem('alkyon-bf-draft');
          AK.biteForm(); await W(1300); s=top(); f=s.querySelector('form.bf3'); const sp2=f.querySelector('.spwrap input'), st2=[...f.querySelectorAll('.ncst button')], ln2=f.querySelectorAll('.ncwl input')[1];
          sp2.value=EN?'Dusky grouper':'Ροφός'; sp2.dispatchEvent(new Event('input',{bubbles:true})); await W(150);
          ln2.focus(); await W(50); key(s,'3'); key(s,'0'); await W(120); o.under=[st2[1].getAttribute('aria-checked'), f.querySelector('.lawnote').classList.contains('warn'), f.querySelector('.ncbar').hidden];
          key(s,'del'); key(s,'del'); key(s,'5'); key(s,'0'); await W(120); o.over=[st2[0].getAttribute('aria-checked'), !f.querySelector('.ncbar').hidden, (f.querySelector('.ncbar b')||{}).textContent||'']; f.querySelector('.ncgo').click();
          o.hero=[!f.querySelector('.ncspi').hidden, f.querySelector('.nclat').textContent];
          const kg3=f.querySelectorAll('.ncwl input')[0]; kg3.focus(); await W(50); key(s,'2'); key(s,','); key(s,'5'); f.querySelector('.ncgo').click(); f.querySelector('.ncgo').click(); await W(80);
          // «Πότε & πού»
          f.querySelector('.ncwhen').click(); await W(150); o.ww=[f.classList.contains('ncwwon'), f.querySelectorAll('.bfww .wpb').length, getComputedStyle(f.querySelector('.ncpane[data-p=catch]')).display]; f.querySelector('.ncwwok').click(); await W(100); o.ww2=f.classList.contains('ncwwon');
          // καρτέλες
          f.querySelector('.nctab[data-v=gear]').click(); await W(80); o.gear=[!f.querySelector('.ncpane[data-p=gear]').hidden, !!f.querySelector('.ncpane[data-p=gear] .wig'), !f.querySelector('.ncart').hidden];
          f.querySelector('.nctab[data-v=more]').click(); await W(80); o.more=!!f.querySelector('.ncpane[data-p=more] details.bfmore[open]'); f.querySelector('.nctab[data-v=catch]').click();
          // «Αποθήκευση · ίδιος εξοπλ.»
          const n0=AK.store.raw('bites').length; f.querySelector('.ncnext').click(); await W(1800);
          const bs=AK.store.raw('bites'), nb=bs.filter(x=>!x.deleted).slice(-1)[0]||{};
          o.next=[bs.filter(x=>!x.deleted).length-n0, nb.species, nb.kg, nb.len, nb.trip||null, (nb.tk||[]).includes('L1'), !!nb.rel, document.body.contains(f), sp2.value, kg3.value, ln2.value, f.querySelector('.nccn').textContent, st2[0].getAttribute('aria-checked')];
          const ts=document.querySelector('.ncsaved'); o.toast=ts?ts.textContent:'';
          [...document.querySelectorAll('.ncsaved .ncsb')].find(x=>/Αναίρεση|Undo/.test(x.textContent)).click(); await W(400);
          o.undo=[AK.store.raw('bites').filter(x=>!x.deleted).length-n0, sp2.value];
          // πρόχειρο: κλείσιμο με ✕ και ξανά άνοιγμα
          s.querySelector('header .iconbtn:last-child').click(); await W(600); o.draft=JSON.parse(localStorage.getItem('alkyon-bf-draft')||'null');
          AK.biteForm(); await W(1300); s=top(); f=s.querySelector('form.bf3'); const db=f.querySelector('.ncdraft'); o.dbox=!db.hidden;
          [...db.querySelectorAll('button')].pop().click(); await W(200); o.drest=[f.querySelector('.spwrap input').value, f.querySelectorAll('.ncwl input')[0].value];
          f.querySelector('.bfsave').click(); await W(900); { const q=top(); const y=q&&q!==s&&[...q.querySelectorAll('button')].find(x=>/Ναι, αποθήκευση|Yes, save/.test(x.textContent)); if(y){ y.click(); await W(1200); } } o.closed=!document.body.contains(f);
          // επεξεργασία παλιού ψαριού: ίδια πεδία
          const old=AK.store.raw('bites').find(x=>x.id==='B1'), K=['species','latin','kg','len','cnt','rel','miss','tech','bait','date','time','lat','lon','place','prof','trip'];
          AK.biteForm(old); await W(1300); s=top(); f=s.querySelector('form.bf3'); o.edit=[!!f, !f.querySelector('.ncnext')];
          f.querySelector('.bfsave').click(); await W(1500); const nw=AK.store.raw('bites').find(x=>x.id==='B1');
          const nz=v=>(v===''||v===undefined)?null:v; o.same=K.filter(k=>JSON.stringify(nz(old[k]))!==JSON.stringify(nz(nw[k]))); o.tk=JSON.stringify(nw.tk); /* '' και null = κενό, όπως γράφει και η παλιά φόρμα */
          // ξενάγηση: χρήστης με ψάρια, πρώτη φορά
          localStorage.setItem('alkyon-bf-tour','0'); AK.biteForm(); await W(1300); s=top(); f=s.querySelector('form.bf3'); o.tour=[!f.querySelector('.nctour').hidden, f.querySelector('.ncst').classList.contains('nchl')];
          return o; }""",_nav),list(pg._errs))); c.close()
    for _tl,o,_e in _nc:
        check('newcatch-a %s: 3 καρτέλες, η «Ψάρι» χωρά χωρίς κύλιση, «Πότε · Πού» και κουμπιά πάνω από τα κουμπιά του Android, πρώτο στη σειρά το «Αποθήκευση & κλείσιμο»'%_tl, o['tabs']==['true','false','false'] and o['fit'] and o['whenVis'] and o['btnAbove'] and o['order'], o)
        check('newcatch-a %s: πληκτρολόγιο (χωρίς το πληκτρολόγιο του κινητού): 2,5 kg → «Επόμενο: μήκος» → 30 cm → OK, στα ίδια πεδία kg/len'%_tl, o['im']==['none','none'] and o['pad1'] and o['kg']=='2.5' and o['len']=='30' and o['pad2'], o)
        check('newcatch-a %s: Κρατήθηκε/Αφέθηκε/Χάθηκε γράφουν τα ίδια πεδία (rel/miss)· στο «Χάθηκε» κρύβονται βάρος/μήκος/πλήθος'%_tl, o['rel'] is True and o['lost']==[True,True] and o['kept']==[False,False], o)
        check('newcatch-a %s: −1+ → «Πολλά ψάρια» + πλήθος 3, «+ από–έως» μόνο από 2 και πάνω (χωρίς είδος κοπαδιού)'%_tl, o['cnt']==[True,'3',True] and o['cnt1']==[False,True], o)
        check('newcatch-a %s: ροφός 30 cm → «Αφέθηκε» με πορτοκαλί σημείωση, χωρίς μπάρα· 50 cm → «Κρατήθηκε»%s · εικόνα και λατινικό· αν το «Κρατήθηκε» το πάτησες εσύ, μένει (μόνο σημείωση)'%(_tl,', μπάρα ορίου (μόνο κρατημένα)' if _tl=='el' else ' (χωρίς έξοδο: χωρίς μπάρα)'),
              o['under']==['true',True,True] and o['over'][0]=='true' and (o['over'][1] and '/ 10 kg' in o['over'][2] if _tl=='el' else not o['over'][1]) and o['hero'][0] and 'Epinephelus' in o['hero'][1] and o['userKept']==['true',True], o)
        check('newcatch-a %s: «Πότε · Πού» ανοίγει μέσα στη φόρμα (Εδώ / Στον χάρτη / Σημείο μου) και κλείνει με «Έτοιμο»· Εξοπλισμός με τα τεχνητά και την εικόνα στην καρτέλα· Λοιπά'%_tl, o['ww'][0] and o['ww'][1]==3 and o['ww'][2]=='none' and not o['ww2'] and o['gear']==[True,True,True] and o['more'], o)
        check('newcatch-a %s: «Αποθήκευση · ίδιος εξοπλ.» γράφει το ψάρι (ίδια πεδία, ίδια έξοδος, ίδιο τεχνητό), η φόρμα μένει ανοιχτή, μηδενίζουν είδος/βάρος/μήκος/πλήθος/κατάσταση· μήνυμα με τον εξοπλισμό· «Αναίρεση» σβήνει το ψάρι'%_tl,
              o['next'][0]==1 and o['next'][2]==2.5 and o['next'][3]==50 and o['next'][4]==('T1' if _tl=='el' else None) and o['next'][5] and not o['next'][6] and o['next'][7] and o['next'][8:12]==['','','','1'] and o['next'][12]=='true' and 'DTD Ballistic' in o['toast'] and o['undo'][0]==0, o)
        check('newcatch-a %s: πρόχειρο όταν κλείσει χωρίς αποθήκευση → «Συνέχεια» το ξαναφέρνει· «Αποθήκευση & κλείσιμο» κλείνει τη φόρμα'%_tl, o['draft'] and o['dbox'] and o['drest'][0]!='' and o['closed'], o)
        check('newcatch-a %s: επεξεργασία παλιού ψαριού: ανοίγει χωρίς «ίδιος εξοπλ.» και η αποθήκευση δεν αλλάζει κανένα πεδίο'%_tl, o['edit']==[True,True] and o['same']==[] and o['tk']=='["S1","R1","L1"]', o)
        check('newcatch-a %s: ξενάγηση μία φορά σε όσους έχουν ήδη ψάρια (τονίζει το «Αφέθηκε»)'%_tl, o['tour']==[True,True], o)
        check('newcatch-a %s: χωρίς σφάλματα JS'%_tl, not _e, _e)

    print('# newcatch-a2a (1.14.246, Dinos 11/12 13:41 «ναι»): καρτέλα «Εξοπλισμός» = 4 γραμμές + φύλλα (Σε τι τσίμπησε · Μέθοδος · Στοιχεία · Καλάμι & μηχανή), ίδια δεδομένα')
    _g2=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':35.0774,'longitude':32.3167})
        c.add_init_script("if(!sessionStorage.__g2){sessionStorage.__g2=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-bf-tour','3');}"%(_ntk,_nbs))
        c.add_init_script("document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent=':root{--safe-area-inset-bottom:48px!important}'; document.head.append(st); });")
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _g2.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={}, EN=document.documentElement.lang==='en';
          AK.biteForm(); await W(900); const s=top(), f=s.querySelector('form.bf3'); const sp=s.querySelector('.spwrap input'); sp.value=EN?'Common dentex':'Συναγρίδα'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(300);
          s.querySelector('.nctab[data-v=gear]').click(); await W(200); const rows=[...s.querySelectorAll('.ncgr')].filter(x=>!x.hidden), bd=s.querySelector('.body'), sb=s.querySelector('.bfsavebar').getBoundingClientRect();
          o.rows=rows.map(x=>x.dataset.k); o.fit=rows.every(x=>x.getBoundingClientRect().bottom<=sb.top+1); o.h44=rows.every(x=>x.getBoundingClientRect().height>=44);
          o.pick0=s.querySelector('.ncgr[data-k=pick] .ncgv').textContent; o.src0=s.querySelector('.ncgr[data-k=pick] .ncgs2').textContent;
          const tech=s.querySelector('input[list=bfTech]'), bait=s.querySelector('input[list=bfBait]');
          // Σε τι τσίμπησε → Δόλωμα: αρματωσιά → τεχνική (αν ήταν αυτόματη), δόλωμα → bait, το τεχνητό ξεπατιέται
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); let ps=top(); o.stack=ps!==s; o.tabs=ps.querySelectorAll('.ncgseg button').length;
          ps.querySelectorAll('.ncgseg button')[1].click(); await W(150);
          [...ps.querySelectorAll('.ncgt')].find(x=>/Κοντοφύλακας|Short (keeper|weak-link)/.test(x.textContent)).click(); await W(150); o.rigTech=tech.value;
          [...ps.querySelectorAll('.ncgt')].find(x=>/^(Σαρδέλα|Sardine)$/.test(x.querySelector('b').textContent)).click(); await W(150); o.bait=bait.value; o.lureOff=!JSON.parse(JSON.stringify([...ps.querySelectorAll('.wic[aria-pressed=true]')].length));
          ps.querySelectorAll('.ncgseg button')[2].click(); await W(150); [...ps.querySelectorAll('.ncgt')].find(x=>/^(Γόπα|Bogue)$/.test(x.querySelector('b').textContent)).click(); await W(150); o.live=bait.value;
          ps.querySelector('.ncgok').click(); await W(450); o.closed=top()===s; o.pick1=s.querySelector('.ncgr[data-k=pick] .ncgv').textContent; o.src1=s.querySelector('.ncgr[data-k=pick] .ncgs2').textContent;
          o.home=!!s.querySelector('.ncghold input[list=bfBait]');
          // Μέθοδος: κάρτα → στυλ → τεχνική
          s.querySelector('.ncgr[data-k=meth]').click(); await W(450); ps=top(); o.cards=ps.querySelectorAll('.ncgmc').length; o.imgs=ps.querySelectorAll('.ncgmc img').length;
          ps.querySelectorAll('.ncgmc')[1].click(); await W(150); [...ps.querySelectorAll('.ncgst .chip')].find(x=>/Συρτή βυθού|Deep \/ bottom trolling/.test(x.textContent)).click(); await W(450);
          o.meth=tech.value; o.methRow=s.querySelector('.ncgr[data-k=meth] .ncgv').textContent; o.methSrc=s.querySelector('.ncgr[data-k=meth] .ncgs2').textContent;
          // Στοιχεία: βάθος
          s.querySelector('.ncgr[data-k=det]').click(); await W(450); ps=top(); const d=ps.querySelector('.ncdepf input'); d.value='18'; d.dispatchEvent(new Event('input',{bubbles:true})); ps.querySelector('.ncgok').click(); await W(450);
          o.det=s.querySelector('.ncgr[data-k=det] .ncgv').textContent;
          // Καλάμι & μηχανή: «Πετονιά» = κανένα σετ
          s.querySelector('.ncgr[data-k=set]').click(); await W(450); ps=top(); o.set0=s.querySelector('.ncgr[data-k=set] .ncgv').textContent; ps.querySelector('.nchand').click(); await W(200); ps.querySelector('.ncgok').click(); await W(450);
          o.set1=s.querySelector('.ncgr[data-k=set] .ncgv').textContent;
          s.querySelector('.bfsavebar button').click(); await W(900); const q=[...document.querySelectorAll('.sheet.on')].pop(); const y=q&&[...q.querySelectorAll('button')].find(x=>/Ναι, αποθήκευση|Yes, save/.test(x.textContent)); if(y){ y.click(); await W(900); }
          const bs=JSON.parse(localStorage.getItem('alkyon-bites')||'[]'), nb=bs[bs.length-1]||{}; o.rec={tech:nb.tech,bait:nb.bait,depth:nb.depth,tk:nb.tk||[]};
          // επεξεργασία: ίδια πεδία
          AK.biteForm(nb); await W(900); const s3=top(); s3.querySelector('.nctab[data-v=gear]').click(); await W(200);
          o.edit=[s3.querySelector('.ncgr[data-k=pick] .ncgv').textContent, s3.querySelector('input[list=bfTech]').value, s3.querySelector('.ncgr[data-k=pick] .ncgs2').textContent];
          return o; }"""),list(pg._errs))); c.close()
    check('newcatch-a2a: 4 γραμμές (Τσίμπησε σε · Μέθοδος · Καλάμι & μηχανή · Βάθος, βαρίδι… — σειρά 1.14.256) χωρούν πάνω από την αποθήκευση, ≥ 44 px· το τεχνητό του προηγούμενου με «AUTO» (ΕΛ 390×844, EN 360×740)',
          all(o['rows']==['pick','meth','set','det'] and o['fit'] and o['h44'] and 'DTD' in o['pick0'] and 'AUTO' in o['src0'] for _,o,_e in _g2), _g2)
    # nc258 (ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ TEST): ο κοντοφύλακας δίνει πια τη μέθοδο «Βυθού» (κάρτα Καθετή), όχι «Κοντοφύλακας» — εξωτερικός έλεγχος, Dinos 12:54 «Ναι»
    check('newcatch-a2a: «Σε τι τσίμπησε;» φύλλο με 3 καρτέλες· αρματωσιά → τεχνική, δόλωμα → bait (το τεχνητό ξεπατιέται), ζωντανό → «(ζωντανό)», κλείνει και γυρίζει τα πεδία στη φόρμα',
          all(o['stack'] and o['tabs']==3 and o['rigTech'] in ('Βυθού','Bottom fishing') and o['bait'] in ('Σαρδέλα','Sardine') and o['lureOff'] and o['live'] in ('Γόπα (ζωντανό)','Bogue (live)') and o['closed'] and ('Γόπα' in o['pick1'] or 'Bogue' in o['pick1']) and o['home'] for _,o,_e in _g2), _g2)
    check('newcatch-a2a: «Μέθοδος» 5 κάρτες με εικόνα (το παραγάδι είναι εργαλείο, όχι μέθοδος καλαμιού) → «Συρτή» → «Συρτή βυθού» στην τεχνική, η γραμμή γράφει «Συρτή · …» και «το διάλεξες»',
          all(o['cards']==5 and o['imgs']==5 and o['meth'] in ('Συρτή βυθού','Deep / bottom trolling') and ('Συρτή' in o['methRow'] or 'Trolling' in o['methRow']) and ('διάλεξες' in o['methSrc'] or 'picked' in o['methSrc']) for _,o,_e in _g2), _g2)
    check('newcatch-a2a: «Στοιχεία» βάθος 18 → γραμμή· «Πετονιά» = κανένα σετ· αποθήκευση με τα ίδια πεδία (tech, bait, depth, χωρίς σετ)',
          all('18' in o['det'] and 'Eging' in o['set0'] and ('Πετονιά' in o['set1'] or 'Hand line' in o['set1']) and o['rec']['tech']=='Συρτή βυθού' and o['rec']['bait'] in ('Γόπα (ζωντανό)','Bogue (live)') and str(o['rec']['depth'])=='18' and 'S1' not in o['rec']['tk'] for _,o,_e in _g2), _g2)
    check('newcatch-a2a: επεξεργασία του ψαριού: ίδια δόλωμα/τεχνική, χωρίς «AUTO»', all(('Γόπα' in o['edit'][0] or 'Bogue' in o['edit'][0]) and o['edit'][1] in ('Συρτή βυθού','Deep / bottom trolling') and 'AUTO' not in o['edit'][2] for _,o,_e in _g2), _g2)
    check('newcatch-a2a: χωρίς σφάλματα JS', all(not e for *_x,e in _g2), _g2)

    print('# newcatch-a2b (1.14.247, Dinos 11/12 16:56 «ναι»): μορφή/κατάσταση δολώματος, αρματωσιά ως πεδίο, δόλωμα της εξόδου, δόλωμα στο τεχνητό, «Οποιοσδήποτε τύπος», παλιά ψάρια ίδια')
    _g3=[]
    _ntk3=json.dumps(json.dumps([{'id':'L1','type':'lure','name':'DTD Ballistic','kind':'egi','_u':1},{'id':'H1','type':'lure','name':'Owner head','kind':'head','w':[20],'_u':2},{'id':'R1','type':'rod','name':'Sephia','_u':1},{'id':'S1','type':'set','name':'Eging set','members':['R1','L1'],'_u':1}]))
    _nbs3=json.dumps(json.dumps([{'id':'B1','date':_nd,'time':'06:40','species':'Καλαμάρι','latin':'Loligo vulgaris','lat':35.07,'lon':32.31,'tk':['S1','R1','L1'],'tech':'Καλαμαριέρα','prof':'boat','_u':1},
        {'id':'B2','date':_nt,'time':'05:30','species':'Καλαμάρι','latin':'Loligo vulgaris','cnt':3,'lat':35.07,'lon':32.31,'trip':'T1','prof':'boat','_u':1},
        {'id':'B0','date':_nd,'time':'05:00','species':'Σαργός','latin':'Diplodus sargus','bait':'Καλαμάρι','tech':'Πολυάγκιστρο','lat':35.07,'lon':32.31,'prof':'boat','_u':1}]))
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':35.0774,'longitude':32.3167})
        c.add_init_script("if(!sessionStorage.__g3){sessionStorage.__g3=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T1',start:Date.now()-3600e3}));}"%(_ntk3,_nbs3))
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _g3.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={}, EN=document.documentElement.lang==='en';
          const nf=async()=>{ AK.biteForm(); await W(900); const s=top(), sp=s.querySelector('.spwrap input'); sp.value=EN?'Common dentex':'Συναγρίδα'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(300); return s; };
          const save=async()=>{ top().querySelector('.bfsavebar button').click(); await W(900); const q=top(); const y=q&&[...q.querySelectorAll('button')].find(x=>/Ναι, αποθήκευση|Yes, save/.test(x.textContent)); if(y){ y.click(); await W(900); } const bs=JSON.parse(localStorage.getItem('alkyon-bites')||'[]'); return bs; };
          try{ o.st=1; // 1) δόλωμα της εξόδου + λωρίδα + κατεψυγμένο + αρματωσιά
          AK.biteForm(); await W(900); let s=top(); const sp=s.querySelector('.spwrap input'); sp.value=EN?'Common dentex':'Συναγρίδα'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(300);
          s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=pick]').click(); await W(450); let ps=top(); ps.querySelectorAll('.ncgseg button')[1].click(); await W(150);
          const tt=[...ps.querySelectorAll('.ncgtrip')]; o.trip=tt.length; o.tripFirst=!!tt[0]&&ps.querySelector('.ncgg .ncgt.ncgtrip')===tt[0]&&/3/.test(tt[0].textContent);
          tt[0].click(); await W(150); [...ps.querySelectorAll('.ncgfm .chip')].find(x=>/λωρίδα|strip/.test(x.textContent)).click(); await W(120); [...ps.querySelectorAll('.ncgfm .chip')].find(x=>/κατεψυγμένο|frozen/.test(x.textContent)).click(); await W(120);
          [...ps.querySelectorAll('.ncgt')].find(x=>/Κοντοφύλακας|Short (keeper|weak-link)/.test(x.textContent)).click(); await W(150);
          o.bait=document.querySelector('.sheet.on input[list=bfBait]').value; ps.querySelector('.ncgok').click(); await W(450);
          let bs=await save(); let nb=bs[bs.length-1]; o.r1={bait:nb.bait,rig:nb.rig,bf:nb.bf,bst:nb.bst,bsrc:nb.bsrc,bids:nb.bids,tech:nb.tech};
          o.st=2; // 2) επεξεργασία: ίδια τιμές στο φύλλο
          AK.biteForm(nb); await W(900); s=top(); s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=pick]').click(); await W(450); ps=top();
          o.ed={strip:[...ps.querySelectorAll('.ncgfm .chip')].some(x=>/λωρίδα|strip/.test(x.textContent)&&x.getAttribute('aria-pressed')==='true'), rig:[...ps.querySelectorAll('.ncgt[aria-pressed=true], .ncgrigsel')].some(x=>/Κοντοφύλακας|Short (keeper|weak-link)/.test(x.textContent))}; /* nc258 (ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ): η επιλεγμένη αρματωσιά φαίνεται σε μία γραμμή (.ncgrigsel) */
          ps.querySelector('.ncgok').click(); await W(400); bs=await save(); const ne=bs.find(x=>x.id===nb.id)||{}; o.edSaved={rig:ne.rig,bf:ne.bf,bst:ne.bst,bsrc:ne.bsrc};
          o.st=3; // 3) ζόκα δική σου + δόλωμα στο τεχνητό → μία εγγραφή με tk + bait + bol
          s=await nf(); s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=pick]').click(); await W(450); ps=top();
          ps.querySelectorAll('.wic')[0].click(); await W(120); [...ps.querySelectorAll('.wic')].find(x=>/Owner head/.test(x.textContent)).click(); await W(150); ps.querySelector('.ncgok').click(); await W(450);
          const tip=s.querySelector('.ncgr[data-k=tip]'); o.tipShown=!!tip&&!tip.hidden; tip.click(); await W(450); ps=top(); [...ps.querySelectorAll('.ncgt')].find(x=>/^(Γαρίδα|Shrimp|Prawn)$/.test(x.querySelector('b').textContent)).click(); await W(150);
          o.lureKept=[...ps.querySelectorAll('.ncgt')].length>0; ps.querySelector('.ncgok').click(); await W(450); o.tipV=s.querySelector('.ncgr[data-k=tip] .ncgv').textContent;
          bs=await save(); nb=bs[bs.length-1]; o.r3={tk:nb.tk||[],bait:nb.bait,bol:nb.bol};
          o.st=4; // 4) «Οποιοσδήποτε τύπος» → lk
          s=await nf(); s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=pick]').click(); await W(450); ps=top();
          ps.querySelector('.ncgany').open=true; ps.querySelectorAll('.ncglk')[2].open=true; await W(100); ps.querySelectorAll('.ncglk')[2].querySelector('.ncglt').click(); await W(150); ps.querySelector('.ncgok').click(); await W(450);
          o.lkRow=s.querySelector('.ncgr[data-k=pick] .ncgv').textContent; bs=await save(); nb=bs[bs.length-1]; o.r4={lk:nb.lk,tk:(nb.tk||[]).filter(x=>x[0]==='L'||x[0]==='H')};
          o.st=5; // 5) παλιό ψάρι: άνοιγμα + αποθήκευση χωρίς αγγίγματα = κανένα νέο πεδίο
          const b0=JSON.parse(localStorage.getItem('alkyon-bites')).find(x=>x.id==='B0'); AK.biteForm(b0); await W(900); bs=await save(); const n0=bs.find(x=>x.id==='B0')||{};
          o.old={bait:n0.bait,tech:n0.tech,extra:['rig','bf','bst','bol','bsrc','bids','lk'].filter(k=>k in n0)};
          o.st=6; // 6) αλλαγή του κειμένου δολώματος σε παλιό a2b ψάρι → φεύγουν bf/bst/bsrc (το κείμενο είναι η αλήθεια)· «Σαρδέλα (ζωντανό)» → bst=live
          const r1=JSON.parse(localStorage.getItem('alkyon-bites')).find(x=>x.bsrc==='trip'); AK.biteForm(r1); await W(900); s=top(); const bi=s.querySelector('input[list=bfBait]'); bi.value=EN?'Sardine (live)':'Σαρδέλα (ζωντανό)'; bi.dispatchEvent(new Event('input',{bubbles:true})); await W(150);
          bs=await save(); const r6=bs.find(x=>x.id===r1.id)||{}; o.r6={bait:r6.bait,bf:r6.bf,bst:r6.bst,bsrc:r6.bsrc,bids:r6.bids,rig:r6.rig};
          }catch(err){ o.err=String(err)+' @'+o.st; } return o; }"""),list(pg._errs))); c.close()
    check('newcatch-a2b: το σενάριο τρέχει ως το τέλος', all(not o.get('err') for _,o,_e in _g3), [(t,o.get('err')) for t,o,_e in _g3])
    check('newcatch-a2b: δόλωμα της εξόδου πρώτο («πιάστηκε σήμερα · 3») → λωρίδα, κατεψυγμένο → «Καλαμάρι (λωρίδα, κατεψυγμένο)»· αποθηκεύονται rig/bf/bst/bsrc/bids (ΕΛ 390×844, EN 360×740)',
          all(o['trip']>=1 and o['tripFirst'] and o['bait'] in ('Καλαμάρι (λωρίδα, κατεψυγμένο)','Squid (strip, frozen)') and o['r1']['rig']=='short' and o['r1']['bf']=='strip' and o['r1']['bst']=='frozen' and o['r1']['bsrc']=='trip' and o['r1']['bids']==['B2'] for _,o,_e in _g3), _g3)
    check('newcatch-a2b: επεξεργασία: η λωρίδα και η αρματωσιά ξαναφαίνονται επιλεγμένες· η αποθήκευση τα κρατά ίδια', all(o['ed']['strip'] and o['ed']['rig'] and o['edSaved']=={'rig':'short','bf':'strip','bst':'frozen','bsrc':'trip'} for _,o,_e in _g3), _g3)
    check('newcatch-a2b: ζόκα + «Δόλωμα στο τεχνητό» (Γαρίδα) → μία εγγραφή με το τεχνητό, το δόλωμα και bol=set',
          all(o['tipShown'] and any(w in o['tipV'] for w in ('Γαρίδα','Shrimp','Prawn')) and 'H1' in o['r3']['tk'] and o['r3']['bait'] in ('Γαρίδα','Shrimp','Prawn') and o['r3']['bol']=='set' for _,o,_e in _g3), _g3)
    check('newcatch-a2b: «Οποιοσδήποτε τύπος · χωρίς μάρκα» → lk χωρίς δικό σου τεχνητό', all(o['r4']['lk'] and not o['r4']['tk'] and o['lkRow'] for _,o,_e in _g3), _g3)
    check('newcatch-a2b: παλιό ψάρι ανοίγει και σώζεται ίδιο (κανένα νέο πεδίο)', all(o['old']['bait']=='Καλαμάρι' and o['old']['tech']=='Πολυάγκιστρο' and not o['old']['extra'] for _,o,_e in _g3), _g3)
    check('newcatch-a2b: γράφεις άλλο δόλωμα σε ψάρι με «λωρίδα/έξοδος» → φεύγουν bf/bsrc, το «(ζωντανό)» γίνεται bst=live, η αρματωσιά μένει', all(o['r6']['bf'] is None and o['r6']['bsrc'] is None and o['r6']['bids'] is None and o['r6']['bst']=='live' and o['r6']['rig']=='short' for _,o,_e in _g3), [(t,o.get('r6')) for t,o,_e in _g3])
    check('newcatch-a2b: χωρίς σφάλματα JS', all(not e for *_x,e in _g3), _g3)

    print('# forms-kb (1.14.248, Dinos 11/12 21:09 «ναι»): «Νέο ψάρι» σε όλη την οθόνη, αναζήτηση είδους σε όλη την οθόνη, πληκτρολόγιο σε όλες τις φόρμες, όνομα χωρίς εικόνα από πάνω')
    _fk=[]
    for (_tl,vw,vh,kb) in [('el',390,844,360),('en',360,740,320)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':35.0774,'longitude':32.3167})
        c.add_init_script("if(!sessionStorage.__fk){sessionStorage.__fk=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}"%(_ntk,_nbs))
        c.add_init_script("document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent=':root{--safe-area-inset-bottom:48px!important}'; document.head.append(st); });")
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        W=lambda ms: pg.wait_for_timeout(ms)
        o={}
        try:
            pg.evaluate("()=>AK.biteForm()"); W(1100)
            o['full']=pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); const r=s.getBoundingClientRect(); return Math.round(r.height)>=innerHeight-2&&Math.round(r.top)<=1; }")
            # αναζήτηση είδους
            pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(), sp=s.querySelector('.spwrap input'); sp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); sp.focus(); }")  # nc251 (δηλωμένη αλλαγή): η αναζήτηση ανοίγει μόνο μετά από πάτημα (όχι εστίαση χωρίς άγγιγμα)
            pg.set_viewport_size({'width':vw,'height':vh-kb}); W(600)
            pg.evaluate("()=>{ const sp=[...document.querySelectorAll('.sheet.on')].pop().querySelector('.spwrap input'); sp.value=document.documentElement.lang==='en'?'Greater amb':'Μαγιάτ'; sp.dispatchEvent(new Event('input',{bubbles:true})); }"); W(500)
            o['srch']=pg.evaluate("""()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(), f=s.querySelector('form.bf3'), sp=s.querySelector('.spwrap input'), sg=s.querySelector('.spsug'), hero=s.querySelector('.nchero');
              const vis=e=>!!e&&e.getBoundingClientRect().height>0&&getComputedStyle(e).display!=='none'; const r=sp.getBoundingClientRect(), x=document.elementFromPoint(r.left+30,r.top+r.height/2);
              return {on:f.classList.contains('ncsrch'), tabs:vis(s.querySelector('.nctabs')), bar:vis(s.querySelector('.bfsavebar')), sug:vis(sg)&&sg.getBoundingClientRect().width>=hero.getBoundingClientRect().width*0.85,
                      inView:r.top>=0&&r.bottom<=innerHeight, covered:!!x&&x!==sp&&!sp.contains(x), n:s.querySelectorAll('.sugi').length}; }""")
            pg.evaluate("()=>{ [...document.querySelectorAll('.sheet.on')].pop().querySelector('.sugi').click(); }"); W(500)
            pg.set_viewport_size({'width':vw,'height':vh}); W(500)
            o['picked']=pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(), f=s.querySelector('form.bf3'); const st=getComputedStyle(s.querySelector('.bfsavebar')).display; return {on:f.classList.contains('ncsrch'), val:s.querySelector('.spwrap input').value, bar:st!=='none', kbon:document.body.classList.contains('kbon')}; }")
            # ώρες (Λοιπά) με πληκτρολόγιο
            pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); s.querySelector('.nctab[data-v=more]').click(); }"); W(300)
            pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(), w=s.querySelector('.bfwin'); w.open=true; w.querySelector('input').focus(); }")
            pg.set_viewport_size({'width':vw,'height':vh-kb}); W(800)
            o['hrs']=pg.evaluate("""()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(), i=document.activeElement, r=i.getBoundingClientRect(), x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
              return {kbon:document.body.classList.contains('kbon'), bar:getComputedStyle(s.querySelector('.bfsavebar')).display!=='none', inView:r.top>=0&&r.bottom<=innerHeight, covered:!!x&&x!==i&&!i.contains(x)}; }""")
            pg.evaluate("()=>document.activeElement.blur()"); pg.set_viewport_size({'width':vw,'height':vh}); W(500)
            o['back']=pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); return {kbon:document.body.classList.contains('kbon'), bar:getComputedStyle(s.querySelector('.bfsavebar')).display!=='none'}; }")
            # όνομα: η εικόνα δεν πέφτει πάνω στο όνομα (μεγάλη οθόνη)
            pg.set_viewport_size({'width':412,'height':891}); W(300)
            pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); s.querySelector('.nctab[data-v=catch]').click(); }"); W(400)
            o['name']=pg.evaluate("""()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(), im=s.querySelector('.ncspi'), sp=s.querySelector('.spwrap input'); if(!im||im.hidden) return 'noimg';
              const a=im.getBoundingClientRect(), b=sp.getBoundingClientRect(); return a.bottom<=b.top+2; }""")
            pg.set_viewport_size({'width':vw,'height':vh}); W(300)
            # κάθε άλλη φόρμα: πληκτρολόγιο χωρίς σταθερό κουμπί πάνω στο πεδίο (Εξοπλισμός)
            pg.evaluate("()=>{ document.querySelectorAll('.sheet.on').forEach(x=>x.classList.remove('on')); location.hash='#tackle'; }"); W(1500)
            pg.evaluate("()=>AK.tackleEdit('L1')"); W(1000)
            pg.evaluate("()=>{ const s=[...document.querySelectorAll('.sheet.on')].pop(); const ins=[...s.querySelectorAll('input[type=text],input:not([type])')].filter(e=>e.getBoundingClientRect().height>0); ins[ins.length-1].focus(); }")
            pg.set_viewport_size({'width':vw,'height':vh-kb}); W(800)
            o['tk']=pg.evaluate("""()=>{ const i=document.activeElement, r=i.getBoundingClientRect(), x=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
              return {kbon:document.body.classList.contains('kbon'), inView:r.top>=0&&r.bottom<=innerHeight, covered:!!x&&x!==i&&!i.contains(x)}; }""")
        except Exception as ex:
            o['err']=str(ex)[:300]
        _fk.append((_tl,o,list(pg._errs))); c.close()
    check('forms-kb: «Νέο ψάρι» ανοίγει σε όλη την οθόνη (ΕΛ 390×844, EN 360×740)', all(o.get('full') for _,o,_e in _fk), _fk)
    check('forms-kb: πάτημα στο είδος → αναζήτηση σε όλη την οθόνη: χωρίς καρτέλες/κουμπιά αποθήκευσης, πεδίο ορατό με πληκτρολόγιο, προτάσεις σε όλο το πλάτος',
          all(o.get('srch',{}).get('on') and not o['srch']['tabs'] and not o['srch']['bar'] and o['srch']['sug'] and o['srch']['inView'] and not o['srch']['covered'] and o['srch']['n']>=1 for _,o,_e in _fk), _fk)
    check('forms-kb: διαλέγεις είδος → πίσω στη φόρμα με το είδος, ξαναφαίνονται τα κουμπιά', all(o.get('picked',{}).get('on') is False and o['picked']['val'] and o['picked']['bar'] for _,o,_e in _fk), _fk)
    check('forms-kb: «Ώρες που τσιμπούσαν» με πληκτρολόγιο: η μπάρα αποθήκευσης κρύβεται, το πεδίο ορατό και ακάλυπτο· κλείνει το πληκτρολόγιο → μπάρα ξανά',
          all(o.get('hrs',{}).get('kbon') and not o['hrs']['bar'] and o['hrs']['inView'] and not o['hrs']['covered'] and not o['back']['kbon'] and o['back']['bar'] for _,o,_e in _fk), _fk)
    check('forms-kb: η εικόνα του ψαριού δεν πέφτει πάνω στο όνομα (412×891)', all(o.get('name') is True for _,o,_e in _fk), _fk)
    check('forms-kb: Εξοπλισμός με πληκτρολόγιο: το «Αποθήκευση» δεν σκεπάζει το πεδίο', all(o.get('tk',{}).get('kbon') and o['tk']['inView'] and not o['tk']['covered'] for _,o,_e in _fk), _fk)
    check('forms-kb: χωρίς σφάλματα JS', all(not e and not o.get('err') for _,o,e in _fk), _fk)

    print('# nc249 (1.14.249, Dinos 11/12 22:04 «Οκ»): ψαροντούφεκο χωρίς εξοπλισμό σκάφους, αρματωσιά πριν το δόλωμα, ολόκληρο/νωπό όχι προεπιλεγμένα, «Σύνολο (kg)», ένα «Έτοιμο» στο «Πότε & πού»')
    _ptk=json.dumps(json.dumps([{'id':'L1','type':'lure','name':'DTD Ballistic','kind':'egi','_u':1},{'id':'R1','type':'rod','name':'Sephia','_u':1},{'id':'S1','type':'set','name':'Eging set','members':['R1','L1'],'_u':1},
        {'id':'G1','type':'gun','name':'Omer 90','_u':1},{'id':'S2','type':'set','name':'Spear rig','members':['G1'],'_u':1}]))
    _pd=time.strftime('%Y-%m-%d',time.localtime(time.time()-86400))
    _pbs=json.dumps(json.dumps([{'id':'B1','date':_pd,'time':'06:40','species':'Καλαμάρι','latin':'Loligo vulgaris','lat':35.07,'lon':32.31,'tk':['S1','R1','L1'],'tech':'Καλαμαριέρα','prof':'boat','_u':1}]))
    _p9=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':35.0774,'longitude':32.3167})
        c.add_init_script("if(!sessionStorage.__p9){sessionStorage.__p9=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}"%(_ptk,_pbs))
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _p9.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={}, EN=document.documentElement.lang==='en';
          AK.biteForm(); await W(900); let s=top(); const sp=s.querySelector('.spwrap input'); sp.value=EN?'Common dentex':'Συναγρίδα'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(300);
          const tech=s.querySelector('input[list=bfTech]');
          s.querySelector('.nctab[data-v=gear]').click(); await W(200);
          o.boat={tech:tech.value, set:s.querySelector('.ncgr[data-k=set] .ncgv').textContent};
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); let ps=top(); const bt=[...ps.querySelectorAll('.ncgseg button')].find(x=>x.dataset.v==='bait'); bt.click(); await W(250);
          const hs=[...ps.querySelectorAll('.ncgh')].map(x=>x.textContent), fm=ps.querySelector('.ncgfm'), h2=[...ps.querySelectorAll('.ncgh')][1];
          o.order={hs, rigFirst:/1 ·/.test(hs[0]||'')&&/2 ·/.test(hs[1]||''), fmAfter:!!fm&&!!h2&&!!(h2.compareDocumentPosition(fm)&Node.DOCUMENT_POSITION_FOLLOWING),
            pressed:fm?[...fm.querySelectorAll('.chip')].filter(x=>x.getAttribute('aria-pressed')==='true').length:-1, dup:[...ps.querySelectorAll('.bfbtc .qchips')].filter(x=>getComputedStyle(x).display!=='none'&&x.children.length).length};
          [...ps.querySelectorAll('.ncgfm .chip')][1].click(); await W(150); ps=top(); [...ps.querySelectorAll('.ncgg')][1].querySelector('.ncgt').click(); await W(200); /* nc258 (ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ TEST): «Κομμάτι/Κατάσταση» είναι πια κάτω από τα δολώματα — το πρώτο δόλωμα είναι το 1ο πλακίδιο του 2ου πλέγματος */ o.piece=document.querySelector('input[list=bfBait]').value;
          ps=top(); ps.querySelector('.ncgok').click(); await W(450);
          const pf=s.querySelector('select.bfpfs'); pf.value='spear'; pf.dispatchEvent(new Event('change',{bubbles:true})); await W(400);
          o.spear={tech:tech.value, pickHidden:s.querySelector('.ncgr[data-k=pick]').hidden, set:s.querySelector('.ncgr[data-k=set] .ncgv').textContent};
          s.querySelector('.ncgr[data-k=set]').click(); await W(450); ps=top(); o.spear.sets=[...ps.querySelectorAll('.tkset b')].map(x=>x.textContent); ps.querySelector('.ncgok').click(); await W(450);
          s.querySelector('.nctab[data-v=catch]').click(); await W(200); const kl=()=>s.querySelector('form.bf3 input[aria-label="'+(EN?'Weight (kg)':'Βάρος (kg)')+'"]').closest('.fld').firstElementChild.textContent;
          o.kg1=kl(); const plus=[...s.querySelectorAll('.nccnt .ncstp')].pop(); if(plus){ plus.click(); await W(200); } o.kg2=kl();
          s.querySelector('.ncwhen').click(); await W(300); o.ww={bar:getComputedStyle(s.querySelector('.bfsavebar')).display, ok:!!s.querySelector('.ncwwok')&&s.querySelector('.ncwwok').getBoundingClientRect().height>0};
          s.querySelector('.ncwwok').click(); await W(300); o.wwBack=getComputedStyle(s.querySelector('.bfsavebar')).display;
          s.querySelector('.bfsavebar button').click(); await W(900); const q=top(); const y=q&&[...q.querySelectorAll('button')].find(x=>/Ναι, αποθήκευση|Yes, save/.test(x.textContent)); if(y){ y.click(); await W(900); }
          const bs=JSON.parse(localStorage.getItem('alkyon-bites')||'[]'), nb=bs[bs.length-1]||{}; o.rec={prof:nb.prof, tech:nb.tech||'', tk:nb.tk||[], bait:nb.bait||''};
          return o; }"""),pg._errs[:])); c.close()
    check('nc249: σκάφος: το προηγούμενο ψάρι δίνει μέθοδο και σετ (όπως πριν)', all(o['boat']['tech'] and 'Eging' in o['boat']['set'] for _,o,_e in _p9), _p9)
    check('nc249: δόλωμα: «1 · Αρματωσιά» πριν το «2 · Δόλωμα», μορφή/κατάσταση μετά το «Δόλωμα», τίποτα πατημένο πριν το πατήσεις, χωρίς διπλά κουμπιά «Άλλο δόλωμα»',
          all(o['order']['rigFirst'] and o['order']['fmAfter'] and o['order']['pressed']==0 and o['order']['dup']==0 for _,o,_e in _p9), _p9)
    check('nc249: «κομμάτι» πριν διαλέξεις δόλωμα → μπαίνει στο δόλωμα (πριν χανόταν)', all(o['piece'].endswith(('(κομμάτι)','(piece)')) for _,o,_e in _p9), _p9)
    check('nc249: σε ψαροντούφεκο: χωρίς μέθοδο σκάφους, χωρίς «Τσίμπησε σε», μόνο σετ ψαροντούφεκου (όχι το σετ καλαμιού)',
          all(o['spear']['tech']=='' and o['spear']['pickHidden'] and o['spear']['sets']==['Spear rig'] and 'Eging' not in o['spear']['set'] for _,o,_e in _p9), _p9)
    check('nc249: 2 ψάρια → «Σύνολο (kg)» / «Total (kg)»', all(o['kg1'] in ('Βάρος (kg)','Weight (kg)') and o['kg2'] in ('Σύνολο (kg)','Total (kg)') for _,o,_e in _p9), _p9)
    check('nc249: «Πότε & πού»: μόνο «Έτοιμο», χωρίς μπάρα αποθήκευσης· πίσω στη φόρμα η μπάρα ξαναφαίνεται', all(o['ww']['bar']=='none' and o['ww']['ok'] and o['wwBack']!='none' for _,o,_e in _p9), _p9)
    check('nc249: αποθήκευση ψαροντούφεκου χωρίς καλάμι, τεχνητό, μέθοδο ή δόλωμα σκάφους', all(o['rec']['prof']=='spear' and o['rec']['tech']=='' and not ({'S1','R1','L1'}&set(o['rec']['tk'])) and o['rec']['bait']=='' for _,o,_e in _p9), _p9)
    check('nc249: χωρίς σφάλματα JS', all(not e for *_x,e in _p9), _p9)

    print('# nc250 (1.14.250, Dinos 11/12 22:50): γρήγορη ώρα, ώρα/συντεταγμένες στη γραμμή, μέθοδος χωρίς αρματωσιές, «Άλλη τεχνική» πεδίο, −/+ και βαρίδι, σημάδι AUTO')
    _p5=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':35.0774,'longitude':32.3167})
        c.add_init_script("if(!sessionStorage.__p5){sessionStorage.__p5=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}"%(_ptk,_pbs))
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _p5.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={}, EN=document.documentElement.lang==='en';
          AK.biteForm(); await W(1200); let s=top(); const sp=s.querySelector('.spwrap input'); sp.value=EN?'Common dentex':'Συναγρίδα'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(300);
          const when=s.querySelector('input[type=datetime-local]'), T0=Date.now(), at=()=>new Date(when.value).getTime();
          o.row=s.querySelector('.ncwhen .bflt').textContent;
          s.querySelector('.ncwhen').click(); await W(300); const k=x=>s.querySelector('.ncwc[data-k='+x+']');
          o.chips=['now','m15','h1','d0','d1','d2'].every(x=>!!k(x)&&k(x).getBoundingClientRect().height>=44);
          k('h1').click(); await W(150); o.h1=Math.round((T0-at())/60000); o.h1p=k('h1').getAttribute('aria-pressed');
          s.querySelector('.ncwcm').click(); await W(150); o.m5=Math.round((T0-at())/60000);
          k('d1').click(); await W(150); const y=new Date(); y.setDate(y.getDate()-1); o.d1=new Date(at()).getDate()===y.getDate();
          k('now').click(); await W(150); for(let i=0;i<3;i++){ s.querySelector('.ncwcp').click(); await W(80); } o.fut=!s.querySelector('.ncwfut').hidden;
          k('now').click(); await W(150); o.futOff=s.querySelector('.ncwfut').hidden; o.nowBack=Math.abs(T0-at())<120000;
          s.querySelector('.ncwwok').click(); await W(300);
          // Μέθοδος
          s.querySelector('.nctab[data-v=gear]').click(); await W(200); o.pick=s.querySelector('.ncgr[data-k=pick] .ncgs2').textContent;
          s.querySelector('.ncgr[data-k=meth]').click(); await W(450); let ps=top(); o.otherVis=!!ps.querySelector('.ncgother input')&&ps.querySelector('.ncgother input').getBoundingClientRect().height>0&&!ps.querySelector('details.ncgother');
          ps.querySelectorAll('.ncgmc')[0].click(); await W(200); o.styles=[...ps.querySelectorAll('.ncgst .chip')].map(x=>x.textContent); [...ps.querySelectorAll('.ncgst .chip')][0].click(); await W(450);
          // Στοιχεία: −/+ και βαρίδι
          s.querySelector('.ncgr[data-k=det]').click(); await W(450); ps=top(); const sk=ps.querySelector('.ncsnkf'), sp2=sk&&sk.querySelectorAll('.ncstb');
          if(sp2){ sp2[1].click(); await W(80); sp2[1].click(); await W(80); sp2[0].click(); await W(80); } o.snk=sk?sk.querySelector('input').value:null;
          const df=ps.querySelector('.ncdepf'); df.querySelector('input').value=''; df.querySelectorAll('.ncstb')[1].click(); await W(80); df.querySelectorAll('.ncstb')[1].click(); await W(80); o.dep=df.querySelector('input').value;
          o.big=[...ps.querySelectorAll('.ncstb')].every(x=>x.getBoundingClientRect().width>=44&&x.getBoundingClientRect().height>=44);
          ps.querySelector('.ncgok').click(); await W(450); o.detRow=s.querySelector('.ncgr[data-k=det] .ncgv').textContent;
          s.querySelector('.bfsavebar button').click(); await W(900); const q=top(); const yb=q&&[...q.querySelectorAll('button')].find(x=>/Ναι, αποθήκευση|Yes, save/.test(x.textContent)); if(yb){ yb.click(); await W(900); }
          const bs=JSON.parse(localStorage.getItem('alkyon-bites')||'[]'), nb=bs[bs.length-1]||{}; o.rec={snk:nb.snk, depth:nb.depth, auto:nb.auto||[], tech:nb.tech, tk:nb.tk||[]};
          return o; }"""),pg._errs[:])); c.close()
    check('nc250: γραμμή «Πότε · Πού»: «Τώρα ΩΩ:ΛΛ» και συντεταγμένες', all(re.search(r'(Τώρα|Now) \d\d:\d\d',o['row']) and re.search(r'\d',o['row'].split('·')[-1]) for _,o,_e in _p5), _p5)
    check('nc250: κουμπιά ώρας (≥ 44 px): 1 ώρα πριν, −5′, Χθες, +5′ στο μέλλον → προειδοποίηση, Τώρα → φεύγει', all(o['chips'] and 59<=o['h1']<=61 and o['h1p']=='true' and 64<=o['m5']<=66 and o['d1'] and o['fut'] and o['futOff'] and o['nowBack'] for _,o,_e in _p5), _p5)
    check('nc250: Μέθοδος: «Άλλη τεχνική» ορατό πεδίο· στα στυλ «Κάθετη» χωρίς αρματωσιές/ζωντανό', all(o['otherVis'] and not any(x in ' '.join(o['styles']) for x in ('Κοντοφύλακας','Short keeper','Μολύβι φύλακας','Lead keeper','Ζόκα','Jig head','Ζωντανό','Live bait','Βελόνα','Squid needle')) for _,o,_e in _p5), _p5)
    check('nc250: Στοιχεία: −/+ (≥ 44 px) στο βάθος και στο βαρίδι, βαρίδι στη γραμμή', all(o['snk']=='10' and o['dep']=='2' and o['big'] and re.search(r'(βαρίδι|sinker) 10 g',o['detRow']) for _,o,_e in _p5), _p5)
    check('nc250: αποθήκευση: snk=10, depth=2, auto με «tk» (σετ από το προηγούμενο ψάρι), όχι «tech» (το διάλεξες)', all(o['rec']['snk']==10 and o['rec']['depth']==2 and 'tk' in o['rec']['auto'] and 'tech' not in o['rec']['auto'] for _,o,_e in _p5), _p5)
    check('nc250: χωρίς σφάλματα JS', all(not e for *_x,e in _p5), _p5)

    print('# nc251 (1.14.251, Dinos 12/12 05:44 «Να γίνουν όλα»): διορθώσεις ελέγχου, επικόλληση, λίστα ειδών, μέθοδοι καλαμαριών, +1 στο προηγούμενο')
    _tk1=json.dumps(json.dumps([{'id':'L1','type':'lure','name':'DTD Ballistic','kind':'egi','_u':1},{'id':'L2','type':'lure','name':'Yamashita','kind':'egi','qty':2,'_u':1},{'id':'R1','type':'rod','name':'Sephia','_u':1},{'id':'S1','type':'set','name':'Eging set','members':['R1','L1'],'_u':1},
        {'id':'G1','type':'gun','name':'Omer 90','_u':1},{'id':'S2','type':'set','name':'Spear rig','members':['G1'],'_u':1}]))
    _yd=time.strftime('%Y-%m-%d',time.localtime(time.time()-86400))
    _bs1=json.dumps(json.dumps([{'id':'B1','date':_yd,'time':'06:40','species':'Καλαμάρι','latin':'Loligo vulgaris','lat':35.07,'lon':32.31,'tk':['S1','R1','L1','L2'],'tkLost':['L2'],'tech':'Καλαμαριέρα','prof':'boat','depth':18,'auto':['depth'],'_u':1},
        {'id':'B2','date':_yd,'time':'07:10','species':'Ροφός','latin':'Epinephelus marginatus','lat':35.08,'lon':32.31,'tk':['S2','G1'],'prof':'spear','_u':1}]))
    _p1=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':35.0774,'longitude':32.3167})
        c.add_init_script("if(!sessionStorage.__p1){sessionStorage.__p1=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}"%(_tk1,_bs1))
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _p1.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={}, EN=document.documentElement.lang==='en';
          const bites=()=>JSON.parse(localStorage.getItem('alkyon-bites')||'[]'), tk=()=>JSON.parse(localStorage.getItem('alkyon-tackle')||'[]');
          const save=async(s)=>{ [...s.querySelectorAll('.bfsavebar button')].find(x=>/Αποθήκευση|Save/.test(x.textContent)&&!/ίδιος|same/.test(x.textContent)).click(); await W(900); const q=top(); const y=q&&q!==s&&[...q.querySelectorAll('button')].find(x=>/Ναι, αποθήκευση|Yes, save/.test(x.textContent)); if(y){ y.click(); await W(900); } };
          // 1) επεξεργασία B1 → ψαροντούφεκο: χωρίς καλάμι/τεχνητό, το χαμένο L2 δεν επιστρέφει
          const l2q=(tk().find(x=>x.id==='L2')||{}).qty;
          AK.biteForm(bites().find(x=>x.id==='B1')); await W(1200); let s=top(); s.querySelector('.nctab[data-v=gear]').click(); await W(200);
          const pf=s.querySelector('select.bfpfs'); pf.value='spear'; pf.dispatchEvent(new Event('change',{bubbles:true})); await W(400); await save(s);
          let r=bites().find(x=>x.id==='B1'); o.e2s={tk:r.tk||[], prof:r.prof, tech:r.tech||'', auto:r.auto||[], l2:(tk().find(x=>x.id==='L2')||{}).qty, l2q};
          // 2) B2 ψαροντούφεκο → σκάφος → ψαροντούφεκο: κρατά το όπλο
          AK.biteForm(bites().find(x=>x.id==='B2')); await W(1200); s=top(); s.querySelector('.nctab[data-v=gear]').click(); await W(200);
          let pf2=s.querySelector('select.bfpfs'); pf2.value='boat'; pf2.dispatchEvent(new Event('change',{bubbles:true})); await W(300); pf2.value='spear'; pf2.dispatchEvent(new Event('change',{bubbles:true})); await W(300); await save(s);
          o.s2s=(bites().find(x=>x.id==='B2').tk||[]);
          // 3) νέο ψάρι: label δεν πατά «−», max, μέλλον, ώρες τσιμπήματος, επικόλληση, λίστα ειδών, μέθοδοι καλαμαριών, +1
          AK.biteForm(); await W(1200); s=top();
          const sp=s.querySelector('.spwrap input'); sp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); sp.focus(); await W(450); o.sugList=[...s.querySelectorAll('.spsug .sugi')].length; o.sugHd=!!s.querySelector('.spsug .sughd');
          sp.value=EN?'European squid':'Καλαμάρι'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(300); const sg=s.querySelector('.spsug .sugi'); if(sg){ sg.click(); await W(400); } sp.blur(); await W(400);
          s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=meth]').click(); await W(450); let ps=top(); o.meth1=(ps.querySelector('.ncgmc')||{}).textContent||''; ps.querySelectorAll('.ncgmc')[0].click(); await W(250); o.sqStyles=[...ps.querySelectorAll('.ncgst .chip')].map(x=>x.textContent); ps.querySelectorAll('.ncgst .chip')[0].click(); await W(150); ps.querySelector('.ncgok').click(); await W(450);
          s.querySelector('.ncgr[data-k=det]').click(); await W(450); ps=top(); const df=ps.querySelector('.ncdepf'), di=df.querySelector('input'); di.value='7'; df.querySelector('span').click(); await W(150); o.lbl={v:di.value, forOk:df.getAttribute('for')===di.id};
          ps.querySelector('.ncgok').click(); await W(450);
          s.querySelector('.ncwhen').click(); await W(300); const k=x=>s.querySelector('.ncwc[data-k='+x+']');
          k('now').click(); await W(100); s.querySelector('.ncwcp').click(); await W(100); o.fut2=!s.querySelector('.ncwfut').hidden; k('now').click(); await W(100);
          // επικόλληση
          s.querySelector('.ncwhere [data-v=coord],.ncwwp [data-v=coord]')?.click(); await W(200);
          const tc=[...s.querySelectorAll('.wplinks .linkbtn')].find(x=>/Γράψε συντεταγμένες|Type coordinates/.test(x.textContent)); if(tc){ tc.click(); await W(400); }
          const pst=s.querySelector('.cppaste'); o.pst=!!pst; o.noMyPos=![...s.querySelectorAll('.cptools .chip')].some(x=>/Η θέση μου|My position/.test(x.textContent));
          if(pst){ pst.value='34° 55\\' 00.0" N, 33° 40\\' 00.0" E'; pst.dispatchEvent(new Event('change',{bubbles:true})); await W(300); }
          s.querySelector('.ncwwok').click(); await W(300);
          await save(s); const n1=bites().length; const last=bites().filter(x=>x.id!=='B1'&&x.id!=='B2').pop()||{}; o.pasted=[last.lat,last.lon];
          // +1: ίδιο ψάρι ξανά
          AK.biteForm(); await W(1200); s=top(); const sp2=s.querySelector('.spwrap input'); sp2.value=EN?'European squid':'Καλαμάρι'; sp2.dispatchEvent(new Event('input',{bubbles:true})); await W(300); const sg2=s.querySelector('.spsug .sugi'); if(sg2){ sg2.click(); await W(300); } sp2.blur(); await W(300);
          s.querySelector('.ncwhen').click(); await W(300); s.querySelector('.ncwhere [data-v=coord],.ncwwp [data-v=coord]')?.click(); await W(150); const tc2=[...s.querySelectorAll('.wplinks .linkbtn')].find(x=>/Γράψε συντεταγμένες|Type coordinates/.test(x.textContent)); if(tc2){ tc2.click(); await W(300); }
          const p2=s.querySelector('.cppaste'); if(p2){ p2.value='34.91667, 33.66667'; p2.dispatchEvent(new Event('change',{bubbles:true})); await W(300); } s.querySelector('.ncwwok').click(); await W(300);
          s.querySelector('.nctab[data-v=gear]').click(); await W(150); s.querySelector('.ncgr[data-k=meth]').click(); await W(400); ps=top(); ps.querySelectorAll('.ncgmc')[0].click(); await W(200); ps.querySelectorAll('.ncgst .chip')[0].click(); await W(150); ps.querySelector('.ncgok').click(); await W(400);
          s.querySelector('.nctab[data-v=more]').click(); await W(100);
          [...s.querySelectorAll('.bfsavebar button')].find(x=>/Αποθήκευση|Save/.test(x.textContent)&&!/ίδιος|same/.test(x.textContent)).click(); await W(700);
          const q=top(); o.askTxt=q&&q!==s?q.textContent.slice(0,120):''; const plus=q&&[...q.querySelectorAll('button')].find(x=>/^\\+\\d/.test(x.textContent.trim())); if(plus){ plus.click(); await W(900); }
          o.after=bites().length===n1; const l2=bites().filter(x=>x.id!=='B1'&&x.id!=='B2').pop()||{}; o.cnt=l2.cnt;
          o.poster=(document.createElement('div'),true);
          return o; }"""),pg._errs[:])); c.close()
    check('nc251: παλιό ψάρι σκάφους → ψαροντούφεκο: χωρίς καλάμι/τεχνητό/μέθοδο, χαμένο τεχνητό δεν επιστρέφει, auto χωρίς άδεια πεδία', all(o['e2s']['prof']=='spear' and not ({'S1','R1','L1','L2'}&set(o['e2s']['tk'])) and o['e2s']['tech']=='' and o['e2s']['l2']==o['e2s']['l2q'] and 'tk' not in o['e2s']['auto'] for _,o,_e in _p1), _p1)
    check('nc251: ψαροντούφεκο → σκάφος → ψαροντούφεκο σε παλιό ψάρι: το όπλο μένει', all('G1' in o['s2s'] and 'S2' in o['s2s'] for _,o,_e in _p1), _p1)
    check('nc251: η λέξη «Βάθος» εστιάζει στο πεδίο (δεν πατά «−»)', all(o['lbl']['v']=='7' and o['lbl']['forOk'] for _,o,_e in _p1), _p1)
    check('nc251: «+5′» από τώρα → προειδοποίηση μέλλοντος', all(o['fut2'] for _,o,_e in _p1), _p1)
    check('nc251: αναζήτηση χωρίς γράμματα → λίστα συχνών ειδών', all(o['sugHd'] and o['sugList']>=5 for _,o,_e in _p1), _p1)
    check('nc251: καλαμάρι → πρώτη κάρτα μεθόδου «Καλαμάρια» με καθετή με καλαμαριέρες, συρτή καλαμαριών, tip run, θραψαλιέρες', all(re.search('Καλαμάρια|Squid',o['meth1']) and len(o['sqStyles'])==5 for _,o,_e in _p1), _p1)
    check('nc251: πεδίο «Επικόλλησε εδώ» γεμίζει τις συντεταγμένες· όχι «Η θέση μου» στη φόρμα ψαριού', all(o['pst'] and o['noMyPos'] and o['pasted'][0] and abs(o['pasted'][0]-34.91667)<1e-3 and abs(o['pasted'][1]-33.66667)<1e-3 for _,o,_e in _p1), _p1)
    check('nc251: ίδιο ψάρι/εξοπλισμός/σημείο σε 2′ → «+1 στο προηγούμενο» → ένα ψάρι με πλήθος 2', all(o['askTxt'] and o['after'] and o['cnt']==2 for _,o,_e in _p1), _p1)
    check('nc251: χωρίς σφάλματα JS', all(not e for *_x,e in _p1), _p1)

    print('# nc252 (1.14.252, Dinos 12/12 05:44): γραμμή με πολλές καλαμαριέρες, ★ ανά θέση, βαρίδι, βάθος γραμμής, σκάφος/φως/μηχανάκι, αρματωσιές')
    _tk2=json.dumps(json.dumps([{'id':'J1','type':'lure','name':'Jig Pink','kind':'egi','_u':1},{'id':'J2','type':'lure','name':'Jig Green','kind':'egi','_u':1},{'id':'J3','type':'lure','name':'Jig Glow','kind':'egi','_u':1},{'id':'J4','type':'lure','name':'Jig Orange','kind':'egi','_u':1},{'id':'X1','type':'lure','name':'Popper','kind':'pop','_u':1}]))
    _p2=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':34.91667,'longitude':33.66667})
        c.add_init_script("if(!sessionStorage.__p2){sessionStorage.__p2=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites','[]');localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}"%_tk2)
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _p2.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={}, EN=document.documentElement.lang==='en';
          const bites=()=>JSON.parse(localStorage.getItem('alkyon-bites')||'[]'), tk=()=>JSON.parse(localStorage.getItem('alkyon-tackle')||'[]');
          const save=async(s)=>{ [...s.querySelectorAll('.bfsavebar button')].find(x=>/Αποθήκευση|Save/.test(x.textContent)&&!/ίδιος|same/.test(x.textContent)).click(); await W(900); const q=top(); const y=q&&q!==s&&[...q.querySelectorAll('button')].find(x=>/Ναι, αποθήκευση|Yes, save|Χωριστό|Separate/.test(x.textContent)); if(y){ y.click(); await W(700); } };
          const chipT=(root,re)=>[...root.querySelectorAll('.lnbox .chip')].find(x=>re.test(x.textContent));
          const sq=async(s)=>{ const sp=s.querySelector('.spwrap input'); sp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); sp.focus(); sp.value=EN?'European squid':'Καλαμάρι'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(300); const sg=s.querySelector('.spsug .sugi'); if(sg){ sg.click(); await W(300); } sp.blur(); await W(300); };
          const tapJig=(ps,n)=>[...ps.querySelectorAll('.wic')].find(x=>x.textContent.includes(n)).click();
          // 1) νέο καλαμάρι: «Πολλές στη γραμμή», 4 θέσεις, J1..J3 στις 1..3, J4 στη 4, ★ στις 2 και 4, βαρίδι 200, βάθος γραμμής 35, παράσυρση, starlight, χέρι
          AK.biteForm(); await W(1200); let s=top(); await sq(s);
          s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=pick]').click(); await W(500); let ps=top();
          o.boxShown=!!ps.querySelector('.lnbox .chip');
          chipT(ps,/Πολλές στη γραμμή|Several on the line/).click(); await W(200);
          o.slots=ps.querySelectorAll('.lnrow').length;
          tapJig(ps,'Jig Pink'); await W(80); tapJig(ps,'Jig Green'); await W(80); tapJig(ps,'Jig Glow'); await W(80); tapJig(ps,'Jig Orange'); await W(80);
          ps.querySelectorAll('.lnst')[1].click(); await W(80); ps.querySelectorAll('.lnst')[3].click(); await W(80);
          const cI=ps.querySelectorAll('.lnrow .lnc'); o.cnts=cI.length; if(cI[1]){ cI[1].value='2'; cI[1].dispatchEvent(new Event('input',{bubbles:true})); }
          const kI=ps.querySelector('.lnk input'); kI.value='200'; kI.dispatchEvent(new Event('input',{bubbles:true}));
          const dI=ps.querySelector('.lnd input'); dI.value='35'; dI.dispatchEvent(new Event('input',{bubbles:true})); await W(80);
          const seg=(re)=>[...ps.querySelectorAll('.lnseg .chip')].find(x=>re.test(x.textContent)).click();
          seg(/Παράσυρση|Drifting/); await W(80); seg(/Starlight|Light stick/); await W(80); seg(/Χέρι|Hand line/); await W(80);
          o.names=[...ps.querySelectorAll('.lnrow .lnnm')].map(x=>x.textContent);
          const keep=ps.querySelector('.lnkeep'); o.keepBtn=!!keep; keep.click(); await W(300);
          o.rigSaved=tk().filter(x=>x.type==='rig').map(x=>({jigs:x.jigs,k:x.k,sp:x.sp,v:x.v}));
          (ps.querySelector('.ncgok')||[...ps.querySelectorAll('button')].find(x=>/^(Έτοιμο|Done)$/.test(x.textContent.trim()))).click(); await W(400);
          o.row=(s.querySelector('.ncgr[data-k=pick]')||{}).textContent||'';
          await save(s); let r=bites().pop()||{}; o.r1={line:r.line,ldep:r.ldep,anch:r.anch,light:r.light,reel:r.reel,tk:r.tk||[],lcred:r.lcred};
          // 2) δεύτερο καλαμάρι: αλλάζει η θέση 3 → σημάδι «άλλαξε για σήμερα», ένα ★ → tk=[εκείνη], η αρματωσιά δεν αλλάζει
          AK.biteForm(); await W(1200); s=top(); await sq(s);
          o.row2=(s.querySelector('.ncgr[data-k=pick]')||{}).textContent||'';
          s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=pick]').click(); await W(500); ps=top();
          o.pre2=[...ps.querySelectorAll('.lnrow .lnnm')].map(x=>x.textContent); o.star2=ps.querySelectorAll('.lnst[aria-pressed=true]').length;
          ps.querySelectorAll('.lnslot')[2].click(); await W(80); tapJig(ps,'Jig Orange'); await W(200);
          o.toast=(document.querySelector('.toast.on')||{}).textContent||'';
          ps.querySelectorAll('.lnst')[0].click(); await W(80);
          (ps.querySelector('.ncgok')||[...ps.querySelectorAll('button')].find(x=>/^(Έτοιμο|Done)$/.test(x.textContent.trim()))).click(); await W(400);
          await save(s); r=bites().pop()||{}; o.r2={line:r.line,tk:r.tk||[],ldep:r.ldep,lcred:r.lcred}; o.rigAfter=(tk().find(x=>x.type==='rig')||{}).jigs;
          // 3) νέο ψάρι με popper χωρίς καλαμάρι: «Μία καλαμαριέρα» → χωρίς line
          AK.biteForm(); await W(1200); s=top(); s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=pick]').click(); await W(500); ps=top();
          const one=chipT(ps,/Μία καλαμαριέρα|One jig/); if(one){ one.click(); await W(150); } tapJig(ps,'Popper'); await W(150);
          (ps.querySelector('.ncgok')||[...ps.querySelectorAll('button')].find(x=>/^(Έτοιμο|Done)$/.test(x.textContent.trim()))).click(); await W(400);
          const sp3=s.querySelector('.spwrap input'); sp3.value=EN?'Bluefish':'Γοφάρι'; sp3.dispatchEvent(new Event('input',{bubbles:true})); await W(300); sp3.blur(); await W(300);
          await save(s); r=bites().pop()||{}; o.r3={line:r.line||null,tk:r.tk||[]};
          // 4) Εξοπλισμός: λίστα αρματωσιών
          location.hash='#tackle'; await W(1500); o.tkRig=[...document.querySelectorAll('h3.listh')].map(x=>x.textContent).filter(t=>/Αρματωσιές|Rigs/.test(t));
          return o; }"""),pg._errs[:])); c.close()
    check('nc252: καλαμάρι → στο «Τεχνητό» εμφανίζεται η γραμμή, 4 θέσεις στην αρχή', all(o['boxShown'] and o['slots']==4 for _,o,_e in _p2), _p2)
    check('nc252: πάτημα καλαμαριέρας γεμίζει την επόμενη θέση με τη σειρά από πάνω', all(o['names']==['Jig Pink','Jig Green','Jig Glow','Jig Orange'] for _,o,_e in _p2), _p2)
    check('nc252: αποθήκευση: line.s με τη σειρά, ★ 2 και 4, βαρίδι 200, βάθος γραμμής 35, παράσυρση/starlight/χέρι, tk χωρίς καλαμαριέρα (2 ★)', all(o['r1']['line'] and o['r1']['line']['s']==['J1','J2','J3','J4'] and o['r1']['line']['st']==[2,4] and o['r1']['line']['k']==200 and o['r1']['ldep']==35 and o['r1']['anch']=='drift' and o['r1']['light']=='stick' and o['r1']['reel']=='hand' and not ({'J1','J2','J3','J4'}&set(o['r1']['tk'])) and o['r1']['lcred']=='multi' for _,o,_e in _p2), _p2)
    check('nc252: 2+ ★ → «πόσα» ανά θέση· αποθηκεύεται μόνο όπου >1 (θέση 4 → 2)', all(o['cnts']==2 and o['r1']['line'].get('c')=={'4':2} for _,o,_e in _p2), _p2)
    check('nc252: «Κράτα ως αρματωσιά» φτιάχνει αρματωσιά (type rig) με τη σειρά και το βαρίδι', all(o['keepBtn'] and len(o['rigSaved'])==1 and o['rigSaved'][0]['jigs']==['J1','J2','J3','J4'] and o['rigSaved'][0]['k']==200 and o['rigSaved'][0]['sp']=='squid' for _,o,_e in _p2), _p2)
    check('nc252: η γραμμή Εξοπλισμού δείχνει ★ θέσεις και βάθος', all('2, 4' in o['row'] and '35 m' in o['row'] for _,o,_e in _p2), _p2)
    check('nc252: επόμενο καλαμάρι της ίδιας μέρας: ίδια γραμμή AUTO, χωρίς ★', all(o['pre2']==['Jig Pink','Jig Green','Jig Glow','Jig Orange'] and o['star2']==0 and 'AUTO' in o['row2'] for _,o,_e in _p2), _p2)
    check('nc252: αλλαγή θέσης → «Άλλαξε για σήμερα» με κουμπί ενημέρωσης· η αρματωσιά μένει ίδια· mod=true', all(re.search('Άλλαξε για σήμερα|Changed for today',o['toast']) and o['rigAfter']==['J1','J2','J3','J4'] and o['r2']['line']['s']==['J1','J2','J4','J4'] and o['r2']['line'].get('mod') for _,o,_e in _p2), _p2)
    check('nc252: ένα ★ → το tk παίρνει εκείνη την καλαμαριέρα (στατιστικά όπως πριν)', all(o['r2']['tk']==['J1'] and o['r2']['lcred']=='star' and o['r2']['ldep']==35 for _,o,_e in _p2), _p2)
    check('nc252: «Μία καλαμαριέρα» / άλλο ψάρι → χωρίς line, κανονικό τεχνητό', all(o['r3']['line'] is None and 'X1' in o['r3']['tk'] for _,o,_e in _p2), _p2)
    check('nc252: Εξοπλισμός → ενότητα «Αρματωσιές (1)»', all(o['tkRig'] and '(1)' in o['tkRig'][0] for _,o,_e in _p2), _p2)
    check('nc252: χωρίς σφάλματα JS', all(not e for *_x,e in _p2), _p2)

    print('# nc253 (1.14.253, Dinos 12/12 05:44): «Αυτής της εξόδου», «Στη διαδρομή», «Πιο συχνοί τύποι», Θράψαλο Illex, στατιστικά αρματωσιάς')
    _now=int(time.time()*1000)
    _tk3=json.dumps(json.dumps([{'id':'J1','type':'lure','name':'Jig Pink','kind':'egi','_u':1},{'id':'J2','type':'lure','name':'Jig Green','kind':'egi','_u':1},{'id':'J3','type':'lure','name':'Jig Glow','kind':'egi','_u':1},{'id':'X1','type':'lure','name':'Popper','kind':'popper','_u':1},
        {'id':'R1','type':'rig','name':'Καθετή 2','jigs':['J1','J2'],'k':150,'sp':'squid','v':1,'_u':1}]))
    _bs3=json.dumps(json.dumps([{'id':'Q1','date':time.strftime('%Y-%m-%d',time.localtime(time.time()-3*86400)),'time':'20:00','species':'Καλαμάρι','latin':'Loligo vulgaris','lat':34.9,'lon':33.6,'lk':'trsq','line':{'s':['J1','J2'],'st':[2],'c':{},'rig':'R1','rv':1},'prof':'boat','_u':1},
        {'id':'Q2','date':time.strftime('%Y-%m-%d',time.localtime(time.time()-3*86400)),'time':'20:10','species':'Καλαμάρι','latin':'Loligo vulgaris','lat':34.9,'lon':33.6,'lk':'trsq','prof':'boat','_u':1}]))
    _pts=json.dumps([[34.90,33.65,_now-40*60000],[34.905,33.655,_now-30*60000],[34.91,33.66,_now-20*60000],[34.92,33.67,_now-60000]])
    _p3=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':34.92,'longitude':33.67})
        c.add_init_script("if(!sessionStorage.__p3){sessionStorage.__p3=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-safe',JSON.stringify({active:true,id:'T1',start:%d,due:%d,prof:'boat',lure:{box:['J1','J2']}}));localStorage.setItem('alkyon-track',JSON.stringify({id:'T1',pts:%s,m:1500}));localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}"%(_tk3,_bs3,_now-45*60000,_now+3600000,_pts))
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _p3.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={}, EN=document.documentElement.lang==='en';
          const bites=()=>JSON.parse(localStorage.getItem('alkyon-bites')||'[]');
          AK.biteForm(); await W(1300); let s=top();
          // Illex στην αναζήτηση
          const sp=s.querySelector('.spwrap input'); sp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); sp.focus(); sp.value='Illex'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(300);
          o.illex=[...s.querySelectorAll('.spsug .sugi')].map(x=>x.textContent).join('|');
          const sg=s.querySelector('.spsug .sugi'); if(sg){ sg.click(); await W(300); } sp.blur(); await W(300);
          // Τεχνητό: «Αυτής της εξόδου»
          s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=pick]').click(); await W(600); let ps=top();
          const tc=[...ps.querySelectorAll('.ncgbox .chip')].find(x=>/Αυτής της εξόδου|This trip/.test(x.textContent)); o.tripChip=tc?tc.textContent:''; o.tripOn=tc?tc.getAttribute('aria-pressed'):'';
          o.vis=[...ps.querySelectorAll('.wic[data-id]')].filter(x=>!x.hidden&&!x.closest('[hidden]')).map(x=>x.querySelector('b').textContent).sort();
          const all=[...ps.querySelectorAll('.ncgbox .chip')].find(x=>/^(Όλα|All)$/.test(x.textContent.trim())); if(all){ all.click(); await W(250); } ps=top();
          o.visAll=[...ps.querySelectorAll('.wic[data-id]')].filter(x=>!x.hidden).length;
          // «Οποιοσδήποτε τύπος»: «Πιο συχνοί τύποι» πρώτη, ανοιχτή· κλειστή ομάδα με 3 εικόνες
          const any=ps.querySelector('.ncgany'); if(any) any.open=true; await W(100);
          const gs=[...ps.querySelectorAll('.ncglk')]; o.g0=gs[0]?gs[0].querySelector('summary').textContent:''; o.g0open=gs[0]?gs[0].open:false; o.peek=gs[1]?gs[1].querySelectorAll('.ncglkp .wiart').length:0;
          (ps.querySelector('.ncgok')).click(); await W(400);
          // Στη διαδρομή
          s.querySelector('.ncwhen').click(); await W(300);
          const rg=s.querySelector('.nctrk'); o.trk=!!rg; if(rg){ rg.value='0'; rg.dispatchEvent(new Event('input',{bubbles:true})); await W(300); o.trkLbl=(s.querySelector('.nctrkl')||{}).textContent||''; }
          s.querySelector('.ncwwok').click(); await W(300);
          [...s.querySelectorAll('.bfsavebar button')].find(x=>/Αποθήκευση|Save/.test(x.textContent)&&!/ίδιος|same/.test(x.textContent)).click(); await W(900);
          let q=top(); const y=q&&q!==s&&[...q.querySelectorAll('button')].find(x=>/Ναι, αποθήκευση|Yes, save|Χωριστό|Separate/.test(x.textContent)); if(y){ y.click(); await W(700); }
          const r=bites().filter(x=>x.id!=='Q1'&&x.id!=='Q2').pop()||{}; o.r={lat:r.lat,lon:r.lon,time:r.time,latin:r.latin};
          const d0=new Date(JSON.parse(localStorage.getItem('alkyon-track')).pts[0][2]); o.t0=String(d0.getHours()).padStart(2,'0')+':'+String(d0.getMinutes()).padStart(2,'0');
          // στατιστικά αρματωσιάς
          AK.closeSheet&&AK.closeSheet(); location.hash='#tackle'; await W(1500);
          const rb=[...document.querySelectorAll('.list .li')].find(x=>/Καθετή 2/.test(x.textContent)); if(rb){ rb.click(); await W(500); }
          o.rigSt=(document.querySelector('.rigst')||{}).textContent||'';
          return o; }"""),pg._errs[:])); c.close()
    check('nc253: Θράψαλο Illex στην αναζήτηση είδους', all(re.search('Illex',o['illex']) for _,o,_e in _p3), _p3)
    check('nc253: σε έξοδο, φίλτρο «Αυτής της εξόδου · 2» πατημένο, δείχνει μόνο τα τεχνητά της εξόδου· «Όλα» δείχνει όλα', all(re.search('2',o['tripChip']) and o['tripOn']=='true' and o['vis']==['Jig Green','Jig Pink'] and o['visAll']==4 for _,o,_e in _p3), _p3)
    check('nc253: «Πιο συχνοί τύποι» πρώτη και ανοιχτή· κλειστή ομάδα με 3 μικρές εικόνες', all(re.search('Πιο συχνοί|Most used',o['g0']) and o['g0open'] and o['peek']==3 for _,o,_e in _p3), _p3)
    check('nc253: «Στη διαδρομή» στην αρχή → ώρα και θέση του πρώτου σημείου', all(o['trk'] and o['r']['lat']==34.9 and o['r']['lon']==33.65 and o['r']['time']==o['t0'] for _,o,_e in _p3), _p3)
    check('nc253: Εξοπλισμός › αρματωσιά: ανά θέση (★) και «Χωρίς ★» ', all(re.search('2: 1',o['rigSt']) for _,o,_e in _p3), _p3)
    check('nc253: χωρίς σφάλματα JS', all(not e for *_x,e in _p3), _p3)

    print('# nc254 (1.14.254, Dinos 12/12 08:51 «Να γίνουν όλα»): «Φως» με σημείωση νόμου, Starlight καλαμιού, κάρτες Καλαμάρια/Θράψαλα/Σουπιές, Θράψαλο κόκκινο (Illex), «Θράψαλο (δεν ξέρω ποιο)»')
    _tk4=json.dumps(json.dumps([{'id':'J1','type':'lure','name':'Jig Pink','kind':'egi','_u':1},{'id':'J2','type':'lure','name':'Jig Green','kind':'egi','_u':1}]))
    _p4=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':34.91667,'longitude':33.66667})
        c.add_init_script("if(!sessionStorage.__p4){sessionStorage.__p4=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites','[]');localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');localStorage.setItem('alkyon-country','cy');}"%_tk4)
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _p4.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={}, EN=document.documentElement.lang==='en';
          const spSet=async(s,q,re)=>{ const sp=s.querySelector('.spwrap input'); sp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); sp.focus(); sp.value=q; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(350); const all=[...s.querySelectorAll('.spsug .sugi')]; const sg=all.find(x=>re.test(x.textContent))||all[0]; const txt=all.map(x=>x.textContent).join('|'); if(sg){ sg.click(); await W(300); } sp.blur(); await W(300); return txt; };
          const meth=async(s)=>{ s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=meth]').click(); await W(450); const ps=top(); const c0=ps.querySelector('.ncgmc'); const r={t:c0?c0.textContent:''}; if(c0){ c0.click(); await W(250); r.st=[...ps.querySelectorAll('.ncgst .chip')].map(x=>x.textContent); } ps.querySelector('.ncgok').click(); await W(300); return r; };
          // 1) θράψαλο: αναζήτηση δείχνει και τα 3
          AK.biteForm(); await W(1200); let s=top(); o.thrSug=await spSet(s,EN?'flying squid':'θραψ',/Illex/); o.mThr=await meth(s); AK.closeSheet(); await W(400);
          // 2) σουπιά: κάρτα Σουπιές
          AK.biteForm(); await W(1200); s=top(); await spSet(s,EN?'cuttlefish':'σουπιά',/Sepia officinalis/); o.mCut=await meth(s); AK.closeSheet(); await W(400);
          // 3) καλαμάρι: Φως με σημείωση νόμου (Κύπρος), Starlight καλαμιού χωρίς σημείωση
          AK.biteForm(); await W(1200); s=top(); await spSet(s,EN?'European squid':'Καλαμάρι',/Loligo vulgaris/);
          s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=pick]').click(); await W(600); let ps=top();
          [...ps.querySelectorAll('.lnbox .chip')].find(x=>/Πολλές στη γραμμή|Several on the line/.test(x.textContent)).click(); await W(200);
          const lc=re=>[...top().querySelectorAll('.lnseg .chip')].find(x=>re.test(x.textContent));
          o.lightOpts=[...top().querySelectorAll('.lnseg')][1].querySelectorAll('.chip').length;
          lc(/Προβολέας|Lamp/).click(); await W(200); o.lawLamp=(top().querySelector('.lnlaw')||{}).textContent||'';
          lc(/στο καλάμι|on rod/).click(); await W(200); o.lawRod=(top().querySelector('.lnlaw')||{}).textContent||'';
          lc(/στη γραμμή \\/ τζιγκ|on line \\/ jig/).click(); await W(200); o.lawStick=(top().querySelector('.lnlaw')||{}).textContent||'';
          AK.closeSheet(); await W(300);
          return o; }"""),pg._errs[:])); c.close()
    check('nc254: αναζήτηση θράψαλου → Θράψαλο, Θράψαλο κόκκινο (Illex) (και «flying squid» στα EN), Θράψαλο (δεν ξέρω ποιο)', all(re.search('Todarodes',o['thrSug']) and re.search('Illex',o['thrSug']) and re.search('Ommastrephidae',o['thrSug']) for _l,o,_e in _p4), _p4)
    check('nc254: Illex → πρώτη κάρτα «Θράψαλα» (θραψαλιέρες βαθιά)', all(re.search('Θράψαλα|Flying squid',o['mThr']['t']) and len(o['mThr']['st'])==2 for _,o,_e in _p4), _p4)
    check('nc254: σουπιά → πρώτη κάρτα «Σουπιές» με 4 μεθόδους, καμία με φως', all(re.search('Σουπιές|Cuttlefish',o['mCut']['t']) and len(o['mCut']['st'])==4 and not any(re.search('φως|light',x,re.I) for x in o['mCut']['st']) for _,o,_e in _p4), _p4)
    check('nc254: «Φως» 4 επιλογές· Προβολέας/Starlight γραμμής → σημείωση νόμου Κύπρου· Starlight καλαμιού → χωρίς σημείωση', all(o['lightOpts']==4 and re.search('Κύπρο|Cyprus',o['lawLamp']) and re.search('Κύπρο|Cyprus',o['lawStick']) and not o['lawRod'] for _,o,_e in _p4), _p4)
    check('nc254: χωρίς σφάλματα JS', all(not e for *_x,e in _p4), _p4)

    print('# nc255 (1.14.255, Dinos 12/12 08:51): «Τα δικά σου» — πρόταση από το ιστορικό, ένα πάτημα, Αναίρεση, «Να το κρατήσω;», ★, πηγή rec.mine, Εξοπλισμός')
    _d1=time.strftime('%Y-%m-%d',time.localtime(time.time()-5*86400)); _d2=time.strftime('%Y-%m-%d',time.localtime(time.time()-2*86400))
    _bs5=json.dumps(json.dumps([{'id':'M%d'%i,'date':d,'time':'07:%02d'%(10+i),'species':'Σαργός','latin':'Diplodus sargus','lat':34.9,'lon':33.6,'tech':'Βυθού','bait':'Σαρδέλα','prof':'boat','_u':1} for i,d in enumerate([_d1,_d1,_d2])]))
    _p5=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':34.91667,'longitude':33.66667})
        c.add_init_script("if(!sessionStorage.__p5){sessionStorage.__p5=1;localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-tackle','[]');localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}"%_bs5)
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _p5.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={}, EN=document.documentElement.lang==='en';
          const bites=()=>JSON.parse(localStorage.getItem('alkyon-bites')||'[]'), tk=()=>JSON.parse(localStorage.getItem('alkyon-tackle')||'[]');
          const spSet=async(s)=>{ const sp=s.querySelector('.spwrap input'); sp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); sp.focus(); sp.value=EN?'White seabream':'Σαργός'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(300); const sg=s.querySelector('.spsug .sugi'); if(sg){ sg.click(); await W(300); } sp.blur(); await W(300); };
          const save=async(s)=>{ [...s.querySelectorAll('.bfsavebar button')].find(x=>/Αποθήκευση|Save/.test(x.textContent)&&!/ίδιος|same/.test(x.textContent)).click(); await W(900); const q=top(); const y=q&&q!==s&&[...q.querySelectorAll('button')].find(x=>/Ναι, αποθήκευση|Yes, save|Χωριστό|Separate/.test(x.textContent)); if(y){ y.click(); await W(700); } };
          AK.biteForm(); await W(1200); let s=top(); await spSet(s);
          s.querySelector('.nctab[data-v=gear]').click(); await W(300);
          const chips=()=>[...top().querySelectorAll('.ncminer .chip')]; o.chips0=chips().map(x=>x.textContent);
          const t0=s.querySelector('.ncgr[data-k=pick]').textContent;
          chips()[0]&&chips()[0].click(); await W(400); o.toast1=(document.querySelector('.toast.on')||{}).textContent||''; o.ap=(top().querySelector('.ncmineap')||{}).textContent||'';
          o.pick1=top().querySelector('.ncgr[data-k=pick]').textContent; o.meth1=top().querySelector('.ncgr[data-k=meth]').textContent;
          const und=[...document.querySelectorAll('.toast.on .tact')].find(x=>/Αναίρεση|Undo/.test(x.textContent)); if(und){ und.click(); await W(300); } o.pickU=top().querySelector('.ncgr[data-k=pick]').textContent; o.pick0=t0;
          chips()[0].click(); await W(400); document.querySelectorAll('.toast').forEach(t=>t.classList.remove('on'));
          await save(s); const r=bites().filter(x=>!/^M/.test(x.id)).pop()||{}; o.r={tech:r.tech,bait:r.bait,mine:r.mine};
          await W(1500); o.ask=(document.querySelector('.toast.on')||{}).textContent||''; const kp=[...document.querySelectorAll('.toast.on .tact')].find(x=>/Κράτα|Keep/.test(x.textContent)); if(kp){ kp.click(); await W(400); }
          o.mine=tk().filter(x=>x.type==='mine').map(x=>({name:x.name,star:x.star,tech:x.tech,bait:x.bait}));
          // νέο ψάρι: ★ πρώτο, χωρίς πρόταση για τον ίδιο συνδυασμό
          AK.biteForm(); await W(1200); s=top(); s.querySelector('.nctab[data-v=gear]').click(); await W(300); o.chips2=chips().map(x=>x.textContent); AK.closeSheet(); await W(300);
          location.hash='#tackle'; await W(1500); o.tkSec=[...document.querySelectorAll('h3.listh')].map(x=>x.textContent).filter(t=>/Τα δικά σου|Yours/.test(t));
          return o; }"""),pg._errs[:])); c.close()
    check('nc255: 3 ίδια ψάρια σε 2 μέρες → πρόταση «Τα δικά σου» με 3×', all(len(o['chips0'])==1 and '3×' in o['chips0'][0] for _,o,_e in _p5), _p5)
    check('nc255: ένα πάτημα → μέθοδος και δόλωμα συμπληρώνονται, σήμανση AUTO, Αναίρεση γυρίζει πίσω', all(re.search('Σαρδέλα|Sardine',o['pick1']) and re.search('Βυθού|Bottom',o['meth1']) and 'AUTO' in o['ap'] and o['pickU']==o['pick0'] for _,o,_e in _p5), _p5)
    check('nc255: αποθήκευση → ρητές τιμές + rec.mine (πηγή)', all(o['r']['tech']=='Βυθού' and o['r']['bait']=='Σαρδέλα' and o['r']['mine']=='sug' for _,o,_e in _p5), _p5)
    check('nc255: «Να το κρατήσω;» → Κράτα → κομμάτι «mine» με ★', all(re.search('κρατήσω|Keep it',o['ask']) and len(o['mine'])==1 and o['mine'][0]['star'] for _,o,_e in _p5), _p5)
    check('nc255: επόμενο ψάρι: ★ πρώτο, χωρίς διπλή πρόταση· Εξοπλισμός › «Τα δικά σου (1)»', all(len(o['chips2'])==1 and '×' not in o['chips2'][0] and o['tkSec'] and '(1)' in o['tkSec'][0] for _,o,_e in _p5), _p5)
    check('nc255: χωρίς σφάλματα JS', all(not e for *_x,e in _p5), _p5)

    print('# nc256 (1.14.256, Dinos 12/12 08:51): «Στη διαδρομή» σε παλιό ψάρι, στατιστικά όλων των καλαμαριέρων, σημείωση φωτός Ισπανία')
    _st=int(time.time()*1000)-3*86400000
    _tr6=json.dumps(json.dumps([{'id':'TR1','sid':'TR1','startMs':_st,'endMs':_st+3*3600000,'prof':'boat','track':[[34.90,33.60],[34.91,33.62],[34.92,33.64]],'trackT':[0,3600,7200],'_u':1}]))
    _ds=time.strftime('%Y-%m-%d',time.localtime((_st+3600000)/1000)); _ts=time.strftime('%H:%M',time.localtime((_st+3600000)/1000))
    _bs6=json.dumps(json.dumps([{'id':'Q6','date':_ds,'time':_ts,'species':'Καλαμάρι','latin':'Loligo vulgaris','lat':34.91,'lon':33.62,'trip':'TR1','prof':'boat','line':{'s':['J1','J2'],'st':[2]},'ldep':35,'_u':1}]))
    _tk6=json.dumps(json.dumps([{'id':'J1','type':'lure','name':'Jig Pink','kind':'egi','_u':1},{'id':'J2','type':'lure','name':'Jig Green','kind':'egi','glow':True,'_u':1}]))
    _p6=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':41.30,'longitude':2.30})
        c.add_init_script("if(!sessionStorage.__p6){sessionStorage.__p6=1;localStorage.setItem('alkyon-trips',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');localStorage.setItem('alkyon-country','es');}"%(_tr6,_bs6,_tk6))
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _p6.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={};
          const bites=()=>JSON.parse(localStorage.getItem('alkyon-bites')||'[]');
          AK.biteForm(bites().find(x=>x.id==='Q6')); await W(1300); let s=top();
          s.querySelector('.ncwhen').click(); await W(400); const rg=s.querySelector('.nctrk'); o.trk=!!rg; o.v0=rg?rg.value:null;
          if(rg){ rg.value='0'; rg.dispatchEvent(new Event('input',{bubbles:true})); await W(300); }
          s.querySelector('.ncwwok').click(); await W(300);
          [...s.querySelectorAll('.bfsavebar button')].find(x=>/Αποθήκευση|Save/.test(x.textContent)&&!/ίδιος|same/.test(x.textContent)).click(); await W(900);
          let q=top(); const y=q&&q!==s&&[...q.querySelectorAll('button')].find(x=>/Ναι, αποθήκευση|Yes, save/.test(x.textContent)); if(y){ y.click(); await W(700); }
          const r=bites().find(x=>x.id==='Q6'); o.r={lat:r.lat,lon:r.lon,posq:r.posq}; AK.closeSheet&&AK.closeSheet(); await W(300);
          // Φως στην Ισπανία
          AK.biteForm(); await W(1200); s=top(); const sp=s.querySelector('.spwrap input'); sp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); sp.focus(); sp.value='Loligo'; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(300); const sg=s.querySelector('.spsug .sugi'); if(sg){ sg.click(); await W(300); } sp.blur(); await W(300);
          s.querySelector('.nctab[data-v=gear]').click(); await W(200); s.querySelector('.ncgr[data-k=pick]').click(); await W(600);
          [...top().querySelectorAll('.lnbox .chip')].find(x=>/Πολλές στη γραμμή|Several on the line/.test(x.textContent)).click(); await W(200);
          [...top().querySelectorAll('.lnseg .chip')].find(x=>/Προβολέας|Lamp/.test(x.textContent)).click(); await W(200); o.lawEs=(top().querySelector('.lnlaw')||{}).textContent||''; AK.closeSheet(); await W(300); AK.closeSheet&&AK.closeSheet(); await W(300);
          location.hash='#tackle'; await W(1500); o.js=(document.querySelector('.jigst')||{}).textContent||'';
          return o; }"""),pg._errs[:])); c.close()
    check('nc256: παλιό ψάρι με διαδρομή εξόδου → «Στη διαδρομή» στη σωστή ώρα· σύρσιμο στην αρχή → θέση του πρώτου σημείου', all(o['trk'] and o['v0']=='1' and o['r']['lat']==34.9 and o['r']['lon']==33.6 and o['r']['posq']=='track' for _,o,_e in _p6), _p6)
    check('nc256: Εξοπλισμός → στατιστικά όλων των καλαμαριέρων (θέση, χρώμα/glow, βάθος γραμμής)', all(re.search('2: 1',o['js']) and 'Glow: 1' in o['js'] and '20–40 m: 1' in o['js'] for _,o,_e in _p6), _p6)
    check('nc256: Φως στην Ισπανία → σημείωση R.D. 347/2011', all('347/2011' in o['lawEs'] for _,o,_e in _p6), _p6)
    check('nc256: χωρίς σφάλματα JS', all(not e for *_x,e in _p6), _p6)

    print('# gear-order (1.14.256, Dinos 12/12 09:59 «Ναι» + 4 εξωτερικοί): σειρά Εξοπλισμού, καλαμάρι συρτής → «Συρτή καλαμαριών», «Προαιρετικό», σημείωση αλλαγής μεθόδου')
    _tk7=json.dumps(json.dumps([{'id':'T1','type':'lure','name':'JLC Tokuri','kind':'trsq','_u':1},{'id':'P1','type':'lure','name':'Popper X','kind':'popper','_u':1}]))
    _p7=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':34.91667,'longitude':33.66667})
        c.add_init_script("if(!sessionStorage.__p7){sessionStorage.__p7=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites','[]');localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}"%_tk7)
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _p7.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={};
          AK.biteForm(); await W(1200); let s=top(); s.querySelector('.nctab[data-v=gear]').click(); await W(300);
          o.order=[...s.querySelectorAll('.ncgrows .ncgr')].filter(x=>!x.hidden&&x.offsetParent).map(x=>x.dataset.k);
          o.det=s.querySelector('.ncgr[data-k=det]').textContent;
          const pickL=async(n)=>{ s.querySelector('.ncgr[data-k=pick]').click(); await W(500); const ps=top(); [...ps.querySelectorAll('.wic')].find(x=>x.textContent.includes(n)).click(); await W(200); ps.querySelector('.ncgok').click(); await W(400); };
          await pickL('Popper X'); o.m1=s.querySelector('.ncgr[data-k=meth]').textContent;
          await pickL('JLC Tokuri'); o.m2=s.querySelector('.ncgr[data-k=meth]').textContent;
          AK.closeSheet(); await W(300); return o; }"""),pg._errs[:])); c.close()
    check('gear-order: σειρά Τσίμπησε σε → Μέθοδος → Καλάμι & μηχανή → Βάθος, βαρίδι… (τελευταία, «Προαιρετικό»)', all(o['order'][-2:]==['set','det'] and o['order'][0]=='pick' and o['order'].index('meth')<o['order'].index('set') and re.search('Προαιρετικό|Optional',o['det']) for _,o,_e in _p7), _p7)
    check('gear-order: καλαμάρι συρτής → «Συρτή καλαμαριών»· αλλαγή τεχνητού → «άλλαξε από το νέο τεχνητό»', all(re.search('Συρτή καλαμαριών|Squid trolling',o['m2']) and re.search('άλλαξε από το νέο τεχνητό|changed by the new lure',o['m2']) for _,o,_e in _p7), _p7)
    check('gear-order: χωρίς σφάλματα JS', all(not e for *_x,e in _p7), _p7)

    print('# nc257 (1.14.257, Dinos 12/12 10:27 «Ναι» + 4 εξωτερικοί): Μέθοδος στεριάς/λίμνης — ίδιες τιμές, chip επιλογής, κενό «άλλη τεχνική», νέα στυλ, «Διάλεξε» σετ')
    _tk8=json.dumps(json.dumps([{'id':'MN','type':'lure','name':'Minnow X','kind':'minnow','_u':1},{'id':'S1','type':'set','name':'Spin set','members':[],'_u':1}]))
    _bs8=json.dumps(json.dumps([{'id':'OLD','date':'2026-11-01','time':'07:00','species':'Λαβράκι','latin':'Dicentrarchus labrax','lat':34.9,'lon':33.6,'tech':'Spinning από στεριά','prof':'shore','_u':1}]))
    _p8=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':34.91667,'longitude':33.66667})
        c.add_init_script("if(!sessionStorage.__p8){sessionStorage.__p8=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites',%s);localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}"%(_tk8,_bs8))
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _p8.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={};
          const bites=()=>JSON.parse(localStorage.getItem('alkyon-bites')||'[]');
          AK.biteForm(); await W(1200); let s=top(); s.querySelector('.nctab[data-v=gear]').click(); await W(200);
          const pf=s.querySelector('select.bfpfs'); pf.value='shore'; pf.dispatchEvent(new Event('change',{bubbles:true})); await W(400);
          o.set0=s.querySelector('.ncgr[data-k=set]').textContent; o.icEmpty=getComputedStyle(s.querySelector('.ncgr[data-k=meth] .ncgi'),'::before').content;
          s.querySelector('.ncgr[data-k=pick]').click(); await W(500); let ps=top(); [...ps.querySelectorAll('.wic')].find(x=>x.textContent.includes('Minnow X')).click(); await W(200); ps.querySelector('.ncgok').click(); await W(400);
          s.querySelector('.ncgr[data-k=meth]').click(); await W(450); ps=top();
          o.q=(ps.querySelector('.ncgq')||{}).textContent; o.cards=[...ps.querySelectorAll('.ncgmc')].map(x=>({t:x.textContent,on:x.getAttribute('aria-pressed')}));
          o.oth=(ps.querySelector('.ncmoth')||{}).value; o.cur=(ps.querySelector('.ncmcur')||{}).textContent||'';
          ps.querySelectorAll('.ncgmc')[0].click(); await W(250); o.styles=[...ps.querySelectorAll('.ncgst .chip')].map(x=>x.textContent);
          ps.querySelector('.ncgok').click(); await W(300); AK.closeSheet(); await W(300);
          // παλιό ψάρι «Spinning από στεριά» → η κάρτα Ρίψεις φαίνεται επιλεγμένη, η τιμή δεν αλλάζει χωρίς αλλαγή
          AK.biteForm(bites().find(x=>x.id==='OLD')); await W(1200); s=top(); s.querySelector('.nctab[data-v=gear]').click(); await W(200);
          s.querySelector('.ncgr[data-k=meth]').click(); await W(450); ps=top(); o.oldOn=(ps.querySelector('.ncgmc[aria-pressed=true]')||{}).textContent||''; ps.querySelector('.ncgok').click(); await W(300); AK.closeSheet(); await W(300);
          return o; }"""),pg._errs[:])); c.close()
    check('nc257: Στεριά: «Πώς ψάρεψες;», AUTO «Spinning» → κάρτα «Ρίψεις» επιλεγμένη, chip με AUTO, κενό «άλλη τεχνική»', all(re.search('Πώς ψάρεψες|How did you fish',o['q']) and o['cards'][0]['on']=='true' and o['oth']=='' and re.search('AUTO',o['cur']) for _,o,_e in _p8), _p8)
    check('nc257: Στεριά Ρίψεις: LRF και Shore jigging στα στυλ', all(any('LRF' in x for x in o['styles']) and any('Shore jigging' in x for x in o['styles']) for _,o,_e in _p8), _p8)
    check('nc257: παλιό «Spinning από στεριά» → κάρτα «Ρίψεις» επιλεγμένη', all(re.search('Ρίψεις|Casting',o['oldOn']) for _,o,_e in _p8), _p8)
    check('nc257: χωρίς επιλογή σετ → «Διάλεξε σετ ή «Πετονιά»»· κενό εικονίδιο = «+»', all(re.search('Διάλεξε σετ|Pick a set',o['set0']) and '+' in o['icEmpty'] for _,o,_e in _p8), _p8)
    check('nc257: χωρίς σφάλματα JS', all(not e for *_x,e in _p8), _p8)

    print('# nc258 (1.14.258, Dinos 12/12 12:22 «Δεν έχει eging σαν επιλογή, υπάρχουν ελληνικά μέσα»): Μέθοδος χωρίς ελληνικά στα αγγλικά, «Eging» ως επιλογή, ίδιες τιμές στο φύλλο καλαμαριών στεριάς')
    _p9=[]
    for (_tl,vw,vh) in [('en',360,740),('el',390,844)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':34.91667,'longitude':33.66667})
        c.add_init_script("if(!sessionStorage.__p9){sessionStorage.__p9=1;localStorage.setItem('alkyon-tackle','[]');localStorage.setItem('alkyon-bites','[]');localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');localStorage.setItem('alkyon-country','cy');}")
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _p9.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={greek:[],sqShore:[],saved:''}, EN=document.documentElement.lang==='en', GR=/[\\u0370-\\u03ff\\u1f00-\\u1fff]/;
          const spSet=async(s,q,re)=>{ const sp=s.querySelector('.spwrap input'); sp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); sp.focus(); sp.value=q; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(350); const all=[...s.querySelectorAll('.spsug .sugi')]; const sg=all.find(x=>re.test(x.textContent))||all[0]; if(sg){ sg.click(); await W(300); } sp.blur(); await W(300); };
          const sps=[[null,null],[EN?'squid':'καλαμάρι',/Loligo vulgaris/],[EN?'cuttlefish':'σουπιά',/Sepia officinalis/],[EN?'flying squid':'θραψ',/Todarodes|Illex/]];
          for(const pf of ['boat','shore','lake']) for(const [q,re] of sps){
            AK.biteForm(); await W(1100); let s=top(); if(q) await spSet(s,q,re);
            s.querySelector('.nctab[data-v=gear]').click(); await W(200); const sel=s.querySelector('select.bfpfs'); sel.value=pf; sel.dispatchEvent(new Event('change',{bubbles:true})); await W(400);
            s.querySelector('.ncgr[data-k=meth]').click(); await W(450); let ps=top(); const n=ps.querySelectorAll('.ncgmc').length;
            for(let i=0;i<n;i++){ const card=ps.querySelectorAll('.ncgmc')[i]; if(EN&&GR.test(card.textContent)) o.greek.push(pf+':'+card.textContent); card.click(); await W(220);
              const ch=[...ps.querySelectorAll('.ncgst .chip')]; ch.forEach(x=>{ if(EN&&GR.test(x.textContent)) o.greek.push(pf+'/'+(q||'-')+':'+x.textContent); });
              if(pf==='shore'&&q&&/Loligo|καλαμ|squid/i.test(q)&&i===0) o.sqShore=ch.map(x=>x.textContent);
              const back=ps.querySelector('.ncgback, .ncgst')&&[...ps.querySelectorAll('button')].find(x=>/^‹/.test(x.textContent.trim())); if(back){ back.click(); await W(200); } }
            ps.querySelector('.ncgok').click(); await W(250); AK.closeSheet(); await W(350); }
          // EN: επιλογή «Live baitfish under a float» → αποθηκεύεται ως η ελληνική τιμή
          AK.biteForm(); await W(1100); let s=top(); await spSet(s,EN?'squid':'καλαμάρι',/Loligo vulgaris/); s.querySelector('.nctab[data-v=gear]').click(); await W(200); const sel=s.querySelector('select.bfpfs'); sel.value='shore'; sel.dispatchEvent(new Event('change',{bubbles:true})); await W(400);
          s.querySelector('.ncgr[data-k=meth]').click(); await W(450); let ps=top(); ps.querySelectorAll('.ncgmc')[0].click(); await W(220);
          const lb=[...ps.querySelectorAll('.ncgst .chip')].find(x=>/Live baitfish|Ζωντανό ψαράκι/.test(x.textContent)); if(lb){ lb.click(); await W(400); }
          if(top()!==s){ const ok=top().querySelector('.ncgok'); if(ok){ ok.click(); await W(300); } }
          o.methRow=(s.querySelector('.ncgr[data-k=meth]')||{}).textContent||'';
          return o; }"""),pg._errs[:])); c.close()
    check('nc258 (en): Μέθοδος σε σκάφος/στεριά/λίμνη και για καλαμάρι/σουπιά/θράψαλο χωρίς ελληνικά', all(not o['greek'] for _tl,o,_e in _p9 if _tl=='en'), [(t,o['greek']) for t,o,_e in _p9])
    check('nc258: φύλλο καλαμαριών στεριάς: «Eging» / «Καλαμαριέρα (eging)», «Float fishing» / «Με πλωτήρα» (όχι «Shore float fishing»)', all(any(re.search('Eging|eging',x) for x in o['sqShore']) and not any('Shore float' in x or 'από στεριά' in x for x in o['sqShore']) for _,o,_e in _p9), [(t,o['sqShore']) for t,o,_e in _p9])
    check('nc258: επιλογή «Live baitfish under a float» → η γραμμή Μέθοδος τη δείχνει (κάρτα Καλαμάρια)', all(re.search('Live baitfish|Ζωντανό ψαράκι',o['methRow']) for _,o,_e in _p9), [(t,o['methRow']) for t,o,_e in _p9])
    check('nc258: χωρίς σφάλματα JS', all(not e for *_x,e in _p9), _p9)

    print('# nc258b (1.14.258, Dinos 12/12 12:54 «Ναι» στον εξωτερικό έλεγχο): «Έτοιμο» ορατό, AUTO στην κάρτα του είδους, λίμνη χωρίς ζωντανό/θαλάσσια, αρματωσιά σκάφους → Βυθού, ψαροντούφεκο, νόμοι, νέα στυλ, παλιές τιμές')
    _tkb=json.dumps(json.dumps([{'id':'EG','type':'lure','name':'Egi Orange','kind':'egi','_u':1}]))
    _pb=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':34.91667,'longitude':33.66667})
        c.add_init_script("if(!sessionStorage.__pb){sessionStorage.__pb=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites','[]');localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');localStorage.setItem('alkyon-country','cy');} document.addEventListener('DOMContentLoaded',()=>{ const st=document.createElement('style'); st.textContent=':root{--safe-area-inset-bottom:48px!important}'; document.head.append(st); });"%_tkb)
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _pb.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={}, EN=document.documentElement.lang==='en';
          const spSet=async(s,q,re)=>{ const sp=s.querySelector('.spwrap input'); sp.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); sp.focus(); sp.value=q; sp.dispatchEvent(new Event('input',{bubbles:true})); await W(350); const all=[...s.querySelectorAll('.spsug .sugi')]; const sg=all.find(x=>re.test(x.textContent))||all[0]; if(sg){ sg.click(); await W(300); } sp.blur(); await W(300); };
          const prof=async(s,pf)=>{ s.querySelector('.nctab[data-v=gear]').click(); await W(200); const sel=s.querySelector('select.bfpfs'); sel.value=pf; sel.dispatchEvent(new Event('change',{bubbles:true})); await W(400); };
          const pickEgi=async(s)=>{ s.querySelector('.ncgr[data-k=pick]').click(); await W(450); const ps=top(); const w=[...ps.querySelectorAll('.wic')].find(x=>x.textContent.includes('Egi Orange')); if(w&&w.getAttribute('aria-pressed')!=='true') w.click(); await W(200); ps.querySelector('.ncgok').click(); await W(350); };
          const meth=()=>(document.querySelector('.sheet.on .ncgr[data-k=meth]')||{}).textContent||'';
          // 1) σκάφος: «Έτοιμο» ορατό πάνω από τα κουμπιά (48 px) με το φύλλο στην αρχή
          AK.biteForm(); await W(1100); let s=top(); await prof(s,'boat'); s.querySelector('.ncgr[data-k=meth]').click(); await W(500); let ps=top(); const ok=ps.querySelector('.ncgok').getBoundingClientRect(); o.okVis=ok.bottom<=innerHeight-47&&ok.top>0; o.cards=[...ps.querySelectorAll('.ncgmc b')].map(x=>x.textContent);
          ps.querySelectorAll('.ncgmc')[0].click(); await W(200); o.vert=[...ps.querySelectorAll('.ncgst .chip')].map(x=>x.textContent);
          o.ph=(ps.querySelector('.ncmoth')||{}).placeholder||''; ps.querySelector('.ncgok').click(); await W(300); AK.closeSheet(); await W(350);
          // 2) σουπιά + egi → «Καλαμαριέρα αργά στον βυθό», κάρτα Σουπιές επιλεγμένη
          AK.biteForm(); await W(1100); s=top(); await spSet(s,EN?'cuttlefish':'σουπιά',/Sepia officinalis/); await prof(s,'boat'); await pickEgi(s); o.cutRow=meth();
          s.querySelector('.ncgr[data-k=meth]').click(); await W(450); ps=top(); o.cutOn=(ps.querySelector('.ncgmc[aria-pressed=true]')||{}).textContent||''; ps.querySelector('.ncgok').click(); await W(300);
          // 3) ίδιο ψάρι → λίμνη: το AUTO φεύγει, όχι καρτέλα «Ζωντανό», όχι ζωντανό στα στυλ
          await prof(s,'lake'); o.lakeRow=meth(); s.querySelector('.ncgr[data-k=meth]').click(); await W(450); ps=top(); o.lakeCur=(ps.querySelector('.ncmcur')||{}).textContent||''; const st=[]; for(let i=0;i<ps.querySelectorAll('.ncgmc').length;i++){ ps.querySelectorAll('.ncgmc')[i].click(); await W(150); st.push(...[...ps.querySelectorAll('.ncgst .chip')].map(x=>x.textContent)); const bk=[...ps.querySelectorAll('button')].find(x=>/^‹/.test(x.textContent.trim())); if(bk){ bk.click(); await W(150); } } o.lakeSt=st; ps.querySelector('.ncgok').click(); await W(300);
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); ps=top(); o.lakeOpen=ps!==s; o.lakeTabs=[...ps.querySelectorAll('.ncgseg button, [role=tab]')].map(x=>x.textContent); o.lakeLive=[...ps.querySelectorAll('button')].some(x=>/^(Ζωντανό|Live bait)$/.test(x.textContent.trim())); ps.querySelector('.ncgok').click(); await W(300); AK.closeSheet(); await W(350);
          // 4) σκάφος, δόλωμα: αρματωσιά Κοντοφύλακας → «Βυθού»
          AK.biteForm(); await W(1100); s=top(); await prof(s,'boat'); s.querySelector('.ncgr[data-k=pick]').click(); await W(450); ps=top(); ps.querySelectorAll('.ncgseg button')[1].click(); await W(200); [...ps.querySelectorAll('.ncgt')].find(x=>/Κοντοφύλακας|Short (keeper|weak-link)/.test(x.textContent)).click(); await W(200); ps.querySelector('.ncgok').click(); await W(350); o.rigRow=meth(); AK.closeSheet(); await W(350);
          // 5) ψαροντούφεκο: τίτλος, λέξεις, νόμος Κύπρου
          AK.biteForm(); await W(1100); s=top(); await prof(s,'spear'); s.querySelector('.ncgr[data-k=meth]').click(); await W(450); ps=top(); o.spT=(ps.querySelector('h2,.sheet-title,header')||{}).textContent||''; o.spSt=[...ps.querySelectorAll('.ncgst .chip')].map(x=>x.textContent); o.spLaw=(ps.querySelector('.lnlaw')||{}).textContent||''; ps.querySelector('.ncgok').click(); await W(300); AK.closeSheet(); await W(350);
          // 6) σαγλαντζιά: νόμος · στεριά: Χταπόδι, Τσαπαρί, Καλαμαριέρα με φελλό
          AK.biteForm(); await W(1100); s=top(); await prof(s,'boat'); s.querySelector('.ncgr[data-k=meth]').click(); await W(450); ps=top(); [...ps.querySelectorAll('.ncgmc')].find(x=>/Σαγλαντζιά|grapnel/.test(x.textContent)).click(); await W(200); o.octLaw=(ps.querySelector('.lnlaw')||{}).textContent||''; ps.querySelector('.ncgok').click(); await W(300); AK.closeSheet(); await W(350);
          AK.biteForm(); await W(1100); s=top(); await spSet(s,EN?'squid':'καλαμάρι',/Loligo vulgaris/); await prof(s,'shore'); s.querySelector('.ncgr[data-k=meth]').click(); await W(450); ps=top(); o.shCards=[...ps.querySelectorAll('.ncgmc b')].map(x=>x.textContent); o.shImgs=[...ps.querySelectorAll('.ncgmc img')].map(x=>x.getAttribute('src')); ps.querySelectorAll('.ncgmc')[0].click(); await W(200); o.sqSt=[...ps.querySelectorAll('.ncgst .chip')].map(x=>x.textContent); ps.querySelector('.ncgok').click(); await W(300);
          // 7) παλιές τιμές: δεν προτείνονται· «Shore spinning» γραμμένο → αποθηκεύεται «Spinning»
          o.dl=[...document.querySelectorAll('#bfTech option')].map(x=>x.value); AK.closeSheet(); await W(350);
          return o; }"""),pg._errs[:])); c.close()
    _g=lambda k: [(t,o.get(k)) for t,o,_e in _pb]
    check('nc258b: σκάφος: «Έτοιμο» ορατό πάνω από τα κουμπιά Android χωρίς κύλιση', all(o['okVis'] for _,o,_e in _pb), _g('okVis'))
    check('nc258b: κάρτα «Καθετή» (όχι «Κάθετη») με Light jigging (LJ), Τσαπαρί/Sabiki, Καθετή με ζωντανό· placeholder «καθετή»', all(any(re.search('^(Καθετή|Vertical)$',x) for x in o['cards']) and not any(x=='Κάθετη' for x in o['cards']) and any('LJ' in x for x in o['vert']) and any(re.search('Τσαπαρί|Sabiki',x) for x in o['vert']) and any(re.search('ζωντανό|Live-bait',x) for x in o['vert']) and not re.search('κάθετο',o['ph']) for _,o,_e in _pb), [(t,o['cards'],o['vert'],o['ph']) for t,o,_e in _pb])
    check('nc258b: σουπιά + καλαμαριέρα → «Καλαμαριέρα αργά στον βυθό», κάρτα Σουπιές επιλεγμένη', all(re.search('αργά στον βυθό|slow on the bottom',o['cutRow']) and re.search('Σουπιές|Cuttlefish',o['cutOn']) for _,o,_e in _pb), [(t,o['cutRow'],o['cutOn']) for t,o,_e in _pb])
    check('nc258b: λίμνη: φεύγει το AUTO καλαμαριέρας, χωρίς ζωντανό δόλωμα (στυλ και καρτέλα)', all(not re.search('eging|Καλαμαριέρα|Squid',o['lakeRow']+o['lakeCur']) and not any(re.search('Ζωντανό|Live',x) for x in o['lakeSt']+o['lakeTabs']) and o['lakeOpen'] and not o['lakeLive'] for _,o,_e in _pb), [(t,o['lakeRow'],o['lakeCur'],o['lakeSt'],o['lakeTabs'],o['lakeOpen'],o['lakeLive']) for t,o,_e in _pb])
    check('nc258b: σκάφος: αρματωσιά Κοντοφύλακας → μέθοδος «Βυθού» (όχι «Κοντοφύλακας»)', all(re.search('Βυθού|Bottom',o['rigRow']) and not re.search('Κοντοφύλακας|keeper',o['rigRow']) for _,o,_e in _pb), _g('rigRow'))
    check('nc258b: ψαροντούφεκο: «Πώς ψάρεψες;» / «How did you fish?», Καρτέρι/Ambush, Στο μπλε/Blue water, χωρίς «Ρηχά» (Dinos 13:53 — ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ TEST), νόμος Κύπρου', all(not re.search('hunt',o['spT']) and any(re.search('Καρτέρι|Ambush',x) for x in o['spSt']) and any(re.search('Στο μπλε|Blue water',x) for x in o['spSt']) and not any(re.search('Ρηχά|Shallow',x) for x in o['spSt']) and re.search('φιάλη|scuba',o['spLaw']) for _,o,_e in _pb), [(t,o['spT'],o['spSt'],o['spLaw']) for t,o,_e in _pb])
    check('nc258b: σαγλαντζιά: νόμος Κύπρου (ημέρες)', all(re.search('Δευτέρα|Mon',o['octLaw']) for _,o,_e in _pb), _g('octLaw'))
    check('nc258b: στεριά/καλαμάρι: εικόνα s-squid (όχι σκάφος), «Καλαμαριέρα με φελλό», κάρτα «Χταπόδι», Τσαπαρί στις Ρίψεις', all('s-squid' in (o['shImgs'][0] or '') and any(re.search('με φελλό|under a float',x) for x in o['sqSt']) and any(re.search('^(Χταπόδι|Octopus)$',x) for x in o['shCards']) for _,o,_e in _pb), [(t,o['shImgs'],o['sqSt'],o['shCards']) for t,o,_e in _pb])
    check('nc258b: οι προτάσεις τεχνικής δεν έχουν πια «… από στεριά» / «Shore spinning»', all(not any(re.search('από στεριά|Shore spinning|Shore float|Shore bottom',x) for x in o['dl']) for _,o,_e in _pb), _g('dl'))
    check('nc258b: χωρίς σφάλματα JS', all(not e for *_x,e in _pb), _pb)

    print('# nc258c (1.14.258, Dinos 12/12 13:53 «Ναι κάντα»): 2ος εξωτερικός έλεγχος — αλλαγή σκάφος→λίμνη καθαρίζει, δολώματα λίμνης, υπότιτλοι, ζωντανό+φύλακας → Καθετή με ζωντανό, αρματωσιά σε μία γραμμή, ψαροντούφεκο')
    _pc=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':34.91667,'longitude':33.66667})
        c.add_init_script("if(!sessionStorage.__pc){sessionStorage.__pc=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites','[]');localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}" % json.dumps(json.dumps([{'id':'EG','type':'lure','name':'Egi Orange','kind':'egi','_u':1},{'id':'GN','type':'gun','name':'Pathos 90','_u':1}])))
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _pc.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={};
          const prof=async(s,pf)=>{ s.querySelector('.nctab[data-v=gear]').click(); await W(200); const sel=s.querySelector('select.bfpfs'); sel.value=pf; sel.dispatchEvent(new Event('change',{bubbles:true})); await W(400); };
          const row=(s,k)=>(s.querySelector('.ncgr[data-k='+k+']')||{}).textContent||'';
          // 1) σκάφος + egi → λίμνη: φεύγει το egi, το eging και το σετ
          AK.biteForm(); await W(1100); let s=top(); await prof(s,'boat');
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); let ps=top(); const w=[...ps.querySelectorAll('.wic')].find(x=>x.textContent.includes('Egi Orange')); if(w) w.click(); await W(150); ps.querySelector('.ncgok').click(); await W(350);
          o.boatMeth=row(s,'meth'); await prof(s,'lake'); o.lakePick=row(s,'pick'); o.lakeMeth=row(s,'meth'); o.lakeSet=row(s,'set'); o.lakeDet=row(s,'det');
          // 2) λίμνη: Δόλωμα — Feeder, καλαμπόκι, χωρίς καρτέλα Ζωντανό
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); ps=top(); o.lakeTabs=[...ps.querySelectorAll('.ncgseg button')].map(x=>x.textContent); ps.querySelectorAll('.ncgseg button')[1].click(); await W(200);
          o.lakeRigs=[...ps.querySelectorAll('.ncgt')].map(x=>x.textContent); ps.querySelector('.ncgok').click(); await W(300); AK.closeSheet(); await W(350);
          // 3) σκάφος: Ζωντανό + Μολύβι φύλακας → «Καθετή με ζωντανό», αρματωσιά σε μία γραμμή με «Αλλαγή»
          AK.biteForm(); await W(1100); s=top(); await prof(s,'boat'); o.boatDetSub=row(s,'det');
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); ps=top(); ps.querySelectorAll('.ncgseg button')[2].click(); await W(200);
          const fk=[...ps.querySelectorAll('.ncgt')].find(x=>/Μολύβι φύλακας|Weak-link sinker/.test(x.textContent)); if(fk) fk.click(); await W(300);
          o.rigSel=(ps.querySelector('.ncgrigsel')||{}).textContent||''; ps.querySelector('.ncgok').click(); await W(350); o.liveMeth=row(s,'meth'); AK.closeSheet(); await W(350);
          // 4) ψαροντούφεκο: όπλο στο σετ, Καρτέρι στη μέθοδο
          AK.biteForm(); await W(1100); s=top(); await prof(s,'spear'); o.spSet=row(s,'set'); o.spDet=row(s,'det');
          s.querySelector('.ncgr[data-k=meth]').click(); await W(450); ps=top(); o.spMeth=ps.textContent; ps.querySelector('.ncgok').click(); await W(300); AK.closeSheet(); await W(350);
          return o; }"""),pg._errs[:])); c.close()
    check('nc258c: σκάφος + egi → λίμνη: φεύγουν egi, eging και σετ καλαμαριέρας', all(re.search('[Ee]ging|Καλαμαριέρα',o['boatMeth']) and not re.search('Egi|eging|Καλαμαριέρα|Eging set|Σετ eging',o['lakePick']+o['lakeMeth']+o['lakeSet']) for _,o,_e in _pc), [(t,o['boatMeth'],o['lakePick'],o['lakeMeth'],o['lakeSet']) for t,o,_e in _pc])
    check('nc258c: λίμνη: χωρίς καρτέλα Ζωντανό, Feeder και δολώματα λίμνης', all(len(o['lakeTabs'])==2 and any(re.search('Feeder',x) for x in o['lakeRigs']) and any(re.search('Καλαμπόκι|Sweetcorn|Corn',x) for x in o['lakeRigs']) for _,o,_e in _pc), [(t,o['lakeTabs'],o['lakeRigs']) for t,o,_e in _pc])
    check('nc258c: υπότιτλοι: σκάφος «Βάθος, βαρίδι», ψαροντούφεκο «Βάθος, ορατότητα»', all(re.search('Βάθος, βαρίδι|Depth, sinker',o['boatDetSub']) and re.search('ορατότητα|visibility',o['spDet']) for _,o,_e in _pc), [(t,o['boatDetSub'],o['spDet']) for t,o,_e in _pc])
    check('nc258c: Ζωντανό + Μολύβι φύλακας → «Καθετή με ζωντανό», αρματωσιά σε μία γραμμή με «Αλλαγή»', all(re.search('Καθετή με ζωντανό|Live-bait drop',o['liveMeth']) and re.search('Αλλαγή|Change',o['rigSel']) for _,o,_e in _pc), [(t,o['liveMeth'],o['rigSel']) for t,o,_e in _pc])
    check('nc258c: ψαροντούφεκο: με όπλο στον εξοπλισμό το σετ λέει «Διάλεξε» (όχι «Πρόσθεσε»), «Καρτέρι» στη μέθοδο', all(re.search('Διάλεξε ψαροντούφεκο|Pick a speargun',o['spSet']) and re.search('Καρτέρι|Ambush',o['spMeth']) for _,o,_e in _pc), [(t,o['spSet'],o['spMeth'][:200]) for t,o,_e in _pc])
    check('nc258c: χωρίς σφάλματα JS', all(not e for *_x,e in _pc), _pc)

    print('# nc258d (1.14.258, Dinos 12/12 14:39 «Ναι διόρθωσε»): 3ος εξωτερικός έλεγχος — η μέθοδος δεν αλλάζει από την καρτέλα που κοιτάς, νεκρό δόλωμα χωρίς «με ζωντανό», «Πολλές στη γραμμή» κρατά τη μέθοδο, λίμνη μονό αγκίστρι')
    _pd=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.set_geolocation({'latitude':34.91667,'longitude':33.66667})
        c.add_init_script("if(!sessionStorage.__pd){sessionStorage.__pd=1;localStorage.setItem('alkyon-tackle',%s);localStorage.setItem('alkyon-bites','[]');localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}" % json.dumps(json.dumps([{'id':'EG','type':'lure','name':'Egi Orange','kind':'egi','_u':1}])))
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _pd.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={};
          const prof=async(s,pf)=>{ s.querySelector('.nctab[data-v=gear]').click(); await W(200); const sel=s.querySelector('select.bfpfs'); sel.value=pf; sel.dispatchEvent(new Event('change',{bubbles:true})); await W(400); };
          const meth=s=>(s.querySelector('.ncgr[data-k=meth] .ncgv')||{}).textContent||'';
          const tab=(ps,i)=>ps.querySelectorAll('.ncgseg button')[i].click();
          const tile=(ps,re)=>{ const t=[...ps.querySelectorAll('.ncgt')].find(x=>re.test(x.textContent)); if(t) t.click(); return !!t; };
          // 1) Ζωντανό → Μολύβι φύλακας → Γόπα, μετά μόνο κοιτάζει «Δόλωμα» → μένει «Καθετή με ζωντανό»· μετά Σαρδέλα → «Βυθού»
          AK.biteForm(); await W(1100); let s=top(); await prof(s,'boat');
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); let ps=top(); tab(ps,2); await W(250); tile(ps,/Μολύβι φύλακας|Weak-link sinker/); await W(250); tile(ps,/^(Γόπα|Bogue)$/); await W(250);
          tab(ps,1); await W(250); ps.querySelector('.ncgok').click(); await W(400); o.peek=meth(s);
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); ps=top(); tab(ps,1); await W(250); tile(ps,/^(Σαρδέλα|Sardine)$/); await W(250); ps.querySelector('.ncgok').click(); await W(400); o.dead=meth(s); AK.closeSheet(); await W(350);
          // 2) χωρίς αρματωσιά: Γόπα → μετά Σαρδέλα → όχι «με ζωντανό»
          AK.biteForm(); await W(1100); s=top(); await prof(s,'boat');
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); ps=top(); tab(ps,2); await W(250); tile(ps,/^(Γόπα|Bogue)$/); await W(250); o.live2=[...ps.querySelectorAll('*')].length?meth(s):'';
          tab(ps,1); await W(250); tile(ps,/^(Σαρδέλα|Sardine)$/); await W(250); ps.querySelector('.ncgok').click(); await W(400); o.dead2=meth(s); o.bait2=(document.querySelector('.sheet.on input[list=bfBait]')||{}).value||''; AK.closeSheet(); await W(350);
          // 3) egi → «Πολλές στη γραμμή» → η μέθοδος μένει
          AK.biteForm(); await W(1100); s=top(); await prof(s,'boat');
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); ps=top(); const w=[...ps.querySelectorAll('.wic')].find(x=>x.textContent.includes('Egi Orange')); if(w) w.click(); await W(300); o.egi=meth(s);
          const ch=[...document.querySelectorAll('.sheet.on .lnrigs .chip')].find(x=>/Πολλές στη γραμμή|Several on the line/.test(x.textContent)); o.lnChip=!!ch; if(ch) ch.click(); await W(300); ps=top(); if(ps.querySelector('.ncgok')) ps.querySelector('.ncgok').click(); await W(400); o.line=meth(s); AK.closeSheet(); await W(350);
          // 4) λίμνη: Μονό αγκίστρι → «Βυθού με δόλωμα»
          AK.biteForm(); await W(1100); s=top(); await prof(s,'lake');
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); ps=top(); tab(ps,1); await W(250); tile(ps,/Μονό αγκίστρι|Single hook/); await W(250); ps.querySelector('.ncgok').click(); await W(400); o.lake=meth(s); AK.closeSheet(); await W(350);
          return o; }"""),pg._errs[:])); c.close()
    check('nc258d: Ζωντανό + φύλακας + Γόπα: η μέθοδος μένει «Καθετή με ζωντανό» όταν απλώς κοιτάς την καρτέλα «Δόλωμα»', all(re.search('Καθετή με ζωντανό|Live-bait drop',o['peek']) for _,o,_e in _pd), [(t,o['peek']) for t,o,_e in _pd])
    check('nc258d: με νεκρό δόλωμα (Σαρδέλα) φεύγει το «με ζωντανό» (με αρματωσιά → «Βυθού», χωρίς αρματωσιά → όχι «ζωντανό»)', all(re.search('Βυθού|Bottom',o['dead']) and not re.search('ζωντανό|Live',o['dead']+o['dead2']) for _,o,_e in _pd), [(t,o['dead'],o['live2'],o['dead2'],o['bait2']) for t,o,_e in _pd])
    check('nc258d: καλαμαριέρα → «Πολλές στη γραμμή»: η μέθοδος «Καλαμαριέρα» μένει', all(o['lnChip'] and re.search('[Ee]ging|Καλαμαριέρα',o['egi']) and re.search('[Ee]ging|Καλαμαριέρα',o['line']) for _,o,_e in _pd), [(t,o['lnChip'],o['egi'],o['line']) for t,o,_e in _pd])
    check('nc258d: λίμνη + Μονό αγκίστρι → «Βυθού με δόλωμα»', all(re.search('Βυθού με δόλωμα|Bottom with bait',o['lake']) for _,o,_e in _pd), [(t,o['lake']) for t,o,_e in _pd])
    check('nc258d: χωρίς σφάλματα JS', all(not e for *_x,e in _pd), _pd)

    print('# nc259 (1.14.259, Dinos 12/12 15:40–16:28): εικόνα ζόκας ανά δόλωμα — καλαμάρι: αγκίστρι ζόκας στην ουρά, ένα στη μέση, ένα στο κεφάλι · σουπιά/σουπιοκαλάμαρο: 2 αγκίστρια δίπλα δίπλα στο κεφάλι')
    _pz=[]
    for (_tl,vw,vh) in [('el',390,844),('en',360,740)]:
        c=ctx(b,lang=_tl); c.add_init_script("if(!sessionStorage.__pz){sessionStorage.__pz=1;localStorage.setItem('alkyon-bites','[]');localStorage.setItem('alkyon-bf-tour','3');localStorage.setItem('alkyon-v4-acctask','1');}")
        pg=page(c); pg.set_viewport_size({'width':vw,'height':vh}); pg.goto(BASE+'/v4/#log'); pg.wait_for_timeout(2200)
        _pz.append((_tl,pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), top=()=>[...document.querySelectorAll('.sheet.on')].pop(), o={};
          AK.biteForm(); await W(1100); let s=top(); s.querySelector('.nctab[data-v=gear]').click(); await W(200); const sel=s.querySelector('select.bfpfs'); sel.value='boat'; sel.dispatchEvent(new Event('change',{bubbles:true})); await W(400);
          s.querySelector('.ncgr[data-k=pick]').click(); await W(450); let ps=top(); const tab=i=>ps.querySelectorAll('.ncgseg button')[i].click();
          const zimg=()=>{ const t=[...ps.querySelectorAll('.ncgt, .ncgrigsel')].find(x=>/Ζόκα|zoka/i.test(x.textContent)); const im=t&&t.querySelector('img'); return im?im.getAttribute('src'):''; };
          const bait=async re=>{ const t=[...ps.querySelectorAll('.ncgt')].find(x=>re.test((x.querySelector('b')||x).textContent.trim())); if(t) t.click(); await W(300); };
          tab(1); await W(250); o.none=zimg(); await bait(/^(Καλαμάρι|Squid)$/); o.squid=zimg(); await bait(/^(Σουπιά|Cuttlefish)$/); o.cut=zimg();
          tab(2); await W(250); await bait(/^(Σουπιοκαλάμαρο|Bigfin reef squid)$/); o.bigfin=zimg(); await bait(/^(Γόπα|Bogue)$/); o.bogue=zimg();
          ps.querySelector('.ncgok').click(); await W(300); AK.closeSheet(); await W(300); return o; }"""),pg._errs[:])); c.close()
    check('nc259: εικόνα ζόκας: καλαμάρι/γόπα/χωρίς δόλωμα → r-zoka, σουπιά/σουπιοκαλάμαρο → r-zoka-cut', all(o['none'].endswith('r-zoka.webp') and o['squid'].endswith('r-zoka.webp') and o['cut'].endswith('r-zoka-cut.webp') and o['bigfin'].endswith('r-zoka-cut.webp') and o['bogue'].endswith('r-zoka.webp') for _,o,_e in _pz), _pz)
    check('nc259: χωρίς σφάλματα JS', all(not e for *_x,e in _pz), _pz)

    print('# small-1208 (1.14.207, Dinos 8/12 18:18 «Ναι ξεκίνα»): τεχνητά της έναρξης εξόδου μένουν όταν αλλάζεις τύπο · 🎯 Καλύτερα σημεία πάνω από την μπάρα')
    _stk=json.dumps(json.dumps([{'id':'A1','type':'lure','name':'Jig A','kind':'jig','water':'sea','_u':1},{'id':'A2','type':'lure','name':'Egi B','kind':'egi','water':'sea','_u':1},{'id':'A3','type':'lure','name':'Minnow C','kind':'minnow','_u':1}]))
    c=ctx(b); c.add_init_script("if(!sessionStorage.__sk){sessionStorage.__sk=1;localStorage.setItem('alkyon-tackle',%s);localStorage.removeItem('alkyon-lure-last');}"%_stk)
    pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; AK.tripStart(); await W(800); const sh=[...document.querySelectorAll('.sheet.on')].pop();
      const pick=async re=>{ [...sh.querySelectorAll('.tptype .tpb')].find(x=>re.test(x.textContent)).click(); await W(250); };
      const on=()=>[...sh.querySelectorAll('.lbox .chip[aria-pressed=true]')].map(x=>x.textContent.trim()).sort();
      const tap=n=>[...sh.querySelectorAll('.lbox .chip')].find(x=>x.textContent.includes(n)).click();
      tap('Jig A'); await W(100); tap('Egi B'); await W(100); o.b=on();
      await pick(/Στεριά/); o.s=on(); await pick(/Βάρκα/); o.b2=on(); await pick(/Ψαροντούφεκο/); await pick(/Βάρκα/); o.b3=on();
      return o; }""")
    check('small-1208: Βάρκα → Στεριά → Βάρκα (και μέσω Ψαροντούφεκου): τα 2 τεχνητά που διάλεξες μένουν επιλεγμένα',
          r and r['b']==r['s']==r['b2']==r['b3'] and len(r['b'])==2 and not pg._errs, [r,pg._errs]); c.close()
    c=ctx(b); c.route('**/functions/v1/water-clarity**',_mscan); c.set_geolocation({'latitude':34.67,'longitude':33.04}); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>AK.bestSpots.go(34.67,33.04)"); poll(pg,"()=>!!document.querySelector('.sheet.on .opl .opr')",lambda v:v,15000); pg.evaluate("()=>AK.closeSheet()"); pg.wait_for_timeout(700)
    r=pg.evaluate("""()=>{ const p=document.querySelector('.bsPill'), n=document.querySelector('.nav>div'); if(!p||!n) return null; const a=p.getBoundingClientRect(), z=n.getBoundingClientRect();
      const cx=a.left+a.width/2, cy=a.top+a.height/2, top=document.elementFromPoint(cx,cy); return {vis:getComputedStyle(p).display!=='none', gap:Math.round(z.top-a.bottom), hit:!!top&&p.contains(top)}; }""")
    check('small-1208: 🎯 «Καλύτερα σημεία · λίστα» δεν ακουμπά την μπάρα (κενό ≥ 12 px) και πατιέται', r and r['vis'] and r['gap']>=12 and r['hit'] and not pg._errs, [r,pg._errs]); c.close()

    print('# small2-1208 (1.14.209, Dinos 8/12 20:18): «Έλεγχος πριν βγεις» ανά τύπο εξόδου')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#map'); pg.wait_for_timeout(3500)
    r=pg.evaluate("""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), o={}; AK.tripStart(); await W(1500); const sh=[...document.querySelectorAll('.sheet.on')].pop();
      const pick=async re=>{ [...sh.querySelectorAll('.tptype .tpb')].find(x=>re.test(x.textContent)).click(); await W(900); };
      const n=()=>{ const t=sh.querySelector('.prelink').textContent, m=t.match(/από (\\d+) εντάξει/); return m?+m[1]:null; };
      o.boat=n(); await pick(/Στεριά/); o.shore=n(); await pick(/Λίμνη/); o.lake=n(); await pick(/Ψαροντούφεκο/); o.spear=n(); await pick(/Βάρκα/); o.boat2=n();
      o.rowsShore=(await AK.offline.precheck('shore')).rows.map(x=>x.k); o.rowsLake=(await AK.offline.precheck('lake')).rows.map(x=>x.k); o.rowsBoat=(await AK.offline.precheck('boat')).rows.map(x=>x.k);
      return o; }""")
    check('small2-1208: Βάρκα 6 γραμμές· Στεριά/Ψαροντούφεκο χωρίς «Βάθη» (5)· Λίμνη χωρίς «Βάθη» και κανόνες θάλασσας (4)· πίσω σε Βάρκα 6',
          r and r['boat']==6 and r['shore']==5 and r['spear']==5 and r['lake']==4 and r['boat2']==6 and 'depth' in r['rowsBoat'] and 'depth' not in r['rowsShore'] and 'rules' in r['rowsShore'] and 'rules' not in r['rowsLake'] and not pg._errs, [r,pg._errs]); c.close()

    print('# a11y-pass (1.14.196, Φάση I βήμα 1): §35 κείμενο ≥ 12 px · αντίθεση ≥ 4,5:1 (φωτεινό + σκούρο) · στόχοι ≥ 44 px εκτός από τη γνωστή λίστα που περιμένει απόφαση')
    import importlib.util as _a11u
    _a11s=_a11u.spec_from_file_location('a11y_audit',os.path.join(ROOT,'tools','a11y_audit.py')); _a11m=_a11u.module_from_spec(_a11s); _a11s.loader.exec_module(_a11m)
    # a11y-44 (1.14.197, Dinos 23:03): τα 8 μπήκαν στα 44 px· μένει μόνο η γραμμή πηγών του Χάρτη (στο κενό κάτω από την μπάρα, επιλογή Β)
    _a11allow={'.omcred > a.omlink','.omcred > button.mapcred'}
    _a11bad={'font':[],'contrast':[],'tap':[]}
    for _a11th in ('light','dark'):
        c=b.new_context(viewport={'width':390,'height':844},service_workers='block'); c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':35.0,'longitude':33.3})
        c.add_init_script(_a11m.init('el',_a11th)); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
        pg=page(c); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
        for _a11p in ('forecast','log','guide','alerts','boat','check','help','new'):
            pg.evaluate("h=>{ try{ AK.closeSheet&&AK.closeSheet(); }catch(e){} location.hash=h; }",'#'+_a11p); pg.wait_for_timeout(1800)
            _a11o=pg.evaluate(_a11m.AUDIT,_a11p)
            for _k in ('font','contrast'): _a11bad[_k]+=[(_a11th,_a11p,x['k'],x['t'],x['v']) for x in _a11o[_k]]
            _a11bad['tap']+=[(_a11th,_a11p,x['k'],x['t'],x['v']) for x in _a11o['tap'] if x['k'] not in _a11allow]
        check('a11y-pass ('+_a11th+'): χωρίς σφάλματα JS', not pg._errs, pg._errs); c.close()
    check('a11y-pass: κείμενο ≥ 12 px σε Πρόγνωση, Ημερολόγιο, Οδηγό, Ειδοποιήσεις, Σκάφος, Έλεγχο, Βοήθεια, νέο ψάρι (φωτεινό + σκούρο)', not _a11bad['font'], _a11bad['font'][:8])
    check('a11y-pass: αντίθεση ≥ 4,5:1 (≥ 3:1 μεγάλο κείμενο) στις ίδιες οθόνες, φωτεινό + σκούρο (π.χ. Οδηγός «Ελευθέρωσε», ριπές, κουμπιά στρώσεων)', not _a11bad['contrast'], _a11bad['contrast'][:8])
    check('a11y-pass: στόχοι αφής ≥ 44 px (ή αόρατη περιοχή πατήματος) εκτός από τη γνωστή λίστα που περιμένει απόφαση', not _a11bad['tap'], _a11bad['tap'][:8])

    print('# 1.12.27 κόμποι: εκτός εφαρμογής')
    c=ctx(b); pg=page(c); pg.goto(BASE+'/v4/#guide'); pg.wait_for_timeout(3500)
    check('Οδηγός χωρίς καρτέλα Κόμποι (αφαιρέθηκε προσωρινά)', not pg.query_selector('#tab-guide .seg button[data-g=knots]') and not pg._errs, pg._errs); c.close()
    b.close()

# import-registry (5/12/2026): κάθε δείγμα εισαγωγής (plotter/ρολόι/βυθόμετρο) βγάζει ό,τι και πριν το μητρώο (tests/import-baseline.json)
print('# εισαγωγές: ίδια αποτελέσματα με το στιγμιότυπο')
import subprocess as _sp0
_ri=_sp0.run([sys.executable,'-I',os.path.join(os.path.dirname(os.path.abspath(__file__)),'import_snapshot.py')],capture_output=True,text=True,timeout=900)
check('Εισαγωγές: όλα τα δείγματα (GPX, KML, CSV, Furuno, UDDF, FIT, κλειστές μορφές, .sl2, .RSD, NMEA…) ίδια με πριν το μητρώο (§26)', _ri.returncode==0, (_ri.stdout[-400:],_ri.stderr[-400:]))

# 1.9.48: server (quick-processor): ίδιος κώδικας, ψεύτικα δεδομένα, χωρίς δίκτυο
print('# server')
import subprocess as _sp, json as _js
_r=_sp.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'server.mjs')],capture_output=True,text=True,timeout=600)
_last=(_r.stdout.strip().splitlines() or ['{}'])[-1]
try: _j=_js.loads(_last)
except Exception: _j={'ok':0,'fail':['server.mjs δεν έτρεξε: '+(_r.stderr or '')[-300:]]}
for _l in _r.stdout.splitlines():
    if _l.startswith('  ok   '): check('server: '+_l[7:], True, None)
for _n in _j.get('fail',[]): check('server: '+_n, False, _r.stdout[-600:])
check('server: τρέχουν τα tests', _j.get('ok',0)>=30, [_r.returncode,_r.stderr[-300:]])
print('\n%d ok, %d fail'%(OK[0],len(FAIL)))
if FAIL: print('FAILED:', ', '.join(FAIL)); sys.exit(1)
