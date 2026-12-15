# Region pack proposal: EASTERN MEDITERRANEAN (CY, GR, TR + short IL, LB, EG)

Research date 15/12/2026. Recreational fishing only. Existing app values are quoted exactly (Greek strings from `app-current.md`). "VERIFIED" = read in an official text or official page (URL given). "UNVERIFIED" = practice knowledge, secondary source, or official text not readable from here.

Note on what the app already has: `laws-local.js` already carries deep CY (DFMR 2026 licence terms, reservoirs 2026) and GR (PD 373/1985) law blocks. This file only adds what changes the **catch form** (hide / warn / order / labels) and the gaps found.

---

### Cyprus (CY)

**1. Fishing types used**
| Type | How common | Note |
|---|---|---|
| Boat | Very common (core user group) | DFMR licence + declared boat; Cy-FIS trip report |
| Shore | Very common | No licence for hook and line from shore |
| Lake/dam | Common (seasonal, depends on water level) | Separate reservoir licence; shore only |
| Spear | Common | Licence needed |
| River / ice / kayak | River: practically none (rivers mostly dry, fishing is in dams). Kayak: small, treat as Boat. Ice: none |

**2. Method cards, in order**
- **Boat** (keep current order, Cyprus-first):
  1. Καθετή (`vert`): `Βυθού` (local: καθετή, πετονιά χειρός), `Καθετή με ζωντανό`, `Τσαπαρί`, `Slow jigging`, `Jigging`, `Light jigging (LJ)`, `Tai Rubber`, `Inchiku`, `Micro jigging`, `Καθετή βαθιά`, `Καθετή ρηχή`, `Drifting` (label "Ντρίφτινγκ (παράσυρση)" already). `Tenya`, `Ika Metal` → move to end (rare in CY, UNVERIFIED).
  2. Συρτή (`troll`): `Συρτή αφρού`, `Συρτή βυθού`, `Συρτή με ζωντανό`, `Συρτή με φύλακα`, `Συρτή καλαμαριών`, `Συρτή με downrigger`.
  3. Χταπόδι (`octo`): `Σαλαγκιά` (show Cypriot label **σαγλαντζιά**; `Σαγλαντζιά` is already canonicalised to `Σαλαγκιά` by TCAN), `Πρακαρόλα`.
  4. Ρίψεις (`cast`): `Spinning`, `Καλαμαριέρα`, `Popping / stickbait`, `Light / ultralight`.
  5. Πλωτήρας (`float`): `Με πλωτήρα`.
  - Passive gear (Gear tab): `Παραγάδι` (bottom only), `Ζεμπίλι / παγίδα` (local: ψαροπαγίδα, κιούρτος). Hide `Δίχτυ`.
- **Shore**: 1. Ρίψεις (`Spinning`, `Light / ultralight` = LRF, `Καλαμαριέρα`, `Jigging`) 2. Απίκο / πλωτήρας (`Με πλωτήρα`, `Πεταχτάρι με ψωμί` [label μπομπάρδα], `Φελλός με ψωμί / ζύμη`, `Απίκο`, `Τσαπαρί`, `Ζωντανό δόλωμα`) 3. Βυθού / surf (`Surf casting`, `Βυθού`, `Πεταχτάρι (πετονιά χειρός)`, `Feeder`) 4. Χταπόδι (`Χταποδιέρα από ακτή`). Hide `Χταποδόσχοινο` (a set line from shore = "gear not provided for", see §5).
- **Lake/dam**: 1. Ρίψεις (`Spinning`, `Soft plastic (black bass)`, `Μικρό spinner (πέρκα)` [label "Spinner / κουταλάκι (πέστροφα)"], `Texas / Carolina / Ned`, `Drop shot`, `Επιφάνειας (topwater)`) 2. Βυθού (`Βυθού με δόλωμα`, `Feeder / κυπρίνος`, `Method feeder`, `Hair rig`) 3. Πλωτήρας (`Με πλωτήρα`, `Waggler`, `Ψωμί στην επιφάνεια (κυπρίνος)`). `Fly fishing` → end (rare). `Ζωντανό δόλωμα` → hide in CY dams unless DFMR confirms (UNVERIFIED either way; terms read via app only say one rod, one hook).
- **Spear**: current list is right. Order: `Αναμονή`, `Περιπλάνηση`, `Τρύπες και φωλιές`, `Χταπόδι με το χέρι`, `Βαθιά κατάδυση`, others.

