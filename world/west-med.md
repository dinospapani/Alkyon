# Region pack research — Central & Western Mediterranean + Iberian Atlantic
Countries: IT, MT, HR, SI, ES, FR, PT (+ short TN/MA note). Research date 15/12/2026.

Conventions
- `'…'` = exact existing app value (Greek string from `app-current.md`). `NEW: <Greek> / <English>` = proposed new value.
- Legal claims: **VERIFIED** = read in an official/legal text (URL given). **UNVERIFIED** = only secondary source or my own knowledge; check before shipping a law note.
- "How common" orderings are angler-practice judgements (market/forum/tackle-shop knowledge), not official statistics, unless a source is given.

## EU baseline that applies to IT, MT, HR, SI, ES, FR (Mediterranean waters)
| Rule | UI effect | Source | Status |
|---|---|---|---|
| Recreational fishing may not use towed nets, surrounding nets, dredges, gillnets, trammel nets, combined bottom-set nets; no longlines for highly migratory species (Art. 17(1)) | Hide **Net** in Gear for all Med EU countries; warn **Longline** when species is tuna/swordfish/albacore | Reg. (EC) 1967/2006 Art. 17 — https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32006R1967 | VERIFIED (read via summary of the text) |
| Sale of recreational catch banned (Art. 17(3)) | Info only | same | VERIFIED |
| Spearguns banned with underwater breathing apparatus or at night, sunset→sunrise (Art. 8 restriction applied to recreational by Art. 17(5)); a Maltese source quotes the same rule from Reg. (EU) 2019/1241 | Spear: hide/warn night times; no "scuba" option | same; https://www.divinginfo.mt/provision-banning-fishing-with-lights-in-bays-and-harbours-repealed-octopi-and-cuttlefish-under-increased-treaths/ | VERIFIED (1967/2006), 2019/1241 article number UNVERIFIED |

This baseline means the existing CY/GR rule "no spearfishing at night, no scuba" can be reused for all EU Med countries; national texts below add detail.

---

### Italy (IT)

