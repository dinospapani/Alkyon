#!/usr/bin/env python3
"""Alkyon · Φάση I, βήμα 1 (a11y-audit, Dinos 7/12 21:17 «Κάνε 1 και 2»): αυτόματος έλεγχος των κλειδωμένων ορίων (§35)
σε όλες τις σελίδες και τα βασικά φύλλα, ΕΛ/EN φωτεινό + ΕΛ σκούρο, 390×844:
  · κείμενο ≥ 12 px  · αντίθεση ≥ 4,5:1 (≥ 3:1 για μεγάλο κείμενο ≥ 24 px ή ≥ 18,66 px έντονο)  · στόχοι αφής ≥ 44 px (πλάτος ΚΑΙ ύψος)
Αναφορά ομαδοποιημένη ανά στοιχείο (tag.class) → tools/a11y-report.json + .md. Τρέξιμο: python3 tools/a11y_audit.py [--strict]
Εξαιρέσεις (κατά WCAG): ανενεργά (.card.dim, disabled), μηνύματα toast (κίνηση), οπτικά κρυμμένα (.vh), σύνδεσμοι μέσα σε κείμενο, πλακίδια/αποδόσεις του χάρτη (Leaflet), κρυμμένα/εκτός οθόνης, κείμενο πάνω σε εικόνα/διαβάθμιση (άγνωστο φόντο)."""
import os, sys, json, socket, threading, http.server, functools
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); sys.path.insert(0,os.path.join(ROOT,'tests'))
from fakeom import respond
from playwright.sync_api import sync_playwright
def serve():
    s=socket.socket(); s.bind(('127.0.0.1',0)); port=s.getsockname()[1]; s.close()
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
    return 'http://127.0.0.1:%d'%port
