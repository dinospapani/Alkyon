# Alkyon region packs: Northern & Central Europe (GB, IE, NO, SE, FI, DK, DE, NL, AT, CH, PL)
Research date 15/12/2026. Recreational only. "Existing" = exact Greek value from `app-current.md`. `NEW: <Greek> / <English>` = proposed new stored value.
VERIFIED = read on an official/legal page (URL given). UNVERIFIED = common knowledge, forum or blog only, or page not readable. Check UNVERIFIED items before you ship a hard rule.

**Region-wide points (read first)**
- This region needs **two fishing types the app lacks: River and Ice**. Lake ≠ river here: salmon, trout and grayling fishing, trotting, and UK/DE/PL close seasons all depend on running water. Ice fishing is mass-market in FI/SE/NO and common in PL.
- **Kayak / belly boat (float tube)** is common (UK sea kayak, NO, DE/NL/PL belly boat). Proposal: keep the stored type `boat` and add a platform flag (`kayak` / `bellyboat`). Do not add a new type.
- **Live fish as bait is banned or restricted** in DE (Bavaria verified), CH, NL, IE and AT-Salzburg, and is restricted in England. The `Live bait` tab and the `Ζωντανό δόλωμα` / `Καθετή με ζωντανό` / `Συρτή με ζωντανό` cards must be hidden in freshwater there. Sea live bait (e.g. a sandeel for bass in UK/IE) is a separate rule, so keep it in sea fishing types unless a rule says otherwise.
- **Catch-and-release is mandatory in some cases** (UK salmon before 16 June, IE pike >50 cm, NL eel/carp, FI adipose-fin trout, DK/SE coloured sea trout) **and legally risky in others** (CH: angling with the intention to release is prohibited; DE: grey zone). For CH/DE the app should not show a "Released" quick button by default. Use "Returned (undersize / closed season / protected)" instead.
- **Fish-in-possession limits differ:** daily bag (IE, NL, PL, SE, Baltic salmon), slot sizes (NL, PL, IE pike), maximum sizes (NO halibut >2 m, PL). The law engine needs `maxSize` and `slot` (min–max kept) as well as `minSize`.

---

### United Kingdom (GB)
1. **Fishing types**: Shore (very common: beach, pier, rock), Boat (common: charter, small boat, kayak), Lake/stillwater (very common: commercial carp fisheries), **River** (very common: coarse plus game; NEW type), Spear (niche, legal at sea), Ice (none).
2. **Method cards → techniques**
   - *Shore*
     - **Bottom / surf** (label "Beachcasting"): `Surf casting` (beachcasting); `Βυθού` (rock / pier ledgering, "bottom fishing"); `NEW: Uptide (ρίψη κόντρα στο ρεύμα) / Uptiding` (also from shore on fast tides, rarer).
     - **Casting**: `Spinning` (bass lure fishing); `Light / ultralight` (label "LRF"); `Popping / stickbait` (bass topwater).
     - **Float**: `Με πλωτήρα` (float fishing for mackerel / wrasse / garfish); `Τσαπαρί` (label "Feathers", mackerel feathers from piers).
   - *Boat*
     - **Vertical / bottom**: `Βυθού` (label "Downtiding / bottom fishing at anchor"); `NEW: Uptide (ρίψη κόντρα στο ρεύμα) / Uptiding` (casting uptide with grip lead from an anchored boat, a top UK boat method); `Jigging` (label "Pirking / wreck jigging"); `NEW: Flying collar / Flying collar` (long-trace soft eel on a boom over wrecks for pollack / coalfish); `Drifting` (label "Drift fishing", see traps); `Τσαπαρί` ("Feathers").
     - **Trolling**: `Συρτή αφρού` (rare; bass / mackerel).
     - **Casting**: `Spinning`; `NEW: Σιλικόνη κάθετα (shad) / Soft-bait jigging (shad)` (bass / pollack on shads).
   - *Lake / stillwater (coarse)*
     - **Pole & float**: `Απίκο` (label "Pole / whip"); `Waggler` (incl. pellet waggler); `Με πλωτήρα`.
     - **Bottom**: `Feeder / κυπρίνος` ("Feeder", "quiver tip"); `Method feeder`; `Βυθού με δόλωμα` ("Legering"); `Hair rig` (label "Carp: boilies / hair rig, specimen").
     - **Surface**: `Ψωμί στην επιφάνεια (κυπρίνος)` (label "Surface: floaters / bread").
     - **Predator**: `Spinning` (pike / perch lures); `Drop shot`; `NEW: Νεκρό ψάρι για αρπακτικά / Deadbaiting (predators)` (pike deadbait, ledger or float).
     - **Fly**: `Fly fishing` (stillwater trout).
   - *River (NEW type)*
     - **Fly**: `Fly fishing` with styles `NEW: Ξηρή μύγα / Dry fly`, `NEW: Νύμφη / Nymphing`, `NEW: Υγρή μύγα / Wet fly`, `NEW: Streamer / Streamer`, `NEW: Μύγα σολομού (δίχειρο) / Salmon fly (spey, double-handed)`.
     - **Float**: `NEW: Trotting (πλωτήρας στο ρεύμα) / Trotting (stick float, centrepin)`; `Waggler`.
     - **Bottom**: `Feeder / κυπρίνος` (barbel, chub, bream); `Βυθού με δόλωμα` (legering, barbel).
     - **Casting**: `Spinning` (salmon, sea trout, pike, perch); `Drop shot`.
     - **Deadbait**: `NEW: Νεκρό ψάρι για αρπακτικά / Deadbaiting (predators)`.
   - *Spear*: existing list; `Περιπλάνηση` and `Αναμονή` dominate (bass, pollack, wrasse).
3. **Baits**
   - Sea: `b-bloodworm` (label "Ragworm"); `NEW b-lug: Αμμοσκούληκο / Lugworm`; `b-crab` (label "Peeler crab"); `b-mackerel` / `b-mackstrip`; `b-squid`; `NEW b-sandeel: Αμμόχελο / Sandeel` (also live); `b-mussel`; `NEW b-razor: Σωληνάρι / Razor clam`; `b-prawn`; `b-hermit`.
   - Freshwater: `b-maggot`; `NEW b-caster: Κάστερ (νύμφη μύγας) / Casters`; `b-worm` (dendrobaena / lobworm); `b-bread`; `b-corn`; `b-pellet`; `b-boilie`; `NEW b-hemp: Κάνναβη / Hemp`; `NEW b-meat: Κρέας κονσέρβας / Luncheon meat`; `b-sardine` "Νεκρό ψαράκι" (pike deadbait: sardine, smelt, roach); `NEW b-smelt: Οσμέρος / Smelt` (optional).
4. **Rigs / lure types**
   - Rigs, existing: `multi` (label "Flapper / paternoster"); `single`; `bcast` ("Running ledger"); `float`; `feeder`; `apiko` ("Pole rig"); `sinker` ("Running ledger", live bait at sea); `free` ("Freeline").
   - Rigs, NEW: `pulley` (Pulley / pulley pennell); `pennell` (Pennell, 2 hooks); `boom` (Flying collar / boom); `leadclip` (Carp lead clip / helicopter / chod); `zig` (Zig rig); `snap` (Pike snap tackle, wire trace + 2 trebles).
   - Lures, existing: `soft` (sandeel / shad / "jelly worm"); `jig` (pirk); `sabiki` (label "Feathers / hokkai"); `minnow`; `pencil`; `spoon` (Toby); `spin` (Mepps, Devon minnow); `jerk`.
   - Lures, NEW: `fly` (Μύγα / Fly).
5. **Legal constraints that change the UI**

