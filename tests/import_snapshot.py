# Alkyon · στιγμιότυπο εισαγωγών (import-registry, 5/12/2026)
# Τρέχει κάθε δείγμα του tests/import-fixtures από τη σημερινή εισαγωγή (plotter/ρολόι και βυθόμετρο) και καταγράφει
# ό,τι βλέπει και αποθηκεύει ο χρήστης: μήνυμα, προεπισκόπηση, σημεία, έξοδοι, καταδύσεις, μετρήσεις βάθους.
#   python3 tests/import_snapshot.py write   → γράφει το tests/import-baseline.json (μόνο πριν από αλλαγή στην εισαγωγή)
#   python3 tests/import_snapshot.py         → συγκρίνει με το baseline (το καλεί και το tests/run.py)
import sys, os, json, base64
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run_env import *

HERE = os.path.dirname(os.path.abspath(__file__))
FIX = os.path.join(HERE, 'import-fixtures')
BASE_FILE = os.path.join(HERE, 'import-baseline.json')
DROP = {'id', 'uid', 't', 'ts', 'u', 'upd', 'updated', 'created', 'createdAt', 'updatedAt', 'v', 'rev', '_u', 'dev', '_dev', 'mt'}

def clean(o):
    # διαδρομή χωρίς ώρες: η εφαρμογή βάζει τη σημερινή μέρα (date) → εκτός σύγκρισης
    if isinstance(o, dict): return {k: clean(v) for k, v in sorted(o.items()) if k not in DROP and not (k == 'date' and o.get('manual') is True)}
    if isinstance(o, list): return [clean(x) for x in o]
    return o

# ίδια ζώνη ώρας παντού (το baseline γράφτηκε σε ώρα Κύπρου· το CI τρέχει σε UTC): ώρες χωρίς ζώνη (UDDF, CSV) διαβάζονται ως τοπικές
def sctx(b):
    c=b.new_context(viewport={'width':390,'height':844}, service_workers='block', timezone_id='Asia/Nicosia')
    c.grant_permissions(['geolocation']); c.set_geolocation({'latitude':35.0,'longitude':33.3})
    c.add_init_script(init()); c.route('**/*open-meteo.com/**',respond)
    c.route(lambda u: not u.startswith(BASE) and 'open-meteo' not in u, lambda r: r.abort())
    return c

def snapshot():
    out = {'plotter': {}, 'sounder': {}}
    names = sorted(os.listdir(FIX))
    with sync_playwright() as p:
        b = p.chromium.launch()
        for n in [x for x in names if not x.startswith('snd')]:
            c = sctx(b); pg = page(c); pg.goto(BASE + '/v4/#log'); pg.wait_for_timeout(2500)
            pg.evaluate("()=>{ localStorage.removeItem('alkyon-dives'); AK.importSheet(); }"); pg.wait_for_timeout(900)
            pg.set_input_files('.sheet input[type=file]', os.path.join(FIX, n)); pg.wait_for_timeout(1500)
            r = pg.evaluate("""()=>{ const sh=[...document.querySelectorAll('.sheet')]; const st=document.querySelector('.sheet [role=status]');
              const pv=sh.find(s=>/Προεπισκόπηση/.test(s.textContent)); return {msg:st?st.textContent:null, pv:pv?pv.querySelector('.bform').innerText:null} }""")
            if r['pv']:
                pg.evaluate("()=>{ const pv=[...document.querySelectorAll('.sheet')].find(s=>/Προεπισκόπηση/.test(s.textContent)); pv.querySelector('.btn.pri').click(); }"); pg.wait_for_timeout(700)
            r['saved'] = clean(pg.evaluate("()=>({spots:AK.store.raw('spots').filter(s=>!s.deleted), trips:AK.store.raw('trips').filter(s=>!s.deleted), dives:JSON.parse(localStorage.getItem('alkyon-dives')||'[]')})"))
            r['errs'] = pg._errs; out['plotter'][n] = r; c.close()
        c = sctx(b); pg = page(c); pg.goto(BASE + '/v4/#log'); pg.wait_for_timeout(2500)
        pg.evaluate("()=>AK.loadScripts(['sounder-parse.js'])"); pg.wait_for_timeout(500)
        files = {n: base64.b64encode(open(os.path.join(FIX, n), 'rb').read()).decode() for n in names}
        for n in names:
            out['sounder'][n] = pg.evaluate("""([n,b])=>{ const s=atob(b), u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i);
              try{ return AlkSounderParse.parse(n,u.buffer); }catch(e){ return {error:String(e&&e.message||e)}; } }""", [n, files[n]])
        out['sounder']['*many'] = pg.evaluate("""(F)=>{ const L=Object.keys(F).filter(n=>n.startsWith('snd')).map(n=>{ const s=atob(F[n]), u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return {name:n,buf:u.buffer}; });
              return AlkSounderParse.parseMany(L); }""", files)
        out['sounder']['*kindOf'] = pg.evaluate("(N)=>N.map(n=>[n,AlkSounderParse.kindOf(n,null)])", names + ['x.SON', 'B001.son', 'rec.DAT', 'a.n0183', 'a.nma', 'a.log'])
        out['sounder']['*errs'] = pg._errs; c.close(); b.close()
    return out

if __name__ == '__main__':
    snap = snapshot()
    if len(sys.argv) > 1 and sys.argv[1] == 'write':
        json.dump(snap, open(BASE_FILE, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, sort_keys=True)
        print('baseline:', len(snap['plotter']), 'plotter,', len(snap['sounder']), 'sounder')
    else:
        base = json.load(open(BASE_FILE, encoding='utf-8'))
        snap = json.loads(json.dumps(snap, ensure_ascii=False, sort_keys=True))
        bad = [k + ':' + n for k in ('plotter', 'sounder') for n in sorted(set(base[k]) | set(snap[k])) if base[k].get(n) != snap[k].get(n)]
        print(json.dumps({'ok': not bad, 'diff': bad}, ensure_ascii=False))
        sys.exit(1 if bad else 0)
