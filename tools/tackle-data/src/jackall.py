#!/usr/bin/env python3
"""Jackall (jackall.co.jp/saltwater, το ιαπωνικό site) → tools/tackle-data/jackall.json

Πηγή: tk-jackall.json από τον browser (όλες οι σελίδες προϊόντων θάλασσας, ακτή και σκάφος, με τους πίνακές τους).
Το όνομα κάθε γραμμής (π.χ. «BIGBACKER FALLTRICK 84») είναι το όνομα του κατασκευαστή. Τα ιαπωνικά ονόματα
μεταφέρονται στα λατινικά μόνο με τον πίνακα JP (ονόματα που η Jackall γράφει και στα λατινικά)· ό,τι μένει
ιαπωνικό δεν μπαίνει. Μπαίνουν: καλάμια, τεχνητά (μήκος, βάρος, τύπος), αγκίστρια, πετονιά PE.
Δεν μπαίνουν: τσάντες, κουτιά, ρούχα, ανταλλακτικά, έτοιμα αρματώματα, τιμές.
Χρήση: python3 jackall.py tk-jackall.json ../jackall.json
"""
import json, re, sys

BR = 'Jackall'
JP = [('TGビンビンスイッチ', 'TG BINBIN SWITCH'), ('鉛式ビンビンスイッチ', 'LEAD BINBIN SWITCH'), ('ビンビンスイッチ', 'BINBIN SWITCH'),
      ('TGビンビンテンヤ鯛夢遊動', 'TG BINBIN TENYA TAIMU FREE'), ('ビンビンテンヤ鯛夢遊動', 'BINBIN TENYA TAIMU FREE'),
      ('鉛式ビンビンテンヤ鯛夢', 'LEAD BINBIN TENYA TAIMU'), ('TGビンビンテンヤ鯛夢', 'TG BINBIN TENYA TAIMU'), ('ビンビンテンヤ鯛夢', 'BINBIN TENYA TAIMU'),
      ('鉛式ビンビン玉スライドヘッドNEO', 'LEAD BINBIN DAMA SLIDE HEAD NEO'), ('鉛式ビンビン玉スライド無双カスタム', 'LEAD BINBIN DAMA SLIDE MUSO CUSTOM'),
      ('鉛式ビンビン玉スライドヘッド', 'LEAD BINBIN DAMA SLIDE HEAD'), ('ビンビンPE', 'BINBIN PE'),
      ('TGバンブルズジグ', 'TG BAMBLUZ JIG'), ('バンブルズジグ', 'BAMBLUZ JIG'), ('アンチョビメタル', 'ANCHOVY METAL'), ('アンチョビミサイル', 'ANCHOVY MISSILE'),
      ('ターボノース', 'TURBO NORTH'), ('ラスパティーン', 'RASPATEEN'), ('フラッグトラップ', 'FLAG TRAP'), ('ブレード', ' BLADE'), ('リーフ', ' LEAF'),
      ('バンプ', ' BUMP'), ('タチウオ', ' TACHIUO '), ('ゲキダキスッテメタル', 'GEKIDAKI SUTTE METAL'), ('ゲキダキスッテ', 'GEKIDAKI SUTTE'),
      ('ゲキダキドロッパー', 'GEKIDAKI DROPPER'), ('ゲキダキ', 'GEKIDAKI'), ('ビッグバッカー', 'BIG BACKER '), ('フォージドベイト', 'FORGED BAIT'),
      ('ダウズジャーク', 'DOWZ JERK '), ('ブリーカー', 'BLEEKER '), ('チョップスナック', 'CHOP SNACK'), ('ジミーシュリンプ', 'JIMMY SHRIMP'),
      ('メロウリング', 'MELLOW RING'), ('タイドビート', 'TIDE BEAT'), ('ちびチヌ', 'CHIBI CHINU '), ('替鈎式アンチョビドラゴンテンヤ', 'ANCHOVY DRAGON TENYA (REPLACEABLE HOOK)'),
      ('アンチョビドラゴンテンヤ', 'ANCHOVY DRAGON TENYA'), ('ヘッド', ' HEAD'), ('color', ''), ('号', ' gou')]
