# Alkyon New catch: checks after 1.14.250 (12/12/2026 ~05:10)

Dinos 05:05: «Θες να ελέγξουμε αν υπάρχουν ακόμη προβλήματα και μετά να προχωρήσουμε, να τα κάνουμε όλα μαζί;»

## Checks I ran
- **Old catches open and save unchanged.** 6 kinds tested: boat egi, shore bait, spearfishing, «Κοντοφύλακας», trolling, lake. The changes on saving are the same as on 1.14.247, so nothing new from tonight.
- **The audit** of all forms found no problems (54 scenarios).
- **At 360×740 with Android nav buttons**, the «Έτοιμο» button in When & where sat **under the buttons**. Cause: 1.14.249 hid the save bar, and with it the bottom margin it gave. I prepared a fix on branch `nc251` (not committed): the «Έτοιμο» stays fixed above the buttons.

## Independent code review (11 findings, none high)
1. Tapping the label «Βάθος / Ορατότητα / Βαρίδι» presses the «−» button (−1). The field also lost its label for screen readers.
2. **Edited catch** switched from boat to spearfishing: the rod and lure stay in the record. If a lure had been marked as lost, it goes back into stock.
3. **Edited spearfishing catch**, switched Spear → Boat → Spear: the speargun is removed.
4. With «Ώρες που τσιμπούσαν» set, the chips «Χθες», «Τώρα» and ±5′ disagree with the «From» time. A later change brings the old one back.
5. `auto`: on every edit save, the «depth» mark is removed even if depth was not touched.
6. `auto`: after switching to spearfishing, the marks stay on fields that are now empty.
7. (Not confirmed) On desktop, the form might open straight into species search.
8. The «future» warning starts at 5′, but Save rejects anything over 1′.
9. After «Αποθήκευση · ίδιος εξοπλ.», the time chip and time label for the next catch are stale.
10. Bait form/state (piece, frozen) stays after the bait is cleared → the next bait gets it.
11. The «+» goes over the limit (visibility > 60 m).

Fixes: all small. I propose them in 1.14.251, together with:
- boxes this trip;
- the track slider;
- the full «Any type» list;
- «+1 στο προηγούμενο».
