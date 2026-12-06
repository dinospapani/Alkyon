"""Alkyon 1.14.140 · Packs (β), βήμα 4: «αποτύπωμα» των δεδομένων Ελλάδας (tests/gr-golden.json).

Ζώνες MPA (zoneCheck σε πλέγμα σημείων γύρω από την Ελλάδα και στο κέντρο κάθε ζώνης), τοπικές απαγορεύσεις
των Λιμενικών Αρχών (B.grLocal.check σε κάθε λιμάνι και γεωμετρία, χειμώνα και καλοκαίρι), η κάρτα
«Τοπικές απαγορεύσεις Λιμενικών Αρχών» του Οδηγού σε ΕΛ/EN. Τα δεδομένα φορτώνονται όπως στην εφαρμογή:
από τον χάρτη (στρώση «Απαγορεύσεις») και από τον Οδηγό. Το tests/run.py (μπλοκ «packs-b-gr») ελέγχει ότι η εφαρμογή
δίνει ακριβώς αυτά, και με τα packs και με τα packs σε 404 (εφεδρεία από τα παλιά .js).

  python3 tools/gr-golden.py              γράφει ξανά το tests/gr-golden.json (μόνο όταν αλλάζουν σκόπιμα τα δεδομένα)
  python3 tools/gr-golden.py --root DIR   από άλλο αντίγραφο του repo (π.χ. τον κώδικα πριν από την αλλαγή)"""
import sys, os, json, io, contextlib, hashlib
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(HERE)
ROOT = os.path.abspath(sys.argv[sys.argv.index('--root') + 1]) if '--root' in sys.argv else REPO

MAP_INIT = "if(!sessionStorage.__gz){sessionStorage.__gz=1;localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-map',JSON.stringify({base:'sat',sea:false,zones:true,rain:false}));}"
WAIT_JS = "()=>!!(window.ZONES_GR&&window.GR_LOCAL&&window.ZONES)"
ZONES_JS = """()=>{ const out=[]; let n=0; const zr=AK.zoneRule; AK.zoneRule=null;   /* χωρίς τους κανόνες εποχής (εξαρτώνται από τη μέρα) */
  for(let la=34.80; la<=41.80; la+=0.04) for(let lo=19.30; lo<=29.70; lo+=0.04){ n++;
    const r=AK.zoneCheck(+la.toFixed(3),+lo.toFixed(3)); if(r&&(r.inside||r.d<3000)) out.push([+la.toFixed(3),+lo.toFixed(3),r.inside?1:0,r.z&&r.z.n,Math.round(r.d||0)]); }
  const inz=(window.ZONES_GR||[]).map(z=>{ const p=Array.isArray(z.p[0][0][0])?z.p[0][0]:z.p[0], c=p.reduce((a,q)=>[a[0]+q[0]/p.length,a[1]+q[1]/p.length],[0,0]), r=AK.zoneCheck(c[0],c[1]); return [z.n, r&&r.inside?1:0, r&&r.z&&r.z.n]; });
  AK.zoneRule=zr;
  return {n:n, hits:out, inz:inz, counts:[(window.ZONES_GR||[]).length, (window.GR_LOCAL&&window.GR_LOCAL.a||[]).length]}; }"""
LOCAL_JS = """()=>{ const G=window.GR_LOCAL, out=[], W=[new Date('2026-01-15T12:00:00'),new Date('2026-07-15T12:00:00')];
  const pts=[]; G.a.forEach(a=>{ pts.push(a.c); (a.g||[]).forEach(g=>{ const p=g.p; if(g.t==='poly'){ const c=p.reduce((s,q)=>[s[0]+q[0]/p.length,s[1]+q[1]/p.length],[0,0]); pts.push(c); } pts.push(p[0]); }); });
  pts.forEach(pt=>W.forEach((w,wi)=>{ const r=AK.grLocal.check(pt[0],pt[1],w); out.push([wi,+(+pt[0]).toFixed(5),+(+pt[1]).toFixed(5),r.port&&r.port.a.n,Math.round(r.port?r.port.d:-1),r.hits.map(x=>[x.a.n,(x.a.g||[]).indexOf(x.g),Math.round(x.d)])]); }));
  return {n:pts.length, out:out}; }"""
