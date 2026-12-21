# fix-1211 — seabed section, 13 findings (1.14.244), 11/12/2026

Sources:
- Dinos's screenshot at 00:41 («γιατί ακόμα δείχνει λάθος τοποθεσία»).
- Video 74142 at 00:51.
- Questions at 00:54 (30/60/90 m, how it knows the distance).

Orders:
- 01:28 «Ξεκίνα».
- 00:58 agreement: by morning, merged and uploaded to testers if it is correct (CI green, review done, images OK).

Branch `fix-1211` from main `de11e77`; commits `db05cd5` + `c5a2d86`.

## What was fixed
1. **Top bar:** while the section is open it shows «📍 Τομή · ΔΝΔ 4 Bft · 0,2 m [· +N h]», the same wind and waves as the box. On close it returns to the Forecast place.
2. **Chart:** the band name «ζώνη: Καλαμάρι …» no longer sits on «άνεμος ← N kn».
3. **Chart:** «Πέφτει» sits next to its dot and avoids «σπάει το κύμα», both horizontally and vertically.
4. **No Index:** it says «Δείκτης: μόνο ως 30 km από τον τόπο της Πρόγνωσης», or «φορτώνει…» if it simply hasn't arrived yet.
5. **«Better N» onto land:** no bug found in the code. It depends on the depth data at that spot. All directions now land on their own line, consistent with point 8.
6. **Android (edge-to-edge):**
   - The navigation buttons covered the bottom of the sheet. The sheet now ends above them, using `--sab` = the larger of `env()` and Capacitor's `--safe-area-inset-bottom`.
   - In portrait the medium size is 54% plus the buttons, with a chart of 120–170 px, so the time and the Index strip are visible.
   - The map now has room for the whole line.
7. **Depth «≈Z m (a–b)»:** the value always sits inside the range (previously «≈5 m (6–7)» was possible).
8. **Suggested depth:** «Καλύτερα … → Z» uses the same profile the chart shows after «Γύρνα» (previously 7.3 → 7.6 m).
9. **Time:** when you change the time or press ▶, the map, the box («σε +N h») and the bar («+N h») follow.
10. **«Σημάδεψε» label:**
    - On the map it is short, «N° αριστ./δεξ.», and searches 16 positions to avoid «Πέφτει», the angler, the handle and the box.
    - If there is no room, only the arrow shows (the full text is on the card).
11. **End of ▶:** returns to «now» after 1.2 s, unless you moved the slider or changed section.
12. **30/60/90 m** on the line in every size.
13. **Distance on the card:** «Σημάδεψε 9° δεξιά · ~49 m → πέφτει …». Below it «απόσταση: συνηθισμένη βολή · βαθμονόμησε ›», which opens the calibration, or «η βολή σου (βαθμονόμηση)».
    - **How it knows:** with calibration, from your set. Without it, a typical cast per lure in calm air (squid jig ~45 m, cuttlefish ~40, octopus ~35, seabass ~55, fish/sinker ~70), corrected for the wind.

Also: the time text is split in two. «Ώρα · Δείκτης · καλύτερη» sits right under the chart; «στάθμη · κύμα» sits under the slider.

## Tests
- New section `fix-1211`, in Greek and English, at 384×832 with status bar 38 px and **Android buttons 48 px** (`--safe-area-inset-bottom`).
- It has 11 checks, plus: the slider within 1.2 s, the tide line from another spot, and the label coordinates in the chart (fillText).
- **On 1.14.243 all 11 fail; on the new code all pass.**
- Declared test changes:
  - sect-aim β: 30/60/90 are now visible, and the check's name changed.
  - sect-ux3 Α: the depth is read after the «→», because the card also shows the distance.
  - sect-ux3 Β: the short map label is compared by degrees.
  - section-land: the tide is in `.sclvm`.
- Locally: fix-1211 all OK; sect-aim/ui2/ux3 group 89 OK 0 FAIL. The shore/section-land group stopped on a runner artifact (`_jj`); it is covered by CI.

## Independent review (separate agent)
| Finding | Action |
|---|---|
| Tide/waves stayed from the previous spot | Fixed + test |
| «Πέφτει» on «σπάει το κύμα» in shallow water | Fixed (vertical check) |
| Return to «now» while you moved the slider | Fixed + test |
| Map refitting on its own during ▶ | Fixed (refits only when the box grows) |
| Top bar repainting on every frame | Fixed (only when it changes) |
| Bar skipped the crosshair/drawer refresh | Fixed |
| Suggested depth vs land | Fixed (same check as the line) |
| «30 km» text when it simply hadn't loaded | Fixed («φορτώνει…») |
| Bft/kn table in the test | Fixed |
| Top bar in Bft while the box is in kn | **Not done** (the bar was always in Bft) |
| The «Σημάδεψε» label can be missing at small zoom | **By design**: only the arrow, text on the card |
| Disagreement test (they inject it) | Kept |

## Not verified
- On a real device, and especially that Capacitor provides `--safe-area-inset-bottom` on your phone. If it does not, the bottom fix won't work (the test simulates it).

NOT VERIFIED ON REAL DEVICE.
