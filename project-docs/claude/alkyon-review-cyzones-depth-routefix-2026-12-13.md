# Independent review: cyzones (1.14.265) · depth (1.14.266) · routefix (1.14.267)

Base for all three: 048c07c2. Read-only. Checks I ran on copies under /tmp/rev-*:
`node --check` passes on every changed .js file in all 3 branches. `node --test tests/unit/depth-worker.test.mjs` passes 3/3 (wd).
`route-safe.test.mjs` passes 12/12 and `nav-safety.test.mjs` passes 9/9 (wr). I did not run tests/run.py.
I also ran two small scratch tests in the copies, and deleted them afterwards. They are cited below as "reproduced".

Severity: **P0** = do not merge · **P1** = fix before release · **P2** = fix soon or accept knowingly.
Every finding below comes from reading the code. When I did not measure something, the finding says so.

---------------------------------------------------------------------------------------------------
## 1. cyzones — /home/claude/wz (1.14.265)

Overall: the main goal works. zoneCheck and the map use zones.js (45 zones) for everyone. The DLS data only adds a text line to the zone sheet. Best Spots still calls `hits(…,true)`, so it gets the same features as before, and `bestspot.js` has no other change. No AlkyonScore or ML files were touched. All EL/EN strings are present.
The problems are below.

### Z1 · P1 · v4/species-spots.js:74 (unchanged file; regression caused by navigator.js:105)
- **What is wrong:** `banAt()` builds the species-habitat mask (seafloor.js:43–45, "κανόνας όπως στα Καλύτερα σημεία"). It still calls `N.hits(la,lo)` without `all`. `hits()` now drops every Cyprus PS feature with `cyKind==='hide'`. The hidden ones are exactly those that overlap a Fisheries zone by more than 50 % (Larnaca MPA, Ayia Napa, …). Nothing in `banAt` checks `window.ZONES` instead.
- **Failure scenario:** a boat profile with the habitat layer on, in Larnaca bay. Before this branch the cells of the Larnaca MPA were greyed as "ban" (alpha 110). Now they show as a normal fishing habitat. The map invites the user to fish inside a no-fishing zone.
- **Fix:** use `N.hits(la,lo,true)` in `banAt`, as bestspot.js does. Then the behaviour is exactly as before. Optionally, also mark cells inside `window.ZONES`.

### Z2 · P1 (latent; bites at the deploy of dls-private.sql) · v4/dlsnames.js:53–57
- **What is wrong:** `B.dlsGet` reads `B.cloud.session()` directly, so an expired access token is never refreshed (store.js has `ensure()` for that). Any 400 or 404 sets `PRIV.off=true` for the rest of the session. Supabase Storage answers HTTP 400 both for "object not found" and for objects hidden by RLS. With an expired JWT it also returns an error status.
- **Failure scenario (after deploy, when the files are gone from `data/`):**
  - (a) A tester opens the app more than 1 hour after the last token refresh. The first private read fails, `PRIV.off` is set, and every later read falls back to `data/…`, which now returns 404. The DLS names, rules, rocks and depth disappear until the app restarts.
  - (b) The deploy plan says `dls-testers.json` is replaced by the `dls_testers` table. But `gate()` still decides access from `dlsGet('dls-testers.json')`. If that file is not uploaded to the bucket, every tester who is not admin fails the gate, and the first 400 also switches private reads off.
- **Fix:**
  - Get the token through `ensure()`. Expose a `B.cloud.storageGet(path)` helper that refreshes the token and retries once on 401/400.
  - Set `PRIV.off` only when the bucket itself is missing, for example once on a HEAD of a known file. Do not set it on any 400 or 404.
  - Decide the gate on the server with `rpc('dls_ok')`, which the SQL already defines, instead of the JSON list.

### Z3 · P2 · navigator.js:98 (cyKind) + map-view.js:31 (zones load)
- **What is wrong:** while `window.ZONES` is not loaded yet, `cyKind` returns `''` and does not cache it. `draw()` then paints every Cyprus PS feature in the old full-colour style. ZONES arrive asynchronously from `AlkyonPacks.need(['region-cy'])`, and that path calls `drawOverlays()` but not `AlkyonNav.rebuild()`.
- **Failure scenario:** the ProtectedSeas layer is on from a saved state and the app is opened cold. If the nav tiles arrive before the region-cy pack, the Larnaca and Ayia Napa PS polygons are drawn filled, on top of the red Fisheries zones. Oceanis and Akamas are drawn in LFP colours, not purple dashed. This stays until the next rebuild. (Not measured; this is a race.)
- **Fix:** in the region-cy `.then` (and the zones.js `onload`), call `AlkyonNav.rebuild()` when the layer is on. Alternatively, `await` ZONES inside `AlkyonNav.show()`.

