# Alkyon — newcatch-a2b (1.14.247): report on the branch (11/12/2026)

Branch `newcatch-a2b`, based on `newcatch-a2a` (c976056). **Not committed**: waiting for Dinos's «ναι». A2a has **not been merged** either; merge and upload happen only on his order.
NOT VERIFIED ON REAL DEVICE.

## What was built (from the A2b plan)
- Bait: form chips (ολόκληρο / κομμάτι / λωρίδα) and state chips (νωπό / κατεψυγμένο). The text is composed from them, e.g. «Καλαμάρι (λωρίδα, κατεψυγμένο)». Live bait still saves as «X (ζωντανό)».
- The chosen rig is saved in the `rig` field and comes back when the catch is edited.
- Baits caught on the same trip come first, as tiles «πιάστηκε σήμερα · N». The catch is saved with `bsrc='trip'` and `bids`.
- New row «Δόλωμα στο τεχνητό» for jig head / tai / inchiku / sabiki. Its sheet offers form, state, bait and «Χωρίς δόλωμα» (`bol`).
- «Η ζόκα σου» / «Το tenya σου» when the rig is Ζόκα or Tenya: picks one of your own lures, so a single catch holds both the lure and the bait.
- «＋ Πρόσθεσε δόλωμα» from the species list (ζωντανό / νωπό / και τα δύο), saved to `alkyon-mybaits`, which syncs through SETS.
- Lures:
  - most recently used first;
  - search when there are more than 6;
  - a one-time offer «Φτιάξε κουτιά» (only from 8 lures up, and only if the user says yes) with box chips;
  - «Οποιοσδήποτε τύπος · χωρίς μάρκα» sets `lk`;
  - press and hold for «Το έχασα», with undo.
- Fix: the lure tiles inside the sheet had lost their styles (name and type ran together). The `.wic` styles now apply in `.ncgsheet` too.

## Rules kept
- New fields are written only when the user touches something, or when the bait text changes. Old catches open and save unchanged (test).
- The bait text is the source of truth: if you type a different bait, bf/bst/bsrc are dropped.
- Stats and AlkyonScore are unchanged: they read only `bait`/`tech`, as before.
- EL/EN text added, plus «Τι νέο» 1.14.247 in help.js.

## Left for later
- Choosing boxes at the start of a trip (Dinos chose «αργότερα»).

## Independent review (12 findings): all fixed
1. Typed bait kept old bf/bsrc.
2. bol saved with no bait.
3. A chip removed «(ζωντανό)».
4. User text in brackets was lost.
5. Long-press flag got stuck.
6. Old jig-head catches with bait showed no bait.
7. Hidden form carried into the Live tab.
8. Prompt «…με ?».
9. lk saved together with an automatic lure.
10. Lost marker did not refresh.
11. Lure jumped to first place on tap; deleted catches counted in the order.
12. Smaller ones: opt.trip, search fields, any-type/rig deselect cleared their auto technique.

## Tests (declared changes)
- New section `newcatch-a2b` (9 checks, EL 390×844 and EN 360×740). Covers:
  - trip bait + strip + frozen + rig;
  - edit;
  - jig head + bait on the lure;
  - any type;
  - old catch unchanged;
  - changing the bait text.
- `tests/unit/with-what.test.mjs`, 2 declared changes:
  - mv(wiGrid,pane) is now preceded by boxes/search;
  - the `.wig` CSS uses `:is(.bfww,.ncgsheet)`.
- Results:
  - unit 830/830;
  - form sections (newcatch-a, a2a, a2b, with-what, 1.14.31, forms-1202 …) ok;
  - local shards 1/2/3 of 4 with 0 fail;
  - shard 0 had 0 fail up to the point where my local time limit cut it off.

## Images
a2b-1.png (bait tab before/after, EN 360), a2b-2.png (Gear tab with jig head + bait, Lure tab).
