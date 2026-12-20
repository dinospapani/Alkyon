#!/usr/bin/env python3
"""m-wave-1b (20/12/2026): γράφει το αποτύπωμα build σε ένα αυτόνομο *-index.ts που ΔΕΝ το φτιάχνει το build_edge.py (π.χ. vf-collect-index.ts).
Χρήση: python3 tools/edge-stamp.py vf-collect-index.ts   (μετά από κάθε αλλαγή στο αρχείο· ο έλεγχος γίνεται με το tools/edge-build.py)."""
import hashlib, re, sys
p = sys.argv[1]; t = open(p, encoding="utf-8").read()
m = re.search(r"^globalThis\.__ALKYON_EDGE_BUILD = '([0-9a-f]{12})';\n", t, flags=re.M)
if not m: print("χωρίς γραμμή αποτυπώματος"); sys.exit(1)
raw = t[:m.start()] + t[m.end():]
h = hashlib.sha256(raw.encode("utf-8")).hexdigest()[:12]
open(p, "w", encoding="utf-8").write(t[:m.start()] + "globalThis.__ALKYON_EDGE_BUILD = '%s';\n" % h + t[m.end():]); print(h)