| Rule | UI action | Source | Status |
|---|---|---|---|
| Coarse fish (and eels, some areas) may not be fished on any river in England & Wales 15 Mar–15 Jun | River + coarse species → amber "Close season" | https://www.gov.uk/freshwater-rod-fishing-rules/when-and-where-you-can-fish | VERIFIED |
| Rod licence needed for salmon, trout, freshwater fish, smelt, eel in England (not Tweed) & Wales; under 13 none; 13–16 free junior | Info note (River / Lake) only, no blocking; nothing for sea | https://www.gov.uk/fishing-licences/when-you-need-licence | VERIFIED |
| All salmon caught before 16 June must be released; before that only fly or lure (England) | Salmon + date < 16 Jun → force "Released"; hide bait tab | https://www.gov.uk/government/publications/environment-agency-rod-fishing-byelaws-full-national-byelaws-for-england | VERIFIED |
| Live bait fish only in the water they came from; crayfish never as bait; eels and shad must be returned; max 1 rod for salmon/trout on rivers, 4 overall | Live-bait warning; eel/shad → force "Released" | same as above | VERIFIED |
| Sea bass (2026): C&R only 1 Feb–31 Mar; 3 fish/day rest of year; min 42 cm; nursery areas extra | Bass: bag 3, min 42, C&R window | https://www.gov.uk/government/publications/bass-industry-guidance-2026/bass-fishing-guidance-2025 | VERIFIED |
| Salmon/trout close seasons are regional (byelaws) | Do not hard-code; "Check local byelaws" | https://www.gov.uk/government/collections/local-fishing-byelaws | VERIFIED (that it is regional) |
| Scotland: no rod licence; salmon permission + conservation grades; NI: DAERA / Loughs Agency licence | Separate sub-region later | gov.uk points to separate guide | UNVERIFIED details |
| Spearfishing legal at sea, no licence; bass min size applies | Keep Spear | none official found | UNVERIFIED |

6. **Name clashes / traps**: "Drifting" in UK = drift fishing over sand (bait or lure), like ours. "Ledger/leger" = bottom bait rig, not a book. "Bloodworm" in UK coarse = chironomid larva, while our `b-bloodworm` = marine ragworm (big trap). "Feathers" = string of feather lures ≈ `Τσαπαρί`. "Pole" = 10–16 m take-apart pole with elastic ≈ `Απίκο`, not "pole" as rod. "Pirk" = heavy metal jig. "Uptide" ≠ "up-trolling". "Match fishing" = competition, not a technique.

---

### Ireland (IE)
1. **Fishing types**: Shore (very common; bass, mackerel, rock), Boat (common; shark / ray / wreck), Lake (very common; pike, coarse, wild brown trout on loughs), **River** (common; salmon, sea trout, trout), Spear (niche), Ice (none).
2. **Method cards** are the same as GB, with these changes:
   - *Lake (loughs)*: **Fly** first. `Fly fishing` with `NEW: Υγρή μύγα / Wet fly` (lough-style drift with team of wets), `NEW: Ξηρή μύγα / Dry fly` (mayfly / "dapping" as label).
   - *Boat*: `Drifting` (label "Drift fishing"); `Βυθού`; `NEW: Uptide (ρίψη κόντρα στο ρεύμα) / Uptiding`; `Jigging`; `Τσαπαρί`. Blue shark: `Drifting` with chum (rubby dubby, label) and bait `b-mackerel`.
   - *Shore*: Bass on `Spinning` / `Popping / stickbait` / `Surf casting`.
   - *Live-bait cards*: hide in freshwater (see laws).
3. **Baits**: same as GB sea list (lugworm, ragworm `b-bloodworm`, peeler crab `b-crab`, mackerel, sandeel); freshwater: maggots, worm, sweetcorn, bread, deadbait (no live).
4. **Rigs / lures**: as GB. Pike: `snap` NEW, wire trace NEW gear flag. Lures add `fly` NEW.
5. **Legal**

| Rule | UI | Source | Status |
|---|---|---|---|
| Use of live fish as bait prohibited | Hide Live bait in Lake/River | https://www.fisheriesireland.ie/news/media-releases/angling-regulations-reminder-ahead-of-summer-season | VERIFIED |
| Pike: 1 per day; pike > 50 cm must be returned | Pike: bag 1, max kept 50 cm | same | VERIFIED |
| Coarse: 4 per day; none > 25 cm may be killed; max 2 rods; no transfer of live roach | Coarse bag 4, kill-max 25; rods ≤ 2 | same | VERIFIED |
| Bass: closed for rod 15 May–15 Jun; max 2 per 24 h | Bass closed season + bag 2 | https://www.irishstatutebook.ie/eli/2007/si/368 | VERIFIED |
| Bass min size 40 cm | Bass min 40 | https://www.irishstatutebook.ie/2006/en/si/0230.html | VERIFIED |
| Salmon / sea trout: state licence + carcass tags; many rivers C&R-only | Info note | not checked | UNVERIFIED |

6. **Traps**: "Dapping" (live mayfly on blow line) ≠ dropping. Irish "coarse" includes pike in law in some texts, so treat pike separately. Bass rules in Ireland ≠ UK (2 fish, 40 cm, May–June closure vs UK 3 fish, 42 cm, Feb–Mar C&R): country must come from GPS, not the app language.

---

### Norway (NO)
1. **Fishing types**: Boat (very common; fjord / coast, tourist camps), Shore (very common; rock / quay spinning), **River** (salmon / sea trout, high value), Lake (common; trout, char, perch, pike in east), **Ice** (common inland / north), Kayak (growing), Spear (niche).
2. **Method cards**
   - *Boat*
     - **Vertical**: `Jigging` (label "Pilkfiske / pirk", cod, coalfish, ling); `NEW: Σιλικόνη κάθετα (shad) / Soft-bait jigging (shad)` ("jigge med gummifisk / shad", halibut, cod); `Βυθού` ("bunnfiske med agn", label "Bait drift", ling, tusk, cusk); `Τσαπαρί` ("makrellslo", mackerel feathers); `Drifting` (label "Drivfiske").
     - **Deep**: `Καθετή βαθιά` (label "Deep sea / electric reel", redfish, tusk, ling).
     - **Trolling**: `Συρτή αφρού` (coalfish, sea trout, rare).
     - **Casting**: `Spinning` (coalfish, pollack "lyr").
   - *Shore*: **Casting**: `Spinning` ("sluk", sea trout "sjøørret", pollack, coalfish); `Fly fishing` (coastal sea trout, reuse value in Shore); `Light / ultralight`. **Bottom**: `Βυθού` (cod, plaice from quay). **Float**: `Με πλωτήρα` ("dupp"), `Τσαπαρί` (mackerel from quay).
   - *River*: **Fly**: `Fly fishing` + `NEW: Μύγα σολομού (δίχειρο) / Salmon fly (spey, double-handed)` ("fluefiske etter laks"). **Casting**: `Spinning` ("sluk / spinner", where allowed). **Bait**: `Βυθού με δόλωμα` ("mark", worm, where allowed).
   - *Lake*: `Spinning`, `Fly fishing`, `Με πλωτήρα` ("mark og dupp"), `Τρόλινγκ` (reuse; trout in large lakes, e.g. Mjøsa).
   - *Ice (NEW)*: `NEW: Pilk στον πάγο / Ice jigging (balance jig)` ("isfiske med pilk / balansepilk"); `NEW: Μορμίσκα / δόλωμα στον πάγο / Ice bait fishing (mormyshka, pimpel)` ("blink og mark").
3. **Baits**
   - Sea: `NEW b-herring: Ρέγγα / Herring (sild)`; `b-mackerel` / `b-mackstrip` ("makrell"); `b-squid` ("blekksprut"); `b-prawn` ("reke"); `b-mussel` ("blåskjell"); `b-bloodworm` (label "Ragworm / fjæremark").
   - Fresh: `b-worm` ("mark", most common); `b-maggot`; `b-corn`; `NEW b-troutdough: Ζύμη πέστροφας / Trout dough (PowerBait)`.
