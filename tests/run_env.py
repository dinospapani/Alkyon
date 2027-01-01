"""Κοινό περιβάλλον για tests/inventory.py (ίδιο με το tests/run.py)."""
import time, sys, os, json, subprocess, time, socket, threading, http.server, functools
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,HERE)
from fakeom import respond
from playwright.sync_api import sync_playwright

def serve():
    s=socket.socket(); s.bind(('127.0.0.1',0)); port=s.getsockname()[1]; s.close()
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
    H=functools.partial(Q, directory=ROOT)
    http.server.ThreadingHTTPServer.request_queue_size=128   # m-ci-speed-a (όπως run.py)
    http.server.ThreadingHTTPServer.daemon_threads=True
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',port),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
    return 'http://127.0.0.1:%d'%port
BASE=serve()

# m-ci-speed (CI 50519045297…): ίδιο φίλτρο με πριν («ό,τι δεν είναι ο τοπικός server και δεν είναι open-meteo → abort»), αλλά ως regex
# αντί για lambda. Με lambda ο Playwright στέλνει ΚΑΘΕ αίτημα (και τα τοπικά) στην Python για απόφαση· στο CI αυτό κολλούσε αιτήματα
# στον browser (ο server απαντούσε σε 0,0″) και το goto έληγε. Με regex η απόφαση γίνεται μέσα στον browser και τα τοπικά δεν περνούν από την Python.
import re as _re_nl
NOT_LOCAL=_re_nl.compile('^(?!'+_re_nl.escape(BASE)+')(?!.*open-meteo)')
NOT_BASE=_re_nl.compile('^(?!'+_re_nl.escape(BASE)+')')

# m-ci-speed-a (Dinos 19/12, σημείο 1): μία επανάληψη του page.goto ΜΟΝΟ σε timeout/δίκτυο (tests/gotoretry.py)· μετριέται στη σύνοψη.
from gotoretry import GOTO_RETRY, goto_wrap as _goto_wrap
def init(lang='el', news=None, prof='boat'):
    return ("if(!sessionStorage.__t){sessionStorage.__t=1;localStorage.clear();"
      # train-383: η «καλή ώρα» μετρά ως ήδη σταλμένη (αλλιώς 20–75′ πριν από το παράθυρο πέφτει πάνω στο μήνυμα που μετρά ένα τεστ· CI 51949270047). Τα δικά της τεστ σβήνουν το alkyon-wxa-sent.
      "var _ws={}; for(var _wi=-2;_wi<4;_wi++){ _ws['win'+new Date(Date.now()+_wi*864e5).toISOString().slice(0,10)]=Date.now(); } localStorage.setItem('alkyon-wxa-sent',JSON.stringify(_ws));"
      "localStorage.setItem('alkyon-lang',%s);localStorage.setItem('alkyon-onboard','1');localStorage.setItem('alkyon-askfp','0');"
      "localStorage.setItem('alkyon-fprof-done','1');localStorage.setItem('alkyon-fprof',%s);localStorage.setItem('alkyon-v4-mapui',JSON.stringify('classic'));localStorage.setItem('alkyon-v4-fcfull','true');localStorage.setItem('alkyon-fc-a','false');"
      "localStorage.setItem('alkyon-v4-news',JSON.stringify(%s||window.ALKYON_VERSION||'9.9.9'));"
      "localStorage.setItem('alkyon-bites',JSON.stringify([{id:'b1',date:'2026-10-20',time:'07:00',species:'Λαβράκι',kg:1.2,lat:35.1,lon:32.5,_u:1}]));}"
      )%(json.dumps(lang),json.dumps(prof),json.dumps(news))
def ctx(b, sw=False, **kw):
    c=b.new_context(viewport={'width':390,'height':844}, service_workers='allow' if sw else 'block')
    c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':35.0,'longitude':33.3})
    c.add_init_script(init(**kw))
    c.add_init_script("if(localStorage.getItem('alkyon-v4-wxcard-test')==null) localStorage.setItem('alkyon-v4-wxcard-test','true');") # m-wxcard-on: η νέα κάρτα είναι μόνιμη· τα παλιά tests της πάνω κάρτας την κρατούν κλειστή, όποιο τη θέλει γράφει alkyon-v4-wxcard ή -test false
    c.route('**/*open-meteo.com/**',respond)
    c.route(NOT_LOCAL, lambda r: r.abort())
    return c
def page(c):
    pg=c.new_page(); pg._errs=[]; pg.on('pageerror',lambda e: pg._errs.append(str(e)[:200])); return _goto_wrap(pg)
