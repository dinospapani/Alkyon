# Alkyon 1.14.243 (with 1.14.242) — release (10–11/12/2026)

Order from Dinos (23:40): «Ναι ξεκινα με το merge και upload του 1.14.242 + 1.14.243».

- **main `de11e77`** (branch `rel243`): merge of `sect-ux3a` + `sect-ux3b`.
  - Branch CIs before the merge: 48609779007 ✅ (Part A) and 48644431865 ✅ (Part B).
- **Android:** run 48654086702 ✅ → play-aab `bb02b00`.
  - alkyon.aab 39,395,145 B, git SHA-1 `356f5429…`.
  - wear 4,435,184 B, git SHA-1 `ac7b7c65…`.
  - Both verified in the browser before upload.
- **Play Internal 1014243**: published 10/12 23:47 ✅.
- **Wear OS Internal 10142431**: published 23:49 ✅.
- Warning on both: the usual one about missing debug symbols (Κ1.13).
- **iOS:** run 48654092345 ✅ → **TestFlight 1014243.238** VALID. What to Test in Greek and English (no emoji) ✅. Dinos had to sign in to ASC again.
- **Main tests** 48654051375 ✅, after rerunning 2 shards where no test had failed:
  - Shard 0: `apt` could not install the browser packages, so 0 tests ran.
  - Shard 3: 317 OK and 0 FAIL, but the local server stopped responding and a step hung until its 900″ timeout.
- **Web:** deploy 48663955975 ✅ → alkyonfishing.com/version.js = **1.14.243**.
- **Watch server / Garmin:** no change (no watch file in the diff).

Contents: seabed section Part A (same depth everywhere, point weather, rocks/bands, time, icons) + Part B (new layout, aim arrow ≥3°, 3 sizes, time bar with Index, legend, wind/current arrows). Reports: `claude/alkyon-sect-ux3a-branch-report.md`, `claude/alkyon-sect-ux3b-branch-report.md`.

**Not done:** Closed-Alpha (needs an order); device tests (Κ2).

NOT VERIFIED ON REAL DEVICE.
