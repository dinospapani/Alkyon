# Alkyon — Species spots plan (2026-11-28)

A tester asked: "Does the app show spots for specific fish?"
Short answer today: partly. The map's **Depth band** (v4/seafloor.js) paints the depth range of a chosen fish, but it has no habitat logic beyond depth, and its fish list is short (see §0).

Rules that apply to all of this (from the master plan and Dinos's decisions):
- Never invent fishing advice. Every zone or spot must show *why* it was chosen.
- Label zones as "suitable habitat", never "fish here".
- No other user's catch location is ever shown. Community data comes only in aggregate, behind a data gate.
- AlkyonScore stays the only score. ML stays locked.
- No automatic safety caps: conditions are compared with the **user's own limits** (Dinos's rule: no capping of the forecast by wave height).

---

## 0. Why the Depth band list is short (found in code)

- `spList()` in `v4/seafloor.js` reads only `window.SPKB` from `knowledge.js`, and **SPKB holds just 22 species**, each with a curated depth range `d:[a,b]`.
- The app knows many more fish:
  - `species.js` → `SPECIES_DB` has **425 species**, but only their names (Greek / English / Latin), with no depth.
  - `cy100.js` / `cy100-en.js` → the 100-species Cyprus guide. **98 of the 100 texts give a depth in words** ("down to 10 metres"), but not as a structured field.
- `myDepths()` only looks up your own catches for species that are already in SPKB. A fish you've caught 3+ times with a depth recorded will **not** appear if it isn't one of the 22.

### Fix (small, no new scope)
1. Add a structured depth `d:[min,max]` for the 100 Cyprus-guide species: taken from the guide text, checked against FishBase, with the source noted for each.
2. Have `spList()` also include any species the user has 3+ catches of with depth, even if it isn't in the knowledge base ("yours").
3. Later: FishBase depth ranges for more of the 425 SPECIES_DB species, for users outside Cyprus and Greece.
4. Add a search box at the top of the fish list once it's longer than ~25 entries.

---

## 1. Personal species spots (first: small, uses existing code)
- Add a species filter to the spots-by-wind feature (`v4/myspots.js`): "where *you* caught X", with the wind, moon and season it worked in.
- Let users tag saved spots with species.
- Tie this in with the trip target species.
- Private and local only.

## 2. "Likely habitat" zones (extends the Depth band)
The Depth band becomes a habitat layer for the chosen species:
- **Depth:** the existing band, using the user's own depth corrections (§2b-4).
- **Structure:** slope and drop-offs, worked out from the bathymetry seafloor.js already loads (relief shading exists), plus wrecks and reefs (§2c-1).
- **Seabed type:** rock / sand / mud / seagrass from EMODnet Seabed Habitats, where available. Check first how detailed it is around Cyprus and Greece; if it's coarse, rely more on depth and slope.
- **Water temperature:** today's sea temperature against the species' preferred range (needs a temperature range added per species).
- **Pelagic fish:** chlorophyll and front lines (data already in the app).
- **Restrictions:** protected or closed areas are removed automatically.
- Tapping a zone shows its reason, e.g. "40–80 m, rocky bottom, slope, 19 °C, in season".
- Works worldwide wherever the data exists, from the first day.

## 2b. Making it better (added 2026-11-28)

1. **"Fishable today": all sea conditions in the trip window, not just wind.** Each zone gets a check over the hours the user will be out (best window, or trip start → planned return), compared with the user's own limits:
   - **Wind and gusts**, including the wind *changing direction* during the window (sheltered at 07:00 may be exposed at 12:00).
   - **Waves and swell separately.** Swell from a distant storm reaches "sheltered" coasts with no local wind; period matters (a short, steep sea is worse than a long swell of the same height).
   - **Current:** strength and direction. Too strong spoils bottom fishing and spearfishing, and makes holding a spot hard.
   - **The route there and back,** not just the zone itself: a calm zone behind an exposed cape isn't calm to reach. Show return-leg conditions at the planned return time.
   - **Storms and thunderstorms, rain, visibility** where the weather data has them.
   - **Daylight:** return before dark unless it's a night trip (night fishing stays allowed; this is information, not a block).
   - **Fishing quality, not only safety:** water clarity for spearfishing, wave action and turbidity for shore fishing.
   - Shown as clear reasons ("swell 1.2 m from the SW from 11:00, above your limit"), never a hidden penalty and never an automatic cap.
