# Review: data and law check of the world region-pack proposal (15/12/2026)

Reviewer role: data engineer and fisheries-law checker. Inputs: BRIEF.md, app-current.md, DRAFT-merged.md, east-med, west-med, north-europe, north-america, asia-pacific.

**Bottom line:** the structure (region pack = data, fallback = current list) is right. But the 5 files together propose about 70 new technique values. Many are duplicates under different names. Others are really lures, rigs or toggles. The canonical list below has 28. Several "hide" rules rest on UNVERIFIED claims, so the engine must refuse to hide anything without `verified:true`.

---

## 1. Region-pack JSON schema

### 1.1 Three layers
1. **Registry** (`registry.json`, one file, shipped with the app). This is every stored value that may ever exist: techniques, baits, rigs, lure kinds, fishing types, cards. Each entry has an id and default labels `{el,en}`. Legacy Greek technique strings are registry ids marked `legacy:true`. Nothing is ever deleted. An entry can only be marked `retired:true`, which hides it from pickers but keeps showing old catches.
2. **Region packs** (`packs/<id>.json`, data only). These choose and order registry ids, add local labels and presets, and carry rules. Packs may `extend` other packs: `EU-MED` → `CY`; `US` → `US-FL`.
3. **Engine** (code, written once). It resolves country/sub-region from GPS (not from the UI language: IE and GB bass rules differ). It merges `extends`, applies rules and falls back to `default` (today's lists).

### 1.2 Pack shape
```jsonc
{
  "id": "CY", "extends": ["EU-MED"], "version": 3, "checked": "2026-12-15",
  "match": { "country": "CY", "sub": null, "excludeGeo": "cy-north" },   // north: no RoC rules
  "langs": ["el","en"],                       // a local-label language beyond el/en is optional, e.g. "tr"
  "types":  { "order": ["boat","shore","spear","lake"], "hide": [] },
  "cards":  { "boat": [ { "card": "vert", "tech": ["Βυθού","Καθετή με ζωντανό","Τσαπαρί","Slow jigging", "..."] }, ... ] },
  "presets": [                                // local method name -> combination of stored values (no new value)
    { "id": "cy-kathети", "label": {"el":"Καθετή (βυθού)"}, "set": { "tech": "Βυθού", "gear": "handline" } }
  ],
  "labels": { "el": { "Σαλαγκιά": "Σαγλαντζιά" }, "en": {}, "local": {} },  // synonyms only, never another meaning
  "bait":  { "B": ["b-squid","b-sardine", "..."], "V": [...], "L": [...], "liveFresh": [] },
  "rigs":  { "B": [...], "V": [...] }, "lures": ["slow","jig","egi","octo", "..."],
  "gear":  { "show": ["rod","handline","longline","trap"], "hide": ["net"] },
  "rules": [ /* see 1.3 */ ],
  "noRulesBanner": false                      // true for countries without a checked law set
}
```

### 1.3 Rule object (the only place where law lives)
```jsonc
{
  "id": "eu-med-net", "action": "hide",        // hide | warn | info | forceRelease | mustKill | limit | validate
  "when":   { "type": ["boat","shore"], "gear": "net" },
  // when-keys: type, card, tech, bait, rig, lure, live(bool), species[], date{from,to,recurring}, time:"night",
  //            geo(polygon id | lat>/<), hooks{gt}, lines{gt}, platform, resident(bool), size{min,max}, fishState
  "msg":    { "el": "Δίχτυα απαγορεύονται στην ερασιτεχνική αλιεία", "en": "Nets banned for recreational fishing" },
  "source": { "url": "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32006R1967", "ref": "Reg. 1967/2006 Art. 17(1)" },
  "verified": true, "checked": "2026-12-15", "checkedBy": "review", "expires": null, "reviewBy": "2027-12-15"
}
```
**Engine guards (enforced in code, not left to discipline):**
- `hide`, `forceRelease` or `mustKill` with `verified:false` is **downgraded to `warn`**, with the text "may be restricted, check local rules".
- `checked` older than 18 months, or `expires` in the past, means the rule is downgraded to `info` and flagged in a dev report (e.g. WA demersal closure "until Spring 2027"; US DESCEND Act expired Jan 2026).
- A *relaxation* (`suppress` of an inherited rule) also needs `verified:true` (e.g. the MT light repeal, see 3.2).
- CI lint: every id exists in the registry. No two registry entries share an `el` or `en` label. Every `labels` override target exists. Every rule has `source.url`.

### 1.4 Example: CY (short)
```json
{ "id":"CY","extends":["EU-MED"],"version":1,"checked":"2026-12-15",
  "match":{"country":"CY","excludeGeo":"cy-north"},
  "types":{"order":["boat","shore","spear","lake"]},
  "cards":{"boat":[
     {"card":"vert","tech":["Βυθού","Καθετή με ζωντανό","Τσαπαρί","Slow jigging","Jigging","Light jigging (LJ)","Tai Rubber","Inchiku","Micro jigging","Καθετή βαθιά","Καθετή ρηχή","Drifting","Tenya","Ika Metal"]},
     {"card":"troll","tech":["Συρτή αφρού","Συρτή βυθού","Συρτή με ζωντανό","Συρτή με φύλακα","Συρτή καλαμαριών","Συρτή με downrigger"]},
     {"card":"octo","tech":["Σαλαγκιά","Πρακαρόλα"]},
     {"card":"cast","tech":["Spinning","Καλαμαριέρα","Popping / stickbait","Light / ultralight"]},
     {"card":"float","tech":["Με πλωτήρα"]}]},
  "labels":{"el":{"Σαλαγκιά":"Σαγλαντζιά","Βυθού":"Καθετή (βυθού)"}},
  "gear":{"hide":["net"]},
  "rules":[
   {"id":"cy-shore-hookline","action":"hide","when":{"type":"shore","gear":["longline","net","trap"]},
    "msg":{"en":"Shore: hook and line only"},"source":{"url":"https://www.gov.cy/moa-dfmr/documents/","ref":"DFMR licence terms 2026"},
    "verified":true,"checked":"2026-12-15"},
   {"id":"cy-dam-onehook","action":"validate","when":{"type":"lake","hooks":{"gt":1}},
    "msg":{"en":"Reservoirs: one rod, one hook"},"source":{"url":"https://www.gov.cy/moa-dfmr/documents/","ref":"Reservoir terms 2026"},
    "verified":true,"checked":"2026-12-15"},
   {"id":"cy-dam-livebait","action":"hide","when":{"type":"lake","live":true},
    "msg":{"en":"Live bait in reservoirs: not confirmed"},"source":{"url":"","ref":"none"},
    "verified":false,"checked":"2026-12-15"}]}
```
(The last rule shows the guard: it ships as a *warn*, not a hide, until DFMR confirms.)
`EU-MED` carries `eu-med-net` and `eu-spear-night-scuba` (Art. 8(4) + 17(1), verified, see section 3).

### 1.5 Example: US-FL (short)
```json
{ "id":"US-FL","extends":["US"],"version":1,"checked":"2026-12-15","match":{"country":"US","sub":"FL"},
  "types":{"order":["boat","shore","lake","river","spear"]},
  "cards":{"boat":[
     {"card":"live","tech":["t.chum_drift","t.kite","Καθετή με ζωντανό","Συρτή με ζωντανό","Ζωντανό δόλωμα"]},
     {"card":"vert","tech":["Βυθού","Καθετή βαθιά","Jigging","Τσαπαρί"]},
     {"card":"cast","tech":["Spinning","Fly fishing","Popping / stickbait","Light / ultralight"]},
     {"card":"troll","tech":["Συρτή αφρού","t.biggame","Συρτή βυθού"]}]},
  "presets":[{"id":"fl-sight","label":{"en":"Sight fishing (flats)"},"set":{"tech":"Spinning","spot":"flats"}}],
  "labels":{"en":{"Καθετή βαθιά":"Deep dropping","b-prawn":"Shrimp","b-sardine":"Pilchard / whitebait"}},
  "bait":{"B":["b-prawn","b-squid","b-menhaden","b-pinfish","b-mullet","b-sardine","b-crab","b-ballyhoo","b-clam","b-sandflea"]},
  "rules":[
   {"id":"fl-fresh-spear","action":"hide","when":{"type":["lake","river"],"card":"spear"},
    "msg":{"en":"No spearing in fresh water"},"source":{"url":"https://myfwc.com/fishing/freshwater/regulations/taking-fish/"},"verified":true,"checked":"2026-12-15"},
   {"id":"fl-beach-chum","action":"warn","when":{"type":"shore","spot":"beach","chum":true},
    "msg":{"en":"Chumming from the beach is prohibited"},"source":{"url":"https://myfwc.com/fishing/saltwater/recreational/sharks/"},"verified":true,"checked":"2026-12-15"},
   {"id":"fl-shark-shore","action":"warn","when":{"type":"shore","species":["Selachimorpha"]},
    "msg":{"en":"Shore-based shark permit; non-offset non-stainless circle hook with natural bait"},"source":{"url":"https://myfwc.com/fishing/saltwater/recreational/sharks/"},"verified":true,"checked":"2026-12-15"},
   {"id":"fl-spear-species","action":"warn","when":{"card":"spear","species":["Centropomus","Sciaenops ocellatus","Megalops atlanticus","Istiophoridae"]},
    "msg":{"en":"Spearing prohibited for this species"},"source":{"url":"https://myfwc.com/fishing/saltwater/recreational/spearing/"},"verified":true,"checked":"2026-12-15"}]}
```

---

## 2. Stored-value policy, duplicates and the canonical list

### 2.1 Policy (I disagree with the brief's "new values are Greek strings")
- **Legacy Greek technique strings stay as they are, forever.** They already work as keys. Freeze them in the registry. `TCAN` aliases (`Σαγλαντζιά`→`Σαλαγκιά`, `… από στεριά`) move into the registry as `alias` entries.
- **New values get language-neutral ASCII keys:** `t.<name>` for techniques. Baits, rigs and lures already use keys (`b-`, `r-`, KINDS). Labels `{el,en,local}` live in the registry and packs. Why:
  - A Greek string looks like a label, so people "fix" it. The 5 files already produced two different strings for the same thing (`Ξηρή μύγα` vs `Ξηρή μύγα (dry fly)`; `Δόλωμα στο ρεύμα` vs `Δόλωμα στο ρεύμα (ποτάμι)` vs `Ντρίφτινγκ ποταμού (bottom drift)`).
  - A key is still a string in the same field, so storage and stats code need no migration.
  - Risk: an old offline client would show the raw key. Mitigation: `techShow()` humanises unknown `t.` keys, and the PWA updates fast.
- **Label rule:** a label override may only be a translation or synonym of the *same* thing. If the local name means something else, it becomes a **preset** (a combination of existing values) or a new key. It never relabels.
- **New technique only if** the method cannot be expressed as existing technique + rig/lure/toggle. Otherwise use a **preset**. This one rule removes about 40 of the proposed values (cranking, jerkbait, spinnerbait, swimbait, crawler harness, bottom bouncer, Lindy, Santee, flying collar, herabuna, area trout, harling, shaky head, sight fishing, LBG shark, lionfish, komase, fukase, drone/kite/kontiki/balloon…).
- **Delivery method is an attribute, not a technique:** `deploy: cast | drone | kite | kontiki | balloon | baitboat`. Law needs exactly this field: GR/PT/Bavaria ban drones, NZ treats a kontiki as a set line, TX/KY are unclear.
- **Known id trap already in the app:** `b-worm` = Κορεάτικο in B/V but Σκουλήκι (earthworm) in L, and `b-sardine` = Σαρδέλα in B but "Νεκρό ψαράκι" in L. Stats must key on (tab, id). Packs must not move these ids across tabs.

### 2.2 Duplicates found across the 5 files → one canonical value
| Same thing proposed as | Canonical |
|---|---|
| WM `Μαλάγρα για τόνο (drifting)`; NA `Chunking (κομμάτια στη μαλάγρα)`; AP `Ελεύθερο δόλωμα στη μαλάγρα` (floater/stray-line) | `t.chum_drift` "Δόλωμα στη μαλάγρα" / "Chum-slick drift bait". Labels: drifting al tonno, brumeo, broumé, chunking, floatlining, stray-lining |
| WM `Συρτή ανοιχτής θάλασσας (big game)`; AP maps skirted lures to `'Τρόλινγκ'`; NA maps offshore spread to `'Συρτή αφρού'` | `t.biggame`. AP and NA mappings must change |
| NE `Σιλικόνη κάθετα (shad)`; AP `Σιλικόνες σε ζόκα` | `t.softjig` "Σιλικόνη σε ζόκα" / "Soft plastic on jig head (shad)". Keep `Soft plastic (black bass)` for bass only |
| WM, AP and NA river drift bait (3 strings) | `t.driftbait` |
| NE `Trotting (πλωτήρας στο ρεύμα)`; NA `Centrepin (φελλός σε ρεύμα)` | `t.trot`. Centrepin is a reel → Gear |
| NE and NA fly styles (two string sets); NE `Μύγα σολομού (δίχειρο)` vs NA `Spey / swing` | `t.fly_dry`, `t.fly_nymph`, `t.fly_wet`, `t.fly_streamer`, `t.fly_spey` |
| NE `Pilk στον πάγο`; NA reuses `'Jigging'` | reuse `'Jigging'` under type `ice` (the nc257 rule: same technique = same value, the type gives the place) |
| NE `Tip-up (σημαία)`; NA `Tip-up` | `t.tipup` |
| NA `Drone (μεταφορά δολώματος)`; AP `Δόλωμα με drone`; AP `Παραγάδι με drone/kontiki/χαρταετό` | attribute `deploy`, with `'Παραγάδι'` + hook count |
| NA `Χαρταετός` (technique **and** rig `r-kite`); AP kite longline | `t.kite` (rod kite fishing) only; kite longline = `deploy:kite` |
| NE `b-troutdough`; NA `b-dough` (same Greek label!) | `b-dough` |
| WM vif tile; NA `b-minnow` | `b-minnow` + a dead/live toggle |
| NE `b-lug "Αμμοσκούληκο"`; WM `Αρενικόλα`; EM `b-sandworm "Σκουλήκι άμμου"` | `b-lug` "Αρενικόλα" / Lugworm. **Hold `b-sandworm`** until the meaning of the Greek FAQ term is known (it may be Nereis = `b-bloodworm`) |
| NE `b-razor "Σωληνάρι"`; WM `Σωλήνας` | `b-razor` "Σωλήνας" |
| NA `b-cutshad`; AP fish strip | `b-fishstrip` (label "cut bait / cut shad") |
| AP pipi/tuatua; NA clam | `b-clam` (local labels) |
| NE `pennell`; AP gang hooks; existing `r-thieves` | `r-gang` "Αγκίστρια σε σειρά (pennell/gang)", separate from Κλέφτες (stinger) |
| NA crawler harness, bottom bouncer, Santee (each both technique **and** rig) | rigs only, technique `'Drifting'` or `'Τρόλινγκ'` |
| NE flying collar (technique **and** rig `boom`) | rig `r-boom` + preset |

### 2.3 Name traps across files (new or confirmed)
- **US "bloodworm" = *Glycera dibranchiata* = WM "Αμερικάνικο σκουλήκι".** NA maps it to `b-bloodworm` (ragworm): **wrong**. US "sandworm" (*Alitta virens*) is the one that goes to `b-bloodworm`. GB/PL coarse "bloodworm" = chironomid = `b-chiro`. So the same word "bloodworm" points to three ids.
- `'Τρόλινγκ'` is used by NE for lake trolling, by AP for big game and by NA for flat-line cranks. Decision: `'Τρόλινγκ'` = generic trolling on lake/river types only; big game = `t.biggame`.
- `'Drifting'`: IT/ES/FR = chumming (`t.chum_drift`), US river = `t.driftbait`, US catfish = `'Drifting'` + `r-santee`. JP dotera, DE Driftangeln and UK drift fishing = `'Drifting'` (correct).
- "Χαρταετός" was used for 3 things (kite rod, kite rig, kite longline). Only `t.kite` keeps the word.
- "Pilk/pilkki/pirk", "zoka" (TR), "palangrotte" (FR), "pier" (NL), "tunj" (HR): agreed as in the draft.
- `b-chub` Κολιός for AU slimy mackerel (*Scomber australasicus*) and `b-horsemack` for yakka/maasbanker (*Trachurus* spp.) are fine at genus level. Accept as labels.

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

## 3. Legal claims: verified vs unverified

### 3.1 My spot checks (8)
| Claim | Result | Source |
|---|---|---|
| EU nets ban for recreational fishing (Med) | **VERIFIED**: Art. 17(1) bans towed and encircling nets, gillnets, trammel nets, dredges, and longlines for highly migratory species. Note: the Reg. 1967/2006 scope is **Mediterranean only**, so FR-Atlantic, ES-Atlantic/Canaries and PT need their national texts (the files mostly do this). | https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32006R1967 |
| EU speargun + scuba / night ban | **VERIFIED, but it is Art. 8(4)** ("Spear-guns shall be prohibited if used in conjunction with underwater breathing apparatus (aqualung)" and at night). This applies directly; Art. 17(5) only tells states to regulate spearfishing. The west-med wording "via Art. 17(5)" should be corrected. | https://legislation.gov.uk/eur/2006/1967/article/8/2019-07-15 (mirror), EUR-Lex above |
| NZ set line ≤25 hooks, 1 per person, 2 per vessel, kontiki = set line | **VERIFIED.** Drones are **not mentioned** (keep UNVERIFIED). | https://www.mpi.govt.nz/fishing-aquaculture/recreational-fishing/fishing-rules-for-gear-methods-and-species/rules-for-fishing-gear-methods-and-measuring/ |
| CH live bait fish ban, C&R intent ban, barbed hooks | **VERIFIED, but the citation is wrong.** The ban is in **TSchV Art. 23** (fishing "mit der Absicht, die Fische wieder frei zu lassen", "Verwendung von lebenden Köderfischen", "Angeln mit Widerhaken" are prohibited). VBGF Art. 5b(3)/(4) only lets cantons allow exceptions (live native baitfish mouth-hooked; barbed hooks on lakes). "Never on trolling" comes from a **2002 BAFU guidance** (Ziff. 13), not the current ordinance: UNVERIFIED as current law. | https://app.omnilex.ai/de/sources/commentaries/ch-fedlex--455.1--23 ; https://juriup.ch/de/gesetze/vbgf/vbgf-2021-01-01.pdf ; BAFU PDF in north-europe.md |
| GR: no longline from shore; no remote-controlled hook delivery | **VERIFIED** (FAQ: "not allowed to use longlines from the shore, as well as to throw longline hooks by remote control"; remote-controlled hook carriers not allowed). The FAQ lists octopus ">750 g" in the daily-catch context, so it is still unclear: keep it out. | https://alieia.hcg.gr/faq/faq_eng.php |
| SI live vertebrate bait ban | **VERIFIED on the gov portal.** But the sentence "ni dovoljeno uporabljati žive vretenčarje in naravne vabe, ki izvirajo iz živali, ki so ogrožene ali zavarovane" could be read as limited to protected animals. Read the Pravilnik article (Uradni list 2008) before a hard hide. Until then, ship as warn. | https://spot.gov.si/sl/dejavnosti-in-poklici/dejavnosti/rekreacijski-morski-ribolov |
| Québec live baitfish ban | **VERIFIED** ("utilisation ou la possession de poissons appâts vivants … interdite partout au Québec"; dead baitfish only in certain waters in winter; many species excluded even dead). | https://www.quebec.ca/tourisme-et-loisirs/activites-sportives-et-de-plein-air/peche-sportive/techniques-peche/utilisation-appats |
| Bavaria: live baitfish, drones, harpoons/spears, lights; ≤2 rods ≤6 hook points | **VERIFIED** (§15(1) Nr. 1, 3, 6 AVBayFiG) | https://www.gesetze-bayern.de/Content/Document/BayAVFiG-15 |
| (extra) TR inland live fish bait ban; sea bans parakete/sepet; 4 lines × 6 hooks; çapari ≤15 | **VERIFIED** (Tebliğ 2024/21, Art. 7(2), 16(2)(a), 16(3)) | Lexpera mirror in east-med.md |

### 3.2 UNVERIFIED claims that would hide or block something: **do not ship as hide**
| # | Claim (file) | Proposed action | Do instead |
|---|---|---|---|
| 1 | DE (all states except BY): live baitfish banned (NE) | hide Live bait, lake/river | warn; verify per Land (NRW, NI, SH, BW…) |
| 2 | NO: live fish bait banned in fresh water (NE) | hide | warn; source not found (statsforvalteren pages failed) |
| 3 | NL, CH, DE-default: spearfishing hidden (NE, draft) | hide Spear | warn; only BY, AT-5, AT-7 and SE-VG are verified |
| 4 | DE-SH spear and sea-trout rules (NE) | hide Spear, force release | source is KüFVO **expired 2023**: re-verify |
| 5 | CY dams: live bait (EM) | hide | warn until DFMR confirms |
| 6 | ES outside Aragón: fish bait banned (WM "likely similar") | hide | Aragón only |
| 7 | PL: "trolling banned on Wody Polskie waters" (NE) | national warning | verified for RZGW Lublin only → per-water |
| 8 | TX, KY: drones banned (NA) | hide drone | warn (TX source is news, KY page not read) |
| 9 | JP: spearfishing hidden nationally (AP) | hide | verified for Aomori, Fukuoka, Aichi only → per prefecture, else warn |
| 10 | Passive gear hidden by default GB/IE/DE/NL/AT/CH/PL (NE) | hide | warn/info |
| 11 | Baltic SD 22–32 cod ban via "EU Reg. 2026/2707" on lawplayer.com (NE) | forceRelease | confirm on EUR-Lex (rule is plausible; source is a mirror) |
| 12 | DK sea trout / bass / eel force-release (NE) | forceRelease | 2024 table: re-check the 2026 edition |
| 13 | DE: no "released" option, C&R discouraged (NE, DAFV paper) | hide option | not law; keep the option, use the `fate` wording |
| 14 | FR: night carp vegetable baits only (WM) | hide baits | one prefecture verified → that geo only |
| 15 | CH: live bait never on trolling (NE) | hide | 2002 guidance; confirm current TSchV/canton text |
| 16 | GR: hide `Χταποδόσχοινο` (EM: CY hide, GR warn) | hide CY | CY "gear not provided for" is an **interpretation** of verified terms: confirm the octopus line is not a hand line |
| 17 | SI live bait (see 3.1) | hide | warn until the Pravilnik wording is checked |

**UNVERIFIED relaxations (remove a warning): also hold**
- MT: "do not warn on lights", based on news of the LN repeal.
- US-FL: "night spearing allowed" (absence of a rule on the FWC page).
- WA: "no blanket scuba ban" (verified, OK).
- NZ: "drone longline legal" (absence; MPI is silent).

**Verified and safe to ship as hide/force:**
- EU-Med nets
- EU-Med spear night/scuba
- GR shore longline and drones
- CY shore hook-and-line only
- TR passive gear, inland live bait and inland spear
- ES and PT longline/net/trap
- ES-Aragón fish bait and must-kill invasives
- SI live bait (subject to the wording check)
- IE live fish fresh
- BY live bait and spear
- AT-5 and AT-7 spear
- CH C&R option and live bait (with the corrected cite)
- QC live baitfish
- MX inland live fish and spear scuba/lights
- FL freshwater spear
- NSW and QLD fresh spear and scuba
- ZA scuba
- JP longline
- NL bait ban window, slots and eel/carp release
- England salmon <16 Jun (England only, not Wales or Scotland)

---

## 4. Law-engine features, ordered by value/effort
| # | Feature | Value | Effort | Note |
|---|---|---|---|---|
| 1 | Rule object with `source/verified/checked/expires` + auto-downgrade guard + CI lint | Critical (legal safety) | S | build first; every other item depends on it |
| 2 | `live` toggle on baitfish + live-bait hide/warn | High (DE, CH, NL, IE, SI, QC, MX, TR) | S | |
| 3 | Date windows that hide/warn methods (not only species seasons) | High (NL spring ban, UK river close season, GR May longline/spear, HR lights Mar–Sep) | S | extends today's closed-season code |
| 4 | Night = sun position at catch time/place | High (spear everywhere, FR fresh, Taupō) | S | sun calc already exists for the forecast |
| 5 | `maxSize` + slot (min–max kept) + `fate` (kept / released / returned-undersize / returned-protected) + country release mode (CH no C&R, NL/UK forced, Aragón must-kill) | High | S–M | |
| 6 | Sub-region resolver (state/province/prefecture/Land/AC) from GPS | High (US, CA, AU, JP, DE, ES, AT/CH) | M | admin-1 polygons, offline-cached |
| 7 | Simple geofences: latitude lines + polygons (Baltic SD 22–32, Oslofjord, NO 62°N, WA West Coast, Taupō, North Cyprus, marine reserves) | High | M | reuse the existing protected-area polygon layer |
| 8 | Daily bag per angler (count + kg, "largest fish exempt") from the same-day logbook | Medium–High | M | IT/GR/SI 5 kg, PT 10/15 kg, ZA 10 fish, NL 15 |
| 9 | `hookType` + `barbless` field, plus rules on species × bait | Medium (US striper, FL shark, Gulf reef, BC salmon, CH) | S | |
| 10 | Hook/line count validators (needs `hooks` on rigs and `lines` on the trip) | Medium (TR, SI, PL, CY dams, NSW, VIC, WA, ZA, NZ 25, MN, ON, MI, MX) | M | warn only, never block a save |
| 11 | `deploy` attribute rules (drone/kite/kontiki/baitboat) | Medium | S | |
| 12 | Residency/tourist flag (NO, SE passive gear; TR boat permit) | Low–Medium | S | |
| 13 | Fish-state toggles (adipose fin FI, spawning colours DK/SE/DE-SH) | Low | S | |
| 14 | Species allow-list (ES Annex I) | Low | M | |
| 15 | Licence/registration info notes | Low | S | info only |

Rule of thumb for the engine: a law result may **warn** or **hide a picker option**. It never blocks saving a catch: the logbook must record reality, including illegal or mistaken entries.
