# Verify: NORTH AMERICA (round 2, independent check, 15/12/2026)

Scope: the round-1 file `north-america.md` (US, CA, MX, BS) and the extra checks asked in the brief (drones TX/KY/NC, A-rig hook limits, live baitfish, spear scuba/night/freshwater, circle hooks, line counts on ice).
Method: every official page below was read on 2026-12-15 with a web fetch tool. Some came back as a fetcher's stored copy (dates noted); I still count these as read. `curl` to state sites was blocked by the sandbox proxy, so every read went through the fetch tool. Quotes are ≤15 words.
Status: **VERIFIED** = official text read today and it says this. **WRONG** = official text says otherwise (correction given). **UNVERIFIED** = no official text read.

Pages that could not be read (fetch errors): dnr.wisconsin.gov rules page and the NR 20 code (docs.legis.wisconsin.gov), ncwildlife.gov general regulations, fw.ky.gov fishing regulations page, 14 CCR on law.cornell.edu (rate limit). Where I could, I used another official page instead (listed per claim).

---

## A. Legal claims

### A.1 United States: federal / interstate

| # | Claim (round 1 or new) | Status | Official reference · quote | URL | In force? |
|---|---|---|---|---|---|
| US-5 | Atlantic striped bass: inline circle hook required with natural bait; artificial lure with bait attached is exempt; rigged eels not exempt | **VERIFIED** | ASMFC Atl. Striped Bass FMP, Addendum VI: "mandated the use of circle hooks when fishing with bait". CT DEEP: "shall not apply to any artificial lure with bait attached" | https://www.asmfc.org/species/atlantic-striped-bass · https://portal.ct.gov/deep/fishing/saltwater/striped-bass-and-circle-hooks | Yes (since Dec 2020; MA page dated 28/04/2026 repeats it) |
| new | Atlantic striped bass ocean slot 28"–<31", 1 fish (Addendum II, 2024) | **VERIFIED** (info only; size data is not in packs) | ASMFC: "28” to 31” slot limit, 1-fish bag limit" | same ASMFC page; MA page below | Yes (MA 2026 confirms) |
| US-6a | Gulf reef fish (federal waters): non-stainless circle hooks with natural bait | **VERIFIED** | 50 CFR 622.30(a): "Non-stainless steel circle hooks are required when fishing with natural baits." | https://www.ecfr.gov/current/title-50/chapter-VI/part-622/subpart-B/section-622.30 | Yes |
| US-6b | Gulf reef fish: dehooking device on board | **VERIFIED** | 622.30(b): "At least one dehooking device is required and must be used" | same | Yes |
| US-6c | Descending device / venting tool requirement expired Jan 2026; NOAA working on continuing it | **VERIFIED** | 622.30(c): "effective until January 14, 2026". NOAA action status "Information Gathering" (30/07/2026) | same · https://www.fisheries.noaa.gov/action/continuation-management-measures-reduce-reef-fish-release-mortality | Expired; continuation not adopted. Ship as `info` ("recommended"), reviewBy 2027-06 |
| US-7a | Atlantic HMS: a vessel needs the HMS Angling permit for tunas, billfish, swordfish, sharks; shark endorsement for sharks | **VERIFIED** (note: it is a **vessel** permit) | "authorizes vessels to recreationally fish for and retain Atlantic highly migratory species"; "requires a shark endorsement" | https://www.fisheries.noaa.gov/permit/atlantic-highly-migratory-species-angling-permit-open-access | Yes |
| US-7b | Speargun allowed only for free-swimming albacore, bigeye, skipjack, yellowfin (not bluefin, not billfish) | **VERIFIED** | Speargun: free-swimming albacore, bigeye, skipjack, yellowfin only | same | Yes |
| US-9 (fed) | NEW: TPWD says the **federal** Airborne Hunting Act bans using a drone to deploy bait | **VERIFIED** (as TPWD's official reading; the federal agency text itself not read) | TPWD Outdoor Annual 2026-27: "prohibits the use of an Unmanned Aerial Vehicle (UAV) to aid in the take" | https://tpwd.texas.gov/regulations/outdoor-annual/fishing/general-rules-regulations/legal-devices-for-fish | Yes (valid 1/9/2026–31/8/2027). Because it is federal law, US base gets a **warn** on drone everywhere; NC says the opposite under state law (see NC) |
| US-10 | Kite fishing: no state or federal rule against it | **UNVERIFIED** (absence of a rule cannot be read) | — | — | No rule shipped |

### A.2 Florida (US-FL)

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| US-2a | No spearing in fresh water; no speargun in or on fresh water | **VERIFIED** | FWC spearing: "Spearfishing of marine and freshwater species in freshwater is prohibited." | https://myfwc.com/fishing/saltwater/recreational/spearing/ | Yes (© 1999–2026) |
| US-2b | Powerheads, bangsticks, rebreathers prohibited | **VERIFIED** | "powerheads, bangsticks, and rebreathers remains prohibited" | same | Yes |
| US-2c | No spearing within 100 yd of public swimming beach, fishing pier or fishing bridge; 100 ft of jetty | **VERIFIED** (+ detail: except the last 500 yd of jetties longer than 1,500 yd) | "Within 100 feet of any part of a jetty" | same | Yes |
| US-2d | No spearing in Monroe Co. from Long Key north | **VERIFIED** | "from Long Key north to the Dade County line" | same | Yes |
| US-2e | Species not to be speared | **WRONG (partly)** | Round 1 says "rays". FWC lists only **spotted eagle ray and manta ray**. Round 1 also left out **blue crab, stone crab, African pompano**, and ornamental reef families **incl. parrotfish, puffers, triggerfish (except gray and ocean)** | same | Use the FWC list (see pack) |
| US-3a | Fresh water: game fish only by pole and line or rod and reel | **VERIFIED** | "Game fish may only be taken with pole and line or rod and reel." | https://myfwc.com/fishing/freshwater/regulations/taking-fish/ | Yes |
| US-3b | Fresh water: taking fish by diving and by speargun is prohibited | **VERIFIED** | "The taking of fish by underwater swimming or diving is prohibited." | same | Yes |
| US-3c | Live game fish may not be used as bait for nongame fish | **VERIFIED** | "but not including live game fish or any part of any game fish" | same | Yes |
| new | FL fresh water: no limit on number of rods | **VERIFIED** | "There is no limit on the number of rods an angler may use." | same | Yes |
| US-4a | Shore-based shark permit (16+, free, online course, yearly) | **VERIFIED** | "required for all shore-based shark anglers age 16 and older" | https://myfwc.com/fishing/saltwater/recreational/sharks/ | Yes |
| US-4b | Chumming prohibited from the beach (any species) | **VERIFIED** | "Chumming is prohibited when fishing for any species from the beach." | same | Yes |
| US-4c | Non-offset, non-stainless circle hooks with natural bait for sharks, shore **and vessel** | **VERIFIED** | "Non-offset, non-stainless-steel circle hooks are required when targeting or harvesting sharks" | same | Yes |
| US-4d | No multiple/treble hooks with natural bait "from shore" | **WRONG (scope)** | FWC: "Harvest prohibited by or with the use of a treble hook or any other multiple hook" with natural bait. It applies to **all** shark harvest, not only from shore | same | Yes |
| US-4e | Cutting device required | **VERIFIED** (shore **and** vessel) | "device capable of quickly cutting the leader or hook ... is required" | same | Yes |
| US-13 | Night spearing allowed in FL | **UNVERIFIED** (the FWC page is silent; silence is not a rule) | — | — | No relaxation shipped |

### A.3 Texas (US-TX)

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| US-9 TX | Drones may not carry/drop bait | **VERIFIED** (round 1 had UNVERIFIED, based on news) | TPWD release 08/12/2025: "UAS or drones cannot be used to deploy bait". Outdoor Annual 2026-27, same rule (AHA) | https://tpwd.texas.gov/newsmedia/releases/?req=20251208a · https://tpwd.texas.gov/regulations/outdoor-annual/fishing/general-rules-regulations/legal-devices-for-fish | Yes |
| new | Fresh water: spear and speargun only for **nongame** fish; speargun not legal on Community Fishing Lakes | **VERIFIED** | "a spear or spear gun may be used to take nongame fish" | Outdoor Annual page above | Yes (2026-27) |
| new | Fresh water: max 100 hooks on all devices combined (so A-rigs are fine) | **VERIFIED** | "unlawful to fish with more than 100 hooks on all devices combined" | same | Yes |
| new | Two-pole limit only on Community Fishing Lakes and listed waters | **VERIFIED** (info) | "no more than two poles while fishing on ... Community Fishing Lakes" | same | Yes |
| new | Saltwater spear/scuba: the Outdoor Annual page has no separate rule | **UNVERIFIED** | — | — | No rule shipped |

### A.4 California (US-CA)

The CDFW "General Ocean Fishing Regs" page (updated 24/07/2026, 2026 booklet) gives the text of 14 CCR 27.05, 27.56, 28.65, 28.90, 28.95. LII would not load (rate limit). I read the inland 14 CCR 2.30 on Justia (current to Register 2025 No. 26).

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| US-1 CA | A-rig OK in general; SF Bay 1 line ≤3 hooks; rockfish/lingcod etc. 1 line ≤2 hooks; salmon N of Pt Conception 2 barbless single hooks | **VERIFIED** | CDFW FAQ; 14 CCR 28.65, 27.80 | https://wildlife.ca.gov/Regions/Marine/FAQ/general-commercial-and-recreational-recreational-alabama-or-umbrella-rigs · https://wildlife.ca.gov/Fishing/Ocean/Regulations/Sport-Fishing/General-Ocean-Fishing-Regs | Yes |
| new | Ocean: any number of hooks/lines except as listed; public piers max 2 rods/lines; salmon N of Pt Conception 1 rod; mousetrap gear banned | **VERIFIED** | 14 CCR 28.65 | General-Ocean-Fishing-Regs | Yes |
| US-8a | Spear + skin **or SCUBA** allowed for finfish, except giant sea bass, garibaldi, gulf grouper, broomtail grouper, trout, salmon, broadbill | **VERIFIED** | 14 CCR 28.90: "spearfishing gear and skin or SCUBA diving equipment" | same | Yes |
| US-8b | No spear within 100 yd of stream mouths north of Ventura Co. | **VERIFIED** | 14 CCR 28.90 / 28.95 | same | Yes |
| US-8c | Inland spearing only for listed rough fish in listed districts/seasons (Valley District May 1–Sep 15 incl. striped bass, shad) | **VERIFIED** | 14 CCR 2.30: spearfishing "is permitted only in" (a) Colorado R. District year-round, carp, tilapia, goldfish, mullet; (b) Valley District + Black Butte L., 1/5–15/9 | https://regulations.justia.com/states/california/title-14/division-1/subdivision-1/chapter-2/article-1/section-2-30 | Yes (Justia copy current to 27/06/2025, no later change found) |
| new | Ocean chumming permitted, incl. live chum | **VERIFIED** | 14 CCR 27.05 (CDFW page) | General-Ocean-Fishing-Regs | Yes |
| new | SF Bay (Golden Gate–Carquinez): no boat fishing for finfish from 1 h after sunset to 1 h before sunrise (shore and piers OK) | **VERIFIED** | 14 CCR 27.56 | same | Yes |

### A.5 North Carolina (US-NC)

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| US-9 NC | Drone may carry a baited line out and spot fish (exception in G.S. 14-401.24) | **VERIFIED** | NC DMF: legal "to use a drone to carry a baited line out into the water" | https://www.deq.nc.gov/about/divisions/marine-fisheries/public-information-and-education/using-drones-fishing | Yes (statute eff. 01/07/2023). NC DMF also says National Seashores and military bases may differ |
| new | Coastal: unlawful to gig, spear or gaff red drum or striped bass | **VERIFIED** | NC DMF limits table: "Unlawful to gig, spear, or gaff red drum." | https://deq.nc.gov/about/divisions/marine-fisheries/rules-proclamations-and-size-and-bag-limits/recreational-size-and-bag-limits | Yes (doc effective 01/11/2026) |
| new | Spear/gig any species except red drum, sharks, spiny lobster, stone crabs, tarpon (and out-of-season species) | **VERIFIED** (guide dated 17/06/2022) | DMF gig/spear guide: "any species except red drum, sharks, spiny lobster, stone crabs, tarpon" | https://deq.nc.gov/marine-fisheries/public-info-education/recreational-gigspear-guide/open | Probably yes; recheck 2027 |
| new | NC inland (NCWRC) hook / A-rig / spear rules | **UNVERIFIED** (page would not load) | — | — | — |

### A.6 New York (US-NY)

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| US-11a | Bought baitfish must be certified; receipt older than 10 days = uncertified | **VERIFIED** | "receipt that is older than 10 days shall be considered uncertified" | https://dec.ny.gov/node/122181 | Yes |
| US-11b | Personally caught baitfish may not be carried overland by motor vehicle (except designated corridors) | **VERIFIED** | "Transportation of personally harvested baitfish overland by a motorized vehicle is prohibited." | same | Yes |
| US-11c | Some waters prohibit baitfish entirely | **VERIFIED** (lists by DEC Region 3–6) | — | same | Yes |
| new | Open water: max 3 lines, each ≤5 lures/baits and ≤15 hook points; immediate attendance | **VERIFIED** | DEC general regs | https://dec.ny.gov/things-to-do/freshwater-fishing/regulations/general | Yes |
| new | Ice: up to **7** lines in any combination (unless special regs); same 5 lures/15 points per line; some Adirondack counties closed to ice fishing | **VERIFIED** | "Up to 7 ice-fishing lines" | same | Yes |
| new | Fresh water: in-line circle hooks when fishing for striped bass with bait | **VERIFIED** (consistent with ASMFC) | same page | same | Yes |
| new | NY "spearfishing" is defined as hand-propelled; spear guns excluded from the definition | **UNVERIFIED as a ban** (definition read; the species/water rules were not) | — | same | Warn only |

### A.7 Massachusetts (US-MA)

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| new | Striped bass: inline circle hooks with whole/cut natural bait; not when bait is on an artificial lure | **VERIFIED** | MA DMF page (28/04/2026) | https://www.mass.gov/info-details/recreational-saltwater-fishing-regulations | Yes |
| new | Gaffing striped bass prohibited; no stringer/live-well holding | **VERIFIED** | same | same | Yes |
| new | Striped bass and lobster may not be taken by spearfishing | **VERIFIED** | same | same | Yes |
| new | Circle hooks required on any line targeting sharks (except flies/artificial lures) | **VERIFIED** | same | same | Yes |
| new | No state line/hook count limit stated | info | — | same | — |

### A.8 Minnesota (US-MN)

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| US-1 MN | "Only one hook/lure per line, so an A-rig is legal only with one hooked bait" | **WRONG (wording)** | MN DNR: one **lure or bait** per line inland; a lure **may have several hooks**. A-rig legal with no more than one hook/bait (other wires hookless). On border waters with 2 lines, no second line if the rig has ≥2 hooks/baits | https://dnr.state.mn.us/regulations/fishing/alabamarig.html | Yes |
| US-12 MN | 1 line; 2 lines through ice | **VERIFIED** | Minn. Stat. 97C.315 subd. 1: "An angler may not use more than one line, except that". Exceptions: ice 2, designated Lake Superior areas 2, MN R. below Granite Falls and Mississippi below St Anthony Falls 2 | https://www.revisor.mn.gov/statutes/cite/97C.315 | Yes (amended 2023) |
| new | Harpoon (rubber, spring or air gun) only for native rough fish and common carp | **VERIFIED** | 97C.381: "take native rough fish and common carp by harpooning" | https://www.revisor.mn.gov/statutes/cite/97C.381 | Yes (amended 2024) |
| new | Darkhouse spearing (northern pike through the ice) | **UNVERIFIED** (97C.355 covers shelters only; the species/season section was not read) | — | — | Warn only |

### A.9 Michigan (US-MI)

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| US-12 MI | Max 3 lines; 6 hooks on all lines; tip-ups marked with name and address | **VERIFIED** | MCL 324.48703: "shall not attach more than 6 hooks on all lines" | https://www.legislature.mi.gov/documents/mcl/pdf/mcl-324-48703.pdf | Yes (last amended 2018) |

### A.10 Missouri (US-MO)

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| US-1 MO | A-rig max 3 hooks (each lure/bait counts) | **VERIFIED** | MDC: "may be used but only with up to three hooks" | https://mdc.mo.gov/fishing/regulations/alabama-rig-regulations | Yes |
| new | Max 3 unlabeled poles, 33 hooks total; Mississippi R. 2 unlabeled poles, 50 hooks | **VERIFIED** | same page | same | Yes |

### A.11 Wisconsin (US-WI)

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| new | Inland: no more than 3 hooks, baits or lures per person (a multi-hook lure counts as one) | **VERIFIED** | WI DNR FAQ: "fish with more than three (3) hooks, baits or lures" | https://dnr.wisconsin.gov/topic/Fishing/questions/rodsbaits | Yes |
| new | Motor trolling: 3 per person; in Florence, Iron, Oneida, Vilas: 1 per person, max 3 per boat | **VERIFIED** | NR 20.03(40) FAQ | https://dnr.wisconsin.gov/topic/Fishing/questions/troll.html | Yes |
| new | Ice: 3 lines | **UNVERIFIED** (code and regs pages failed to load) | — | — | Warn only |
| new | "Minnows are illegal on some lakes" | **VERIFIED** (that a restriction exists; the list was not read) | WI DNR ice page | https://dnr.wisconsin.gov/topic/Fishing/icefishing/IcefishTechniques.html | Info |

### A.12 Kentucky (US-KY)

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| US-9 KY | Drones may not be used to fish | **VERIFIED** (round 1 had UNVERIFIED) | 301 KAR 3:140 §1(1): "shall not use an aircraft or unmanned aircraft system: (a) To fish" | https://apps.legislature.ky.gov/law/kar/titles/301/003/140/ · https://fw.ky.gov/News/Pages/New-law-takes-effect-restricting-drone-use-when-hunting-and-fishing.aspx | Yes (eff. 16/10/2025) |
| new | Underwater spearing: rough fish only, lakes ≥1,000 acres, all year, 15/day (≤5 catfish) | **VERIFIED** | 301 KAR 1:410 §3(7): "Only spear rough fish" | https://apps.legislature.ky.gov/Law/kar/titles/301/001/410/ | Yes (eff. 05/11/2026) |
| new | Skin or scuba diving prohibited in all department-owned lakes (with exceptions) | **VERIFIED** | §3(1): "Skin diving or scuba diving shall be prohibited in all lakes owned by the department" | same | Yes |
| new | Gigging/snagging season 1 Feb–10 May (with exceptions) | **VERIFIED** | §6 | same | Yes |
| new | Trotlines ≤2, set lines ≤25, jug lines ≤50; trotline ≤50 hooks; jug/set line 1 hook | **VERIFIED** | §4 | same | Yes |
| new | KY A-rig / pole count | **UNVERIFIED** (not in 1:410; fishing guide not read) | — | — | — |

### A.13 Canada

| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| CA-1a | QC: live baitfish banned everywhere since 1 Apr 2017, incl. winter | **VERIFIED** | "Depuis le 1er avril 2017, l’utilisation ou la possession de poissons appâts vivants" | https://www.quebec.ca/tourisme-et-loisirs/activites-sportives-et-de-plein-air/peche-sportive/techniques-peche/utilisation-appats | Yes (page updated 16/01/2026) |
| CA-1b | QC: dead baitfish only in certain waters in winter; many species banned even dead (achigan, brochet, doré, perchaude, truite…; all saltwater species except capelin, herring, mackerel); import of baitfish banned | **VERIFIED** | "L’importation de poissons appâts, morts ou vivants, est interdite." | same | Yes |
| new | QC: worms, leeches, insects are not "baitfish" (allowed) | **VERIFIED** | "ne sont pas considérés comme des poissons appâts" | same | Yes |
| new | QC: 1 line, under constant watch; winter = exception, **5 or 10 lines by zone** | **VERIFIED** | "jusqu’à 5 ou 10 lignes" | https://www.quebec.ca/tourisme-et-loisirs/activites-sportives-et-de-plein-air/peche-sportive/techniques-peche/ligne-et-mouche · https://www.quebec.ca/tourisme-loisirs-sport/activites-sportives-et-de-plein-air/peche-sportive/techniques-peche/autres-types-de-peche | Yes (updated 04/03/2026 and 18/06/2026) |
| new | QC: max 3 hooks per line in general (zone 25 and west L. St-François: 4; salmon river: 1 hook) | **VERIFIED** | ligne-et-mouche page | same | Yes |
| CA-river | QC: salmon rivers mostly fly-only (round 1 had UNVERIFIED) | **VERIFIED** (QC only; NB/NS not checked) | "La plupart des rivières à saumon ... sont réservés à la mouche" (paraphrased by fetcher) | ligne-et-mouche page | Yes |
| new | QC spear (swimming, apnea **or scuba**) allowed in most zones; banned for Atlantic salmon, striped bass, ouananiche, muskellunge, lake trout, sturgeon; banned in zones 17, 22–24 and within 500 m below salmon river mouths (zones 18–20, 27, 28) | **VERIFIED** | "en apnée ou en plongée (avec ou sans scaphandre)" | autres-types-de-peche page | Yes |
| new | QC night fishing allowed except in salmon rivers | **VERIFIED** | same page | same | Yes |
| CA-2 | ON: 4 Bait Management Zones; baitfish and leeches can't be moved between BMZs; receipt outside home BMZ; use within 2 weeks; crayfish only where caught; live bait import banned; Great Lakes not a BMZ | **VERIFIED** | ON regs summary, Bait | https://www.ontario.ca/document/ontario-fishing-regulations-summary/bait | Yes (no date on page; 2026 summary) |
| CA-3 | ON: 1 line; 2 from a boat on the Great Lakes; 2 lines on ice (within 60 m, in view); max 4 hooks per line, each lure hook counts | **VERIFIED** | "you can attach up to 4 hooks to your fishing line" | https://www.ontario.ca/page/rules-using-fishing-tackle | Yes |
| CA-6 ON | Ontario spearfishing | **VERIFIED in part**: **spear guns prohibited**; hand spear is a legal sport method only for species/zones in Schedule 6 (not read) | Ontario Fishery Regs 2007 (SOR/2007-237): "No person shall fish with ... (e) a spear gun." | https://laws-lois.justice.gc.ca/eng/regulations/SOR-2007-237/FullText.html | Yes (current to 2024-10-02) |
| CA-4a | BC tidal: barbless hooks for salmon, cutthroat, steelhead | **VERIFIED** | "use barbed hooks when fishing for salmon, cutthroat trout or steelhead" (illegal) | https://www.pac.dfo-mpo.gc.ca/fm-gp/rec/illegal-illegales-eng.html | Yes (modified 2023-03-22) |
| CA-4b | BC tidal: spears illegal for salmon, trout, char, sturgeon, octopus, shellfish other than shrimp | **VERIFIED** | same | same | Yes |
| CA-4c | BC tidal: one hook/lure/fly, except bait-holding hooks, Fraser bar rig, and for herring, mackerel, anchovy, sand lance, sardine, squid | **VERIFIED** (round 1 left out mackerel and sand lance) | same | same | Yes |
| CA-4d | BC tidal: lights only submerged within 1 m of hook; fixed sinker >1 kg only on downrigger; no unattended line | **VERIFIED** | same | same | Yes |
| new | BC non-tidal: live fin fish (other than roe) as bait closed all year; spear fishing closed all year unless a schedule opens it | **VERIFIED** | BC Sport Fishing Regs 1996 (SOR/96-137) s.63, items 3 and 10, "Jan. 1 to Dec. 31" | https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-137/page-3.html | Yes (current to 2024-11-11) |
| CA-5 | BC tidal licence from DFO; freshwater licence provincial | **UNVERIFIED** (the DFO page read does not say it) | — | https://www.pac.dfo-mpo.gc.ca/fm-gp/rec/salmon-saumon-eng.html | Info only, not shipped |

### A.14 Mexico (MX): NOM-017-PESC-1994, as amended (DOF 25/11/2013)

I read the DOF text. The 2023 DOF "Carta Nacional Pesquera" update does not touch NOM-017. I found no later replacement, so I take it as in force.

| # | Claim | Status | Reference · quote | URL |
|---|---|---|---|---|
| MX-1a | Spear: breath-hold only, one rubber/spring/pneumatic speargun | **VERIFIED** | 4.5: "buceo libre por apnea y sólo con un arpón de liga, resorte o neumático" | https://dof.gob.mx/nota_detalle_popup.php?codigo=5323155 |
| MX-1b | Light attraction devices banned (spear) | **VERIFIED** (4.5 also bans "ganchos" and "fisgas") | 4.5 | same |
| MX-1c | Individual permit; 5 fish/day for spear | **VERIFIED** | 4.3 c); 4.9.4 "cinco ejemplares de cualquier especie" | same |
| MX-1d | "No crustaceans or molluscs except squid" **for spear** | **WRONG (scope)** | 4.2 bans crustaceans, molluscs, etc. "salvo el calamar" for **all** sport fishing, not only spear. **Octopus card must be hidden in MX** (boat and shore) | same |
| MX-2 | Electric reels only for people with disabilities | **VERIFIED** | 4.6 e) | same |
| MX-3a | Inland: 1 rod in use | **VERIFIED** | 4.6 b): "sólo deberá mantenerse una caña en operación" | same |
| MX-3b | Inland: live fish as bait prohibited | **VERIFIED** | 4.7 c): "queda prohibida la utilización de peces como carnada viva" | same |
| MX-4 | Deep-water fishing: 1 rod or hand line, ≤4 hooks in vertical line; robador, grampín, multi-kill hooks banned; longlines, nets banned | **VERIFIED** | 4.6 c); 4.16 a) | same |
| MX-5 | Billfish, dorado, roosterfish, tarpon reserved for sport within 50 nm; 10 fish/day, ≤5 per species | **VERIFIED, with a correction**: billfish, shark and pescada are **1 per day** (counts as 5); dorado, tarpon, roosterfish, baya max 2 (count as 5). Fresh water: 5/day | 0.3; 4.9.1 b)-c); 4.9.2 | same |
| MX-6 | Chumming ("cebado") banned in tournaments; live animals may not be thrown as bait unless hooked | **VERIFIED** | 4.8: "Queda expresamente prohibido el "cebado" en el caso de torneos" | same |

