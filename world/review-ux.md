# UX review: region packs in "New catch" (15/12/2026)

Reviewer: senior mobile UX. Inputs: BRIEF.md, app-current.md, DRAFT-merged.md, the five region files.
Context: one hand on a moving boat, wet fingers, often at night, fish on deck. Each extra tap or decision is expensive. Every rule below follows from that.

## 0. Principles (apply to every tab)

1. **The region pack decides order and the first screen. It never decides whether a value exists.** Every value in every pack can always be found in "More" (search). Travellers, people near a border, immigrants who fish "the way back home" and wrong GPS fixes must still be able to log the truth.
2. **Region order is for a cold start only.** After about 5 catches of a fishing type, the user's own most-used cards and styles go first, with the region order after them. The last value used on the same trip is pre-filled (AUTO). Most taps are saved here, not by country tuning.
3. **First-screen budget (portrait phone, 2-column picture grid, thumb zone):**
   - Fishing type: **4 tiles** + "More".
   - Method cards: **5 cards + 1 "More techniques" tile = 6** (3 rows, no scrolling). A species card (squid, flying squid, cuttlefish) takes slot 1 and pushes card 5 into More. It does not make 7.
   - Styles under a card: **6 chips** + "More". The pack lists up to 6 styles per card. The rest are searchable.
   - Bait tiles: **8** + "More". Live bait tiles: **6** + "More". Rigs: **4** + "More". Generic lure types: the user's own lures first, then **8** generic types + "More".
4. **The law never blocks saving.** It moves items and adds amber notes (see section 3.4).
5. **One concept = one place.** No toggle may duplicate a tab, a card or a field that already exists (see "dead/live" and "chum" below).
6. **Each new field gets a test.** It is shown only if (a) a law in the current country depends on it, or (b) the forecast or score model uses it. Otherwise it is AUTO or hidden behind "Advanced".

## 1. How the packs change each tab without overloading it

| Tab | What the pack controls | First screen | Behind "More" |
|---|---|---|---|
| Fishing type | Which types are shown and their order; season (Ice) | 4 types for that country (e.g. CY: Boat, Shore, Lake, Spear; FI in winter: Ice, Lake, Boat, River) | All other types, including River in CY and Ice outside winter |
| Method cards | Order of up to 5 cards per type; local subtitle | 5 cards (+ species card) | Remaining cards from the pack, then **every world card**, grouped, searchable |
| Styles | Up to 6 styles per card, ordered | 6 chips | All styles of that card, then search across all cards |
| Bit on → Lure | Order of the generic lure types | User's lures, 8 generic types | The rest of KINDS + new types (fly, frog, swimbait…) |
| Bit on → Bait | Rig order (4), bait tiles (8), local labels ("Shrimp", "Nightcrawler") | 4 rigs, 8 baits | All rigs and baits |
| Bit on → Live bait | Live rigs, 6 live baits; **whole tab hidden (with reason) where live fish bait is banned** | 6 | All |
| Gear | Passive gear visibility (net, longline, trap); spear gear types | Rod set / hand line; passive gear only where legal for recreational fishers | Legal-elsewhere items, disabled with reason |
| Details | Which conditional fields appear (hook type, light, line count…) | Only fields that a law in this country needs | "Advanced" |

**Pack size rule:** a pack lists IDs and an order only. It never lists labels inside the cards (labels live in one dictionary), so local names stay one place per concept.

**Sub-regions** (US state, AU state, JP prefecture…) are resolved silently from GPS. Never ask the user to pick a state. The country chip shows "US · FL", read-only, and changes when the country changes.

## 2. New fields: worth the taps?