**3. Baits (top)**
- Boat: `b-squid` Καλαμάρι, `b-sardine` Σαρδέλα, `b-prawn` Γαρίδα, `b-bogue` Γόπα, `b-cuttle` Σουπιά, `b-octopus` Χταπόδι, `b-worm` Κορεάτικο, `b-picarel` Μαρίδα (live), `b-horsemack` Σαφρίδι (live).
- Shore: `b-worm` Κορεάτικο, `b-bloodworm` Σκουλήκι τρίχα, `b-bread` Ψωμί / ζύμη, `b-prawn` Γαρίδα, `b-sardine` Σαρδέλα, `b-limpet` Πεταλίδα, `b-hermit` Ερημίτης, `b-crab` Καβουράκι, `b-mussel` Μύδι.
- Lake: `b-corn` Καλαμπόκι, `b-bread` Ψωμί / ζύμη, `b-worm` Σκουλήκι, `b-boilie` Boilies, `b-pellet` Pellets, `b-maggot` Σκουληκάκια.

**4. Rigs and lure types**
- Rigs: all current B/V rigs are Cypriot practice; keep. Lake: `r-feeder`, `r-float`, `r-bomb`, `r-apiko`, `r-single` only (one hook rule).
- Lures: all KINDS relevant; top order for CY boat: `slow`, `jig`, `egi`, `octo`, `tai`, `troll`, `skirt`, `sabiki`, `minnow`, `pencil`.

**5. Legal constraints that change the UI**
| Rule | UI action | Source | Status |
|---|---|---|---|
| Any gear/method not provided for is banned, except hook and line from shore | Shore: hide `Παραγάδι`, `Δίχτυ`, `Χταποδόσχοινο` | DFMR 2026 licence terms (already in laws-local.js) https://www.gov.cy/moa-dfmr/documents/ | VERIFIED (via app's checked copy) |
| Boat: no nets, no surface longline; ≤2 bottom longlines × 200 hooks; ≤4 traps; electric reels ≤800 W | Hide `Δίχτυ`; amber note on `Παραγάδι` and `Ζεμπίλι / παγίδα` | same | VERIFIED (via app) |
| Bottom longline only from 12:00 Tue/Fri/Sat/eve of holiday to 12:00 next day (no limit Jul–Aug) | Amber note when `Παραγάδι` date doesn't match | same | VERIFIED (via app) |
| Octopus jig/octopus on board: daytime only, Mon/Wed/Sat/Sun/holidays (no limit Jul–Aug) | Amber note on `Σαλαγκιά`, `Πρακαρόλα`, species octopus | same | VERIFIED (via app) |
| No lights for fishing | Never offer light methods (already) | same | VERIFIED (via app) |
| Spear: no night, no breathing apparatus, no light, buoy; no speargun + catch on boat at night | Spear: warn if catch time after sunset | same | VERIFIED (via app) |
| Bluefin tuna, swordfish, all sharks/rays: no fishing/keeping | Species-level "release" note (already) | same | VERIFIED (via app) |
| Reservoirs: shore only, one rod one hook, 1 h before sunrise to 1 h after sunset, no boats/lights/remote devices; daily 5 trout ≥20 cm, carp/bass/eel/roach released | Lake: hide boat questions; Rigs: one-hook only; warn multi-hook rigs except factory lures; "release" note on carp/black bass | DFMR Reservoir terms 2026 (in app) | VERIFIED (via app) |
| Cyprus is one of 13 states using the EU **RecFishing** app for daily electronic catch reporting of certain species (from 10/01/2026) | Info note, not a form change; species list not confirmed | https://oceans-and-fisheries.ec.europa.eu/news/questions-and-answers-recfishing-2026-01-12_en | VERIFIED (species list UNVERIFIED) |
| North of the island (not under RoC control) has separate rules | Region pack must not apply CY-RoC laws there; show "rules unknown" | — | UNVERIFIED |

**6. Name clashes / translation traps**
- `Σαγλαντζιά` (Cypriot) = `Σαλαγκιά` (Greek). Store one value, label by country.
- "Καθετή" in CY speech = any vertical hand-line fishing; `Βυθού` is the closest stored value. Keep label "Καθετή (βυθού)" for CY/GR.
- `Ζόκα` (GR/CY baited jig head) ≠ Turkish "zoka" (metal spoon/jig). See TR.
- "Λαυράκι" in CY dams = largemouth black bass (Micropterus), not sea bass (Dicentrarchus). Species picker must not merge them.

---

### Greece (GR)

**1. Fishing types used**
| Type | How common |
|---|---|
| Boat | Very common (small boats, καΐκια) |
| Shore | Very common |
| Spear | Very common (Greece is a big spearfishing country) |
| Lake / river | Moderate: trout in mountain rivers (Epirus, Macedonia), carp/catfish/pike-perch in lakes |
| Kayak | Growing; treat as Boat (UNVERIFIED) |
| Ice | None |

