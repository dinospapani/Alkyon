# Draft merged proposal (Claude, from 5 region files) — for review

Region files: east-med.md, west-med.md, north-europe.md, north-america.md, asia-pacific.md (all in /home/claude/rev/world). Current app lists: /home/claude/rev/app-current.md.

## A. Structure (all 5 regions agree unless noted)
1. **Region pack (JSON per country, optional sub-region):** card order per fishing type, techniques shown, local labels (same stored value), baits/rigs/lures shown, hide/warn rules. Sub-regions needed: US state, CA province, AU state, JP prefecture, DE state, ES autonomous community, AT state/CH canton, NO/Baltic zones. Fallback = current list.
2. **Fishing type:** add **River** (all 5 regions). Add **Ice** (NE, NA; shown only in FI, SE, NO, PL, US, CA, (JP Hokkaido?)). **Kayak:** 3 regions say a flag on Boat (NE, NA, WM-option), 2 say a type (AP, WM). Draft: **flag "Platform: boat / kayak / belly boat"** in Boat details, cards = Boat.
3. **Shore spot type** (beach / rocks / pier / jetty / harbour / estuary / flats / bridge): detail field, not new methods.
4. **New detail toggles:** Chum/berley used (yes/no); Light used (yes/no); Hook type (circle / J / treble) + barbless; line count (ice, US). Spear: night flag, scuba flag (for law checks).
5. **Law engine features missing:** max size / slot; per-angler daily bag; date windows that hide methods (NL spring lure ban, England river close season, UK salmon <16 Jun fly/lure); geofences (Baltic SD 22–32 cod, Oslofjord, NO halibut <62°N, WA West Coast demersal closure); "must release" flags; fish-state toggles (adipose fin FI, spawning colours DK/SE); C&R mode per country (CH no C&R option; UK salmon/NL carp forced release; ES-Aragón invasive must be killed); hook/line count validators (NSW, VIC, WA, ZA, TR, SI, PL, CY dams, MN/MO/ON A-rig); licence info notes; North Cyprus = no RoC laws; Cyprus EU RecFishing note.

## B. Method cards (new) and techniques
- Boat salt: **"Μαλάγρα / Chum & live"** card: Tuna chumming (drifting al tonno / brumeo / broumé) NEW · Chunking NEW · Kite NEW · Floater in berley (stray-line) NEW · Mooching NEW (US Pacific) · existing 'Καθετή με ζωντανό'. Trolling: Offshore big-game NEW; Diver/Dipsy NEW, Planer boards NEW, Lead core NEW (lake mainly). Vertical: Komase chum-basket NEW (JP), Soft-bait jigging/shad NEW, Drop shot on boat (reuse). GB/IE: Uptide NEW, Flying collar NEW, wreck = label only.
- Shore: Land-based game / balloon NEW (AU, NZ, ZA, US); Fukase float+chum NEW (JP, KR); Shark from shore NEW (US, ZA, AU); Sight fishing flats NEW (US, AU); **Beach longline (kontiki/drone/kite) card** NZ (+QLD drone bait) only, hidden GR, CY, JP.
- Lake: **Black bass card** (Flipping/pitching, Punching, Wacky/Neko, Shaky head, Cranking, Jerkbait, Spinnerbait/chatterbait, Swimbait, Alabama rig + existing Drop shot/Texas/Ned/Topwater/Σιλικόνη) for US, CA, MX, JP, ES, PT, IT, FR, ZA, CY dams. **Predator card** (Spinning, Soft-bait jigging, Drop shot, Deadbaiting NEW, Live bait where legal) for N/C Europe. **Coarse card** (Απίκο=pole, Waggler, Feeder, Method feeder, Hair rig, Trotting NEW). **Lake trolling** (reuse Τρόλινγκ/downrigger + new divers/planer/lead core). Walleye/catfish/crappie: Crawler harness, Bottom bouncer, Lindy, Santee drift, Spider rigging, Clonk (catfish, ES/IT/FR). Herabuna (JP), Area trout (JP).
- River: **Fly card** (Dry, Nymph, Wet, Streamer, Spey/salmon, Tenkara), **Bait in current** (Drift bait / tocco / bottom drift — one NEW value), Trotting/centrepin, Spinning (reuse), Ayu tomozuri (JP), Back-trolling (US), Harling (NZ), Hegene (AT/CH).
- Ice: Ice jigging (balance jig/pilkki), Ice bait (mormyshka), Tip-up, Deadstick, Spearing (US/CA dark house, where legal).
- Spear: methods complete. Add gear type (band / pneumatic / roller / pole spear / Hawaiian sling / hand spear καμάκι) and the night/scuba/light rule per country. Hide spear by default in DE, AT, CH, NL, TR-inland, FL freshwater.

