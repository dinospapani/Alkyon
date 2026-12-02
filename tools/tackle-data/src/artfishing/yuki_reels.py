# Yuki 2027 · μηχανές (σελ. 132-141 του PDF), 2/12/2026.
# Γραμμένες με το χέρι από κείμενο και εικόνα κάθε σελίδας. cap = νάιλον mm/m της βασικής μπομπίνας (το μέγεθος του ref).
# Έξω: ανταλλακτικές μπομπίνες και χερούλια (XC-AMG, XC-80L/.., XC-90.., XC-DRC, XC-A/CARP-70, XC-AMG/0).
# Φωτογραφία: μία ανά μηχανή, xref διαλεγμένο με το μάτι (άδεια ArtFishing 30/11/2026 «photos for all our articles»).
# Χρήση: python3 yuki_reels.py <yuki.pdf> <out.json> <img-dir>
import json, sys, os

# (ref, όνομα, μέγεθος, cap [(mm, m)], drag kg, βάρος g, σχέση, ρουλεμάν, μπομπίνες, τύπος, χέρι, φωτογραφία xref, σημείωση)
R = [
 ('XC-TY80', 'Tyan 8000', '8000', [(0.16, 360), (0.18, 280), (0.20, 220)], 20, 497, '4.6:1', '6+1', 2, 'surf', None, 1698, 'spare 9000 spool · 111 cm/turn · YAT anti-tangle'),
 ('XC-TIT80', 'Tyan IT 8000', '8000', [(0.16, 360), (0.18, 280), (0.20, 220)], 20, 497, '4.6:1', '6+1', 2, 'surf', None, 1698, 'spare 9000 spool · 111 cm/turn'),
 ('XC-TS80', 'Tyan Slow 8000', '8000', [(0.16, 360), (0.18, 280), (0.20, 220)], 20, 545, '4.1:1', '6+1', 2, 'surf', None, 1704, 'spare 9000 spool · 99 cm/turn'),
 ('XC-TB60', 'Tyan Beach 6000', '6000', [(0.35, 350), (0.40, 270), (0.45, 210)], 20, 471, '4.6:1', '6+1', 2, 'surf', None, 1705, 'spare 5000 spool · beach ledgering · 104 cm/turn'),
 ('XC-EN80', 'Endo 8000', '8000', [(0.20, 380), (0.23, 330), (0.35, 205)], 20, 648, '4.1:1', '6+1', 2, 'surf', None, 1744, 'spare 10000 spool'),
 ('XC-KY80', 'Kymo Surf 8000', '8000', [(0.16, 330), (0.18, 300), (0.20, 250)], 15, 639, '4.1:1', '9+1', 3, 'surf', None, 1742, '3 spools: 8000 flat, 10000 tapered, 12000 deep'),
 ('XC-DO80C', 'Doro 8000', '8000', [(0.32, 330), (0.35, 270), (0.40, 220)], 12, 735, '4.5:1', '5+1', 2, 'surf', None, 1743, 'surf casting / boat'),
 ('XC-KE80', 'Kael 45 8000', '8000', [(0.25, 400), (0.30, 275), (0.35, 200)], 20, 530, '4.6:1', '6+1', 2, 'surf', None, 1752, 'spare 9000 spool · 105 cm/turn'),
 ('XC-OR80', 'Orly 9000', '9000', [(0.23, 470), (0.27, 345), (0.30, 280)], 20, 550, '4.6:1', '6+1', 2, 'surf', None, 1751, 'spare 10000 spool · 111 cm/turn · YAT anti-tangle'),
 ('XC-KM80', 'Kimmy 8000', '8000', [(0.20, 380), (0.25, 260), (0.30, 180)], 15, 660, '4.1:1', '5+1', 2, 'surf', 'LR', 1764, 'surf casting / boat · 98 cm/turn · 0,25 mm line included'),
 ('XC-MA10', 'Mäyu 10000', '10000', [(0.30, 650), (0.40, 360), (0.50, 230)], 15, 624, '4.1:1', '5+1', 2, 'surf', 'LR', 1763, 'surf casting / carp · 98 cm/turn · 0,35 mm line included'),
 ('XC-KI80', 'Kiso 8000', '8000', [(0.30, 150), (0.34, 135), (0.40, 115)], 5, 627, '4.1:1', '5+1', 2, 'surf', 'LR', 1765, 'surf casting / boat / carp · multi stop drag'),
 ('XC-NK70', 'Niko 7000', '7000', [(0.40, 320), (0.50, 260), (0.60, 210)], 13, 585, '4.1:1', '3+1', 1, 'spin', None, 1766, 'all-round · 86 cm/turn · 0,35 mm line included'),
 ('XC-BA40M', 'Barak 4000', '4000', [(0.18, 240), (0.20, 200), (0.25, 120)], 7, 369, '4.6:1', '7+1', 2, 'spin', None, 1774, 'match'),
 ('XC-BA50M', 'Barak 5000', '5000', [(0.20, 220), (0.25, 140), (0.30, 95)], 8, 389, '4.6:1', '7+1', 2, 'spin', None, 1774, 'match'),
 ('XC-GT40M', 'Grant Match 4000', '4000', [(0.23, 150), (0.28, 120), (0.33, 100)], 5, 228, '5.0:1', '6+1', 2, 'spin', None, 1775, 'match'),
 ('XC-GT50M', 'Grant Match 5000', '5000', [(0.28, 150), (0.33, 120), (0.37, 100)], 6, 232, '5.0:1', '6+1', 2, 'spin', None, 1775, 'match'),
 ('XC-GT20', 'Grant SW 2000', '2000', [(0.23, 200), (0.285, 150), (0.33, 100)], 5, 199, '6.0:1', '6+1', 2, 'spin', None, 1804, None),
 ('XC-GT30', 'Grant SW 3000', '3000', [(0.23, 280), (0.285, 200), (0.33, 150)], 5, 219, '6.0:1', '6+1', 2, 'spin', None, 1804, None),
 ('XC-GT40', 'Grant SW 4000', '4000', [(0.28, 230), (0.33, 160), (0.37, 130)], 5, 222, '6.0:1', '6+1', 2, 'spin', None, 1804, None),
 ('XC-GT50', 'Grant SW 5000', '5000', [(0.28, 280), (0.33, 210), (0.37, 180)], 5, 225, '6.0:1', '6+1', 2, 'spin', None, 1804, None),
 ('XC-KJ40', 'Kanji 4000', '4000', [(0.25, 315), (0.27, 270), (0.30, 220)], 18, 264, '5.7:1', '5+1', 1, 'spin', None, 1803, '93 cm/turn'),
 ('XC-KJ50', 'Kanji 5000', '5000', [(0.30, 335), (0.35, 245), (0.40, 185)], 18, 396, '5.7:1', '5+1', 1, 'spin', None, 1803, '96 cm/turn'),
 ('XC-KJ60', 'Kanji 6000', '6000', [(0.30, 375), (0.35, 275), (0.40, 210)], 18, 410, '5.7:1', '5+1', 1, 'spin', None, 1803, '96 cm/turn'),
 ('XC-SP10', 'Split 1000', '1000', [(0.20, 245), (0.25, 155), (0.30, 110)], 18, 260, '5.7:1', '5+1', 1, 'spin', None, 1810, None),
 ('XC-SP20', 'Split 2000', '2000', [(0.20, 300), (0.25, 190), (0.30, 135)], 18, 225, '5.7:1', '5+1', 1, 'spin', None, 1810, '82 cm/turn'),
 ('XC-SP30', 'Split 3000', '3000', [(0.23, 280), (0.25, 235), (0.30, 165)], 18, 245, '5.7:1', '5+1', 1, 'spin', None, 1810, '93 cm/turn'),
 ('XC-SP40', 'Split 4000', '4000', [(0.25, 315), (0.27, 270), (0.30, 220)], 18, 265, '5.7:1', '5+1', 1, 'spin', None, 1810, None),
 ('XC-SP50', 'Split 5000', '5000', [(0.30, 335), (0.35, 245), (0.40, 185)], 18, 330, '5.1:1', '5+1', 1, 'spin', None, 1810, None),
 ('XC-SP60', 'Split 6000', '6000', [(0.30, 375), (0.35, 275), (0.40, 210)], 18, 400, '5.1:1', '5+1', 1, 'spin', None, 1810, '96 cm/turn'),
 ('XC-AU20', 'Aura 2000', '2000', [(0.15, 200), (0.18, 180), (0.28, 100)], 7, 215, '5.2:1', '3+1', 1, 'spin', None, 1811, '68 cm/turn'),
 ('XC-AU30', 'Aura 3000', '3000', [(0.18, 240), (0.20, 200), (0.34, 100)], 7, 258, '5.2:1', '3+1', 1, 'spin', None, 1811, '75 cm/turn'),
 ('XC-AU40', 'Aura 4000', '4000', [(0.20, 240), (0.25, 200), (0.37, 100)], 11, 299, '5.2:1', '3+1', 1, 'spin', None, 1811, '80 cm/turn'),
 ('XC-AU50', 'Aura 5000', '5000', [(0.25, 300), (0.30, 250), (0.35, 200)], 11, 345, '5.2:1', '3+1', 1, 'spin', None, 1811, '85 cm/turn'),
 ('XC-AU60', 'Aura 6000', '6000', [(0.35, 310), (0.40, 240), (0.45, 190)], 11, 388, '5.2:1', '3+1', 1, 'spin', None, 1811, '90 cm/turn'),
 ('XC-AU70', 'Aura 7000', '7000', [(0.35, 350), (0.40, 240), (0.45, 210)], 11, 431, '5.2:1', '3+1', 1, 'spin', None, 1811, '95 cm/turn'),
 ('XC-KB70', 'Kybu 7000', '7000', [(0.45, 390), (0.50, 340)], 30, 745, '4.9:1', '8+1', 1, 'spin', None, 1825, 'sealed body'),
 ('XC-MB70', 'Master Boat 7000', '7000', [(0.33, 300), (0.37, 250), (0.40, 200)], 30, 730, '4.1:1', '10+1', 1, 'spin', None, 1826, 'sealed body'),
 ('XC-TA50', 'Tayro 5000', '5000', [(0.40, 390), (0.45, 300), (0.50, 230)], 15, 590, '6.3:1', '4+1', 1, 'conv', None, 1839, None),
 ('XC-TA60', 'Tayro 6000', '6000', [(0.45, 450), (0.50, 360), (0.55, 300)], 15, 623, '6.3:1', '4+1', 1, 'conv', None, 1839, None),
 ('XC-NO50', 'Noox 5000', '5000', [], 30, 585, '5.3:1', '9+2', 1, 'jig', 'L', 1838, 'PE 5/450 m · 97 cm/turn'),
 ('XC-AK20', 'Akan 2000 Left', '2000', [], 25, 390, '5.3:1', '9+2', 1, 'jig', 'L', 1837, 'PE 5/450 m · 85 cm/turn'),
 ('XC-AK20R', 'Akan 2000 Right', '2000', [], 25, 390, '5.3:1', '9+2', 1, 'jig', 'R', 1837, 'PE 5/450 m · 85 cm/turn'),
 ('XC-AK60', 'Akan 6000 Left', '6000', [], 32, 535, '5.3:1', '9+2', 1, 'jig', 'L', 1837, 'PE 6/500 m'),
]
TYPE = {'surf': 'surf casting spinning reel', 'spin': 'spinning reel', 'conv': 'conventional reel', 'jig': 'jigging reel · conventional'}

