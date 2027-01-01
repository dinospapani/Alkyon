#!/usr/bin/env bash
# Alkyon · m-ci-speed-d (1/1/2027): τα πακέτα συστήματος που ζητά ο Chromium του Playwright, από cache όταν γίνεται.
# 1. Υπάρχουν ήδη όλα → τίποτα. 2. Υπάρχουν αποθηκευμένα .deb → dpkg. 3. Λείπει κάτι ακόμη → κανονικό install-deps (apt), όπως πριν.
# Τέλος: ο ίδιος ο Playwright επιβεβαιώνει ότι δεν λείπει κανένα. Αν λείπει, έξοδος 1 (CI κόκκινο), ποτέ σιωπηλά λιγότερα.
set -euo pipefail
DEBS="${PW_DEBS:-$HOME/.cache/pw-debs}"; APT="${PW_APT:-/var/cache/apt/archives}"
PW="${PW_CMD:-python -m playwright}"; SUDO="${PW_SUDO-sudo}"
ok() { local o; o=$($PW install-deps --dry-run chromium 2>&1) || true; grep -q 'All system dependencies are installed' <<<"$o"; }
done_() { echo "πακέτα Chromium: $1 · $(( $(date +%s) - T ))″"; exit 0; }
T=$(date +%s)
if ok; then done_ "υπήρχαν ήδη όλα"; fi
if compgen -G "$DEBS/*.deb" >/dev/null; then
  $SUDO dpkg -i "$DEBS"/*.deb >/dev/null || echo "::warning::τα αποθηκευμένα πακέτα δεν μπήκαν καθαρά, συνεχίζω με apt"
  if ok; then done_ "από cache ($(ls "$DEBS"/*.deb | wc -l))"; fi
fi
M=$(mktemp)
$PW install-deps chromium
if ! ok; then echo "::error::Λείπουν πακέτα του Chromium μετά την εγκατάσταση"; $PW install-deps --dry-run chromium || true; exit 1; fi
# μόνο όσα κατέβηκαν τώρα· ο φάκελος φτιάχνεται μόνο αν υπάρχουν, ώστε να μην αποθηκευτεί άδεια cache
mapfile -t N < <(find "$APT" -maxdepth 1 -name '*.deb' \( -newer "$M" -o -cnewer "$M" \) 2>/dev/null || true)
if [ "${#N[@]}" -gt 0 ]; then rm -rf "$DEBS"; mkdir -p "$DEBS"; cp "${N[@]}" "$DEBS"/; fi
done_ "από apt (${#N[@]} για cache)"
