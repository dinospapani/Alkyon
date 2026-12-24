
---

## Decision 2026-11-29: build all three phases

Dinos: «Θα κάνουμε όλες τις φάσεις». Order and content (items refer to the numbers above):

**Phase 1: correct recording**
- Fishing mode on every outing (24): shore / vertical-drift / trolling / deep.
- Jig from a list: cloth + foil + size (1, 15, 5).
- "In the water now" + "Changed jig"; bites filled automatically; "with which jig?" with two rods (2, 11, 17, 8).
- Automatic, no taps: light at jig depth with sun and moon (14, 23), speed/drift from GPS (19), layer above the bottom at the bite (26).
- After-trip summary: bites per hour per colour (Moment 3).

**Phase 2: suggestions**
- Personal colour-by-conditions table per fishing mode, with blending (3, 16).
- Compact Home card + details sheet, honesty rule (4, 18).
- «Συνήθης πρακτική» with sources until own data exists (research summary above: by day near the bottom, drift and weight; by night light and colour).
- During-trip notifications: light changes, "no bite for 25′ → try a contrast colour" (Moment 2).
- Boat light (6), jig size/weight suggestion (5).

**Phase 3: advanced**
- Deep rig fields (25), sink-time voice countdown (20), voice "changed to pink" and watch (13, 17).
- "Try it so we learn" (16), missing from your box (12), jig size vs squid size (21), lost jigs / snag spots (9), all lures (10), squid zones with the species plan (7).
- Community findings and season arrival alert only after the learning gate opens (22).
- **Personal "squid are here" from water temperature** (added 2026-11-29): from the user's own history, e.g. "last year your first squid came when the water dropped below 22 °C; now 22.4 °C". Uses existing SST data; no community needed. Show the sample size (how many seasons).
- **Monthly squid calendar** (added 2026-11-29): one view of the month marking nights with the light band that has worked for the user, calm sea and the right season, to plan outings ahead. Uses the forecast range that exists; further days marked as less certain.
- **Shared jig box with friends** (added 2026-11-29): within the friends privacy rules Dinos chose (limited fields, sharing not automatically mutual), friends can see each other's jig box ("Andreas has natural 3.0 that you're missing"). When friends fish together, their rods count as a comparison like the two-rod mode (11). Opt-in only.

## Changing jigs/lures on the water must be near-zero effort (added 2026-11-29)

Changing lures on a phone at night with wet, inky hands is hard; if it takes more than one tap, people forget and the data breaks. Design:

**Phase 1 (required for the recording to work in practice):**
- **Tonight's box:** before the trip the user picks the 3–5 jigs/lures they brought. During the trip "Changed" shows them as large colour buttons: one tap, no menus or lists.
- **Lock-screen trip notification with actions:** "Fish" and "Changed → pink" (next lure in tonight's box) without unlocking.
- **Fix it afterwards:** the after-trip summary shows the timeline with bites; the user can drag/set "from 21:30 I had pink". Most realistic way to get correct data.
- **Rule:** no tap = same lure assumed; ask only when ambiguous (two rods). Time segments that are uncertain are excluded from bites-per-hour, so the data that exists stays correct.

- **Measure whether it works in practice (Phase 1):** anonymous, no PII: share of outings where bites carry a lure, how often "changed" is used, how often the after-trip fix is used. If testers don't use it, simplify again. Same privacy rules as other diagnostics.

**Phase 3:**
- Watch: one tap on the wrist.
- Voice: "άλλαξα ροζ".
- From the catch photo: if the jig is in the photo, suggest which one it was (existing photo AI); the user confirms.

**Future idea, separate project (not scheduled):**
- **"Alkyon clip":** small Bluetooth rod sensor (accelerometer) that detects cast, bite and retrieve, with one button for "changed lure"; would make logging fully automatic.
- **Electric reels with depth counters:** if any brand exposes line-out/depth over Bluetooth, the app would know the exact bait depth at the bite. Needs research on which models allow it.

## All lures, all species (added 2026-11-29)

Dinos agreed: the system covers every lure, not only squid jigs, and suggests per target fish.

- **Phase 1 records all lure types from the start**, each with its own fields:
  - plugs / minnows (πλάνοι): back + belly colour, size, diving depth, sinking/floating
  - soft eels / soft plastics (χελάκια, σιλικόνες): colour, length, jig-head weight, tail type
  - trolling squid/cuttlefish lures (e.g. JLC): colour, size, weight, trolling speed
  - metal jigs: colour, weight, glow, retrieve speed
  - squid jigs: cloth + foil + size (as above)
- **Phase 2 suggestions per species**, with blending from species to its group (the `personal.js` species ← group approach) because data per species × lure × colour is thin. Order of findings: lure type and size first, then speed/depth, colour last. `TACKLE_GUIDE` (kind + weight per species) is extended with size and colour.

### How it works for the user
1. **Starting a trip:** pick the target fish (one, several, or "whatever bites"). Trip target already exists; it becomes multi-select. The app pre-selects from the user's history, the season («Τώρα πιάνεται» from knowledge.js) and the fishing mode, so usually it's one tap to confirm.
2. **Suggestion card per target:** "Dentex, trolling, day, clear water → natural cuttlefish 14 cm at 2.5 kn (5 fish, 3 trips)". With several targets, lures that work for more than one target are shown first ("covers dentex + amberjack").
3. **"Whatever bites":** the app suggests by today's conditions and season which species are likely and the lures that have worked for them.
4. **During the trip:** changing target or lure is one tap; bites are logged with species, lure, layer and speed automatically.
5. **Learning:** every catch (and every hour without one) updates the per-species findings; the honesty rule and «συνήθης πρακτική» labelling apply as for squid.

### Where it appears in the app (proposal, 2026-11-29)
1. **Start-trip sheet** (main place): fishing mode, target fish (multi-select, pre-selected), "what to use today" with one-tap "Start with this lure".
2. **Today / Home:** compact card with the suggestion for the usual or chosen target.
3. **Fishing mode (map):** "in the water now" strip and the in-trip notifications.
4. **Catch form:** lure, layer and speed filled automatically.
5. **Logbook › «Τι μου δουλεύει»:** per species and mode, ordered type → size/speed → colour, with sample sizes.
6. **Tackle box:** each lure with type-specific fields and its own history (fish, hours, best speed).

Mockup v3 (same Design artifact): start-trip sheet, «Τι μου δουλεύει», new lure form.

Still open: whether Phase 1 goes into the first public release or right after it. Each phase goes on its own branch with a report before merge, as usual.
