# Alkyon — Integration check: species spots + lure plans vs the existing app (2026-11-29)

Checked against `main` at 8c9b279 (1.14.105, stage 3+4 merged). Covers `claude/alkyon-species-spots-plan-2026-11-28.md`, `claude/alkyon-lure-colour-plan-2026-11-28.md` and `claude/alkyon-lure-colour-phases-2026-11-29.md`. Nothing was changed in the code; this is a read-only check.

## 1. Already exists: reuse, don't rebuild
- **Multi-target trips:** the start-trip form already stores `target` + `targets[]` (`v4/trip.js` 224/270/381) and contributions already send them (`v4/contrib.js`). The plan's "make target multi-select" is done; the lure suggestion uses `targets`.
- **Tackle:** lures are `records` of kind `tackle` (synced), with `color`, `kind`, `w`; catches link them via `tk` / `tkw`. `TACKLE_GUIDE` (`tackle-guide.js`) already gives kind + weight per species.
- **Trip notification with actions:** "🐟 Fish here" / "✕ Lost" (`v4/trip-extra.js`), web/PWA only (see risk 8).
- **Speed and position:** GPS track during trips; bottom-trolling model (`v4/troll.js`), depth corrections (`alkyon-dcorr`), voice (`v4/say.js`), voice log, photo AI.
- **Light inputs:** sun and moon position (`bitewx.js`, `forecast.js`, `score-core.js`), moonlight/cloud at each catch, chlorophyll/clarity (server `cond.chl` per day; client Kd490 for 0–2 days).
- **Learning:** `personal.js` species ← group blending, «Πότε τσιμπάνε» (cephalopods group), «Τι δουλεύει τώρα» (lure colour + weight, ≥3 fishermen).
- **Privacy:** friends get a whitelist of bite fields only (species, count, kg, length, date, time) in `sql/2026-11-28-stage2-friends.sql`; ML snapshot lives owner-only in `trip_snaps`.
- **Map:** stage 4 just added Best Spots place score/confidence/restrictions, depth interpretation and preset combinations. Species habitat zones and "for what?" extend these, not a new algorithm.

## 2. Rules the new work must keep
1. **AlkyonScore stays untouched.** Lure/colour suggestions and habitat zones are a separate layer; they never change the score, reasons, Best Spots score or alerts.
2. **Community learning lock:** personal findings are fine; community lure/species findings only after the 150 / 10 / 30 gate. The existing «Τι δουλεύει τώρα» stays as it is.
3. **ML locked:** no lure fields added to `trip_snaps` or the ML dataset without a separate decision.
4. **Night is not "no fishing"**, nets/longline/pots (`PASSIVE_RE`) stay out of lure learning, and «Έπιασα, αλλά δεν θα τα γράψω» stays out of per-hour statistics.
5. **Help texts** (`v4/help.js` What's new / How it works) and `notif-i18n.js` updated with every change, Greek and English.

## 3. Risks found, with the fix
1. **SPKB is used by the score.** `forecast.js` (line ~103) reads `window.SPKB` for target-species scoring, and SPKB also drives alerts, the guide, «Τώρα πιάνεται», community keys and contributions. **Adding the 100 Cyprus species to SPKB to lengthen the Depth band list could change scores and other features.** Fix: put the new depth ranges in a **separate table** (e.g. `SPDEPTH` keyed by Latin name) read only by `v4/seafloor.js`; SPKB unchanged.
2. **Editing a lure drops unknown fields.** `v4/tackle-view.js` (line ~255) rebuilds the record from the form fields. New fields (cloth, foil, back, belly, size, dive depth, buoyancy) would be lost when an **older app version** edits the lure, and also by the current code unless it is changed. Fix: the save starts from the existing record (keep unknown fields); keep the old free-text `color` filled too (backward compatible); after release, raise the minimum version in `app-version.json` if needed.
3. **Colour key change hits the server.** «Τι δουλεύει τώρα» and «What worked» group by the free-text `lc`. The new palette must map old texts to the new keys on the server (`quick-processor-index.ts`) so old and new data join; server deploy is a separate approval.
4. **New data in anonymous contributions needs consent.** Sending cloth/foil/size, layer, speed or hours-per-lure to contributions is new data. Phase 1 keeps all of it **personal**; contributions change only after Dinos approves the new consent text (same pattern as the ML snapshot).
5. **Where active-lure segments live:** store them inside the private trip record (`trips`), not a new shared kind. The friends RPC whitelist already excludes them; add a test that a friend does not see them.
6. **Two rods:** a bite needs a rod/lure reference. The quick "Fish" button (`quickRec`) asks "which?" only when two lures are active; one lure = filled automatically.
7. **Profiles:** spearfishing has no lures (hide everything); lake uses its own lure list (`tackleFor(prof)` already filters by water).
8. **Lock-screen actions on native apps:** the action buttons exist only in the web service worker. On Android/iOS the native shim (`native.js` → LocalNotifications) shows notifications **without actions**, and `AlkTripService` (Android) has none. "Fish" / "Changed → pink" on the lock screen needs native work (Android notification actions, iOS notification categories), meaning a new mobile build and store review.
9. **Watch apps:** "changed lure" needs `watch-index.ts` plus the Garmin, Apple Watch and Wear OS apps (Phase 3 as planned). Bites from the watch get the active lure automatically.
10. **Light at depth for past catches:** client Kd490 covers only 0–2 days. For stored catches use the server's per-day clarity (`cond.chl`) and store the computed value with the catch, so findings don't change later.
11. **Species "for what?" on Best Spots** must use the stage-4 Best Spots (place score, confidence, restrictions, shared simScore), not a second scoring path.
12. **Release scope:** stages 3–8 are already planned for the first public version. Adding lure Phase 1 adds scope; Dinos still has to decide before or after launch.

## 4. Order that keeps everything working
1. Depth band list via a separate `SPDEPTH` table (risk 1), with tests that score outputs are unchanged.
2. Tackle save preserves fields + new lure fields + palette mapping (risks 2, 3); tests for old ↔ new records.
3. Active lure in the trip record, "which?" with two rods, after-trip fix timeline (risks 5, 6); friend-does-not-see test.
4. Light at depth stored per catch (risk 10).
5. Suggestions (personal only), then native lock-screen actions in a mobile build (risk 8), then watch (risk 9).
6. Contributions/server changes only after the consent text and deploy approvals (risks 3, 4).

Each step: own branch → tests (full suite) → report → Dinos approves merge/deploy, as usual.