JPC = re.compile(r'[぀-ヿ一-鿿！-｠]')
KIND = [(r'BINBIN SWITCH|BINBIN DAMA|TAI RUBBER|TENYA', 'tai'), (r'SUTTE|DROPPER|GEKIDAKI|EGI\b|SQUID', 'egi'),
        (r'E-?VIB|VIBRATION|\bVIB\b', 'vib'), (r'E-?BLADE|NEO BLADE|BLADE\b', 'vib'), (r'SLOW\b', 'slow'), (r'\bSLJ\b|BITEBEANS', 'micro'),
        (r'JIG(?!HEAD)|METAL|FLAG TRAP|RASPATEEN|MISSILE|BAMBLUZ', 'jig'), (r'JIGHEAD|JIG HEAD|\bHEAD\b', 'head'),
        (r'TOPPY|POPPER', 'popper'), (r'RISER ?BAIT|ANCHOPEED|FALLTRICK|PENCIL|DOWZ ONE', 'pencil'), (r'DOWZ JERK|JERK', 'jerk'),
        (r'HIEI|RAICO|MINNOW|DOWZ SWIMMER|\d+S?F\b', 'minnow')]
SKIP = r'仕掛|SET|SPARE|スペア|BAG|BOX|POUCH|POUCH|SHOES|WADER|CAP\b|HAT|SHIRT|STICKER|HANDLE|SPOOL|LEADER|KEEPER|SINKER|シンカー|NECKTIE|ネクタイ|SKIRT|MASK|リーダー|TAIL\b'


def clean(s):
    return re.sub(r'\s+', ' ', s or '').strip()


def nums(s):
    return [float(x) for x in re.findall(r'\d+(?:\.\d+)?', (s or '').replace(',', '.'))]


def g(x):
    return ('%g' % round(x, 2)).replace('.', ',')


def en(name):
    n = re.sub(r'【[^】]*】|\[[^\]]*\]|（[^）]*）|\([^)]*年[^)]*\)', ' ', name)
    for a, b in JP: n = n.replace(a, ' ' + b.strip() + ' ')
    n = re.sub(r'([A-Za-z])(\d+(?:\.\d+)?g)(?=[A-Za-z]|\b)', r'\1 \2', n)
    n = re.sub(r'(\d+g)([A-Za-z])', r'\1 \2', n)
    n = re.sub(r'\s+/\s*(?=\d)', ' ', n)
    n = re.sub(r'\s+', ' ', n).strip()
    if n.lower() in ('hook size', 'size', 'hook', 'name', 'weight', 'length'): return None
    return None if JPC.search(n) or not n else n


def length_m(s):
    m = re.search(r'(\d+(?:\.\d+)?)\s*m\b', s.replace('ｍ', 'm'))
    if m: return float(m.group(1))
    m = re.search(r'(\d+)\s*cm', s)
    if m: return float(m.group(1)) / 100
    m = re.match(r"\s*(\d+)\s*['’′]\s*(\d+(?:\.\d+)?)?", s)
    if m: return (int(m.group(1)) * 12 + float(m.group(2) or 0)) * 0.0254
    return None


def rng(s):
    s = clean(s).replace('〜', '-').replace('～', '-').replace('~', '-').replace('ＭＡＸ', 'MAX')
    v = nums(s)
    if not v: return None
    if re.search(r'max', s, re.I) or s.startswith('-'): return (0.0, v[-1])
    return (min(v[0], v[1]), max(v[0], v[1])) if len(v) >= 2 else (v[0], v[0])


def col(d, *pats):
    for k, v in d.items():
        for p in pats:
            if re.search(p, k, re.I): return v
    return ''


def rods(x, t):
    out = []
    hdr = [clean(h) for h in t[0]]
    link = x['link']
    tech = 'egi' if re.search(r'gekidaki|tr-shaft|tiprun|ika', link) else 'bottom' if re.search(r'binbin|taimu|madai|fugu|tachiuo|seitei|vc-tact|gsw', link) else \
        'jig' if re.search(r'bambluz|anchovy-driver|slj', link) else 'cast'
    for r in t[1:]:
        r = [clean(c) for c in r]
        if len(r) != len(hdr): continue
        d = dict(zip(hdr, r))
        code = re.sub(r'^(【[^】]*】|\d{4}NEW)\s*', '', d.get('Name', '')).strip()
        if not re.match(r'^[A-Za-z][A-Za-z0-9\-/+.]{3,}$', code): continue
        spec = []
        ln = length_m(col(d, r'^Length'))
        if ln: spec.append(g(round(ln, 2)) + ' m')
        w = nums(col(d, r'^W[e]?ight$'))
        if w: spec.append(g(w[0]) + ' g')
        o = {'model': BR + ' ' + code, 'spec': ''}
        lw = col(d, r'^Lure( Weight|\(g\))?$', r'^Lure Weight$')
        if lw and 'g' in lw and '号' not in lw and rng(lw): a, b = rng(lw); o['lw'] = [a, b]
        elif lw and '号' in lw: spec.append('sinker ' + lw.replace('号', ' gou'))
        pe = col(d, r'^Line', r'^PE$')
        m = re.search(r'PE[^0-9]*(\d+(?:\.\d+)?)(?:\s*[-〜～~]\s*#?(\d+(?:\.\d+)?))?', pe.replace('＃', '#'))
        if m:
            a = float(m.group(1)); b = float(m.group(2)) if m.group(2) else None
            o['pe'] = [0.0, a] if (b is None and re.search(r'MAX|~', pe, re.I)) else [a, b if b is not None else a]
        o['spec'] = ' · '.join(spec)
        o['tech'] = tech
        out.append(['rod', BR, code, o])
    return out


