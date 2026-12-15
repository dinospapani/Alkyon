<!-- Απόσπασμα του review-data.md §2.4 (agents 15/12/2026): η συμφωνημένη λίστα νέων κλειδιών. Το διαβάζει το validate.py. -->
### 2.4 Canonical NEW list
**Fishing types (keys):** `river` Ποτάμι / River; `ice` Πάγος / Ice. **Platform attribute** on boat: `kayak`, `bellyboat` (not a type; 3 of 5 files agree).

**Techniques (28):**
| key | el / en | types |
|---|---|---|
| t.chum_drift | Δόλωμα στη μαλάγρα / Chum-slick drift bait | boat, shore |
| t.biggame | Συρτή μεγάλων πελαγικών / Big-game trolling | boat |
| t.kite | Ψάρεμα με χαρταετό / Kite fishing | boat |
| t.mooching | Mooching / Mooching | boat (US-PAC, CA-BC) |
| t.uptide | Uptide / Uptiding | boat, shore (GB, IE) |
| t.softjig | Σιλικόνη σε ζόκα / Soft plastic on jig head | all except spear |
| t.deadbait | Νεκρό ψάρι για αρπακτικά / Deadbaiting | lake, river, ice |
| t.flip | Flipping / pitching | lake |
| t.punch | Punching | lake |
| t.wacky | Wacky / Neko | lake |
| t.clonk | Clonk (γατόψαρο) / Clonk (catfish) | lake, river |
| t.hegene | Hegene / Hegene (whitefish) | lake |
| t.spider | Spider rigging (κραπί) / Spider rigging | lake (US; law: line count) |
| t.trot | Πλωτήρας στο ρεύμα / Trotting | river |
| t.driftbait | Δόλωμα στο ρεύμα / Drift bait (river) | river |
| t.fly_dry / t.fly_nymph / t.fly_wet / t.fly_streamer / t.fly_spey | Ξηρή μύγα, Νύμφη, Υγρή μύγα, Streamer, Μύγα σολομού (spey) | river, lake, (shore) |
| t.tenkara | Tenkara / Tenkara | river |
| t.ayu | Τομοζούρι / Ayu tomozuri | river (JP) |
| t.backtroll | Back-trolling | river (Other) |
| t.ice_bait | Μορμίσκα / δόλωμα στον πάγο / Ice bait (mormyshka) | ice |
| t.tipup | Tip-up | ice |
| t.deadstick | Deadstick | ice |
| t.ice_spear | Καμάκι στον πάγο / Darkhouse spearing | ice (law-gated) |
| t.handspear | Καμάκι χεριού / Hand spear | spear, shore (GR) |

**Presets (no new value)**, examples: IT bolentino = `Βυθού`; JP komase = `Βυθού` + `r-bishi` + chum; JP/KR fukase = `Με πλωτήρα` + `r-freefloat` + chum; JP herabuna = `Απίκο` + `b-bread`; JP area trout = `Spinning` + `spoon`; NZ harling = `Τρόλινγκ` + `fly`; US cranking/jerkbait/spinnerbait/swimbait = `Spinning` + lure kind; US sight fishing = `Spinning|Fly fishing` + spot `flats`; UK flying collar = `Drifting` + `r-boom` + `soft`; US Lindy = `Βυθού με δόλωμα` + `r-sinker`; LBG = `Ζωντανό δόλωμα` + `deploy:balloon`.

**Baits (new ids):** b-lug, b-glycera, b-razor, b-eunice, b-bibi, b-sandeel, b-herring, b-menhaden, b-pinfish, b-ballyhoo, b-clam, b-sandflea, b-eel, b-killie, b-krill, b-mysid, b-beachworm, b-yabby, b-fishstrip, b-redbait, b-minnow (+live/dead), b-leech, b-crayfish, b-liver, b-stink, b-eggs, b-dough, b-caster, b-hemp, b-meat, b-chiro, b-insect, b-ayu (live). Optional: b-urchin. Held: b-sandworm. Dropped: b-smelt (= dead baitfish), b-tubeworm, b-casulo, b-cutshad.

**Rigs:** r-pulley, r-gang, r-boom, r-leadclip, r-zig, r-snap (+ wire flag), r-hegene, r-fluke, r-pcork, r-knocker, r-3way, r-santee, r-harness, r-bouncer, r-spawn, r-bishi, r-freefloat, r-ayu, r-subfloat, r-planer, r-diver, r-leadcore. Also add the existing `r-sinker` and `r-free` to the B list. Tip-up is Gear, not a rig.

**Lure kinds:** fly, frog, chatter, swim, bassjig, buzz, umbrella, bucktail, flasher, sutte, bal, mormy.

**New fields:** `chum` y/n; `light` y/n; `deploy`; `hookType` circle/J/treble + `barbless`; `hooks` count on rigs; `lines` count; `spot` (beach/rocks/pier/jetty/harbour/estuary/flats/bridge); `live` on baitfish; spear `scuba` (night comes from time + sun, no toggle needed); `fate` kept/released/returned-undersize/returned-protected; `fishState` adipose/coloured.

---