4. **Rigs / lures**
   - Rigs: `multi` (label "Paternoster / slo"); `single`; `sinker`; `float`.
   - Lures: `jig` (label "Pilk / pirk", 200–1000 g); `soft` (shad / "gummifisk", halibut); `spoon` ("sluk", the core Norwegian lure; e.g. "Møresilda" type); `sabiki` ("makrellslo"); `spin`; `minnow` ("wobbler").
   - Lures NEW: `fly`; `bal` (Balance jig / pilkki, ice); `mormy` (Mormyshka / ice jig).
5. **Legal**

| Rule | UI | Source | Status |
|---|---|---|---|
| Tourist export: 18 kg fish/person, max twice per year, only if fished from a registered tourist-fishing business; tourists may only use hand-held gear | NO + non-resident: hide passive gear (net, longline, pot); info "export quota 18 kg"; optional weight total | https://www.regjeringen.no/no/tema/mat-fiske-og-landbruk/fiskeri-og-havbruk/1/fiskeri/turistfiske/id2601773/ | VERIFIED (page dated 2022; 18 kg consistent with Toll page title, not fetched) |
| Tourists may only use hand-held tackle | Hide passive gear for tourists | https://fiskeridir.no/English/Fishing-in-Norway/Minimum-sizes | VERIFIED |
| Halibut: closed all year south of Stad (62°N); north of Stad closed 20 Dec–20 Apr (all gear); min 84 cm (own use); halibut > 2 m (1.6 m headless) must be released | Halibut: closed seasons by latitude, min 84, max 200 cm | https://www.fiskeridir.no/fritidsfiske/kveite-for-fritidsfiskarar | VERIFIED |
| Line max 100 hooks/person; nets ≤ 210 m (residents) | Gear limits | same | VERIFIED |
| Protected (no fishing): spiny dogfish, porbeagle, basking shark, common eel; cod banned year-round in Oslofjord (Telemark → Swedish border) inside baseline; 14 Skagerrak spawning areas closed 1 Jan–30 Apr | Species "Protected → must release"; zone note for Oslofjord cod | https://www.fiskeridir.no/fritidsfiske/freda-og-delvis-freda-artar | VERIFIED |
| Redfish ("uer") north of Stad: no fishing 1 Jun–31 Aug except jigging; lobster seasons; bluefin tuna needs permit | Species notes | same | VERIFIED |
| Minimum sizes per species/area: regulation 2021-12-23-3910, ch. 10 (Lovdata) | Load table from Lovdata | https://fiskeridir.no/English/Fishing-in-Norway/Minimum-sizes | VERIFIED (pointer); numbers not extracted |
| Salmon / sea trout / sea char in rivers: state fishing fee (fiskeravgift) from 18 years + local fiskekort; rod in sea: no fee | River + salmonid → info note | https://www.miljodirektoratet.no/ansvarsomrader/arter-naturtyper/fiske/nar-kan-jeg-fiske-laks-sjoorret-og-sjoroye/betale-fiskeravgift/ | VERIFIED |
| Anadromous salmonids at sea: rod / handline all year except listed areas / periods; 100 m river-mouth zone closed except rod from land in open season | Zone warning near river mouths (needs geodata) | https://www.statsforvalteren.no/siteassets/fm-agder/dokument-agder/miljo-og-klima/fiskeforvaltning/sjolaksefiske/forskrift-om-fiske-etter-anadrome-laksefisk-i-sjoen---lovdata.pdf | VERIFIED (older consolidated copy; 2026 regulation FOR-2026-05-18-859 exists, check) |
| Live fish as bait in freshwater banned | Hide Live bait in Lake/River | not verified | UNVERIFIED |
| Spearfishing allowed at sea for marine species; not salmonids | Keep Spear; hide salmon/sea trout species in Spear | blogs only | UNVERIFIED |

6. **Traps**: "Pilk" (NO/DK/DE "Pilker") = heavy metal jig, while Finnish "pilkki" = ice jigging, so the same word means different methods. "Sluk" = spoon, not spinner. "Uer" = redfish (Sebastes), not tusk ("brosme"). "Lyr" = pollack, "sei" = coalfish/saithe. "Makrellslo/makrellsøkke" = feathers. "Dupp" = float.

---

### Sweden (SE)
1. **Fishing types**: Lake (very common; pike, perch, zander), **Ice** (very common: "pimpelfiske", "pilkfiske"), Boat (common; lake trolling, Baltic pike in archipelago, west-coast mackerel / cod), Shore (common; coastal sea trout "kustfiske", pier herring), **River** (salmon / trout / grayling, north), Kayak / belly boat (common), Spear (restricted).
2. **Method cards**
   - *Lake / boat on lake*: **Casting**: `Spinning` ("spinnfiske", pike / perch); `Drop shot`; `Texas / Carolina / Ned`. **Vertical**: `NEW: Σιλικόνη κάθετα (shad) / Soft-bait jigging (shad)` ("vertikalfiske", zander, perch). **Trolling**: `Τρόλινγκ` ("trolling", salmon / trout on Vänern / Vättern, pike); `Συρτή με downrigger`. **Float / bait**: `Με πλωτήρα` ("mete" = float / bait angling); `NEW: Νεκρό ψάρι για αρπακτικά / Deadbaiting (predators)` ("betesfiske gädda"). **Fly**: `Fly fishing` (pike fly common).
   - *Ice (NEW)*: `NEW: Pilk στον πάγο / Ice jigging (balance jig)` ("pimpelfiske / pilk med balanspirk"); `NEW: Μορμίσκα / δόλωμα στον πάγο / Ice bait fishing (mormyshka, pimpel)` ("pimpel med mask"); `NEW: Tip-up (σημαία) / Tip-up (pike, deadbait)` ("angelfiske / ismete med flagga").
   - *Shore (sea)*: `Spinning` ("kustfiske efter havsöring", label "Coastal sea trout spinning"); `Fly fishing` (coastal sea trout); `Τσαπαρί` ("sillfiske med sillpaternoster / makrillhäckla"); `Με πλωτήρα` (garfish "näbbgädda").
   - *Boat (sea)*: `Τσαπαρί` (mackerel "makrillhäckla"); `Jigging` ("pilkfiske" for cod, where open); `Βυθού` (flatfish).
   - *River*: `Fly fishing` + fly styles; `Spinning`.
3. **Baits**: fresh: `b-worm` ("mask"), `b-maggot` ("fluglarver"), `NEW b-chiro: Προνύμφη χειρονόμου / Bloodworm (chironomid)` (ice), `b-sardine` "Νεκρό ψαράκι" (pike deadbait: smelt "nors", herring "strömming"), `b-corn`, `b-bread`. Sea: `NEW b-herring` ("sill"), `b-bloodworm` (ragworm "havsbornborste"), `b-mussel`, `b-prawn` ("räka").
4. **Rigs / lures**: rigs `float`, `single`, `multi` ("paternoster"), NEW `tipup`, NEW `snap` (pike). Lures: `soft` (jigg / shad), `jerk` (jerkbait), `spoon` ("skeddrag", "kustwobbler" = casting spoon), `spin`, `crank`, `minnow` ("wobbler"), `troll` (trolling plug); NEW `fly`, `bal`, `mormy`.
5. **Legal**

