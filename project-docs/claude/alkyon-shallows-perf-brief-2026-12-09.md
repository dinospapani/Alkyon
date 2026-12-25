# Alkyon · Brief: «Shallows & shoals» layer makes the map heavy and laggy (9/12/2026 19:30)

> **19:27 Dinos: «Ναι» to the «Better design (APPROVED)» section, which replaces items 2–3 and 7 of «Proposed fix». 19:29 Dinos: keep item 8 (canvas drawing) recorded as the fallback, done only if lag remains after the measurement on his phone.**

Source: Dinos screenshot 19:19 + video 19:20–19:21 (Samsung, Play app, tester account, so the DLS «best depth» is ON), message 19:23: with «Shallows & shoals» on, the app is heavy and stutters.
Code checked: main `68e5062` (1.14.222), `v4/shallows.js`.

## What the video/screenshot show
- West coast (Paphos–Polis): dozens of red «10 m» / «9 m» ⚠ markers in a row along the coast, overlapping each other, many stacked on the same spot.
- While panning: grey/white stripes (map tiles not drawn in time), slow redraws, markers appear late. The map feels stuck.

## Causes found in the code
1. **Every pan/zoom rebuilds everything** (`draw()` on `moveend/zoomend` after 250 ms): `grp.clearLayers()` and then **new DOM markers for every shoal** (up to 40 per 0.25° tile × all visible tiles, + OSM + DLS rocks + up to 70 sea names). Hundreds of DOM elements created and destroyed on each move.
2. **`allShoals()` is quadratic and recomputed on every draw:** for every DLS rock it scans the whole OSM list (`SH.some(...)`), and then in `draw()` every shoal is again checked against all placed markers (`placed.some(...)`). With the DLS rocks on (testers), that is thousands × thousands comparisons per move.
3. **With «best depth» (DLS) on, the tiles are not cached:** `tile()` skips `cacheGet` when `depthBest` is on, so every session refetches and re-improves every tile (`DB.improve`), and `analyze()` (flood fill over the whole tile) runs again.
4. **False «offshore shoals» along the coast:** `analyze()` marks any shallow patch ≤ 10 m that does not touch the coast in the grid. With the finer DLS grid, the coastal 9–10 m band breaks into many small patches that «do not touch» the coast → a ⚠ «10 m» every few hundred metres along the shore. That is clutter, not real hazards (the whole coastal strip is ~10 m).
5. **Canvas repaint:** contours (marching squares up to 120 000 cells) and the 0–5 m dots are repainted for the whole view whenever the tile set changes; on a mid-range Android this blocks the main thread while panning.

## Proposed fix (first version)
1. **Markers: update, don't rebuild.** Keep markers in a map by key; on move add only new ones in view and remove only those far out of view. No `clearLayers()` on every move.
2. ~~Cluster ⚠ within ~60 px~~ → replaced by the better design below.
3. ~~Fewer false shoals with thresholds~~ → replaced by the better design below.
4. **Pre-compute once:** `allShoals()` memoized, rebuilt only when SH or the DLS rocks change; dedupe with a spatial grid (~50 m cells).
5. **Cache the improved tiles too:** with `depthBest` on, cache the improved grid with a key including the DLS data version; cache `analyze()` with the tile.
6. **Heavy work off the main thread:** `analyze()` and contours in a Web Worker (or `requestIdleCallback`); repaint on `moveend` only.
7. ~~Hide ⚠ while panning~~ → not needed with the better design (few markers).

---

## Better design (APPROVED by Dinos 19:27)

Nautical charts do not put a warning symbol on every shallow patch. They show shallow water with **shading + depth contours**, and use a **hazard symbol only for isolated point dangers** (a rock awash or just below the surface, a wreck, an isolated shoal far from shore). Alkyon already has the shading (0–2 / 2–5 / 5–10 m), the dots under 5 m and the 10/5/2 m contours, so the ⚠ «10 m» markers repeat what the shading already says, and the EMODnet grid (~115 m cells) is not precise enough to place a point warning anyway.