1. **Fishing types used**
   - Shore (very common: surfcasting, spinning, rockfishing/light game, eging, float).
   - Boat (very common: bolentino, traina, vertical jigging, drifting al tonno).
   - Spearfishing (very common, Italy is a spearfishing heartland; app's spear technique names already come from Italian).
   - Lake / river (common: carpfishing, trout in rivers/streams, black bass, pike, wels catfish in the Po).
   - Kayak (growing; kayak fishing is a recognised scene — UNVERIFIED popularity).
   - Ice: no.

2. **Method cards, in order**

   **Boat**
   | Card | Technique (local name) | App value |
   |---|---|---|
   | Vertical (Καθετή) | Bolentino (bottom bait from drifting/anchored boat) | `'Βυθού'` (label IT: "Bolentino") |
   | | Bolentino di profondità (deep, often electric reel) | `'Καθετή βαθιά'` |
   | | Vertical jigging | `'Jigging'` |
   | | Slow pitch / slow jigging | `'Slow jigging'` |
   | | Light jigging | `'Light jigging (LJ)'` |
   | | Kabura / tai rubber | `'Tai Rubber'` |
   | | Inchiku | `'Inchiku'` |
   | | Tenya | `'Tenya'` |
   | | Sabiki / "mitraglietta" (catching live bait) | `'Τσαπαρί'` |
   | | Vivo calato (live bait dropped) | `'Καθετή με ζωντανό'` |
   | Trolling (Συρτή) | Traina costiera con artificiali | `'Συρτή αφρού'` |
   | | Traina col vivo | `'Συρτή με ζωντανό'` |
   | | Traina con piombo guardiano (= Greek φύλακας, exact equivalent) | `'Συρτή με φύλακα'` |
   | | Traina con affondatore (downrigger) | `'Συρτή με downrigger'` |
   | | Traina di profondità / con monel / con piombo | `'Συρτή βυθού'` |
   | | Traina d'altura (tuna, albacore, billfish) | NEW: `Συρτή ανοιχτής θάλασσας (big game) / Offshore big-game trolling` |
   | | Traina ai calamari | `'Συρτή καλαμαριών'` |
   | Chumming (NEW card or put under Float) | **Drifting al tonno** (anchored/drifting boat, sardine chum, bait drifts in the slick) | NEW: `Μαλάγρα για τόνο (drifting) / Tuna chumming (drifting)` |
   | Casting (Ρίψεις) | Spinning dalla barca | `'Spinning'` |
   | | Eging dalla barca | `'Καλαμαριέρα'` |
   | | Popping / stickbait (tuna, amberjack) | `'Popping / stickbait'` |
   | | Light game | `'Light / ultralight'` |
   | Squid card (existing SQM) | Totanara (deep flying-squid jigs) | `'Θραψαλιέρες βαθιά'` |
   | | Eging / tip run | `'Καλαμαριέρα'`, `'Tip run'` |
   | Octopus | Polpara (weighted crab-shaped lure dragged on bottom) | `'Σαλαγκιά'` (label IT: "Polpara") |

   **Shore**
   | Card | Technique | App value |
   |---|---|---|
   | Bottom / surf | Surfcasting | `'Surf casting'` |
   | | Beach ledgering (light surf, short casts) | `'Surf casting'` (style) — or NEW: `Ελαφρύ surf (beach ledgering) / Beach ledgering` |
   | | Pesca a fondo dagli scogli | `'Βυθού'` |
   | | Feeder | `'Feeder'` |
   | Casting | Spinning (spigola, serra, lampuga) | `'Spinning'` |
   | | Rockfishing (soft plastics/texas among rocks for scorpionfish, wrasses, groupers) | `'Texas / Carolina'` + `'Light / ultralight'` |
   | | Light game / LRF | `'Light / ultralight'` |
   | | Eging da terra | `'Καλαμαριέρα'` |
   | | Shore jigging | `'Jigging'` |
   | Pole & float | Pesca all'inglese | `'Εγγλέζικο (waggler)'` |
   | | Bolognese | `'Μπολονέζ'` |
   | | Canna fissa / roubaisienne | `'Απίκο'` |
   | | Galleggiante con vivo | `'Ζωντανό δόλωμα'` |
   | | Bombarda (casting float with bread/lure for mullet, garfish) | `'Πεταχτάρι με ψωμί'` (label "Bombarda") |
   | Octopus | Polpara da riva | `'Χταποδιέρα από ακτή'` |

   **Lake / river** (keep existing lake cards; add River platform)
   | Card | Technique | App value |
   |---|---|---|
   | Bottom | Carpfishing (boilies, hair rig, rod pod) | `'Hair rig'`, `'Feeder / κυπρίνος'`, `'Method feeder'` |
   | | Pesca a fondo (catfish/siluro in Po) | `'Βυθού με δόλωμα'` |
   | | Siluro: clonk / vertical | NEW: `Clonk (γατόψαρο) / Clonk (catfish)` |
   | Casting | Spinning (trota, luccio, persico, black bass) | `'Spinning'`, `'Μικρό spinner (πέρκα)'`, `'Soft plastic (black bass)'` |
   | | Pesca a mosca | `'Fly fishing'` |
   | Float | Passata / bolognese in river, inglese in lake | `'Με πλωτήρα'`, `'Waggler'` |
   | (river) | Pesca a tocco / camolera (trout, natural bait drifted) | NEW: `Δόλωμα στο ρεύμα (ποτάμι) / Drift bait (river, trout)` |

   **Spearfishing**: existing list is already Italian-based: aspetto = `'Αναμονή'`, agguato = `'Περιπλάνηση'`, tana = `'Τρύπες και φωλιές'`, caduta = `'Βουτιά από πάνω (πτώση)'`, pesca in acqua libera/in blu = `'Βαθιά κατάδυση'`, pesca nella risacca = `'Στον κυματισμό'`. Show Italian names as labels.

3. **Baits**
   - Boat/shore: coreano `b-worm`, americano (Glycera) NEW `Αμερικάνικο σκουλήκι / American worm (Glycera)`, bibi (Sipunculus) NEW `Σιπούνκουλος (bibi) / Peanut worm (bibi)`, arenicola NEW `Αρενικόλα / Lugworm`, cannolicchio NEW `Σωλήνας / Razor clam`, gamberetto `b-prawn`, cozza `b-mussel`, sarda `b-sardine`, calamaro/totano `b-squid`/`b-flying`, granchio `b-crab`, pane `b-bread`.
   - Live: aguglia `b-garfish`, sugarello `b-horsemack`, boga `b-bogue`, calamaro vivo `b-squid`, cefalo `b-mullet`, occhiata `b-saddled`.
   - Lake/river: bigattini `b-maggot`, mais `b-corn`, boilies `b-boilie`, pellets `b-pellet`, lombrico `b-worm`, pane `b-bread`, pesciolino morto `b-sardine` (Νεκρό ψαράκι).

4. **Rigs & lure types**
   - Rigs that matter: `multi` (bolentino paternoster), `keeper` (piombo guardiano), `float` (incl. "palloncino" balloon for tuna), `surf`, `bomb` (bombarda), `feeder` (hair rig), `thieves`, `free`.
   - Lure KINDS that matter: `jig`, `slow`, `tai` (kabura), `inch`, `egi`, `octo` (polpara), `soft`, `head`, `minnow`, `pencil`, `popper`, `troll`, `skirt`, `spoon`, `spin`, `sabiki`.
   - NEW lure kinds: `fly` `Τεχνητή μύγα / Artificial fly` (pesca a mosca).

5. **Legal constraints that change the UI**
   | Rule | UI action | Source | Status |
   |---|---|---|---|
   | Spearfishing only on breath-hold, no breathing apparatus (Art. 128 bis) | Spear: no scuba | DPR 1639/1968 — https://www.edizionieuropee.it/law/html/3/zn16_01_020.html | VERIFIED |
   | Spearfishing banned sunset→sunrise; not within 500 m of bathing beaches, 100 m of nets/installations (Art. 129) | Spear: warn if night time; warn near beach | same | VERIFIED |
   | Speargun loaded only underwater | Info | same | VERIFIED |
   | Diver float with red flag/white diagonal stripe, stay ≤50 m (Art. 130) | Info | same | VERIFIED |
   | Speargun banned for under-16s | Spear: info | https://www.studiocataldi.it/articoli/31318-vademecum-della-pesca-sportiva-per-un-estate-serena.asp | UNVERIFIED (legal blog; article number not confirmed) |
   | Light sources banned in sport fishing except the spearfisher's torch (Art. 140 f) | **Warn** any light-assisted squid/cephalopod method from boat (e.g. night totanara with lamp) | DPR 1639/1968 | VERIFIED |
   | Max 5 rods per angler; max 200 hooks of longline per boat; max 2 pots per boat (Art. 140) | Gear: allow longline/trap but warn on limits | same | VERIFIED |
   | 5 kg/day total of fish, molluscs, crustaceans, except a single fish over 5 kg; max 1 grouper/day (Art. 142) | Bag-limit amber note; grouper 1/day | same | VERIFIED |
   | Keep ≥500 m from professional fishing boats (Art. 139) | Info | same | VERIFIED |
   | Bluefin tuna: competitions/training only catch-and-release, authorised by Maritime Authority (2025 notice); recreational retention closes when quota is used | Tuna species: warn "C&R / authorisation" | MASAF note 25/03/2025 — https://www.fipsas.it/images/doc/federazione/CIRCOLARE_PESCA_SPORTIVA_2025_signed.pdf | VERIFIED for competitions; general recreational retention rules UNVERIFIED |
   | Online recreational sea-angler registration (DM 6/12/2010) | Info | studiocataldi (above) | UNVERIFIED whether still mandatory |
   | Freshwater: regional laws (licence, live-fish bait bans, trout zones) | Do not hard-code; regional | — | UNVERIFIED |

6. **Name clashes / translation traps**
   - **"Drifting"** in Italy = tuna chumming from a stationary/drifting boat. App `'Drifting'` = boat drifting with bottom/vertical gear. For IT show app `'Drifting'` as "Scarroccio / pesca in deriva" and use the NEW tuna-chumming value for "drifting al tonno".
   - **Bolentino** = bait on bottom from a boat (paternoster), not jigging.
   - **Rockfishing** = lure fishing for rock-dwelling fish with soft plastics, not "any fishing from rocks".
   - **Light game** = umbrella for LRF + light eging; maps to `'Light / ultralight'`.
   - **Traina** = trolling (Συρτή); **piombo guardiano** = φύλακας (exact match, good label).
   - **Polpara** = octopus lure, not "octopus pot".
   - **Inglese** = waggler; **canna fissa** = pole (απίκο).

---

### Malta (MT)

1. **Fishing types used**: Shore (very common; studied: paternoster bottom rig and fixed-float pole lead), Boat (common: bottom, trolling for lampuki/dolphinfish and tuna, squid jigging at night), Spearfishing (common), Lake/river: practically none. Kayak: minor.

2. **Method cards, in order**
   - **Shore**:
     - Bottom/surf: paternoster rig, bottom (most common: 56.5% of competition events) → `'Βυθού'`. Running ledger → `'Βυθού'`.
     - Pole & float: fixed-float pole (most common for hobby anglers by day) → `'Απίκο'`. Running float → `'Με πλωτήρα'`. Mullet bolognese → `'Μπολονέζ'`. Free hook at night → `'Πεταχτάρι (πετονιά χειρός)'`.
     - Casting: LRF → `'Light / ultralight'`. Spinning → `'Spinning'`. Eging → `'Καλαμαριέρα'`.
     - Source for shore ordering: Frontiers in Marine Science 2019 study of Maltese shore angling — https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2019.00390/full (peer-reviewed, not official).
   - **Boat**:
     - Trolling (lampuki/dolphinfish, tuna, amberjack) → `'Συρτή αφρού'`, `'Συρτή με ζωντανό'`.
     - Vertical → `'Βυθού'`, `'Jigging'`, `'Slow jigging'`.
     - Squid (night, from boat) → `'Καθετή με καλαμαριέρες'`, `'Καλαμαριέρα'`.
     - Big game (tuna) → NEW big-game trolling; chumming → NEW tuna chumming.
   - **Spear**: existing list.
   - Maltese local names (e.g. "tal-qasba" = with rod) — UNVERIFIED; show English labels only.

3. **Baits**
   - Shore: Korean worm `b-worm` (most popular), shrimp `b-prawn`, bristle worm (Eunice, night) NEW `Ευνίκη (μεγάλο θαλάσσιο σκουλήκι) / Bristle worm (Eunice)`, bread `b-bread`, maggots `b-maggot` (add to marine shore list), cephalopod pieces `b-squid`/`b-octopus`, oily fish `b-sardine`/`b-mackstrip`. Mud shrimp NEW? (banned by two clubs; skip). Source: Frontiers study.
   - Boat: `b-squid`, `b-sardine`, `b-prawn`. Live: `b-bogue`, `b-horsemack`, `b-squid`.

4. **Rigs & lure types**: `multi` (paternoster), `float`, `apiko`, `bomb`, `single`. Lures: `egi`, `troll`, `skirt`, `minnow`, `jig`, `soft`, `head`, `pencil`.

5. **Legal constraints**
   | Rule | UI action | Source | Status |
   |---|---|---|---|
   | EU baseline (no nets, night/scuba spearfishing ban, no sale) | as baseline | EU 1967/2006 | VERIFIED |
   | Regulation banning lights for fishing in bays and harbours repealed (LN 26/12/2025); lampara fishing still needs a permit | **Do not** warn squid/light methods in MT | https://www.divinginfo.mt/provision-banning-fishing-with-lights-in-bays-and-harbours-repealed-octopi-and-cuttlefish-under-increased-treaths/ | UNVERIFIED (news site; LN number not checked on legislation.mt) |
   | No licence required for recreational (shore) fishing; competition catch only sold for charity | Info | Frontiers 2019 study | UNVERIFIED (secondary, 2019) |
   | Boat owners can get an annual recreational bluefin tuna permit, season June–October | Tuna: warn "permit required" | Frontiers 2019 study | UNVERIFIED (secondary) |

6. **Name traps**: "Lampuki" = dolphinfish (Coryphaena hippurus), commercially caught under FADs ("kannizzati"); recreational = trolling. Don't label FAD fishing as a recreational method.

---

### Croatia (HR)

1. **Fishing types used**: Boat (very common: kančenica bottom handlines, panula trolling, squid jigging at night), Shore (common: odmet, rod bottom fishing, spinning, LRF, eging), Spearfishing (very common, licence-based), Lake/river (common inland: carp, pike, catfish, trout — separate freshwater law), Kayak (minor).

2. **Method cards, in order** (legal gear terms from NN 48/2026, Art. 5; VERIFIED)

   **Boat**
   | Card | Technique (HR) | App value |
   |---|---|---|
   | Vertical | **Kančenica** (bottom hand line from boat) | `'Βυθού'` (Gear = hand line) |
   | | Štap s rolom na dnu (rod bottom fishing) | `'Βυθού'` |
   | | Vertical jigging / slow jigging | `'Jigging'`, `'Slow jigging'` |
   | | Lignje / glavonošci: povraz s kukom (squid line, max 3 jigs) | `'Καθετή με καλαμαριέρες'` |
   | Trolling | **Panula** (= "povlačni povraz", hand trolling line) | `'Συρτή αφρού'` (Gear = hand line) |
   | | Panula with live bait/squid | `'Συρτή με ζωντανό'` |
   | | Big game (tuna, ≥30 lb gear) | NEW big-game trolling; NEW tuna chumming (HR: "brumiranje" — UNVERIFIED term) |
   | Casting | Spinning, eging, popping | `'Spinning'`, `'Καλαμαριέρα'`, `'Popping / stickbait'` |
   | Octopus | Octopus lure dragged on bottom | `'Σαλαγκιά'` |

   **Shore**
   | Card | Technique (HR) | App value |
   |---|---|---|
   | Bottom | **Odmet** (thrown bottom hand line) | `'Πεταχτάρι (πετονιά χειρός)'` (exact match) |
   | | Štap na dnu / surfcasting | `'Βυθού'`, `'Surf casting'` |
   | Casting | Spinning, LRF, eging (lignje s obale) | `'Spinning'`, `'Light / ultralight'`, `'Καλαμαριέρα'` |
   | Float | Plovak (float), bolognese for cipal/mullet | `'Με πλωτήρα'`, `'Μπολονέζ'` |
   | Special | **Trapula** (device for the giant sea worm Eunice, needs licence) | NEW: `Συλλογή μεγάλου σκουληκιού (trapula) / Bait-worm trap (trapula)` — or just leave out (bait collection, not a catch) |

   **Spear**: existing list (HR terms not verified; show English/Greek).

   **Lake/river**: keep existing lake cards; add River platform (Sava/Drava/Danube catfish, pike, zander; Gacka/Kupa trout fly fishing).

3. **Baits**
   - Boat/shore: srdela `b-sardine`, lignja `b-squid`, kozica `b-prawn`, dagnja `b-mussel`, crv (Korean/other worms) `b-worm`, veliki morski crv (Eunice) NEW Eunice tile, kruh `b-bread`, rak `b-crab`, gavun? (sand smelt — no tile; UNVERIFIED usage).
   - Live: lignja `b-squid`, gira/menola `b-picarel`, bukva `b-bogue`, šarun `b-horsemack`, iglica `b-garfish`.

4. **Rigs & lure types**: `multi` (kančenica paternoster), `single`, `keeper`, `float`, `thieves`. Lures: `egi`, `troll`, `skirt`, `jig`, `slow`, `minnow`, `pencil`, `popper`, `octo`, `soft`, `spoon`.

5. **Legal constraints** (Pravilnik o sportskom i rekreacijskom ribolovu na moru, NN 48/2026 — https://narodne-novine.nn.hr/clanci/sluzbeni/full/2026_05_48_592.html, all VERIFIED unless marked)
   | Rule | UI action | Status |
   |---|---|---|
   | Licence required (recreational or sport; 1/3/7/150 days or annual). Only sport-licence holders may spearfish (max 2 guns) | Info "licence required"; spear: "sport licence" note | VERIFIED (also https://www.gov.hr/en/marine-recreational-and-sport-fisheries/1542) |
   | Max 2 each of odmet, kančenica, panula, trapula; squid line max 3 jigs/baits per line (Art. 7(1)) | Warn on counts | VERIFIED |
   | Set longline ≤100 hooks, ≤3 pots, 1 spear (osti), artificial light only with a special licence (Art. 5(2), 7(2)) | Longline/trap: warn "special licence"; light: warn | VERIFIED |
   | Artificial light for cephalopod hook lines banned 1 March–30 September (Art. 8(5)) | Squid with light: warn in that period | VERIFIED |
   | Electric/hydraulic reels ≤800 W (Art. 8(6)) | Info | VERIFIED |
   | Collecting marine organisms with diving apparatus banned (Art. 8(7)); no towing diver / no underwater scooter (Art. 9(2)) | Spear: no scuba / no scooter | VERIFIED |
   | Big-game gear (rod or reel ≥30 lb) needs special licence; circle hooks with natural bait (Art. 10) | Big-game technique: warn licence + circle hook | VERIFIED |
   | Bluefin only trophy recreational / quota competitions; 1 fish/boat/day in competitions (Art. 8(13), 14(9)) | Tuna: warn | VERIFIED |
   | Per-angler caps: octopus 2, groupers 1 total, giant worm 2, sharks/rays 0 (Art. 11(4)); shellfish 2 kg, mussels 5 kg (Art. 8(9)) | Species bag notes | VERIFIED |
   | Daily kg limit set in the Fisheries Act (rulebook defers to it); commonly cited as 5 kg | Bag note | UNVERIFIED (Act not read) |
   | Night spearfishing ban: not in the rulebook; follows from EU 1967/2006 | Spear: night warn | VERIFIED via EU baseline |
   | Protected areas (national parks, nature parks) need special permit or are closed (Art. 13) | Map-zone warning | VERIFIED |

6. **Name traps**
   - **Tunj** = tuna (fish). The user's "tunj" as a technique is probably **tunja** (hand line); legal term is "povraz". Don't create a technique called "tunj". (tunja meaning: UNVERIFIED.)
   - **Panula** = trolling hand line, not a lure type.
   - **Odmet** (shore, thrown) vs **kančenica** (boat, vertical bottom line) — both hand lines; the law counts them separately.
   - **Feral** = light/lamp (not "wild").

---

### Slovenia (SI)

1. **Fishing types used**: Shore (common; licence-free), Boat (common; licence needed), Spearfishing (only via federation clubs, small), Lake/river (very common inland: trout/grayling fly fishing on Soča, carp, pike — separate freshwater licence system), Kayak (minor).

2. **Method cards, in order**
   - **Boat**: Vertical `'Βυθού'`, `'Jigging'`; Trolling `'Συρτή αφρού'`; Squid `'Καθετή με καλαμαριέρες'`, `'Καλαμαριέρα'`; Casting `'Spinning'`.
   - **Shore**: Bottom `'Βυθού'`, `'Surf casting'`; Float `'Με πλωτήρα'`, `'Μπολονέζ'`; Casting `'Spinning'`, `'Light / ultralight'`, `'Καλαμαριέρα'`.
   - **River/lake** (priority over sea for SI): Fly fishing (muharjenje) `'Fly fishing'`; spinning `'Spinning'`, `'Μικρό spinner (πέρκα)'`; carp `'Feeder / κυπρίνος'`, `'Hair rig'`; float `'Με πλωτήρα'`.
   - **Spear**: existing list.

3. **Baits**: Sea: `b-worm`, `b-prawn`, `b-mussel`, `b-sardine`, `b-squid`, `b-bread`. **No live fish** (see law). Freshwater: `b-maggot`, `b-corn`, `b-worm`, `b-boilie`, `b-bread`.

4. **Rigs & lure types**: `multi` (max 3 hooks), `single`, `float`, `bomb`. Lures: `egi`, `soft`, `minnow`, `spoon`, `spin`, NEW `fly`.

5. **Legal constraints**
   | Rule | UI action | Source | Status |
   |---|---|---|---|
   | Daily or weekly licence required for boat fishing; shore fishing exempt | Info | https://spot.gov.si/sl/dejavnosti-in-poklici/dejavnosti/rekreacijski-morski-ribolov | VERIFIED (gov portal) |
   | Max 2 lines, each ≤3 hooks (or 3 cephalopod jigs); treble "pull" hook banned | Warn on counts; rigs: cap `multi` at 3 | same | VERIFIED |
   | 5 kg/day, or one fish >5 kg, or two fish together >5 kg | Bag note | same | VERIFIED |
   | **Live vertebrates as bait banned** | **Hide Live bait tab (fish) and live-fish techniques** (`'Ζωντανό δόλωμα'`, `'Συρτή με ζωντανό'`, `'Καθετή με ζωντανό'`, `'Ζωντανό ψαράκι με φελλό'`) or show amber "banned in SI" | same | VERIFIED |
   | Underwater breathing devices banned | Spear: no scuba | same | VERIFIED |
   | Bathing areas closed to fishing 1 May–30 Oct; ≥50 m from marked nets; not in ports | Map/info | same | VERIFIED |
   | Spearfishing: only members of a club in the Sea Sport Fishing Federation, annual permit; banned sunset→sunrise; battery torches allowed; no scuba (and not from a boat carrying one); 10 L buoy; 5 kg/day; catch booklet | Spear: warn night; info "club permit" | https://spot.gov.si/en/activities-and-professions/activities/sea-sport-fishing-with-a-spear-gun | VERIFIED |

6. **Name traps**: "Ribolov s podvodno puško" = spearfishing; "prostočasni ribolov" = recreational fishing. "Muharjenje" = fly fishing.

---

### Spain (ES)

1. **Fishing types used**: Shore (very common: surfcasting, rockfishing, spinning, eging, "corcho" float), Boat (very common: fondo, curricán, jigging, chambel), Spearfishing (very common; licensed by regions), Lake/river (very common: black bass (Spain is Europe's main bass country), carp/carpfishing, wels catfish (Ebro, Mequinenza/Caspe), pike, zander, trout fly fishing), Kayak (common; "kayak de pesca" — UNVERIFIED frequency).

2. **Method cards, in order**

   **Boat**
   | Card | Technique (ES) | App value |
   |---|---|---|
   | Vertical | **Fondo** / pesca a fondo (bottom bait) | `'Βυθού'` |
   | | Pesca con **volantín** (hand-line bottom rig; legal gear term) | `'Βυθού'` (Gear = hand line) |
   | | **Chambel** (multi-hook paternoster) | `'Βυθού'` + rig `multi` (label ES "Chambel") |
   | | Jigging / slow jigging / light jigging | `'Jigging'`, `'Slow jigging'`, `'Light jigging (LJ)'` |
   | | Tai rubber / inchiku / tenya | existing values |
   | | Pesca de profundidad (deep, electric reel) | `'Καθετή βαθιά'` |
   | | Vivo al fondo | `'Καθετή με ζωντανό'` |
   | Trolling | **Curricán** de superficie | `'Συρτή αφρού'` |
   | | Curricán de fondo | `'Συρτή βυθού'` |
   | | Curricán con vivo | `'Συρτή με ζωντανό'` |
   | | Curricán de altura (tuna, marlin — Canaries, Balearics) | NEW big-game trolling |
   | Chumming | **Brumeo** (chum with small pelagics, bait drifts — = Italian drifting) | NEW tuna chumming (legal term "brumeo" allowed) |
   | Casting | Spinning / popping / eging (potera) | `'Spinning'`, `'Popping / stickbait'`, `'Καλαμαριέρα'` |
   | Squid | Potera (squid jig) vertical / eging / tip run | `'Καθετή με καλαμαριέρες'`, `'Καλαμαριέρα'`, `'Tip run'` |
   | Octopus | Pulpera | `'Σαλαγκιά'` |

   **Shore**
   | Card | Technique | App value |
   |---|---|---|
   | Bottom/surf | **Surfcasting** | `'Surf casting'` |
   | | Fondo desde escollera/roca | `'Βυθού'` |
   | Casting | Spinning (lubina, anjova) | `'Spinning'` |
   | | **Rockfishing** / light rock fishing | `'Light / ultralight'`, `'Texas / Carolina'` |
   | | Eging desde costa | `'Καλαμαριέρα'` |
   | | Shore jigging | `'Jigging'` |
   | Float | Pesca al **corcho** / a boya (sargo, lisa, dorada) | `'Με πλωτήρα'` |
   | | Boya con vivo | `'Ζωντανό δόλωμα'` |
   | | Inglesa / boloñesa / caña enchufable (pole) | `'Εγγλέζικο (waggler)'`, `'Μπολονέζ'`, `'Απίκο'` |
   | Octopus | Pulpera desde costa | `'Χταποδιέρα από ακτή'` |

   **Lake / river** (high priority for ES)
   | Card | Technique | App value |
   |---|---|---|
   | Casting (first for ES) | Black bass: vinilos, Texas/Carolina/Ned, drop shot | `'Soft plastic (black bass)'`, `'Texas / Carolina / Ned'`, `'Drop shot'` |
   | | Superficie: frog, popper | `'Επιφάνειας (topwater)'` |
   | | Spinning lucio/lucioperca/trucha (cucharilla) | `'Spinning'`, `'Μικρό spinner (πέρκα)'` |
   | | Pesca a mosca (seca, ninfa, streamer) | `'Fly fishing'` |
   | Bottom | **Carpfishing** (boilies, hair rig) | `'Hair rig'`, `'Feeder / κυπρίνος'`, `'Method feeder'` |
   | | Siluro: fondo / boya (subfloat) / clonk | `'Βυθού με δόλωμα'`, NEW `Clonk (γατόψαρο) / Clonk (catfish)` |
   | Float | Coup / inglesa | `'Με πλωτήρα'`, `'Waggler'` |

   **Spear**: espera = `'Αναμονή'`, aguachón/agachón (lie-in-wait on bottom) = `'Αναμονή'`, al agujero / a la cueva = `'Τρύπες και φωλιές'`, a la caída = `'Βουτιά από πάνω (πτώση)'`, recorrido/acecho = `'Περιπλάνηση'`, pesca en azul = `'Βαθιά κατάδυση'`. (Spanish labels: common usage, UNVERIFIED.)

3. **Baits**
   - Sea: coreana `b-worm`, americana NEW Glycera, gusana/titas (Hediste) `b-bloodworm`, navaja NEW razor clam, mejillón `b-mussel`, gamba `b-prawn`, sardina `b-sardine`, calamar `b-squid`, cangrejo `b-crab`, **masilla** (bread+sardine paste for sargo/dorada) `b-bread` (label ES "Masilla / pan"), caballa `b-mackerel`.
   - Live: boga `b-bogue`, caballa `b-mackerel`, jurel `b-horsemack`, lisa `b-mullet`, calamar vivo `b-squid`, gamba viva `b-prawn`.
   - Freshwater: maíz `b-corn`, boilies `b-boilie`, pellets `b-pellet`, lombriz `b-worm`, asticot `b-maggot`, pan `b-bread`. **No fish bait in Aragón** (see law).

4. **Rigs & lure types**
   - Rigs: `multi` (chambel/paternoster), `surf`, `float` (corcho), `bomb`, `feeder`, `keeper`, `free`, `single`. NEW rig `Αρματωσιά γατόψαρου (subfloat) / Catfish subfloat rig` (Ebro).
   - Lures: `soft`, `head`, `crank`, `jerk`, `spin`, `vib`, `pencil`, `popper`, `minnow`, `jig`, `slow`, `egi` (potera), `octo` (pulpera), `troll`, `skirt`.
   - NEW lure kinds: `fly` `Τεχνητή μύγα / Artificial fly`; `frog` `Βατραχάκι / Frog` (bass topwater); `swim` `Swimbait / shad` (optional; can stay in `soft`).

5. **Legal constraints** — sea: State rules for exterior waters (RD 347/2011); interior waters and licences are regional (Autonomous Communities).
   | Rule | UI action | Source | Status |
   |---|---|---|---|
   | Permitted boat gear: línea de mano, caña, curricán, volantín, potera only; carrying/using professional gear prohibited | **Hide Longline, Net, Trap** for ES boat | RD 347/2011 Art. 11 — https://www.mapa.gob.es/en/pesca/temas/pesca-maritima-de-recreo/prohibiciones-y-artes ; https://boe.es/buscar/pdf/2011/BOE-A-2011-6099-consolidado.pdf | VERIFIED |
   | Any artificial attraction, explicitly lights, prohibited, except "brumeo" with small pelagics | **Warn** squid/light methods with lamp; allow chumming technique | same | VERIFIED |
   | Max 2 electric reels per boat | Info | same | VERIFIED |
   | ≥300 m from professional boats; ≥500 m for tuna with rod | Info | same | VERIFIED |
   | Only species listed in Annex I may be caught | Species warning if not in list (needs data) | same | VERIFIED |
   | Bluefin tuna (Annex II): specific 3-year authorisation kept on board; monthly catch/release declaration (first 5 days of month) | Tuna: warn "authorisation + declaration" | RD 347/2011 Art. 10 (BOE consolidated) | VERIFIED |
   | Daily catch limit: ministry may set per zone (Art. 5.1); kg limits vary by region | Bag note: regional | BOE consolidated | VERIFIED (no national number) |
   | Spearfishing: banned sunset→sunrise; no loaded gun out of water; no electric/explosive tips; no lights except handheld torch; no hydro-sleds; cannot carry spear gear + breathing apparatus on board; only manual/mechanical harpoon | Spear: night warn, torch allowed, no scuba | MAPA page (above) | VERIFIED |
   | Spear diver marks position with buoy, stays within 25 m (Art. 15) | Info | BOE consolidated | VERIFIED |
   | Spearfishing minimum age (16 commonly) | Info | regional | UNVERIFIED |
   | Freshwater invasive species (Ley 42/2007 Art. 64 ter as amended by Ley 7/2018): fishing allowed only inside mapped areas they occupied before the law; elsewhere control/eradication | Lake: black bass/carp/catfish notes by region | https://www.congreso.es/constitucion/ficheros/leyes_espa/l_007_2018.pdf | VERIFIED |
   | Aragón: siluro, black bass, carp, bleak — voluntary catch-and-release only in Annex XII areas; elsewhere must not be returned, kill immediately; pike same outside Gállego stretches | **Warn on release** for these species in Aragón (catch form "released" toggle) | https://www.aragon.es/-/que-y-cuanto-pescar | VERIFIED |
   | Aragón: **fish (live or dead) as bait banned**; trout waters 1 rod, artificial lures with single barbless hook, natural bait banned; cyprinid waters 2 rods | **Hide Live bait + dead-fish bait in lake** (Aragón; likely similar in other regions — UNVERIFIED) | https://www.aragon.es/-/como-pescar | VERIFIED (Aragón only) |

6. **Name traps**
   - **Curricán** = trolling; **cacea** = also trolling (Andalusia/Canaries).
   - **Brumeo** = chumming = Italian "drifting"; app `'Drifting'` (boat drift) in ES should be labelled "Pesca a la deriva".
   - **Fondo** = bottom; **volantín** = hand-line bottom rig; **potera** = squid jig (and squid jigging).
   - **Chambel** = multi-hook paternoster (sometimes sabiki-like) — it's a rig, not a method.
   - **Rockfishing** (ES usage) = light lure fishing among rocks (same as IT).
   - **Corcho** = float.
   - **Siluro** = wels catfish; **lucio** = pike; **lucioperca** = zander; **bass** = black bass (Micropterus), not sea bass (lubina).

---

### France (FR)

1. **Fishing types used**: Shore ("pêche du bord", very common: surfcasting, pêche au leurre, pêche au posé, flotteur), Boat ("pêche embarquée", very common: palangrotte, traîne, dandine/jigging, tenya, broumé for tuna), Spearfishing ("chasse sous-marine", very common on Med & Atlantic), Freshwater (very common, licence-based: carpe, brochet/sandre/perche with lures, truite/mouche, silure, coup), Kayak (common — UNVERIFIED frequency), "pêche à pied" (shore gathering — out of scope for catch log except worms/shellfish).

2. **Method cards, in order**

   **Boat**
   | Card | Technique (FR) | App value |
   |---|---|---|
   | Vertical | **Palangrotte** (Med vertical hand line, bait) | `'Βυθού'` (Gear = hand line) |
   | | Pêche au posé / à la dérive au fond | `'Βυθού'` |
   | | **Dandine** / jigging / slow jigging / light jigging | `'Jigging'`, `'Slow jigging'`, `'Light jigging (LJ)'` |
   | | Tenya / madaï (tai rubber) / inchiku | `'Tenya'`, `'Tai Rubber'`, `'Inchiku'` |
   | | Mitraillette (sabiki) | `'Τσαπαρί'` |
   | Trolling | **Traîne** de surface / profonde / au vif | `'Συρτή αφρού'`, `'Συρτή βυθού'`, `'Συρτή με ζωντανό'` |
   | | Traîne au gros (tuna, billfish) | NEW big-game trolling |
   | Chumming | **Broumé** (chum, tuna) | NEW tuna chumming |
   | Casting | Pêche aux leurres (bar/loup), popping thon, eging | `'Spinning'`, `'Popping / stickbait'`, `'Καλαμαριέρα'` |
   | Squid | Turlutte (vertical, night), eging, tip run | `'Καθετή με καλαμαριέρες'`, `'Καλαμαριέρα'`, `'Tip run'` |
   | Octopus | Poulpe à la turlutte/plomb | `'Σαλαγκιά'` |

   **Shore**
   | Card | Technique | App value |
   |---|---|---|
   | Bottom/surf | **Surfcasting** | `'Surf casting'` |
   | | **Pêche au posé** (ledger from rocks/jetty) | `'Βυθού'` |
   | Casting | Pêche aux leurres (bar, loup) | `'Spinning'` |
   | | Rockfishing / LRF | `'Light / ultralight'`, `'Texas / Carolina'` |
   | | Eging | `'Καλαμαριέρα'` |
   | Float | Pêche au **flotteur / bouchon** | `'Με πλωτήρα'` |
   | | Pêche au coup / à la canne (pole) | `'Απίκο'` |
   | | Bombette (casting float) | `'Πεταχτάρι με ψωμί'` (label "Bombette") |
   | | Pêche au vif (live bait) | `'Ζωντανό δόλωμα'` |

   **Freshwater** (split Lake and new River)
   | Card | Technique | App value |
   |---|---|---|
   | Bottom | **Carpe** (carpfishing, bouillettes, hair rig) | `'Hair rig'`, `'Feeder / κυπρίνος'`, `'Method feeder'` |
   | | Silure (clonk, posé, bouée) | NEW `Clonk (γατόψαρο) / Clonk (catfish)`, `'Βυθού με δόλωμα'` |
   | Casting | Carnassiers aux leurres (brochet, sandre, perche, black-bass) | `'Spinning'`, `'Soft plastic (black bass)'`, `'Drop shot'`, `'Texas / Carolina / Ned'`, `'Επιφάνειας (topwater)'` |
   | | **Pêche à la mouche** | `'Fly fishing'` |
   | | Truite au toc (natural bait drifted, river) | NEW `Δόλωμα στο ρεύμα (ποτάμι) / Drift bait (river, trout)` |
   | Float | **Pêche au coup** (pole/match), anglaise (waggler) | `'Με πλωτήρα'`, `'Waggler'` |
   | | Pêche au vif (pike) | `'Ζωντανό δόλωμα'` |

   **Spear**: agachon = `'Αναμονή'`; coulée = `'Περιπλάνηση'`; trou = `'Τρύπες και φωλιές'`; pleine eau / chasse au large = `'Βαθιά κατάδυση'`; indienne (surface, shallow) = `'Στην επιφάνεια'`. (FR labels: common usage, UNVERIFIED.)

3. **Baits**
   - Sea: ver américain NEW Glycera, ver de Corée/coréen `b-worm`, néréis `b-bloodworm`, arénicole NEW lugworm, couteau NEW razor clam, moule `b-mussel`, crevette `b-prawn`, sardine `b-sardine`, encornet/calamar `b-squid`, crabe (mou) `b-crab`, pain `b-bread`.
   - Live: lançon (sand eel, Atlantic) NEW `Αμμόχελο / Sand eel (lançon)`, mulet `b-mullet`, maquereau `b-mackerel`, chinchard `b-horsemack`, calamar vivant `b-squid`, bogue `b-bogue`.
   - Freshwater: bouillettes `b-boilie`, maïs `b-corn`, pellets `b-pellet`, asticots `b-maggot`, vers de terre `b-worm`, pain `b-bread`, vif NEW lake live-bait tile `Μικρό ψάρι γλυκού νερού (vif) / Small freshwater baitfish (vif)`, poisson mort manié `b-sardine` (Νεκρό ψαράκι).

4. **Rigs & lure types**
   - Rigs: `multi` (bas de ligne à potences), `surf`, `float`, `bomb` (bombette), `feeder` (hair rig), `keeper`, `free`, `single`. NEW catfish subfloat rig (optional).
   - Lures: `soft`, `head`, `minnow`, `jerk`, `crank`, `spin`, `spoon`, `vib`, `pencil`, `popper`, `jig`, `slow`, `tai`, `inch`, `egi` (turlutte), `octo`, `troll`, `skirt`, `feather`, `sabiki`. NEW `fly`, `frog`.

5. **Legal constraints**
   | Rule | UI action | Source | Status |
   |---|---|---|---|
   | Spearfishing: under-16 no speargun; banned sunset→sunrise; **using a light to attract or find fish prohibited**; no breathing apparatus (nor carrying it together with spear gear, unless prefect exception); ≥150 m from boats/marked gear; gun not loaded out of water; no scooter with gun; no crustaceans with spear; buoy mandatory | Spear: night warn; **warn torch use**; no scuba; info age | https://www.service-public.gouv.fr/particuliers/vosdroits/F2087 | VERIFIED |
   | **Mediterranean: anglers 16+ must register (≥1 day before) for any species, all modes except foot fishing; valid 12 months**; red seabream (dorade rose) and dolphinfish (dorade coryphène) catches declared within 24 h; CatchMachine / RecFishing apps | FR-Med: info "registration required"; species warning for red seabream & dolphinfish | same | VERIFIED |
   | Boat gear: hand lines ≤12 hooks total (lure = 1 hook), 2 longlines × 30 hooks, 2 pots, 1 foëne, landing net; grapnel only Med; trammel net only North Sea/Channel/Atlantic; electric line haulers ≤3 per boat, ≤800 W | Gear: allow longline/trap with limits; **Net only in FR-Atlantic**, hide in FR-Med | same | VERIFIED |
   | Tail-fin marking (remove lower lobe) of listed species (order 17/05/2011) on boat when on board, shore/spear when landed | Amber note after "kept" for listed species | same | VERIFIED (species list not read) |
   | Bluefin tuna: authorisation + landing declaration (order 24/03/2026) | Tuna: warn | same | VERIFIED |
   | Atlantic/Channel bag limits 2026: sea bass 3/day (CIEM 4, 7, from 1 Apr), 2/day Bay of Biscay; pollack 2/day, closed 1 Jan–30 Apr; mackerel 10/day | Species bag notes (Atlantic only) | same | VERIFIED |
   | Sale banned | Info | same | VERIFIED |
   | Freshwater: carte de pêche (AAPPMA) required in open waters; hours ½ h before sunrise to ½ h after sunset; **carp at night only on prefect-designated stretches**; 1st category season 2nd Sat of March–3rd Sun of Sept; pike released if caught 2nd Sat Mar–last Fri Apr (1st cat.) | Lake/river: night warn (except carp on designated stretches), season notes | https://www.service-public.gouv.fr/particuliers/vosdroits/F2117?lang=en | VERIFIED |
   | Night carp: only vegetable groundbait and baits | Carp at night: hide/warn non-vegetable baits | Île-de-France prefectural doc — https://www.drieat.ile-de-france.developpement-durable.gouv.fr/IMG/pdf/projet_ap_permanent_peche_2024_75_ltd.pdf | VERIFIED (prefectural; national basis likely, not read) |
   | Number of lines (1 in 1st cat., 4 in 2nd cat.) and live-bait bans during pike closure | Info | — | UNVERIFIED |

6. **Name traps**
   - **Palangrotte** = vertical hand line (Med) — NOT a longline (**palangre**). Map to `'Βυθού'` + hand line, never to `'Παραγάδι'`.
   - **Traîne** = trolling; **dandine** = vertical jigging; **turlutte** = squid jig (and the method).
   - **Broumé** = chum (= Italian drifting, Spanish brumeo).
   - **Pêche au posé** = ledgering; **pêche au coup** = pole/match fishing (float), not "single shot".
   - **Pêche à pied** = foot gathering at low tide, not shore angling (= "pêche du bord").
   - **Vif** = live bait; **mort manié** = dead bait worked like a lure.
   - **Loup** (Med) = **bar** (Atlantic) = sea bass; **black-bass** = largemouth.
   - **Agachon** = ambush spearfishing.

---

### Portugal (PT)

1. **Fishing types used** (law names): **pesca apeada** (shore, most common: surfcasting, spinning for robalo, sargo at bóia), **pesca embarcada** (boat: fundo, corrico, jigging, toneira for lula), **pesca submarina** (common), Freshwater (common: black bass in reservoirs (barragens), carp, barbel, trout in the north), Kayak (minor).

2. **Method cards, in order**

   **Shore (apeada)**
   | Card | Technique (PT) | App value |
   |---|---|---|
   | Bottom/surf | **Surfcasting** | `'Surf casting'` |
   | | Pesca de fundo (rocks) | `'Βυθού'` |
   | Float | Pesca à **bóia** (sargo, robalo) | `'Με πλωτήρα'` |
   | | Bóia com vivo | `'Ζωντανό δόλωμα'` |
   | Casting | **Spinning** (robalo, anchova/enchova) | `'Spinning'` |
   | | Rockfishing / LRF | `'Light / ultralight'` |
   | | Eging / **toneira** from shore | `'Καλαμαριέρα'` |
   | | Shore jigging | `'Jigging'` |

   **Boat (embarcada)**
   | Card | Technique | App value |
   |---|---|---|
   | Vertical | **Pesca de fundo** (bait) | `'Βυθού'` |
   | | Jigging / slow jigging | `'Jigging'`, `'Slow jigging'` |
   | | Linha de mão | `'Βυθού'` (Gear = hand line) |
   | Trolling | **Corrico** | `'Συρτή αφρού'`, `'Συρτή βυθού'` |
   | | Corrico de altura (Madeira/Azores marlin, tuna) | NEW big-game trolling |
   | Squid | **Toneira** (squid jig) | `'Καθετή με καλαμαριέρες'`, `'Καλαμαριέρα'` |
   | Casting | Spinning / popping | `'Spinning'`, `'Popping / stickbait'` |

   **Freshwater**: black bass (achigã) `'Soft plastic (black bass)'`, `'Texas / Carolina / Ned'`, `'Επιφάνειας (topwater)'`; carp `'Hair rig'`, `'Feeder / κυπρίνος'`; trout `'Μικρό spinner (πέρκα)'`, `'Fly fishing'`; float `'Με πλωτήρα'`.

   **Spear (caça/pesca submarina)**: existing list; espera = `'Αναμονή'`, à toca = `'Τρύπες και φωλιές'` (UNVERIFIED labels).

3. **Baits**
   - Sea: casulo (worm, sargo bait) NEW `Casulo (σκουλήκι) / Casulo worm` (UNVERIFIED species; may map to `b-bloodworm`), minhoca / ganso (ragworm types) `b-bloodworm`, coreano `b-worm`, lingueirão NEW razor clam, mexilhão `b-mussel`, camarão `b-prawn`, caranguejo `b-crab`, sardinha `b-sardine`, lula `b-squid`, choco `b-cuttle`, pão/massa `b-bread`.
   - Live: carapau `b-horsemack`, cavala `b-mackerel`, boga `b-bogue`, lula viva `b-squid`, tainha `b-mullet`, camarão vivo `b-prawn`.
   - **Spearfishing: no bait or groundbait** (law).
   - Freshwater: `b-corn`, `b-boilie`, `b-worm`, `b-maggot`, `b-bread`.

4. **Rigs & lure types**: `surf`, `multi`, `single`, `float`, `bomb`, `free`, `keeper`. Lures: `egi` (toneira), `minnow`, `pencil`, `popper`, `soft`, `head`, `jig`, `slow`, `troll`, `skirt`, `spoon`. NEW `fly`, `frog` (bass).

5. **Legal constraints** (Portaria 14/2014 + DL 101/2013; DGRM FAQ 2026)
   | Rule | UI action | Source | Status |
   |---|---|---|---|
   | Licence by mode (apeada / embarcada / submarina / geral), mainland only | Info | https://dgrm.pt/documents/20143/121104/FAQ-Pesca+Ludica+2026.pdf/586f6137-df78-25e7-e7ad-8a3dcc1f9ffc | VERIFIED |
   | Gear only: hand line, rod, corrico, toneira (+ support gear); shore adds camaroeiro, faca de mariscar, etc. | **Hide Longline, Net, Trap** for PT | Portaria 14/2014 Art. 3 — https://ccdr-lvt.pt/wp-content/uploads/2024/12/Portaria-14-2014.pdf | VERIFIED |
   | Max 3 lines/rods and 9 hooks per angler (DL 246/2000 Art. 9); some estuaries 2 rods | Warn counts | DGRM FAQ | VERIFIED |
   | Lights allowed for shore/boat fishing (toneira, bite indicators) | Do **not** warn squid-with-light in PT | Portaria 14/2014 Art. 3(5) | VERIFIED |
   | Drones, ROVs, cliff gaffs, electric fishing banned | Hide any drone-bait technique | DGRM FAQ (Art. 3(2)) | VERIFIED |
   | Daily limit 10 kg (shore/boat), 15 kg spearfishing, excluding the largest fish; boats with >3 anglers 25 kg | Bag note | DGRM FAQ (Art. 12) | VERIFIED |
   | Undersized fish released immediately even if dead | Info | DGRM FAQ (Art. 10(2)) | VERIFIED |
   | Bluefin tuna retention banned (exception: authorised tourism boats, ≥115 cm, 500 kg/yr) | Tuna: amber "release" | DGRM FAQ (Art. 11) | VERIFIED |
   | From Jan 2026: report bluefin, blue & white marlin, Tetrapturus georgii, sea bass via EU **RecFishing** app | Info for those species | DGRM FAQ | VERIFIED |
   | Protected: sharks, eel, grouper, lobster, salmon, seahorses | Species warnings | DGRM FAQ | VERIFIED |
   | Spearfishing: sunset→sunrise banned (Art. 8(3)); apnea only; no gun + breathing gear on same boat; gun = hand/elastic, propulsion not by explosive or "artificially compressed gas"; no bait/groundbait; divers 20 m apart; lights not listed as allowed for spearfishing | Spear: night warn; no scuba; **warn pneumatic guns (ambiguous)**; warn torch | Portaria 14/2014 | VERIFIED (pneumatic-gun interpretation UNVERIFIED) |
   | Spearfishing minimum age | — | not found | UNVERIFIED |

6. **Name traps**
   - **Corrico** = trolling (law spells "corrico"); **toneira** = squid jig (legal gear).
   - **Pesca apeada** = shore; **embarcada** = boat; **submarina** = spear.
   - **Robalo** = sea bass; **achigã** = black bass.
   - **Casulo** (worm bait) vs "casulo" (cocoon) — bait label only.

---

### Tunisia / Morocco (TN, MA) — short note, all UNVERIFIED
- TN: shore bottom fishing and float, boat "palangrotte" hand lines (French term used), spinning for leerfish/bluefish, strong spearfishing culture. No official recreational rules read.
- MA: Atlantic surfcasting and spinning (bass, meagre/"courbine" — Dakhla, Essaouira), boat jigging/trolling in the south. No official recreational rules read.
- Recommendation: use the FR label set (French is widely used) and no law notes until official texts are checked.

---

## Cross-country summary for this region

### New values needed (deduplicated)
| Tab | NEW value (Greek / English) | Countries | Local names |
|---|---|---|---|
| Fishing type | `Ποτάμι / River` | IT, HR, SI, ES, FR, PT | fiume / rijeka / reka / río / rivière / rio |
| Fishing type | `Καγιάκ / Kayak` (or a "kayak" toggle in boat details) | IT, ES, FR (growing) | kayak fishing / kayak de pesca / pêche en kayak |
| Method (boat card or style) | `Μαλάγρα για τόνο (drifting) / Tuna chumming (drifting)` | IT, ES, FR, HR, MT | drifting al tonno / brumeo / broumé |
| Technique (troll) | `Συρτή ανοιχτής θάλασσας (big game) / Offshore big-game trolling` | IT, ES, FR, PT, HR, MT | traina d'altura / curricán de altura / traîne au gros / corrico de altura |
| Technique (lake/river) | `Clonk (γατόψαρο) / Clonk (catfish)` | ES (Ebro), IT (Po), FR | clonk |
| Technique (river) | `Δόλωμα στο ρεύμα (ποτάμι) / Drift bait (river, trout)` | IT, FR, ES | pesca a tocco / toc / cebo natural a la deriva |
| Technique (shore, optional) | `Ελαφρύ surf (beach ledgering) / Beach ledgering` | IT | beach ledgering |
| Bait | `Αμερικάνικο σκουλήκι / American worm (Glycera)` | IT, ES, FR | americano / americana / ver américain |
| Bait | `Σωλήνας / Razor clam` | IT, ES, FR, PT | cannolicchio / navaja / couteau / lingueirão |
| Bait | `Αρενικόλα / Lugworm` | IT, FR | arenicola / arénicole |
| Bait | `Ευνίκη (μεγάλο θαλάσσιο σκουλήκι) / Bristle worm (Eunice)` | HR, MT | veliki morski crv |
| Bait | `Σιπούνκουλος (bibi) / Peanut worm (bibi)` | IT | bibi |
| Bait (live) | `Αμμόχελο / Sand eel` | FR (Atlantic), PT | lançon / galeota |
| Live bait (lake) | `Μικρό ψάρι γλυκού νερού (vif) / Small freshwater baitfish` | FR, IT (where legal) | vif / pesciolino vivo |
| Bait (optional) | `Casulo (σκουλήκι) / Casulo worm` | PT | casulo |
| Lure kind | `fly`: `Τεχνητή μύγα / Artificial fly` | all (freshwater) | mosca / mouche / muha |
| Lure kind | `frog`: `Βατραχάκι / Frog` | ES, PT, IT, FR (bass, pike) | rana / grenouille |
| Rig (optional) | `Αρματωσιά γατόψαρου (subfloat) / Catfish subfloat rig` | ES, IT, FR | boya / bouée |

### Changes per tab
- **Fishing type**: add River (needed by every country here for trout/catfish/pike; IT/FR/ES/SI law and seasons differ from lakes). Kayak as a platform or boat sub-type. Keep Spearfishing; all EU countries here share the night/scuba ban.
- **Method**: card order per country. Boat: IT/HR/FR/MT Vertical → Trolling → Casting → Squid; ES/PT the same, with Casting higher. Shore: ES/PT/FR/IT Surf first, then Casting, then Float. Lake: ES/PT Casting (bass) first; FR/IT/SI Bottom (carp) or Casting. Add the tuna-chumming card or style (IT/ES/FR/HR/MT).
- **Techniques**: reuse existing values; show local labels (bolentino, traina, piombo guardiano, polpara, kančenica, panula, odmet, curricán, fondo, potera, palangrotte, traîne, dandine, turlutte, pêche au posé, corrico, toneira, bóia). Relabel `'Drifting'` per country so it isn't confused with tuna chumming.
- **Lure**: add `fly` and `frog`; local labels: egi = potera/turlutte/toneira; octo = polpara/pulpera; tai = kabura/madaï.
- **Bait**: add Glycera, razor clam, lugworm, Eunice, bibi; label `b-bread` "Masilla" in ES; add `b-maggot` to the marine shore list (MT/IT mullet).
- **Live bait**: **hide in SI** (live vertebrate bait banned, VERIFIED); **hide fish bait (live and dead) in ES-Aragón freshwater** (VERIFIED); add a freshwater live-bait tile for FR/IT.
- **Rigs**: `multi` labels (chambel, paternoster, bolentino); `keeper` label "piombo guardiano"; SI caps hooks at 3; optional catfish subfloat rig.
- **Gear**: hide **Net** in all EU Med countries (EU 1967/2006; FR allows a trammel only in the Atlantic/Channel). Hide **Longline/Net/Trap** in ES and PT (allowed gear is listed, VERIFIED). Allow longline/trap with limit notes in IT (200 hooks, 2 pots), FR (2×30 hooks, 2 pots) and HR (100 hooks, 3 pots, special licence). Electric reel caps: ES 2 per boat, FR 3 per boat ≤800 W, HR ≤800 W.
- **Laws (amber notes)**:
  - Spear night ban everywhere.
  - Torch: allowed in IT, ES and SI; warned in FR ("light to find fish" banned); not listed for spearfishing in PT.
  - Under-16 speargun ban: FR (VERIFIED), IT (UNVERIFIED).
  - Lights for squid: banned in IT recreational (except the spear torch) and in ES (attraction ban); HR needs a special licence and bans them 1 Mar–30 Sep; allowed in PT; allowed in MT harbours since the Dec 2025 repeal (UNVERIFIED).
  - Daily limits: IT 5 kg + 1 grouper; SI 5 kg; PT 10 kg / 15 kg spear; HR per-species caps; ES regional.
  - Tuna: authorisation in ES and FR; retention banned in PT; HR trophy/quota only; IT C&R for competitions.
  - Registration/licence: FR-Med registration for all species from 16; HR licence; SI boat licence; PT licence; ES regional licence.
  - FR: tail-fin marking.
  - FR freshwater: night ban except carp on designated stretches, vegetable baits only at night.
  - ES invasive species: must be killed outside designated C&R areas (Aragón).
