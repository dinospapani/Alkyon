# Alkyon forms-kb 1.14.248: branch report (11/12/2026, ~22:30)

Dinos 21:09 «Ναι», after the form check (`claude/alkyon-forms-audit-2026-12-11.md`). Branch `forms-kb` from main `8c693ef`. **Not committed yet**: waiting for «ναι» on the images. NOT VERIFIED ON REAL DEVICE.

## Changes
- **New catch at full screen**: the `.sheet.bfsheet` takes 100dvh, with the top safe-area inset.
- **Species search at full screen** (`form.ncsrch`, bite-form.js):
  - Entry: 250 ms after the species field gets focus, so that the tap lands first.
  - In search mode: tabs, the other cards and the save buttons are hidden. The field gets a ← button, suggestions use the full width (52 px rows), and recent species sit below with a hint line.
  - Exit: choosing a suggestion or tile, ←, Enter or Esc, focus moving to another field, Android Back (`inner`), or blur.
  - Typing without a tap (a computer) does not enter search mode.
- **Keyboard rule for all forms** (ui.js):
  - `body.kbon` is set when a text field inside a sheet has focus AND the visible height shrank to under 85% of the largest seen.
  - While it is set, CSS hides the sticky save buttons: `.bfsavebar`, Tackle's Save, and the trip start's «Έναρξη εξόδου».
  - The field is scrolled into the visible part, below `.nctabs` and the iOS `visualViewport.offsetTop`.
  - The buttons come back when the keyboard closes, including when Android Back closes it.
- **Name vs picture**: on tall screens (min-height 781), the hero gets padding-top 52 px when it shows a picture.
- **Small sizes**:
  - text raised to 12 px: `.cpnote` and `.tkgh`;
  - touch targets raised to 44 px: `.tkpkmore`, `.wplinks .linkbtn`, `.authf .link`, `.bfwin>summary` and `.cfmode button`.
- «Τι νέο» 1.14.248 in Greek and English.
- **Data**: unchanged.

## Correction to the form check
«Μέθοδος › Άλλη τεχνική» was a **false positive**: the field is inside a closed `<details>`. With the details open, it works in 1.14.247 too. The audit script now ignores closed details.

## Independent review
It found 9 issues. These were fixed:
- entry on pointerdown made the tap miss the field;
- a drag enabled search mode without focus;
- a recent tile lost the tap;
- Back/Esc closed the whole form;
- on iOS the field could scroll above the visible area;
- rotation (`orientationchange`);
- Enter outside search mode;
- the «Γράψε είδος» error was hidden.

Left as is: a split window on Android or iPad (`maxH` only resets on a width change), and lift()/show() overlapping on a desktop Tab. Both are minor.

## Tests
- New section `forms-kb`, 7 checks in Greek 390×844 and English 360×740, with a simulated keyboard:
  - full screen;
  - search mode;
  - return to the form with the species;
  - hours with the keyboard;
  - name vs picture at 412×891;
  - Tackle with the keyboard;
  - no JS errors.
- Form sections (newcatch-a/a2a/a2b, 1.14.12, 1.14.31, 1.11.6, forms-1202, with-what, fixes-1206, small-1208, a11y …): **113 ok, 0 fail**.
- Unit tests: 830/830.
- Form check script on the branch: **110 fields, 0 problems**, no JS errors.
- No existing test was changed.

## Images
`fk-1.png` (search, name) and `fk-2.png` (hours, Tackle, full screen at 360×740).