**2. Method cards, in order**
- **Boat**: 1. Καθετή (`Βυθού` label "Καθετή", `Καθετή με ζωντανό`, `Τσαπαρί`, `Slow jigging`, `Jigging`, `Light jigging (LJ)`, `Tai Rubber`, `Inchiku`, `Micro jigging`, `Καθετή βαθιά`, `Καθετή ρηχή`, `Drifting`) 2. Συρτή (`Συρτή αφρού`, `Συρτή βυθού`, `Συρτή με ζωντανό`, `Συρτή με φύλακα`, `Συρτή καλαμαριών`, `Συρτή με downrigger`) 3. Ρίψεις (`Spinning`, `Καλαμαριέρα`, `Popping / stickbait`, `Light / ultralight`) 4. Χταπόδι (`Σαλαγκιά` label σαλαγγιά/σαλαγκιά, `Πρακαρόλα`) 5. Πλωτήρας (`Με πλωτήρα`). Passive gear: `Παραγάδι`, `Ζεμπίλι / παγίδα` (label κιούρτος / κοφινέλι), NEW `Πεζόβολος` (cast net). Hide `Δίχτυ`.
- **Shore**: 1. Ρίψεις (`Spinning`, `Light / ultralight` = LRF, `Καλαμαριέρα`, `Jigging`) 2. Βυθού / surf (`Surf casting`, `Πεταχτάρι (πετονιά χειρός)`, `Βυθού`, `Feeder`) 3. Απίκο / πλωτήρας (`Απίκο`, `Με πλωτήρα`, `Μπολονέζ`, `Εγγλέζικο (waggler)`, `Πεταχτάρι με ψωμί` [μπομπάρδα], `Φελλός με ψωμί / ζύμη`, `Ζωντανό δόλωμα`, `Τσαπαρί`) 4. Χταπόδι (`Χταποδιέρα από ακτή`; `Χταποδόσχοινο` only with amber note, see §5).
  - NEW optional: `Καμάκι χεριού` / "Hand spear" (local: καμάκι, ψάρεμα με το γυαλί) — legal in GR with no limit, and the only method allowed with a lamp (≤500 candles). Put under shore `octo` card or "Other". Low priority.
- **Lake / river**: GR needs **River** (see cross-country). Lake: 1. Ρίψεις (`Spinning`, `Μικρό spinner (πέρκα)` [label "Κουταλάκι / spinner (πέστροφα)"], `Soft plastic (black bass)`) 2. Πλωτήρας (`Με πλωτήρα`, `Waggler`) 3. Βυθού (`Βυθού με δόλωμα`, `Feeder / κυπρίνος`, `Hair rig`). River: `Μικρό spinner (πέρκα)`, `Spinning`, `Fly fishing` (label μύγα), `Βυθού με δόλωμα`, `Με πλωτήρα`.
- **Spear**: current list. Order: `Αναμονή` (καρτέρι), `Τρύπες και φωλιές` (τρύπα), `Περιπλάνηση`, `Βαθιά κατάδυση`, `Χταπόδι με το χέρι`, rest.

**3. Baits (top)**
- Boat: `b-squid`, `b-sardine`, `b-prawn` Γαρίδα, `b-worm` Κορεάτικο, `b-cuttle`, `b-bogue` Γόπα, `b-octopus`; live: `b-picarel` Μαρίδα, `b-bogue` Γόπα, `b-horsemack` Σαφρίδι, `b-squid` Καλαμάρι.
- Shore: `b-worm` Κορεάτικο, `b-bloodworm` Σκουλήκι τρίχα, `b-bread` Ψωμί / ζύμη, `b-prawn`, `b-sardine`, `b-mussel` Μύδι, `b-hermit` Ερημίτης, `b-limpet` Πεταλίδα, `b-crab` Καβουράκι. NEW `b-sandworm` "Σκουλήκι άμμου" / "Sand worm" (named as a bait species in the official GR FAQ bait limit). NEW (UNVERIFIED practice) `b-urchin` "Αχινός" / "Sea urchin" (used for sargos).
- Lake/river: `b-worm` Σκουλήκι, `b-corn` Καλαμπόκι, `b-bread` Ψωμί / ζύμη, `b-maggot` Σκουληκάκια, `b-boilie`.

