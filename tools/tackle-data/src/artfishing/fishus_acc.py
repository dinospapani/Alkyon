# Fishus αγκίστρια, jigheads, αξεσουάρ, νήματα (κατάλογος FISHUS-LURES 2027, σελ. 89-98), 2/12/2026.
# Γραμμές γραμμένες με το χέρι από τους πίνακες (πολλοί πίνακες είναι σπασμένοι στο PDF).
# Φωτογραφία: μία ανά σειρά (XREF πιο κάτω), contact sheet πριν το commit.
# Έξω: κόλλα, attractant gel, γάντια, αυτοκόλλητα, κουτιά/θήκες, hook stocker, τσάντες (όχι εξοπλισμός ψαρέματος για τη βιβλιοθήκη).
# Χρήση: python3 fishus_acc.py <pdf> <out.json> <img-dir> [sheet.png]
import json, sys, re

def g(x): return ('%g' % x).replace('.', ',')

# (σειρά, σελίδα, τίτλος στο PDF, slug φωτογραφίας)
S = {}
rows = []
def series(name, page, title, slug): S[name] = (page, title, slug)

# ---- αγκίστρια: μία γραμμή ανά σειρά, sz από τη στήλη Num
HOOKS = [
 ('Single Hook 3X', 89, 'SINGLE HOOK 3X', 'single-hook-3x', ['2/0','3/0','4/0','5/0','6/0','8/0','10/0'], '3X strong single hook · 45° eye for assist rigs · black nickel · ref. FIHL3X'),
 ('Strong Hook 6X', 89, 'STRONG HOOK 6X', 'strong-hook-6x', ['1/0','2/0','3/0','4/0','5/0'], '6X strong single hook for assist and tail hooks · nickel · ref. FIHJ6X'),
 ('Reverse Hook 7S', 90, 'REVERSE HOOK 7S', 'reverse-hook-7s', ['6','4'], 'single hook for treble replacement on small lures · nickel · ref. FIHR7S'),
 ('Reverse Hook 7X', 90, 'REVERSE HOOK 7X', 'reverse-hook-7x', ['4/0','5/0'], '7X single hook for treble replacement on big stickbaits and poppers · nickel · ref. FIHR7X'),
 ('Treble Hook 2X', 90, 'TREBLE HOOK 2X', 'treble-hook-2x', ['18','16'], 'treble hook · black nickel · ref. FIHT2X'),
 ('Treble Hook 4X', 91, 'TREBLE HOOK 4X', 'treble-hook-4x', ['8','6','4','2','1','1/0'], 'treble hook · tin · ref. FIHT4X'),
 ('Treble Hook 5X', 91, 'TREBLE HOOK 5X', 'treble-hook-5x', ['1/0','2/0','3/0'], 'treble hook for big stickbaits and poppers · nickel · ref. FIHT5X'),
]
for n, pg, t, sl, sz, spec in HOOKS:
    series(n, pg, t, sl); rows.append(('hook', n, {'spec': spec, 'sz': sz}, n))

# ---- jigheads (lure kind head): μία γραμμή ανά βάρος
def heads(ser, pg, t, sl, items, extra):
    # μία γραμμή ανά σειρά με όλα τα βάρη (το αρχείο τεχνητών έχει όριο 900 KB)
    series(ser, pg, t, sl)
    ws = [float(it[0]) for it in items]
    hk = [it[1] for it in items if it[1]]
    hk = list(dict.fromkeys(hk))
    sp = 'jig head · ' + ', '.join(g(w) for w in ws) + ' g' + (' · hook ' + ', '.join(hk) if hk else '') + ' · ' + extra + ' · ref. ' + items[0][2].rstrip('0123456789').split('/')[0]
    rows.append(('lure', ser, {'spec': sp, 'kind': 'head', 'w': ws}, ser))
