"""Alkyon 1.14.133 · Packs (β), βήμα 3: «αποτύπωμα» των δεδομένων Κύπρου (tests/cy-golden.json).

Ελάχιστα μεγέθη, ζώνες απαγόρευσης (zoneCheck σε πλέγμα σημείων γύρω από την Κύπρο), Οδηγός › Είδη σε ΕΛ/EN,
αγγλικά ονόματα ειδών στο Ημερολόγιο. Το tests/run.py (μπλοκ «packs-b-cy») ελέγχει ότι η εφαρμογή δίνει ακριβώς αυτά,
και όταν τα δεδομένα έρχονται από τα packs και όταν έρχονται (εφεδρικά) από τα παλιά .js.

  python3 tools/cy-golden.py              γράφει ξανά το tests/cy-golden.json (μόνο όταν αλλάζουν σκόπιμα τα δεδομένα)
  python3 tools/cy-golden.py --root DIR   από άλλο αντίγραφο του repo (π.χ. το main πριν από την αλλαγή)"""
import sys, os, json, io, contextlib, hashlib
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(HERE)
ROOT = os.path.abspath(sys.argv[sys.argv.index('--root') + 1]) if '--root' in sys.argv else REPO

NAMES = ['Λαβράκι', 'Τσιπούρα', 'Σαργός', 'Κέφαλος', 'Μπαρμπούνι', 'Σφυρίδα', 'Ροφός', 'Λυθρίνι', 'Μελανούρι', 'Σκουμπρί', 'Γόπα', 'Συναγρίδα', 'Αστακός']
ZONES_JS = """()=>{ const out=[]; let n=0; const zr=AK.zoneRule; AK.zoneRule=null;   /* χωρίς τους κανόνες εποχής (εξαρτώνται από τη μέρα) */
  for(let la=34.50; la<=35.75; la+=0.025) for(let lo=32.20; lo<=34.65; lo+=0.025){ n++;
    const r=AK.zoneCheck(+la.toFixed(3),+lo.toFixed(3)); if(r&&(r.inside||r.d<3000)) out.push([+la.toFixed(3),+lo.toFixed(3),r.inside?1:0,r.z&&r.z.n,Math.round(r.d||0)]); }
  /* σημεία μέσα στις ζώνες (κέντρο κάθε πολυγώνου) */
  const inz=(window.ZONES||[]).map(z=>{ const p=z.p[0], c=p.reduce((a,q)=>[a[0]+q[0]/p.length,a[1]+q[1]/p.length],[0,0]), r=AK.zoneCheck(c[0],c[1]); return [z.n, r&&r.inside?1:0, r&&r.z&&r.z.n]; });
  AK.zoneRule=zr;
  return {n:n, hits:out, inz:inz, counts:[(window.ZONES||[]).length, Object.keys(window.MIN_SIZES||{}).length, (window.CY100||[]).length]}; }"""
# 6/12/2026: χωρίς την καρτέλα Νόμοι (#g-law), που ελέγχεται από το laws-golden· αλλιώς η μπάρα χωρών του law-tabs (1.14.136) άλλαζε το αποτύπωμα των Ειδών
GUIDE_JS = "()=>{ const m=document.getElementById('main'); m.querySelectorAll('details').forEach(d=>d.open=true); const c=m.cloneNode(true); c.querySelectorAll('#g-law').forEach(e=>e.remove()); return c.textContent.replace(/\\d{1,2}:\\d{2}/g,'') }"

def capture(b, ctx, page, base, route=None):
    res = {}
    for lang in ('el', 'en'):
        c = ctx(b, lang=lang)
        if route: route(c)
        c.clock.install(time='2026-12-30T10:00:00')   # m-log-newyear: σταθερή μέρα· ο Οδηγός γράφει «Εποχή του» ανά μήνα και το Ημερολόγιο «Φέτος»
        pg = page(c)
        pg.goto(base + '/v4/#map'); pg.wait_for_timeout(4000)
        z = pg.evaluate(ZONES_JS)
        if lang == 'el': res['zones'] = z
        pg.goto(base + '/v4/#guide'); pg.wait_for_timeout(4000)
        res['guide-' + lang] = hashlib.sha256(pg.evaluate(GUIDE_JS).encode()).hexdigest()
        res['guidelen-' + lang] = len(pg.evaluate(GUIDE_JS))
        res['min-' + lang] = pg.evaluate("n=>AK.guideReady().then(()=>n.map(x=>JSON.stringify(AK.minSize(x))))", NAMES)
        pg.evaluate("()=>{ const b=document.querySelector('#spFs button[data-f=min]')||[...document.querySelectorAll('#spFs button')][2]; if(b) b.click(); }"); pg.wait_for_timeout(600)
        res['minlist-' + lang] = hashlib.sha256(pg.evaluate(GUIDE_JS).encode()).hexdigest()
        pg.goto(base + '/v4/#log'); pg.wait_for_timeout(4500)
        res['log-' + lang] = pg.evaluate("()=>document.getElementById('main').textContent.replace(/\\d{1,2}:\\d{2}/g,'').replace(/\\d+ (λεπτά|min|ώρες|h|μέρες|days)[^·]*/g,'')")
        res['src-' + lang] = pg.evaluate("()=>window.ALKYON_PACK_SRC||null")
        res['errs-' + lang] = pg._errs; c.close()
    return res

def strip(r):
    return {k: v for k, v in r.items() if not k.startswith(('errs-', 'src-'))}

if __name__ == '__main__':
    src = open(os.path.join(REPO, 'tests', 'run.py'), encoding='utf8').read()
    g = {'__file__': os.path.join(ROOT, 'tests', 'run.py'), '__name__': 'cy_golden'}
    with contextlib.redirect_stdout(io.StringIO()): exec(compile(src[:src.index('with sync_playwright()')], 'run.py', 'exec'), g)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(); res = capture(b, g['ctx'], g['page'], g['BASE']); b.close()
    errs = res['errs-el'] + res['errs-en']
    if errs: sys.exit('Σφάλματα JS: %s' % errs)
    z = res['zones']
    if not (z['counts'][0] > 10 and z['counts'][1] > 20 and len(z['hits']) > 50 and sum(x[1] for x in z['inz']) >= len(z['inz']) - 3):   # κάποιες ζώνες είναι κοίλες: το κέντρο τους πέφτει έξω
        sys.exit('Ύποπτο αποτύπωμα: %s %d %s' % (z['counts'], len(z['hits']), [x for x in z['inz'] if not x[1]]))
    out = os.path.join(REPO, 'tests', 'cy-golden.json')
    json.dump(strip(res), open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(out, z['counts'], 'σημεία', z['n'], 'με ζώνη', len(z['hits']), {k: v for k, v in res.items() if k.startswith('min-')})