| Field | Verdict | Where | How |
|---|---|---|---|
| **Hook type** (circle / J / treble) + barbless | **AUTO; shown only where law needs it** | Bit on → rig row, as a small suffix chip "J hook · change" | Default comes from the rig or lure (treble for plugs, J for bait). Shown as an amber-linked chip only when country + species + bait trigger a rule (US striped bass, FL shark, Gulf reef fish, BC salmon barbless, NZ Taupō). Otherwise hidden in Advanced. Remember per rig. |
| **Chum / berley used** | **Worth 1 tap, trip-level (sticky)** | Details, one switch "Chum / berley" ("Μαλάγρα") | AUTO = on when the style implies chum (tuna chumming, fukase, komase, feeder, method feeder), shown with the AUTO label. Stays on for the rest of the trip. Amber only where it is banned (FL beach, Aomori, parts of WA). |
| **Light used** | **Hidden by day; AUTO at night** | Details | Appears only when the catch time is after sunset or the style is a night style (Ika Metal, squid). Default off. Required for law checks in GR/CY/JP. Trip-sticky. |
| **Spot type** (beach / rocks / pier / harbour / estuary / flats / bridge) | **AUTO from the map; Shore only** | Fishing type tab, a subtitle under Shore: "Shore · Pier (AUTO)" | Derived from the coastline/OSM feature near the GPS fix. Tap to change. Trip-sticky. Do NOT make these new method cards. Rock and iso stay a spot, not a technique. |
| **Kayak / belly boat** | **Platform flag, sticky per trip** | Fishing type tab (see section 5) | Not in Details. It describes where you fish from, and it changes weather and safety advice, so it sits next to the type. |
| **Dead / live toggle** | **REJECT** | — | It duplicates the Bait / Live bait tabs, which already are the dead/live switch. Fix it with data instead: the lake "Νεκρό ψαράκι" stays in Bait, and a "Minnow" tile goes in Live bait. Where live fish bait is banned, the Live bait tab shows its reason (section 3.4). |
| **Spear: night** | **AUTO, never asked** | — | Computed from the catch time against local sunset. Only the amber note is shown (GR, CY, MT, PL, DK…). |
| **Spear: scuba** | **1 field, profile-sticky** | Gear (spear): "Breathing: Freedive / Scuba", default Freedive | Hidden in countries where scuba spearfishing is banned everywhere (GR, CY, MT, MX, BS, ZA, NSW, QLD). Shown where it is legal (US-CA, WA outside parks). Spear gear type (band / pneumatic / roller / pole spear / sling / hand spear) goes in the same Gear row and is profile-sticky. |
| **Line / rod count** | **Ice and US only** | Gear, stepper, default 1 | Shown only when the pack has a count rule. |

## 3. Country: how it is chosen, borders, travel, law display

### 3.1 Source order (per catch, not per user)
1. **Catch GPS position** → country/sub-region. At sea: territorial sea / EEZ polygon → coastal state. Inland: admin boundary.
2. If there is no fix: **trip country** (from the first fix of the trip).
3. Then **profile home country**.
4. **Never the phone's locale or SIM.**

### 3.2 Visible and changeable
- A small chip at the top of the form: "Greece · Laws" (or "US · FL"). Tap → a sheet with the country list and "Use GPS". A manual choice holds for this trip only and is labelled "Manual".
- **Beyond the EEZ** (offshore tuna/big game): use the trip country (flag of the departure port) and show "International waters · laws of {country}".
- **Borders** (Lake Prespa, Lake Constance, the Øresund, rivers on a border): if the fix is within about 1 km of a border or inside a shared-water polygon, the chip turns amber: "Near border: Greece / North Macedonia". One tap chooses. That choice is remembered for this water body.
- **North Cyprus:** the chip reads "North Cyprus · no RoC laws". Use neutral wording and keep the law notes generic.

### 3.3 Travel
- When the country changes during a trip, show a one-line toast: "Now using Italy pack and laws". Do not show a modal.
- Personal ordering (principle 2) travels with the user, because their habits do not change at the border. The **law layer** switches to the new country. The **region order** only fills the slots that personal history leaves empty.

### 3.4 Items affected by law: hidden or disabled?

| Case | UI |
|---|---|
| Banned for recreational fishers in this country (net in EU Med, live fish bait in DE/CH, shore longline/drone in GR) | **Removed from the first screen.** In "More" they appear at the bottom under a collapsed "Not allowed here (3)" group, greyed, each with a one-line reason + source link. They can still be chosen, which adds a red-amber note to the catch: "Logged as used — not allowed in Greece". |
| Allowed with a condition (circle hooks, ≤800 W electric reel, 2 rods, date window) | Shown normally, with an amber note when the condition applies |
| Never relevant here (Ice in Cyprus, River in Malta) | Hidden. Not shown as disabled, because there is no law to explain |
| A whole tab is banned (Live bait in CH) | The tab stays visible but greyed, with "Not allowed in Switzerland" on tap. A tab that disappears is confusing. |

Reason: hiding silently looks like a bug ("where did Live bait go?"). Disabling on the first screen wastes prime slots. "More + reason" teaches the law without costing taps.

## 4. Local labels

