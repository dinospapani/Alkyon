# Alkyon — Lure colour by conditions plan (squid jigs first) (2026-11-28, updated 2026-11-29)

Question from Dinos: for squid and similar species, with different colours of squid jigs (καλαμαριέρες), is there somewhere that records what worked and when, and suggests what to use for the conditions?

Same rules as the other plans: no invented advice, show the evidence (sample size) behind every finding, ML locked, community learning stays locked until its gate (150 / 10 / 30) opens.

---

## What exists today (checked in code)
- **Tackle** (`v4/tackle-view.js`): lures have name, `color` (free text), `kind` and weights.
- **Catch form** (`v4/bite-form.js`): the user picks the lure that caught; colour, weight and kind are stored with the catch alongside all conditions (moonlight/cloud, time after sunset, waves, water temperature, clarity).
- **Anonymous contributions** (`v4/contrib.js`): send `lc` (colour), `lw` (weight), `lk` (kind).
- **Server** (`quick-processor-index.ts`): «What worked» and «Τι δουλεύει τώρα» (1° cell, 7 days, ≥3 fishermen) include lure colour + weight.
- **«Πότε τσιμπάνε» → 🦑 Κεφαλόποδα**: conditions charts (dark, after sunset, moon, wave) and «Δούλεψε» with the lure listed first; «Για σένα» toggle for personal data.
- **Suggestion in the catch form** (`sugTk`, `TACKLE_GUIDE`): usual lure kind and weight per species, plus matching items from the user's own tackle. **No colour suggestion.**

## Gaps
- Colour is free text ("ροζ", "pink", "Ροζ/πορτοκαλί"), so it can't be counted reliably.
- Only the lure that *caught* is recorded. Time fished with each lure without a bite is unknown, so colours that are simply used more look better (bias).
- No view of colour against conditions, and no suggestion before a trip.

---

## Plan

1. **Standard colours.** A colour palette of chips (e.g. pink, orange, red, purple, natural/brown, green, blue, white, black) plus switches for glow, UV and cloth/foil body. Existing free-text colours are mapped to the palette where they match (the original text is kept). The same palette is used in contributions. (Superseded in detail by item 15: cloth + foil.)
2. **Active lure during a trip.** A "changed jig" button in the trip/Fishing Mode (and on the watch later) records which lure is in the water and from when. This gives **bites per hour per colour**, the fair comparison, and also records colours that didn't work.
3. **Personal "colour by conditions" table** for cephalopods (later for all lure fishing): bites per hour by colour against:
   - light (moon phase and altitude + cloud, already recorded precisely); see items 14 and 23
   - water clarity (satellite Kd490, already in the app)
   - time after sunset / before sunrise
   - depth and water temperature
   Every cell shows its sample size; cells with too little data say "not enough data yet".
4. **Suggestion before and during the trip.** For example: "Tonight: moon 80%, clear water → orange/natural worked for you (9 squid, 4 trips)".
   - Until the user has enough of their own data: general angler practice, clearly labelled «συνήθης πρακτική», not evidence.
   - Then the user's own findings replace it.
   - Community findings only after the learning gate opens.

## More additions
5. **Jig size and weight vs depth and current.** Record jig size in the standard number system (1.8 / 2.0 / 2.5 / 3.0 / 3.5) and sink rate. Suggest size/weight from the depth and today's current (current data is in the app). Shown as reasons, e.g. "current 0.8 kn at 15 m → heavier/faster-sinking jig".
6. **Boat light at night.** Record whether a light was used, and its colour and type, as a trip condition. It strongly affects squid at night and otherwise confuses the colour findings.
7. **Squid zones from the species plan.** Cephalopods get habitat zones (depth, seagrass/sand edges, Posidonia) through the species spots plan (`claude/alkyon-species-spots-plan-2026-11-28.md`).
8. **One-tap logging with the current jig.** The catch button (phone and watch) logs with the active jig already filled in, so wet-hands night fishing needs no form.
9. **Lost jigs and snag spots.** Lost-tackle counts already exist; show where jigs are lost most (personal map) so snag areas can be avoided.
10. **Same system for all lures.** After squid jigs: trolling lures, jigs and soft plastics use the same palette, active-lure tracking and colour table.

---

## How the suggestion works (added 2026-11-28)

### Moment 1: before the trip (card on Home / Forecast)
- The app takes tonight's conditions (moon phase and its altitude through the night, cloud, water clarity, current, depth at the chosen spot) and matches them to the user's past outings in similar conditions (same light band, same clarity band).
- Card example:
  - 🦑 **Tonight:** moon 80% from 21:10, clear water
  - Worked for you: **orange, natural** (9 squid, 4 trips)
  - Size **2.5**, because current 0.6 kn at 12 m
  - Confidence: medium
