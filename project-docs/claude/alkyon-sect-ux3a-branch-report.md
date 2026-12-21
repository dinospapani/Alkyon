# sect-ux3a — Part A (1.14.242), branch report, 10/12/2026

Branch `sect-ux3a` (from `85d85e6`), commits `5576f6b` + `35b8914`. **No merge, no upload** (waiting for a command).

## What it fixes (Dinos 17:38 / 17:45)
1. **Same landing depth on map, card and chart.** The old code mixed SDB ≤15 m with DLS ≤10 m (test on 1.14.241: chart 1.2 m vs card 13.9 m). When sources disagree by >1.5 m it shows a range «≈a–b m» instead of a falsely precise number. The cached line is recomputed when the profile changes.
2. **Weather for the spot itself** (point forecast, cached per 0.05° cell for 1 h). The current-hour wind is corrected by a nearby station only when one really exists (±4 kn cap, fades in 6 h). The box says «άνεμος εδώ · μοντέλο (+ σταθμός)».
   - **The section's Index (score) still comes from the Forecast place, as before.** No score changes.
3. Same rock ranges in «Τι υπάρχει στη γραμμή», «Συνήθως εκεί» and the ⚠ warning (old: ⚠ 1–56 m vs zone 0–25 m).
4. Fish band ✓ only with real overlap, otherwise «~ (μόνο στην άκρη)». The list of species is unchanged. Day/night follows the section's time.
5. «Ώρα τώρα» = real clock (old: 18:30 when it was 18:34).
6. Card: «Καλύτερα: …» + «Η βολή σου: πέφτει …» when your line isn't on the suggestion. When it is, the card shows the same depth as the line.
7. Map label never on the angler (44 px) or the handle: 10 candidate positions, with a short line to the pin when further away.
8. Emoji icons no longer flicker (polishWalk right after render).

## Tests
- New section `sect-ux3 Α` (ΕΛ/EN, 384×832, status bar 38 px, Paphos fixture with DLS+SDB, 6 bearings + «Γύρνα εκεί»).
- **Fails on 1.14.241** (depths, rock ranges, time, Forecast-place weather) and **passes here**.
- Not caught on the old code headless: emoji flicker and label over the handle. The label over the angler was found from the images, then added to the test.
- After the independent review, three checks were added, each proven by temporarily putting the bug back:
  - card = map depth after «Γύρνα εκεί» (caught: 13.1 vs 13.3 m);
  - Index not from the point forecast (caught);
  - station bias: ±4 kn cap, fade at 2 h, none after 6 h, none without a station.
- **Declared test changes (sect-aim):** accepts «Καλύτερα:» + «Η βολή σου» besides «Ρίξε»; card height ≤128 only when the extra line is present (otherwise ≤104).

## Independent review (separate agent): findings and actions
| # | Finding | Action |
|---|---|---|
| 1 | Card could differ from chart after «Γύρνα εκεί» | Fixed + test |
| 2 | Nearby-spot search used the line's profile | Fixed (profile only for your own line) |
| 3 | Index came from the point forecast (rule!) | Fixed + test |
| 4 | "Station" wind used the slider hour / wasn't always a station | Fixed + test |
| 5 | «μόνο στην άκρη» never appeared; species list changed | Fixed (old list, new marks) |
| 6 | Disagreement penalty affects the fan of good bearings | Kept (doesn't touch any Index/grade) |
| 7 | Double polish walk; "+h" from rounded t0 | **Not done** (low) |
| – | zonePick band still from sp.d (not habRange) | **Not done** |

## Not done in Part A
- Item 7 of the review and zonePick (above).
- Part B (layout: hide/show position, arrows for wind/current, time bar stuck to the section, colours/moon on direction change, aim tool + «Δείξε με το κινητό», 3-level sheet, legend): **mockup first, approval before building.**

NOT VERIFIED ON REAL DEVICE.
