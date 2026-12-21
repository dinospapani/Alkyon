# Alkyon 1.14.262 · 6ος εξωτερικός έλεγχος «Νέο ψάρι» (13/12/2026, 8 agents, main 1d824c6)

Dinos 09:10: «Θέλω να ξανακάνεις εξονυχιστικό έλεγχο με όσους πιο πολλούς agents… Πρέπει να κλείσει σήμερα αυτό το κεφάλαιο». Κανένα P0. Καμία αλλαγή κώδικα χωρίς «ναι».

---

# Alkyon 1.14.262 — Save/Edit data integrity (external review)

Method: headless Chromium, ~40 seeded records (el + en). Each record was opened with AK.biteForm(rec) and saved with no changes, then saved again after a single-field edit, and the stored record was diffed before and after. New catches were saved through the form. Harness: /home/claude/r6h/h.py with c1–c4.json.

**Passed with no change (no-touch edit):** species, latin, kg, kgEst, len, cnt, rel, priv, sz (cephalopods with and without sz), date, time, tz/tzn, lat/lon/place, depth (including 0), prof, trip/n, tech (Greek, English, "… από στεριά", custom text, gear Δίχτυ), bait/bf/bst/bsrc/bids/rig, bol (head jig), win/winx, snk, vis/visEst, auto/depthSrc, lure, tkLost, line with one ★, lake, spear, miss.
**Passed (one field edited):** kg, len with kgEst (stays an estimate), time (winx/weather reset as designed), species (latin updated), trip (n renumbered). Old records only gain the expected fields: prof:'boat', latin, tz/tzn, src:'app', and empty bait/notes/place.

No P0 found.

## P1

**1. The star counts on a multi-jig line (`line.c`) are deleted by any edit.**
- Where: v4/bite-form.js:994. When the edit form loads, `ln` is built without `c`. Then lnRecord (line 1013) writes `L.c` only `if(ln.c…)`.
- Repro: save a bite with `line:{s:['L2','L2'],st:[1,2],c:{1:2,2:3}}`, open it in edit, press Save without touching anything. `line.c` is gone. The same happens with a rig line (`rig`/`rv`) and when only notes are edited.
- Fix: in the line 994 initialiser add `c:Object.assign({},e.line.c||{})`.

## P2

**2. The `mine` field ("Τα δικά σου" source) is deleted by any edit.**
- Where: bite-form.js:1368. `mineAp` is always null in edit, so the code takes `else delete rec.mine`.
- Repro: bite with `mine:'m1'` → edit → Save → `mine` is undefined.
- Fix: `else if(!e||gUser.pick||gUser.meth||gUser.set) delete rec.mine;`. This keeps `e.mine` unless the gear was changed.

**3. A no-touch edit invents tkw/tks/tkh values.**
- Where: bite-form.js:1329–1330. Weight and size fall back to `x.w[0]` / `x.sz[0]`, and the lure-to-hook link `tkh` is set to `hooks[0]`. This runs even when the record never had these values.
- Repro: bite with `tk:['L1','H1']` and no tkw/tks/tkh, where the tackle has L1 `w:[60]` and H1 `sz:['4']`. Edit → Save → `tkw:{L1:60}, tks:{H1:'4'}, tkh:{L1:'H1'}` are added. A miss with `tk:['L1']` also gains `tkw`. The weight is today's tackle setting, not what was fished.
- Fix: when `e` exists and tk did not change, only use the fallback if `!e.tkw` (and the same for tks and tkh). Otherwise copy `e.tkw`/`e.tks`/`e.tkh` unchanged.

**4. Weight/size/hook data for deleted or hidden tackle is dropped on edit, and the tk order changes.**
- Where: bite-form.js:1328–1331. `keepOther` keeps the id in tk, but `w2`, `s2` and `h2` are built only from `tkItems`, so `tkw`, `tks` and `tkh` lose those ids. Also, keepOther is placed first in the list.
- Repro: `tk:['R1','H1','L1','GONE'], tkw:{L1:60,GONE:100}`, where GONE is not in the tackle list. Edit → Save → `tkw:{L1:60}` and tk becomes `['GONE','R1','H1','L1']`.
- Fix: seed `w2`, `s2` and `h2` from the `e.tkw`/`e.tks`/`e.tkh` entries of the keepOther ids. Rebuild tk in the original `e.tk` order.

