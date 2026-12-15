#!/usr/bin/env python3
"""Check all region packs: JSON, ids known, limits, rule sources, unverified hides.
r-model (15/12/2026): from the agents' zip (world/validate.py), moved to tools/region/. Changes: packs from packs/region/,
canonical ids from tools/region/canonical-ids.md (extract of review-data.md §2.4), exit code 1 when there is any issue or unknown id (CI)."""
import json, glob, os, re, sys, collections

D = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(D, '..', '..'))
PACKS = os.path.join(ROOT, 'packs', 'region')
ex = json.load(open(os.path.join(D, 'existing-ids.json')))
TECH = set(ex['tech']); RIGS = set(ex['rigs']); BAITS = set(ex['baits']); KINDS = set(ex['kinds'])
NEWCARDS = {'chum', 'bass', 'pred', 'coarse', 'fly', 'drift', 'ice', 'spear', 'squid', 'flysq', 'cuttle'}
CARDS = set(c for v in ex['cards'].values() for c in v) | NEWCARDS

# canonical new ids from review-data.md §2.4
txt = open(os.path.join(D, 'canonical-ids.md'), encoding='utf-8').read()
sec = txt[txt.find('### 2.4'):txt.find('## 3.')]
NEWT = set(re.findall(r'\bt\.[a-z0-9_]+', sec))
NEWB = set(re.findall(r'\bb-[a-z0-9]+', sec))
NEWR = set(re.findall(r'\br-[a-z0-9]+', sec))
NEWK = {'fly', 'frog', 'chatter', 'swim', 'bassjig', 'buzz', 'umbrella', 'bucktail', 'flasher', 'sutte', 'bal', 'mormy'}

def rig_ok(r): return r in RIGS or r.lstrip('r-') in RIGS or ('r-' + r) in NEWR or r in NEWR
def flat(x):
    if isinstance(x, dict):
        for v in x.values(): yield from flat(v)
    elif isinstance(x, list):
        for v in x: yield from flat(v)
    elif isinstance(x, str): yield x

issues = collections.defaultdict(list); unknown = collections.Counter(); stats = collections.Counter()
packs = {}
for f in sorted(glob.glob(os.path.join(PACKS, '*.json'))):
    pid = os.path.basename(f)[:-5]
    try: p = json.load(open(f, encoding='utf-8'))
    except Exception as e: issues[pid].append(f'JSON: {e}'); continue
    packs[pid] = p
    if p.get('id') != pid: issues[pid].append(f"id {p.get('id')} != file name")
    for t, cl in (p.get('cards') or {}).items():
        if not isinstance(cl, list): continue
        if len(cl) > 5: issues[pid].append(f'{t}: {len(cl)} cards > 5')
        for c in cl:
            if c.get('card') not in CARDS: issues[pid].append(f"{t}: unknown card {c.get('card')}")
            if len(c.get('tech', [])) > 6: issues[pid].append(f"{t}/{c.get('card')}: {len(c['tech'])} tech > 6")
            for x in c.get('tech', []):
                if x not in TECH and x not in NEWT: unknown['tech:' + x] += 1
    b = p.get('bait') or {}
    for k, lst in b.items():
        for x in lst if isinstance(lst, list) else []:
            if x not in BAITS and x not in NEWB: unknown['bait:' + x] += 1
    for k, lst in (p.get('rigs') or {}).items():
        for x in lst if isinstance(lst, list) else []:
            if not rig_ok(x): unknown['rig:' + x] += 1
    for x in p.get('lures') or []:
        if x not in KINDS and x not in NEWK: unknown['lure:' + x] += 1
    for r in p.get('rules') or []:
        stats['rules'] += 1
        stats['verified' if r.get('verified') else 'unverified'] += 1
        if not (r.get('source') or {}).get('url'): issues[pid].append(f"rule {r.get('id')}: no source url")
        if r.get('action') in ('hide', 'forceRelease', 'mustKill') and not r.get('verified'):
            stats['unverified-hide(→warn by guard)'] += 1
        if not r.get('checked'): issues[pid].append(f"rule {r.get('id')}: no checked date")
    for e in p.get('extends') or []:
        if not os.path.exists(os.path.join(PACKS, e + '.json')): issues[pid].append(f'extends missing pack {e}')

# English labels must not contain Greek letters
for pid, p in packs.items():
    for v in flat((p.get('labels') or {}).get('en', {})):
        if re.search('[Ͱ-Ͽ]', v): issues[pid].append(f'EN label has Greek: {v}')

print(f'packs: {len(packs)}  rules: {stats["rules"]}  verified: {stats["verified"]}  unverified: {stats["unverified"]}  unverified hides: {stats["unverified-hide(→warn by guard)"]}')
print('\nISSUES:')
for k, v in issues.items():
    for i in v: print(f'  {k}: {i}')
print('\nUNKNOWN IDS (not in app, not canonical):')
for k, n in unknown.most_common(): print(f'  {k}  ×{n}')

sys.exit(1 if (any(issues.values()) or unknown) else 0)
