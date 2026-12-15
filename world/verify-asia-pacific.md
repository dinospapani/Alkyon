# Verify: ASIA-PACIFIC & SOUTHERN HEMISPHERE (round 2, checked 2026-12-15)

Verifier: independent (round-1 file `asia-pacific.md` not trusted). Every claim was re-read on the source today. Quotes are kept to 15 words or fewer.
Notes on access: curl to government hosts is blocked by the proxy, so all reads used WebFetch. Some answers came from the fetch tool's cache (stored copies dated 2026-11 to 2026-12). law.go.kr (KR) shows no article text through the fetcher, and e-Gov (JP) works only through its API.
Status key: **V** = VERIFIED (official text read) · **W** = WRONG (official text says otherwise; correction given) · **U** = UNVERIFIED.

## Totals
| | V | W | U |
|---|---|---|---|
| JP | 24 | 2 | 1 |
| AU (NSW, QLD, WA, VIC, SA, TAS) | 42 | 1 | 6 |
| NZ (+ Taupō) | 19 | 0 | 3 |
| ZA | 5 | 1 | 7 |
| KR | 0 | 1 | 3 |
| SEA (TH/PH/ID) | 0 | 0 | 1 |
| **All** | **90** | **5** | **21** |

Packs written (21): JP, JP-02, JP-23, JP-25, JP-31, JP-37, JP-40, AU, AU-NSW, AU-QLD, AU-WA, AU-VIC, AU-SA, AU-TAS, NZ, NZ-TAUPO, ZA, KR, TH, PH, ID. Together they hold 103 rules, 93 of them verified. Every `hide`, `forceRelease` and `mustKill` rule is verified. `validate.py` reports no issues and no unknown ids for these packs.

---
## 1. Japan (JP)
JP sub-packs exist only where a prefecture's official rule page or rule text shows a rule that differs from the national one: Aomori (02), Aichi (23), Shiga (25), Tottori (31), Kagawa (37), Fukuoka (40).

