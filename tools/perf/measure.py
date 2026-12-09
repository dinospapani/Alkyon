# rerun 2
"""Πακέτο 6 (Dinos 9/12 14:16): μέτρηση ψυχρής εκκίνησης και μνήμης σε Android emulator. ΜΟΝΟ μέτρηση.
Τρέχει στο workflow «Alkyon perf measure» (debug APK με webContentsDebuggingEnabled μόνο εκεί).
Έξοδος: tools/perf/out/result.json + result.md"""
import subprocess, json, time, re, os, sys, urllib.request
import websocket  # websocket-client
PKG='com.alkyonfishing.app'; ACT=PKG+'/.MainActivity'
OUT=os.path.join(os.path.dirname(__file__),'out'); os.makedirs(OUT,exist_ok=True)
def sh(c,check=False): r=subprocess.run(c,shell=True,capture_output=True,text=True); return (r.stdout or '')+(r.stderr or '')
def adb(c): return sh('adb shell '+c)
def pid(): return adb('pidof '+PKG).strip().split(' ')[0]
DBG=[]
def cdp_ws():
    for _ in range(60):
        p=pid()
        if p:
            sh('adb forward --remove-all'); raw=adb('cat /proc/net/unix'); socks=re.findall(r'@?(webview_devtools_remote_\d+|chrome_devtools_remote)',raw); sock=socks[-1] if socks else ''
            if len(DBG)<3: DBG.append({'pid':p,'socks':socks[:5],'raw_len':len(raw)})
            if sock:
                sh('adb forward tcp:9222 localabstract:'+sock)
                try:
                    L=json.load(urllib.request.urlopen('http://127.0.0.1:9222/json/list',timeout=3)); pg=[x for x in L if x.get('type')=='page' and x.get('webSocketDebuggerUrl')]
                    if len(DBG)<6: DBG.append({'list':[(x.get('type'),x.get('url','')[:60]) for x in L]})
                    if pg: return websocket.create_connection(pg[0]['webSocketDebuggerUrl'],timeout=10,suppress_origin=True)
                except Exception as ex:
                    if len(DBG)<8: DBG.append({'err':str(ex)[:200]})
        time.sleep(0.25)
    return None
_id=[0]
def ev(ws,expr):
    _id[0]+=1; ws.send(json.dumps({'id':_id[0],'method':'Runtime.evaluate','params':{'expression':expr,'returnByValue':True,'awaitPromise':True}}))
    while True:
        m=json.loads(ws.recv())
        if m.get('id')==_id[0]: return ((m.get('result') or {}).get('result') or {}).get('value')
USEFUL="""(()=>{ const b=document.body; if(!b) return null; const map=b.classList.contains('mapon')&&document.querySelectorAll('.leaflet-tile-loaded').length>0; const page=!!document.querySelector('#main .card, #main section'); return (map||page)&&!document.documentElement.classList.contains('pre-pick')?Math.round(performance.now()):null; })()"""
def meminfo(tag):
    t=adb('dumpsys meminfo '+PKG); m=re.search(r'TOTAL PSS:\s+(\d+)',t) or re.search(r'TOTAL\s+(\d+)',t)
    r=adb('dumpsys meminfo | grep -i "sandboxed_process\\|webview"'); rp=[int(x.replace(',','')) for x in re.findall(r'([\d,]+)K: [^\n]*(?:sandboxed_process|webview)',r)]
    return {'tag':tag,'app_pss_kb':int(m.group(1)) if m else None,'renderer_pss_kb':max(rp) if rp else None}
sh('adb root'); time.sleep(4); sh('adb wait-for-device')
res={'cold':[],'mem':[],'dev':sh('adb shell getprop ro.build.version.release').strip(),'dbg':[]}
# πρώτο άνοιγμα (onboarding) για να γραφτούν τα βασικά, μετά προετοιμασία χωρίς ερώτηση
sh('adb shell am start -W -n '+ACT); time.sleep(8); ws=cdp_ws()
if ws:
    ev(ws,"localStorage.setItem('alkyon-onboard','1');localStorage.setItem('alkyon-askfp','0');localStorage.setItem('alkyon-fprof-done','1');localStorage.setItem('alkyon-lang',JSON.stringify('el'));1"); ws.close()
