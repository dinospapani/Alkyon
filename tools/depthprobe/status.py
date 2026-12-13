#!/usr/bin/env python3
"""Alkyon · STATUS.md: σύνοψη βάθους ανά χώρα (Dinos 13/12 14:36 «που θα βλέπω συνοπτικά ποιες χώρες έγιναν»).
Γράφεται αυτόματα μετά από κάθε νυχτερινό SDB και κάθε φτιάξιμο πακέτων. Διαβάζει μόνο αρχεία του κλαδιού sdb-world."""
import json, glob, os, time

NAMES = {'cy': 'Κύπρος', 'gr': 'Ελλάδα', 'mt': 'Μάλτα', 'hr': 'Κροατία', 'it': 'Ιταλία', 'es': 'Ισπανία', 'tr': 'Τουρκία', 'fr': 'Γαλλία'}
REG = {'cy': 'Κύπρος', 'gr': 'Ελλάδα (+ τουρκικό Αιγαίο, νότια Αλβανία)', 'medw': 'Δυτική Μεσόγειος', 'medc': 'Κεντρική Μεσόγειος', 'mede': 'Ανατολική Μεσόγειος'}
LIVE = 'tools/depthprobe/live.json'  # χώρες/περιοχές που είναι ήδη μέσα στην εφαρμογή (γράφεται όταν ανέβουν στο Cloudflare)

def main():
    live = json.load(open(LIVE)) if os.path.exists(LIVE) else {}
    queue = [c['cc'] for c in json.load(open('tools/sdb/world/queue.json')).get('areas', [])] if os.path.exists('tools/sdb/world/queue.json') else []
    L = ['# Alkyon · Βάθος ανά χώρα', '', f"Ενημέρωση: {time.strftime('%d/%m/%Y %H:%M', time.gmtime())} UTC (αυτόματα)", '',
         '## Δικό μας SDB (ακρίβεια ~±1 m, μόνο καθαρά νερά 0–15 m)', '',
         '| χώρα | δοκιμάστηκαν | πέρασαν | δεν πέρασαν | σφάλμα | RMSE | στην εφαρμογή |', '|---|---|---|---|---|---|---|']
    seen = set()
    for f in sorted(glob.glob('tools/sdb/world/*/status.json')):
        s = json.load(open(f)); cc = s['cc']; seen.add(cc)
        rm = [c.get('rmse') for c in json.load(open(f'sdb/{cc}/index.json'))['cells']] if os.path.exists(f'sdb/{cc}/index.json') else []
        rm = [r for r in rm if r is not None]
        L.append(f"| {NAMES.get(cc, cc)} | {s['done']}/{s['total']} | {s['pass']} | {s['fail']} | {s['err']} | "
                 f"{(f'{min(rm):.1f}–{max(rm):.1f} m' if rm else '—')} | {'✅' if live.get(cc) else '—'} |")
    for f in sorted(glob.glob('sdb/*/index.json')):
        cc = f.split('/')[1]
        if cc in seen: continue
        cells = json.load(open(f))['cells']; rm = [c.get('rmse') for c in cells if c.get('rmse') is not None]
        L.append(f"| {NAMES.get(cc, cc)} | ολοκληρώθηκε | {len(cells)} | — | — | {(f'{min(rm):.1f}–{max(rm):.1f} m' if rm else '—')} | {'✅' if live.get(cc) else '—'} |")
        seen.add(cc)
    rest = [NAMES.get(c, c) for c in queue if c not in seen]
    if rest: L += ['', 'Σειρά για τις επόμενες νύχτες: ' + ' → '.join(rest)]
    L += ['', '## Copernicus παράκτιο (ακρίβεια ~±2–2.5 m στα 2–20 m)', '', '| περιοχή | τετράγωνα | στην εφαρμογή |', '|---|---|---|']
    if os.path.exists('depthpacks/index.json'):
        idx = json.load(open('depthpacks/index.json')); by = {}
        for t in idx['tiles']: by[t['region']] = by.get(t['region'], 0) + 1
        for rg, n in by.items(): L.append(f"| {REG.get(rg, rg)} | {n} | {'✅' if live.get('pack_' + rg) else '—'} |")
        L += ['', f"Πακέτα: {len(idx['tiles'])} τετράγωνα, {idx.get('bytes_png', 0) / 1e6:.1f} MB · φτιάχτηκαν {idx['made'][:16].replace('T', ' ')} UTC"]
    L += ['', '## Έλεγχοι ακρίβειας με λέιζερ NASA', '']
    for nm, f in [('Κύπρος (5 περιοχές)', 'tools/depthprobe/out/cy/report.md'), ('Ρόδος + Κρήτη (7 περιοχές)', 'tools/depthprobe/out/grcheck/report.md')]:
        L.append(f"- {nm}: {'✅ [αναφορά](' + f + ')' if os.path.exists(f) else '—'}")
    L += ['', '«Στην εφαρμογή ✅» = ανέβηκε στο Cloudflare και η εφαρμογή το χρησιμοποιεί.']
    open('STATUS.md', 'w').write('\n'.join(L) + '\n'); print('\n'.join(L))

if __name__ == '__main__':
    main()
