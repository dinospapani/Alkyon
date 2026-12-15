# Verify: Northern & Central Europe (round 2, 15/12/2026)

Verifier: independent, round 2. Input: north-europe.md (round 1), review-data.md, review-fisher.md, review-ux.md, app-current.md, DECISIONS.md.
All "checked" dates = 2026-12-15. Quotes are ≤15 words, from the official page as read today.

**Access limits today (read this first)**
- Direct downloads (curl) to gov.uk, fisheriesireland.ie and irishstatutebook.ie were refused by this session's network policy. I read pages through the fetch tool instead.
- EUR-Lex was rate-limited twice. Then the fetch tool hit its **weekly quota** partway through the run, so I could not open any page after that. Not read today, and so UNVERIFIED: **CH (fedlex), PL (isap/sejm), AT federal page, Baltic EUR-Lex text, IE S.I. 230/2006, NO fiskeravgift, the rest of SE FIFS 2004:36.** These items are not WRONG; they were simply not re-read. Re-run them after the quota resets (17/12).
- Technique checks: once the fetch quota ran out, I could confirm technique names only from **search-result titles and domains** (local federation, magazine and shop sites). I could not open those pages. This is marked "titles only" below.

**Counts (legal claims):** VERIFIED 54 · WRONG 4 · UNVERIFIED 34 (incl. 10 new claims added by me).

---

## 1. Legal claims

Status key: V = VERIFIED (official text read today), W = WRONG (official text says otherwise), U = UNVERIFIED.

### GB (split into GB parent + GB-ENG, GB-WLS, GB-SCT, GB-NIR)
| # | Claim (round 1) | St | Reference · quote | URL | In force |
|---|---|---|---|---|---|
| 1 | Coarse fish (and eels) close season on rivers E&W 15 Mar–15 Jun | V | gov.uk rod rules: "cannot fish for coarse fish and eels on rivers from the 15 March to 15 June" | https://www.gov.uk/freshwater-rod-fishing-rules/when-and-where-you-can-fish | yes (page 09/2026) |
| 2 | Rod licence: salmon, trout, freshwater fish, smelt, eel; England (not Tweed), Wales, Border Esk; <13 none; 13–16 free junior | V | "Children under 13 do not need a licence." | https://www.gov.uk/fishing-licences/when-you-need-licence | yes |
| 3 | England: salmon before 16 June must be released; fly/lure only | V | EA: "Mandatory catch and release of salmon … fly or lure only before 16 June"; confirmed Dec 2018, in force 1/1/2019 | https://consult.environment-agency.gov.uk/fisheries/proposed-national-salmon-byelaws ; https://www.gov.uk/freshwater-rod-fishing-rules/tackle-you-can-use | yes (no expiry stated) |
| 4 | Live bait fish only in the water it came from; crayfish never as bait | V | "use another fish … as bait unless … on the same waters"; "use crayfish as bait" (banned) | gov.uk tackle page above | yes |
| 5a | Eels must be returned | V | "Any eels you catch (except conger eels) must be released alive." | https://www.gov.uk/freshwater-rod-fishing-rules/fish-size-and-catch-limits | yes |
| 5b | Shad must be returned | U | not on the gov.uk pages read | — | — |
| 6 | Max 1 rod for salmon/trout on rivers, 4 overall | U | gov.uk only says the number "depends on the water"; national byelaw text not opened | gov.uk tackle page | — |
| 7 | Sea bass 2026: C&R only 1 Feb–31 Mar; 3/day; min 42 cm | V | "limited to catch-and-release … during 1 February to 31 March"; "three fish per day" | https://www.gov.uk/government/publications/bass-industry-guidance-2026/bass-fishing-guidance-2025 | 2026 only (updated 27/02/2026) → `expires` 2026-12-31 |
| 8 | Salmon/trout close seasons are regional | V | EA national page lists 6 regional byelaw sets | https://www.gov.uk/government/publications/environment-agency-rod-fishing-byelaws-full-national-byelaws-for-england | yes |
| 9 | Scotland: no rod licence; salmon conservation grades | V | "Scotland does not have fishing licences for recreational fishing." "Poor" status = "mandatory catch-and-release (all methods)"; no salmon rod fishing on Sundays | https://www.gov.scot/policies/salmon-and-recreational-fisheries/recreational-fishing/ ; …/conservation/ | yes (2026 gradings) |
| 10 | NI: DAERA / Loughs Agency licence | V | "no need to have a rod licence for sea angling, except … salmon or sea trout" | https://www.nidirect.gov.uk/articles/angling-rod-licences-explained | yes |
| 11 | Spearfishing legal at sea, no licence | U | no official text found; MMO bass guidance does not mention spearfishing | — | — |
| N1 | (new) **Wales: all salmon must be returned, all rivers, all year; sea trout >60 cm returned; barbless; no worm for salmon** | V | "On all rivers, all salmon must be returned with minimum injury"; "Worm fishing for salmon is prohibited at all times." | https://naturalresources.wales/guidance-and-advice/business-sectors/fisheries/angling-byelaws/minimum-fish-size-and-catch-limits/?lang=en ; …/using-lures-and-baits/ | yes |
| N2 | (new) England rivers: 1 pike/day ≤65 cm, 2 grayling 30–38 cm, 15 small fish ≤20 cm | V | gov.uk catch limits page | gov.uk limits page | yes |

