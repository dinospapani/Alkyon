# Alkyon nc249 1.14.249: branch report (11/12/2026)

Dinos 22:04 «Οκ» on the merged plan (round 1 + round 2). Branch `nc249`, on top of `forms-kb` 1.14.248 (`f938893`, CI 48863846966 ✅).

Not committed. No merge, deploy, build or upload. NOT VERIFIED ON REAL DEVICE.

## Done
1. **Spearfishing (bug):**
   - Switching to or from spearfishing clears method, lure, rig, bait and the rod set.
   - Gear is re-read for the new fishing type.
   - Sets with spear gear (gun, shaft, band…) show only in spearfishing; rod sets never do.
   - Without a set, the row says «Πρόσθεσε / Διάλεξε ψαροντούφεκο».
2. **When & where:** only «Done». The save bar is hidden while it is open, so longitude is no longer cut off.
3. **Bait:**
   - «1 · Rig» comes before «2 · Bait»; form and state sit under «Bait».
   - Whole and fresh are not preselected. Stored data is the same (empty = whole/fresh).
   - Bug fixed: form/state tapped before picking a bait is no longer lost.
   - The duplicate «Other bait» chips are gone (the text field stays).
4. **One selection colour:** orange with dark text across the form and its sheets.
5. **Lure names on 2 lines.**
6. **«Σύνολο (kg)» / «Total (kg)»** with 2 or more fish. Stored value unchanged (it was always the total).
7. **Tip «From your tackle…»:** inside its own box with margin; «40–150 g» stays on one line. The chevron after «N selected» has a gap.
8. **Wording:**
   - «Caught on» (EN);
   - «Να μη γραφτεί θέση / Don’t save location», moved away from «Type coordinates»;
   - dive depth placeholder «π.χ. 12 / e.g. 12»;
   - «Πετονιά · χωρίς καλάμι / Hand line · no rod»;
   - «How did you hunt»;
   - notes placeholder «Ό,τι άλλο θες να θυμάσαι…»;
   - hours title without «(from–to)».

## Not done (and why)
- **Recent species chips:** already exist as the species tiles.
- **GK 6LF subtitle «5LF»:** false alarm by the reviewer. Dinos's screenshot (22:46) and ΤΩΡΑ 26 show the 6LF set with the 6LF rod; the selected set was the 5LF. Nothing to fix.
- **«Other technique» as a real field, and the date «11 Dec»:** left for 1.14.250.

## Tests
- New section `nc249`, 8 checks: boat defaults unchanged; rig before bait; nothing preselected; no duplicate chips; «piece» before bait is kept; spear clears gear and lists only spear sets; Total kg; When & where without save bar; spear save without boat gear; no JS errors.
- **Declared test change:** forms-1202 test, spear depth placeholder «κατάδυσης» → «π.χ. 12».
- Local results:
  - form sections (forms-1202, newcatch*, with-what, forms-kb, small-1208, 1.14.12, 1.14.31, 1.9.15, a11y, fixes-1206, nc249): **110 ok / 0 fail**;
  - unit 830/830;
  - audit: 54 scenarios, 0 problems, no JS errors.
- **Note:** locally, test 1.11.6 fails depending on the time of day (the «from» time makes the catch look «old» and opens When & where). It fails the same way on 1.14.248. CI passed it (forms-kb CI ✅).

## Images (before 1.14.248 / after 1.14.249)
`/home/claude/shots/out/`:
- cmp-spear.png;
- cmp-bait.png;
- kb-nc249-bait-dark.png;
- cmp-lure.png;
- cmp-ww.png;
- cmp-set.png.