| # | Claim | St | Reference · quote | URL |
|---|---|---|---|---|
| J1 | Sea: rod and hand line allowed; longlines banned | V | JFA 遊漁のルール: 「はえ縄づり等は禁止です。」 | https://www.jfa.maff.go.jp/j/kanri/attach/pdf/gaikokujin_yugyo-4.pdf |
| J2 | Trolling only in limited waters and periods (national) | V | 「ひき縄づり（トローリング）は実施できる水域と期間が限られます」 | same |
| J3 | Cast net from a boat banned (new) | V | 「船からの投網は禁止です。」 | same |
| J4 | Penalty: up to 3 years or ¥30M | V | 「３年以下の拘禁刑又は3,000万円以下の罰金」 (the term is now 拘禁刑) | same |
| J5 | Aomori: trolling banned | V | Pref. page lists 「ひき釣（トローリング）」 as not allowed; 規則第44条 allow-list (updated 2025-05-01) | https://www.pref.aomori.lg.jp/soshiki/nourin/sshinko/suisan_yugyo_umituri.html |
| J6 | Aomori: spearguns banned | V | 青森県漁業調整規則 (R2 規則第59号) 第44条: 「やす（発射装置を有するものを除く。）」 | https://www.pref.aomori.lg.jp/soshiki/nourin/sshinko/files/tyouseikisoku.pdf |
| J7 | Aomori: diving apparatus (aqualung) banned | V | 第44条: 「徒手採捕（潜水器により行うものを除く。）」 | same |
| J8 | Aomori: chum banned in some areas | V | 「一部海域ではまき餌釣りが禁止されています」 | pref. page above |
| J9 | Aomori: light fishing banned in inland waters (new) | V | 第36条第2項第6号 「光力を利用してする漁法」 | rule PDF |
| J10 | Fukuoka: trolling banned | V | 規則第43条: 「遊漁者はトローリング（曳き縄）はできません。」 (page dated 2025-04-01) | https://www.pref.fukuoka.lg.jp/contents/yugyo-rule.html |
| J11 | Fukuoka: spearguns banned | V | 第34条: 「水中鉄砲（発射装置を有する漁具）…禁止」 | same |
| J12 | Fukuoka: light-using nets excluded | V | たも網・又手網 「照明を利用するものを除く」 | same |
| J13 | Round 1 UI action: "warn on light used" in Fukuoka | **W** | Q&A Q6: rod anglers may use lights up to 10 kW (第43条第1項第1号). Lights are banned only in the 有明海 (Ariake Sea). **Correction:** warn only in the Ariake geofence. | https://www.pref.fukuoka.lg.jp/contents/yugyo-qanda.html |
| J14 | Fukuoka inland: rod, landing net and hand only; ticket on rivers with fishery rights | V | 第34条: 「漁業権がある河川においては遊漁券が必要です」 | yugyo-rule page |
| J15 | Octopus protected or area-limited | V (Fukuoka only) | Q2: octopus may be taken only in some 関門 areas. Other prefectures: U | Q&A page |
| J16 | Kagawa: trolling banned | V | 「ひき釣りは禁止されている」 (published 2020-12-10) | https://www.pref.kagawa.lg.jp/suisan/yugyo/rule/yuuryou.html |
| J17 | Kagawa: chum from a boat and madako (octopus) from a boat excluded | V | 「船を使ったまき餌釣りとまだこ釣りを除く」 | same |
| J18 | Kagawa: light fishing banned | V | 「火光を利用してする漁法は禁止されています」 | same |
| J19 | Kagawa: ayu closed 1 Jan–31 May (new) | V | 「あゆ1月1日～5月31日」 | same |
| J20 | Aichi: trolling needs committee approval, outer Atsumi only | V | 「ひき縄釣を行うには、愛知海区漁業調整委員会の承認が必要」 (2023-09-01) | https://www.pref.aichi.jp/soshiki/suisan/0000003320.html |
| J21 | Aichi: spearguns banned | V | 「水中銃（発射装置を有する刺突具類…）」 listed as banned | same |
| J22 | Abalone, sea cucumber and glass eel banned for non-fishers | V | 漁業法 第132条 「何人も、特定水産動植物…を採捕してはならない」. Species named on the Fukuoka, Kagawa and Aichi pages | e-Gov API, 昭和24年法律第267号 |
| J23 | Black bass / bluegill: live transport banned (IAS Act) | V | Tottori: 「生きたまま持ち帰ることも禁止」 (特定外来生物法) | https://www.pref.tottori.lg.jp/305482.htm |
| J24 | Shiga (Lake Biwa): release of bass/bluegill banned | V | 「ブルーギルやブラックバスは『リリース禁止』です」. **Note:** the source is the Lake Biwa leisure ordinance (条例), not the 漁業調整規則 | https://www.pref.shiga.lg.jp/dk00/2908.html |
| J25 | Tottori: release banned | V | 委員会指示, in force since 2007-11-01, with no end date since 2012: 「再放流…禁止」 | Tottori page |
| J26 | Spearfishing hidden nationally (round 1) | **W** → U | Verified only in Aomori, Fukuoka and Aichi. The Kagawa page is silent on spearguns, and Fukuoka allows hand spears (やす, Q&A). **Correction:** JP base = warn only; hide spearguns (band, pneumatic, roller) only in JP-02, JP-23 and JP-40. A hand spear stays allowed. | — |
| (J27) | Kagawa, Fukuoka, Aichi: scuba ban | U | not on those pages | — |

Note on the round-1 file: its Fukuoka "chum ban" and "trolling warn" were filed under the wrong prefecture rows. In Fukuoka and Kagawa trolling is a ban (hide), not a warn.