## Noted, not counted as bugs (crafted inputs; no current writer produces them)

- If `time` is not zero-padded (`"7:05"`) or `date` is missing, the datetime-local input rejects the value. `submit()` then falls back to `nowLocal()` (line 1288), so the catch is re-dated to *now*.
- A string `lat`/`lon` sets `where` to 'none' (line 247), so the position is erased. In both cases the guard is cheap: parse or normalise the value before filling the field.

---

# Alkyon 1.14.262: form lifecycle review (external, rev6)

I reproduced every bug below in Playwright Chromium against /home/claude/rev6/v4/#log.

## P1-1: Closing the form during «Αναζήτηση καιρού…» saves the catch AND leaves a draft, so you get a duplicate
- **Where:** v4/bite-form.js:707 (`onClose`) and :1354-1358. `saving` only becomes true inside `store()`, so it is still false while the weather lookup runs.
- **Repro:**
  1. Open a new catch with a GPS position and make the weather lookup slow.
  2. Tap Save. The button shows «Αναζήτηση καιρού…».
  3. Tap ✕ (or press Back). `onClose` writes a draft.
  4. Open a new catch and tap «Συνέχεια», then Save.
  5. When the first lookup finishes, `store()` still runs.
- **Result:** 2 identical «Λαβράκι» catches.
- **Fix:** in `onClose`, `if(saved||saving||save.disabled||e) return;`. The submit is already in flight, so it will finish and clear the draft.

## P1-2: Voice auto form keeps saving after the user closes it
- **Where:** v4/bite-form.js:1397, `if(opt.auto) locP.then(function(){ submit(); })`. Nothing checks that the form is still open.
- **Repro:** call `B.biteForm(null,{voice:{species:{disp:'Λαβράκι'},t0:Date.now()},auto:true})` and tap ✕ before GPS resolves.
  - **With a position:** the catch is saved silently about 3 s after the close, and a saved toast appears.
  - **Without a position:** after 8 s an orphan «Να αποθηκευτεί έτσι;» dialog appears for a form that no longer exists. Meanwhile `onClose` has already stored a draft of the same fish. Accepting the dialog and later tapping «Συνέχεια» on the draft gives a duplicate.
- **Fix:** `locP.then(function(){ if(document.body.contains(form)&&!saved&&!sh.el.classList.contains('shhid')) submit(); })`.

## P2-1: A draft from a gear form (longline/net/trap) shows up in the rod form and loses the gear link
- **Where:** v4/bite-form.js:707. `onClose` does not skip `opt.gear`. `bgSave` (:710) and `draftOffer` (:712) both do.
- **Repro:**
  1. Call `B.biteForm(null,{gear:{id:'g1',name:'Παραγάδι Α',type:'ll'}})`.
  2. Type «Συναγρίδα» and tap ✕.
  3. Open a normal «Νέο ψάρι». It offers «Πρόχειρο … Συναγρίδα».
  4. Tap «Συνέχεια», then Save.
- **Result:** the catch is saved with `gear:null` and `tech:''`, so it is now a rod catch.
- **Fix:** in `onClose`, add `||(opt&&(opt.gear||opt.voice||opt.auto))` to the early return. Or store `gear` in the draft and restore it.

## P2-2: «Συνέχεια» on a draft drops the trip link, but the resume path keeps it
- **Where:** v4/bite-form.js:715 (`draftUse`). `d.trip` is ignored. Only `opt.resume` goes through :145 into `opt.trip`.
- **Repro:**
  1. Start a trip T1 (`alkyon-safe` active, id T1).
  2. Open a form, type «Λαβράκι» and tap ✕. The draft has `trip:"T1"`.
  3. End the trip.
  4. Open a new catch, tap «Συνέχεια», then Save.
- **Result:** the catch has `trip:null`. The same steps through hide → reload (the auto-resume) give `trip:"T1"`.
- **Fix:** in `draftUse`, `if(!e&&d.trip&&!trip0) trip0=d.trip;`. :1351 already checks `trip0` against deleted trips.

## Checked and OK
- Double tap on Save gives one catch and one confirmation.
- Undo after close reopens the form with the data and the trip.
- «+ Ίδιο» works, and the toast is removed when a new form opens.
- Hide and visible correctly toggle `open`.
- Reload with `open:1` resumes exactly once. It is not resumed when another sheet or form is open.
- Edit forms never write drafts.
- Delete from edit works.
- Save during the stacked «Να αποθηκευτεί έτσι;» confirmation works.
- «Αλλαγή» right after close does not bring back the locked form.

