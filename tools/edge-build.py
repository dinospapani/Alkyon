#!/usr/bin/env python3
"""m-edge-ci (15/12/2026): αποτύπωμα ενός *-index.ts όπως το γράφει το build_edge.py.
Χρήση: python3 tools/edge-build.py quick-processor-index.ts  → τυπώνει το αποτύπωμα που ΠΡΕΠΕΙ να δώσει η function στο ?build.
Ελέγχει και ότι η γραμμή του αρχείου συμφωνεί με το περιεχόμενο (αλλιώς βγαίνει με 1)."""
import hashlib, re, sys
t = open(sys.argv[1], encoding="utf-8").read()
m = re.search(r"^globalThis\.__ALKYON_EDGE_BUILD = '([0-9a-f]{12})';\n", t, flags=re.M)
if not m:
    print("χωρίς αποτύπωμα"); sys.exit(1)
raw = t[:m.start()] + t[m.end():]
h = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:12]
if h != m.group(1):
    print("το αποτύπωμα δεν ταιριάζει με το περιεχόμενο", m.group(1), h); sys.exit(1)
print(h)