| Rule | UI | Source | Status |
|---|---|---|---|
| Hand-held gear (rod, jig etc., ≤ 10 hooks) free for everyone on the coast; non-residents only hand gear | Hide passive gear for tourists | https://www.lansstyrelsen.se/halland/djur/fiske/fiskeregler-i-havet-i-halland.html | VERIFIED (Halland; national rule) |
| Salmon + sea trout (coast): closed 1 Oct–31 Mar inside coastal area; min 45 cm; max 2 salmon/sea trout per day combined (Skagerrak/Kattegat, Halland) | Sea trout/salmon: season + bag 2 + min 45 | Halland page above; https://www.lansstyrelsen.se/download/18.531e1a571a0865dff191113a/1789111606066/Fiskeregler%20i%20havet%20Lst%20VG%202026.pdf | VERIFIED (west coast); Baltic counties differ |
| Cod (Kattegat/Skagerrak coast): banned 1 Jan–31 Mar inside trawl limit, min 30 cm; protection zones | Cod season warning (west coast) | same VG 2026 PDF | VERIFIED |
| Baltic (SD 22–32): recreational cod prohibited; release (bycatch may be kept in SD 27–32); salmon 1 fin-clipped/day | Baltic geofence: cod → release | https://lawplayer.com/eu/act/32026R2707 (EU Reg. 2026/2707) | VERIFIED (secondary mirror of EU text) |
| Eel protected: no fishing | Eel → must release; hide eel as target | VG 2026 PDF | VERIFIED |
| West coast (VG): firearms incl. spear guns ("harpungevär") banned | Spear: hide speargun techniques in VG | VG 2026 PDF | VERIFIED (VG only); national rule UNVERIFIED |
| Lakes: free rod fishing on coast + 5 big lakes (Vänern, Vättern, Mälaren, Hjälmaren, Storsjön); other lakes need fiskekort | Info note | none opened | UNVERIFIED |

6. **Traps**: "Mete" = float/bait fishing (not "meat"). "Pimpel" = small ice jig/spoon. "Pilk" in Swedish = sea jig AND ice jig. "Gädda" pike, "gös" zander, "abborre" perch. "Kustwobbler" is a spoon-like casting lure, not a crankbait.

---

### Finland (FI)
1. **Fishing types**: **Ice** (very common: "pilkkiminen" is the national pastime), Lake (very common), Boat / lake trolling (very common: "uistelu"), **River** (rapids "koski": trout, salmon, grayling), Shore / sea (archipelago pike, perch, sea trout limited), Kayak, Spear (rare).
2. **Method cards**
   - *Ice (NEW, first in winter)*: `NEW: Pilk στον πάγο / Ice jigging (balance jig)` ("pilkkiminen tasapainopilkillä"); `NEW: Μορμίσκα / δόλωμα στον πάγο / Ice bait fishing (mormyshka, pimpel)` ("pilkkiminen, mormuska, morri"); `NEW: Tip-up (σημαία) / Tip-up (pike, deadbait)` ("pilkkiongella / syöttikoukku", label).
   - *Lake / boat*: **Trolling**: `Τρόλινγκ` ("vetouistelu", lake trout / salmon / pike / zander); `Συρτή με downrigger`. **Casting**: `Spinning` ("heittokalastus / virvelöinti"); `Drop shot`. **Vertical**: `NEW: Σιλικόνη κάθετα (shad) / Soft-bait jigging (shad)` ("vertikaalijigaus", zander). **Float**: `Με πλωτήρα` ("onginta", free public right). **Fly**: `Fly fishing`.
   - *River*: `Fly fishing` + styles; `Spinning`.
   - *Shore (sea)*: `Spinning` (pike / perch / sea trout); `Με πλωτήρα`; `Τσαπαρί` ("silakkalitka", herring rig).
3. **Baits**: `b-worm` ("mato"), `b-maggot` ("toukka"), `NEW b-chiro` ("surviaissääsken toukka", ice), `b-sardine` "Νεκρό ψαράκι" ("syöttikala"), `b-bread`, `b-corn`.
4. **Rigs / lures**: rigs `float`, `single`, NEW `tipup`. Lures: `minnow` ("vaappu", Rapala; the main lure), `spoon` ("lusikka"), `spin` ("lippa"), `soft` (jigi), `troll`; NEW `bal` ("tasapainopilkki"), `mormy` ("mormuska"), `fly`.
5. **Legal**