### Z4 · P2 · v4/dlszones.js:26 (XN whitelist) and :34 (`extra`)
- **What is wrong:**
  - The transit text is attached only to 6 names. The DLS data has other zones with a boat-transit rule in `d`: "Ναυάγιο ΕΛΠΙΔΑ" (200 m), "Ναυάγιο LEF1" (200 m), "Αμαθούντα", "Θαλασσινές σπηλίες Πέγειας", "Χάλαβρο", "Άγιος Γεώργιος Αλαμάνου", "Περιοχή Αγίας Νάπας", "Θαλασσινές σπηλίες Αγίας Νάπας". Their transit bans are now silently lost for testers. Before, these zones were the testers' ban list.
  - `extra()` also stops at the first match. For the Ayia Napa/KERYNIA zone it shows only "Αγία Νάπα", never the KERYNIA 150 m text.
- **Fix:** match by geometry, which the frac ≥ 0.9 test already does, plus the regex `/διέλευση/` on `d`, instead of the name list. Join all matching texts with " · ".
- If the whitelist is intentional, write that in the code comment and in the NEWS line.

### Z5 · P2 · v4/dlsnames.js:57 (dlsImg)
- **What is wrong:** `URL.createObjectURL` is never revoked.
- **Impact:** CELLS caches per URL, so the leak is bounded by the number of DLS cells. Still, each blob stays in memory for the whole session.
- **Fix:** call `URL.revokeObjectURL(u)` in `im.onload` and `im.onerror` inside depthbest `img()`.

### Z6 · P2 · dls-private.sql:12
- **What is wrong:** `like lower(t.prefix)||'%'`. A prefix that contains `_` or `%` acts as a wildcard. Only admins insert prefixes, so this is low risk.
- **Fix:** use `left(replace(auth.uid()::text,'-',''), length(t.prefix)) = lower(t.prefix)`.
- The client uses `indexOf(p)===0`, so with this change client and server would behave the same.

---------------------------------------------------------------------------------------------------
## 2. depth — /home/claude/wd (1.14.266)

Overall: the source order in `pick()` is as described (DLS gated → SDB by RMSE → Copernicus ≤ 20 m → EMODnet). Bestspot and seabed call `AlkyonBathy.fetchGrid` directly, and that is unchanged, so AlkyonScore, Best Spots and ML are not affected.
The Worker key regex blocks path traversal: there is no `.` in any segment, and no query string is used. Both workflows run only by hand or on schedule. The upload workflow skips cleanly when the secrets are missing. The coast/ reversal is correct for the data: the islet rings in coast/c_34_32 etc. have negative shoelace area (clockwise, so land is on the right), and after reversal land is on the left, as in OSM.

### D1 · P1 · v4/sw.js:25–28 (PNG cache-first, never revalidated) + depth-upload.yml:48–49 (`--size-only`)
- **What is wrong:**
  - Depth PNGs are served from the `alkyon-depth` cache forever: `hit || fetch`. The `activate` handler never deletes `alkyon-depth`, and the file names carry no version (`depthpacks/gr/tp035d0_p025d0.png`).
  - On the upload side, `aws s3 sync --size-only` skips a regenerated PNG whose byte size did not change.
- **Failure scenario:** a wrong Copernicus or SDB tile is fixed on sdb-world. Every phone that has seen the old tile keeps the wrong depth forever. If the new PNG happens to have the same size, R2 never gets it at all.
- **Fix:**
  - Add a content hash or version to each `file` in index.json (e.g. `…png?v=<sha8>`). The Worker ignores the query, which is fine. The SW should key on the full URL and delete other versions of the same path.
  - Alternatively, use stale-while-revalidate for PNGs as well.
  - Drop `--size-only`. The default size+mtime comparison is also wrong on fresh checkouts, so use `--exact-timestamps` or checksums, or upload by hash name.