### A.15 Bahamas (BS)

| # | Claim | Status | Reference · quote | URL |
|---|---|---|---|---|
| BS-1 | Spearguns not allowed; Hawaiian sling only, and only with permission written on the permit (visitors) | **VERIFIED** (official Ministry of Tourism page; the Fisheries Regulations text itself was not found on FAOLEX) | "The use of a spear gun for fishing is not allowed in The Bahamas." | https://www.bahamas.com/fishing-faq |
| BS-2 | No scuba or air compressor for fishing | **VERIFIED** (same page) | same | same |
| BS-3 | No spearing within 1 mile of New Providence or 200 yd of any Out Island coast | **VERIFIED** (same page). Round 1 also said "south Freeport coast", which this page **does not say**: UNVERIFIED | same | same |
| BS-4 | Max 6 rods in use (foreign sport vessel) | **VERIFIED** | "limited to six or less at any given time" | same |
| BS-5 | Sport fishers: hook and line only | **VERIFIED** | "limited to angling with a hook and line" | same |
| new | Flats fishing (bonefish, permit, tarpon, snook, cobia): hook/bait only, catch and release unless one kept for food | **VERIFIED** | Fisheries Resources (Flats Fishing) Regs 2017, S.I. 2/2017 | https://faolex.fao.org/docs/pdf/bha169355.pdf |
| new | Vessel bag (foreign vessel): 18 pelagics; 20 demersal or 60 lb; 10 lobster (in season); 6 conch | **VERIFIED** (info) | bahamas.com FAQ | same as BS-1 |