### IE
| # | Claim | St | Reference · quote | URL | In force |
|---|---|---|---|---|---|
| 12 | Live fish as bait prohibited (fresh water) | V | IFI: "the use of live bait when angling is prohibited"; statutory basis "Prohibition on the Use of Live Fish as Bait in Fresh Water Bye-law No. 592, 1977" (listed in S.I. 587/2008) | https://www.fisheriesireland.ie/news/media-releases/angling-regulations-reminder-ahead-of-summer-season ; https://faolex.fao.org/docs/pdf/ire89007.pdf | yes (release 2022) |
| 13 | Pike: 1/day; >50 cm may not be killed | V | "bag limit of one pike"; "prohibits the killing of any pike … longer than 50 centimetres" | IFI release | yes. **Bye-laws 806 and 809 under review** (consultation Sep–Nov 2025, no new bye-law yet) → reviewBy |
| 14 | Coarse: 4/day; >25 cm not killed; max 2 rods; no transfer of live roach | V | "illegal to fish in Ireland with more than two rods" | IFI release | yes |
| 15 | Bass: closed 15 May–15 Jun; max 2 per 24 h | V | S.I. 368/2007 Art. 5: "commencing on 15 May to 15 June"; Art. 4: "more than 2 bass" | https://www.irishstatutebook.ie/eli/2007/si/368 | yes |
| 16 | Bass min 40 cm | U | S.I. 230/2006 page failed to load | — | — |
| 17 | Salmon/sea trout licence and tags; C&R rivers | U | not read | — | — |