Minor note, not a form bug: the one-time «Να κρατήσουμε αντίγραφο;» sheet (account.js:126) opens 1.8 s after the first catch. If Undo-after-close is used at that moment, the backup sheet becomes the reopened form's hidden "back" sheet and is silently killed when that form saves.

---

# Alkyon 1.14.262: gear tab review (v4/bite-form.js)
Every bug below was reproduced with Playwright on boat unless the entry says otherwise. "Saved" means the record written to `alkyon-bites`.

## P1
1. **A lure picked after rig + bait keeps all three (L565-567).** Steps: Bait tab → Πολυάγκιστρο → Σαρδέλα, then Lure tab → Min9. The row shows «Min9 + Σαρδέλα». Saved: `rig:multi, bait:Σαρδέλα, tk:[M1], tech:Spinning`, which contradicts itself. `pickBait` removes the lure, but `wiPick` never removes the bait or rig. Fix: in `wiPick`, when a non-TIPK lure goes on, call `clearBait(); rigSel=''; bol=''`.
2. **Preset Undo leaves the AUTO flags in the wrong state (L1125/1130).** Steps: Min9 (AUTO Spinning) → «Ζόκα με σουπιά» preset → Undo. The method label then reads «AUTO · όπως το προηγούμενο», which is wrong. Picking Jig60 afterwards does not change the method, so it saves `tk:[J1], tech:Spinning, auto:['tech']`. Fix: add `wiAutoT, rigAuto, liveAuto, ln, bSrc, bForm, bState` to `prev` and restore them.

## P2
3. **Live tab hides a bait-only rig but still saves it (L1052).** Steps: Bait tab → Πολυάγκιστρο, then Ζωντανό → Γαρίδα. The Live rig grid shows nothing selected. Saved: `rig:multi`. Fix: when you switch tabs, if `rigSel` is not in `rigList(c)`, clear it and its rigAuto method.
4. **The tip row says «το όρισες» but `bol` is not saved (L1165-1167 vs L1317).** Steps: Bait → Σουπιά, then Lure → Head10. The tip row shows «Σουπιά · το όρισες». Saved: no `bol`, so stats count it as "not stated". Fix: in `wiPick`, when `tipOn()` and a bait is set, set `bol='set'`.
5. **AUTO is lost after boat → shore → boat (L1153).** With Tai80 the method is «Tai Rubber» AUTO. Shore clears it, which is correct, but going back to boat leaves «Διάλεξε μέθοδο» and saves `tech:''`. `autoNow` drops `wiAutoT`/`rigAuto` when the value is empty. Fix: on `v===''`, clear only `tech.value` and keep the flags.
6. **The AUTO from «Πολλές στη γραμμή» is mislabelled and goes stale (L961, L1150-1152).** It uses rigAuto with no rig, so the label says «AUTO · από την αρματωσιά». Changing the species from Καλαμάρι to Σουπιά or Φαγκρί leaves «Καθετή με καλαμαριέρες». Saved for Φαγκρί: `tech:'Καθετή με καλαμαριέρες', auto:['tech']`. Fix: give the line its own `lnAutoT` flag and label, and recompute or clear it in `autoNow` when `!lnSq()`.
7. **The needle rig is offered for any species (L802, L557).** Φαγκρί + Βελόνα θράψαλου + Σαρδέλα gives AUTO «Θραψαλιέρες βαθιά». That method is in no boat card, and it is saved for a fish. Fix: in `rigList`, show `needle` only when `cephGrp()==='thr'`.
8. **The same zoka gets two different AUTOs (L548/550 vs L557).** The zoka rig + Σουπιά gives «Καθετή · Βυθού». A Head lure + Σουπιά gives «Ρίψεις · Spinning» on boat. Fix: in `wiTech`, on boat `head` → `autoMap('Ζόκα')`.
9. **Turning off the jig head silently wipes the bait (L566, L1314).** Steps: Ζόκα → Σουπιά → Head10 chip, then Lure tab → tap Head10 off. The bait is cleared and the Bait tab still highlights «Ζόκα». The row shows «Διάλεξε τεχνητό ή δόλωμα». Saved: `tech:'Βυθού'`, labelled AUTO «από την αρματωσιά», with no rig. Fix: keep the bait when `rigSel` is zoka or tenya. If the rig will not be saved, clear the rigAuto method too.
10. **A manual boat-only method survives the switch to shore (L420).** Συρτή αφρού chosen on boat → switch to shore. Saved: `prof:shore, tech:'Συρτή αφρού'`, and no card matches it. Fix: on prof change, if `!methOf(tech.value)` and the value comes from another prof's cards, clear it or flag it «δεν είμαι σίγουρο».

