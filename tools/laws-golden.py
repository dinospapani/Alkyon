"""Alkyon 1.14.129 · Packs (β): «αποτύπωμα» των νόμων Κύπρου/Ελλάδας στον Οδηγό (tests/laws-local-golden.json).

Ανοίγει το v4 σε headless Chromium, Οδηγός › Νόμοι › Κύπρος / Ελλάδα, σε ελληνικά και αγγλικά, και κρατά το HTML
κάθε κάρτας που έρχεται από το laws-local.js (όχι τις κάρτες που φτιάχνονται από άλλα δεδομένα: ελάχιστα μεγέθη,
ζώνες, Λιμενικές Αρχές). Το tests/run.py (μπλοκ «packs-b-laws») ελέγχει ότι η εφαρμογή δείχνει ακριβώς αυτό.

Χρήση:
  python3 tools/laws-golden.py            γράφει ξανά το tests/laws-local-golden.json (μόνο όταν αλλάζεις σκόπιμα νόμο)
  python3 tools/laws-golden.py --root DIR  ίδιο, από άλλο αντίγραφο του repo (π.χ. το main πριν από την αλλαγή)
Τα όρια των καρτών (ποια είναι από δεδομένα) διαβάζονται πάντα από το laws-local.js αυτού του repo."""
import sys, os, json, io, contextlib
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(HERE)
ROOT = REPO
if '--root' in sys.argv: ROOT = os.path.abspath(sys.argv[sys.argv.index('--root') + 1])

# Τα blocks του laws-local.js (τι είναι στατική κάρτα και τι όχι), με node
import subprocess
BLOCKS = json.loads(subprocess.run(['node', '-e', "const w={};new Function('window',require('fs').readFileSync(process.argv[1],'utf8'))(w);"
    "process.stdout.write(JSON.stringify(Object.fromEntries(Object.entries(w.ALKYON_LAWS_LOCAL).map(([k,v])=>[k,v.blocks.map(b=>b.dyn||'')]))))",
    os.path.join(REPO, 'laws-local.js')], capture_output=True, text=True, check=True).stdout)

# Κάρτες του #g-law (χωρίς τη μπάρα χωρών και τις προειδοποιήσεις), μία προς μία με τα blocks
CARDS_JS = """b=>{ const cs=[...document.getElementById('g-law').children].filter(e=>e.classList.contains('card')&&!e.classList.contains('lawwarn'));
  return {n:cs.length, cards:cs.map((e,i)=>b[i]?null:e.outerHTML).filter(x=>x!==null)}; }"""

def capture(b, ctx, page, base):
    res = {}
    for lang in ('el', 'en'):
        c = ctx(b, lang=lang); pg = page(c); pg.goto(base + '/v4/#guide'); pg.wait_for_timeout(3000)
        pg.click('button[data-g=law]'); pg.wait_for_timeout(800)
        for i, cc in enumerate(('cy', 'gr')):
            pg.select_option('#g-law select.lawsel', cc); pg.wait_for_timeout(2500)   # law-tabs (1.14.136): χωρίς σταθερά κουμπιά Κύπρου/Ελλάδας
            r = pg.evaluate(CARDS_JS, BLOCKS[cc])
            res[lang + '-' + cc] = {'n': r['n'], 'cards': r['cards']}
        res['errs-' + lang] = pg._errs; c.close()
    return res

if __name__ == '__main__':
    src = open(os.path.join(REPO, 'tests', 'run.py'), encoding='utf8').read()
    g = {'__file__': os.path.join(ROOT, 'tests', 'run.py'), '__name__': 'laws_golden'}
    with contextlib.redirect_stdout(io.StringIO()): exec(compile(src[:src.index('with sync_playwright()')], 'run.py', 'exec'), g)
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(); res = capture(b, g['ctx'], g['page'], g['BASE']); b.close()
    errs = res.pop('errs-el') + res.pop('errs-en')
    if errs: sys.exit('Σφάλματα JS: %s' % errs)
    for k, v in res.items():
        want = len(BLOCKS[k[3:]])
        if v['n'] != want: sys.exit('%s: %d κάρτες, το laws-local.js έχει %d' % (k, v['n'], want))
    out = os.path.join(REPO, 'tests', 'laws-local-golden.json')
    json.dump({k: v['cards'] for k, v in res.items()}, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(out, {k: len(v['cards']) for k, v in res.items()})