def items(x, t):
    out = []
    hdr = [clean(h) for h in t[0]]
    if hdr[:1] != ['Name']: return out
    for r in t[1:]:
        r = [clean(c) for c in r]
        if len(r) != len(hdr): continue
        d = dict(zip(hdr, r))
        nm = en(d['Name'])
        if not nm or re.search(SKIP, d['Name'] + ' ' + nm, re.I): continue
        U = nm.upper()
        if re.search(r'\bPE\b', U) and col(d, r'Line Size'):
            pe = nums(col(d, r'Line Size')); ln = nums(col(d, r'^Length'))
            if pe and ln:
                n2 = '%s %s %gm' % (nm, 'PE ' + g(pe[0]).replace(',', '.'), ln[0])
                out.append(['line', BR, n2, {'model': BR + ' ' + n2, 'spec': 'braided · 8 strands · PE %s · %g m' % (g(pe[0]), ln[0]), 'qty': ln[0]}])
            continue
        if 'フック' in d['Name'] or re.search(r'\bHOOK\b(?! ?\))', nm.replace('(REPLACEABLE HOOK)', ''), re.I):
            sz = col(d, r'^Hook', r'^Size$')
            n2 = (nm + (' ' + sz if sz and sz not in nm else '')).strip()
            out.append(['hook', BR, n2, {'model': BR + ' ' + n2, 'spec': 'assist hook' if 'ASSIST' in U else 'hook', **({'sz': [sz]} if sz else {})}])
            continue
        kind = next((k for p, k in KIND if re.search(p, U)), None)
        if not kind:
            if re.search(r'inch|"|″|”', col(d, r'^Length')) or re.search(r'\d(\.\d)?["″”]', nm): kind = 'soft'
            else: continue
        if kind == 'egi': nm = re.sub(r'(\d+(?:\.\d+)?) gou', r'#\1', nm)
        spec = []
        lt = col(d, r'^Length', r'^Size$')
        mm = re.search(r'(\d+(?:\.\d+)?)\s*mm', lt)
        inch = re.search(r'(\d+(?:\.\d+)?)\s*(?:inch|"|″|”)', lt)
        if mm: spec.append(g(float(mm.group(1))) + ' mm')
        elif inch: spec.append(g(round(float(inch.group(1)) * 25.4)) + ' mm')
        ty = col(d, r'^type$').lower()
        if 'sink' in ty: spec.append('sinking')
        elif 'slow float' in ty: spec.append('slow floating')
        elif 'float' in ty: spec.append('floating')
        wt = col(d, r'^weight$')
        o = {'model': BR + ' ' + nm, 'spec': ' · '.join(spec), 'kind': kind}
        wm = re.search(r'(\d+(?:\.\d+)?)\s*g\b', wt) or re.search(r'(\d+(?:\.\d+)?)\s*[gｇ]\)', wt)
        if wm: o['w'] = [float(wm.group(1))]
        elif re.search(r'oz', wt, re.I) and nums(wt): o['w'] = [round(nums(wt)[0] * 28.35, 1)]; o['spec'] += (' · ' if o['spec'] else '') + wt.lower().replace('クラス', 'class')
        out.append(['lure', BR, nm, o])
    return out


def main(src, dst):
    data = json.load(open(src, encoding='utf-8'))
    rows = []
    for x in data:
        for t in x.get('tables') or []:
            if not t or len(t) < 2: continue
            h = ' '.join(t[0])
            if re.search(r'継数|係数|PCS', h) and re.search(r'Length', h): rows += rods(x, t)
            else: rows += items(x, t)
    uniq, seen = [], set()
    for r in rows:
        k = r[0] + '|' + r[2].lower()
        if k in seen: continue
        seen.add(k); uniq.append(r)
    with open(dst, 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in uniq) + '\n]\n')
    from collections import Counter
    print(len(uniq), dict(Counter(r[0] for r in uniq)), dict(Counter(r[3].get('kind') for r in uniq if r[0] == 'lure')))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