heads('Uji Jighead Glow', 93, 'UJI JIGHEAD', 'uji-jighead-glow', [(0.7,None,'FIUJ-G/S','S'),(1.2,None,'FIUJ-G/M','M'),(5,None,'FIUJ-G/XL','XL')], 'glow · black nickel')
heads('Uji Jighead Red', 93, 'UJI JIGHEAD', 'uji-jighead-red', [(0.7,None,'FIUJ-R/S','S'),(1.2,None,'FIUJ-R/M','M'),(1.6,None,'FIUJ-R/L','L'),(5,None,'FIUJ-R/XL','XL'),(9,None,'FIUJ-R/XXL','XXL')], 'red · black nickel')
heads('Round Jighead', 93, 'ROUND JIGHEAD', 'round-jighead', [(2,'1','FIJFB0201'),(3.5,'1','FIJFB0301'),(5,'1/0','FIJFB0510'),(7,'1/0','FIJFB0710'),(10,'2/0','FIJFB1020'),(14,'2/0','FIJFB1420'),(20,'3/0','FIJFB2030')], 'lead-free TIN-BI alloy')
heads('Step Jighead', 93, 'STEP JIGHEAD', 'step-jighead', [(3.5,'2','FIJFS0302'),(5,'1','FIJFS0501'),(7,'1','FIJFS0701'),(10,'2/0','FIJFS1020'),(14,'2/0','FIJFS1420'),(20,'3/0','FIJFS2030'),(30,'4/0','FIJFS3040'),(40,'4/0','FIJFS4040')], 'zinc, flat shape')
heads('Tungsten Ned Jighead', 94, 'TUNGSTEN NED JIGHEAD', 'tungsten-ned-jighead', [(1.8,None,'FIJTNE18'),(2.7,None,'FIJTNE27'),(3.5,None,'FIJTNE35')], 'tungsten, ned rig')
heads('Espetit Sandeel Jighead', 94, 'ESPETIT SANDEEL JIGHEAD', 'espetit-sandeel-jighead', [(10,None,'FBLSDJ10'),(22,None,'FBLSDJ22'),(30,None,'FBLSDJ30'),(41,None,'FBLSDJ45')], 'lead')
heads('Wobly Jighead', 94, 'WOBLY JIGHEAD', 'wobly-jighead', [(25,None,'FBLWJ25'),(35,None,'FBLWJ35'),(45,None,'FBLWJ45')], 'lead, for Wobly PDL')

# ---- αξεσουάρ
def acc(ser, pg, t, sl, kind, items):
    series(ser, pg, t, sl)
    for nm, sp in items:
        rows.append(('acc', nm, {'spec': sp, 'kind': kind}, ser))
acc('Hook Feather White', 91, 'HOOK FEATHER', 'hook-feather-white', 'other', [('Hook Feather White 49 mm','clip-on feather for treble hooks · white · 49 mm · ref. FIHFE')])
acc('Hook Feather Red', 91, 'HOOK FEATHER', 'hook-feather-red', 'other', [('Hook Feather Red 49 mm','clip-on feather for treble hooks · red · 49 mm · ref. FIHFE-R')])
acc('Assist Slow Ring', 92, 'ASSIST SLOW RING', 'assist-slow-ring', 'rig', [
    ('Assist Slow Ring S 0,5 cm','assist hook with PE line and power ring · size S · line 0,5 cm · 2 sets · ref. FIASS0/S'),
    ('Assist Slow Ring 4/0 2 cm','assist hook with PE line and power ring · 4/0 · line 2 cm · 2 sets · ref. FIASS4/0A'),
    ('Assist Slow Ring 4/0 3 cm','assist hook with PE line and power ring · 4/0 · line 3 cm · 2 sets · ref. FIASS4/0B'),
    ('Assist Slow Ring 5/0 2 cm','assist hook with PE line and power ring · 5/0 · line 2 cm · 2 sets · ref. FIASS5/0A'),
    ('Assist Slow Ring 5/0 3 cm','assist hook with PE line and power ring · 5/0 · line 3 cm · 2 sets · ref. FIASS5/0B')])
acc('Solid Rings', 95, 'SOLID RINGS', 'solid-rings', 'ring', [
    ('Power Solid Ring #5','solid ring · Power #5 · Ø 8 mm · ref. FIPR05'),
    ('Power Solid Ring #6','solid ring · Power #6 · Ø 10 mm · ref. FIPR06'),
    ('X-Solid Ring #6','solid ring · X-Solid #6 · Ø 9,5 mm · 300 kg · ref. FIXR06'),
    ('X-Solid Ring #7','solid ring · X-Solid #7 · Ø 10,6 mm · 350 kg · ref. FIXR07')])
acc('X-Split Ring', 95, 'X-SPLIT RING', 'x-split-ring', 'ring', [('X-Split Ring %s mm' % g(d), 'split ring · Ø %s mm · %s mm wire · %s kg · ref. %s' % (g(d), g(t), s, r)) for d, t, s, r in [(6,0.8,23,'FIXP06'),(7,0.9,27,'FIXP07'),(8,1,39,'FIXP08'),(9,1.2,70,'FIXP09'),(10.5,1.4,90,'FIXP10')]])
acc('X-Lure Snap', 95, 'X-LURE SNAP', 'x-lure-snap', 'snap', [('X-Lure Snap #%d' % n, 'lure snap · #%d · %d kg · ref. FIXS0%d' % (n, s, n)) for n, s in [(1,16),(2,20),(3,25),(4,60)]])
acc('Cheburashka Weight', 94, 'CHEBURASHKA WEIGHT', 'cheburashka-weight', 'sinker',
    [('Cheburashka Weight %s g TIN-BI' % g(w), 'clip-on cheburashka weight · %s g · TIN-BI · ref. %s' % (g(w), r)) for w, r in [(1.5,'FIJFC01'),(3.5,'FIJFC03'),(5,'FIJFC05'),(7,'FIJFC07'),(9,'FIJFC09'),(12,'FIJFC12'),(15,'FIJFC15'),(21,'FIJFC21'),(28,'FIJFC28'),(35,'FIJFC35')]] +
    [('Cheburashka Weight %s g Tungsten' % g(w), 'clip-on cheburashka weight · %s g · tungsten · ref. %s' % (g(w), r)) for w, r in [(1.5,'FIJTCH01'),(2,'FIJTCH02'),(5,'FIJTCH05'),(10,'FIJTCH10')]])
