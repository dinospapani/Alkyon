# Alkyon audit & roadmap (18/11/2026)

Πλήρες έγγραφο: https://claude.ai/artifact/XWQFqrfi4s2epC7Bwr68Fx

> **Ενημέρωση 25/11/2026 (Φάση A1):** όλα τα P0 παρακάτω είναι κλειστά στον κώδικα και στη βάση (επαληθεύτηκαν ένα-ένα). Από τα P1: ενιαίος AlkyonScore με config, αποθήκευση score στην έξοδο και unit tests υπάρχουν. Η βεβαιότητα υπολογίζεται αλλά δεν εμφανίζεται. Best Spots χωρίς τον πυρήνα και χωρίς βεβαιότητα. Το «Σήμερα» στο Home δεν έγινε (πήγε στη φάση B). Νέο εύρημα ασφάλειας: quick-processor χωρίς timeouts. Λεπτομέρειες: `claude/alkyon-a1-audit-2026-11-25.md`.

Ο Dinos έδωσε ένα μεγάλο product vision («Fishing Intelligence», 28 φάσεις) και ζήτησε πρώτα audit. Δεν αλλάχτηκε κώδικας.

## Ετυμηγορία
Τα περισσότερα features του vision υπάρχουν ήδη: explainHour, knowledge.js 22 είδη, personal.js με φρένα, Best Spots με λόγους, bigtrip Fishing Mode, voice, safety, sounder imports, ρολόγια, offline λήψη. Λείπει η αξιοπιστία από κάτω.

## P0 (Φάση 1 «Εμπιστοσύνη», προτεινόμενη 1.14.83)
- Sync pull `order=updated_at.asc&limit=10000`: θέλει incremental pull με σελίδες. Το `max_rows` δεν έχει ελεγχθεί. **[25/11: κλειστό, σελίδες]**
- Backup restore: καλεί `save()`, ξαναζωντανεύει σβησμένα και παρακάμπτει νεότερες αλλαγές. **[25/11: κλειστό στην 1.14.83· η 1.14.97 προσθέτει ότι δεν πειράζει την τρέχουσα έξοδο]**
- RLS:
  - `photos_friends_read` (friends.sql:84) χωρίς έλεγχο `priv`. **[25/11: κλειστό]**
  - `sea_reports` εκθέτει `user_id` + θέση. **[25/11: κλειστό]**
  - Η πολιτική SOS δίνει όλα τα ενεργά SOS σε όλους. **[25/11: κλειστό, 20 ν.μ.]**
  - Το `notified` αλλάζει από τον client. **[25/11: κλειστό, trigger]**
  - Το DDL του `records` λείπει από το repo. **[25/11: κλειστό]**
- `watch-index.ts:30`: `new Function` στο forecast.js από GitHub main. Οι κωδικοί ρολογιού δεν λήγουν. **[25/11: κλειστά και τα δύο]**
- `deploy-web.yml` δεν περιμένει tests. **[25/11: κλειστό]**
- Φάση 1β: native background GPS στο κινητό, safety cron εκτός GitHub Actions. **[25/11: pg_cron κάθε 5′· native GPS υπάρχει, 1.14.97 NOT VERIFIED ON REAL DEVICE]**

## P1
- Ένας μηχανισμός AlkyonScore (score + λόγοι + confidence). Βάρη σε config. **[25/11: υπάρχει]**
- Αποθήκευση score πριν την έξοδο + αποτέλεσμα, για αξιολόγηση. **[25/11: υπάρχει]**
- Unit tests. **[25/11: υπάρχουν, 177]**
- Κάρτα «Σήμερα» στο Home. **[25/11: όχι, φάση B]**
- `env {v, src}` στα ψάρια.
- «Γιατί έπιασα εδώ» / Trip Summary.
- Confidence στο Best Spots. **[25/11: όχι, φάση C]**
- Fishing Mode ως προεπιλογή.

## Αμφισβήτηση του vision
Όχι ML τώρα, community intelligence αργότερα, απλή πλοήγηση χωρίς ψευδο-ακριβή διόρθωση drift, tide χαμηλά στη Μεσόγειο.

## Εκκρεμεί από τον Dinos
- Άδεια ανάγνωσης βάσης και άδεια για το RLS migration. **[25/11: έγιναν]**
- SOS μόνο σε ακτίνα ~20 nm. **[25/11: εγκρίθηκε και ισχύει]**
- `pg_cron` ή Cloudflare Cron. **[25/11: pg_cron]**
- Νέα δήλωση FGS location στο Play για το κινητό.
