# Alkyon 1.14.247 (newcatch-a2a + a2b): release to testers (11/12/2026, ~20:30 Cyprus time)

Dinos's orders: 19:09 «Ναι κάνε commit και μετά merge», then 20:08 «Ναι ανέβασε».

## Code
- `newcatch-a2b` commit `d63b85c`. CI 48833241589 passed.
- main `8c693ef`: merge `--no-ff` of a2b, which includes a2a (1.14.246).
- Main tests 48837846891 passed. Android and iOS build checks passed.
- Web: Cloudflare deploy 48842096792 passed. I did not open the live page from here.

## Android (run 48843995020, track=none) → play-aab `768ef1c`
- alkyon.aab: 39,678,639 B, git blob `e121d56d…`. Checked in the browser before upload.
- wear: 4,435,172 B, git blob `d1fc9c5e…`. Checked in the browser before upload.
- Note: raw.githubusercontent no longer exposes the Content-Range header to the page, so the size now comes from `git ls-tree -l`.

## Stores
- **Play Internal 1014247**: published. Only the usual warning (debug symbols).
- **Wear OS Internal 10142471**: published. Same warning.
- **TestFlight 1014247.244**: VALID (run 48843999819, upload=true).
  - What to Test written in Greek and English.
  - The internal group «Testers» has access to every build. No individual testers are attached, same as before.

## Unchanged
- Server, watch and Garmin: no change.
- Closed-Alpha: not touched (needs an explicit order).

## What to test on a phone (Κ2) — NOT VERIFIED ON REAL DEVICE
- New catch › Gear:
  - the 4–5 rows sit above the save buttons, with the Android nav bar showing;
  - bait form/state chips;
  - a trip bait showing «πιάστηκε σήμερα»;
  - jig head + «Δόλωμα στο τεχνητό» saved as one catch;
  - «＋ Πρόσθεσε δόλωμα»;
  - press and hold a lure for «Το έχασα», then undo;
  - an old catch opens and saves unchanged.

Content: `claude/alkyon-newcatch-a2a-branch-report.md`, `claude/alkyon-newcatch-a2b-branch-report.md`.