## C. Baits (new tiles, deduplicated)
Sea: lugworm, sand worm (αμμοσκούληκο — check vs lugworm), American worm (Glycera), razor clam, Eunice, bibi (peanut worm), sand eel, herring, menhaden/bunker, pinfish, ballyhoo, clam, sand flea, eel, killifish, krill, mysid chum, beach worm, pipi/tuatua, yabby/nipper, fish strip, red bait (ZA), sea urchin (opt.).
Fresh: minnow (live), leech, crayfish, chicken liver, cut shad, stink bait, salmon eggs/spawn, trout dough (exists as suggestion «πάστα πέστροφας»), casters, hemp (exists as suggestion), luncheon meat, chironomid bloodworm (NEW b-chiro; existing b-bloodworm = ragworm!), smelt, stream insect larvae, ayu decoy (live).
**Dead / Live toggle** on baitfish (law: DE, CH, NL, IE, SI, QC, MX inland, TR inland, ES-Aragón dead too).

## D. Rigs (new)
Pulley/pennell, flying collar boom, carp lead clip/helicopter/chod, zig, pike snap (wire), tip-up, hegene, fluke rig, popping cork, knocker, three-way, Santee, crawler harness, bottom bouncer, kite rig, spawn sac, gang hooks, balloon, chum basket (bishi), free float (fukase), ayu decoy rig, catfish subfloat. Running sinker + unweighted also in Bait list.

## E. Lure types (new)
fly (all 5 agree), frog, chatterbait, swimbait, bass jig, buzzbait, umbrella/A-rig (law note), bucktail, flasher/dodger, sutte (JP/KR), balance jig, mormyshka.

## F. Gear
Fly rod, ice rod, centrepin, electric reel (law: ES 2/boat, FR 3/boat ≤800 W, HR ≤800 W, CY ≤800 W, MX disabled only), tip-up, spear gear types, cast net (πεζόβολος: GR 1/angler, TR, IL; check others), jug line/trotline (US). **Hide Net** in all EU Med (EU 1967/2006; FR Atlantic trammel exception). Hide Longline/Net/Trap in ES, PT, TR; CY shore = hook & line only.

## G. Name traps (labels per country, never mapped wrong)
IT "drifting" = tuna chumming ≠ app 'Drifting'. TR "zoka" = metal spoon/jig ≠ Ζόκα. FR "palangrotte" = hand line ≠ longline. HR "tunj" = tuna. GB coarse "bloodworm" = chironomid ≠ b-bloodworm (ragworm). FI "pilkki" = ice jigging vs NO/DK/DE "pilk" = heavy sea jig. NL "pier" = lugworm. PL "spinning" = all lure fishing. IT "piombo guardiano" = Συρτή με φύλακα. US "deep dropping" = Καθετή βαθιά.

## H. Country card order (summary)
GR/CY: Vertical → Trolling → Casting → Squid → Octopus. TR: Çapari/vertical → Casting(spinning, zoka) → Float → Squid. IT/HR/FR/MT: Vertical → Trolling → Casting → Squid (+Chum card). ES/PT: Casting higher. GB/IE: Shore first (beachcasting, rock), boat: Uptide/Downtide, Wreck, Feathers. NO: Boat (pirk/jigging) → Shore. FI/SE: Lake/Ice first. DE/NL/PL/AT/CH: Lake/River first, spear hidden. US: by state (FL: Live&chum, Inshore flats; NE: Drift(fluke), Surf, Striper; Pacific: Live bait, Mooching; Inland: Bass). JP: Vertical → Squid → Casting → Octopus, trolling warn. AU/NZ: Casting(soft plastics) → Bottom → Trolling → Squid. ZA: Shore rock & surf first.
