#!/usr/bin/env python3
"""Διπλότυπα της βιβλιοθήκης με άλλη γραφή του ίδιου ονόματος (π.χ. «X-Braid»/«X Braid», «#3.0»/«3.0»/«#3,0»,
«Saltiga … Rods SGP61H», «Hots»/«Hot's», ελληνικό «Κ» αντί για λατινικό). Κρατιέται η γραμμή με τα περισσότερα specs·
οι άλλες γράφονται ως {drop:true} στο fill/dups.json. Τα «+» μένουν διαφορετικά μοντέλα (π.χ. Sephia 8 / 8+).
Τρέχει μετά το build (διαβάζει τα tackle-lib-*.js) και ακολουθεί νέο build.
Χρήση: python3 find_dups.py <ρίζα repo>"""
import json, os, re, subprocess, sys, unicodedata, collections
root = sys.argv[1]
js = """const fs=require('fs'),vm=require('vm');const c={window:{LANG:'el'}};vm.createContext(c);
for(const k of ['rod','reel','line','leader','hook','lure','acc'])vm.runInContext(fs.readFileSync(process.argv[1]+'/tackle-lib-'+k+'.js','utf8'),c);
const b={window:{LANG:'el'}};vm.runInNewContext(fs.readFileSync(process.argv[1]+'/tools/tackle-data/base.js','utf8'),b);
process.stdout.write(JSON.stringify([c.window.TACKLE_LIB,b.window.TACKLE_LIB.map(r=>r[0]+'|'+r[1]+'|'+r[2])]))"""
lib, base = json.loads(subprocess.run(['node', '-e', js, root], capture_output=True, text=True, check=True).stdout)
base = set(base)
LOOK = str.maketrans('ΑΒΕΖΗΙΚΜΝΟΡΤΥΧαεικμνοτυχ', 'ABEZHIKMNOPTYXaeikmnotyx')
STOP = set('τεχνητο τεχνητα καλαμι καλαμια μηχανισμος παραμανα παραμανες αγκιστρι αγκιστρια αρματωσια τρεσσα τρεσα τρεσες τρεσσες για με και ψαρεματος rod rods reel reels series'.split())
nb = lambda b: re.sub(r'[^a-z0-9]', '', b.translate(LOOK).lower())
def nm(m, b):
    s = ''.join(c for c in unicodedata.normalize('NFKD', m.lower()) if not unicodedata.combining(c)).translate(LOOK)
    s = re.sub(r'(\d)[.,](\d)', r'\1_\2', s).replace('+', ' + ')
    return ' '.join(t for t in re.split(r'[^0-9a-zα-ω+_]+', s) if t and t not in STOP and t != nb(b))
NUMK = ('w', 'lw', 'pe', 'drag', 'cap', 'sz', 'qty')
def score(r):
    d = r[3] if len(r) > 3 and r[3] else {}
    return (r[0] + '|' + r[1] + '|' + r[2] in base, sum(d.get(k) is not None for k in NUMK), len(d.get('spec', '')), '#' in r[2], -len(r[2]))
g = collections.defaultdict(list)
for r in lib: g[(r[0], nb(r[1]), nm(r[2], r[1]))].append(r)
# οι γραμμές που έχουν ήδη αφαιρεθεί δεν φαίνονται στο build, οπότε κρατιούνται όσες υπάρχουν ακόμη στα δεδομένα
fp = os.path.join(root, 'tools', 'tackle-data', 'fill', 'dups.json')
td = os.path.join(root, 'tools', 'tackle-data')
keys = {r[0] + '|' + r[1] + '|' + r[2] for f in os.listdir(td) if f.endswith('.json') for r in json.load(open(os.path.join(td, f), encoding='utf-8'))}
out = {k: v for k, v in (json.load(open(fp, encoding='utf-8')) if os.path.exists(fp) else {}).items() if k in keys}
for k, v in g.items():
    if len(v) < 2 or not k[2]: continue
    v.sort(key=score, reverse=True)
    for r in v[1:]:
        key = r[0] + '|' + r[1] + '|' + r[2]
        if key not in base: out[key] = {'drop': True, 'dup_of': v[0][1] + ' ' + v[0][2]}
with open(fp, 'w', encoding='utf-8') as f:
    f.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('},"', '},\n"') + '\n')
print('%d duplicate rows dropped' % len(out))
