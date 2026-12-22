# Alkyon 1.14.244 (fix-1211) — release (11/12/2026, early morning)

Agreement with Dinos (00:58): by morning, everything merged and uploaded to testers, "αλλά να είναι σωστά". Conditions:
- CI green;
- independent review done, with its serious findings fixed;
- images at his phone's size with the Android buttons;
- the new tests fail on the old code.

All four were met.

- **main `825c371`**: merge of `fix-1211` (`89cbf31`). Branch CI 48697650692 ✅.
- **Android:** run 48700746525 ✅ → play-aab `9762c13`.
  - alkyon.aab 39,398,999 B, SHA-1 `3ba3269c…`.
  - wear 4,435,181 B, SHA-1 `4dd6c49b…`.
  - Both verified in the browser before upload.
- **Play Internal 1014244**: 11/12 04:53 ✅.
- **Wear OS 10142441**: 04:55 ✅.
- Both had the usual warning about missing debug symbols.
- **TestFlight 1014244.240** VALID. What to Test in Greek and English ✅ (the ASC sign-in had not expired).
- **Main tests** 48700737139: first attempt failed only on the known random `pin-drag` toast (replaced by «Φορτώνω λιμάνια και ράμπες»). Rerunning that shard → ✅.
- **Web:** deploy 48706036559 ✅ → alkyonfishing.com = **1.14.244**.
- **Watch server / Garmin:** no change.

Contents: `claude/alkyon-fix-1211-branch-report.md` (13 findings, independent review, declared test changes).

**Not verified:** on a real device, and in particular that Capacitor provides `--safe-area-inset-bottom` on Dinos's Android. If it does not, the bottom of the sheet will still sit under the buttons. NOT VERIFIED ON REAL DEVICE.
