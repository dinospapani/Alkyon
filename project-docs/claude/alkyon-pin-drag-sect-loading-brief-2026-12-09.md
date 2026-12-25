# Alkyon · Brief: map pin drag fails «sometimes» + Seabed section shows «Depth unknown» while loading (9/12/2026 19:10)

Source: Dinos video 17:52–17:53 (Samsung, Play app, Map) + screenshot 17:54 (Seabed section, Cast 150 m, ENE 74°), message 19:02.
Code checked: main `68e5062` (1.14.222) and branches `sect-c` / `cop-sect` (not merged).

## 1. Dragging the long-press pin works only sometimes
**What the video shows:** long press → pin + «At this point». Then Dinos puts the finger on the pin again and drags: the **pin and the map move together**, and the coordinates hardly change (35.14465 → 35.14460 → 35.14467). After closing and reopening the app, a long press **without lifting the finger** and then dragging works.

**Cause (code):** two different drag paths for the same pin (`v4/map-view.js`):
- **Hold-and-drag (finger not lifted after the long press):** our own path «pin-hold» (line ~1570): `map.dragging.disable()` + own `touchmove` (capture, `preventDefault` + `stopPropagation`). Proven on Dinos's Android → **works**.
- **Drag the pin later (new touch):** the pin is a Leaflet `L.marker(..., {draggable:true})` (line ~827). In the Android WebView, Leaflet's marker drag and the map drag fight for the same touch, so the map moves with the finger and the pin barely changes place on the map. Which one wins depends on timing → «sometimes yes, sometimes no». It is **not** fixed by restarting; after the restart Dinos used the hold-and-drag path.
- Same bug class as the Seabed section handle (`sect-handle`, fixed only in `sect-c`/`cop-sect`, not on main). The pin was not included in that fix.

**Fix:**
1. The pin becomes `draggable:false`. On `touchstart` on the pin element (capture): `map.dragging.disable()`, `L.DomEvent.stopPropagation`, start the same drag as pin-hold (shared function, so both paths are one code). `touchend`/`touchcancel` → `map.dragging.enable()` always (also if the sheet closes mid-drag), then `pinRender(...)` as today.
2. CSS: pin element `touch-action:none`.
3. Mouse/desktop: keep a pointer-based drag with the same function (web/tests).
4. Check the other draggable markers on the map for the same pattern (`grep draggable:true` in v4/), e.g. measure / anchor / waypoints, and use the shared drag helper where the map can move under them. List them in the report.
5. Ideally one small shared helper (e.g. `B.touchDrag(marker, onMove, onEnd)`) used by the pin and the section handle.

**Tests:** browser touch (CDP): drag the placed pin → map centre unchanged, pin coordinates change by the finger distance, `map.dragging.enabled()` false during, true after; drag outside the pin → map moves; close the sheet mid-drag → dragging re-enabled. Chromium does not reproduce the WebView race, so **device check on Dinos's Android is required** (10 drags in a row, all must move only the pin).

## 2. Seabed section first shows «Depth unknown here», then the depth appears
**Cause (code, `v4/section.js` `open()`):** `open()` calls `recompute()` + draws at once with `st.grid = null` and `st.sdb` not loaded. `profile()` then has no depths, so the chart shows «Depth unknown here» and the 30/60/90 cards «unknown». When `loadGrid()` / `loadSdb()` finish (EMODnet over the network can take seconds), `recompute()` runs again and the depths appear. So the app says «unknown» when it really means «still loading».

**Fix:**
1. Pending state separate from «no data»: `st.grid = undefined` / `st.sdb = undefined` while loading; `null` only after the load finished with nothing.
2. While grid or SDB is pending: chart shows «Φόρτωση βάθους… / Loading depth…» (no hatched «unknown» area), cards show «…», shallow / rock warnings not computed yet.
3. «Depth unknown here» only when the loads finished and there is still no depth.
4. If the load fails or exceeds ~15″: keep today's toast («The depth chart did not load here…») and only then show «unknown».
5. Optional speed-up: SDB is local (in the app) and should be drawn first; EMODnet fills in after. Check that SDB is requested before the network grid and that a cached EMODnet grid for the area is reused when the section is reopened nearby.

**Tests:** browser with a delayed EMODnet mock (3″): first frame shows «Loading depth…», never «Depth unknown here»; after the load, depths; failed load → toast + «unknown». EL/EN.

## Not changed
Depth calculations, sources order, the pin sheet contents, the section panel layout.

## Rules
Branch on top of the current batch (pin fix can go with `sect-c`/`cop-sect` since it shares the drag helper). One CI at the end. No merge / build / upload without Dinos's command. Device check of both items on Android. Update Part Κ at the end of the conversation.