**Rules for ⚠ on the map:**
1. **No ⚠ from the EMODnet grid near the coast.** A grid «shoal» gets a ⚠ only if it is a real isolated danger: minimum depth **≤ 3 m**, at least **300 m from the coastline**, and clearly shallower than the water around it. In Cyprus this should leave very few (or none) per coast.
2. **Charted point dangers keep a ⚠** (DLS rocks, OSM rocks/reefs/obstructions, wrecks with depth ≤ 10 m or unknown depth): they are real objects. At zoom < 14 they are grouped (one ⚠ per ~60 px with a count); at zoom ≥ 14 each one is shown.
3. **The depth numbers** («9 m», «10 m») are not shown as red badges. Optionally, at zoom ≥ 14, small grey depth numbers like chart soundings (no triangle, no red), sparse (one per ~80 px), only where there is no contour label.
4. **Safety stays the same or better:** the course/approach warning («shallow ahead») keeps using all rocks and all shallow cells, not only the ⚠ shown. Tap anywhere still gives the depth there.

**Result expected:** from dozens of red markers to a handful; the map stays smooth because there are few DOM markers (items 1, 4, 5, 6 above still apply for speed).

**Is this the best?** For what shows on screen, yes: it follows how real charts show depth, removes noise and keeps every real danger.

---

## Item 8 · FALLBACK (recorded at Dinos's request 19:29): draw ⚠ and soundings into the canvas

**When:** only if, after the approved design, the measurement on Dinos's Android (same place as the video, DLS on) still shows lag: a long task > 100 ms while panning, visible stripes, or ⚠ appearing late. Can be done in the same branch, or later; Dinos decides after seeing the measurement.

**What:**
1. No Leaflet DOM markers for ⚠ and soundings. They are drawn in the same canvas tiles as the shading and contours (`paintTile` in `v4/shallows.js`, via `B.ovTiles`), so they move with the map at no extra cost.
2. **Symbol:** a small ⚠ (or the chart rock symbol) plus the depth text, drawn with `fillText`; the group count («3») drawn next to it at zoom < 14. Colours as today (red ⚠, white/dark text depending on satellite / weather overlay).
3. **Tap:** on `map.on('click')`, find the nearest drawn ⚠ within ~24 px (from a per-view list of screen positions kept while painting) and show the same info toast as today («From DLS: …», «Offshore shoal: …»). If no ⚠ is near, the normal map tap behaviour stays.
4. **Sea names** can move to the canvas the same way (same click logic not needed, they are not interactive).
5. **Accessibility:** keep a hidden list of the ⚠ in view (aria-live region or a «List hazards» button in the legend), since canvas symbols are not readable by screen readers.

**Pros:** no lag even with hundreds of DLS rocks; smooth pan on older phones; no DOM churn at all.
**Cons:** more code (own hit-testing), canvas text must stay sharp on high-DPI screens (draw at devicePixelRatio), more tests.

**Tests (if done):** tap on a drawn ⚠ opens the right toast; tap next to it (> 24 px) does not; symbols sharp on DPR 3; same ⚠ count as the DOM version; pan with a 4× throttled CPU has no long task > 50 ms from this layer; EL/EN; screen-reader list matches the ⚠ in view.

---

## Measure (before / after, in the report)
- Browser on a throttled CPU (4×), same view as the screenshot (Paphos–Polis, zoom 12–13, DLS on): time of `draw()`, number of DOM markers, long tasks > 50 ms during a 3″ pan; count of ⚠ before/after.
- Target: no long task > 100 ms while panning, no visible stripes, ⚠ only on real point dangers. If not met → item 8.

## Not changed
The depth data and its sources, the shading colours, the 10/5/2 m contours, the course/approach warnings (they keep every rock and shallow cell), the sea names (only fewer rebuilds).

## Tests
Browser: no ⚠ on a uniform 9–10 m coastal strip; an isolated 2 m patch 500 m offshore keeps its ⚠; a DLS rock keeps its ⚠; grouping at zoom 12, single at 14; markers not rebuilt on a small pan; DLS-on tile served from cache on the second open; course warning still fires on a coastal 1 m cell. EL/EN, no JS errors. **Device check on Dinos's Android required** (same place as the video), with before/after images.

## Rules
One CI at the end. No merge / build / upload without Dinos's command. Update Part Κ at the end of the conversation (include item 8 as a recorded fallback if it is not done).