### A.16 Counts

- Round-1 claims checked: **52**. **VERIFIED 41**, **WRONG 6**, **UNVERIFIED 5**.
  - WRONG: FL spear species list, FL treble-hook scope, MN A-rig wording, MX molluscs/crustaceans scope, MX bag-limit detail, BS "south Freeport".
  - UNVERIFIED: kite (absence), FL night spearing (absence), BC licence, NB/NS fly-only, KY A-rig. The "south Freeport" part of BS-3 is also unverified.
- Added claims: **40**. VERIFIED 36, UNVERIFIED 4 (WI ice lines, MN darkhouse, NY spear-gun ban, TX salt spear).
- **Totals: VERIFIED 77 · WRONG 6 · UNVERIFIED 9.**

### A.17 Brief items resolved
- **Drones:** TX **ban** (TPWD, federal AHA) VERIFIED. KY **ban** (301 KAR 3:140) VERIFIED. NC **legal** (G.S. 14-401.24 exception) VERIFIED. TPWD bases its ban on **federal** law, so the US base warns everywhere. NC suppresses the warning, with a note about National Seashores.
- **A-rig hook limits:** MN 1 lure/bait per line · MO 3 hooks · WI 3 hooks/baits/lures per person · MI 6 hooks on all lines · NY 5 lures/15 points per line · ON 4 hooks per line · QC 3 hooks per line · CA-ocean: SF Bay 3, groundfish 2, salmon 2 barbless · TX fresh 100 hooks · MX deep-water 4. Unchecked: KY, NC inland, FL, MA.
- **Live baitfish:** QC ban (VERIFIED). BC non-tidal ban (VERIFIED). MX inland ban (VERIFIED). ON BMZ (VERIFIED). NY certified + 10-day receipt + no car transport of own catch (VERIFIED). FL: no live game fish as bait (VERIFIED). WI: some lakes ban minnows (list not read). MN/MI VHS rules: UNVERIFIED, so warn only.
- **Spear scuba / night / fresh water:**
  - Scuba: banned in MX and BS. Allowed in CA ocean and QC. KY bans skin/scuba diving in department lakes.
  - Fresh water: banned in FL. Nongame only in TX. Rough fish only in KY (lakes ≥1,000 acres). Harpoon for rough fish and carp only in MN. CA inland only listed species/districts. Spear guns banned in ON. QC allowed except listed species/zones. BC non-tidal closed.
  - Night: QC allowed except salmon rivers. FL/US unknown, so no rule.
