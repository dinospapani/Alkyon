#!/usr/bin/env bash
# Alkyon · m-deploy-gate: όλη η πύλη του edge-deploy. Τρέχει στο job «gate» (χωρίς κλειδιά) και ΞΑΝΑ στο job «deploy» πριν από το κλειδί,
# ώστε ένα «re-run» μέρες μετά να μην περνά με παλιά απάντηση. Οι τιμές του χρήστη έρχονται ΜΟΝΟ ως μεταβλητές περιβάλλοντος.
# Πολιτική = η ΣΗΜΕΡΙΝΗ του main: το «re-run» ξανατρέχει τον παλιό κώδικα του workflow (παλιά πύλη, παλιά λίστα blocked), γι' αυτό δεν επιτρέπεται.
# Είσοδος: INPUT_SHA, TARGET, ROLLBACK, DRY_RUN, DB_STATE (μόνο σε επιστροφή) · φάκελοι: ops (ο κώδικας του workflow), src (το SHA που θα ανέβει, φτιάχνεται εδώ)
set -euo pipefail
die() { echo "::error::Κανένα deploy: $1"; exit 1; }
OPS="$GITHUB_WORKSPACE/ops"; SRC="$GITHUB_WORKSPACE/src"
case "$DRY_RUN" in true|false) ;; *) die "λάθος DRY_RUN";; esac
case "$ROLLBACK" in true|false) ;; *) die "λάθος ROLLBACK";; esac
case "$TARGET" in quick-processor|watch|vf-collect) FNS=("$TARGET");; both) FNS=(quick-processor watch);; *) die "άγνωστη function";; esac
# 1. Πραγματικό deploy μόνο από το main. Δοκιμή (dry-run) επιτρέπεται από κλάδο, αλλά δεν φτάνει ποτέ στο job με το κλειδί.
if [ "$DRY_RUN" = false ] && [ "$GITHUB_REF" != refs/heads/main ]; then die "το workflow τρέχει μόνο από το main (τώρα: $GITHUB_REF)"; fi
if [ "$DRY_RUN" = false ]; then
  [ "${GITHUB_RUN_ATTEMPT:-}" = 1 ] || die "το «Re-run» δεν επιτρέπεται, τρέχει παλιά πολιτική. Κάνε νέο «Run workflow» από το main"
  # και ένα deploy που περίμενε στην ουρά, αν στο μεταξύ άλλαξε η πύλη ή η λίστα στο main
  git -C "$OPS" fetch -q --no-tags origin +refs/heads/main:refs/remotes/origin/main || die "δεν διαβάστηκε το τωρινό main"
  git -C "$OPS" diff --quiet "$GITHUB_SHA" origin/main -- .github/workflows/edge-deploy.yml tools/ci_gate.py ':(glob)tools/edge*' || die "η πολιτική του deploy άλλαξε στο main μετά από αυτό το run. Κάνε νέο «Run workflow»"
fi
# 2. SHA: μορφή ΠΡΙΝ από κάθε χρήση, και στο main (στη δοκιμή: στον κλάδο του workflow)
if [ "$DRY_RUN" = true ]; then BASE="$GITHUB_SHA"; else BASE=$(git -C "$OPS" rev-parse origin/main); fi
S="${INPUT_SHA:-$BASE}"
[[ "$S" =~ ^[0-9a-f]{40}$ ]] || die "χρειάζεται πλήρες SHA (40 χαρακτήρες)"
git -C "$OPS" merge-base --is-ancestor "$S" "$BASE" || die "το $S δεν είναι στο main"
echo "SHA: $S · functions: ${FNS[*]} · επιστροφή: $ROLLBACK · δοκιμή: $DRY_RUN"
# 3. Το κλειδί μένει σε environment που δέχεται μόνο main
if ! python3 -I "$OPS/tools/edge_guard.py" env --repo "$GITHUB_REPOSITORY"; then
  [ "$DRY_RUN" = true ] || exit 1
  echo "::notice::δοκιμή: το πραγματικό deploy θα σταματούσε εδώ ώσπου να φτιαχτεί το environment"
fi
# 4. Τα αρχεία του server ταιριάζουν με τις πηγές, και το αποτύπωμα του καθενός
git -C "$OPS" worktree add -q --detach "$SRC" "$S"
( cd "$SRC" && python3 build_edge.py --check )
B=(); for f in "${FNS[@]}"; do b=$(bash "$OPS/tools/edge_release.sh" build "$f"); B+=(--build "$f=$b"); done
# 5. Πλήρες πράσινο CI στο ίδιο SHA, ή (επιστροφή) απόδειξη ότι αυτή η έκδοση είχε ήδη ανέβει σωστά
if [ "$ROLLBACK" = true ]; then python3 -I "$OPS/tools/edge_guard.py" rollback --repo "$GITHUB_REPOSITORY" --sha "$S" "${B[@]}"
  python3 -I "$OPS/tools/edge_db.py" --ops "$OPS" --src "$SRC" --base "$BASE" "${B[@]}"   # και ρητή επιβεβαίωση για τη σημερινή βάση (DB_STATE)
else python3 -I "$OPS/tools/ci_gate.py" --repo "$GITHUB_REPOSITORY" --sha "$S"; fi
echo "sha=$S" >> "$GITHUB_OUTPUT"
echo "✅ Η πύλη πέρασε για $S"
