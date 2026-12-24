# Alkyon: New catch, improvement proposals (round 2), 11/12/2026

Sources:
- 3 Claude testers: fisherman (t1b), UX (t2b), data (t3b).
- ChatGPT, in the same conversation as the 21:51 images.
- My own opinion.

Tap counts are estimates from the screenshots. NOT VERIFIED ON REAL DEVICE.

## What everyone agrees on (4/4 or 3/4)

1. **Gear fills itself from the last catch** (lure, rig, bait, method, rod, depth).
   - Only within the same trip, the same fishing type and the same day.
   - Each filled value is labelled «AUTO · last catch».
   - Effect: the 3rd squid of a trip drops from about 22 taps to 2–3.
2. **Spearfishing clears rods, lures and boat methods.** It shows only spearguns and an «Add speargun» card. This is a correctness bug. Effort: S.
3. **Quick time chips** on the Catch tab: Now / 15′ / 1 h / Other. The native picker opens only under «Other». The time and coordinates show on the row. Saves about 5 taps.
4. **Method opens with the 4 picture cards first, then styles.** Rigs leave the style list: Tenya, Zoka, Keeper, Squid needle, Jig head. Each concept has one place.
5. **One Done button.** The save bar is hidden whenever a Done exists (When & where, Coordinates, sub-sheets).
6. **−/+ steppers** for depth, sinker and visibility. The stored numbers stay the same.
7. **Recent species** as chips (3 + «All»).
8. **One «selected» colour everywhere:** orange with dark text, never white.
9. **Remove the duplicate «Other bait» chips.** Coordinate formats, Paste and From image go under «More».

## Data (tester 3), important if AUTO is added

- Optional new field `src` on each value: user / auto_last / auto_trip / auto_gps. Old records count as «user», so they stay compatible. Without it, AUTO values would mix with real choices in the statistics.
- Whole and fresh are not preselected (today they bias the data).
- With count > 1 the label reads «Total kg». With «Lost», weight and length are off.
- Never carried over automatically:
  - anything across trips or days;
  - weight or length;
  - a spot stored as if it were GPS;
  - dive depth or visibility.
- Soft hints that never block Save:
  - spear + rod;
  - future time;
  - rig deeper than the seabed;
  - duplicate within 1 minute.

## New ideas (after the freeze)

- «Same again» with one tap and a 5″ undo (later also on the watch).
- A trip setup screen once per outing: boat or shore, the boxes you brought, rods.
- Voice that fills the fields and shows them for checking.
- Lures: «Boxes this trip», search and type groups.
- A track slider for late logging.
- Legal-size and limit warnings (CY/GR).

## My opinion

- **Highest value: AUTO from the last catch.** It needs two safeguards: a clear label, and `src` stored with it. Otherwise it records wrong gear silently. I put the two together in one package.
- **Spearfishing goes first.** It is a bug, not an improvement.
- **I disagree with hiding weight for squid.** Weight stays, optional; count is shown first.
- **I disagree with auto-closing every single-choice sheet.** Some (Bait) have 2 steps. Rule: close by itself only where there is one choice and nothing else.
- **«Same again» and voice: after 20/12.** They are big and touch saving.
- **Removing rigs from Method:** first I check that old records with those values still display correctly (a display mapping only, no change to stored data).

## Proposed packages (code only with «ναι»)

**1.14.249, small (S), before the freeze:**
- spearfishing clears and filters;
- one Done / save bar hidden;
- time chips + time and coordinates on the row;
- recent species;
- 2-line lure names;
- duplicate chips out;
- whole/fresh not preselected;
- one selected colour;
- 6LF subtitle;
- dive placeholder;
- «Total kg».

**1.14.250, medium (M), before the freeze:**
- AUTO from the last catch + `src`;
- steppers;
- Method cards first, without rigs;
- soft hints (spear+rod, future time, duplicate).

**After 20/12:**
- Same again;
- trip setup;
- Boxes this trip and lure search;
- track slider;
- voice;
- legal sizes;
- species curves.

## Merged plan (round 1 + round 2), 22:03

**1.14.249, small:**
- Spearfishing: clears rods, lures and boat methods; spearguns only, with an «Add speargun» card.
- One Done / save bar hidden on sub-pages.
- Texts and wording.
- Visual fixes: tip edge, chevron, hours title, dive placeholder «e.g. 12», cut rig tile.
- One selected colour (orange, never white).
- Bait sheet: rig before bait.
- Lure names on 2 lines.
- Rod subtitle 6LF/5LF fix (GK set showed 5LF under 6LF).
- Duplicate «Other bait» chips removed.
- Whole/fresh not preselected.
- «Total kg» when count > 1.
- Recent species chips.

**1.14.250, medium:**
- Time chips + day chips + ±5′, with the native picker only under «Other».
- Time and coordinates shown on the row.
- AUTO from the last catch on all Gear rows, with an «AUTO» label and the optional `src` mark.
- Method picture cards first, without rigs.
- Details steppers: sinker g, rig depth, «seabed».
- Soft hints that never block Save.

**After 20/12:**
- Track slider.
- «Boxes this trip» and lure search.
- Full «Any type» list.
- Same again.
- Trip setup.
- Voice.
- Legal sizes and species curves.

**Also open:** the possible safe-area problem on older sheets. It needs a phone screenshot of «Έναρξη εξόδου».