### D2 · P1 (mobile performance) · v4/depthbest.js:22 (`any()` = always true) + :76 (`fine=dc.length||L.S.length||L.cp.length`)
- **What is wrong:** `improve()` now runs for every user, everywhere a Copernicus tile exists. A Copernicus tile alone already switches on the finer grid, even though Copernicus is ~1/960° (the same as EMODnet), so the extra cells add no information.
- **Numbers for one 0.25° Shallows tile:**
  - Before: 240×240 cells, about 115 KB.
  - Now: r = 1/2400, so 600×600 = 360 k cells. Each cell runs `pick()` (a loop over SDB cells plus `copAt`). The tile holds 4 Float32 arrays and 2 Uint8 arrays, about 6.5 MB in RAM.
  - Each tile is also written to Cache Storage at about 1.4 MB, under a key that includes the app version (shallows.js:53), so the cache grows with every release.
  - Several tiles per view is tens of MB on a phone. Bathy-lines and the route are also affected, but less.
- **Fix:**
  - Set `fine` only when DLS or SDB (10 m) data is present: `fine=dc.length||L.S.length`.
  - In shallows, drop the version from the key, or clean old `b<ver>_` keys.
  - Consider keeping `any()` limited to tiles that actually have SDB data.

### D3 · P2 · v4/map-view.js:864 (point card)
- **What is wrong:** the new condition `(sr==='chart'||v==null)` also calls `depthBest.at()` when `depthAt` returned null on purpose because `landExact` says the point is land (sea-tools.js:24).
- **Failure scenario:** the user taps on land next to the shore. The Copernicus pixel (~100 m) has a value, so the card shows "Chart depth ~2 m (Copernicus)" for a point on land. Before, it said "not found (land)".
- **Fix:** call `at()` when `v==null` only if `!(B.landExact&&B.landExact(lat,lon)===true)`.

### D4 · P2 · v4/depthbest.js:66–71 (pick order vs. the 1.14.223 "section-land" rule)
- **What is wrong:** the DLS "gap near the shore = land" rule (`t===-1`) is now checked after Copernicus. A DLS land or islet pixel that Copernicus calls water becomes water.
- **Impact:** for testers this brings back the islet-filling that 1.14.223 removed, wherever Copernicus covers Cyprus.
- **Fix:** check `t===-1&&e<20` before the Copernicus branch, or let Copernicus win only where `t` is NaN (outside DLS coverage).

### D5 · P2 · cloudflare/depth/worker.js:9
- **What is wrong:** `decodeURIComponent` throws `URIError` on a malformed escape. Reproduced: `keyOf('/depth/%E0%A4%A')` throws.
- **Impact:** the exception is uncaught, so the Worker returns a 500 error page without CORS headers.
- **Fix:** wrap it in try/catch and return 404.

### D6 · P2 · v4/depthbest.js:23 (pIdx)
- **What is wrong:** if the first fetch of index.json fails (app started offline or with weak signal), `PP` stays resolved to `null` for the whole session. No packs are used even after the connection comes back.
- **Fix:** do not cache a null result: `if(!j){ PP=null; return null; }`.

### D7 · P2 · v4/section.js:190–195 (coastLocal)
- **What is wrong:** there is no per-tile coverage check of the kind routefix 3 adds. If the Section box touches a 1° tile that is not in coast/index.json (e.g. near the Turkish coast north of Cyprus), the local lines are partial and Overpass is not asked for the missing part.
- **Impact:** `osmLand` and `estShore` can then mark land as water, or the opposite.
- **Fix:** reuse the route.js `staticLines` gap logic, after the routefix merge.

### D8 · P2 · depth-upload.yml (live.json push)
- **What is wrong:** the push happens after a job that can take up to 60 min. If sdb-world received commits in the meantime, `git push origin HEAD:sdb-world` is rejected. The upload succeeded but live.json is not updated, so STATUS under-reports what is live. This is safe, just noisy.
- **Fix:** `git pull --rebase origin sdb-world` before the push.

Missing strings: none found. Copernicus attribution is shown in the section text and in the index sources.

---------------------------------------------------------------------------------------------------
## 3. routefix — /home/claude/wr (1.14.267)

Overall: fixes 2, 3, 4, 7 and 8 are implemented as described, the new unit tests pass, and there are no changes to score, bestspot or ML (the existing guard test still passes). All EL/EN strings are present.
Two behaviour problems come from fix 1 together with fix 5, and one from fix 6.