PAGES=['home','forecast','map','log','profile','tackle','boat','friends','guide','alerts','stats','help','inbox','check','community']
SHEETS=[('new-catch',"location.hash='#new'"),('trip-start',"AK.tripStart&&AK.tripStart()"),('best-spots',"AK.bestSpots&&AK.bestSpots()")]
AUDIT=r"""(where)=>{ const out={font:[],contrast:[],tap:[]};
  const vis=e=>{ if(!e||e.closest('[hidden],[aria-hidden=true],.toast,.card.dim,.vh,[disabled]')) return false; const r=e.getBoundingClientRect(); if(r.width<1||r.height<1) return false;
    if(r.bottom<0||r.right<0||r.top>innerHeight*3||r.left>innerWidth) return false; for(let x=e;x;x=x.parentElement){ const c=getComputedStyle(x); if(c.display==='none'||c.visibility==='hidden'||+c.opacity===0) return false; } return true; };
  const key=e=>{ const c=(typeof e.className==='string'?e.className:'').trim().split(/\s+/).filter(Boolean).slice(0,2).join('.'); const p=e.parentElement; const pc=p&&typeof p.className==='string'?p.className.trim().split(/\s+/)[0]:'';
    return (pc?'.'+pc+' > ':'')+e.tagName.toLowerCase()+(c?'.'+c:''); };
  const top=e=>e.closest('.sheet.on')?'sheet':'page';
  const inMap=e=>!!e.closest('.leaflet-pane,.leaflet-control-attribution,.leaflet-tile-container');
  const rgb=s=>{ const m=String(s).match(/rgba?\(([^)]+)\)/); if(!m) return null; const v=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [v[0],v[1],v[2],v.length>3?v[3]:1]; };
  const L=c=>{ const f=x=>{ x/=255; return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4); }; return 0.2126*f(c[0])+0.7152*f(c[1])+0.0722*f(c[2]); };
  const bgOf=e=>{ let acc=null; for(let x=e;x;x=x.parentElement){ const cs=getComputedStyle(x); if(cs.backgroundImage&&cs.backgroundImage!=='none') return 'img';
      const c=rgb(cs.backgroundColor); if(c&&c[3]>0){ if(!acc) acc=c; else acc=[acc[0]*acc[3]+c[0]*(1-acc[3]),acc[1]*acc[3]+c[1]*(1-acc[3]),acc[2]*acc[3]+c[2]*(1-acc[3]),acc[3]+c[3]*(1-acc[3])]; if(acc[3]>=0.99) return acc; } }
    const d=rgb(getComputedStyle(document.body).backgroundColor)||[255,255,255,1]; return acc?[acc[0]*acc[3]+d[0]*(1-acc[3]),acc[1]*acc[3]+d[1]*(1-acc[3]),acc[2]*acc[3]+d[2]*(1-acc[3]),1]:d; };
  const seen=new Set(); const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
  while((n=w.nextNode())){ const t=n.nodeValue.trim(), e=n.parentElement; if(!t||!e||seen.has(e)||e.closest('script,style,noscript,svg')||inMap(e)) continue; seen.add(e); if(!vis(e)) continue;
    const cs=getComputedStyle(e), fs=parseFloat(cs.fontSize), fw=parseInt(cs.fontWeight)||400;
    if(fs<11.95) out.font.push({k:key(e),t:t.slice(0,40),v:+fs.toFixed(1),w:top(e)});
    let fg=rgb(cs.color); if(!fg) continue; const op=(()=>{ let o=1; for(let x=e;x;x=x.parentElement) o*=+getComputedStyle(x).opacity; return o; })();
    const bg=bgOf(e); if(bg==='img') continue; const a=fg[3]*op; fg=[fg[0]*a+bg[0]*(1-a),fg[1]*a+bg[1]*(1-a),fg[2]*a+bg[2]*(1-a)];
    const l1=L(fg), l2=L(bg), cr=(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05), big=fs>=24||(fs>=18.66&&fw>=700);
    if(cr<(big?3:4.5)-0.005) out.contrast.push({k:key(e),t:t.slice(0,40),v:+cr.toFixed(2),need:big?3:4.5,w:top(e)}); }
  document.querySelectorAll('button,a[href],select,input:not([type=hidden]),textarea,[role=button],[role=tab],[role=switch],summary').forEach(e=>{
    if(inMap(e)&&!e.closest('.leaflet-control')) return; if(!vis(e)) return;
    if(e.tagName==='A'&&e.closest('p,li,.sub,small')&&getComputedStyle(e).display==='inline') return;   /* σύνδεσμος μέσα σε κείμενο */
    let r=e.getBoundingClientRect(); if((e.type==='checkbox'||e.type==='radio')){ const lb=e.closest('label'); if(lb) r=lb.getBoundingClientRect(); }
    const pa=getComputedStyle(e,'::after'); if(pa.content&&pa.content!=='none'&&pa.position==='absolute'){ const px=v=>{ const n=parseFloat(v); return isNaN(n)?0:Math.max(0,-n); };   /* αόρατη περιοχή πατήματος */
      r={width:r.width+px(pa.left)+px(pa.right),height:r.height+px(pa.top)+px(pa.bottom)}; }
    if(r.width<43.5||r.height<43.5) out.tap.push({k:key(e),t:(e.textContent||e.getAttribute('aria-label')||e.placeholder||e.type||'').trim().slice(0,30),v:Math.round(r.width)+'×'+Math.round(r.height),w:top(e)}); });
  return out; }"""
def init(lang,theme):
    return ("if(!sessionStorage.__t){sessionStorage.__t=1;localStorage.clear();localStorage.setItem('alkyon-lang',%s);localStorage.setItem('alkyon-onboard','1');localStorage.setItem('alkyon-contrib-asked','1');"
      "localStorage.setItem('alkyon-askfp','0');localStorage.setItem('alkyon-fprof-done','1');localStorage.setItem('alkyon-fprof','boat');localStorage.setItem('alkyon-v4-news',JSON.stringify('9.9.9'));localStorage.setItem('alkyon-theme',JSON.stringify(%s));"
      "localStorage.setItem('alkyon-bites',JSON.stringify([{id:'b1',date:'2026-10-20',time:'07:00',species:'Λαβράκι',kg:1.2,len:45,bait:'γαρίδα',lat:34.95,lon:33.65,_u:1}]));}")%(json.dumps(lang),json.dumps(theme))