**4. Rigs and lure types**
- Rigs: same as CY. Label `r-short` "Κοντοφύλακας", `r-keeper` "Φύλακας" (GR usage same, UNVERIFIED regional). Add GR label for `r-multi`: "Πολυάγκιστρο / τσαπαρί με δόλωμα".
- Lures: same order as CY; river adds `spin`, `spoon`, `minnow`. Fly ("μύγα") → NEW lure kind `fly` "Μύγα (fly)" / "Fly" (needed for GR/TR rivers; no existing kind).

**5. Legal constraints that change the UI**
| Rule | UI action | Source | Status |
|---|---|---|---|
| Longline: ≤150 hooks/angler, ≤300/boat; not from shore; no longline/nets in May | Shore: hide `Παραγάδι`; boat: amber note; May: warn `Παραγάδι` | PD 373/1985 art. 2(1)(b) https://alieia.hcg.gr/NOMOTHESIA/PD373-85_enop.pdf ; FAQ https://alieia.hcg.gr/faq/faq_eng.php | VERIFIED |
| Nets banned for recreational (EU Reg. 1967/2006 art. 17) | Hide `Δίχτυ` everywhere | in app; PD 373 art. 2(1)(a) note | VERIFIED |
| Pots ≤2/angler (mesh >40 mm); cast net (πεζόβολος) 1/angler | Gear: count note | PD 373 art. 2(1)(c),(d) | VERIFIED |
| No limit on καθετή, συρτή, πεταχτάρι, τσαπαρί, παρακόλα, καλαμίδι, πετονιά, σαλαγγιά, απόχη, hand spear | No warnings on these | PD 373 art. 2(1)(e) | VERIFIED |
| No light sources (except hand spear with lamp ≤500 candles) | Never offer light methods; allow lamp only on `Καμάκι χεριού` | PD 373 art. 1(3) | VERIFIED |
| Remote-controlled or other devices that carry/release hooks banned (drones, bait boats) | If app ever adds drone/bait-boat → hide for GR | FAQ https://alieia.hcg.gr/faq/faq_eng.php | VERIFIED |
| Electric reel allowed on vertical line "until reform" | Allow | FAQ | VERIFIED |
| 5 kg/24 h (10 kg with longline); 1 grouper/day; single fish over limit exempt | Bag note (already) | PD 373 art. 2(2) | VERIFIED |
| Spear: no in May, no night, ≥16 y, ≥200 m from swimmers/ports/boats, no air supply, no underwater light, no fish <150 g, buoy within 50 m | Spear: warn May/night; warn fish <150 g | PD 373 art. 3 | VERIFIED |
| **Inland waters: shore only, no boat; hook gear only (καλαμίδι, πεταλούδα, καθετή); no longline; max 2 kg or 3 fish / 24 h** | Lake/river: hide boat; hide `Παραγάδι`; bag note 2 kg / 3 fish (**gap: not in app law block today**) | PD 373 art. 4 (consolidated text; art. 4(1) replaced by PD 99/2003) https://alieia.hcg.gr/NOMOTHESIA/PD373-85_enop.pdf | VERIFIED (text of PD 99/2003 replacement not read) |
| Regional inland closures, e.g. Epirus: trout closed 1 Nov–15 Feb (2023-24 notice); all other species closed 1–31 May; Pigon Aoou lake 15 May–30 Jun | Lake/river: date warning by region (needs yearly data) | https://php.gov.gr/apagorefsi-alieias-pestrofas-2 ; https://php.gov.gr/apagorefsi-alieias-apo-1-maiou-eos-31-mai | VERIFIED for Epirus only; other regions UNVERIFIED |
| Eel 2026 closures published only for commercial fishing | No UI change; do not claim a rec eel rule | https://www.pkm.gov.gr/wp-content/uploads/2026/04/260402-ΥΠΑΑΤ-ΔΙΕΥΘΥΝΣΗ-ΑΛΙΕΙΑΣ-Περιοριστικά-μέτρα-για-το-ευρωπαϊκό-χέλι-έτος-2026.pdf | VERIFIED (commercial only) |
| Bluefin tuna / swordfish: professionals with permit only; release | Species note (already) | FAQ | VERIFIED |
| Licence: none today; re-introduction announced Feb 2024 (ministry e-register), not in force as far as found | Keep "no licence" | odigostoupoliti.eu (secondary) | UNVERIFIED |
| EU rec catch reporting: Greece uses a national system (not the EU app) | Info only | EU Q&A link above | VERIFIED |
| FAQ mentions octopus "more than 750 g" (context unclear: limit or minimum) | Do not add until clarified | FAQ | UNVERIFIED |