### R1 · P1 · route.js:168 (fix 1) → route.js:208 (unsafe fallback)
- **What is wrong:** blk = 2 cells (rocks, wrecks or obstructions with unknown depth; radius 150 m, or 200 m for `a`/`c`) are now forbidden even next to the endpoints. Only the single start or end cell is allowed. If the target itself is a wreck or rock, all its neighbouring cells within 150–200 m are blocked. No safe path exists, and the planner falls back to `useSF=false`, which marks the route `unsafe`.
- **Reproduced** with the branch's own harness (synthetic 20 m sea, `lines` present, shoal `[to.lat,to.lon,null,'w']`): the result is `unsafe=true`, `bad=[[1,2],[2,2]]`. The same happens with an `R` rock 45 m from the start.
- **Failure scenario:** "Go there" to a saved spot or long-pressed point on a wreck with no depth tag. shoals.js has many of these, e.g. "MAV Achaios" and "Three Stars" at depth `null`. The result is always the red dashed "unsafe" route with "No route found that stays away from hazards". Course cues are blocked until "Understood". The same applies to harbours that have a mapped rock within 150–200 m of the berth. Users will learn to ignore the warning.
- **Fix:** keep the blk2 ban, but let the first and last ~SHOAL_R2 metres go through blk2 cells only along the direct approach. For example: allow blk2 cells within `rr` of an endpoint when that endpoint is itself inside the same hazard disc. Or treat a target that lies inside a hazard disc as "approach with care" (`endHaz` ⚠) instead of `unsafe`.

### R2 · P2 · navsafe.js:34 + map-view.js:606 (unsafe straight-line case)
- **What is wrong:** when the fallback search finds line of sight and there are no coast lines (offline, or outside coast/ coverage), `plan()` returns `{straight:true, unsafe:true}` with no `pts` and no `bad`. The map then draws the old grey/orange straight dashed line (`dtPlan.r` is null), and no "Understood" button appears.
- The status text, however, says "… away from **shallows**. The red dashed line passes the ⚠ marks." There is no red line and no ⚠ marks, and when `bad` is empty the text defaults to "shallows" even when the cause was a wreck. Reproduced with `osm:false`: `unsafe=true`, `bad=undefined`.
- **Fix:**
  - In `status()`, when `!res.pts`, use a neutral line such as "Straight line passes near charted hazards".
  - When `bad` is empty, say "shallows or hazards".
  - Also run the `bad` scan for the straight case, using `[from,to]`.

### R3 · P2 · map-view.js:603 (fix 6)
- **What is wrong:** after a failed plan (`.catch` → `{err:'fetch'}`, or `nopath`), `dtPlan.at` is already set and `from` is not null. No new attempt happens for 10 minutes. Deviation detection cannot trigger it either, because it needs a `base`.
- **Failure scenario:** the user leaves the harbour with no signal, so the grid fetch fails, and gets the "No depth data: straight line" message. Signal comes back 1 minute later, but the route is not computed until minute 10. Before, it recomputed after 300 m of movement.
- The same 10-minute window applies when `cf.dev=0` (deviation alerts off). The route is then never refreshed by movement.
- **Fix:** if `dtPlan.res.err` is set, retry after about 30–60 s, or when the boat has moved 300 m (the old rule). Keep the 10-minute rule only for successful plans.

### R4 · P2 · map-view.js:646 (button text)
- **What is wrong:** "Το κατάλαβα, δείξε τη / Understood, show it". The red dashed route is already drawn before the click; only the cues are held back.
- **Fix:** "Το κατάλαβα, οδήγησέ με / Understood, guide me".

---------------------------------------------------------------------------------------------------
## 4. Merge notes (all three together)
- **route.js:33** — wd (`DB.on()||DB.any()`) and wr (cache line moved, `res:res` added) edit the same line. This is a certain textual conflict. Keep both changes.
- **v4/depthbest.js** — wz (`idx` uses `dlsGet`; `img` uses `dlsImg`) and wd (`img` adds `crossOrigin`, `idx` unchanged) edit the same `img` line. The merged `img` must keep both: `crossOrigin` only for http(s) URLs, and blob: URLs from `dlsImg`.
- **version.js, sw.js V, help.js NEWS** — conflict in all three. The final version must be the highest, and the NEWS must list all three entries.
- **wd + wr route.js grid** — after the merge, every user's route grid goes through `improve(…,keep)`, using the Copernicus "safe" (shallower) values. Run the route-safe tests again after the merge.

## Verdict
- **cyzones:** merge after Z1 is fixed (one-line fix). Z2 must be fixed before the dls-private.sql deploy.
- **depth:** fix D1 and D2 before release. D3–D8 can follow.
- **routefix:** fix R1 before release, since it makes "Go there" to wrecks always unsafe. R2–R4 are small.