for k in range(3):
    adb('am force-stop '+PKG); time.sleep(2)
    t=sh('adb shell am start -W -n '+ACT); tt=re.search(r'TotalTime:\s*(\d+)',t); wt=re.search(r'WaitTime:\s*(\d+)',t)
    ws=cdp_ws(); useful=None; res_info=None
    if ws:
        t0=time.time()
        while time.time()-t0<40:
            v=ev(ws,USEFUL)
            if v: useful=v; break
            time.sleep(0.2)
        res_info=ev(ws,"""(()=>{ const r=performance.getEntriesByType('resource'); const s=r.filter(x=>/\\.js(\\?|$)/.test(x.name)), j=r.filter(x=>/\\.json(\\?|$)/.test(x.name));
          const nav=performance.getEntriesByType('navigation')[0]||{}; return {scripts:s.length, json:j.length, js_kb:Math.round(s.reduce((a,x)=>a+(x.decodedBodySize||0),0)/1024), json_kb:Math.round(j.reduce((a,x)=>a+(x.decodedBodySize||0),0)/1024),
          dcl:Math.round(nav.domContentLoadedEventEnd||0), load:Math.round(nav.loadEventEnd||0), heap_mb:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,
          big:r.filter(x=>(x.decodedBodySize||0)>150000).map(x=>[x.name.split('/').slice(-2).join('/'),Math.round(x.decodedBodySize/1024)]).slice(0,15) }; })()""")
        ws.close()
    res['cold'].append({'run':k+1,'am_total_ms':int(tt.group(1)) if tt else None,'am_wait_ms':int(wt.group(1)) if wt else None,'useful_ms_since_nav':useful,'res':res_info})
    time.sleep(3)
# μνήμη: Χάρτης με στρώσεις / Ημερολόγιο / 1′ στο παρασκήνιο
ws=cdp_ws()
if ws:
    res['mem'].append(meminfo('map'))
    ev(ws,"(async()=>{ try{ AK.shallows&&AK.shallows.set(true); }catch(e){} try{ AK.wind&&AK.wind.set&&AK.wind.set(true); }catch(e){} await new Promise(r=>setTimeout(r,8000)); return 1; })()"); res['mem'].append(meminfo('map+layers'))
    ev(ws,"location.hash='#log';1"); time.sleep(5); res['mem'].append(meminfo('logbook'))
    ev(ws,"location.hash='#map';1"); time.sleep(3); ws.close()
adb('input keyevent KEYCODE_HOME'); time.sleep(60); res['mem'].append(meminfo('background 1m'))
res['alive_after_bg']=bool(pid())
res['dbg']=DBG
json.dump(res,open(os.path.join(OUT,'result.json'),'w'),indent=1,ensure_ascii=False)
md=['# Μέτρηση Android emulator (API '+res['dev']+')','','| run | am TotalTime | χρήσιμη οθόνη (ms από nav) | scripts | JS KB | JSON KB | heap MB |','|---|---|---|---|---|---|---|']
for c in res['cold']:
    r=c['res'] or {}; md.append('| %s | %s | %s | %s | %s | %s | %s |'%(c['run'],c['am_total_ms'],c['useful_ms_since_nav'],r.get('scripts'),r.get('js_kb'),r.get('json_kb'),r.get('heap_mb')))
md+=['','| κατάσταση | PSS εφαρμογής KB | PSS renderer KB |','|---|---|---|']+['| %s | %s | %s |'%(m['tag'],m['app_pss_kb'],m['renderer_pss_kb']) for m in res['mem']]
md+=['','ζωντανή μετά από 1′ παρασκήνιο: '+str(res['alive_after_bg']),'','Μεγάλα αρχεία στο άνοιγμα: '+json.dumps(((res['cold'][-1]['res'] or {}).get('big')) if res['cold'] else None,ensure_ascii=False)]
open(os.path.join(OUT,'result.md'),'w').write('\n'.join(md)+'\n'); print('\n'.join(md))
