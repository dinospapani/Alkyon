# Verify: EASTERN MEDITERRANEAN (CY, GR, TR, IL, LB, EG), round 2, checked 2026-12-15

Verifier: independent, did not write east-med.md. Status: **VERIFIED** = official text (or an official mirror) read today, **WRONG** = official text says otherwise, **UNVERIFIED** = official text not read today.
Access notes: `gov.cy` (DFMR), `resmigazete.gov.tr`, `tarimorman.gov.tr`, `e-nomothesia.gr` and `psarema.net` could not be reached from here today. CY licence/reservoir terms 2026 therefore stay UNVERIFIED (the app's laws-local.js copy says it was checked 11/11/2026; I could not re-read it). TR text was read via the Lexpera mirror of the Resmî Gazete, the same route review-data used.

**Totals: 45 VERIFIED · 3 WRONG · 23 UNVERIFIED.**

## Top corrections to round 1 / review-data
1. **GR eel: WRONG.** Round 1 said the 2026 eel measures cover commercial fishing only and gave "no rec eel rule". The official notice says recreational eel fishing is banned **all year**, nationwide (ΥΑ 643/39462/2013). EU Reg. 2026/266 Art. 4(6) also says "Recreational fisheries of European eel at all life stages shall be prohibited" (Med GSA 1–27, brackish and fresh waters, 2026).
2. **CY shore traps: WRONG in the review-data §1.4 example** (`cy-shore-hookline` hides `trap`). ΚΔΠ 416/2019 Reg. 19A allows up to 4 fish traps without a boat, with a Director's permit. Only longline and net are hidden on shore; traps get a warning.
3. **GR "παρακόλα ≠ πρακαρόλα": WRONG.** The Coast Guard's inspection guidance lists the gear as **μπρακαρόλα**, an unlimited hook gear. That is the app's `Πρακαρόλα` (spelling variant). It is the same gear, so the round-1 "don't map" note is wrong.
4. Also: **TR has two amendments since 2024.** In 2025, spearfishing needs an Amatör Balıkçı Belgesi from 1/1/2026 (news reports, RG not read). Tebliğ **2026/26** (RG 16/09/2026) changed the text further; its content was not read. So round 1's "no licence prompt" is likely outdated for spear. The pack ships both as info with verified:false.
5. Also: **GR octopus.** The FAQ's "750 g" is a **minimum weight**: PD 144/1986 Art. 1 (originally 500 g, read on FAOLEX) was raised to 750 g by PD 62/2024 (ΦΕΚ Α 176/2024; only a secondary reproduction was read). It ships as a warn with verified:false.
6. Name trap: **κοκκινοφτέρα = rudd (Scardinius erythrophthalmus), not roach.** The app's EN text in the CY reservoir block says "roach", and the CYFAA reproduction of the DFMR conditions says "Common Rudd". Fix the EN label in laws-local.js.

## A. Legal claims

### Cyprus (CY)
| # | Claim | Status | Reference · quote (≤15 words) | URL | In force? |
|---|---|---|---|---|---|
| C1 | Gear/method not provided for is banned, except hook and line from shore | VERIFIED | Fisheries Regs 1990 as amended by ΚΔΠ 416/2019, Reg. 17(4) (OCR text; paraphrase: gear not described in regs/licence terms banned, except shore rod-and-line) | https://www.cylaw.org/KDP/data/2019_1_416.pdf | yes (ΚΔΠ 256/2024 and 139/2026 do not touch it) |
| C1b | Shore: also hide traps (review-data §1.4) | **WRONG** | Reg. 19A: up to 4 traps on the seabed without a vessel, with a written permit | same | yes. Fix: warn, not hide |
| C2 | Boat: no nets or surface longline; ≤2 bottom longlines × 200 hooks; ≤4 traps; electric reels ≤800 W | UNVERIFIED | DFMR licence terms 2026 v3.0 (gov.cy not reachable) | https://www.gov.cy/moa-dfmr/documents/ | terms expire 31/12/2026 |
| C3 | Bottom longline only 12:00 Tue/Fri/Sat/holiday eve → 12:00 next day; Jul–Aug free | UNVERIFIED | same | same | 2026 only |
| C4 | Octopus jig / octopus on board: daytime, Mon/Wed/Sat/Sun/holidays; Jul–Aug free | UNVERIFIED | same | same | 2026 only |
| C5 | No lights for any fishing | UNVERIFIED (general) | same; only the spear+light part is in the Regs (C6) | same | — |
| C6 | Spear: no night, no breathing apparatus, no light; licence; age >15 | VERIFIED | Reg. 17(1)–(3); 17(2): spearfishing banned sunset–sunrise, with breathing apparatus, with light sources | cylaw 2019_1_416 | yes |
| C6b | Spear buoy colour, 300 m visibility, 50 m distance | UNVERIFIED | licence terms 2026 | gov.cy | — |
| C7 | Bluefin, swordfish, all sharks/rays: no fishing or keeping | UNVERIFIED | licence terms 2026 §8 | gov.cy | — |
| C8 | Reservoirs: bank only, 1 rod 1 hook (treble = 1), 1 h before sunrise to 1 h after sunset, no boats/lights/remote devices | UNVERIFIED | DFMR reservoir terms 2026 not reachable. The CYFAA reproduction agrees: "only one rod and line", "more than one hook" banned | https://cyprusfaa.com/conditions2023 (association, not official) | — |
| C8b | Reservoir bag: 5 trout ≥20 cm, 2 pikeperch, 1 sturgeon, max 5 total | UNVERIFIED, **conflict** | CYFAA page says 2 per species bass/carp/zander, 10 total, 30 cm sizes. The two copies disagree, so re-check against the DFMR PDF | same | — |
| C9 | Reservoir release: carp, bass, eel, rudd; pike not returned | UNVERIFIED | CYFAA agrees ("Carp, Bass, or Common Rudd … released alive") | same | — |
| C10 | CY uses the EU RecFishing app from 10/01/2026 | VERIFIED | EC Q&A lists Cyprus among 13 Member States | https://oceans-and-fisheries.ec.europa.eu/news/questions-and-answers-recfishing-2026-01-12_en | yes |
| C11 | North Cyprus: RoC rules do not apply | UNVERIFIED (not a law claim; geofence decision) | — | — | — |
| C12 | Reservoirs: live bait banned | UNVERIFIED | Not mentioned in any text read; ships as a warn | — | — |
| C13 | Boat 10 kg, or 5 kg + 1 fish, or 3 albacore + 5 kg; spear 5 kg + 1 fish | VERIFIED | Reg. 17B(1)(ε) | cylaw 2019_1_416 | yes (the Director may change albacore/Lagocephalus limits) |
| C14 | No sale; upper tail lobe cut; only gutting/scaling on board | VERIFIED | Reg. 17B(1)(α)–(γ) | same | yes |
| C15 | Shore: hide Χταποδόσχοινο (round 1 "VERIFIED via app") | UNVERIFIED | Interpretation of Reg. 17(4) (is the octopus line a hand line or a set line?) | same | ships as hide + verified:false, so the engine shows a warn |
| C16 | (added) ΚΔΠ 139/2026: turtle beaches, sea caves, no harassing/feeding protected species | UNVERIFIED (FAOLEX abstract only) | Gazette III no. 6009/2026 | https://leap.unep.org/en/countries/cy/national-legislation/fisheries-amendment-regulations-no-139-2026 | no form change |

### Greece (GR)
| # | Claim | Status | Reference · quote | URL | In force? |
|---|---|---|---|---|---|
| G1 | Longline ≤150 hooks/angler, ≤300/boat | VERIFIED | PD 373/1985 Art. 2(1)(β): "δεν επιτρέπεται να υπερβαίνει τα 150 για κάθε ερασιτέχνη ψαρά" | https://alieia.hcg.gr/NOMOTHESIA/PD373-85_enop.pdf | yes (consolidated) |
| G2 | No longline from shore | VERIFIED | HCG FAQ: "not allowed to use longlines from the shore" | https://alieia.hcg.gr/faq/faq_eng.php | yes |
| G3 | No longline or nets in May | VERIFIED | Art. 2(1)(β) | PD pdf | yes |
| G4 | Nets banned for recreational fishers | VERIFIED | Art. 2(1)(α) marked as not applying under Reg. 1967/2006 Art. 17 | PD pdf | yes (EU-MED rule) |
| G5 | Pots ≤2, mesh >40 mm | VERIFIED | Art. 2(1)(γ) | PD pdf | yes |
| G6 | Cast net 1/angler (+ mesh >30 mm, Ø <10 m, not within 500 m of river mouths or 200 m of farm inlets) | VERIFIED | Art. 2(1)(δ): "Επιτρέπεται ένας για κάθε ερασιτέχνη ψαρά" | PD pdf | yes |
| G7 | "Παρακόλα" in the list ≠ app `Πρακαρόλα` | **WRONG** | HCG inspection guidance lists καθετή, συρτή, πεταχτάρι, τσαπαρί, **μπρακαρόλα**, καλαμίδι, πετονιά, σαλαγγιά | https://alieia.hcg.gr/INSPECTIONS/ (ΦΥΛΛΟ ΑΣΤΥΝΟΜΙΚΟΥ ΕΛΕΓΧΟΥ ΕΡΑΣΙΤΕΧΝΙΚΗΣ ΑΛΙΕΙΑΣ.pdf) | same gear: add "μπρακαρόλα" as a search alias |
| G8 | No lights, except a lamp ≤500 candles for sea spear fishing (hand spear) | VERIFIED | Art. 1(3): "Απαγορεύεται η ερασιτεχνική αλιεία με την βοήθεια φωτεινών πηγών" | PD pdf | yes |
| G9 | Remote-controlled hook carriers (drones, bait boats) banned | VERIFIED | FAQ ("throw longline hooks by remote control") | FAQ | yes |
| G10 | Electric reel allowed on vertical line | VERIFIED | FAQ "until reform"; HCG guidance "ηλεκτροκίνητη καθετή" | FAQ | yes, provisional |
| G11 | 5 kg/24 h (10 kg with longline), single fish exempt, 1 grouper | VERIFIED | Art. 2(2)(α)-(β) (PD 86/1998) | PD pdf | yes |
| G12 | Spear: not in May, no night, ≥16 y, 200 m, no air supply, no underwater light, no fish <150 g, buoy within 50 m | VERIFIED | Art. 3 | PD pdf | yes |
| G13 | Inland: bank only, hook gear, no longline, 2 kg or 3 fish / 24 h | VERIFIED | Art. 4 (4(1) as replaced by PD 99/2003, in the consolidated text) | PD pdf | yes |
| G14 | Epirus inland closures (trout 1/11–15/2; others May; Pigon Aoou 15/5–30/6) | UNVERIFIED for 2026 | Notices read are for 2022 and 2023-24 only; no legal basis cited | https://php.gov.gr/apagorefsi-alieias-pestrofas-2 | expired; needs yearly data. Not in the pack |
| G15 | Eel: 2026 closures commercial only, no rec rule | **WRONG** | "Απαγορεύεται πλήρως η ερασιτεχνική αλιεία ευρωπαϊκού χελιού καθ΄ όλο το έτος" (ΥΑ 643/39462/2013, cited in decision 135983/2026, ΦΕΚ Β 3509/2026) | https://www.pamth.gov.gr/wp-content/uploads/2026/06/2026.06.23_00-ΔΕΛΤΙΟ-ΤΥΠΟΥ-ΑΠΑΓΟΡΕΥΣΗ-ΑΛΙΕΙΑΣ-ΕΥΡΩΠΑΙΚΟΥ-ΧΕΛΙΟΥ.pdf | yes |
| G16 | Bluefin/swordfish: licensed professionals only; release | VERIFIED | FAQ: "Fishing for large pelagic fish is allowed only by professional fishing vessels" | FAQ | yes |
| G17 | No licence today; re-introduction announced | UNVERIFIED | 2024 news only (dnews.gr 08/05/2024: draft). No legal act found | — | — |
| G18 | GR uses a national reporting system, not the EU app | VERIFIED | EC Q&A | EC URL above | yes |
| G19 | Octopus 750 g | UNVERIFIED (meaning now clear) | PD 144/1986 Art. 1 (500 g) read on FAOLEX; raised to 750 g by PD 62/2024 (secondary reproduction only) | https://faolex.fao.org/docs/pdf/gre23609.pdf | ships as warn |
| G20 | (added) Sea urchins: 20/angler, 30/boat/day; only Jan–Mar, Jul, Aug, Dec, daytime | VERIFIED | Art. 2(2)(γ) (PD 65/2014); months from the HCG guidance | PD pdf + HCG guidance | yes |
| G21 | (added) Bait collection (sand worms, limpets, hermit crabs): ≤30/day (60 from a boat), daylight, size/season limits | VERIFIED (HCG guidance; PD 109/2002 text not read) | HCG inspection guidance | HCG pdf | yes; info only, not in the pack |
| G22 | (added) Shore octopus line (`Χταποδόσχοινο`) | UNVERIFIED | May count as a longline (banned from shore): interpretation | — | ships as warn |

### Turkey (TR): Tebliğ 6/2 No. 2024/21, RG 11.08.2024/32629, valid 1/9/2024–31/8/2028 (Art. 1, 22)
URL for all rows: https://www.lexpera.com.tr/resmi-gazete/metin/6-2-numarali-amator-amacli-su-urunleri-avciliginin-duzenlenmesi-hakkinda-teblig-no-2024-21-32629 (official RG text via mirror; resmigazete.gov.tr not reachable). Consolidated version last changed 16.09.2026 (2026/26, content not read).
| # | Claim | Status | Ref · quote |
|---|---|---|---|
| T1 | Sea: banned çırpma, bırakma, parakete, pinter, sepet; cast net allowed | VERIFIED | Art. 16(2)(a): "çırpma/çarpma, bırakma olta, parakete, pinter ve sepet gibi tuzaklar hariç" |
| T2 | ≤4 lines × 6 hooks; 1 çapari ≤15; lure = 1 hook | VERIFIED | Art. 16(3); Art. 3(2)(ş) "Her bir yapay yem, üzerindeki iğne sayısına bakılmaksızın" |
| T3 | 5 kg weight rule; count species max 3 fish | VERIFIED (species table Çizelge not read: UNVERIFIED) | Art. 15(4)-(5) |
| T4 | Fishing lights banned; ≤50 W safety lighting OK | VERIFIED | Art. 8(8) |
| T5 | Spear: day only, no breathing aid except snorkel, buoy | VERIFIED. **Citation fix:** the rule is in Art. 16(4), not Art. 17 (Art. 17 = location bans) | Art. 16(4) "şamandıra kullanması zorunludur" |
| T6 | 1 Apr–15 Nov, no fishing in buoyed swim zones within 200 m | VERIFIED | Art. 16(5) |
| T7 | Sale / live transport / release elsewhere banned | VERIFIED | Art. 8(1) |
| T8 | Foreign tourists: tourism permit or avlanma fişi | VERIFIED | Art. 5(2) |
| T9 | Inland: live fish bait banned | VERIFIED | Art. 7(2) "yem amaçlı canlı balık kullanımı yasaktır" |
| T10 | Inland banned gear (çırpma, bırakma, multi-hook küspe, parakete, spears, traps, nets) | VERIFIED | Art. 13(2) |
| T11 | Inland ≤4 lines × 3 hooks; trout 2 × 2; stream trout: no natural bait | VERIFIED | Art. 13(4)-(5) "Akarsularda her türlü doğal yem kullanılarak alabalık avcılığı yasaktır" |
| T11b | Lake trout: no larvae / no live or dead fish bait | UNVERIFIED | Art. 13(5) refers to a list that was not quoted |
| T12 | Inland mixed max 10 fish | VERIFIED | Art. 11(5) |
| T12b | Inland boats >7.5 m banned; 300 m from drinking-water intakes | UNVERIFIED | not re-read |
| T13 | Amatör Balıkçı Belgesi optional | VERIFIED for 2024 text (Art. 4(1) "alınması … zorunlu değildir") |
| T13b | Spearfishing needs the Belge from 1/1/2026 (2025 amendment) | UNVERIFIED | news (turkiyegazetesi, ekonomim 16/04/2025); RG not reachable |
| T14 | Amended by 2025/12 | UNVERIFIED (number not confirmed); a **further amendment 2026/26** (RG 16/09/2026) exists, content unknown | https://www.bloomberght.com/resmi-gazete-de-bugun-16092026-3788330 |
| T15 | Cast net closed height ≤3 m, mesh ≥28 mm | VERIFIED | Art. 16(2)(c) |

### Israel (IL)
Sources: INPA guide (June 2024) https://static.parks.org.il/wp-content/uploads/2018/10/INFO-GUIDE-FISHING-ISRAEL.pdf ; Fisheries Regulations 1937, English 2020 update on gov.il https://www.gov.il/BlobFolder/legalinfo/fishing_regulations_2025/en/fish_Israel%20Fishing%20Regulation%20-%202020%20update.pdf (official translation, not the Hebrew original).
| # | Claim | Status | Ref |
|---|---|---|---|
| I1 | Licence for rod from vessel, shore rod with drone/kite/balloon/electric aid, speargun (Med only), cast net | VERIFIED | INPA guide |
| I2 | 4–12 rods: vessel licence; >12 banned | VERIFIED | INPA guide; Reg. 2a(9) (≤3 rods exempt) |
| I3 | Air supply banned; anchor (snagging) hooks banned | VERIFIED | Reg. 4(a)(7), 4(a)(15). "Explosives" not checked; Reg. 4(a)(9) bans firearms |
| I4 | 5 kg or two large fish; lionfish exempt | VERIFIED | INPA guide |
| I5 | Sharks/rays protected; goldblotch grouper since 2021 (+ slipper lobster) | VERIFIED | INPA guide |
| I6 | Med closure ≤90 days within 1 Mar–1 Jul; shore rod exempt | VERIFIED | Reg. 8a(a),(g) + guide |
| I7 | Speargun banned in Kinneret and Eilat; Eilat vessel only >300 m; Kinneret boat ≤3 rods | VERIFIED | Reg. 4(a)(6); guide |

### Lebanon (LB), Egypt (EG)
| # | Claim | Status | Ref |
|---|---|---|---|
| L1 | Spear: annual licence, gun only if authorised, no night, no lobsters/sponges, no solo/compressor | UNVERIFIED (FAOLEX abstract, not the text) | Resolution 126/1 of 2001 — https://leap.unep.org/en/countries/lb/national-legislation/resolution-no-1261-2001-regulating-diving-sport |
| E1 | Law 146/2021 + PM Decision 706/2023 rules apply to recreational fishers | UNVERIFIED (abstract has no recreational content) | https://leap.unep.org/en/countries/eg/national-legislation/prime-ministers-decision-no-706-2023-issuing-executive |
| E2 | Red Sea seasonal closures apply to anglers | UNVERIFIED | press only |

### Added EU items (hand-off to the EU-MED agent, not written into CY/GR except GR eel)
| Claim | Status | Ref · quote | URL | In force |
|---|---|---|---|---|
| Recreational eel fishing prohibited (Med GSA 1–27 + brackish + fresh) | VERIFIED | Reg. (EU) 2026/266 Art. 4(6) "Recreational fisheries of European eel at all life stages shall be prohibited" | https://eur-lex.europa.eu/eli/reg/2026/266/2026-01-30/eng/pdf | 1/1–31/12/2026 only (Art. 26) → `expires` |
| Recreational dolphinfish: only 15 Aug–31 Dec, 10 kg or 5 fish/person/day (whole Med) | VERIFIED | Art. 6(5) | same | 2026 only |
| (FYI) Blackspot seabream rec ban is Alboran only (GSA 1–3), not EastMed | VERIFIED | Art. 19(5) | same | 2026 |

## B. Techniques and card order (≥2 local sources)
| Country | Sources used | Result |
|---|---|---|
| GR | (1) PD 373/1985 Art. 2(1)(ε) + HCG guidance (official gear names: καθετή, συρτή, πεταχτάρι, τσαπαρί, μπρακαρόλα, καλαμίδι, πετονιά, σαλαγγιά, παραγάδι, κοφινέλλα/κιούρτοι, πεζόβολος, καμάκι); (2) Boat & Fishing magazine menu (boatfishing.gr): shore = ΑΠΙΚΟ, MATCH FISHING, CASTING, SPINNING, SHORE JIGGING, EGING, ΓΛΥΚΑ ΝΕΡΑ; boat = BOAT SPINNING, SLOW PITCH JIGGING, JIGGING-INCHIKU, KAYAK, ΖΟΚΑ-ΤΕΝΥΑ, ΚΑΘΕΤΗ-ΤΣΑΠΑΡΙ, ΚΑΛΑΜΑΡΙΑ-ΘΡΑΨΑΛΑ, ΠΑΡΑΓΑΔΙ, ΠΑΡΑΔΟΣΙΑΚΗ ΣΥΡΤΗ, ΣΥΡΤΗ ΑΦΡΟΥ-BIGGAME, ΣΥΡΤΗ ΦΥΛΑΚΑΣ; ΨΑΡΟΤΟΥΦΕΚΟ | All pack techniques confirmed as real GR methods. Card order follows DECISIONS #10 (binding). Confirmed: kayak = platform flag; τσαπαρί sits with καθετή (boat). B&F groups big game with surface trolling, so `t.biggame` stays in More for GR. psarema.net was unreachable. |
| CY | (1) DFMR terms (via the app copy): σαγλαντζιά (χταποδιέρα), παραγάδι βυθού, ψαροπαγίδες; (2) Cyprus Fishing Magazine sections: Heavy spinning, Eging, Micro shore jigging, Tenya, Θράψαλα, live bait (σαμάρι) | Techniques confirmed. Order follows DECISIONS #10 (Octopus above Casting). Tenya is present in CY but kept in More (6-chip limit). |
| TR | (1) Tebliğ 2024/21 (çapari defined in Art. 3(2)(d); parakete, sepet, serpme); (2) Gökçeada paper (dergipark 2021): çapari, kalamar maketi, "hırsız iğneli" el oltası; (3) Ankara Univ. course: zoka, sırtı, kaşık olta; (4) onedio: spin (at/çek), surf casting (uzak atış), LRF, şamandıralı, dip oltası | Çapari first on shore and boat: consistent. **Octopus card dropped for TR** (no TR source). Shore order apiko(çapari/float) → cast → surf, per the fisher review. |
| IL | none read beyond round 1 | Card order UNVERIFIED; minimal lists |
| LB, EG | none | UNVERIFIED; minimal |

Placement fixes applied: `Ζωντανό δόλωμα` removed from the shore apiko card (Live bait tab instead); `Καμάκι χεριού` not used as a shore technique (`t.handspear` belongs to Spear, kept in More for GR); `Fly fishing`/fly styles used only on lake/river.

## C. Local names (labels are synonyms only)
| Label | Verdict |
|---|---|
| CY `Σαλαγκιά` → "Σαγλαντζιά" | OK (DFMR wording "σαγλαντζιά (χταποδιέρα)"; already a TCAN alias) |
| CY/GR `Βυθού` → "Καθετή (βυθού)" | OK (review-data §1.4) |
| GR "μπρακαρόλα" = `Πρακαρόλα` | Same gear: add as a search alias, no label change |
| TR `Τσαπαρί` = çapari | OK (Tebliğ Art. 3(2)(d): multi-hook rig with feathers/synthetic material) |
| TR `r-thieves` = **"hırsız iğne"** | OK, literal synonym ("thief hook", dergipark). Round 1's "lüfer aparatı" (a ready-made lüfer rig) is **not** a synonym, so it was dropped |
| TR "sırtı" for `Συρτή …` | **Not used.** Ankara Univ.: sırtı is a plug/spoon **lure** that is trolled or cast. Round 1's "sırtı = Συρτή (same)" is not confirmed |
| TR "zoka" | Ankara Univ.: a lead fish-shaped jig, used with or without bait. Put on lure `jig` ("zoka / jig"). **Never** on `r-zoka` / `Ζόκα` (they overlap but are not the same thing) |
| TR `spoon` = kaşık; `Spinning` = spin / at-çek; `Surf casting` = uzak atış; `Light / ultralight` = LRF; `Με πλωτήρα` = şamandıralı olta; `Καλαμαριέρα` = kalamar oltası | OK (sources above) |
| TR `Παραγάδι` = parakete, `Ζεμπίλι / παγίδα` = sepet | OK (Tebliğ) |
| TR baits: sardalya, hamsi, istavrit (Trachurus), kalamar, karides, midye, zargana, izmarit (Spicara), kolyoz, ekmek/hamur, mısır | OK (plain translations, same species/genus) |
| TR `b-worm` "Kore kurdu", `b-bloodworm` "mamun/kum kurdu" | Not confirmed → not labelled |
| CY κοκκινοφτέρα | = rudd (Scardinius), **not roach** (fix EN in laws-local.js) |
| GR/CY "Λαυράκι" in dams | = black bass (Micropterus); keep separate from sea bass (round 1 correct) |

## NEW KEYS REQUESTED
| Key | el / en | Why |
|---|---|---|
| gear `castnet` | Πεζόβολος / Cast net | Legal and regulated in GR (1/angler, Art. 2(1)(δ)), TR (Art. 16(2)(c)), IL (licence). Gear, not technique |
| when-key `weightKg` {lt,gt} | — | GR spear fish <150 g (Art. 3); GR octopus <750 g |
| when-key `light` (bool) | — | Already a planned new field; used by GR/CY/TR light rules |
| when-key `scuba` (bool) | — | Spear field from review-ux; used by TR/IL |
| when-key `weekday` {not:[…]} + `date.notIn` | — | CY longline/octopus day windows |
| when-key `sunMarginMin` | — | CY reservoirs 1 h before sunrise / after sunset |
| when-key `tab` ["bait","live"] | — | TR stream trout: whole Bait/Live tabs |
| when-key `rig` {not:"sabiki"} / `lure:null` | — | Hook-count validators must skip sabiki (TR 15) and factory lures (CY) |
| gear `speargun` (in `when.gear`) | — | TR inland spear ban |
| geo ids `cy-north`, `il-med`, `il-kinneret`, `il-eilat` | — | Polygons for match/rules |

## Hand-off notes
- EU-MED agent: add `eu-med-eel` (Art. 4(6), expires 2026-12-31) and `eu-med-dolphinfish` (Art. 6(5)). GR keeps `gr-eel` because the national ban is permanent; dedupe in the engine by species.
- CY: re-read the DFMR 2026 licence and reservoir PDFs on gov.cy (blocked here). Until then the 11 CY terms rules ship as `verified:false`, so they show as warn/info only. The 2027 terms are due about 30/12/2026, so every terms rule has `expires: 2026-12-31`.
- TR: read Tebliğ 2026/26 (RG 16/09/2026) and the 2025 amendment, then update T13b/T14.

## Addendum 15/12/2026 (Claude, via the user's Chrome)
- CY reservoir terms 2026 read on gov.cy (official PDF): 1h before sunrise–1h after sunset; one rod, one hook (treble = one; lures with more hooks allowed for predators); shore only; no remote-controlled devices, no floating means; Achna closed 1/1–30/6; closed: Argaka, Mavrokolympos, Lympia, Xyliatos, Kalopanagiotis, Palaichori; Achna & Polemidia: all fish released alive; bag: 2 pikeperch, 5 trout, 1 sturgeon, total ≤5 (wording ambiguous); trout ≥20 cm, sturgeon ≥70 cm; carp, black bass, eel, rudd must be released; pike must not be returned. **Live bait is not banned** in the terms → cy-dam-livebait removed. All reservoir rules now verified.
- CY sea terms: gov.cy has "Όροι Έκδοσης Ερασιτεχνικής Άδειας Αλιείας 2026 v3.0 (30/12/2025)" — same version the app's laws-local.js uses. Term 2 confirms: any method not in the law/terms is banned, except hook and line from shore (Reg. 17A).