- **Primary label = UI language (Greek or English).** The English label never contains Greek words. This means the existing "(apiko)", "(zoka)", "(salagkia)", "(petachtari)", "(fylakas)" in English labels must move to the local-name line, shown only in GR/CY.
- **Second line, small = local name**, shown only when (a) the pack country's language differs from the UI language, and (b) the local name adds information. Examples: "Tuna chumming / *drifting al tonno*" in IT; "Ice jigging / *pilkkiminen*" in FI; "Float fishing with chum / *フカセ*" in JP. Do not show it if it is the same word ("Spinning / spinning").
- Non-Latin scripts: native script on the second line. Search also matches the romanised form (fukase, eging).
- **Search matches all forms:** Greek, English, local, romanised and old stored values. An Italian typing "drifting" gets "Tuna chumming" first and the app's boat "Drifting" second, with a disambiguation line on each. Every trap in section G of the draft gets a hard-coded disambiguation line.
- A local name can never be a stored value. Stored values stay the Greek strings (the brief's rule).

## 5. River, Ice, Kayak

| Type | Label EL / EN | Icon | Shown |
|---|---|---|---|
| River | Ποτάμι / River | A curved band of water with 2 flow chevrons (distinct from the flat lake ripple) | In the first 4 where the pack ranks it (N-EU, NA, JP, NZ, AT/CH). In "More" elsewhere (CY, MT). |
| Ice | Στον πάγο / Ice fishing | An ice slab with a round hole and a vertical line | **Only in pack countries (FI, SE, NO, PL, US-north, CA, JP-Hokkaido) and only Nov–Apr**, or when a recent ice catch exists. Never shown in the Med. |

**Kayak = flag, not type.** I agree with the 3-region majority, with one change: the draft puts it in Boat details. Instead it should be a **"From" segmented row on the Fishing type tab**:
- Boat → `Boat · Kayak` (belly boat appears in the row only in packs where it is common: NL, DE, PL, US-lakes)
- Lake / River → `Shore · Boat · Kayak / float tube`. Today "Lake" hides whether you fished from the bank or a boat, and the kayak question exists there too. One row now covers platform everywhere.
- Default comes from the last trip. Trip-sticky. It costs 0 taps after the first time.
- The cards are unchanged (kayak uses the Boat cards; lake kayak uses the Lake cards). The stored type stays `boat`/`lake`/`river`, and the platform is a separate field. This also feeds the safety and wind thresholds the forecast needs.
- Why not a type: a Kayak type would copy every Boat card and law (one concept in two places), and AU/NZ users would have to choose between "Boat" and "Kayak" for the same methods.

## 6. Concrete per-tab change list

**Fishing type**
1. Add River and Ice (stored `river`, `ice`). The pack decides the first 4. Ice is seasonal.
2. Add the "From" row (Shore / Boat / Kayak / Float tube) on Boat, Lake, River. It is trip-sticky.
3. Add a Shore subtitle with the AUTO spot type.
4. Add the country chip at the top of the form (section 3.2).

**Method**
5. Show 5 cards + "More techniques". A species card takes slot 1.
6. Use the pack's card order for a cold start. After that, personal frequency, then the pack.
7. "More" = a searchable full world list, grouped by card, with "Not allowed here" collapsed at the bottom.
8. New cards only where a pack ranks them in its top 5: Chum & live (IT/HR/FR/MT/US/AU), Bass (lake: US/CA/MX/JP/ES/PT/ZA), Predator and Coarse (lake: N/C-EU), Fly and Bait-in-current (river), Ice jigging / Ice bait / Tip-up (ice). The GR/CY first screen stays exactly as today.
9. Keep at most 6 styles per card, with the rest in More. No local style may replace a stored value.

**Bit on**
10. Lure: the user's lures first, then 8 pack-ordered generic types. Add the new types to KINDS (fly, frog, swimbait, bass jig, chatterbait, buzzbait, bucktail, A-rig, flasher, sutte, balance jig, mormyshka). Show them first only where the pack ranks them.
11. Bait: 4 rigs + 8 baits per pack. Label overrides per pack ("Shrimp", "Nightcrawler"). Add new tiles; keep b-chiro separate from b-bloodworm.
12. Live bait: 6 tiles. Show the tab greyed with a reason where live fish bait is banned. Add **no** dead/live toggle.
13. Add the AUTO hook-type chip, shown only where a law needs it.

**Gear**
14. Hide or disable passive gear per pack, with a reason. Add the electric reel watt/count note.
15. Spear: gear type + Breathing (Freedive / Scuba), profile-sticky, with Scuba hidden where banned everywhere.
16. Ice: line count stepper, ice rod, tip-up.

**Details**
17. Chum / berley switch, trip-sticky, AUTO from the style.
18. Light switch, visible only at night or for night styles.
19. Spear night = computed, no field.
20. Advanced (collapsed): barbless, hook type when no law applies, extra counts.

**Laws (amber)**
21. Each note gives one line + the source, in the UI language, and is never blocking.
22. Add the "Logged as not allowed here" catch badge for items chosen from the "Not allowed here" group.

## 7. Disagreements with DRAFT-merged.md

1. **Dead/live toggle:** rejected. The Bait and Live bait tabs already are that toggle.
2. **Kayak placement:** a "From" row on the Fishing type tab for Boat, Lake and River, not a field buried in Boat details.
3. **Hiding by law:** do not delete items. Move them to "More → Not allowed here" with a reason, and keep logging possible.
4. **Region order:** only a cold-start default. Personal frequency and trip pre-fill save more taps than any pack.
5. **Spot type and night:** AUTO (map, sunset), not fields the user fills in. The "Chum & live" card and the chum switch must be linked (the card sets the switch to AUTO on), so chum is not stored in two places.
6. **English labels:** the existing transliterated Greek in English labels ("apiko", "zoka", "salagkia") breaks the owner's rule. Move it to the local-name line (GR/CY only).
