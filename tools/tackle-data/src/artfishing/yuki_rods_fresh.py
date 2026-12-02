# Yuki 2027 · καλάμια γλυκού νερού και πόλου (σελ. 112-131 του PDF), 2/12/2026.
# Trout lake, telespin/telematch, bolognese, pole, carpfishing/ISO, pole packs, feeder.
# Γραμμένα με το χέρι από τις σελίδες (εικόνα + κείμενο). Κενές τιμές όπου ο κατάλογος είναι κενός ή ασαφής
# (π.χ. Korus L 6 m χωρίς βάρος, Saikou F Light 5.0 «W:19 6gr / CL:16 cm»).
# Έξω: kits/μύτες για πόλο (CXN.., CXYU.., CXTR1x, CASF1/T..), mini extensions.
import re, json, sys
R = [
 # trout lake (σελ. 112-113)
 ('CAMLT142', 'Masu 1', '4,20', 150.0, '8', 109.0, 'action 1', '1-5gr', None, 'any', 'trout lake'),
 ('CAMLT242', 'Masu 2', '4,20', 144.0, '8', 112.0, 'action 2', '4-8gr', None, 'any', 'trout lake'),
 ('CAMLT342', 'Masu 3', '4,20', 147.0, '8', 112.0, 'action 3', '6-12gr', None, 'any', 'trout lake'),
 ('CAMLT442', 'Masu 4', '4,20', 148.0, '8', 112.0, 'action 4', '10-20gr', None, 'any', 'trout lake'),
 ('CAMLT542', 'Masu 5', '4,20', 173.0, '8', 108.0, 'action 5', '18-30gr', None, 'any', 'trout lake'),
 # telespin / telematch (σελ. 114-115)
 ('CATK15', 'Trenk Spin', '1,50', 91.0, '6', 40.0, 'L', '3-10gr', None, 'cast', 'telescopic spinning'),
 ('CATK21', 'Trenk Spin', '2,10', 125.0, '7', 45.0, 'M', '5-15gr', None, 'cast', 'telescopic spinning'),
 ('CATK24', 'Trenk Spin', '2,40', 136.0, '7', 48.5, 'M', '5-15gr', None, 'cast', 'telescopic spinning'),
 ('CANT24A', 'Nait', '2,40', 170.0, '7', 61.0, 'M', '40gr', None, 'cast', 'telescopic spinning'),
 ('CANT27A', 'Nait', '2,70', 165.0, '7', 63.5, 'M', '60gr', None, 'cast', 'telescopic spinning'),
 ('CANT27B', 'Nait', '2,70', 185.0, '7', 63.5, 'H', '80gr', None, 'cast', 'telescopic spinning'),
 ('CANT30A', 'Nait', '3,00', 185.0, '7', 66.0, 'M', '60gr', None, 'cast', 'telescopic spinning'),
 ('CANT30B', 'Nait', '3,00', 215.0, '7', 66.0, 'H', '80gr', None, 'cast', 'telescopic spinning'),
 ('CANT33A', 'Nait', '3,30', 295.0, '8', 72.0, 'H', '150gr', None, 'cast', 'telescopic spinning'),
 ('CANT36A', 'Nait', '3,60', 335.0, '8', 72.0, 'M', '60gr', None, 'cast', 'telescopic spinning'),
 ('CANT36B', 'Nait', '3,60', 315.0, '8', 72.0, 'H', '80gr', None, 'cast', 'telescopic spinning'),
 ('CABT40', 'Bulldozer Telematch', '4,00', 320.0, '4', 142.0, 'M · power up 3 kg', '5-120gr', None, 'bottom', 'telematch'),
 ('CABT45', 'Bulldozer Telematch', '4,50', 350.0, '4', 142.0, 'M · power up 3 kg', '5-120gr', None, 'bottom', 'telematch'),
 ('CAST40', 'Smaya Telematch', '4,00', 325.0, '5', 105.0, 'M · power up 1,5 kg', '3-60gr', None, 'bottom', 'telematch'),
 ('CAST45', 'Smaya Telematch', '4,50', 375.0, '5', 110.0, 'M · power up 1,5 kg', '3-60gr', None, 'bottom', 'telematch'),
 # bolognese + pole (σελ. 116-123)
 ('CAKL60A', 'Korus L', '6,00', None, None, None, 'L', '12gr', None, 'bottom', 'bolognese'),
 ('CAKL70A', 'Korus L', '7,00', 296.0, '7', 142.0, 'L', '12gr', None, 'bottom', 'bolognese'),
 ('CAKM60A', 'Korus M', '6,00', 248.0, '6', 142.0, 'M', '20gr', None, 'bottom', 'bolognese'),
 ('CAKM70A', 'Korus M', '7,00', 310.0, '7', 144.0, 'M', '20gr', None, 'bottom', 'bolognese'),
 ('CAKMH60A', 'Korus MH', '6,00', 260.0, '5', 142.0, 'MH', '30gr', None, 'bottom', 'bolognese'),
 ('CAKMH70A', 'Korus MH', '7,00', 318.0, '7', 144.0, 'MH', '30gr', None, 'bottom', 'bolognese'),
 ('CAKMH80A', 'Korus MH', '8,00', 328.0, '8', 145.0, 'MH', '30gr', None, 'bottom', 'bolognese'),
 ('CAKH40A', 'Korus H', '4,00', 198.0, '4', 138.0, 'H', '80gr', None, 'bottom', 'bolognese'),
 ('CAKH50A', 'Korus H', '5,00', 304.0, '5', 142.0, 'H', '80gr', None, 'bottom', 'bolognese'),
 ('CAKH60A', 'Korus H', '6,00', 424.0, '6', 142.0, 'H', '80gr', None, 'bottom', 'bolognese'),
 ('CAKR50A', 'Krome', '5,00', 262.0, None, 139.0, 'M', '25gr', None, 'bottom', 'bolognese'),
 ('CAKR60A', 'Krome', '6,00', 348.0, None, 132.0, 'M', '25gr', None, 'bottom', 'bolognese'),
 ('CAKR70A', 'Krome', '7,00', 437.0, None, 145.0, 'M', '25gr', None, 'bottom', 'bolognese'),
 ('CAKR50', 'Krome Pole', '5,00', 235.0, '5', 142.0, 'M', None, None, 'bottom', 'pole'),
 ('CAKR60', 'Krome Pole', '6,00', 308.0, '6', 142.0, 'M', None, None, 'bottom', 'pole'),
 ('CAKR70', 'Krome Pole', '7,00', 392.0, '7', 144.0, 'M', None, None, 'bottom', 'pole'),
 ('CAOM60A', 'Okan M', '6,00', 245.0, '6', 141.0, 'MH', '30gr', None, 'bottom', 'bolognese'),
 ('CAOM70A', 'Okan M', '7,00', 385.0, '7', 142.0, 'MH', '30gr', None, 'bottom', 'bolognese'),
 ('CAOM80A', 'Okan M', '8,00', 390.0, '8', 143.5, 'MH', '30gr', None, 'bottom', 'bolognese'),
 ('CAOMH50A', 'Okan MH', '5,00', 245.0, '5', 142.0, 'MH', '30gr', None, 'bottom', 'bolognese'),
 ('CAOMH60A', 'Okan MH', '6,00', 313.0, '6', 141.0, 'MH', '30gr', None, 'bottom', 'bolognese'),
 ('CAOMH70A', 'Okan MH', '7,00', 394.0, '7', 144.0, 'MH', '30gr', None, 'bottom', 'bolognese'),
 ('CAOMH80A', 'Okan MH', '8,00', 420.0, '8', 142.0, 'MH', '30gr', None, 'bottom', 'bolognese'),
 ('CAOMH50', 'Okan MH Pole', '5,00', 245.0, '5', 142.0, 'MH', None, None, 'bottom', 'pole'),
 ('CAOMH60', 'Okan MH Pole', '6,00', 246.0, '6', 135.5, 'MH', None, None, 'bottom', 'pole'),
 ('CAOMH70', 'Okan MH Pole', '7,00', 394.0, '7', 144.0, 'MH', None, None, 'bottom', 'pole'),
 ('CAOMH80', 'Okan MH Pole', '8,00', 420.0, '8', 142.0, 'MH', None, None, 'bottom', 'pole'),
 ('CASO60', 'Neox Sora', '6,00', 242.0, '6', 140.0, 'L', '3-15gr', None, 'bottom', 'bolognese'),
 ('CASO70', 'Neox Sora', '7,00', 315.0, '7', 140.0, 'L', '3-15gr', None, 'bottom', 'bolognese'),
 ('CASO80', 'Neox Sora', '8,00', 460.0, '6', 149.0, 'L', '3-15gr', None, 'bottom', 'bolognese'),
 ('CAHE60A', 'Hercules Power', '6,00', 402.0, '6', 144.0, None, '40-100gr', None, 'bottom', 'bolognese'),
 ('CAHR70', 'HRD Brave', '7,00', 550.0, '7', 133.0, 'H', '40-100gr', None, 'bottom', 'bolognese'),
 ('CAHR80', 'HRD Brave', '8,00', 745.0, '7', 133.0, 'H', '40-100gr', None, 'bottom', 'bolognese'),
 ('CASP40A', 'Spirit', '4,00', 245.0, '4', 141.0, 'HH · power up 6 kg', '50-100gr', None, 'bottom', 'bolognese'),
 ('CASP50A', 'Spirit', '5,00', 370.0, '5', 148.0, 'HH · power up 6 kg', '50-100gr', None, 'bottom', 'bolognese'),
 ('CASP60A', 'Spirit', '6,00', 490.0, '6', 151.0, 'HH · power up 6 kg', '50-100gr', None, 'bottom', 'bolognese'),
 ('CASP70A', 'Spirit', '7,00', 600.0, '7', 154.0, 'HH · power up 6 kg', '50-100gr', None, 'bottom', 'bolognese'),
 ('CAMI40A', 'Millenium', '4,00', 142.0, '4', 126.0, 'M', '10-30gr', None, 'bottom', 'bolognese'),
 ('CAMI60A', 'Millenium', '6,00', 276.0, '6', 129.0, 'M', '10-30gr', None, 'bottom', 'bolognese'),
 ('CAMI80A', 'Millenium', '8,00', 520.0, '8', 129.0, 'M', '10-30gr', None, 'bottom', 'bolognese'),
 ('CAMI50', 'Millenium Pole', '5,00', 205.0, None, None, 'M', None, None, 'bottom', 'pole'),
 ('CAMI60', 'Millenium Pole', '6,00', 278.0, None, None, 'M', None, None, 'bottom', 'pole'),
 ('CAMI90', 'Millenium Pole', '9,00', 653.0, None, None, 'M', None, None, 'bottom', 'pole'),
 ('CAST40A', 'Stein Bolo', '4,00', 284.0, '4', 142.0, 'M · power up 8 kg', '20-80gr', None, 'bottom', 'bolognese'),
 ('CAST50A', 'Stein Bolo', '5,00', 436.0, '5', 143.0, 'M · power up 8 kg', '20-80gr', None, 'bottom', 'bolognese'),
 ('CAST60A', 'Stein Bolo', '6,00', 625.0, '5', 145.0, 'M · power up 8 kg', '20-80gr', None, 'bottom', 'bolognese'),
 ('CAOB50', 'Neox Obidox Pro', '5,00', 415.0, None, 139.0, 'XH · extreme power 9 kg', None, None, 'bottom', 'bolognese'),
 ('CAOB60', 'Neox Obidox Pro', '6,00', 443.0, None, 132.0, 'XH · extreme power 9 kg', None, None, 'bottom', 'bolognese'),
 ('CAOB70', 'Neox Obidox Pro', '7,00', 570.0, None, 145.0, 'XH · extreme power 9 kg', None, None, 'bottom', 'bolognese'),
 ('CASM40A', 'Smaya Bolo', '4,00', 145.0, '4', 120.0, 'M', '10-30gr', None, 'bottom', 'bolognese'),
 ('CASM50A', 'Smaya Bolo', '5,00', 235.0, '5', 130.0, 'M', '10-30gr', None, 'bottom', 'bolognese'),
 ('CASM60A', 'Smaya Bolo', '6,00', 313.0, '6', 132.0, 'M', '10-30gr', None, 'bottom', 'bolognese'),
 ('CASM50', 'Smaya Pole', '5,00', 227.0, '5', 130.0, 'M', '10-30gr', None, 'bottom', 'pole'),
 ('CASM60', 'Smaya Pole', '6,00', 313.0, '6', 132.0, 'M', '10-30gr', None, 'bottom', 'pole'),
 ('CASM70', 'Smaya Pole', '7,00', 414.0, '7', 132.0, 'M', '10-30gr', None, 'bottom', 'pole'),
 ('CASM80', 'Smaya Pole', '8,00', 570.0, '8', 132.0, 'M', '10-30gr', None, 'bottom', 'pole'),
 ('CAVG50', 'Neox Vigor Power Pole', '5,00', 377.0, None, 139.0, 'HH', None, None, 'bottom', 'pole'),
 ('CAVG60', 'Neox Vigor Power Pole', '6,00', 557.0, None, 140.0, 'HH', None, None, 'bottom', 'pole'),
 ('CAVI40', 'Neox Vigor', '4,00', 261.0, None, 138.5, 'HH · power up 8 kg', '20-120gr', None, 'bottom', 'bolognese'),
 ('CAVI50', 'Neox Vigor', '5,00', 377.0, None, 139.0, 'HH · power up 8 kg', '20-120gr', None, 'bottom', 'bolognese'),
 ('CAVI60', 'Neox Vigor', '6,00', 557.0, '6', 140.0, 'HH · power up 8 kg', '20-120gr', None, 'bottom', 'bolognese'),
 ('CAZA60A', 'Neox Zak', '6,00', 215.0, '6', 140.0, 'L', '5-10gr', None, 'bottom', 'bolognese'),
 ('CAZA70A', 'Neox Zak', '7,00', 285.0, '7', 140.0, 'L', '5-10gr', None, 'bottom', 'bolognese'),
 ('CAZA80A', 'Neox Zak', '8,00', 380.0, '8', 140.0, 'L', '5-10gr', None, 'bottom', 'bolognese'),
 ('CAZA50', 'Neox Zak Pole', '5,00', 200.0, '5', 142.0, 'L', None, None, 'bottom', 'pole'),
 ('CAZA60', 'Neox Zak Pole', '6,00', 215.0, '6', 140.0, 'L', None, None, 'bottom', 'pole'),
 ('CAZA90', 'Neox Zak Pole', '9,00', 450.0, '9', 145.0, 'L', None, None, 'bottom', 'pole'),
 ('CAZA97', 'Neox Zak Pole', '10,00', 498.0, '10', 145.0, 'L', None, None, 'bottom', 'pole'),
 # carpfishing + ISO (σελ. 124)
 ('CACF36', 'Unica Carpfishing World', '3,60', 456.0, '2', 187.0, '3,5 lb', None, None, 'bottom', 'carp fishing'),
 ('CAOY42', 'Oyshi', '4,20', 220.0, '5', 98.0, '3,0 H', None, None, 'bottom', 'ISO'),
 ('CAOY45', 'Oyshi', '4,50', 238.0, '5', 105.0, '3,0 H', None, None, 'bottom', 'ISO'),
 ('CAOY50', 'Oyshi', '5,00', 277.0, '5', 115.0, '3,0 H', None, None, 'bottom', 'ISO'),
 ('CARD45', 'Rayden', '4,50', 217.0, '4', 122.0, '3,0 H', None, None, 'bottom', 'ISO'),
 ('CARD53', 'Rayden', '5,30', 283.0, '5', 105.0, '3,0 H', None, None, 'bottom', 'ISO'),
 # pole packs 13 m (σελ. 125)
 ('PXYU90', 'Neox 9MIL Pack', '13,00', 972.0, '9', 172.0, None, None, None, 'bottom', 'pole · pack with kits'),
 ('PXYU09C', 'Neox 9MIL Carp Pack', '13,00', 1070.0, '9', 172.0, None, None, None, 'bottom', 'pole · pack with kits'),
 ('PXYU02', 'YU-02 Pack', '13,00', 1023.0, '9', 177.0, None, None, None, 'bottom', 'pole · pack with kits'),
 ('CXTR01C', 'Trendy Carp', '13,00', 1174.0, '9', 177.0, None, None, None, 'bottom', 'pole · with mini extension'),
 # feeder (σελ. 126-131)
 ('CASR60', 'Saikou River 6.0', '3,60', 190.0, '2 + tip', 156.0, 'ML', '60gr', None, 'bottom', 'feeder · 4 tips'),
 ('CASR70', 'Saikou River 7.0', '3,60', 222.0, '2 + tip', 156.0, 'ML', '80gr', None, 'bottom', 'feeder · 4 tips'),
 ('CASR80', 'Saikou River 8.0', '3,90', 241.0, '2 + tip', 171.0, 'ML', '90gr', None, 'bottom', 'feeder · 4 tips'),
 ('CASR90', 'Saikou River 9.0', '3,90', 253.0, '2 + tip', 173.0, 'ML', '120gr', None, 'bottom', 'feeder · 4 tips'),
 ('CASS50', 'Saikou Spark 5.0', '2,75', 134.0, '2 + tip', 114.0, 'ML', '40gr', None, 'bottom', 'feeder · 3 tips'),
 ('CASS60', 'Saikou Spark 6.0', '3,00', 138.0, '2 + tip', 129.0, 'ML', '40gr', None, 'bottom', 'feeder · 3 tips'),
 ('CASS70', 'Saikou Spark 7.0', '3,30', 163.0, '2 + tip', 150.0, 'ML', '50gr', None, 'bottom', 'feeder · 3 tips'),
 ('CASFL30', 'Saikou F Light 3.0', '3,00', 146.0, '2', 156.0, 'L', '30gr', None, 'bottom', 'feeder · 3 tips'),
 ('CASFL40', 'Saikou F Light 4.0', '3,35', 161.0, '2', 173.0, 'L', '40gr', None, 'bottom', 'feeder · 3 tips'),
 ('CASFL50', 'Saikou F Light 5.0', '3,65', None, '2', None, 'L', '50gr', None, 'bottom', 'feeder · 3 tips'),
 ('CASF150', 'Saikou F1 5.0', '3,40', 189.0, '2', 176.0, 'ML', '15-40gr', None, 'bottom', 'feeder · 3 tips'),
 ('CASF170', 'Saikou F1 7.0', '3,60', 220.0, '3 + 3 tips', 137.0, 'ML', '30-80gr', None, 'bottom', 'feeder · 2 tips'),
 ('CASFP80', 'Saikou F Power 8.0', '3,97', 285.0, '3', 140.0, 'XH', '140gr', None, 'bottom', 'feeder · 2 tips'),
]