## Checked, no bug
- Editing a saved catch (zoka/head/cuttle/bol; shore float + live prawn) round-trips exactly.
- Collapsed «Αλλαγή» rows show correctly.
- `r-zoka-cut` appears with Σουπιά.
- Sets / Πετονιά work.
- Done/close work.
- Lake/spear reset works.

---

# Alkyon 1.14.262 · New catch mobile QA (360×740 / 390×844, nav bar 48px, EL+EN)

Shots: /home/claude/r6/shots/ (prefix el360-, en390-, en360-, el390-)

## P1
1. **The first-catch backup sheet and the saved toast overlap.** In el360-54-saved-toast.png and el360-55-saved-toast-later.png the toast with 3 buttons sits on top of «Να κρατήσουμε αντίγραφο;». It hides the sheet's text and its main «Δημιουργία λογαριασμού» button. account.js:125 only checks `document.querySelector('.sheet')`. Fix: also wait while `.ncsaved` is showing (or open the sheet after the toast closes).
2. **Generic sheets ignore the Android nav bar.** In el360-54, the «Όχι τώρα» button of the backup sheet ends at y=721, inside the 48px bar (692–740). app.css:115 `.sheet{padding-bottom:var(--safe-b)}` uses only env(). Fix: app.css:13 `--safe-b:max(env(safe-area-inset-bottom,0px),var(--safe-area-inset-bottom,0px))`. That also fixes the app's own tab bar, whose labels sit in the bar zone (en390-54-toast).