**6. Name clashes / translation traps**
- `Πεταχτάρι (πετονιά χειρός)` = cast hand line with sinker; `Πεταχτάρι με ψωμί` label is already "Μπομπάρδα" (correct: different thing).
- "Παρακόλα" (in PD 373 list) ≠ `Πρακαρόλα` (app: octopus drag-line). Meaning of παρακόλα not confirmed (UNVERIFIED) → don't map.
- "Καλαμίδι" in law = rod (any rod), not a technique.
- "Πεταλούδα" in PD 373 art. 4 (inland gear) — meaning not confirmed (UNVERIFIED).
- "Συρτή" in GR = boat trolling; in TR "sırtı" = same (shared word, no clash).
- Μάλαγρα (groundbait/chum) is a very common GR/CY term; not a bait tile but a "Details" toggle candidate (NEW `Μάλαγρα` / "Groundbait / chum").

---

### Turkey (TR)

**1. Fishing types used**
| Type | How common |
|---|---|
| Shore (piers, bridges: Galata, Bosphorus, Marmara, Aegean) | Very common — dominant |
| Boat | Very common (Bosphorus/Marmara lüfer, palamut, istavrit) |
| Lake/dam + **River** (trout streams, Black Sea region, East) | Common |
| Spear (zıpkın) | Common in Aegean/Med |
| Kayak | Small, growing (UNVERIFIED) |
| Ice | Marginal (some East Anatolian lakes, UNVERIFIED) → skip |

**2. Method cards, in order** (labels: Turkish / English; stored value = existing Greek)
- **Shore**:
  1. Ρίψεις: `Spinning` ("zoka atma / spin" — casting metal spoons/jigs for lüfer, çinekop, palamut), `Light / ultralight` ("LRF"), `Jigging` ("shore jig"), `Καλαμαριέρα` ("kalamar avı / kalamar zokası").
  2. Απίκο / πλωτήρας: `Τσαπαρί` ("çapari" — istavrit, sardalya; top on piers), `Με πλωτήρα` ("şamandıralı / mantarlı olta" — kefal, izmarit), `Φελλός με ψωμί / ζύμη` ("ekmekli/hamurlu şamandıra" — kefal), `Ζωντανό δόλωμα` ("canlı yem").
  3. Βυθού / surf: `Βυθού` ("dip oltası / yemli kurşun" — with sardine fillet and stinger rig for lüfer), `Surf casting` ("surf"), `Πεταχτάρι (πετονιά χειρός)` ("el oltası / misina").
  4. Χταπόδι: hide or move to end (UNVERIFIED practice in TR).
- **Boat**:
  1. Καθετή: `Τσαπαρί` ("çapari" — first), `Βυθού` ("dip oltası"), `Καθετή με ζωντανό` ("canlı yemle lüfer / akıntıda yemli"), `Jigging`, `Slow jigging`, `Light jigging (LJ)`, `Tai Rubber`, `Inchiku`, `Drifting` (label "sürütme / akıntıya bırakma", UNVERIFIED term).
  2. Συρτή: `Συρτή αφρού` ("sırtı / trolling" — palamut, torik, lüfer), `Συρτή με ζωντανό` ("canlı yemle sırtı"), `Συρτή βυθού`, `Συρτή καλαμαριών`.
  3. Ρίψεις: `Spinning` ("zoka atma"), `Popping / stickbait`, `Καλαμαριέρα`.
  4. Πλωτήρας: `Με πλωτήρα`.
  5. Χταπόδι: `Σαλαγκιά` (label "ahtapot zokası", UNVERIFIED) — low.
  - Passive gear: **hide all** (`Παραγάδι` = paragat/parakete, `Ζεμπίλι / παγίδα` = sepet, `Δίχτυ`), see §5. NEW `Πεζόβολος` (serpme) allowed.
- **Lake / river**: Lake: 1. Βυθού (`Feeder / κυπρίνος` "sazan", `Βυθού με δόλωμα`, `Hair rig`, `Method feeder`) 2. Ρίψεις (`Spinning` "turna/levrek", `Μικρό spinner (πέρκα)` "kaşık/spinner", `Soft plastic (black bass)`) 3. Πλωτήρας (`Με πλωτήρα`, `Waggler`). River (alabalık): `Μικρό spinner (πέρκα)`, `Spinning`, `Fly fishing` ("sinek"). Hide `Ζωντανό δόλωμα` inland.
- **Spear** ("zıpkın / zıpkınla avcılık"): current list; order `Αναμονή`, `Τρύπες και φωλιές`, `Περιπλάνηση`, rest.

