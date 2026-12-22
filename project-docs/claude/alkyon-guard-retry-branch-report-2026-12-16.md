# Alkyon · `guard-retry` · ψεύτικο email «ο έλεγχος ασφαλείας ΔΕΝ τρέχει» (16/12/2026 21:20)
Dinos 21:24 «Ναι φτιαξε». Branch `guard-retry` από main `d945791` (1.14.302), commit `dd7b6710fdf4cea12b11e0e4a6cb4e1858f0a299`. **Ούτε merge ούτε deploy.**

## Αιτία (logs Supabase)
- Ο έλεγχος ασφαλείας έτρεχε κανονικά: pg_cron κάθε 5′, quick-processor 200, heartbeat γράφτηκε 19:20:06 UTC.
- 19:20:39–45 UTC το Storage έδωσε **429** σε 4 αιτήματα (heartbeat.json GET από τον Worker και από τη watch, guard.json GET/POST). Είναι οι μόνες 429 από 17:00 UTC. Η κίνηση ήταν 6–9 αιτήματα/λεπτό, άρα πιθανότατα στιγμιαίο πρόβλημα του Supabase (ΥΠΟΘΕΣΗ).
- Ο `alkyon-guard` είχε `read=false ⇒ stale ⇒ email αμέσως`.

## Αλλαγή
- `worker.js` `retry()`: σε 429/5xx/σφάλμα δικτύου, έως 3 προσπάθειες με 20″ αναμονή, για heartbeat.json και guard.json (ανάγνωση και εγγραφή). Timeout 15″ ανά αίτημα.
- `guard-core.mjs`: «δεν διαβάζεται» ≠ «παλιό». Νέο κλειδί `read`, που ειδοποιεί μόνο στον **2ο συνεχόμενο κύκλο** (`READ_FAILS=2`) με δικό του μήνυμα («ο φύλακας δεν μπορεί να διαβάσει το heartbeat… ο έλεγχος μπορεί να τρέχει κανονικά»). Όσο δεν διαβάζεται, ο συναγερμός `server` ούτε ανοίγει ούτε κλείνει. Το «παλιό > 15′» και το «heartbeat λείπει (404)» ειδοποιούν **αμέσως**, όπως πριν.
- Αν δεν διαβάζεται ούτε το guard.json: ειδοποίηση στον ίδιο κύκλο, χωρίς εγγραφή guard.json και χωρίς «ξανά εντάξει». Επανάληψη όχι πριν από 6 ώρες, με μνήμη του Worker (best effort).
- `/guard/status`: δείχνει και το `read`.
- `guard-deploy.yml`: `timeout-minutes` από 10 σε 16. Το `sleep 600` μαζί με το deploy δεν χωρούσε στα 10′.

## Tests
`guard.test.mjs` 10/10: 6 νέα (σενάριο 21:20, 2 κύκλοι, retry, χωρίς guard.json). **Δηλωμένη αλλαγή:** το παλιό test «δεν διαβάζεται → ειδοποίηση αμέσως» τώρα περιμένει τον 2ο κύκλο και το κλειδί `read`. Όλα τα unit: 993/993.

## Για να ισχύσει (με εντολή Dinos)
merge στο main → GitHub › Actions › «Alkyon guard Worker (Cloudflare)» › Run workflow → έλεγχος `alkyonfishing.com/guard/status`.