SURF = {'Saikou Telesurf', 'Smaya Telesurf', 'Rocha Power', 'Marmara', 'Atalaia Flot'}
def g(x): return ('%g' % x).replace('.', ',')
def rows():
    out = []
    for ref, ser, L, w, sec, cl, act, cw, line, tech, kind in R:
        Ls = L if '-' in L else ('%.2f' % float(L.replace(',', '.'))).replace('.', ',')
        name = ser + ' ' + Ls + ' m'
        if isinstance(cl, str):
            m = re.match(r'(\d+(?:,\d+)?)\s*(mt|m|cm)', cl); cl = float(m.group(1).replace(',', '.')) * (100 if m.group(2) != 'cm' else 1) if m else None
        lw = pe = None; cws = None
        if cw:
            c = cw.replace('GR', 'gr').replace(' gr', 'gr')
            m = re.match(r'^(\d+(?:,\d+)?)-(\d+(?:,\d+)?)gr', c)
            if m: lw = [float(m.group(1).replace(',', '.')), float(m.group(2).replace(',', '.'))]
            c = re.sub(r'(\d)gr', r'\1 g', c); c = re.sub(r'(\d)\s*(?:lb|Lb|LB)-', r'\1-', c); c = re.sub(r'(\d)\s*(?:lb|Lb|LB)', r'\1 lb', c).replace('lb-', '-')
            cws = c if re.match(r'^EGI', c) else ('CW ' + c if re.match(r'^\d', c) and ' lb' not in c else c)
        if line:
            m = re.match(r'PE(\d+(?:,\d+)?)-PE(\d+(?:,\d+)?)', line)
            if m: pe = [float(m.group(1).replace(',', '.')), float(m.group(2).replace(',', '.'))]
            line = line.replace('-PE', '-')
        secs = sec.replace('TIPS', 'tips').replace('TIP', 'tips').replace('Handle', 'handle').replace(' + ', '+').replace('+', ' + ') if sec else None
        parts = [Ls + ' m', cws, (g(w) + ' g') if w else None, act, line, (secs if ('tip' in secs or 'handle' in secs) else '1 section' if secs == '1' else secs + ' sections') if secs else None,
                 ('closed %s cm' % g(cl)) if cl else None,
                 kind, 'ref. ' + ref]
        dd = {'model': 'Yuki ' + name, 'spec': ' · '.join(p for p in parts if p), 'tech': tech}
        if lw: dd['lw'] = lw
        if pe: dd['pe'] = pe
        out.append(['rod', 'Yuki', name, {k: dd[k] for k in ('model', 'spec', 'lw', 'pe', 'tech') if k in dd}])
    n = [r[2] for r in out]
    dup = {x for x in n if n.count(x) > 1}
    for r in out:  # ίδιο μήκος στην ίδια σειρά → ref στο όνομα
        if r[2] in dup: r[2] = r[2] + ' ' + re.search(r'ref\. (\S+)', r[3]['spec']).group(1); r[3]['model'] = 'Yuki ' + r[2]
    n = [r[2] for r in out]; assert len(n) == len(set(n))
    refs = [x[0] for x in R]  # μοναδικά μέσα στο αρχείο; assert len(refs) == len(set(refs)), [x for x in refs if refs.count(x) > 1]
    return out

if __name__ == '__main__':
    o = rows(); json.dump(o, open(sys.argv[1], 'w'), ensure_ascii=False, indent=0)
    for r in o: print(r[2], '|', r[3]['spec'], '|', r[3]['tech'], r[3].get('lw'), r[3].get('pe'))
    print(len(o), 'rods')
