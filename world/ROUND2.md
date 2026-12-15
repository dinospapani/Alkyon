# Round 2 brief: verify everything + write final packs

You are an INDEPENDENT VERIFIER. You did not write the round-1 files; check them, don't trust them.
Read first: DECISIONS.md, review-data.md §1 (schema), §2.4 (canonical new ids), §3 (law checks), review-fisher.md, review-ux.md, /home/claude/rev/app-current.md, and your region's round-1 file.

## Task A — Verify (write `verify-<region>.md`)
For EVERY legal claim in your region's round-1 file (and any you add):
- Find the **official text** (government gazette, ministry/agency page, EUR-Lex, FAOLEX full text). Read the actual article. Quote ≤15 words.
- Record: claim · status **VERIFIED / WRONG / UNVERIFIED** · exact reference (law + article) · URL · date checked (2026-12-15) · whether it is still in force (check amendments/expiry; 2026 editions).
- WRONG = official text says otherwise → give the correction.
- If the official site is unreachable, try FAOLEX, EUR-Lex, archived gazette, or another official mirror; otherwise UNVERIFIED.
For TECHNIQUES/CARD ORDER per country: confirm with **at least 2 independent local sources** (national angling federation, national angling magazine/sites in the local language, government fishing guides). Flag anything wrong, missing, or wrongly placed (technique vs rig vs lure vs deploy).
For LOCAL NAMES: confirm each label is a true synonym (same thing) in the local language. If not → preset or new key, never a label.

## Task B — Final packs (write `packs/<ID>.json`, one per country/sub-region)
- Follow the schema in review-data.md §1.2–1.3 exactly (valid JSON, no comments).
- Technique values: existing Greek strings from app-current.md (exact) or canonical `t.*` keys from review-data.md §2.4. If you truly need another new key, name it `t.<snake>` and list it in your verify file under "NEW KEYS REQUESTED" with el/en labels and why.
- Card ids: existing `vert, troll, cast, float, octo` (boat), `cast, surf, apiko, octo` (shore), `float, bottom, cast` (lake), `spear`; species cards `squid, flysq, cuttle` stay automatic. New cards (only where top-5 in that country): `chum` (Μαλάγρα & ζωντανό / Chum & live bait), `bass` (Black bass), `pred` (Αρπακτικά / Predators), `coarse` (Coarse), `fly` (Μύγα / Fly), `drift` (Δόλωμα στο ρεύμα / Bait in current), `ice` (Πάγος / Ice). Max 5 cards in order per type (rest go to "More"), max 6 techniques per card.
- Bait/rig/lure ids: existing ids from app-current.md or the canonical new ids in review-data.md §2.4. Same rule for anything new: list under NEW KEYS REQUESTED.
- `rules`: only from Task A. `verified:true` ONLY if you read the official text today. Every rule has source.url + ref + checked "2026-12-15".
- `labels.local`: local-language names (synonyms only).
- Validate every pack with `python3 -c "import json,sys;json.load(open(sys.argv[1]))" <file>`.

## Final reply (max 6 lines)
Counts: claims VERIFIED / WRONG / UNVERIFIED; packs written; the 3 most important corrections to round 1.