- Not enough own data → "Common practice: …" plus "Not enough of your own data yet".

### Moment 2: during the trip
- **Light changes:** when the moon rises or sets, or cloud closes in, a notification: "The moon is up. In this light pink worked for you."
- **Nothing for 20–30 minutes:** suggests a colour **in contrast** to the one in the water, chosen from colours not yet tried tonight (ranked by the user's own table): "Orange, 25′ without a bite. Try dark / UV."
- **Bite:** one tap logs it with the jig currently in the water.

### Moment 3: after the trip (summary)
- "Tonight: orange 6 in 1.5 h, pink 1 in 1 h, purple 0 in 30′"
- "Your table for 'clear water + strong moon' was updated."

### Honesty rule
Never suggest a colour from fewer than ~5 bites in similar conditions without saying "little data". Always show bites, hours and trips behind a suggestion.

### Further additions
11. **Two rods as a comparison:** a different colour on each rod (two active jigs); the comparison is much fairer because conditions are identical.
12. **"Missing from your box":** if a colour/size works for the user in certain conditions but they don't own it (e.g. natural in 3.0), say so. Information only, no shop links.
13. **Watch:** the suggestion and the "changed jig" button on the wrist.

---

## Version 2 improvements (added 2026-11-29)

14. **Light at jig depth, as one number.** Instead of moon, cloud and clarity as separate factors, compute how much light reaches **the depth the jig is fishing**: moon illumination × moon altitude × cloud transmission, attenuated by water clarity (Kd490, already in the app) over the jig depth, plus the boat light when used. Outings are grouped by this "light at 12 m" band. The separate factors stay visible in "why". **Day: see item 23 (sun).**
15. **Colour = cloth + foil.** Record the outer cloth colour and the underskin/tape separately (red, gold, silver, rainbow, glow, UV, none). The palette in item 1 becomes two pickers. Findings can then say "red foil worked in the dark" independently of cloth colour.
16. **Handling small data.**
    - **Blending:** a colour's rate in a light band is blended with its rate in neighbouring bands (and the community rate once the gate opens), weighted by how much own data exists, the same approach `personal.js` already uses. Own data takes over as it grows.
    - **"Try it so we learn":** occasionally suggest an under-tested colour, clearly labelled as a test ("you've used it only 20′ in this light"), so the app doesn't keep recommending the most-used colour forever. At most one test suggestion per outing; never replaces the main suggestion.
17. **Fewer taps, better data.**
    - When logging a bite with two rods, or after a long gap since the last change, ask "with which jig?" (one tap); otherwise fill it automatically.
    - Voice: "άλλαξα ροζ" / "changed to pink" (voice log exists).
    - Watch: one tap to change jig.
    - If the active jig hasn't changed for a long time and bites stopped, one gentle "still on orange?" check.
18. **Compact Home card + details sheet.** Home shows one line ("Tonight: orange · 2.5 · medium confidence"); tapping opens the details (light at depth, cloth/foil, evidence, test suggestion).

## More ideas (added 2026-11-29)
19. **Technique and speed recorded automatically.** Squid from a boat is often slow trolling or drifting with jigs: boat speed (GPS, already measured) and drift are stored with each bite. Eging from shore: a preset (fast jerks / slow / long pauses). Findings can then separate colour from speed.
20. **Sink-time helper.** From jig sink rate (seconds per metre, from size/type) and the depth, a voice countdown: "at the bottom in 8″" (voice module `say.js` exists). Helps fish the right layer and avoid snags.
21. **Jig size vs squid size.** From logged squid lengths/weights: "your bigger squid came on 3.0".
22. **Season arrival alert (gated).** When cephalopod catches start appearing in the user's area in the anonymous community data (≥3 fishermen), notify "squid are being caught near you". Only after the community gate opens; never locations.

---

## All fishing modes (added 2026-11-29)

Dinos asked whether this applies to shore, boat vertical, trolling and deep daytime boat fishing at 60–120 m. Yes, with these changes:

23. **Light model includes the sun.** "Light at jig depth" uses the sun by day (altitude, cloud, Kd490 over the depth) and the moon at night, plus boat/harbour light. At 60–120 m by day, red and orange are filtered out first by the water, so findings there mostly separate glow / UV / light-emitting gear from body colour.
24. **Findings per fishing mode.** Every outing and bite carries its mode, and colour/size findings are never mixed across modes:
    - **Shore eging / spinning:** no boat speed; retrieve style (fast jerks / slow / pauses), cast distance and depth reached; harbour/street lights as the light source.
    - **Boat, vertical / drifting (ika metal, sutte, tip-run eging):** drift speed from GPS, jig or sinker weight, time to bottom, layer fished (bottom / mid-water).
    - **Trolling:** speed is the main factor next to colour; lure depth from the existing bottom-trolling model (`troll.js`: leads, Dacron); trolling lures use back / belly / flash colours.
    - **Deep daytime, 60–120 m+ (electric reel, branch rigs):** see item 25.
25. **Rig fields for deep fishing.** Record the rig, not only the lure: sinker weight, number of branches/jigs, flasher, strobe/underwater light, glow sticks, bait (on jig or hooks), electric reel layer (depth of the rig when the bite came). In deep water the rig and the layer matter more than one jig's colour.
26. **Layer, not only depth.** Store the depth of the jig at the bite separately from the bottom depth (bottom / X m above bottom / mid-water). By day squid are usually near the bottom; by night they rise (see research below). Findings show "bites by layer, day vs night".

### Research summary: how squid are fished by day around the world (2026-11-29)
- **General rule:** commercially and recreationally, most squid jigging is at night under bright lights; daytime jigging works mainly where squid gather in schools to spawn (FAO handline manual).
- **Mediterranean *Loligo vulgaris*:** telemetry in the Balearics found squid stay in a small area by day and roam more widely from sunset to sunrise, most often at 25–30 m, with recreational jigging concentrated at sunset in 20–35 m ("feed at night, spawn by day") (Cabanellas-Reboredo et al. 2012, MEPS 466).
- **Japan, daytime "day metal" (ika metal / metal sutte):** same drifting as at night, but squid rarely rise, so the bottom zone is targeted (Shimano).
- **Japan, tip-run eging:** from a drifting boat, heavy jig dropped to the bottom, a few short lifts, then the drift works the jig; the bite is read on the rod tip. Reported at 60 m+ with 150 g weights (Okinawa) and 20–30 m in Australia; Japanese anglers report deeper water holds more and bigger squid.
- **Japan, offshore squid (oki-ika) for *surume/yari-ika*:** electric reels and heavy sinkers (100–200 go class rods), mid-water layers found with sounder data (Shimano).
- **US Northeast / Cape Cod:** spring daytime bites near the bottom with weighted sutte rigs; in clear water under bright sun realistic Japanese jigs out-fished plain ones and glow was considered unnecessary by day.
- **South Africa chokka (*Loligo reynaudii*) commercial jig fishery:** catch rates were found higher by day than by night on most grounds for most of the year (Botes 2025, UCT).
- **Deep Mediterranean flying squid (*Todarodes sagittatus*):** semi-demersal down to ~800 m, near the bottom by day and rising towards the surface at night, especially immatures (FAO ArtFiMed); in the Mediterranean, trawl surveys caught none above 100 m (SeaLifeBase).
- **Lights:** small boats with one or two lamps fish shallower; lines go to 30–100 m depending on light power (FAO). Powerful lights can push squid deeper (neon flying squid study). Underwater lights are sometimes lowered deep and hauled up to bring squid up.

What this means for Alkyon: by day, record and suggest **layer (near bottom), drift speed and jig weight** first, colour second; by night, **light (moon + boat light) and colour** matter more. The app must not claim these patterns for the user until their own data shows them; until then they are labelled «συνήθης πρακτική» with the source.

Sources: FAO handline/squid jigging manual (fao.org/3/t0511e); Cabanellas-Reboredo et al. 2012 MEPS 466:133–144; Shimano Japan articles on day metal and offshore squid; anglers-secrets.com (tip-run eging, Okinawa); Hooked Up Magazine (tip run); Coastal Angler (sutte); Sport Fishing (Northeast squid); Botes 2025 (UCT thesis, chokka); FAO ArtFiMed and SeaLifeBase (*Todarodes sagittatus*); J-STAGE (neon flying squid and fishing lights).

Mockup: Design artifact «Alkyon — Squid jig suggestions mockup» (v1 2026-11-28; v2 2026-11-29 with compact Home card, details sheet, cloth + foil labels and the "with which jig?" prompt).

---

## Suggested order (updated 2026-11-29)
1. Standard colours as cloth + foil (1, 15), fishing mode on every outing (24), and active lure with fewer taps (2, 17). Two-rod mode (11) designed in from the start.
2. Light at jig depth with sun and moon (14, 23), layer at the bite (26), personal colour table (3) with blending (16), jig size/weight (5), technique/speed (19).
3. Rig fields for deep fishing (25), boat light (6), one-tap logging (8), sink-time helper (20).
4. Suggestion (4) with the three moments, the honesty rule, compact card + details (18) and "try it so we learn" (16).
5. After-trip summary, missing from your box (12), watch (13), jig size vs squid size (21).
6. Lost jigs (9), all lures (10), squid zones (7), season arrival alert (22, gated).

Release stage to be decided by Dinos.
