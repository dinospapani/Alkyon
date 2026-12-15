#!/usr/bin/env python3
"""Alkyon: φτιάχνει το index.ts της Supabase Edge Function «quick-processor»
από τα forecast.js + safety-job.mjs του repo, ώστε η συνάρτηση να τρέχει ακριβώς τον ίδιο κώδικα με την εφαρμογή.
Χρήση: python3 build_edge.py  -> γράφει quick-processor-index.ts και watch-edge-index.ts
       python3 build_edge.py --check  -> δεν γράφει· βγαίνει με 1 αν κάποιο από τα δύο δεν ταιριάζει με τις πηγές (CI, P0.9)
Μετά: Supabase → Edge Functions → quick-processor / watch → Code → αντικατάσταση όλου του index.ts → Deploy.
1.14.83 (P0.5): και το watch-edge-index.ts = forecast.js + ελληνικά ονόματα ειδών (v4/data-el.js) + watch-index.ts σε ένα αρχείο,
ώστε η function «watch» να μην κατεβάζει κώδικα από το GitHub την ώρα που τρέχει."""
import re, sys, json

# 1.14.84 (P1.1): ο βαθμός είναι στον ενιαίο πυρήνα· μπαίνουν με αυτή τη σειρά πριν από το forecast.js, όπως στη σελίδα
sc = open("score-config.js", encoding="utf-8").read()
sc2 = open("score-config2.js", encoding="utf-8").read()  # score-gate (2026.12-2): ο νέος βαθμός, μαζί με τον παλιό
co = open("score-core.js", encoding="utf-8").read()
fc = open("forecast.js", encoding="utf-8").read()
SCORE = "// ---- score-config.js ----\n" + sc.rstrip() + "\n\n// ---- score-config2.js ----\n" + sc2.rstrip() + "\n\n// ---- score-core.js ----\n" + co.rstrip() + "\n\n"
sj = open("safety-job.mjs", encoding="utf-8").read()
# wx-proxy-srv (1.14.192): οι κλήσεις του server στο Open-Meteo μέσω του Worker «wx» (με μόνιμη εφεδρεία) — μπαίνει πρώτο σε κάθε function
OMR = open("om-route.js", encoding="utf-8").read().rstrip() + "\n"
OMR_BLOCK = "// ---- om-route.js ----\n" + OMR + "// ---- /om-route.js ----\n"

# safety-job: χωρίς τα κομμάτια του Node (import και εκτέλεση από τη γραμμή εντολών)
sj = re.sub(r"^import \{ pathToFileURL \} from 'node:url';\n", "", sj, flags=re.M)
sj = re.sub(r"^import '\./om-route\.js';[^\n]*\n", "", sj, flags=re.M)
cut = sj.find("if (import.meta.url === pathToFileURL(")
if cut < 0:
    raise SystemExit("safety-job.mjs: δεν βρέθηκε το τμήμα CLI")
sj = sj[:cut].rstrip() + "\n"

HANDLER = open("edge-handler.ts", encoding="utf-8").read().split("\n", 1)[1]

out = (
    "// @ts-nocheck\n"
    "// Alkyon cron: forecast push, ασφάλεια εξόδων (Telegram), πτώση πίεσης. Παράγεται από build_edge.py. Μην το επεξεργάζεσαι στο χέρι.\n"
    "import webpush from 'npm:web-push@3.6.7';\n\n"
    "globalThis.self = globalThis.self || globalThis;\n"
    + OMR_BLOCK + SCORE +
    "// ---- forecast.js ----\n" + fc.rstrip() + "\n\nconst PF = self.PF;\n\n"
    "// ---- safety-job.mjs ----\n" + sj + "\n// ---- handler ----\n" + HANDLER
)

# ---- watch ----
wi = open("watch-index.ts", encoding="utf-8").read()
el = open("v4/data-el.js", encoding="utf-8").read()
m = re.search(r"var M=(\{[\s\S]*?\}), G=", el)
if not m:
    raise SystemExit("v4/data-el.js: δεν βρέθηκε ο πίνακας M")