def img(d, x):
    import pymupdf as fitz
    from PIL import Image
    pm = fitz.Pixmap(d, x)
    if pm.alpha: pm = fitz.Pixmap(pm, 0)
    if pm.n != 3: pm = fitz.Pixmap(fitz.csRGB, pm)
    im = Image.frombytes('RGB', (pm.width, pm.height), pm.samples); im.thumbnail((240, 240)); return im

def g(x): return ('%g' % x).replace('.', ',')
if __name__ == '__main__':
    import pymupdf as fitz
    d = fitz.open(sys.argv[1]); os.makedirs(sys.argv[3], exist_ok=True); out = []; done = {}
    for ref, nm, sz, cap, drag, w, ratio, bb, sp, typ, hand, x, note in R:
        slug = nm.lower().replace('ä', 'a').split(' ')[0] + ('-' + nm.lower().split(' ')[1] if nm.split(' ')[1] in ('IT', 'Slow', 'Beach', 'Surf', 'Match', 'SW', 'Boat', '45') else '')
        slug = slug.replace(' ', '-')
        if x not in done:
            img(d, x).save(os.path.join(sys.argv[3], slug + '.webp'), 'WEBP', quality=70); done[x] = slug
        parts = [TYPE[typ], ratio, g(w) + ' g', 'drag %d kg' % drag, bb + ' BB', ('%d spools' % sp) if sp > 1 else None,
                 ('mono ' + ', '.join('%s/%d m' % (g(a), b) for a, b in cap)) if cap else None, note, 'ref. ' + ref]
        dd = {'model': 'Yuki ' + nm, 'spec': ' · '.join(p for p in parts if p), 'drag': float(drag), 'img': 'yuki/' + done[x] + '.webp'}
        if hand: dd['hand'] = hand
        if cap: dd['cap'] = [[a, float(b)] for a, b in cap]
        out.append(['reel', 'Yuki', nm, {k: dd[k] for k in ('model', 'spec', 'hand', 'drag', 'cap', 'img') if k in dd}])
    json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    for r in out: print(r[2], '|', r[3]['spec'], '|', r[3]['img'])
    print(len(out), 'reels', len(done), 'photos')
