# Yuki 2027 · καλαμαριέρες, χταποδιέρες και sabiki (σελ. 256-265 του PDF), 2/12/2026.
# Γραμμένα με το χέρι από κείμενο και εικόνα κάθε σελίδας. Φωτογραφίες: xref διαλεγμένα με το μάτι από contact sheet
# (μία ανά σειρά ή ref, και μία ανά χρώμα όπου ο κατάλογος δείχνει χρώματα).
# Έξω: λάμπες LED/μπαταρίες (σελ. 257), attractant gel, χταποδιέρα για απόχη και egi snaps (σελ. 259).
# Χρήση: python3 yuki_lures.py <yuki.pdf> <out.json> <img-dir>
import json, sys, os

# (όνομα, kind, spec, w [g], img xref, cols [(κωδ, όνομα, xref)])
EGI = [
 ('Kira 80', 'egi', 'squid jig · 80 mm · HV · glow · ref. J/S-K80', None, 5720, []),
 ('Egi Flash 9 cm', 'egi', 'squid jig · 9 cm · 14 g · glow · ref. J/S-70', [14.0], 5695,
  [('BL', 'Blue', 5695), ('G', 'Green', 5697), ('O', 'Orange', 5699), ('P', 'Pink', 5701)]),
 ('Zebra Flash 2.5', 'egi', 'squid jig · size 2.5 · 8,5 cm · 12 g · glow · UV · ref. J/S-75', [12.0], 5670, None),
 ('Zebra Flash 3.0', 'egi', 'squid jig · size 3.0 · 9,5 cm · 15,5 g · glow · UV · ref. J/S-80', [15.5], 5670, None),
 ('Zebra Flash 3.5', 'egi', 'squid jig · size 3.5 · 10,5 cm · 20 g · glow · UV · ref. J/S-85', [20.0], 5670, None),
 ('Guru Egi 2.5', 'egi', 'squid jig · size 2.5 · 11 g · glow · ref. JS-GE25', [11.0], 5704, [('BWT', 'Blue White', 5704), ('W', 'White', 5667)]),
]
ZEBRA = [('BK', 'Black', 5675), ('BL', 'Blue', 5671), ('G', 'Green', 5674), ('O', 'Orange', 5670), ('P', 'Pink', 5672), ('V', 'Violet', 5673)]
SQH = [('01', 43, 24.5), ('02', 130, 23.5), ('03', 140, 17.5), ('04', 150, 17), ('05', 44, 13), ('06', 11, 20), ('07', 8.5, 18), ('08', 16.5, 16)]
OTHER = [
 ('Crab Octopus Lure', 'octo', 'octopus lure · 13 x 3,5 cm · 280 g · white or fluo base · ref. R190F', [280.0], 5776),
 ('Octopus Jig Glow', 'octo', 'octopus jig · 4 hooks · 179 g · glow · ref. R193F', [179.0], 5777),
]
# sabiki / feather rigs: (σειρά, ref, kind, αγκίστρια, νούμερο, νήματα, σημείωση, xref)
SAB = [
 ('Sabiki Seaguar', 'R203', 'sabiki', 10, '10', 'main 0,35 / branch 0,30 mm · 2,40 m', 'fluorocarbon', 5813),
 ('Sabiki Seaguar', 'R204', 'sabiki', 10, '10', 'main 0,30 / branch 0,28 mm · 2,40 m', 'fluorocarbon', 5815),
 ('Sabiki Seaguar', 'R205-10', 'sabiki', 8, '10', 'main 0,33 / branch 0,23 mm · 2,85 m', 'fluorocarbon', 5816),
 ('Sabiki Seaguar', 'R205-11', 'sabiki', 8, '11', 'main 0,37 / branch 0,28 mm · 2,85 m', 'fluorocarbon', 5816),
 ('Sabiki Seaguar', 'R206-11', 'sabiki', 6, '11', 'main 0,37 / branch 0,28 mm · 2,25 m', 'fluorocarbon', 5814),
 ('Sabiki Seaguar', 'R208-02', 'sabiki', 8, '2', 'main 0,47 / branch 0,23 mm · 2,85 m', 'fluorocarbon · glow', 5834),
 ('Sabiki Seaguar', 'R208-04', 'sabiki', 8, '4', 'main 0,44 / branch 0,28 mm · 2,85 m', 'fluorocarbon · glow', 5834),
 ('Sabiki Seaguar', 'R208-06', 'sabiki', 8, '6', 'main 0,37 / branch 0,37 mm · 2,85 m', 'fluorocarbon · glow', 5834),
 ('Sabiki Seaguar', 'R208-10', 'sabiki', 8, '10', 'main 0,33 / branch 0,41 mm · 2,85 m', 'fluorocarbon · glow', 5834),
 ('Sabiki Seaguar', 'R208-12', 'sabiki', 8, '12', 'main 0,47 / branch 0,41 mm · 2,85 m', 'fluorocarbon · glow', 5834),
 ('Sabiki Seaguar', 'R208-14', 'sabiki', 8, '14', 'main 0,47 / branch 0,41 mm · 2,85 m', 'fluorocarbon · glow', 5834),
 ('Sabiki Seaguar', 'R209', 'sabiki', 8, '10', 'main 0,33 / branch 0,23 mm · 2,85 m', 'fluorocarbon · glow', 5835),
 ('Sabiki Seaguar', 'R210-08', 'sabiki', 6, '8', 'main 0,28 / branch 0,20 mm · 1,60 m', 'fluorocarbon', 5836),
 ('Sabiki Seaguar', 'R211-06', 'sabiki', 6, '6', None, 'fluorocarbon', 5831),
 ('Sabiki Seaguar', 'R215-05', 'sabiki', 6, '5', 'main 0,20 / branch 0,14 mm · 1,60 m', 'fluorocarbon', 5829),
 ('Sabiki Seaguar', 'R215-06', 'sabiki', 6, '6', 'main 0,20 / branch 0,14 mm · 1,60 m', 'fluorocarbon', 5829),
 ('Feathered Rig Rainbow', 'R106', 'feather', 5, '2', 'main 0,40 / branch 0,35 mm', None, 5859),
 ('Feathered Rig Rainbow', 'R111', 'feather', 5, '2', 'main 0,40 / branch 0,35 mm', None, 5859),
 ('Feathered Rig White-Red', 'R107', 'feather', 5, '2', 'main 0,40 / branch 0,35 mm', None, 5860),
 ('Feathered Rig Red', 'R108', 'feather', 5, '2', 'main 0,40 / branch 0,35 mm', None, 5861),
 ('Feathered Rig White', 'R109', 'feather', 5, '2', 'main 0,40 / branch 0,35 mm', None, 5862),
 ('Feathered Rig White', 'R112', 'feather', 5, '1/0', 'main 0,40 / branch 0,35 mm', None, 5862),
 ('Feathered Rig Green', 'R110', 'feather', 5, '2', 'main 0,40 / branch 0,35 mm', None, 5863),
 ('Octopus Rig Red', 'R115', 'octo', 3, '2/0', 'main 0,40 / branch 0,35 mm', None, 5858),
 ('Octopus Rig White', 'R116', 'octo', 4, '2/0', 'main 0,40 / branch 0,35 mm', None, 5857),
 ('Sabiki Yuki R', 'R140', 'sabiki', 6, '8', 'line 0,25-0,18 mm', 'model R818', 5856),
 ('Sabiki Yuki R', 'R141', 'sabiki', 6, '10', 'line 0,25-0,15 mm', 'model R1015', 5856),
 ('Sabiki Yuki R', 'R142', 'sabiki', 6, '12', 'line 0,18-0,15 mm', 'model R1215', 5856),
 ('Sabiki Yuki R', 'R143', 'sabiki', 6, '14', 'line 0,18-0,15 mm', 'model R1415', 5856),
 ('Sabiki Yuki P', 'R144', 'sabiki', 6, '10', 'line 0,25-0,18 mm', 'model P1010', 5869),
 ('Sabiki Yuki PW', 'R145', 'sabiki', 10, '10', 'line 0,30-0,20 mm', 'model PW2010', 5888),
 ('Sabiki Yuki S', 'R146', 'sabiki', 6, '12', 'main 0,18 / branch 0,15 mm', None, 5893),
 ('Sabiki Yuki S', 'R147', 'sabiki', 6, '14', 'main 0,18 / branch 0,15 mm', None, 5893),
 ('Sabiki Yuki S', 'R148', 'sabiki', 6, '16', 'main 0,18 / branch 0,15 mm', None, 5893),
 ('Sabiki Yuki S', 'R161', 'sabiki', 6, '2', 'main 0,35 / branch 0,25 mm', None, 5893),
 ('Sabiki Yuki S', 'R162', 'sabiki', 6, '4', 'main 0,35 / branch 0,25 mm', None, 5893),
 ('Sabiki Yuki S', 'R163', 'sabiki', 6, '6', 'main 0,35 / branch 0,25 mm', None, 5893),
 ('Sabiki Yuki S', 'R166', 'sabiki', 6, '12', 'main 0,35 / branch 0,23 mm', None, 5893),
 ('Sabiki Yuki S', 'R167', 'sabiki', 6, '14', 'main 0,35 / branch 0,23 mm', None, 5893),
 ('Sabiki Yuki S', 'R168', 'sabiki', 6, '16', 'main 0,35 / branch 0,23 mm', None, 5893),
 ('Feather Big Catch White', 'R180', 'feather', 3, '7/0', 'line 0,80 mm · 160 cm', None, 5882),
 ('Sabiki Yuki Y01', 'R150', 'sabiki', 6, '8', 'line 0,30-0,25 mm', None, 5912),
 ('Sabiki Yuki Y01', 'R151', 'sabiki', 6, '9', 'line 0,30-0,25 mm', None, 5912),
 ('Sabiki Yuki Y01', 'R152', 'sabiki', 6, '10', 'line 0,30-0,25 mm', None, 5912),
 ('Sabiki Yuki PL', 'R155', 'sabiki', 6, '16', 'line 0,30-0,23 mm · 100 cm', None, 5916),
 ('Sabiki Yuki MS', 'R160', 'sabiki', 8, '16', 'line 0,23-0,16 mm · 200 cm', None, 5914),
 ('Fingerling Nr.5', 'R114', 'sabiki', 5, '5', 'main 0,40 / branch 0,30 mm', None, 5906),
 ('Octopus Rig Big', 'R185', 'octo', 3, '5/0', 'line 0,75 mm · 160 cm', None, 5903),
 ('Octopus Rig Big', 'R186', 'octo', 3, '7/0', 'line 0,75 mm · 160 cm', None, 5903),
 ('Sabiki Rig', 'R117', 'sabiki', 12, '2', 'main 0,40 / branch 0,35 mm', 'mackerel, seabass', 5930),
 ('Sabiki Rig', 'R118', 'sabiki', 8, '2', 'main 0,40 / branch 0,35 mm', 'mackerel, seabass', 5934),
 ('Sabiki Rig', 'R120', 'sabiki', 5, '2', 'main 0,40 / branch 0,35 mm', 'mackerel, seabass', 5936),
 ('Sabiki Rig', 'R120M', 'sabiki', 5, '2', 'main 0,45 / branch 0,35 mm', 'mackerel, seabass', 5938),
 ('Sabiki Rig', 'R120T', 'sabiki', 5, '2', 'main 0,35 / branch 0,30 mm', 'mackerel, seabass', 5940),
 ('Sabiki Rig', 'R121', 'sabiki', 6, '4', 'main 0,35 / branch 0,25 mm', 'mackerel, seabass', 5942),
 ('Sabiki Rig', 'R122', 'sabiki', 6, '6', 'main 0,35 / branch 0,25 mm', 'mackerel, seabass', 5942),
 ('Sabiki Rig', 'R126', 'sabiki', 5, '4', 'main 0,40 / branch 0,30 mm', 'mackerel, seabass', 5932),
]
SHRIMP = [('5 Shrimp Rig', 'R130', 5, '2', 'main 0,45 / branch 0,35 mm'), ('5 Shrimp Rig', 'R131', 5, '4', 'main 0,40 / branch 0,30 mm')]
SHRIMP_C = [('T', 'Clear', 5886), ('M', 'Brown', 5884), ('R', 'Pink', 5885)]