def main():
    BASE=serve(); rep={}
    with sync_playwright() as p:
        b=p.chromium.launch()
        for lang,theme in (('el','light'),('en','light'),('el','dark')):
            c=b.new_context(viewport={'width':390,'height':844},service_workers='block'); c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':35.0,'longitude':33.3})
            c.add_init_script(init(lang,theme)); c.route('**/*open-meteo.com/**',respond); c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
            pg=c.new_page(); pg.goto(BASE+'/v4/#forecast'); pg.wait_for_timeout(3000)
            for nm in PAGES:
                pg.evaluate("h=>{ try{ AK.closeSheet&&AK.closeSheet(); }catch(e){} location.hash=h; }",'#'+nm); pg.wait_for_timeout(1800)
                rep[lang+'/'+theme+' #'+nm]=pg.evaluate(AUDIT,nm)
            for nm,js in SHEETS:
                pg.evaluate("h=>location.hash=h",'#map'); pg.wait_for_timeout(1500); pg.evaluate("js=>{ try{ (0,eval)(js); }catch(e){} }",js); pg.wait_for_timeout(2000)
                rep[lang+'/'+theme+' ▢'+nm]=pg.evaluate(AUDIT,nm)
            c.close()
        b.close()
    agg={'font':{},'contrast':{},'tap':{}}
    for where,o in rep.items():
        for kind in agg:
            for x in o[kind]:
                g=agg[kind].setdefault(x['k'],{'n':0,'v':[],'ex':x['t'],'where':set()}); g['n']+=1; g['where'].add(where.split(' ',1)[1]); g['v'].append(x['v'])
    out={k:sorted([{'el':el,'n':g['n'],'worst':(min(g['v']) if k!='tap' else sorted(g['v'],key=lambda s:min(map(int,s.split('×'))))[0]),'ex':g['ex'],'where':sorted(g['where'])[:6]} for el,g in v.items()],key=lambda r:-r['n']) for k,v in agg.items()}
    json.dump(out,open(os.path.join(HERE,'a11y-report.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
    md=['# Alkyon · αυτόματος έλεγχος §35 (κείμενο ≥ 12 px · αντίθεση ≥ 4,5:1 · στόχοι ≥ 44 px)','',
        'Σελίδες: '+', '.join(PAGES)+' · φύλλα: '+', '.join(s[0] for s in SHEETS)+' · ΕΛ/EN, φωτεινό + σκούρο (ΕΛ) · 390×844','']
    for k,tt in (('font','Κείμενο < 12 px'),('contrast','Αντίθεση κάτω από το όριο'),('tap','Στόχοι αφής < 44 px')):
        md+=['## %s · %d είδη στοιχείων, %d εμφανίσεις'%(tt,len(out[k]),sum(r['n'] for r in out[k])),'','| Στοιχείο | Φορές | Χειρότερο | Παράδειγμα | Πού |','|---|---|---|---|---|']
        md+=['| `%s` | %d | %s | %s | %s |'%(r['el'],r['n'],r['worst'],str(r['ex']).replace('|','/'),', '.join(r['where'])) for r in out[k]]; md.append('')
    open(os.path.join(HERE,'a11y-report.md'),'w',encoding='utf-8').write('\n'.join(md))
    tot={k:sum(r['n'] for r in out[k]) for k in out}; print('a11y:',tot)
    if '--strict' in sys.argv and any(tot.values()): sys.exit(1)
if __name__=='__main__': main()