**3. Baits (top)** — Turkish local names
- Shore/boat dead: `b-sardine` sardalya, `b-anchovy` hamsi, `b-horsemack` istavrit, `b-squid` kalamar, `b-prawn` karides, `b-mussel` midye, `b-worm` Kore kurdu (Korean worm), `b-bloodworm` (label "mamun / kum kurdu", UNVERIFIED mapping), `b-bread` ekmek / hamur, `b-crab` yengeç.
- Live (sea): `b-horsemack` istavrit, `b-garfish` zargana, `b-picarel` (izmarit, Spicara), `b-chub` kolyoz, `b-prawn` karides. Law: ≤30 baitfish in bucket, ≤12 cm.
- Lake: `b-corn` mısır, `b-bread` ekmek/hamur, `b-worm` solucan, `b-maggot` kurtçuk, `b-boilie`, `b-pellet`. Hide `b-sardine` "Νεκρό ψαράκι" for trout lakes (dead fish bait banned for trout in lakes).
- NEW: none strictly needed. Optional `b-tubeworm` "Σκουλήκι σωλήνα" / "Tube worm" / "boru kurdu" (UNVERIFIED how common).

**4. Rigs and lure types**
- Rigs: `r-thieves` = "lüfer aparatı" (stinger on sardine/istavrit) — main lüfer rig; `r-multi` = "çapari"/"dip takımı" (max 6 hooks per line at sea, çapari ≤15); `r-float` "şamandıra"; `r-single`; `r-free` "kurşunsuz canlı yem"; `r-sinker` "kurşunlu". `r-zoka` → **rename label in TR** to "Yemli jig head" (never "zoka").
- Lures: `micro` (label "zoka / kaşık zoka"), `spoon` ("kaşık"), `jig` ("jig"), `minnow` ("rapala" is the generic street word; avoid brand in UI), `pencil`, `egi` ("kalamar zokası"), `soft` ("silikon"), `sabiki` ("çapari"), `troll`. NEW `fly` (same as GR).

**5. Legal constraints that change the UI** — Communiqué 6/2 (No. 2024/21, RG 32629, 11/08/2024, valid 1/9/2024–31/8/2028, amended by 2025/12)
| Rule | UI action | Source | Status |
|---|---|---|---|
| Sea: allowed = all hook lines, serpme (cast net), bait net, speargun. Banned = çırpma/çarpma, bırakma line, parakete (longline), pinter, sepet (trap) | Hide `Παραγάδι`, `Ζεμπίλι / παγίδα`, `Δίχτυ` (except NEW `Πεζόβολος`) | Art. 16(2)(a) — text read via https://www.lexpera.com.tr/resmi-gazete/metin/6-2-numarali-amator-amacli-su-urunleri-avciliginin-duzenlenmesi-hakkinda-teblig-no-2024-21-32629 ; FAOLEX record https://leap.unep.org/en/countries/tr/national-legislation/notification-no-202421-amateur-fishing | VERIFIED (official gazette text via Lexpera mirror; resmigazete.gov.tr not reachable from here) |
| Sea: ≤4 lines per person, ≤6 hooks per line; 1 çapari ≤15 hooks; an artificial lure counts as 1 hook | Amber note if `r-multi` hooks >6 or çapari >15 | Art. 16(3), Art. 3(2) | VERIFIED |
| Sea mixed bag ≤3 fish of count-limited species; 5 kg mixed rule (largest exempt, rest ≤4 kg); per-species sizes/counts/seasons in Çizelge 7 | Bag note; per-species values **not retrieved** (table is an image/annex) | Art. 15 | VERIFIED (rule), species numbers UNVERIFIED |
| Artificial light for fishing banned (≤50 W boat/shore lighting OK) | No light methods | Art. 8(8) | VERIFIED |
| Spear: day only, no light, no scuba/air supply, marker buoy; banned in harbours, shelters, slipways, designated zones | Spear: warn night | Art. 3(1)(d), 16(4), 17 | VERIFIED |
| 1 Apr–15 Nov: no fishing in buoyed swim zones within 200 m of shore | Shore/spear seasonal note | Art. 16(5) | VERIFIED |
| Sale, live transport and release elsewhere banned | Info | Art. 8(1) | VERIFIED |
| Foreign tourists fishing from a boat at sea (or any inland) need a tourism permit or "avlanma fişi"; shore sea fishing needs none | Boat: one-time note for non-TR users | Art. 5(2) | VERIFIED |
| **Inland: live fish as bait banned**; baitfish not kept alive inland | Lake/river: hide `Ζωντανό δόλωμα`, Live-bait tab | Art. 7(2),(3) | VERIFIED |
| Inland: banned = spearguns, harpoons, longline, multi-hook küspe, traps, all nets except bait net | Lake: hide spear type for inland TR; hide passive gear | Art. 13(2) | VERIFIED |
| Inland: ≤4 lines × 3 hooks; trout ≤2 lines × 2 hooks; **stream trout: artificial lures only**; lake trout: no bloodworm/maggot-type larvae/live or dead fish | River + trout: hide Bait/Live tabs; lake trout: hide `b-maggot`, `b-sardine` | Art. 13(4),(5) | VERIFIED |
| Inland: mixed ≤10 fish (count species), 5 kg rule; boats >7.5 m banned; 300 m from drinking-water intake | Bag note | Art. 11, 13(6),(8) | VERIFIED |
| Licence: Amatör Balıkçı Belgesi optional for citizens unless Ministry requires it | No licence prompt | Art. 4 | VERIFIED |