M = json.loads(m.group(1))
# watch-sync (1/12/2026): η αποστολή ειδοποιήσεων (FCM / APNs / web push) από τον quick-processor, ίδιος κώδικας, για την ειδοποίηση
# «η έξοδος ξεκίνησε/τελείωσε από το ρολόι». Το web-push φορτώνεται μόνο όταν χρειαστεί (το ρολόι δεν περιμένει την αποστολή).
H0 = open("edge-handler.ts", encoding="utf-8").read()
a = H0.find("let fcmTok = ''"); b = H0.find("function pushx(wp) {")
e = H0.find("\n}\n", b)
if a < 0 or b < 0 or e < 0:
    raise SystemExit("edge-handler.ts: δεν βρέθηκε το τμήμα των ειδοποιήσεων (fcmTok … pushx)")
PUSH = (H0[a:e + 3] +
    "const __wpLazy = { sendNotification: async (sub, payload, opts) => {\n"
    "  const V = (k) => (Deno.env.get(k) || '').trim().replace(/^[\"']|[\"']$/g, '').replace(/\\s+/g, '').replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');\n"
    "  if (!V('VAPID_PUBLIC') || !V('VAPID_PRIVATE')) { const e = new Error('VAPID secrets missing'); e.statusCode = 500; throw e; }\n"
    "  const wp = (await import('npm:web-push@3.6.7')).default; if (!globalThis.__wpSet) { wp.setVapidDetails('https://dinospapani.github.io/Alkyon/', V('VAPID_PUBLIC'), V('VAPID_PRIVATE')); globalThis.__wpSet = 1; }\n"
    "  return wp.sendNotification(sub, payload, opts); } };\n"
    "globalThis.__ALKYON_PUSH = pushx(__wpLazy);\n")
wout = (
    "// @ts-nocheck\n"
    "// Alkyon «watch» Edge Function. Παράγεται από build_edge.py (forecast.js + v4/data-el.js + watch-index.ts). Μην το επεξεργάζεσαι στο χέρι.\n"
    "globalThis.self = globalThis.self || globalThis;\n"
    + OMR_BLOCK + SCORE +
    "// ---- forecast.js ----\n" + fc.rstrip() + "\n\nglobalThis.__ALKYON_PF = self.PF;\n"
    "globalThis.__ALKYON_EL = " + json.dumps(M, ensure_ascii=False, sort_keys=True) + ";\n"
    "// ---- ειδοποιήσεις (από το edge-handler.ts) ----\n" + PUSH +
    "// ---- watch-index.ts ----\n" + re.sub(r"^// @ts-nocheck\n", "", wi)
)

# m-edge-ci (15/12/2026): αποτύπωμα κώδικα (12 χαρακτήρες sha256 του αρχείου ΧΩΡΙΣ αυτή τη γραμμή). Η function το δίνει στο ?build,
# το edge-deploy.yml το ξαναϋπολογίζει από το αρχείο του commit και συγκρίνει μετά το deploy (tools/edge-build.py).
import hashlib
STAMP = "globalThis.__ALKYON_EDGE_BUILD = '%s';\n"
def stamp(t):
    h = hashlib.sha256(t.encode("utf-8")).hexdigest()[:12]
    head, rest = t.split("\n", 1)
    return head + "\n" + (STAMP % h) + rest
out = stamp(out); wout = stamp(wout)
outs = {"quick-processor-index.ts": out, "watch-edge-index.ts": wout}
# wx-proxy-srv: και οι δύο functions που δεν παράγονται από εδώ (water-clarity, wind-grid) έχουν το ίδιο μπλοκ, αμέσως μετά το // @ts-nocheck
for f in ("water-clarity-index.ts", "wind-grid-index.ts"):
    t = open(f, encoding="utf-8").read()
    t = re.sub(r"// ---- om-route\.js ----\n[\s\S]*?// ---- /om-route\.js ----\n", "", t)
    t = t.replace("// @ts-nocheck\n", "// @ts-nocheck\n" + OMR_BLOCK, 1)
    outs[f] = t
if "--check" in sys.argv:
    import os
    bad = [f for f, t in outs.items() if not os.path.exists(f) or open(f, encoding="utf-8").read() != t]
    if bad:
        print("ΔΕΝ ταιριάζουν με τις πηγές (τρέξε python3 build_edge.py):", ", ".join(bad)); sys.exit(1)
    print("OK: τα αρχεία των Edge Functions ταιριάζουν με forecast.js / safety-job.mjs / watch-index.ts"); sys.exit(0)
for f, t in outs.items():
    open(f, "w", encoding="utf-8").write(t)
    print(f + ":", len(t), "bytes")