2. **Depth that changes with season and time of day:** pelagic fish follow the thermocline (thermocline card already exists); squid and cuttlefish come shallower at night. The band shifts on its own and says why.
3. **Profile-aware zones:**
   - Shore: only zones within casting range of an accessible coast.
   - Spearfishing: only depths within the user's stated diving depth.
   - Boat: limited to a range the user sets from their harbour or ramp.
4. **The user's own depth corrections:** the band uses the stored sounder corrections (`alkyon-dcorr`) and imported sounder files, so it follows the real bottom.
5. **Regulations with the species:** minimum size, closed season and limits for the country, with a link to the official source, shown when a fish is picked.
6. **Proving the zones work:** after each trip, record automatically whether catches were inside or outside the suggested zone, and show the result honestly ("62% of logged catches were inside the zone"). This also gives data for later evaluation. ML stays locked.
7. **More than one species:** pick 2–3 fish and show where their zones overlap.
8. **Watch and offline:** zones included in the offline map save; "next zone: bearing and distance" sent to the watch.

## 2c. More additions (added 2026-11-28)

1. **Wrecks and artificial reefs as structure:** public data (EMODnet Human Activities shipwrecks; official Cyprus artificial reefs, plus other countries' official lists where they exist). Shown inside habitat zones as strong structure, each with its source. Check data licences before use.
2. **Posidonia seagrass meadows** (EMODnet Seabed Habitats): habitat for many species *and* a no-anchoring area. One layer gives both habitat value and a rules warning ("no anchoring on Posidonia").
3. **"When" together with "where":** each zone shows that species' best hours, from today's AlkyonScore plus the existing «Πότε τσιμπάνε» findings, e.g. "dentex zone · best 06:00–08:30". Community learning stays locked until its gate opens; until then only the score and the user's own data are used.
4. **Learning from empty trips:** "fished here 3 times, nothing" (trips with the zero-fish answer and a track) lowers *the user's own* personal map for that spot. Private, never shared, and always shows the sample size ("3 trips, 0 fish").
5. **Hard bottom from the user's sounder files:** the imported Garmin / Humminbird files can also mark hard or rough bottom and small ledges, which public data can't see. Personal, local only.
6. **Showing data accuracy:** public depth data is about a 100 m grid and weakest near the coast. Zones built on coarse or near-shore data are labelled "low detail here", so nobody trusts a 5 m ledge the data can't resolve. Zones built on the user's own sounder data are labelled as more accurate.

### Deliberately not doing
- AI "hotspots" without an explanation.
- Spots copied from forums or social media.
- Claims that satellites can "see fish".

### What makes it "perfect"
Not more features: **2b-6 (proving the zones work)** with real outings from real testers. Features that don't show results there get simplified or removed.

## 3. Best Spots "for what?"
Combine 1, 2, 2b and 2c with today's AlkyonScore: "Spot X: good for amberjack 06:00–09:00 · fishable until 12:00 · why · confidence". When the evidence is thin, low confidence must look low.

## 4. Later: community species heatmap (after launch, gated)
- Coarse cells (5–10 km), shown only where at least 3 different fishermen have logged catches; delayed by days; opt-in; never exact points.
- Locked behind a data gate like the learning one (150 outings / 10 users / 30 with fish).
- Protected or vulnerable species (e.g. grouper) left out.

---

## Order
1. §0 fix (longer fish list), possibly in the next tester build
2. §1 personal species spots
3. §2 habitat zones (after the EMODnet seabed check), together with 2b-1 (fishable today), 2b-3 (profile-aware), 2b-6 (proving the zones work) and 2c-6 (accuracy labels)
4. 2c-1 wrecks/reefs and 2c-2 Posidonia (if the data and licence checks pass)
5. 2b-4 (own depth corrections), 2c-5 (sounder hard bottom) and 2b-2 (seasonal / day-night depth)
6. 2c-4 (learning from empty trips)
7. §3 Best Spots "for what?", together with 2c-3 ("when" + "where")
8. Quick extras: 2b-5, 2b-7, 2b-8
9. §4 community heatmap, after launch

Which release stage each of these goes into is still to be decided by Dinos.