### NO
| # | Claim | St | Reference · quote | URL | In force |
|---|---|---|---|---|---|
| 18 | Tourist export 18 kg, max twice a year, only via registered tourist business | V | "Utførselskvoten er på 18 kg fisk." | https://www.regjeringen.no/no/tema/mat-fiske-og-landbruk/fiskeri-og-havbruk/1/fiskeri/turistfiske/id2601773/ | page last updated 2022 → reviewBy |
| 19 | Tourists: hand-held tackle only | V | "tourist fishers are only allowed to use handheld fishing tackle" | https://fiskeridir.no/English/Fishing-in-Norway/Minimum-sizes | yes |
| 20 | Halibut: banned all year S of Stad 62°N; N closed 20 Dec–20 Apr; min 84 cm; release >2 m (1.6 m headless) | V | "Sør for Stad (62°N) er kveita forbode å fiske heile året." | https://www.fiskeridir.no/fritidsfiske/kveite-for-fritidsfiskarar | yes (Høstingsforskrifta 2021-12-23-3910; page 09/2026) |
| 21 | Line ≤100 hooks/person; nets ≤210 m | V | "kun bruke 100 krokar (anglar) per person" | same | yes |
| 22 | Protected: spiny dogfish, porbeagle, basking shark, eel | V (incomplete) | Fully protected list also has **silky shark, blue ling, egg-bearing lobster, cod in Oslofjord** | https://www.fiskeridir.no/fritidsfiske/freda-og-delvis-freda-artar | yes (page 11/2026) |
| 23 | Oslofjord cod banned all year | V | "forbode å fiske torsk heile året" | same | yes |
| 24 | 14 Skagerrak spawning areas closed 1 Jan–30 Apr | V (wording fix) | **All** fishing is banned there ("forbod mot alt fiske"), not just cod; underwater hunting is allowed | same | yes |
| 25 | Redfish N of Stad: "no fishing 1 Jun–31 Aug except jigging" | **W** | Official: banned all year **except** jig/hand-line (jukse) **from 1 Jun to 31 Aug**. "forbode å fiske uer, med unntak av fiske med jukse frå og med 1. juni" | same | yes |
| 26 | Min sizes in reg. 2021-12-23-3910 ch. 10 | V (pointer) | fiskeridir links Lovdata ch. 10 | fiskeridir EN page | yes |
| 27 | Fiskeravgift for salmonids 18+ | U | not re-read | — | — |
| 28a | Anadromous salmonids: new 2026 regulation | V | FOR-2026-05-18-859 § 4: "kun tillatt å bruke stang og håndsnøre"; § 5 bait = worm, spoon, spinner, wobbler, fly (+ other organic bait at sea) | https://www.statsforvalteren.no/contentassets/3c41e79e65bf476f848a939282444765/for-2026-05-18-859-forskrift-om-utoving-av-fiske-etter-anadrome-laksefisk.pdf | yes (2026) |
| 28b | 100 m river-mouth closed zone | U | not in FOR-2026-05-18-859 as read (§ 13 has 100 m from fixed gear only) | — | — |
| N3 | (new) Oslofjord: salmon and sea trout rod/hand-line fishing banned all year in 3 zero-fishing zones from 1/1/2026 | V | "Fra 1. januar 2026 er det ikke lenger tillatt å fiske etter laks og sjøørret" | https://www.miljodirektoratet.no/aktuelt/fagmeldinger/2026/januar-2026/forbud-mot-fiske-etter-laks-og-sjoorret-i-oslofjorden/ | yes |
| 29 | Live fish as bait in fresh water banned | V | Statsforvalteren 2025: "forbudt og straffbart å: Bruke levende fisk som agn" (statute § not named). Draft innlandsfiskeforskrift § 16 would ban all fish bait except dead fish from the same watercourse (not adopted) | https://www.statsforvalteren.no/contentassets/73222a9967e64228be74848e67c1d375/stop-spredning-av-fremmed-arter-2025.pdf ; https://hoering.miljodirektoratet.no/Hoering/LastNedVedlegg/31929 | yes |
| 30 | Spear allowed at sea; not salmonids | V | UV hunting is allowed even in spawning areas (fiskeridir); salmonids: rod and hand line only (§ 4 above) | fiskeridir freda page; FOR-2026-05-18-859 | yes |

### SE
| # | Claim | St | Reference · quote | URL | In force |
|---|---|---|---|---|---|
| 31 | Hand gear (≤10 hooks) free on coast; non-residents hand gear only | V | "spö, pilk … utrustade med lina och högst tio krokar"; "Andra utländska medborgare får enbart fiska med handredskap." | https://www.lansstyrelsen.se/halland/djur/fiske/fiskeregler-i-havet-i-halland.html ; VG 2026 PDF | yes |
| 32 | Salmon/sea trout coast closed 1 Oct–31 Mar; min 45; 2/day (Skagerrak/Kattegat) | V | FIFS 2004:36 3 kap. 18 §: "Två fiskar av den sammanlagda fångsten av lax och öring" | https://www.havochvatten.se/download/18.4cae583b19e9848661670440/1784123969462/HVMFS-FIFS%202004-36%20keu%20260701.pdf ; VG 2026 | yes (consolidated 1/7/2026) |
| 33 | Cod west coast closed 1 Jan–31 Mar inside trawl limit; min 30 cm | V | "fiske efter torsk, bleka och kolja förbjudet innanför trålgränsen" | https://www.lansstyrelsen.se/download/18.531e1a571a0865dff191113a/1789111606066/Fiskeregler%20i%20havet%20Lst%20VG%202026.pdf | yes (Sept 2026) |
| 34 | Baltic SD 22–32 cod ban; salmon 1 fin-clipped/day | U | EUR-Lex not readable. Mirror (Reg. 2026/2707, for **2027**, Art. 9–10): "Recreational fisheries of salmon are prohibited in subdivisions 22 to 31", one clipped salmon/day only under derogation. Council draft 14179/25 (2026) Art. 11: salmon ban SD 22–31 with seasonal windows, **no** clipped-salmon bag. So round 1's "salmon 1 fin-clipped/day" is at best incomplete | https://lawplayer.com/eu/act/32026R2707 ; https://data.consilium.europa.eu/doc/document/ST-14179-2025-INIT/en/pdf | check EUR-Lex in Jan 2027 |
| 35 | Eel protected | V | FIFS 2004:37 1 kap. 8 §; VG 2026 lists ål as protected | https://www.havochvatten.se/download/18.4cae583b19e984866166e392/1781258119883/HVMFS-FIFS-2004-37-keu-260612.pdf | yes |
| 36 | VG: firearms incl. harpoon guns banned | V (VG only) | "skjutvapen (gäller även harpungevär)" | VG 2026 PDF | yes |
| 37 | Free rod fishing on 5 big lakes | U | not read | — | — |
| 38 | Live bait "shown in SE" (round 1 summary) | **W** | VG 2026: "Det är enligt djurskyddslagen förbjudet att använda levande fisk som agn." Applies nationally (Djurskyddslagen 2018:1192, Jordbruksverket interpretation) | VG 2026 PDF | yes |
| N4 | (new) Vänern: salmon/trout with intact adipose fin must be released; max 3/day | V | FIFS 2004:37 2 kap. 17 §, 23 § | FIFS 2004:37 keu 260612 | yes |

