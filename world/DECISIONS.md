# Agreed decisions (round 1, 15/12/2026) — binding for round 2

Source docs in this folder: region files (east-med, west-med, north-europe, north-america, asia-pacific), DRAFT-merged.md, review-fisher.md, review-ux.md, review-data.md (schema §1, canonical list §2.4, law checks §3). Current app lists: /home/claude/rev/app-current.md.

1. Region pack per country (+ sub-region where law differs), schema = review-data.md §1 (registry + packs with `extends` + rules with source/verified/checked). Fallback = today's lists. New country = data only.
2. Stored values never change meaning. Local names = labels only (synonyms). Different meaning → preset or new key, never relabel.
3. New techniques use neutral keys `t.*` (canonical 28 in review-data.md §2.4). Rigs/lures/delivery methods are NOT techniques: they go to rigs, lure kinds, or field `deploy` (cast|drone|kite|kontiki|balloon|baitboat). Presets combine existing values.
4. Fishing types: + `river` (not CY), + `ice` (seasonal, northern packs only). Kayak = platform row "From: Shore/Boat/Kayak/Float tube", not a type.
5. No dead/live toggle: Bait tab = dead, Live bait tab = live; same species tile may exist in both.
6. Banned items are not deleted: "More → Not allowed here" with reason+source; Live-bait tab greyed with reason where banned.
7. UX: pack order for new users only; max 5 cards + "More", max 6 styles per card. English labels never contain Greek words; local name in a small second line.
8. Law: unverified (no official text read) → warn only, never hide. Laws never block saving a catch. `fate` field: kept / released / returned-undersize / returned-protected.
9. Freeze 31/12/2026. Phases 0–2 before, 3–4 after.
10. GR/CY first screens stay as today except: shore order Bottom/surf → Apiko/float → Casting → Octopus; CY boat Octopus above Casting.
