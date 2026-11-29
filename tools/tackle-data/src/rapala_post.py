import json, re, sys
src, outdir = sys.argv[1], sys.argv[2]
rows = json.load(open(src))
by = {}
for k, b, n, d in rows:
    if b == 'Williamson':
        continue  # curated file already covers Williamson
    if k in ('line', 'leader'):
        T = d['spec'].split(' · ')[0]
        m = re.match(r'^(.*)\s+(\d+(?:\.\d+)?)$', n)
        parts = d['spec'].split(' · ')
        if m:
            lb = m.group(2)
            n = f"{m.group(1)} {lb} lb"
            sp = [T, f"{lb} lb ({round(float(lb)*0.4536,1)} kg)"]
            if len(parts) > 2:
                try:
                    sp.append(f"{round(float(parts[2])*25.4,2)} mm")
                except ValueError:
                    pass
            d = {'model': f"{b} {n}", 'spec': ' · '.join(sp)}
    if k == 'hook' and d.get('sz'):
        d['sz'] = [re.sub(r'\s*-\s*[\d.]+\s*lb\.?$', '', s).strip() for s in d['sz']]
    if k == 'lure' and d.get('kind') == 'other' and re.search(r'mavrik|jerk|minnow|rap', n, re.I):
        d['kind'] = 'minnow'; d['spec'] = d['spec'].replace('lure ·', 'minnow / jerkbait ·', 1)
    by.setdefault(b, []).append([k, b, n, d])
for b, r in by.items():
    fn = re.sub(r'[^a-z0-9]+', '-', b.lower()).strip('-')
    json.dump(r, open(f"{outdir}/{fn}.json", 'w'), ensure_ascii=False, indent=0)
    print(fn, len(r))