### FI
| # | Claim | St | Reference · quote | URL | In force |
|---|---|---|---|---|---|
| 39 | Fee for lure fishing, ages 18–69; exempt if 65+ by 31/12/2023 | V | "required if you are 18–69 years of age and will be fishing with lures" | https://www.eraluvat.fi/en/fishing | yes (2026). HE 280/2026 (from 1/1/2027) changes commercial use and sales only |
| 40 | Angling, ice fishing, herring rod = free public right | V | Fishing Act § 7(1): "Jokaisella on oikeus veloituksetta onkia ja pilkkiä" | https://faolex.fao.org/docs/pdf/fin169562.pdf | yes |
| 41 | Rapids need owner permit | V | eraluvat; § 7(3) excludes "rapids and currents in waters containing migratory fish" | eraluvat; FAOLEX | yes |
| 42 | Wild trout protected (sea; inland S of 64°N); clipped min 50 cm | V | "Completely protected in all sea areas"; clipped trout also protected 1.9.–30.11. in rivers | https://eraluvat.fi/en/fishing/fisheries-management/minimum-catch-sizes-and-protection-periods.html | yes |
| 43 | Zander 42; salmon 60 (50 N of 63°30'), 2/day; grayling; landlocked salmon | V | "anglers may catch 2 salmon/day/person" | same | yes |
| 44 | Baltic EU cod/salmon | U | see 34 | — | — |
| 45 | Spearfishing: "keep Spear, no specifics" | **W** | Fishing Act § 46(1)(6) bans "atrain, harppuuna tai niihin verrattava terä"; no diving exception found → hide Spear | FAOLEX fin169562 | yes |

### DK
| # | Claim | St | Reference · quote | URL | In force |
|---|---|---|---|---|---|
| 46 | Lystfisketegn 18 → pension age (214/150/46 kr), covers underwater fishing; fritidsfisketegn 347 kr | V | "Hvis du fisker med garn, ruser … skal du have et fritidsfisketegn" | https://www.borger.dk/kultur-og-fritid/ud-i-naturen/fisketegn | yes (2026) |
| 47 | Sea trout 40 cm; coloured fish protected 16 Nov–15 Jan; Wadden Sea 16 Sep–end Feb | V | "16. nov - 15. jan Overalt (i yngledragt)"; min size BEK 791/2018 bilag 1 | https://cdn2.gopublic.dk/fvstfisk/Media/638618188005114033/Fredning_og_mindstemaal_i_saltvand_2024.pdf ; https://www.retsinformation.dk/eli/lta/2018/791/pdf | list "gældende fra 01.01.2024"; **no 2026 edition found**; Bornholm period unclear in the layout |
| 48 | Salmon 60 cm; 1 fin-clipped/day | V | "Højst én fedtfinneklippet (udsat) laks pr. dag" | same | as 47 |
| 49a | Bass min 42 cm | V | BEK 791/2018 bilag 1 | retsinformation 2018/791 | yes |
| 49b | Bass C&R zone ICES 4b, 2 fish in Jan / Apr–Dec | U | 2024 values only; yearly EU rule | 2024 list | outdated |
| 50 | Saltwater eel banned 1/1/2024–31/3/2025, then gear/season rules | **W** | BEK 486/2025 § 6: "Rekreativt fiskeri af ål … i saltvand er ikke tilladt." No end date | https://www.retsinformation.dk/eli/lta/2025/486/pdf | yes (from 1/7/2025) |
| 51 | Western Baltic SD 22–24 cod banned | V (2024) | "Forbud mod torskefiskeri i hele 2024"; 2026/2027 see 34 | 2024 list | 2024 text |
| 52 | Spearfishing: salt water only, single point, no scuba, sunrise–sunset, eel not hunted, 300 m from gear, licence | V | "UV-jagt må kun udøves i saltvand."; "Ål må ikke jages" | https://www.fiskepleje.dk/-/media/sites/fiskepleje/kyst/fiskeriregulering/uv-jagt.pdf | folder dated Jan 2023 |
| 53 | River-mouth zones (fredningsbælter) | U | not read | — | — |
| N5 | (new) Pike may not be landed; perch 24–30 cm, 3/day in listed S. Zealand/Møn/Lolland-Falster waters | V | BEK 1673/2025 § 3, §§ 5–7 (from 1/1/2026) | https://www.retsinformation.dk/api/pdf/253718 | yes |
| N6 | (new) Fresh water: salmon & sea trout closed 16 Nov–end Feb, min 40 cm | V | BEK 1198/2021 § 2, § 3 | https://www.retsinformation.dk/api/pdf/223310 | yes |

### DE (+ DE-BY, DE-NW, DE-BB)
| # | Claim | St | Reference · quote | URL | In force |
|---|---|---|---|---|---|
| 54 | BY: live baitfish, lights, harpoons/spears, drones banned; ≤2 rods, ≤6 hook points | V | § 15(1) Nr. 3 "das Fischen mit dem lebenden Köderfisch"; Nr. 1 "Harpunen, Speeren, Pfeilen, Drohnen" | https://www.gesetze-bayern.de/Content/Document/BayAVFiG-15 | yes (text from 01/06/2025) |
| 55a | Other Länder: live baitfish banned (NRW) | V | LFischVO NRW § 6(2): "Lebende Köderfische dürfen nicht … zum Fang von Fischen verwendet werden." | https://recht.nrw.de/lrgv/rechtsverordnung/03072026-landesfischereiverordnung-lfischvo/ | yes (03/07/2026) |
| 55b | (Brandenburg) live fish bait banned; exceptions possible | V | BbgFischO § 6(1) "Es ist verboten, lebende Fische … " (authority may allow) | https://bravors.brandenburg.de/de/verordnungen-213998 | yes (as amended 2009) |
| N7 | (new) BB: harpoons banned; max 2 rods, 1 when spinning/fly | V | § 4(1) Nr. 3; § 7(3) | same | yes |
| 55c | Other Länder (NI, SH, BW, MV, …) | U | not read (MV flyer by an association says it is also banned; not official) | — | — |
| 56 | SH coast: spears banned; sea trout coloured 1 Oct–31 Dec, min 40 cm | U | KüFVO 2018 § 9, Anlage 1 Nr. 4 read, but **expired 31/12/2023**; successor not read | https://faolex.fao.org/docs/pdf/ger108420.pdf | expired |
| 57 | Baltic cod ban | U | see 34 | — | — |
| 58 | C&R "grey zone" (TierSchG §17) | U | DAFV paper, not law | — | — |
| 59 | Fischereischein / Urlauberfischereischein | U | not read | — | — |

### NL
| # | Claim | St | Reference · quote | URL | In force |
|---|---|---|---|---|---|
| 60 | Live vertebrates as bait banned | V | Besluit houders van dieren art. 1.18: "levende vissen, amfibieën, reptielen, vogels of zoogdieren als aas" (inland + coastal waters per Visserijwet art. 1(4)(c,d)) | https://zoek.officielebekendmakingen.nl/stb-2014-210.html | yes |
| 61 | Closed seasons pike/zander/perch | U | federation table only, misaligned | — | — |
| 62 | Spring bait ban 1 Apr → last Sat of May; IJsselmeer 16 Mar–1 Jul; Zeeland exempt | V (end date U) | Reglement binnenvisserij art. 6: "verboden te vissen van 1 april tot en met 31 mei" (1997 text). "Last Saturday of May" comes from the 2026 federation guide citing Uitvoeringsregeling art. 61 (not read) | https://faolex.fao.org/docs/pdf/net17576.PDF | amended; shipped as **warn** |
| 63 | Take-home 15 fish, slots, eel/carp release | U | VISpas conditions (federation doc), not statute | Sportvisserij 2026 guide | — |
| 64 | VISpas 2 rods ≤3 hooks; night permit | U | same | — | — |
| 65 | Sea: no VISpas | U | guide says no rights-holder permission needed; no statute read | — | — |
| 66 | Spearfishing | U | not found | — | — |

### AT / CH
| # | Claim | St | Reference · quote | URL | In force |
|---|---|---|---|---|---|
| 67 | CH live baitfish ban (VBGF 5b / TSchV 23) | U | not re-read today (quota); round-2 data review says it is in TSchV Art. 23 | — | — |
| 68 | CH barbless default | U | not re-read | — | — |
| 69 | CH: angling with intent to release prohibited | U | not re-read | — | — |
| 70 | AT: law per state; Fischerkarte | U | not re-read | — | — |
| 71 | AT-5 Salzburg: live vertebrates, harpoons, stabbing, lights banned | V | "Verwendung lebender Wirbeltiere als Köder (außer mit Bewilligung der Landesregierung)" | https://www.oesterreich.gv.at/themen/reisen_und_freizeit/freizeit-in-der-natur/fischen/5/Seite.3170048.html | updated 23/04/2026 |
| 72 | AT-7 Tirol: harpoons, stabbing, lights banned | V | "Verwendung von Sprengstoffen, Schusswaffen, Harpunen …" | https://www.oesterreich.gv.at/themen/reisen_und_freizeit/freizeit-in-der-natur/fischen/7/Seite3170060.html | updated 24/03/2026 |
| 73 | CH spear in lakes | U | not found | — | — |

### PL (none re-read: the fetch quota ran out before PL)
| # | Claim | St |
|---|---|---|
| 74 | National closed seasons (Dz.U. 2023 poz. 1373) | U |
| 75 | Minimum sizes | U |
| 76 | 1 baited hook / ≤2 flies / 1 lure ≤3 hooks; ice ≤2; light banned; eel 2/day | U |
| 77 | Underwater fishing daytime only, buoy | U |
| 78 | Lublin 2026: trolling banned, slots, bags | U |
| 79 | Żywiec (live bait) allowed | U |
| 80 | Baltic (see 34) | U |
All PL rules ship as `warn` with `verified:false`.

---

## 2. review-data.md §3.2 items for this region: resolution
| §3.2 # | Item | Result |
|---|---|---|
| 1 | DE live baitfish (non-BY) | **Resolved per Land.** NRW (§ 6(2) LFischVO 2026) and BB (§ 6(1) BbgFischO) are VERIFIED, so DE-NW and DE-BB sub-packs hide it. The other Länder are not read, so DE default = warn. |
| 2 | NO live fish bait fresh | **VERIFIED** (Statsforvalteren 2025 official leaflet) → hide in lake/river/ice. |
| 3 | NL, CH, DE spear | NL/CH: still U → warn. DE: hide only in BY and BB (verified); elsewhere warn. Also FI: spear **hidden** (Fishing Act § 46). |
| 4 | DE-SH spear + sea trout | Still U: the 2018 KüFVO expired 31/12/2023 and its successor could not be read. Warn only, in DE. No DE-SH pack. |
| 7 | PL trolling | Still U (not re-read). Per-water warn, never national hide. |
| 10 | Passive gear hide GB/IE/DE/NL/AT/CH/PL | Not verified. Packs simply don't list net/trap in `gear.show`; one GB warn rule. NO and SE tourist hide is VERIFIED (hand gear only). |
| 11 | Baltic cod via lawplayer | Still U (EUR-Lex rate-limited). The mirror shows Reg. 2026/2707 is for **2027**. The 2026 Council draft shows a **salmon prohibition** SD 22–31 too. Shipped in `EU-BALTIC` as forceRelease/warn with `verified:false`, so the guard makes it a warn. |
| 12 | DK sea trout/bass/eel force-release | Sea trout/salmon colours: V (2024 list, still the newest found). Eel: **stronger than round 1**, permanent saltwater ban (BEK 486/2025). Bass C&R zone: U. |
| 13 | DE no "released" option | Not law. Keep the option; info rule asks for a reason. |
| 15 | CH live bait never on trolling | U. Not encoded. |

---

## 3. Techniques and card order (check with ≥2 local sources)
Status: **titles only** means search-result titles/domains from ≥2 independent local sites support the term (pages not opened, fetch quota). An agreement means I found no counter-evidence.

| Country | Term → stored value | Sources (titles) | Status |
|---|---|---|---|
| GB | Uptiding → `t.uptide` | seaangler.co.uk ("A beginners guide to uptide fishing"), planetseafishing.com ("Uptiding explained"), nesa.co.uk | titles only, agrees |
| GB | Trotting (stick float) → `t.trot` | anglingtimes.co.uk (several), anglingdirect.co.uk | titles only, agrees |
| GB | Flying collar → **preset** `Drifting` + `r-boom` + `soft` (not a technique; round 1 had it as a technique) | review-fisher/§2.2 | corrected |
| GB | Feathers → `Τσαπαρί` + lure `sabiki` (preset), **not** lure kind `feather` | — | trap kept |
| NO | Pilk/pirk → `Jigging`; makrellslo → `Τσαπαρί` | klikk.no (Villmarksliv) havfiske titles, dintur.no | titles only |
| SE | Pimpelfiske / balanspirk → ice `t.ice_bait` / `Jigging` | sportfiskarna.se, skelleftea.se ("Ice (jig) fishing"), vastsverige.com | titles only |
| FI | Pilkkiminen / tasapainopilkki / mormuska → ice | motonet.fi, prisma.fi, vapaa-ajankalastaja.fi (federation) | titles only |
| DK | Kystfiskeri efter havørred (spoon/fly) → shore `Spinning` / `Fly fishing` | netnatur.dk, fishingindenmark.info, nordicanglers.com | titles only |
| DE | Faulenzen / Gufieren → `t.softjig` | barsch-alarm.de ("Zander 3 Basis-Techniken der Gummi-Führung"), anglerboard.de, alleangeln.de | titles only |
| DE/AT | Sbirolino + Forellenteig → **preset** (`Με πλωτήρα` + `bomb` + `b-dough`) | anglerboard.de ("Forellenteich Montagen"), alleangeln.de forum (trout-lake section) | titles only |
| AT/CH/S-DE | Hegene (Felchen/Renken) → `t.hegene` + `r-hegene` | anglerboard.de tag "hegene", dewiki "Hegene", zobodat (Österreichs Fischerei) | titles only |
| NL | Verticalen (zander) → `t.softjig` on boat/lake vert | sportvisserijnederland.nl (several PDFs), nootica.com | titles only |
| PL | Jigowanie → `t.softjig`; mormyszka / balanser → ice | decathlon.pl guides, fishingworldguide.com/pl | titles only (weak: shops) |

**Card-order changes vs round 1**
- Ice jigging: one canonical value. Per review-data §2.2 it is `Jigging` under type `ice`. Round 1's "Pilk στον πάγο" was dropped. Mormyshka/pimpel = `t.ice_bait`, tip-up = `t.tipup` (SE/NO: dead bait only, by law).
- "Σιλικόνη κάθετα (shad)" → `t.softjig` everywhere. "Νεκρό ψάρι για αρπακτικά" → `t.deadbait`. Fly styles → `t.fly_*`. "Trotting" → `t.trot`. "Hegene" → `t.hegene`.
- New cards used: `pred` (DE, NL, PL, SE, GB/IE lake), `coarse` (GB, IE, DE river, NL, PL), `fly` (river first in GB/IE/NO/AT/CH), `ice` (NO, SE, FI, PL).
- Ice type only in **NO, SE, FI, PL**, seasonal: NO/SE/FI months 12–4, PL 12–3; SE/FI ice goes first in season. Hidden in GB, IE, DK, DE, NL, AT, CH.
- Spear type hidden only where verified: **FI** (national), plus DE-BY, DE-BB, AT-5 and AT-7 (via rules). Elsewhere it stays, with warn rules.
- Removed from techniques: Flying collar (preset), tip-up as a rig (it is Gear), pennell rig → `r-gang`, `b-troutdough` → `b-dough`, `b-smelt` dropped (= dead baitfish `b-sardine` in L).

## 4. Local names (labels): synonym check
Kept as labels (same thing): Jigging = pilk/pirk/Pilken/pilkerowanie (sea jig); Τσαπαρί = feathers/makrellslo/sillpaternoster/Heringsvorfach/śledziówka; Απίκο = pole/whip/Stippen/vaste stok/bat; Με πλωτήρα = dupp/mete/onginta/Posenangeln/dobberen/spławik; Surf casting = beachcasting/Brandungsangeln/strandvissen; Βυθού με δόλωμα = legering/Grundangeln; Drifting = drift fishing/Driftangeln/drivfiske (boat drift, same as ours); b-lug = lugworm/Wattwurm/sandorm/**pier (NL)**; b-bloodworm = ragworm/zager/Seeringelwurm/børsteorm/fjæremark; b-chiro = ochotka/muggenlarve/Zuckmückenlarve.

Not synonyms, so they were handled another way:
- **Hair rig → "Carp (boilies, hair rig)"**: acceptable, since the stored value is the carp/boilie method.
- **FI "pilkki"** means ice jigging, not sea pirk. The FI label on `Jigging` reads "jigaus / pilkki jäällä" so both uses are clear.
- **"Dapping" (IE)** is a live insect on a blow line, so it is a preset (`t.fly_dry` + `b-insect`), not a label.
- **"Bombarda + flue" (DK)** and **Sbirolino (DE/AT)** are presets (float + `bomb` + fly or dough).
- **UK coarse "bloodworm"** must map to `b-chiro`, never to `b-bloodworm`. The EN label of `b-bloodworm` is "Ragworm" in every pack of this region.
- **"Uer"** = redfish (*Sebastes*), not tusk.

## 5. NEW KEYS REQUESTED
No new technique, bait, rig or lure ids. I used only the canonical §2.4 list and existing values (validate.py reports 0 unknown ids).
Schema keys I used that §1.3 does not list (engine must support or ignore):
| key | where | why |
|---|---|---|
| `types.seasonal.ice {months, firstInSeason}` | NO, SE, FI, PL | Ice shown only in season; first in SE/FI winter (review-ux / DECISIONS 4) |
| `when.tab` ("bait", "lure") | GB-ENG, NO, FI | rule on the Bait/Lure tab as a whole (e.g. fly/lure only before 16 June) |
| `when.notBait` | NO | "only these baits allowed" (salmonid rivers) |
| `when.fate` | DE, CH | info shown when fate = released |
| `limit` fields `bag`, `size{min,max,maxKill}`, `lines{max}` | many | `maxKill` = IE pike/coarse "may not be killed above X" (keep allowed only below) |
| geo ids `ices-sd-22-32`, `ices-sd-22-31`, `no-oslofjord`, `no-oslofjord-zero-zones`, `no-skagerrak-cod-spawning`, `se-west-coast`, `se-vastra-gotaland`, `se-vanern`, `fi-sea-or-inland-south-64`, `dk-wadden-sea`, `dk-sydsjaelland-lolland-falster`, `dk-stream-mouths`, `de-sh-coast`, `lat<62`/`lat>=62` | packs | polygons for the geofence layer |
| pack `EU-BALTIC` | extended by SE, FI, DK, DE, PL | shared Baltic layer, its rules apply only inside its geo |

## 6. Packs written (21)
`packs/GB.json`, `GB-ENG`, `GB-WLS`, `GB-SCT`, `GB-NIR`, `IE`, `NO`, `SE`, `FI`, `DK`, `DE`, `DE-BY`, `DE-NW`, `DE-BB`, `NL`, `AT`, `AT-5`, `AT-7`, `CH`, `PL`, `EU-BALTIC`. Every file parses as JSON. validate.py over all 78 packs: 0 issues, 0 unknown ids.
Generator (for re-runs after re-verification): /tmp/vtools/mk.py (`python3 -I /tmp/vtools/mk.py packs`).

## 7. To do after 17/12 (quota reset)
1. EUR-Lex: the 2026 Baltic regulation (Reg. (EU) 2025/2454?) and Reg. 2026/2707 (2027) Art. 9–10. Then set `verified:true` in EU-BALTIC.
2. fedlex TSchV Art. 23 and VBGF Art. 5b: then CH live/C&R rules → verified.
3. isap/sejm Dz.U. 2023 poz. 1373: PL rules.
4. SH Küstenfischereiverordnung (2024+); NI and SH Binnenfischerei live bait; NL Uitvoeringsregeling art. 61 and art. 5c.
5. Danish 2026 saltwater list (if published), IE S.I. 230/2006.