**6. Name clashes / translation traps**
- **"Zoka" (TR) = metal casting spoon/jig (lüfer/palamut lure). Greek `Ζόκα` = baited jig head.** Never show the TR word on `r-zoka` / `Ζόκα`; map TR "zoka" to lure kinds `micro`/`spoon`.
- "Çapari" = `Τσαπαρί` (same word, same thing). "Sırtı" = `Συρτή` (same). "Paragat/parakete" = `Παραγάδι` (banned for TR amateurs).
- "Çırpma" (banned multi-hook jerk line) looks like a sabiki/handline technique; do not map it to any allowed value.
- Lüfer age names (çinekop, sarıkanat, lüfer, kofana) are size classes of one species (Pomatomus saltatrix) — species picker should map all to one species with TR synonyms.
- "Levrek" = sea bass (Dicentrarchus); "karabalık / black bass" in lakes is a different fish.

---

### Israel (IL) — short
1. **Types**: Shore (very common: beaches, breakwaters), spear (common, Mediterranean), boat (moderate), Lake Kinneret (shore + boat), Gulf of Eilat (boat only, restricted).
2. **Methods**: Shore: `Surf casting`, `Spinning`, `Light / ultralight`, `Με πλωτήρα`, `Καλαμαριέρα`. Boat: `Βυθού`, `Jigging`, `Slow jigging`, `Συρτή αφρού`, `Popping / stickbait`. Spear: current list.
3. **Baits**: `b-prawn`, `b-squid`, `b-sardine`, `b-bread`, `b-worm`, `b-mussel` (UNVERIFIED order).
4. **Rigs/lures**: existing. No new.
5. **Legal (UI)** — source: Nature and Parks Authority guide https://static.parks.org.il/wp-content/uploads/2018/10/INFO-GUIDE-FISHING-ISRAEL.pdf and Fisheries Regulations 1937 (2020 update) https://www.gov.il/BlobFolder/legalinfo/fishing_regulations_2025/en/fish_Israel%20Fishing%20Regulation%20-%202020%20update.pdf — VERIFIED:
   - Licence needed for rod from vessel, shore rod with drone/kite/balloon/electric aid, speargun (Mediterranean only), cast net. Shore rod without aids: no licence. → Licence note by type.
   - Vessel >12 rods banned; 4–12 rods needs vessel sport licence.
   - Banned: any air supply, snagging "anchor" hooks, explosives. → hide snag rigs; spear no scuba.
   - 5 kg/day or two large fish; lionfish exempt. Sharks and rays fully protected; goldblotch grouper protected since 2021.
   - Mediterranean spawning closure up to 90 days between 1 Mar and 1 Jul (dates announced yearly; shore rod exempt) → boat/spear seasonal warning.
   - Speargun banned in Kinneret and Gulf of Eilat; Eilat: rod from vessel only, >300 m from shore. Kinneret: boat ≤3 rods.
6. **Traps**: none specific.

### Lebanon (LB) — short
1. **Types**: Shore (dominant), spear (very common), small boat.
2. **Methods**: Shore: `Με πλωτήρα`, `Βυθού`, `Spinning`, `Surf casting`. Boat: `Βυθού`, `Συρτή αφρού`, `Jigging`. Spear: current list. (UNVERIFIED order.)
3–4. Existing baits/rigs; no new.
5. **Legal**: Resolution 126/1 of 2001 (amateur diving): annual Ministry of Agriculture licence; speargun only if authorised; no night spearfishing; no lobsters/sponges by gun; no solo diving or boat-mounted compressor — https://leap.unep.org/en/countries/lb/national-legislation/resolution-no-1261-2001-regulating-diving-sport — VERIFIED (FAOLEX abstract). Other recreational limits: UNVERIFIED (GFCM-lex page needs login). → Spear: licence note + night warning.
6. None.