**Techniques and card order (JP).** Sources: Shimano beginner list (https://fish.shimano.com/ja-JP/content/beginners/fishingstyle) and FishingJapan via Excite (https://www.excite.co.jp/news/article/FishingJapan_009468/).
- Both sources put shore bait fishing first. Shimano's order is ちょい投げ, サビキ, ウキ, 胴突, カゴ, 泳がせ, 穴釣り, ヤエン, then lure styles (area trout, light game, eging, rockfish, LSJ, bass, jigging).
- The JP default type is therefore **Shore**, and its first card is Pole & float (sabiki / float).
- **Missing in round 1:** カゴ釣り (float + chum basket from shore) is a top-5 shore method. Added as the preset `jp-kago` = `Με πλωτήρα` + `r-bishi` + chum.
- ちょい投げ is a light 投げ釣り. It is labelled on `Surf casting` and is not a new value.
- Placement fixes:
  - Komase/bishi, fukase, herabuna, area trout and wakasagi are **presets**, not techniques (DECISIONS 3).
  - Ayu tomozuri goes to `t.ayu` on the River "drift" card.
  - Tenkara goes to `t.tenkara` on the River "fly" card.
- Round 1's `Σαλαγκιά` for タコエギ is **not a confirmed synonym** (a different lure). The value is kept on the boat Octopus card, but there is no ja label. Dinos to confirm.
- Ice (wakasagi) was added to the JP type order, per review-fisher.

## 2. Australia
| # | Claim | St | Reference · quote | URL |
|---|---|---|---|---|
| A1 | NSW: 4 lines, ≤3 hooks or gangs each, gang ≤5 | V | FM (General) Reg 2019 cl 43(1): "more than 4 hand held lines" prohibited | https://www.legislation.nsw.gov.au/regulations/2019-407.pdf |
| A2 | NSW: one hand-held jig line with 6 hook-lures | V | cl 43(2): "not more than 6 single hooks", lure on each, jigged | same |
| A3 | NSW: drift lines banned | V | cl 44(2). **Scope:** cl 44(3) defines a drift line as a float-borne line that is not held or secured. It is **not** "drift fishing" and not `t.chum_drift` (a held floatline). Rule attached to longline gear only | same |
| A4 | NSW: snorkel only; scuba only for scallops and urchins | V | cl 51(1)–(2) "while using any apparatus capable of supplying air…" | same + guide Oct 2025 |
| A5 | NSW: lobsters by hand only | V | DPI: "Bare/gloved hand only to take lobsters" | https://www.dpi.nsw.gov.au/fishing/recreational/resources/spearfishing |
| A6 | NSW: inland waters closed to spearfishing | V | cl 52(1)(a) "use a spear gun in inland waters" prohibited | Reg PDF |
| A7 | NSW: spear guns with lights banned (new) | V | cl 52(1) | Reg PDF |
| A8 | NSW: inland 2 lines / 2 hooks (new) | V | cl 43(4) "more than 2 hand held lines" | Reg PDF |
| A9 | NSW: groper may not be speared (new) | V | "Spear/speargun to take blue, brown or red groper" prohibited | DPI page |
| A10 | NSW: fishing fee required | V | Guide Oct 2025: "NSW Recreational Fishing Fee" | https://dpird-web.matrix.squiz.cloud/__data/assets/pdf_file/0008/711890/18842-NSW-Rec-Fishing-Guide-DL-Saltwater-20250813v1.pdf |
| A11 | NSW: bass / estuary perch zero bag 1 May–31 Aug | V | "Zero bag limit in rivers and estuaries from 1 May to 31 August" | guide |
| A12 | NSW: drone / balloon legality | U | not found | — |
| A13 | NSW: pipi / beach-worm rules | U | not checked | — |
| A14 | NSW: rock-platform lifejacket | U | not checked | — |
| A15 | QLD: drones may deploy gear | V | "You can use a drone to deploy fishing gear." (page updated 11 Dec 2026) | https://www.qld.gov.au/recreation/activities/boating-fishing/rec-fishing/rules/equipment |
| A16 | QLD: tidal waters, no breathing apparatus except snorkel | V | "underwater breathing apparatus (other than a snorkel)" prohibited | same |
| A17 | QLD fresh water: no spears or spear guns | V | "a spear or spear gun (including a bow…)" can't use | same |
| A18 | QLD fresh water: no cast nets or crab pots | U | not on the page as read | — |
| A19 | QLD: 3 lines / 6 hooks | U | the section is collapsed on qld.gov.au and the Fisheries Declaration 2019 could not be searched. Shipped as warn, `verified:false` | — |
| A20 | QLD: barramundi closed 1 Nov–31 Jan (east), 7 Oct–31 Jan (Gulf) | V | QLD tidal closed seasons (updated 10 Dec 2026) | https://www.dpi.qld.gov.au/services/fisheries/closures/tidal-seasons |
| A21 | QLD: snapper and pearl perch closed 15 Jul–15 Aug | V | same | same |
| A22 | QLD: Spanish mackerel closures 2026 (8–29 Oct, 6–27 Nov N of 22°S; 1–21 Feb and 1–21 Mar S) | V | same. **Added 2027:** 26 Oct–16 Nov and 25 Nov–16 Dec | same |
| A23 | QLD: coral reef fin fish 2026 (8–12 Oct, 6–10 Nov) | V | same. **Added 2027:** 26–30 Oct and 25–29 Nov | same |
| A24 | QLD: Australian bass 1 Jun–31 Aug | V | "all Queensland tidal waters" | same |
| A25 | QLD: black jewfish 1 Nov–31 Jan | V | east coast | same |
| A26 | **WA: boat demersal closure "until Spring 2027"** | **W (partly)** | **Correction:** the Prohibition on Fishing for Demersal Scalefish Order 2025 (FRMA s 43; GG No. 150, 15 Dec 2025) has applied **from 16 Dec 2025**. Cl 4(1): "must not engage in recreational fishing for demersal scalefish in the West Coast Region". Exceptions: shore line fishing; shore spearfishing (not dhufish); charter tours **outside the Metro area**. Boat spearfishing is also banned. **The order has no expiry.** "Spring 2027" is DPIRD policy only, so the rule uses `reviewBy 2027-09-01` and no `expires` | https://www.wa.gov.au/system/files/2025-12/prohibition_on_fishing_for_demersal_scalefish_order_2025.pdf · FAQ https://www.dpird.wa.gov.au/siteassets/documents/fisheries/demersal/faqs-demersal-management-changes-dec-2025.pdf |
| A27 | WA: species covered | V | DPIRD closure species list (dhufish, pink snapper, baldchin, Serranidae, Lethrinidae, Lutjanidae, Berycidae, Centrolophidae, etc.) | https://web-prd.dpird.wa.gov.au/environment-and-sustainability/sustainable-fisheries/demersal-scalefish-resources/demersal-closure-species/ |
| A28 | WA: Cockburn and Warnbro pink snapper closure until 1 Feb 2027, shore included (new) | V | announcement of 1 Dec 2026 | https://www.wa.gov.au/government/announcements/reminder-demersal-fishing-closures-remain-protect-stocks |
| A29 | WA shore: max 2 lines, attended | V | "Shore-based fishers may use a maximum of 2 fishing lines." | https://www.designsystem.dpird.wa.gov.au/siteassets/documents/fisheries/recreational/guides-and-infographics/recreational-fishing-guide.pdf (June 2026 Ed. 2) |
| A30 | WA: 1 bait or lure per line for West Coast demersals (3 elsewhere) | V | same guide | same |
| A31 | WA: bait jigs with more than 3 hooks illegal | V | "bait jigs with more than 3 hooks is illegal" | same |
| A32 | WA: set lines banned | V | not allowed to "use set-lines" | same |
| A33 | WA: release weight | V | "boat fishing for demersal species **anywhere in WA**" (round 1 implied only some areas) | same |
| A34 | WA: RFBL for powered boats | V | line fishing, spearfishing etc. from a powered boat | same |
| A35 | WA: berley with mammal or bird material banned | V | "berley containing any blood, flesh, offal or skin from a mammal" | same |
| A36 | WA: inland waters closed to spearfishing | V | "all inland waters … are closed to spearfishing" | same |
| A37 | WA: scuba spearfishing banned only in some marine parks | V | "in some marine parks, including the Ningaloo … and Shark Bay". No statewide ban | same |
| A38 | WA: barramundi spearing in oceanic waters only | V | "spearfish for barramundi in oceanic waters only" | https://dpird.wa.gov.au/individuals/recreational-fishing/recreational-fishing-rules |
| A39 | VIC: 4 lines; 2 hooks or 1 bait jig per line | V | "maximum of 4 lines per person"; "no more than 2 hooks or 1 bait jig" (21 May 2026) | https://vfa.vic.gov.au/recreational-fishing/recreational-fishing-guide/marine-fishing-equipment/using-equipment-in-marine-waters |
| A40 | VIC: bait jig ≤6 unbaited lures, hooks <2 cm | V | quoted on the page. The "≤3 m" length was not found: U | same |
| A41 | VIC: spear guns banned within 30 m of jetties and mouths, and in MNPs | V | same | same |
| A42 | VIC: lines in sight and within 50 m (new) | V | same | same |
| A43 | VIC: scuba spearfishing | U | not found | — |
| A44 | SA: 2 rods or 2 handlines; 3 hooks or a gang of 5 (new) | V | "up to 2 rods or 2 handlines, or one of each" | https://pir.sa.gov.au/fishing-and-aquaculture/recreational-fishing/rules/gear-bait-and-berley/permitted-gear-combinations |
| A45 | SA: no spear while using scuba or hookah (new) | V | "not allowed to carry or use any form of fish spear" | https://pir.sa.gov.au/fishing/fishing_gear/permitted_devices/devices/fish_spear_or_hand_spear |
| A46 | SA: no spear in fresh rivers or within 100 m of jetties (new) | V | same | same |
| A47 | TAS: rod and line, up to 5 hooks per line (new) | V | "any number of lines, with up to 5 hooks per line" | https://fishing.tas.gov.au/recreational-fishing/rules/gear/scalefish-and-bait-fishing-gear |
| A48 | TAS: set line ≤15 hooks, licence, ≤4 per boat, not at night (new) | V | "Set lines cannot be set at night." | same |
| A49 | TAS: bream and boarfish may not be speared (new) | V | "any scalefish except bream and boarfish" | same |
| A50 | Round 1: legal-text citation for the NSW rules | — | Round 1 cited only the guide. The regulation (as made, 2019) and the Oct 2025 guide agree. The in-force consolidated HTML was unreachable | — |

**Techniques and card order (AU).** Sources: the NSW DPI guide (Oct 2025), which names drift lines, jigging lines and gangs; the WA guide (June 2026), which names bait jigs and berley; review-fisher; and the FRDC National Recreational Fishing Survey (it has no method split).
- I agree with review-fisher, not round 1. Bait comes first (Bottom/surf, then the chum/floater card); soft plastics come second.
- Round 1's "Kayak" type and "Drone longline" card are dropped: kayak is a platform row and drone is `deploy`, per DECISIONS 3/4.
- LBG is now a preset (`Ζωντανό δόλωμα` + deploy balloon), not a technique.
- `pred` (Natives: barra, cod, bass) is used on lake and river, labelled per pack.
- Only one independent non-government method source was read, so AU order is **partly corroborated**.

## 3. New Zealand
| # | Claim | St | Reference · quote | URL |
|---|---|---|---|---|
| N1 | Set line ≤25 hooks | V | Fisheries (Amateur Fishing) Regs 2013 (as at 5 Apr 2026) reg 42(2): "more than 25 hooks attached" | https://www.legislation.govt.nz/secondary-legislation/pco-drafted/2013/482/en/latest/ |
| N2 | 1 set line per person | V | reg 42(4) | same |
| N3 | ≤2 per vessel | V | reg 42(3) | same |
| N4 | Kontiki counts as a set line | V | MPI: set lines include "drop lines, long lines, and Kontikis". **Note:** the regs do not use the word kontiki. Reg 42 applies to any line that is not a rod-and-reel or hand line (42(5)) | https://www.mpi.govt.nz/fishing-aquaculture/recreational-fishing/fishing-rules-for-gear-methods-and-species/rules-for-fishing-gear-methods-and-measuring/ |
| N5 | Float marked with name; ≥1 surface float on lines set from a vessel | V | MPI page + reg 42(1A) | both |
| N6 | No set lines in marine reserves | V | MPI page | MPI |
| N7 | **Drone / kite deployment** | U | The words "drone", "kite", "aircraft" and "remote" do not appear in the regs text read (to reg 77) or on the MPI page. No explicit ban was found and no explicit permission either. Shipped as `info` (`verified:false`), and set-line limits still apply | — |
| N8 | Rock lobster may not be speared | V | reg 29(2) "use a spear to take rock lobsters" | regs |
| N9 | Salmon and trout may not be speared | V | MPI page | MPI |
| N10 | Rubber and pneumatic guns allowed | V | MPI page | MPI |
| N11 | No breathing apparatus while taking pāua | V | reg 48(1)(a) | regs |
| N12 | Blanket scuba spearfishing ban for finfish | U (none found) | no rule shipped | — |
| N13 | Set net ≤60 m, unbaited, 1 per person | V | MPI page | MPI |
| N14 | Taupō licence | V | "fish … without a Taupō fishing licence" | https://www.doc.govt.nz/parks-and-recreation/places-to-go/central-north-island/places/taupo-trout-fishery/other-pages/rules-and-regulation---what-you-need-to-know/ |
| N15 | Taupō: most rivers fly only | V | "restricted to fly fishing only" | same |
| N16 | Taupō: no bait | V | "The use of baits is not permitted" | same |
| N17 | Taupō: ≤3 flies or lures; 14 mm gap | V | same | same |
| N18 | Taupō: 05:00–24:00 only | V | same | same |
| N19 | Taupō: 35 cm minimum; bag 8 | V | same | same |
| N20 | Taupō: no trolling within 200 m of mouth posts | V | "must not troll **or jig** within 200 m" (jig added) | same |
| N21 | Taupō: one rod at a time (new) | V | "only fish with one rod at any time" | same |
| N22 | Rest of NZ freshwater: Fish & Game licence | U | not read | — |
Instruments: Taupō Fishery Regulations 2004 and Anglers Notice for Taupō District 2026 No. 2, as linked from the DOC page.

**Techniques and card order (NZ).** Sources: Te Ara (teara.govt.nz) lists trolling, surfcasting, flounder spearing and fly. fishingreminder.com says kontiki is "quite popular". Order: Boat (bait/softbait) → Shore surfcasting with the kontiki preset.
- Kontiki, drone and kite longlines are **presets** on `Παραγάδι` + gear longline + `deploy`. They are not techniques.
- Harling is a preset: `Τρόλινγκ` + fly.

## 4. South Africa (ZA)
| # | Claim | St | Reference · quote | URL |
|---|---|---|---|---|
| Z1 | Angling ≤10 hooks per line | V | GNR 1111 (2 Sep 1998) reg 1 "angling": "no more than ten hooks… per line" | https://faolex.fao.org/docs/pdf/saf77701.pdf |
| Z2 | No breathing apparatus other than a snorkel | V | reg 22(4): "any artificial respiratory equipment other than a snorkel". **Correction:** this applies to **all** recreational permit holders, not only spearfishers | same |
| Z3 | No spearfishing in estuaries | V | reg 22(14); also reg 23(g) (tidal rivers and lagoons) | same |
| Z4 | Angling permit holders may not use club, spear or speargun | V | reg 22(12) | same |
| Z5 | Shad closed 1 Oct–30 Nov | V | DFFE statement of 12 Sep 2025 | https://www.gov.za/news/media-statements/forestry-fisheries-and-environment-clarifies-seasonal-closure-shad-south |
| Z6 | Recreational permit required | U | implied by reg 22, but the Act s 13 was not read | — |
| Z7 | Shad 30 cm, 4 per day | U | ORI summary only | https://www.oritag.org.za/Content/UserContent/documents/Linefishing-regs-for-the-smart-phone-interactive.pdf |
| Z8 | Galjoen 35 cm, 2 per day, closed 15 Oct–end Feb | U | ORI only | same |
| Z9 | Dusky kob 60 cm, 1 per day | **W** (incomplete) | ORI: that limit is for **shore and estuary east of Cape Agulhas** only. Boat limits are 50 cm / 5 (40 cm in KZN) | same |
| Z10 | White steenbras 60 cm, 1 per day | U | ORI | same |
| Z11 | Prohibited species list | U | ORI. Hammerhead is "not legally gazetted" | same |
| Z12 | Overall bag 10 fish per day | U | ORI | same |
| Z13 | Skipper permit endorsement; chokka and bait limits | U | not checked | — |

**Techniques and card order (ZA).** Sources: Ski-Boat magazine (issuu, 2024–25 issues) and SA Angler publications. The ski-boat and rock-and-surf focus is confirmed by titles only, not by method counts, so the order is **partly corroborated**. Shore (rock & surf) comes first.

## 5. South Korea (KR)
| # | Claim | St | Note |
|---|---|---|---|
| K1 | Non-fishers may use only listed gear, one of each kind (since Dec 2023) | U | Read from the **nepla.ai mirror** of 수산자원관리법 시행령 제7조의2 (시행 2026-07-01). law.go.kr returned no article text. Current 시행규칙 version: 2025-12-30 |
| K2 | **Fishing lights, powered gear and diving aids banned for anglers** | **W (scope)** | The same mirror text says 외줄낚시 (rod and hand line) follows the 낚시 관리 및 육성법 standards (제2항제2호). The 집어등 ban is in the non-fisher gathering conditions. Do not apply it to angling. Diving gear: only the listed items (mask, snorkel, suit, fins) |
| K3 | Applies to licensed charter boats (낚시어선) | U | — |
| K4 | Webfoot octopus (주꾸미) closed season | U | easylaw.go.kr points to 시행령 별표 1/2, which could not be read |
The KR pack ships `noRulesBanner:true`; its two warns are `verified:false`.

## 6. Southeast Asia (TH, PH, ID)
| S1 | No recreational rules verified | U | The packs carry no rules and use `noRulesBanner:true`. Cards are minimal: boat popping/jigging/trolling; TH lake is pond fishing (bottom) and snakehead topwater |

---
## Name and label checks (synonyms only)
- Accepted labels:
  - `b-sardine` → Pilchard (*Sardinops*, the same fish).
  - `b-horsemack` → Yakka / jack mackerel / maasbanker (*Trachurus*).
  - `b-chub` → Slimy / blue mackerel (*Scomber*).
  - `b-worm` (B tab) → aoisome / 청갯지렁이 (ragworm group).
  - `Tai Rubber` → slider / kabura (NZ).
  - `t.chum_drift` → floatlining / stray-lining.
  - `Τσαπαρί` → sabiki / bait jig.
  - `Surf casting` → 投げ釣り / rock & surf angling.
- Rejected as labels:
  - `Σαλαγκιά` ≠ タコエギ / 주꾸미 에기 (a different lure). No label; the value is kept.
  - "kakari" (context-dependent). No label.
- `pred` card label (AU): "Natives (barra, cod, bass)". The label key is the card id.

## NEW KEYS REQUESTED
No new technique, bait, rig or lure ids were needed. Every id is from app-current or the §2.4 canonical list (validate.py shows 0 unknown).

Rule `when` keys and geofences the engine must support (not in §1.3's list):
- **when-keys:**
  - `gear` with spear gear values `band`, `pneumatic`, `roller` (review-ux spear Gear row).
  - `scuba`, `light`, `chum`, `deploy` (§2.4 new fields).
  - `time` as `{from,to}` clock range (Taupō 00:00–05:00).
  - `bait:"*"` = any bait (Taupō).
  - `platform:"boat"` on spear (WA).
- **geo ids:**
  - JP: jp-ariake-sea, jp-lake-biwa.
  - QLD: qld-east-coast, qld-gulf, qld-north-22S, qld-south-22S.
  - WA: wa-west-coast-region, wa-metro-area (charter exception), wa-cockburn-warnbro, wa-ningaloo-mp, wa-sharkbay-mp.
  - VIC: vic-jetty-30m, vic-rivermouth-30m, vic-marine-np.
  - SA: sa-jetty-100m.
  - NZ: nz-taupo-district, nz-taupo-stream-mouth-200m.
  - ZA: za-estuary.
- **Preset fields used:** `set.{tech,rig,bait,lure,chum,deploy,gear}`.

## Three most important corrections to round 1
1. **WA demersal:** the legal basis is the Prohibition Order 2025, in force since 16 Dec 2025. It covers **all** recreational demersal fishing in the West Coast Region (boat line **and** boat spear), except shore fishing and charters outside the Metro area. It has **no expiry date**: "Spring 2027" is policy, so the rule needs `reviewBy`, not `expires`.
2. **JP:**
   - Spearfishing is not banned nationally. Spearguns are hidden only in Aomori, Fukuoka and Aichi, and a hand spear stays allowed.
   - Trolling is a **ban** (hide) in Aomori, Fukuoka and Kagawa, not a warn.
   - Fukuoka allows lights of up to 10 kW for rod anglers (except the Ariake Sea), so round 1's light warning there was wrong.
3. **Scope errors:**
   - NSW "drift line" means an unattended float-borne line. It is not drift fishing.
   - ZA snorkel-only applies to all recreational permit holders.
   - KR's light, powered-gear and diving bans are non-fisher gathering rules (angling follows the 낚시관리법).
   - The NZ kontiki/drone status rests on the MPI page only. The regulations are silent on drones.