CARD_JS = """()=>{ const c=[...document.querySelectorAll('#g-law .card')].find(e=>/Τοπικές απαγορεύσεις Λιμενικών Αρχών|Local prohibitions of Port Authorities/.test((e.querySelector('h3')||{}).textContent||''));
  if(!c) return null; return {t:c.textContent, loading:/Φόρτωση…|Loading…/.test(c.textContent), li:c.querySelectorAll('li').length}; }"""

def capture(b, ctx, page, base, route=None):
    res = {}
    c = ctx(b); c.add_init_script(MAP_INIT)
    if route: route(c)
    pg = page(c); pg.goto(base + '/v4/#map')
    pg.wait_for_function(WAIT_JS, timeout=20000); pg.wait_for_timeout(800)
    res['zones'] = pg.evaluate(ZONES_JS)
    res['local'] = pg.evaluate(LOCAL_JS)
    res['src-map'] = pg.evaluate("()=>window.ALKYON_PACK_SRC||null")
    res['errs-map'] = pg._errs; c.close()
    for lang in ('el', 'en'):
        c = ctx(b, lang=lang)
        if route: route(c)
        pg = page(c); pg.goto(base + '/v4/#guide'); pg.wait_for_timeout(3000)
        pg.click('button[data-g=law]'); pg.wait_for_timeout(800)
        pg.select_option('#g-law select.lawsel', 'gr'); pg.wait_for_timeout(1500)
        for _ in range(40):
            r = pg.evaluate(CARD_JS)
            if r and not r['loading']: break
            pg.wait_for_timeout(250)
        res['card-' + lang] = hashlib.sha256((r or {}).get('t', '').encode()).hexdigest()
        res['cardli-' + lang] = (r or {}).get('li')
        res['src-' + lang] = pg.evaluate("()=>window.ALKYON_PACK_SRC||null")
        res['errs-' + lang] = pg._errs; c.close()
    return res

def strip(r):
    return {k: v for k, v in r.items() if not k.startswith(('errs-', 'src-'))}

if __name__ == '__main__':
    src = open(os.path.join(REPO, 'tests', 'run.py'), encoding='utf8').read()
    g = {'__file__': os.path.join(ROOT, 'tests', 'run.py'), '__name__': 'gr_golden'}
    sys.path.insert(0, os.path.join(REPO, 'tests'))
    with contextlib.redirect_stdout(io.StringIO()): exec(compile(src[:src.index('with sync_playwright()')], 'run.py', 'exec'), g)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(); res = capture(b, g['ctx'], g['page'], g['BASE']); b.close()
    errs = res['errs-map'] + res['errs-el'] + res['errs-en']
    if errs: sys.exit('Σφάλματα JS: %s' % errs)
    z, L = res['zones'], res['local']
    if not (z['counts'][0] > 10 and z['counts'][1] > 20 and len(z['hits']) > 50 and sum(x[1] for x in z['inz']) >= len(z['inz']) * 0.8
            and sum(1 for x in L['out'] if x[5]) > 20 and res['cardli-el'] and res['cardli-el'] == res['cardli-en']):
        sys.exit('Ύποπτο αποτύπωμα: %s ζώνες-σημεία %d, κέντρα έξω %s, λιμάνια με εύρημα %d, κάρτα %s/%s' % (z['counts'], len(z['hits']), [x for x in z['inz'] if not x[1]][:5], sum(1 for x in L['out'] if x[5]), res['cardli-el'], res['cardli-en']))
    out = os.path.join(REPO, 'tests', 'gr-golden.json')
    json.dump(strip(res), open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(out, z['counts'], 'σημεία', z['n'], 'με ζώνη', len(z['hits']), 'λιμάνια/γεωμετρίες', L['n'], 'κάρτα', res['cardli-el'])