acc('Tungsten Insert Weight', 94, 'TUNGSTEN INSERT WEIGHT', 'tungsten-insert-weight', 'sinker', [('Tungsten Insert Weight %s g' % g(w), 'nail weight for soft lures · %s g · tungsten · ref. %s' % (g(w), r)) for w, r in [(0.45,'FIJTIN04'),(0.9,'FIJTIN09'),(1.47,'FIJTIN14')]])
acc('Jigging Pro Knotter', 96, 'JIGGING PRO KNOTTER', 'jigging-pro-knotter', 'other', [('Jigging Pro Knotter','knot tool for braid-to-leader connections · ref. JS-JPK')])
acc('Spin Pro Knotter', 96, 'SPIN PRO KNOTTER', 'spin-pro-knotter', 'other', [('Spin Pro Knotter Light','knot tool for braid-to-leader connections · PE 0,3-3 · ref. JS-SPKL'),('Spin Pro Knotter Regular','knot tool for braid-to-leader connections · PE 1,5-8 · ref. JS-SPKR')])
acc('Braid Scissors Lux', 98, 'BRAID SCISSORS LUX', 'braid-scissors-lux', 'other', [('Braid Scissors Lux','braid scissors · 5,5" · ref. FITO01')])
acc('Smart Split Pliers', 98, 'SMART SPLIT PLIERS', 'smart-split-pliers', 'other', [('Smart Split Pliers','split ring pliers with tungsten cutter · 130 mm · ref. FITO20')])
acc('Alu Pliers', 98, 'ALU PLIERS', 'alu-pliers', 'other', [('Alu Pliers','aluminium pliers with tungsten braid cutter · 165 mm · ref. FITO21')])
acc('Pro Pliers', 98, 'PRO PLIERS', 'pro-pliers', 'other', [('Pro Pliers','stainless/aluminium pliers · 200 mm · ref. FITO22')])
acc('SW Care Lip Grip', 98, 'SW CARE LIP GRIP', 'sw-care-lip-grip', 'other', [('SW Care Lip Grip','lip grip with scale · max 13 kg · 290 mm · ref. FITO10')])
acc('Floating Lip Grip', 99, 'FLOATING LIP GRIP', 'floating-lip-grip', 'other', [('Floating Lip Grip','floating lip grip · 165 mm · ref. FITO11')])

# ---- νήματα
series('PE Line X4', 97, 'PE LINE X4', 'pe-line-x4')
for pe, mm, lb, kg, r in [(0.3,0.09,5.5,2.49,'FIPE03'),(0.4,0.104,6.5,2.94,'FIPE04'),(0.6,0.128,8,3.62,'FIPE06')]:
    rows.append(('line', 'PE Line X4 PE %s 130 m' % g(pe), {'spec': 'braided 4 · PE %s · %s mm · %s lb / %s kg · 130 m · green · ref. %s' % (g(pe), g(mm), g(lb), g(kg), r), 'qty': 130.0}, 'PE Line X4'))
series('Assist PE Line', 92, 'ASSIST PE LINE', 'assist-pe-line')
for lb in (50, 80, 100, 150, 300):
    rows.append(('line', 'Assist PE Line %d lb 5 m' % lb, {'spec': 'assist line, hollow braid with inner core · %d lb · 5 m · ref. NYPL05/%03d' % (lb, lb), 'qty': 5.0}, 'Assist PE Line'))

TOOLS = {'Jigging Pro Knotter','Spin Pro Knotter','Braid Scissors Lux','Smart Split Pliers','Alu Pliers','Pro Pliers','SW Care Lip Grip','Floating Lip Grip'}
# 2/12: τα εργαλεία ΔΕΝ μπαίνουν ακόμα. Στη βιβλιοθήκη θα έπεφταν στα «Άλλα» και το test κρατά τα «Άλλα» ≤1% (σπάει).
# Χρειάζεται απόφαση Dinos για νέα κατηγορία «Εργαλεία». Με --tools μπαίνουν.
ORDER = {'hook': ('model','spec','sz','img'), 'lure': ('model','spec','kind','w','img'), 'acc': ('model','spec','kind','qty','img'), 'line': ('model','spec','qty','img')}

