import sys, os, json
sys.path.insert(0,'/home/claude/shots')
from playwright.sync_api import sync_playwright
import http.server, functools, threading, socket
def serve(root):
    s=socket.socket(); s.bind(('127.0.0.1',0)); port=s.getsockname()[1]; s.close()
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(Q,directory=root)); threading.Thread(target=srv.serve_forever,daemon=True).start()
    return 'http://127.0.0.1:%d'%port
def init(lang):
    return ("if(!sessionStorage.__t){sessionStorage.__t=1;localStorage.clear();localStorage.setItem('alkyon-lang',%s);localStorage.setItem('alkyon-onboard','1');localStorage.setItem('alkyon-askfp','0');"
      "localStorage.setItem('alkyon-fprof-done','1');localStorage.setItem('alkyon-fprof','boat');localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-news',JSON.stringify(window.ALKYON_VERSION||'9.9.9'));}")%json.dumps(lang)
MOCK=open('/home/claude/shots/dg_mock.js').read()
out=sys.argv[1]; base=serve('/home/claude/alkyon')
with sync_playwright() as p:
    b=p.chromium.launch()
    for lang in ('el','en'):
      for scene in ('start','prompt','checkin','lock'):
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2); c.add_init_script(init(lang))
        c.route(lambda u: not u.startswith(base), lambda r: r.abort())
        pg=c.new_page(); pg.goto(base+'/v4/#map'); pg.wait_for_timeout(3500)
        pg.evaluate(MOCK); pg.evaluate("s=>window.__mock(s)",scene); pg.wait_for_timeout(800)
        pg.screenshot(path=os.path.join(out,'%s-%s.png'%(scene,lang))); c.close()
    b.close()