def img(d, x):
    import pymupdf as fitz
    from PIL import Image
    pm = fitz.Pixmap(d, x)
    sm = d.xref_get_key(x, 'SMask')[1]
    if sm and sm != 'null': pm = fitz.Pixmap(pm, fitz.Pixmap(d, int(sm.split()[0])))
    if pm.n - pm.alpha != 3: pm = fitz.Pixmap(fitz.csRGB, pm)
    im = Image.frombytes('RGBA' if pm.alpha else 'RGB', (pm.width, pm.height), pm.samples)
    if im.mode == 'RGBA':
        bg = Image.new('RGB', im.size, 'white'); bg.paste(im, mask=im.split()[3]); im = bg
    bb = Image.eval(im.convert('L'), lambda v: 255 if v < 245 else 0).getbbox()
    if bb: im = im.crop(bb)
    im.thumbnail((240, 240)); return im

def slug(s): return s.lower().replace('.', '').replace(' ', '-')
if __name__ == '__main__':
    import pymupdf as fitz
    d = fitz.open(sys.argv[1]); D = sys.argv[3]; os.makedirs(os.path.join(D, 'c'), exist_ok=True); out = []; saved = {}
    def save(x, path):
        if path not in saved: img(d, x).save(os.path.join(D, path), 'WEBP', quality=70); saved[path] = 1
        return path
    def colrow(row, ser, cols):
        if not cols: return row
        for c, nm, x in cols: save(x, 'c/%s-%s.webp' % (ser, c.lower()))
        row[3]['cols'] = ','.join(c + '*' for c, _, _ in cols); row[3]['cn'] = '|'.join('%s=%s' % (c, n) for c, n, _ in cols)
        return row
    for nm, kind, spec, w, x, cols in EGI:
        ser = slug(nm.rsplit(' ', 1)[0]) if nm.startswith(('Zebra', 'Guru', 'Egi')) else slug(nm)
        p = save(x, ser + '.webp'); dd = {'model': 'Yuki ' + nm, 'spec': spec, 'kind': kind}
        if w: dd['w'] = w
        dd['img'] = 'yuki/' + p
        out.append(colrow(['lure', 'Yuki', nm, dd], ser, ZEBRA if cols is None else cols))
    p = save(5775, 'squid-jig-hooks.webp')
    for n, w, L in SQH:
        out.append(['lure', 'Yuki', 'Squid Jig Hook %s' % n, {'model': 'Yuki Squid Jig Hook %s' % n, 'spec': 'squid / cuttlefish jig · %s g · %s cm · ref. J/S-%s' % (('%g' % w).replace('.', ','), ('%g' % L).replace('.', ','), n), 'kind': 'egi', 'w': [float(w)], 'img': 'yuki/' + p}])
    for nm, kind, spec, w, x in OTHER:
        out.append(['lure', 'Yuki', nm, {'model': 'Yuki ' + nm, 'spec': spec, 'kind': kind, 'w': w, 'img': 'yuki/' + save(x, slug(nm) + '.webp')}])
    byx = {}
    for ser, ref, kind, nh, hs, line, note, x in SAB:
        nm = '%s %s #%s' % (ser, ref, hs)
        parts = ['sabiki' if kind == 'sabiki' else 'feather rig' if kind == 'feather' else 'octopus rig', note, '%d hooks #%s' % (nh, hs), line, 'ref. ' + ref]
        out.append(['lure', 'Yuki', nm, {'model': 'Yuki ' + nm, 'spec': ' · '.join(p for p in parts if p), 'kind': kind, 'img': 'yuki/' + byx.setdefault(x, save(x, 'rig-' + slug(ref) + '.webp'))}])  # μία εικόνα ανά xref
    for ser, ref, nh, hs, line in SHRIMP:
        nm = '%s %s #%s' % (ser, ref, hs)
        row = ['lure', 'Yuki', nm, {'model': 'Yuki ' + nm, 'spec': 'shrimp sabiki · %d hooks #%s · %s · ref. %s' % (nh, hs, line, ref), 'kind': 'sabiki', 'img': 'yuki/' + save(5884, '5-shrimp-rig.webp')}]
        out.append(colrow(row, '5-shrimp-rig', SHRIMP_C))
    n = [r[2] for r in out]; assert len(n) == len(set(n))
    json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
    for r in out[::6]: print(r[2], '|', r[3]['spec'], '|', r[3].get('cols'))
    print(len(out), 'lures', len(saved), 'images')