- **Circle hooks:**
  - Atlantic striped bass with bait (ASMFC; NY fresh; MA).
  - FL sharks (shore + vessel).
  - MA sharks.
  - Gulf reef fish (federal, non-stainless + dehooker).
  - Not verified: HMS sharks federal circle hooks; South Atlantic snapper-grouper.
- **Lines on ice:** MN 2 · ON 2 · MI 3 (all fishing) · NY 7 · QC 5 or 10 by zone · WI 3 (UNVERIFIED).

---

## B. Techniques / card order (two independent local sources)

| Country | Claim | Sources | Result |
|---|---|---|---|
| US | Fresh water ≫ salt: lake first for a new user with no state. Fly is a real segment | (1) ASA 2026 Special Report: freshwater 42.6M, saltwater 15.5M, fly 7.9M (2025). (2) USFWS 2022 National Survey: 35.1M freshwater vs 12.7M saltwater | **Confirmed** type order lake > boat/shore. The fly segment is big, so a `fly` card on river is OK |
| US | Bass card first on lake | (1) round 1. (2) takemefishing.org (RBFF) lists largemouth as the top freshwater target. No federal species table was found in the 2022 survey PDF | **One independent source** (+ round 1). Kept, as the fisher review agrees |
| US-FL/TX | Salt boat: chum/live bait first in FL; casting/float first in TX bays | Only round 1 + fisher review | **UNCONFIRMED** order. Kept as round-1 proposal, flagged |
| CA (ON) | Walleye is the top target; boat 55% vs shore 20%; ice = 13% of days; top tackle = hard baits, soft plastics, worms, live baitfish | Ontario 2020 recreational fishing survey (official) + round 1 | **Confirmed**: lake › jig/troll/cast before float; ice is a real type |
| CA (QC) | Ice: brimbale (tip-up) is the most used; dandinette (jigging) 2nd | MFFP winter-methods study (doré/perchaude) + MFFP "La pêche blanche" + round 1 | **Confirmed**. Reorder QC ice: **Tip-up first**, then jigging (round 1 had jigging first) |
| MX | Salt: trolling for billfish/dorado first; live bait; bass in reservoirs | (1) NOM-017 0.3 reserves billfish, dorado, roosterfish, tarpon for sport. (2) México Desconocido: marlin/vela/dorado; lobina and trucha in reservoirs | **Confirmed** |
| BS | Deep sea (trolling) → reef/bottom → fly (bonefish flats) | (1) bahamas.com/fishing (order as given). (2) Flats Fishing Regs 2017 (flats species, hook and line) | **Confirmed** |