| Rule | UI | Source | Status |
|---|---|---|---|
| Fisheries management fee (kalastonhoitomaksu) for ages 18–69 fishing with lures (and traps / crayfish); exempt if 65+ by 31 Dec 2023 | Lure methods → info "fee required" | https://www.eraluvat.fi/en/fishing | VERIFIED |
| Angling ("onginta"), ice fishing ("pilkkiminen") and herring rig = free public right, no fee | Float/Ice bait: no fee note | https://www.hel.fi/en/culture-and-leisure/outdoor-activities-parks-and-nature-destinations/fishing/fishing-regulations | VERIFIED (city page restating Fishing Act) |
| Rapids / flowing waters need owner permit even with fee | River + Spinning/Fly → "local permit" | eraluvat.fi above | VERIFIED |
| Wild trout (adipose fin intact): fully protected in sea and inland south of 64°N; must release. Planted trout (fin clipped) min 50 cm | Trout entry → "Adipose fin: yes/no" toggle; yes + protected zone → force release | https://eraluvat.fi/en/fishing/fisheries-management/minimum-catch-sizes-and-protection-periods.html | VERIFIED |
| Zander min 42 cm; salmon min 60 cm (50 in Bay of Bothnia north of 63°30'), 2/day; grayling 35 cm (S) / 30 cm (N), protected 1 Apr–31 May inland S of 67°N, fully in Baltic; landlocked salmon protected in Vuoksi/Hiitolanjoki | Species rules | same | VERIFIED |
| Baltic EU cod / salmon rules (as SE) | Baltic geofence | https://lawplayer.com/eu/act/32026R2707 | VERIFIED |
| Spearfishing rules | Keep Spear, no specifics | not found | UNVERIFIED |

6. **Traps**: "Pilkki" = ice jig and "pilkkiminen" = ice fishing, not sea pirking. "Onki" = pole/float rod (≈ `Απίκο`/`Με πλωτήρα`). "Uistin" = any lure, "uistelu" = trolling. "Viehe" = lure (legal term for the fee).

---

### Denmark (DK)
1. **Fishing types**: Shore (very common; coastal sea trout "kystfiskeri" with wading, garfish, flatfish), Boat (common; Øresund / Langeland cod-pirk trips, Baltic now restricted), Lake (put & take trout "P&T" very common; pike / perch / zander), River (Gudenå, Karup, salmon / sea trout), Kayak / belly boat (common), Spear (legal with rules), Ice (rare).
2. **Method cards**
   - *Shore*: **Casting**: `Spinning` (label "Kystfiskeri / coastal sea trout spinning"); `Fly fishing` (reuse; "fluefiskeri på kysten"); `Με πλωτήρα` + rig `bomb` (label "Bombarda + flue / Spirolino"); `Βυθού` ("bundfiskeri", flatfish, eel not allowed); `Με πλωτήρα` ("flådfiskeri", garfish "hornfisk" with herring strip).
   - *Boat*: `Jigging` ("pirkfiskeri", cod / coalfish, Øresund & Kattegat where open); `Βυθού` ("medefiskeri", flatfish); `Τσαπαρί` (mackerel / herring "sildeforfang").
   - *Lake (P&T)*: `Με πλωτήρα` (with trout dough, "Powerbait"); `Spinning`; `Fly fishing`.
   - *River*: `Fly fishing` + styles; `Spinning`; `Βυθού με δόλωμα` ("orm" worm, where allowed).
3. **Baits**: sea `b-bloodworm` (label "Børsteorm / ragworm"), `NEW b-lug` ("sandorm"), `NEW b-herring` ("sild", for garfish), `b-mussel`, `b-prawn` ("rejer"); fresh `NEW b-troutdough`, `b-worm`, `b-maggot`, `b-corn`.
4. **Rigs / lures**: rigs `bomb` (label "Bombarda / Spirolino"), `float`, `multi`, `bcast`. Lures: `spoon` (label "Kystblink / Kystwobbler": Snaps, Møresilda, Falkfish types; core sea-trout lure), `soft`, `jig` ("pirk"), `sabiki` ("sildeforfang"), `minnow`; NEW `fly`.
5. **Legal**

| Rule | UI | Source | Status |
|---|---|---|---|
| Lystfisketegn required age 18 → pension age (2026: 214 kr/yr, 150 kr/wk, 46 kr/day); covers spearfishing; fritidsfisketegn (347 kr) for nets / traps | Info note; passive gear only with "fritidsfisketegn" | https://www.borger.dk/kultur-og-fritid/ud-i-naturen/fisketegn | VERIFIED |
| Sea trout min 40 cm; coloured (spawning) sea trout closed 16 Nov–15 Jan (Wadden Sea / Bornholm 16 Sep–end Feb); only bright fish may be kept | Sea trout entry → "Coloured? yes/no"; yes + date → force release | https://cdn2.gopublic.dk/fvstfisk/Media/638618188005114033/Fredning_og_mindstemaal_i_saltvand_2024.pdf | VERIFIED (2024 edition; check 2026) |
| Salmon min 60 cm; 1 fin-clipped salmon/person/day | Salmon bag 1 | same | VERIFIED (2024) |
| Bass min 42 cm; C&R zone ICES 4b south of Hanstholm (2024 rules) | Bass rules (dated) | same | VERIFIED (2024; outdated risk) |
| Saltwater eel angling banned 1 Jan 2024–31 Mar 2025 (then gear/season rules) | Eel → warn | same | VERIFIED (2024 doc) |
| Western Baltic SD 22–24: recreational cod banned (2024 doc); EU 2027: banned SD 22–32 | Geofence Baltic → cod release | same + https://lawplayer.com/eu/act/32026R2707 | VERIFIED |
| Spearfishing: saltwater only, single point spear/harpoon, no scuba, snorkel only, sunrise–sunset; eel may not be hunted; ≥ 300 m from others' gear (per symbols); need fisketegn | Spear: hide `Χταπόδι με το χέρι`-like irrelevant cards; night ban note; eel hidden | https://www.fiskepleje.dk/-/media/sites/fiskepleje/kyst/fiskeriregulering/uv-jagt.pdf | VERIFIED |
| River-mouth protection zones (fredningsbælter, usually 500 m; seasonal or year-round) | Needs geodata; warn near stream mouths | Fiskeristyrelsen local rule PDFs (e.g. https://fiskeristyrelsen.dk/fileadmin/user_upload/Fiskeristyrelsen/Lyst-_og_fritidsfiskeri/Saerlig_lokale_regler/Kolding_Fjord.pdf) | UNVERIFIED (distances not read) |

6. **Traps**: "Pirk" = heavy jig (= `Jigging`), "blink" = spoon, "kystwobbler" = slim casting spoon, "bombarda" = casting float (as ours) but used with a fly. "Medefiskeri" = bait fishing in general. "Put & Take" = stocked trout lakes (a venue type, not a technique). "Hornfisk" = garfish (`b-garfish` exists as bait; also a target).

---

### Germany (DE)
1. **Fishing types**: Lake (very common), **River** (very common: Rhine, Elbe, Oder; zander, perch, barbel), Boat (common; Baltic "Kutter" pirk trips, Baltic small-boat flatfish; lakes), Shore (common; Baltic coastal sea trout "Meerforelle", "Brandungsangeln" surf), Kayak / belly boat (very common), Ice (rare), Spear (banned in practice).
2. **Method cards**
   - *Lake / River*
     - **Predator** ("Raubfischangeln", put first): `Spinning`; `NEW: Σιλικόνη κάθετα (shad) / Soft-bait jigging (shad)` ("Gufieren / Faulenzen / Jiggen", label "Jigging with shads"); `Drop shot` ("Dropshot"); `Texas / Carolina / Ned`; `NEW: Νεκρό ψάρι για αρπακτικά / Deadbaiting (predators)` ("Köderfischangeln mit totem Köderfisch"); `Fly fishing` (pike fly).
     - **Feeder / Bottom**: `Feeder / κυπρίνος` ("Feederangeln"); `Method feeder`; `Βυθού με δόλωμα` ("Grundangeln"); `Hair rig` (label "Karpfenangeln").
     - **Float**: `Με πλωτήρα` ("Posenangeln"); `Απίκο` ("Stippen", pole); `Waggler`.
     - **Trout lakes**: `Με πλωτήρα` + rig `bomb` (label "Sbirolino / Spirolino"), bait `NEW b-troutdough` ("Forellenteig"). This is a big DE/AT/NL put-&-take segment.
     - **Fly**: `Fly fishing` + styles (trout / grayling).
   - *Boat*: `Jigging` ("Pilken", Kutter cod / now flatfish & mackerel); `Drifting` ("Driftangeln" on flatfish); `Τσαπαρί` ("Heringsvorfach", herring); `Τρόλινγκ` ("Schleppangeln", Baltic sea trout / salmon, lakes where allowed).
   - *Shore*: `Spinning` ("Meerforellenangeln an der Küste", label); `Fly fishing` (coast); `Surf casting` ("Brandungsangeln", flatfish / cod / whiting).
3. **Baits**: fresh: `b-maggot` ("Maden"), `NEW b-caster` ("Caster"), `b-worm` ("Tauwurm / Dendrobena"), `b-corn` ("Mais"), `b-boilie`, `b-pellet`, `b-bread`, `NEW b-chiro` ("Mückenlarven / Zuckmückenlarven"), `NEW b-troutdough`, `b-sardine` "Νεκρό ψαράκι" ("toter Köderfisch"). Sea: `NEW b-lug` ("Wattwurm"), `b-bloodworm` (label "Seeringelwurm"), `b-mussel`, `NEW b-herring`.
4. **Rigs / lures**: rigs `float`, `feeder`, `bcast` ("Laufblei"), `bomb` ("Sbirolino"), `multi` ("Paternoster / Brandungsvorfach"), NEW `leadclip`, NEW `snap` (+ wire leader flag "Stahlvorfach"), NEW `pulley`. Lures: `soft` ("Gummifisch / Shad", top seller), `head` ("Jigkopf"), `spin` ("Spinner"), `spoon` ("Blinker"; "Küstenblinker"), `minnow` ("Wobbler"), `jerk` ("Jerkbait"), `jig` ("Pilker"), `sabiki` ("Heringspaternoster"); NEW `fly`.
5. **Legal**

| Rule | UI | Source | Status |
|---|---|---|---|
| Bavaria: fishing with **live bait fish** banned; also banned: lights, explosives, fish forks / harpoons / spears / arrows, snag hooks, traps, drones; max 2 hand lines with ≤ 6 hook points total | DE-BY: hide Live bait tab (fresh), hide Spear type; rods ≤ 2 | https://www.gesetze-bayern.de/Content/Document/BayAVFiG-15 | VERIFIED |
| Other states: live bait fish banned in most (animal welfare) | Default DE: hide Live bait in Lake/River | none read per state | UNVERIFIED (per state) |
| Schleswig-Holstein coast: spears, harpoons banned; sea trout min 40 cm, closed 1 Oct–31 Dec for fish in spawning colours; cod 38 cm (Baltic) / 35 cm (North Sea); bass 42 cm; pike closed 15 Feb–30 Apr | DE-SH: hide Spear; sea trout "coloured?" toggle | https://faolex.fao.org/docs/pdf/ger108420.pdf (KüFVO 2019, version to 31 Dec 2023) | VERIFIED (text expired 2023; successor not read) |
| Baltic SD 22–32: recreational cod prohibited (2027) | Baltic geofence: cod → release | https://lawplayer.com/eu/act/32026R2707 | VERIFIED |
| Catch-and-release: no explicit federal ban, but releasing without a "reasonable reason" is treated as an animal-welfare offence risk (TierSchG §17), and keepnets are restricted in some states | Do not promote "C&R"; use "Returned (undersize / closed season)"; no "released" leaderboard in DE | https://www.dafv.de/images/dafv/Angeln_und_Fischen/AKA-Veroeffentlichungen/Ver%C3%B6ffentlichung_Nr._6_AKA_-_Catch_and_Release.pdf (DAFV, angling federation) | UNVERIFIED (not a legal text) |
| Fischereischein (exam) required for freshwater; Urlauberfischereischein exists in SH; coastal permit rules per state | Info note | https://serviceportal.schleswig-holstein.de/Verwaltungsportal/FVS/FV/MELUR/Fischerei/Help/Merkblatt_Urlauberfischereischein.pdf (not read) | UNVERIFIED |

6. **Traps**: "Pilken" (DE) = sea jigging (= `Jigging`), but "Pilkangeln" in an ice context = ice jigging. "Spirolino / Sbirolino / Bombarde" = our `Μπομπάρδα`. "Driften / Driftangeln" = boat drift (ours), not tuna chumming. "Stippen" = pole fishing (≈ `Απίκο`). "Grundangeln" = bottom. "Feedern". "Schleppangeln" = trolling. "Köderfisch" = baitfish (live or dead: the app must ask "dead"). "Zander" ≠ "Sander": same fish, spelling variants.

---

### Netherlands (NL)
1. **Fishing types**: Lake / canal / polder (very common), River (common: Maas, Rhine branches), Shore / sea (common: piers, beach for flatfish / whiting / bass), Boat (sea charters "wrakvissen"; lake predator boats), Kayak / belly boat (common), Ice (rare), Spear (UNVERIFIED legality).
2. **Method cards**
   - *Lake / river*
     - **Predator** ("roofvissen"): `Spinning`; `NEW: Σιλικόνη κάθετα (shad) / Soft-bait jigging (shad)` ("verticalen", zander); `Drop shot`; `NEW: Νεκρό ψάρι για αρπακτικά / Deadbaiting (predators)` ("dood aas"); `Fly fishing`.
     - **Coarse**: `Feeder / κυπρίνος` ("feederen"); `Method feeder`; `Απίκο` ("vaste stok / pole"); `Waggler`; `Με πλωτήρα` ("dobberen").
     - **Carp**: `Hair rig` ("karpervissen"), `Ψωμί στην επιφάνεια (κυπρίνος)`.
   - *Shore*: `Surf casting` ("strandvissen"); `Βυθού` (pier "pieren"); `Spinning` (bass "zeebaars").
   - *Boat*: `Jigging` ("wrakvissen / pilken"); `Βυθού`; `Τσαπαρί` (mackerel "makreelvissen").
3. **Baits**: fresh `b-maggot` ("maden"), `NEW b-caster`, `b-worm` ("worm / dauwpier"), `b-corn` ("maïs"), `b-boilie`, `b-pellet`, `b-bread`, `NEW b-chiro` ("muggenlarve"), `b-sardine` "Νεκρό ψαράκι" ("dood aas", allowed outside spring ban). Sea: `NEW b-lug` ("zager" is ragworm `b-bloodworm`; "pier" = lugworm NEW b-lug), `b-mussel`, `b-squid`, `NEW b-herring`.
4. **Rigs / lures**: same as DE; NEW `leadclip`, `snap`; NEW `fly`.
5. **Legal**

| Rule | UI | Source | Status |
|---|---|---|---|
| Live vertebrates (fish, amphibians…) as bait banned; maggots / worms allowed | Hide Live bait tab (fresh) | https://a.storyblok.com/f/287388201423845/x/33768665d0/veldgids-controle-visdocumenten-sportvisunie-2026.pdf | VERIFIED (federation field guide restating law) |
| Closed seasons: pike 1 Mar → last Sat of May (min 45 cm); zander & perch 1 Apr → last Sat of May (42 / 22 cm); salmon & sea trout closed all year; brown trout 1 Oct–31 Mar | Species seasons | same | VERIFIED |
| **Bait ban 1 Apr → last Sat of May**: no fish pieces, dead fish, most artificial lures (flies < 2.5 cm exempt), no zander-dropshot / worm rigs; IJsselmeer 16 Mar–1 Jul; exempt Zeeland waters | Date in window → hide predator cards & lure tab (lake/river), amber note | same | VERIFIED |
| Take-home: max 15 fish, ≤ 5 over 25 cm; pike 1 (45–80 cm); zander 2 (42–70 cm); perch 3 (22–45 cm); eel and carp must be released immediately | Slots + force release eel / carp | same | VERIFIED |
| VISpas: 2 rods (3 with extra permit), ≤ 3 hooks each; night fishing only with permit sticker | Rods ≤ 2 note | same | VERIFIED |
| Sea fishing: no VISpas needed | Info | not read | UNVERIFIED |
| Spearfishing / underwater hunting | Hide by default | not found | UNVERIFIED |

6. **Traps**: "Pier" = lugworm (not jetty!), "zager" = ragworm. "Dobber" = float. "Vaste stok" = pole. "Dood aas" = deadbait. "Verticalen" = vertical jigging from boat (freshwater zander), not sea `Καθετή`.

---

### Austria & Switzerland (AT, CH)
1. **Fishing types**: Lake (very common; alpine lakes, trout / char / whitefish / pike / perch), River (very common; fly for trout / grayling), Boat (lakes; "Hegene" for whitefish, trolling "Schleppangeln"), Ice (rare: alpine lakes, local), Shore (lake shore), Kayak (rare), Spear (banned).
2. **Method cards**
   - *Lake*
     - **Whitefish / perch vertical**: `NEW: Hegene (νύμφες κάθετα) / Hegene (whitefish nymph rig)` ("Hegene / Gambe": multi-nymph vertical rig for Felchen / Renken, CH/AT/S-DE; very common, no existing equivalent).
     - **Trolling**: `Τρόλινγκ` ("Schleppangeln", lake trout / char, often licence-restricted); `Συρτή με downrigger` (Lake Geneva etc.).
     - **Casting**: `Spinning`; `Drop shot`; `NEW: Σιλικόνη κάθετα (shad) / Soft-bait jigging (shad)`.
     - **Float / bottom**: `Με πλωτήρα` (+ rig `bomb` "Sbirolino" in trout ponds); `Βυθού με δόλωμα`; `Feeder / κυπρίνος`.
   - *River*: `Fly fishing` + styles (`NEW: Νύμφη / Nymphing` and `NEW: Ξηρή μύγα / Dry fly` lead); `Spinning`; `Βυθού με δόλωμα` (worm, where allowed).
3. **Baits**: `b-worm`, `b-maggot`, `NEW b-troutdough` ("Forellenteig", ponds), `b-corn`, `NEW b-chiro`, `b-sardine` "Νεκρό ψαράκι" (dead only), `b-bread`.
4. **Rigs / lures**: NEW rig `hegene`; `bomb`, `float`, `bcast`. Lures: `spoon` ("Löffel / Blinker"), `spin`, `minnow`, `soft`; NEW `fly` (incl. nymphs for Hegene).
5. **Legal**

| Rule | UI | Source | Status |
|---|---|---|---|
| CH: live bait fish prohibited (VBGF Art. 5b); cantons may allow native species, mouth-hooked only, never on trolling / moving gear, anglers with SaNa | CH: hide Live bait (fresh); if canton allows, show only with `Με πλωτήρα` / static | https://www.bafu.admin.ch/dam/bafu/de/dokumente/biodiversitaet/uv-umwelt-vollzug/lebende_koederfische.pdf.download.pdf/lebende_koederfische.pdf ; https://juriup.ch/de/gesetze/vbgf/vbgf-2021-01-01.pdf | VERIFIED |
| CH: barbed hooks only where the canton allows (lakes / reservoirs, anglers with SaNa); default = barbless | Gear: "barbless" default flag in CH | juriup VBGF Art. 5b Abs. 4 above | VERIFIED |
| CH: angling **with the intention to release** prohibited (TSchV Art. 23 Abs. 1 Bst. a); release allowed only individually for ecological reasons, native species | Hide "Catch & release" option and any "released" stats; allow "Returned (undersize / closed / protected)" | https://www.ag.ch/media/kanton-aargau/bvu/umwelt-natur/fischerei/informationen-fuer-fischer/angelfischerei-freilassenvonfischen-12-8-2014.pdf | VERIFIED (federal BAFU/BLV enforcement aid) |
| AT: fishing law per state (9 laws); Fischerkarte + permit of the water owner; exam in most states | Info note | https://www.oesterreich.gv.at/themen/reisen_und_freizeit/freizeit-in-der-natur/fischen.html | VERIFIED |
| AT-Salzburg: live vertebrates as bait banned (unless state permits); harpoons, fish spears, snagging, lights banned | AT-5: hide Live bait + Spear | https://www.oesterreich.gv.at/themen/reisen_und_freizeit/freizeit-in-der-natur/fischen/5/Seite.3170048.html | VERIFIED |
| AT-Tirol: harpoons, stabbing, snagging, light banned (live bait not stated) | AT-7: hide Spear | https://www.oesterreich.gv.at/themen/reisen_und_freizeit/freizeit-in-der-natur/fischen/7/Seite3170060.html | VERIFIED |
| CH spearfishing in lakes | Hide Spear | not found | UNVERIFIED |

6. **Traps**: "Hegene" (AT/DE) = "Gambe / Hegene" (CH) = multi-nymph vertical rig, not a fly-fishing method; store as its own value. "Felchen / Renken / Reinanke" = whitefish (Coregonus), one species group, three names. "Seesaibling" = Arctic char. "Äsche" = grayling. Swiss "SaNa" = Sachkundenachweis (competence certificate).

---

### Poland (PL)
1. **Fishing types**: Lake (very common), River (very common: Vistula / Oder / San; zander, asp, trout, grayling), **Ice** (common: "podlodowe", perch / roach on mormyshka), Boat (common on lakes; **trolling banned** on many waters), Shore / sea (Baltic: herring, flounder, sea trout from piers / beaches; Hel), Boat sea (Baltic cod trips, now restricted), Kayak / ponton (common), Spear (legal with rules).
2. **Method cards**
   - *Lake / river*
     - **Predator** ("spinning", first): `Spinning`; `NEW: Σιλικόνη κάθετα (shad) / Soft-bait jigging (shad)` ("jigowanie / opad", zander); `Drop shot`; `Texas / Carolina / Ned`; `Ζωντανό δόλωμα` ("żywiec": allowed in PL by default, UNVERIFIED per water); `NEW: Νεκρό ψάρι για αρπακτικά / Deadbaiting (predators)` ("martwa rybka").
     - **Coarse**: `Feeder / κυπρίνος` ("feeder / drgająca szczytówka"); `Method feeder`; `Με πλωτήρα` ("spławik"); `Απίκο` ("bat / tyczka", pole); `Waggler`; `Hair rig` ("karpiowanie").
     - **Fly**: `Fly fishing` + styles (`NEW: Νύμφη / Nymphing`, label "Polish nymph / nimfa").
   - *Ice (NEW)*: `NEW: Μορμίσκα / δόλωμα στον πάγο / Ice bait fishing (mormyshka, pimpel)` ("mormyszka"); `NEW: Pilk στον πάγο / Ice jigging (balance jig)` ("błystka podlodowa / balanser"); `NEW: Tip-up (σημαία) / Tip-up (pike, deadbait)` ("żywcówka").
   - *Shore (Baltic)*: `Surf casting` ("surfcasting"); `Τσαπαρί` ("śledziówka", herring); `Spinning` (sea trout "troć").
   - *Boat (Baltic)*: `Jigging` ("pilkerowanie"); `Τρόλινγκ` ("trolling", salmon / sea trout offshore).
3. **Baits**: `b-maggot` ("białe robaki"), `NEW b-chiro` ("ochotka", top ice / coarse bait), `NEW b-caster` ("kastery"), `b-worm` ("dżdżownica / rosówka"), `b-corn` ("kukurydza"), `b-pellet`, `b-boilie`, `b-bread`, `b-sardine` "Νεκρό ψαράκι". Sea: `b-bloodworm` (label "Pierścienica / ragworm"), `NEW b-herring` ("śledź").
4. **Rigs / lures**: rigs `float`, `feeder`, `apiko`, `bcast`, NEW `tipup`, NEW `snap`, NEW `leadclip`. Lures: `soft` ("guma / ripper / kopyto"), `head` ("główka jigowa"), `spin` ("obrotówka"), `spoon` ("wahadłówka"), `minnow` ("wobler"), `jig` ("pilker"); NEW `mormy` ("mormyszka"), `bal` ("balanser"), `fly`.
5. **Legal**

| Rule | UI | Source | Status |
|---|---|---|---|
| Closed seasons (national): pike 1 Jan–30 Apr; zander 1 Mar–31 May; catfish 1 Jan–31 May; grayling 1 Mar–31 May; brown trout 1 Sep–31 Jan (Vistula / Oder basins) or 1 Sep–31 Dec; sea trout varies by area | Species seasons | https://api.sejm.gov.pl/eli/acts/DU/2023/1373/text.html (Dz.U. 2023 poz. 1373) | VERIFIED |
| Min sizes: pike 45, zander 45, grayling 30, asp 40, catfish 70, sea trout 35 cm; brown trout 25/30 cm | Species min | same | VERIFIED |
| Rod: 1 baited hook, or ≤ 2 insect imitations, or 1 lure with ≤ 3 hooks; ice: 1 baited hook or lure ≤ 2 hooks; artificial light banned; eel 2/day | Rig limits note; hide multi-hook rigs (`multi`, `Τσαπαρί`) in freshwater | same | VERIFIED |
| Underwater fishing with crossbow: daytime only (1 h after sunrise → 1 h before sunset), harpoon ≤ 3 barbs, yellow buoy ≥ 5 L within 50 m, not in bathing areas | Keep Spear (fresh + sea?), with night ban | same §3 | VERIFIED |
| Water-specific (example RZGW Lublin 2026): **trolling banned**; 2 rods ground / float or 1 rod spinning / fly; bag pike + zander 2, perch 5; slots pike 50–85, zander 50–75, perch 20–40; no boat fishing under ice; catch register | Per-water layer; show "trolling banned on Wody Polskie waters" warning | https://www.gov.pl/web/wody-polskie-lublin/regulamin-amatorskiego-polowu-ryb-na-2026-r | VERIFIED (that district only) |
| Live bait (żywiec) | Show Live bait, but warn during pike closed season | not found | UNVERIFIED |
| Baltic SD 22–32 cod ban; salmon 1/day fin-clipped | Baltic geofence | https://lawplayer.com/eu/act/32026R2707 | VERIFIED |

6. **Traps**: "Spinning" in PL = all lure fishing (incl. jig). "Żywiec" = live bait fish. "Ochotka" = chironomid (bloodworm), ≠ our `b-bloodworm`. "Pilker" = sea jig. "Bat" = whip / pole. "Kopyto" = paddle-tail shad.

---

## Cross-country summary for this region

### New values needed (deduplicated)
**Fishing type (stored key / GR / EN)**
- `river` / Ποτάμι / River: GB, IE, NO, SE, FI, DK, DE, NL, AT, CH, PL.
- `ice` / Πάγος / Ice: FI, SE, NO, PL (DE/AT/CH rare).
- Platform flag (not a type): `kayak` / Καγιάκ, `bellyboat` / Belly boat (float tube); stored with type `boat`.

**Techniques (NEW stored value / EN)**
| Greek value | English | Used in |
|---|---|---|
| Uptide (ρίψη κόντρα στο ρεύμα) | Uptiding | GB, IE |
| Flying collar | Flying collar (boom, long trace) | GB, IE |
| Σιλικόνη κάθετα (shad) | Soft-bait jigging (shad) | NO (halibut), DE, NL, SE, FI, PL, AT/CH, GB |
| Νεκρό ψάρι για αρπακτικά | Deadbaiting (predators) | GB, IE, SE, DE, NL, PL |
| Trotting (πλωτήρας στο ρεύμα) | Trotting (stick float) | GB, IE (river) |
| Ξηρή μύγα | Dry fly | all (fly style) |
| Νύμφη | Nymphing | all (fly style) |
| Υγρή μύγα | Wet fly | GB, IE, Nordics |
| Streamer | Streamer | all |
| Μύγα σολομού (δίχειρο) | Salmon fly (spey / double-handed) | GB, IE, NO, SE, FI |
| Pilk στον πάγο | Ice jigging (balance jig) | FI, SE, NO, PL |
| Μορμίσκα / δόλωμα στον πάγο | Ice bait fishing (mormyshka, pimpel) | FI, SE, NO, PL |
| Tip-up (σημαία) | Tip-up (pike, deadbait) | SE, FI, PL |
| Hegene (νύμφες κάθετα) | Hegene (whitefish nymph rig) | AT, CH, (S-DE) |

**Baits (NEW id / GR / EN)**: `b-lug` Αμμοσκούληκο / Lugworm; `b-sandeel` Αμμόχελο / Sandeel; `b-razor` Σωληνάρι / Razor clam; `b-herring` Ρέγγα / Herring; `b-caster` Κάστερ (νύμφη μύγας) / Casters; `b-hemp` Κάνναβη / Hemp; `b-meat` Κρέας κονσέρβας / Luncheon meat; `b-chiro` Προνύμφη χειρονόμου / Bloodworm (chironomid); `b-troutdough` Ζύμη πέστροφας / Trout dough; `b-smelt` Οσμέρος / Smelt (optional).

**Lure types (NEW key / GR / EN)**: `fly` Μύγα / Fly; `bal` Balance jig (πάγου) / Balance jig; `mormy` Μορμίσκα / Mormyshka (ice jig).

**Rigs (NEW key / GR / EN)**: `pulley` Pulley / Pulley (pennell) rig; `pennell` Pennell (2 αγκίστρια) / Pennell; `boom` Flying collar / Boom (flying collar); `leadclip` Κυπρίνου (lead clip / helicopter) / Carp lead clip / helicopter / chod; `zig` Zig rig / Zig rig; `snap` Snap για λούτσο (συρματόσχοινο) / Pike snap tackle (wire trace); `tipup` Tip-up / Tip-up; `hegene` Hegene / Hegene.

### Changes per tab
- **Fishing type**: add River and Ice; add kayak / belly-boat flag; region order: FI/SE = Lake, Ice (winter first), Boat, River, Shore; NO = Boat, Shore, River, Lake, Ice; DK = Shore, Boat, Lake, River; GB/IE = Shore, Lake, River, Boat; DE/NL/PL/AT/CH = Lake, River, Boat, Shore. Spear hidden by default in DE, AT, CH, NL (and SE-VG).
- **Method**: add a **Predator** card for Lake / River (Spinning, Soft-bait jigging, Drop shot, Texas/Ned, Deadbaiting, Live bait where legal); add **Fly** as its own card in River / Lake (styles above); add **Coarse** card (Pole `Απίκο`, Waggler, Feeder, Method, Trotting); add **Ice** card set; allow `Τρόλινγκ` / `Συρτή με downrigger` under Lake (SE / FI / NO / AT / CH; hide or warn in PL); add `Fly fishing` + `Spinning` labelled "coastal sea trout" under Shore (DK / SE / DE / NO); add Uptide / Flying collar to Boat for GB / IE.
- **Techniques (labels only, same stored value)**: `Jigging` → "Pirk / Pilken / Pilkfiske"; `Τσαπαρί` → "Feathers / Makrellslo / Heringsvorfach / Śledziówka"; `Απίκο` → "Pole / whip / Stippen / Bat / Vaste stok"; `Surf casting` → "Beachcasting / Brandungsangeln"; `Βυθού με δόλωμα` → "Legering / Grundangeln"; `Με πλωτήρα` + rig `bomb` → "Sbirolino / Bombarda + fly"; `Hair rig` → "Carp (boilies)"; `Drifting` → "Drift fishing / Driftangeln / Drivfiske".
- **Lure**: add `fly`, `bal`, `mormy`; local labels: `spoon` = sluk / blink / Blinker / wahadłówka / kystwobbler; `minnow` = wobbler / vaappu; `soft` = shad / Gummifisch / kopyto; `jig` = pirk / Pilker.
- **Bait**: add the 10 tiles above; add a "Dead / Live" toggle on baitfish (needed for DE / CH / NL / IE law); relabel `b-bloodworm` per country (ragworm / Seeringelwurm / zager), and never translate it as "bloodworm" in coarse countries (use `b-chiro`).
- **Live bait**: hidden for Lake / River in DE, CH (unless canton exception), NL, IE, AT-Salzburg; warning in England (same-water only); shown in PL / SE / FI (UNVERIFIED); keep for sea everywhere unless a rule says otherwise.
- **Rigs**: add the 8 rigs above; PL freshwater: hide multi-hook rigs (1 baited hook rule).
- **Gear**: add Fly rod, Ice rod, wire-trace flag, barbless-hook flag (CH default on); passive gear (net / trap / longline) only for residents with the right licence (NO residents, DK fritidsfisketegn, SE residents, FI with owner permit); hidden for tourists in NO / SE and by default in GB / IE / DE / NL / AT / CH / PL (UNVERIFIED for the last group).
- **Laws (engine features needed)**: `maxSize` / slot (NL, PL, IE pike, NO halibut); per-angler daily bag (IE, NL, PL, SE, UK bass, Baltic salmon); date windows that **hide methods** (NL spring lure ban; UK river coarse close season; UK salmon before 16 Jun = lure / fly only); species "must release" flags (eel everywhere in NO / SE / NL / DK spear / England; carp NL; spiny dogfish / porbeagle NO; Baltic cod); fish-state toggles ("adipose fin present" FI; "spawning colours" DK / SE / DE-SH); geofences (Baltic SD 22–32, Oslofjord cod, NO halibut south of 62°N, river-mouth zones NO / DK); C&R mode per country (CH: no "C&R" option; DE: discouraged; UK salmon / NL carp: forced); licence info notes (EA rod licence, DK fisketegn, FI kalastonhoitomaksu, NO fiskeravgift, NL VISpas, DE / AT / CH exam licence).

### Main open checks (UNVERIFIED)
German per-state live-bait and C&R wording; NO freshwater live-bait ban and spearfishing rules; NL / CH / FI / IE spearfishing; DK river-mouth zone distances and 2026 saltwater table; SE national harpoon rule outside Västra Götaland; PL żywiec rules; Scotland / NI licences; successor to SH KüFVO (2024+).
