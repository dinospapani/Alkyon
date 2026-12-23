# Alkyon · m-dams-api: dam fullness from the WDD dashboard API (19/12/2026, branch `m-dams-api` edb5d28)

Dinos 22:51 «Ναι κάνε». **Merged 22:55 by this side chat (Dinos 22:54 «Οκ προχώρα»): main `a7d4a8b`** (only `dams_build.py`, `dams-sync.yml`; no other open branch touches them; no version/CI/deploy needed). Manual run 50538613096 ✅ → `dams_levels.json` on main = 2026-12-18, 21 dams, 37.4%, source dams.wdd.moa.gov.cy. Web deploy (Cloudflare) triggered automatically after it.

## Why
- Run 50527969355 (19/12 21:09) failed: `git push` rejected (main moved during the run).
- Bigger: since 11/12 the app shows stale data. The new gov.cy file `ΔΕΛΤΙΟ_ΝΕΡΟΥ_DASHBOARD_2026-14-ΔΕΚ-26.xlsx` is a weekly bulletin with only 6 large dams (and errors: sheet 2 says 27 July), so the parser correctly rejects it (< 8 dams).

## Change
- `dams_build.py`: first source = `https://dams.wdd.moa.gov.cy/api/latest` (official WDD dashboard, daily, 21 dams) + `api/historical/storage` (from 1988, ~15-day points) for «same day last year». Falls back to the gov.cy Excel flow if the API fails, is > 21 days old, has < 15 dams or a value > 115% of capacity. Same `dams_levels.json` shape and Greek names → no app change.
- `in24` = day-to-day change when consecutive days exist; `inSince`, `max`, `maxDate` = null (not used by the app).
- `lyPct` missing for Σολέα, Ταμασός, Κλήρου-Μαλούντα (no history in the API) → the app hides that row for them.
- `dams-sync.yml`: commit only if changed; `pull --rebase` + push, 5 tries.

## Test
- Local run: 2026-12-18, 21 dams, 112.309 / 300.058 = 37.4% (matches the dashboard). Κούρης last year 9.073 vs Excel 9.083.
- Fallback path checked (bad API URL → Excel flow).
- Do **not** run the workflow by hand on the branch: it pushes to main. Test after merge with workflow_dispatch on main.

## Notes
- API is the dashboard's own backend; no published terms found. Read 2×/day, attribution «Τμήμα Αναπτύξεως Υδάτων» stays in the app.