**Wrongly placed in round 1** (fixed in the packs, following review-data §2):
- A-rig as a technique → lure kind `umbrella` only (law-gated).
- Crawler harness, bottom bouncer, Lindy, Santee as techniques → rigs (`r-harness`, `r-bouncer`, `r-sinker`, `r-santee`) plus presets.
- Planer boards / Dipsy / lead core as techniques → rigs `r-planer`, `r-diver`, `r-leadcore`.
- Cranking, jerkbait, spinnerbait, swimbait, shaky head → presets (`Spinning` + lure kind).
- Drone → `deploy:drone`. Kite → `t.kite` (not also a rig).
- Offshore spread → `t.biggame` (round 1 mapped it to `Συρτή αφρού`: WRONG).
- Chunking → `t.chum_drift`.
- Centrepin → gear. The technique is `t.trot`.
- River drift → `t.driftbait`.
- Ice jigging reuses `Jigging` under type `ice`.
- Sight fishing, land-based shark, lionfish → presets.
- Card `live` → `chum`. Card `ltroll` → the existing `troll` card id, reused on lake. Card `rfloat` → `drift`/`float`.

---

## C. Local names: synonym check

| Label | Target | Same thing? | Action |
|---|---|---|---|
| US "bloodworm" | round 1: `b-bloodworm` | **No.** US bloodworm = *Glycera dibranchiata* | → `b-glycera` (label "Bloodworm"). Round 1 WRONG |
| US "sandworm" | `b-bloodworm` (ragworm) | Yes (*Alitta virens*, a ragworm) | label "Sandworm (ragworm)" |
| "Spikes / waxworms" | `b-maggot` | **Half.** Spikes = fly maggots (yes). Waxworm = moth larva (no) | `b-maggot` label "Spikes (maggots)". Waxworm → `b-insect` |
| "Nightcrawler" | `b-worm` | Yes, but only in tab L (in B/V `b-worm` = Korean worm) | **Needs a tab-scoped label** (`L:b-worm`). Not shipped as a plain label. See requests |
| "Pilchard / whitebait" | `b-sardine` | Genus-level OK in tab B, but in tab L `b-sardine` = dead baitfish | Same tab-scope problem. Not shipped |
| "Shrimp" | `b-prawn` | Yes | label |
| "Finger mullet" | `b-mullet` | Yes | label |
| "Deep dropping" | `Καθετή βαθιά` | Yes (deep vertical bait fishing) | label |
| "Drift fishing" (salt) | `Drifting` | Yes | label |
| "Chunking" | `t.chum_drift` | Yes | label |
| "Hi-lo rig" | `r-multi` | Yes (2-hook dropper) | label |
| "Fish-finder rig" | `r-sinker` | Yes (running sinker) | label |
| "Freeline" | `r-free` | Yes | label |
| "Slip bobber" | `r-float` | Yes (a float type) | label "Bobber / slip float" |
| "Popping cork" | `r-float` | **No** (a rattle float that is popped) | stays `r-pcork` |
| "Trotline" | gear `longline` (Παραγάδι) | Yes (set longline) | label |
| FR "brimbale" | `t.tipup` | Yes (MFFP) | local label |
| FR "dandinette" | `Jigging` (ice) | Yes (MFFP) | local label (ice) |
| FR "ménés" | `b-minnow` | Yes (generic small baitfish) | local label |
| FR "sangsue" | `b-leech` | Yes | local label |
| FR "pêche à la traîne" | `Τρόλινγκ` | Yes | local label |
| FR "pêche à la mouche" | `Fly fishing` | Yes | local label |
| FR "pêche sous-marine" | spear | Yes | local label |
| ES "curricán" | `Συρτή αφρού` / `t.biggame` | Yes (trolling) | local label on both |
| ES "carnada viva" | `Ζωντανό δόλωμα` | Yes | local label |
| ES "pesca a fondo" | `Βυθού` | Yes | local label |
| ES "lobina" | card `bass` | Yes (black bass) | local label |
| "Pickerel" (ON) | — | Species trap: ON = walleye | species list, not a label |
| "Centerpin" | `t.trot` | **No** (centrepin is the reel) | gear, not a label |