# X-Lure Snap: μόνο φωτογραφία συσκευασίας με «FIXS02 · 20 kg», που δεν ισχύει για όλα τα μεγέθη → εικονίδιο.
# Εικόνα κάθε σειράς: xref στο PDF, διαλεγμένη με το μάτι από contact sheet όλων των εικόνων (σελ. 89-99).
XREF = {'single-hook-3x': 2700, 'strong-hook-6x': 2701, 'reverse-hook-7s': 2711, 'reverse-hook-7x': 2712, 'treble-hook-2x': 2715,
 'treble-hook-4x': 2721, 'treble-hook-5x': 2730, 'hook-feather-white': 2733, 'hook-feather-red': 2736, 'assist-slow-ring': 2743,
 'assist-pe-line': 2745, 'uji-jighead-glow': 2757, 'uji-jighead-red': 2760, 'round-jighead': 2763, 'step-jighead': 2766,
 'tungsten-ned-jighead': 2775, 'cheburashka-weight': 2778, 'tungsten-insert-weight': 2781, 'espetit-sandeel-jighead': 2784,
 'wobly-jighead': 2790, 'solid-rings': 2879, 'x-split-ring': 2824, 'jigging-pro-knotter': 2901,
 'spin-pro-knotter': 2904, 'pe-line-x4': 2921, 'braid-scissors-lux': 2935, 'smart-split-pliers': 2938, 'alu-pliers': 2941,
 'pro-pliers': 2944, 'sw-care-lip-grip': 2947, 'floating-lip-grip': 2957}

def xref_img(d, x):
    import pymupdf as fitz
    from PIL import Image
    pm = fitz.Pixmap(d, x)
    sm = d.xref_get_key(x, 'SMask')[1]
    if sm and sm != 'null': pm = fitz.Pixmap(pm, fitz.Pixmap(d, int(sm.split()[0])))
    if pm.n - pm.alpha > 3: pm = fitz.Pixmap(fitz.csRGB, pm)
    im = Image.frombytes('RGBA' if pm.alpha else 'RGB', (pm.width, pm.height), pm.samples)
    if im.mode == 'RGBA':
        bg = Image.new('RGB', im.size, 'white'); bg.paste(im, mask=im.split()[3]); im = bg
    bb = Image.eval(im.convert('L'), lambda v: 255 if v < 245 else 0).getbbox()  # κόψιμο λευκού περιθωρίου
    if bb: im = im.crop(bb)
    im.thumbnail((240, 240)); return im

def build(pdf, imgdir, sheet=None, skip=()):
    import pymupdf as fitz, os
    from PIL import Image, ImageDraw
    d = fitz.open(pdf); os.makedirs(imgdir, exist_ok=True); got = {}; thumbs = []
    for slug, x in XREF.items():
        if slug in skip: continue
        im = xref_img(d, x); im.save(os.path.join(imgdir, slug + '.webp'), 'WEBP', quality=70); got[slug] = 1; thumbs.append((slug, im))
    if sheet:
        W = 260; cols = 6; H = 280; rws = (len(thumbs) + cols - 1) // cols
        sh = Image.new('RGB', (W * cols, H * rws), 'white'); dr = ImageDraw.Draw(sh)
        for k, (n, im) in enumerate(thumbs):
            x, y = (k % cols) * W, (k // cols) * H; sh.paste(im, (x + 10, y + 10)); dr.text((x + 10, y + 258), n, fill='black')
        sh.save(sheet)
    return got

if __name__ == '__main__':
    pdf, outp, imgdir = sys.argv[1:4]
    skip = set()
    sheet = sys.argv[4] if len(sys.argv) > 4 and not sys.argv[4].startswith('--') else None
    got = build(pdf, imgdir, sheet, skip)
    if '--tools' not in sys.argv: got = {k: v for k, v in got.items() if k not in {S[t][2] for t in TOOLS}}
    out = []
    names = set()
    for k, nm, dd, ser in rows:
        if ser in TOOLS and '--tools' not in sys.argv: continue
        assert nm not in names, nm; names.add(nm)
        dd = dict(dd); dd['model'] = 'Fishus ' + nm
        sl = S[ser][2]
        if sl in got: dd['img'] = 'fishus/' + sl + '.webp'
        out.append([k, 'Fishus', nm, {x: dd[x] for x in ORDER[k] if x in dd}])
    json.dump(out, open(outp, 'w'), ensure_ascii=False, indent=0)
    from collections import Counter
    print(len(out), 'rows', Counter(r[0] for r in out), 'photos', len(got))