## P2
3. **Long species names are cut at 360.** el360-05-longsp shows «Λαγοκέφαλος κιτρι…» and en360-05-longsp shows «Narrow-barred Spa…». el360-06-ceph shows «Θράψαλο κόκκινο (…», and the Latin name is cut too. The input is 156px wide even with `nclong2`, because app.css:1378 reserves `padding-right:160px` for the photo even when it is hidden. Fix: `.bf3 .nchero:not(:has(.ncspi:not([hidden]))){padding-right:68px}`.
4. **«Πετονιά» is promised but not offered.** The Rod & reel row says «Διάλεξε σετ ή «Πετονιά»» (el360-30-gear-squid), but the sheet has no Hand-line option when the user has rods and reels but no sets (el360-42-rod). The row text is at bite-form.js:1179 and the option at bite-form.js:1095, which needs `setIds.length`. Fix: show the same condition in both places.
5. **The Rod & reel sheet shows lure tips.** «💡 Από τα δικά σου ταιριάζουν: DTD Oita…» lists jigs (el360-42-rod). Its subheading «ΜΟΥΛΙΝΕ» also doesn't match the title «μηχανή». Fix: move the tip to the lure sheet and pick one word.
6. **User gear names get half-translated in EN.** A lure named «Καλαμαριέρα Duel EZ-Q» shows as "Squid jigging Duel EZ-Q" in the lure grid and in the Rod & reel tip (en390 run). The probable cause is the method dictionary in i18n-en.js:24, where «Καλαμαριέρα» maps to "Squid jigging". Fix: don't translate inside user-made tackle names.
7. **Labels don't match the buttons.**
   - The note says «Διάλεξε σημείο ή «Χωρίς θέση»», but the button reads «Να μη γραφτεί θέση» (el360-10-when, bite-form.js:248 vs :299).
   - The pest note says «Σημειώθηκε «Το άφησα ελεύθερο»», but the chip reads «Αφέθηκε» (el360-05-longsp, bite-form.js:380).
   - «πάτα το παρακάτω» points to nothing on the Catch tab (bite-form.js:375). Fix: «…στην καρτέλα Εξοπλισμός».
8. **Touch targets under 44px.**
   - «+ από–έως» / "+ from–to" is 70×24 (el360-06-ceph, `.ncblink`).
   - The small size chip «Μεγάλο ›» in the weight field is 76×34 (el360-08-keypad-typed).
   - The Private switch is 46×28 (el360-50-details).
   Fix: `min-height:44px`, or make the whole row tappable.
9. **Repeated and odd labels.**
   - The depth row shows both «ΒΑΘΟΣ, ΒΑΡΙΔΙ…» and «Βάθος, βαρίδι» (el360-20-gear). The sheet title ends in «…» but the sheet has only two fields (el360-44-depth).
   - The bait sheet repeats «ΑΛΛΟ ΔΟΛΩΜΑ / Δόλωμα» (el360-23).
   - "Πόσα ψάρια" / "How many fish" still shows for squid (el360-06-ceph).
   - Units are uppercased as «(KG)/(CM)» (el360-01). Fix: keep units lowercase, e.g. `text-transform:none` on the unit span.
10. **«Δόλωμα στο τεχνητό» sheet.** Μορφή/Κατάσταση appear before any bait is chosen, and «Χωρίς δόλωμα» touches the grid with no gap (el360-40-method). Fix: hide the modifiers until a bait is picked, and add `margin-bottom:10px`.
11. **Details tab is out of line.** Its content is inset about 14px more than the tabs and the Save button (x=30 vs 16), and the photo tiles stop at 330 instead of 344 (el360-50-details, en360-50-details). Fix: use the same pane padding as the Catch tab.

## Checked, OK
- Keypad, «Επόμενο: μήκος» and Save stay above the 48px bar.
- Gear sub-sheets (ncgsheet), jig line, method cards/styles and the delete confirm in edit look fine.
- All 3 toast buttons are 44px tall.
- No untranslated UI strings in EN other than #6. Greek «;» is used correctly.

---

# Alkyon 1.14.262 – check of the code that reads catch records (outside the New catch form)

All bugs were reproduced in Playwright with test records, except #8 (static).

## P1
1. **The trip detail shows Greek techniques in the English UI, and old technique spellings are counted separately.**
   - `v4/log-view.js:338`: the trip's Technique row uses the raw `b.tech`.
   - `v4/log-view.js:356`: each timeline row also uses the raw `b.tech`.
   - Repro (EN): a trip with tech `Καθετή με καλαμαριέρες` and tech `Spinning από στεριά`. The Technique row reads "Καθετή με καλαμαριέρες, Shore spinning, Bottom fishing", and the row "18:00 · Medium… · Καθετή με καλαμαριέρες" stays Greek. In both languages `Spinning από στεριά` is listed apart from `Spinning`.
   - Fix: map each value with `DN(window.techCanon(v))` before removing duplicates (line 338) and when showing it (line 356).

## P2
2. **The trip summary lists a bait under "tried with no fish" even though that bait caught fish.**
   - `v4/tripsum.js:52-53`: `okB` holds the raw bait, while "worked" groups baits with `baitBase`.
   - Repro: catches on `Σαρδέλα` and a lost bite on `Σαρδέλα (κομμάτι)`. Result: `worked.bait=[["European pilchard",5]]` and `tried=["Sardine (piece)",…]`.
   - Fix: use `baitBase(bait)` for both the `okB` key and the lookup.

3. **Lost bites count as catches in the squid-jig stats.**
   - `v4/tackle-view.js:218` (jigStats) and `:243` (rigSheet) filter only `deleted`.
   - The form's `lnRecord` (bite-form.js:1366) saves `line` and `ldep` on lost bites too.
   - Repro: a lost bite with `line:{s:['tk1'],st:[]}` and `ldep:25`. Tackle shows "Squid jigs · what caught (all catches)" with "Line depth 20–40 m: 2" and "No ★: 1".
   - Fix: add `&&!b.miss&&!B.pest(b)` to both filters.

4. **In English a plain bait shows the species name, but the same bait with a form shows the bait name.**
   - `v4/bite-form.js:35`: the EN `dataName` checks `spLatin` first, then `baitEN`.
   - Result: bait `Σαρδέλα` shows "European pilchard" (catch detail, CSV, Stats › Baits), but `Σαρδέλα (κομμάτι)` shows "Sardine (piece)". The same happens with Καλαμάρι ("European squid" vs "Squid (piece)").
   - Fix: give bait fields their own `baitName(v)` that tries `baitEN` first, and use it wherever a bait is shown.

5. **In English the CSV export keeps Greek species names.**
   - `v4/datatools.js:75`: `b.species` is written raw. Bait and technique were translated in nc262, species was not.
   - Repro (EN CSV): rows show `Καλαμάρι` and `Πέρκα`.
   - Fix: `EN&&window.dataName?dataName(b.species):b.species`.

6. **A lake "Πέρκα" catch shows as a sea fish, and stats/records merge it with the sea fish.**
   - `v4/spcanon.js:21-22,29`: the lake-or-sea choice for an ambiguous name uses the current profile (`alkyon-fprof`), not the catch's `b.prof`.
   - Repro (EN, profile boat): a lake catch `Πέρκα` shows as "Painted comber ×2" in the Log list and Stats › Species, and `spKey` puts it under *Serranus scriba*.
   - Fix: pass `b.prof` to `spKey`/`dataName`, and choose LAKE when `prof==='lake'`.

7. **"Compared with your best days" counts records, not fish.**
   - `v4/insights.js:40`: `o.n++` ignores `cnt`, so a ×3 catch counts as "1 catch" and its rank (`score`) is too low.
   - Fix: `o.n+=bc(b)`.

8. **(static) "What worked on similar days" can list the same species twice.**
   - `v4/forecast-view.js:835`: species are counted by raw string, so `Καλαμάρι` and `Squid` become two entries that both show as "European squid".
   - Fix: count by `spKey`, then show with `dataName`.

## Checked, no bug found
- `delUndo`: lost tackle goes back to stock and is taken back on Undo. Trip count and kg are recalculated both times.
- Private catches are kept out of community data (`contrib.js:23`) and out of friends (RLS rule).
- The new CSV columns are right in both languages, and backup keeps all new fields.
- The catch detail is in English for Bait, Technique and Rig. The Greek UI is unchanged.

---

# Angler review: Alkyon 1.14.262 "New catch" (v4/bite-form.js)

Tested in Playwright on :8770, in both EL and EN. GPS was set to Limassol, Kouris dam and Piraeus, with test tackle and a live trip. Every item below was reproduced in the running app.

## P1

**1. Cyprus lake: carp and bass stay "Kept", and there is no rule note at all** (`bite-form.js:372-376`, `minOf`)
- Repro: Lake / dam, GPS at Kouris (34.73, 32.93). Carp 25 cm, bass 35 cm or trout 18 cm all save as Kept with no note.
- The app's own Laws (`laws-local.js:57`) say carp, bass, eel and roach must be released in reservoirs, and trout must be at least 20 cm. A lake catch in Cyprus or Greece shows no "check rules" line either.
- Fix: when `prof==='lake'` and the region is cy, use a reservoir table: carp, bass, eel and roach are released automatically, trout is at least 20 cm, sturgeon at least 70 cm. Otherwise show the generic "check rules" line.

**2. Greece: bluefin tuna and swordfish can be logged as Kept with no warning** (`:374`, `rg==='cy'` only)
- Repro: GPS at Piraeus, Atlantic bluefin tuna 100 cm / 30 kg, then Save. No note appears.
- `laws-local.js:114` (GR) says bluefin tuna, albacore and swordfish are for professionals only, and must be released.
- Fix: use `(rg==='cy'||rg==='gr')`, and add `Thunnus alalunga` for gr.

**3. Spearfishing: an undersized fish is shown as "release it" and saved as Released** (`:376`, `:379`)
- Repro: Spearfishing, White seabream 20 cm. The note says "under the limit, release it. Marked 'I released it'".
- A speared fish can't be released. The catch also drops out of the 5 kg bag count.
- Fix: when `prof==='spear'`, don't set `rel`. Use the text "Under the legal size: it may not be shot". Hide or disable the Released chip for spearfishing.

**4. Greece: no octopus minimum weight**
- Repro: GPS in Greece, Common octopus 0.4 kg. The size chip says "Small" and there is no warning.
- PD 62/2024 (ΦΕΚ Α 176/7-11-2024) bans catching octopus under 750 g anywhere in Greece. The app's Laws don't mention it either.
- Fix: in `law()`, add a weight check for GR (`Octopus vulgaris`, kg < 0.75 shows a warning and marks it released). Also add the rule to `laws-local.js`. Please confirm the decree's wording before shipping.

## P2

**5. A shore angler's bag limit says "per boat"** (`baglimit.js:22`, `bite-form.js:650`)
- Repro: Shore, live trip in Cyprus with 8.5 kg kept, then add 1.5 kg. The note reads "limit 10 kg, or 5 kg + 1 fish, per boat" and the bar says "per boat".
- The Laws have no rule for shore rod fishing (`laws-local.js:22-25` cover only boat, spearfishing and traps).
- Fix: `B.bag.of` returns null for `pf==='shore'`, or the shore wording drops "per boat".

**6. Lake rigs include sea or illegal options** (`:801-802`, `rigList`)
- The Lake Bait tab offers "Multi-hook rig". Cyprus reservoirs allow one rod with one hook (`laws-local.js:56`).
- Fix: change `multi` from `'a'` to `'b'`/`'s'` so lake doesn't get it.

**7. Octopus on a squid jig gets AUTO "Casting · Eging"** (rig/lure → method mapping, `rigTech`/`autoMap`)
- Repro: Shore, Common octopus, lure Egi. The METHOD row shows "Casting · Eging (squid jig)", but shore already has an "Octopus · octopus jig from shore" method.
- The same happens for European squid with zoka + sardine, which gets AUTO "Vertical · Bottom fishing".
- Fix: when `cephKind()` is set, map AUTO to that species' method first (`SQM` / `octo`).

**8. English species search misses common angler names**
- Repro: typing "Common squid" or "calamari" gives no suggestions. Only "European squid" works.
- Fix: add the aliases `common squid` and `calamari` to *Loligo vulgaris* in the species index.

Everything else checked looked correct: Cyprus minimum sizes (sea bream 20, grouper 45, sea bass 25), Cyprus bluefin tuna and swordfish block, toadfish note, the grouper "1 per trip" rule, the spearfishing night/scuba/light note, the flying-squid line of jigs and AUTO method, the lake feeder AUTO, the tenya/tai rubber AUTO, cephalopod size chips, and the EL/EN rig and method names.

---

# Alkyon 1.14.262 · bite-form.js code review (rev6, read-only)

## P1

**1. Cyprus shark/ray warning misses accented Greek names.** `:377`. The regex runs on raw `sp.value` with unaccented stems. "Σαλάχι", "Τρυγόνα", "Βάτος", "Γαλέος" and "Σκυλόψαρο" all test false (checked in node), so there is no warning and no automatic "Το άφησα ελεύθερο".
Fix: test `nrmS(sp.value)`.

**2. Saving before the GPS fix stores the catch without a position.** `:303/1292/1304`. `locP` is awaited only on the voice-auto path (`:1397`). If the user taps a chip and Save within the first seconds, `pos` is null, `sureQ` asks "no position, save?", and "Yes" saves `lat:null`.
Fix: `if(w==='gps'&&!pos){ save.disabled=true; return locP.then(function(){ save.disabled=false; submit(true); }); }`.

## P2

**3. `speciesFill` never sets a latin name.** `:1490`. `latinOf` exists only inside `B.biteForm`, so `typeof latinOf` is always `'undefined'` here and filled-in catches keep `latin:''`.
Fix: expose `B.latinOf` and call it.

**4. "Σουπιοκαλάμαρο" gets cuttlefish size bands.** `:528`. `/σουπι|cuttle/i.test(nm)` wins even when `la` is `Sepioteuthis`, so the chips show weight bands instead of mantle length.
Fix: check the squid genera in `la` first.

**5. Time windows across midnight are blocked as "in the future".** `:617/1290`. At 00:30 with "Από 23:00", `whenDate` defaults to today and Save is blocked.
Fix: in `winSync`, roll to the previous day when date+wA is in the future.

**6. A partly typed time leaves the saved time stale.** `:1288` vs `:1299`. `dt` is read before the synthetic blur that turns "7" into "07:00". With Enter-submit, `rec.time` keeps the old time while `rec.win.a` is "07:00".
Fix: dispatch the blur before `:1288`.

**7. The map overlay can be left behind.** `:275–289`. Back #1 closes `wwBox` (via `inner`) and Back #2 closes the form, but the `.bpov` overlay stays on screen, wired to a dead form.
Fix: remove `ov` in `onClose` and `inner()`.

**8. `quickUndo` leaves the trip count wrong.** `:1478`. It removes the catch but never updates `trip.count`/`kg`; `quickRec` (`:1438`) does update `count`.
Fix: expose store's `recountTrip` and call it.

**9. Object URLs are never revoked.** `drawPh` (`:307`) and the measure strip (`:358`) create new URLs on every redraw, pinning photo blobs.
Fix: revoke them on redraw and close.

**10. Slow on logs with 1000+ catches.** `raw()` runs `JSON.parse` on all of `alkyon-bites` on every call.
- `openPick.draw` (`:1039`, plus `tripBaits`) parses twice per tile tap.
- Every kg/len/species keystroke runs `law` and `barPaint`: 3× `B.bag.of`, plus several `latinOf` linear scans.
- `topSug` calls `latinOf` for each catch with no latin.

Fix: one parse per form open and a memoized `latinOf`.

**11. Latent shadowing (no failure today).** `var st=pane.scrollTop` (`:1022`) hides `st()` inside `draw`. `var sp` in `pfReset` (`:1100`) hides the species input. `dep0` is declared twice. A future `st()` call inside `draw` would throw and be hidden by `try/catch`.
Fix: rename them.

Checked, no defect: XSS (`css3`-sanitised colours, escaped spot names), `bgSave` removal on every close path, the `tkLost` stock round-trip, `dep0` handling, `keepT`/tz, comma decimals, and the `B.ask` double-tap guard.

---

# New user test: New catch, 1.14.262 (EN + EL, 390×844). Shots in /home/claude/r6/shots/

## P1
1. **Closing an edit loses it.** Edit, weight 1.2→2.1, ✕ twice: gone, no question (en-57, en-59). bite-form.js:707 `if(saved||saving||e) return`. Fix: ask "Discard changes?" if anything changed.
2. **EN voice "one and a half kilos" → 0.5 kg.** This is the welcome-screen example (en-64). cards.js:135-142. Fix: NUM + "and a half" = +0.5, like the Greek on line 142.
3. **EN voice fills the species in Greek** ("Γόπα", en-64). cards.js:153 `disp=e[0]`. Fix: English name in EN.
4. **Voice on a filled form mixes data.** Squid was set; I said "τρεις γόπες ένα κιλό και μισό με ψωμί". Squid and ×1 stayed, 1.5 kg and bread were added, toast says "Filled in" (el-11). Fix: replace species and count, or ask first.
5. **"No position, save like this?" on every save without GPS**, even after "Don't save location" (en-14, en-44, en-51). bite-form.js:1258 ignores `w==='none'`. "Fix it" only closes the question. Fix: skip when `w==='none'`, ask once per session, make "Fix it" open When · Where.

## P2
- **Tour about the old form shows to a brand-new user** ("Released… used to be hidden in Details", catches 2–4, en-16). bite-form.js:733 `all.length`. Fix: only if a catch is older than the new form.
- **Rod & Reel says "Hand line · no rod" with a rod picked** (en-35; the record has `tk`). bite-form.js:1179 names only "set" items.
- **Tackle is a one-way trip.** No way back from "Yes, Tackle" (en-30). I had to go Logbook › + › Continue, and the new rod was not picked (en-34). The hint says "Profile › Tackle", the Logbook tab says "Gear". Fix: return banner, pick the new item.
- **With no lures, the generic list is collapsed** under "Any type · no brand" (en-21). bite-form.js:1037 `open:!!lkSel`. Fix: open it, and open Squid & octopus first for squid (the squid picker opened on Bait, en-20).
- **"sea b" in Cyprus lists Black and Giant sea bass first** (en-08). Rank by region.
- **Greek voice misses short-name plurals** ("γόπες"); count and bait are dropped too (el-14). cards.js:164.
- **Keypad hides Save.** Quick log is Next: length › OK › Save › Yes, save (en-10, en-12). The header shows "1,2 kg" in English.
- **Two account prompts in two minutes;** "Keep a backup?" blocks taps right after the first catch (en-16b).
- **The centre button only starts a trip** (el-03). The catch long-press is only in the aria-label.
- **Unclear words:** "+ from–to", "Pick a set", "you picked it", "Show all" with no catches, "no gear set". Greek trip screen says Βάρκα/Στεριά, form says Σκάφος/Ακτή.

## Worked well
Species card, Greek search, bait grid, method filled from the lure, TOTAL (KG) for several fish, Lost bite, delete with Undo, form back after reload.
