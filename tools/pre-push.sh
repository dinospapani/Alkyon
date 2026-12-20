#!/usr/bin/env bash
# Alkyon · m-ci-speed-a (Dinos 19/12, σημείο 9): τοπικός έλεγχος ΠΡΙΝ από κάθε push.
# Τρέχει ό,τι τρέχει το job «fast» του CI (unit, packs, Edge Functions, και SQL αν υπάρχει Postgres)
# και τις ενότητες του tests/run.py που ταιριάζουν με το REGEX (ή, χωρίς REGEX, όσες βγάζει το tools/impact.py).
#   tools/pre-push.sh                      γρήγοροι έλεγχοι + οι ενότητες του χάρτη επηρεασμού για τις αλλαγές σου
#   tools/pre-push.sh 'ραντάρ|m-protect'   + αυτές οι ενότητες στον browser
#   tools/pre-push.sh --all                + όλο το run.py (όπως το CI, σε ένα κομμάτι — αργό)
set -euo pipefail
cd "$(dirname "$0")/.."
t0=$(date +%s)
echo "## unit"; u=$(node --test tests/unit/*.test.mjs 2>&1) && rc=0 || rc=$?; echo "$u" | grep -E '^# (pass|fail)'; if [ $rc -ne 0 ]; then echo "$u" | grep -E '^not ok' | head; echo "UNIT: αποτυχία"; exit 1; fi
echo "## packs"; python3 -I tools/region/validate.py >/dev/null && node tools/build-packs.mjs --check
echo "## edge"; python3 build_edge.py --check
if command -v psql >/dev/null 2>&1 || command -v pg_ctl >/dev/null 2>&1; then echo "## sql"; bash tests/sql/run.sh 2>&1 | tail -2; else echo "## sql: παραλείπεται (δεν υπάρχει Postgres εδώ — τρέχει στο CI)"; fi
R="${1:-}"
if [ -z "$R" ]; then   # m-ci-speed-c (σημείο 5): χωρίς REGEX → οι ενότητες από τον χάρτη επηρεασμού (tests/impact-map.json) για τις αλλαγές από το origin/main
  git fetch -q origin main 2>/dev/null || true
  imp=$(python3 tools/impact.py --base origin/main --regex); echo "$imp" | grep -v '^REGEX='
  R=$(echo "$imp" | sed -n 's/^REGEX=//p')
  [ -z "$R" ] && echo "## browser: ο χάρτης λέει ΠΛΗΡΕΣ CI (ή τίποτα για browser) — τοπικά μόνο τα γρήγορα· τρέξε «tools/pre-push.sh --all» αν θέλεις όλο"
fi
if [ "$R" = "--all" ]; then echo "## browser: όλο"; python3 tests/run.py | tail -4
elif [ -n "$R" ]; then set -- "$R" echo "## browser: $1"; python3 tests/shard.py --match "$1" --out /tmp/pre-push.json | grep -E 'FAIL|goto retry|ok, |^# shard' ; python3 -c "import json,sys;d=json.load(open('/tmp/pre-push.json'));print('ενότητες %d · %d ok · %d fail · goto retries %d'%(len(d['ids']),d['ok'],d['fail'],len(d.get('goto_retries',[]))));sys.exit(1 if d['fail'] else 0)"
fi
echo "pre-push OK σε $(( $(date +%s)-t0 ))″"
