#!/usr/bin/env bash
# Alkyon · m-deploy-gate: βήματα του deploy των Edge Functions, από τον φάκελο src (το SHA που ανεβαίνει). Χωρίς κλειδί εκτός από το «deploy».
#   build fn · prepare target · running target · deploy target · check target sha · record target sha αρχείο
set -euo pipefail
OPS="$GITHUB_WORKSPACE/ops"; SRC="$GITHUB_WORKSPACE/src"; cd "$SRC"
file() { case "$1" in quick-processor) echo quick-processor-index.ts;; watch) echo watch-edge-index.ts;; vf-collect) echo vf-collect-index.ts;; *) echo "::error::άγνωστη function" >&2; exit 1;; esac; }
fns() { case "$1" in both) echo quick-processor watch;; quick-processor|watch|vf-collect) echo "$1";; *) echo "::error::άγνωστη function" >&2; exit 1;; esac; }
build() { local f; f=$(file "$1"); python3 "$OPS/tools/edge-build.py" "$SRC/$f"; }
run() { curl -fsS -m 20 "$BASE_URL/$1?build=1" | python3 -c 'import sys,json; print((json.load(sys.stdin) or {}).get("build") or "")' 2>/dev/null || true; }
cmd="$1"; L=$(fns "$2")
case "$cmd" in
  build) build "$2";;
  prepare) for f in $L; do s=$(file "$f"); mkdir -p "supabase/functions/$f"; cp "$s" "supabase/functions/$f/index.ts"; echo "$f ← $s ($(wc -c < "$s") bytes, αποτύπωμα $(build "$f"))"; done;;
  running) for f in $L; do g=$(run "$f"); echo "$f τρέχει τώρα: ${g:-?} · θα ανέβαινε: $(build "$f")"; done;;
  deploy)
    [ -n "${SUPABASE_ACCESS_TOKEN:-}" ] || { echo "::error::Λείπει το secret EDGE_DEPLOY_TOKEN από το environment edge-prod"; exit 1; }
    for f in $L; do [ -s "supabase/functions/$f/index.ts" ] || { echo "::error::δεν ετοιμάστηκε: $f"; exit 1; }; npx --yes supabase@2 functions deploy "$f" --project-ref "$PROJECT" --no-verify-jwt --use-api; done;;
  check) ok=1; for f in $L; do w=$(build "$f"); g=''; for i in $(seq 1 18); do g=$(run "$f"); [ "$g" = "$w" ] && break; sleep "${EDGE_WAIT:-10}"; done
      if [ "$g" = "$w" ]; then echo "✅ $f τρέχει $w ($3)"; else echo "::error::$f: περίμενα $w, τρέχει '$g'"; ok=0; fi; done; [ $ok = 1 ];;
  record) J=''; for f in $L; do J="$J${J:+,}\"$f\":\"$(build "$f")\""; done
    [[ "$3" =~ ^[0-9a-f]{40}$ ]] || exit 1; printf '{"v":1,"sha":"%s","run":%d,"fns":{%s}}\n' "$3" "$GITHUB_RUN_ID" "$J" > "$4"; cat "$4";;
  *) echo "::error::άγνωστη εντολή"; exit 1;;
esac