---

## D. NEW KEYS REQUESTED

The packs need no new technique, bait, rig or lure ids beyond review-data §2.4. Three schema/engine items are requested:

1. **Tab-scoped labels** `labels.en["L:b-worm"]`, `["B:b-sardine"]`. This is needed because `b-worm` and `b-sardine` mean different things per tab. US/CA want "Nightcrawler" (L) and "Pilchard" (B) without relabelling the other tab. Not used in the packs until the engine supports it.
2. **when-key `bait:"natural"`** (= any id from the B/V/L/live tabs, not a lure). The striper, FL shark, Gulf reef and MA shark circle-hook rules need it. It is used in the packs. If not accepted, use `{"live":true}` + `{"tab":["B","V"]}`.
3. **when-key `gear:"speargun"|"sling"|"pole"`** for spear sub-gear (BS sling only, ON spear-gun ban). review-ux §2 already proposes the spear gear row. It is used in the packs.

No other new keys.

---

## E. Packs written (`packs/`)
US, US-FL, US-TX, US-CA, US-NC, US-NY, US-MA, US-MN, US-MI, US-MO, US-WI, US-KY, CA, CA-QC, CA-ON, CA-BC, MX, BS (18). Other US states inherit `US` with its generic warns. All files were validated with `json.load`.

## F. Three most important corrections to round 1
1. **TX and KY drone bans are VERIFIED** (TPWD + Outdoor Annual 2026-27; 301 KAR 3:140, eff. 16/10/2025). TPWD bases the ban on **federal** law, so the US base needs a drone warning everywhere, with NC as the verified exception.
2. **MX: the molluscs/crustaceans ban applies to all sport fishing (NOM-017 4.2), not just spear.** Hide the Octopus card in MX. Billfish and shark are **1/day**.
3. **US "bloodworm" = `b-glycera`, not `b-bloodworm`**, and "waxworm" is not `b-maggot`. FL spear species list fixed: only spotted eagle and manta rays; blue/stone crab, African pompano, parrotfish, puffers and triggerfish added. FL shark rule: no treble hooks with natural bait applies from shore **and** boat.
