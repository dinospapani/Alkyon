#!/usr/bin/env python3
"""DTD: χρώματα ανά μοντέλο (κωδικοί από τους πίνακες του dtd.hr) και φωτογραφία ανά χρώμα (από τον κατάλογο DTD_2026.pdf) → fill/dtd-colours.json

Είσοδοι (στον ίδιο φάκελο):
  dtd-hr-colours.json      σειρά dtd.hr (id) → [όνομα γραμμής, κωδικός παραγγελίας, [κωδικοί χρωμάτων]]  (από το tk-dtd-hr.json, 30/11/2026)
  dtd-colour-images.json   σειρά → {κωδικός χρώματος: αρχείο}  (img/tackle/dtd/c/<σειρά>-<κωδ>.webp)
Οι εικόνες βγήκαν από τον κατάλογο DTD_2026.pdf (άδεια DTD 30/11/2026: φωτογραφίες dtd.hr και κατάλογος, μόνο για προϊόντα DTD):
ετικέτα χρώματος δίπλα/κάτω από την εικόνα (έως 25 pt) ή μοναδική εικόνα με την απόχρωση του κωδικού· για τα συμπαγή χρώματα
η απόχρωση πρέπει να συμφωνεί με την ετικέτα· σελίδες με πολλές σειρές και αμφίβολα (έλεγχος με contact sheets 1/12/2026) έμειναν έξω.
Μορφή στη βιβλιοθήκη: πεδίο cols = «B*,G*,R,O*» (κωδικοί του κατασκευαστή, * = υπάρχει φωτογραφία dtd/c/<σειρά>-<κωδ>.webp).
Χρήση: python3 -I tools/tackle-data/src/dtd_colours.py
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SRC = Path(__file__).resolve().parent
S = json.loads((SRC / 'dtd-hr-colours.json').read_text())
IMG = json.loads((SRC / 'dtd-colour-images.json').read_text())
FILL = json.loads((ROOT / 'tools/tackle-data/fill/dtd-hr.json').read_text())


def norm(s):
    return re.sub(r'[^a-z0-9.]', '', s.lower().replace('egi', ''))


out = {'_src': 'dtd.hr (κωδικοί χρωμάτων) + DTD_2026.pdf (φωτογραφία ανά χρώμα)· άδεια DTD 30/11/2026· src/dtd_colours.py'}
n_img = 0
for key, v in FILL.items():
    if key.startswith('_') or not isinstance(v, dict): continue
    m = re.match(r'dtd/(\d+)\.webp$', v.get('img', ''))
    if not m: continue
    sid = m.group(1); kind, brand, model = key.split('|', 2)
    if kind != 'lure' or sid not in S: continue
    rows = S[sid]['rows']
    if not rows: continue
    mine = [r for r in rows if norm(r[0]) == norm(model)] or [r for r in rows if norm(model).startswith(norm(r[0])) or norm(r[0]).startswith(norm(model))]
    codes = (mine[0][2] if mine else sorted({c for r in rows for c in r[2]}, key=lambda c: [c in r[2] for r in rows].count(False)))
    codes = [c for c in dict.fromkeys(codes) if re.fullmatch(r'[A-Z]{1,3}', c)]
    if not codes: continue
    im = IMG.get(sid, {})
    cols = ','.join(c + ('*' if c in im else '') for c in codes)
    n_img += sum(1 for c in codes if c in im)
    out[key] = {'cols': cols}
(ROOT / 'tools/tackle-data/fill/dtd-colours.json').write_text(json.dumps(out, ensure_ascii=False, indent=0) + '\n')
print(len(out) - 1, 'models', n_img, 'colour photos')