### Egypt (EG) — short
1. **Types**: Shore (Mediterranean: Alexandria, Port Said; Suez Canal), boat (Red Sea popping/jigging/trolling), Lake Nasser (trolling/casting for Nile perch, permit-based). Spear: UNVERIFIED (often restricted in Red Sea protectorates).
2. **Methods**: Boat: `Popping / stickbait`, `Jigging`, `Slow jigging`, `Συρτή αφρού`, `Βυθού`. Shore: `Surf casting`, `Βυθού`, `Spinning`, `Με πλωτήρα`. Lake: `Spinning`, `Συρτή` (needs a lake trolling technique → reuse `Συρτή αφρού`/`Συρτή βυθού` from boat list; Lake/dam type has no trolling today).
3–4. Existing.
5. **Legal**: Law 146/2021 and PM Decision 706/2023 (executive regulations) cover licensing, seasons, gear — https://leap.unep.org/en/countries/eg/national-legislation/prime-ministers-decision-no-706-2023-issuing-executive — recreational content not confirmed. Seasonal Red Sea/Gulf of Suez closures (e.g. 2023 press report: most fishing banned 2 May–4 Oct) — UNVERIFIED for recreational anglers. → Show "rules not verified" banner only.
6. None.

---

## Cross-country summary for this region

### New values needed (deduplicated)
| Kind | Stored value (Greek) | English | Local | Countries |
|---|---|---|---|---|
| Fishing type | `Ποτάμι` | River | ποτάμι / dere, nehir | GR, TR (trout); CY no |
| Technique (spear/shore) | `Καμάκι χεριού` | Hand spear | καμάκι, ψάρεμα με το γυαλί | GR (legal, lamp ≤500 cd) — low priority |
| Gear (passive) | `Πεζόβολος` | Cast net | πεζόβολος / serpme | GR (1/angler), TR (≤3 m, mesh ≥28 mm), IL (licence) |
| Bait | `b-sandworm` `Σκουλήκι άμμου` | Sand worm | αμμοσκούληκο / kum kurdu | GR, TR |
| Bait | `b-urchin` `Αχινός` | Sea urchin | αχινός | GR (UNVERIFIED practice) |
| Lure kind | `fly` `Μύγα (fly)` | Fly | μύγα / sinek | GR, TR rivers, CY dams |
| Detail toggle | `Μάλαγρα` | Groundbait / chum | μάλαγρα | GR, CY (optional) |
| Technique (lake) | reuse `Συρτή αφρού` / `Συρτή βυθού` under Lake | Lake trolling | — | EG (Nasser), TR/GR lakes where boats allowed (CY, GR inland: banned) |

### Changes per tab
- **Fishing type**: add River (GR, TR). Per-country hide boat-on-inland questions (CY dams shore-only; GR inland shore-only). TR inland: hide Spear.
- **Method**: country order as above (TR: çapari and spinning/zoka first; GR/CY: καθετή first). Hide `Χταποδόσχοινο` for CY shore (and warn GR).
- **Techniques**: TR labels (çapari, sırtı, zoka atma, dip oltası, şamandıra, LRF, kalamar). Move `Tenya`/`Ika Metal` to end for CY/GR/TR. Cypriot label σαγλαντζιά for `Σαλαγκιά`.
- **Lure**: add `fly`. TR label for `micro`/`spoon` = "zoka". Never show "zoka" on `Ζόκα`/`r-zoka` in TR.
- **Bait**: add sand worm (+ optional urchin). TR labels (hamsi, istavrit, sardalya, karides, midye, Kore kurdu, ekmek/hamur). TR trout lakes: hide dead fish, maggots; TR stream trout: hide Bait.
- **Live bait**: hide whole tab for TR inland. Show "≤30 baitfish, ≤12 cm" note TR sea.
- **Rigs**: TR label `r-thieves` = "lüfer aparatı". Hook-count warnings: TR sea >6 hooks/line, çapari >15; TR inland >3 (trout >2); CY dams >1.
- **Gear**: CY boat: bottom longline ≤2×200, traps ≤4, no nets; CY shore: hook and line only. GR: longline ≤150/300, not shore, not May; pots ≤2; cast net 1. TR: hide longline/traps/nets, allow cast net. IL: rod-count licence note.
- **Laws (amber)**: GR inland 2 kg / 3 fish and shore-only (missing in app today); GR spear May/night; GR regional inland closures (Epirus verified; others need data); TR full set above; IL licence + seasonal closure + protected sharks/rays; LB spear licence/night; EG unverified banner. Cyprus: EU RecFishing app note; North Cyprus separate rules (don't apply RoC laws).
