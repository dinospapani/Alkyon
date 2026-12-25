# Alkyon: squid / θράψαλο, several jigs on the line: external review (12/12/2026 ~05:50)

Dinos 05:40: «Ρώτα και τους εξωτερικούς για ό,τι συζητήσαμε από την αρχή για καλαμάρια και θράψαλα».
Brief: `/home/claude/rev/squid-brief.md`. Answers in t1c (fisherman), t2c (UX), t3c (data) and from ChatGPT (same conversation).
Nothing has been built.

## What everyone agrees on (4/4)
1. **Line-stop depth** (where the line stops) is the most important number. It is not the seabed depth. Proposal: a −/+ stepper prefilled from the last drop, with the seabed AUTO from the chart.
2. **Several fish per drop (doubles)**. One ★ is not enough. Allow several ★ and/or a squid count per position.
3. **No ★ = «unknown»**. The lure field stays empty. Never put the 1st jig in it, or the colour stats come out wrong. With «credit all», each jig gets 1/n, and these catches stay out of the position stats.
4. **The saved rig is the main path**. One tap, carried to the next catch by «Save · same gear». Building jig by jig only the first time.
5. **Snapshot of the line on every catch**. If the rig changes later, old catches do not change. Rig version.
6. **Context:** drift/anchored, light (none / lamp / light stick), reel (hand line / rod / electric).
7. **Jig size, colour and glow** from the tackle item, not typed per catch.

## Majority (3/4)
- **Slot drawing instead of «tap order = position» and ↑/↓** (t1, t2; t3: no reordering in the form).
  - Empty slots 1…n plus sinker; the next slot is highlighted; tap jig → fills it.
  - Tap a slot to replace it; tap two slots to swap them.
  - ChatGPT keeps big ↑/↓.
- **★ as its own button on the slot**, not a 2nd tap on the tile (otherwise it gets mixed up with removal).
- **«Update rig?» as a quiet toast, not a modal** (t2), or asked once per trip with «Μόνο για σήμερα» as the default (t1).

## Specific points
- **θράψαλο:** often 4–8 θραψαλιέρες, sinker 500 g–1.5 kg, 150–400 m, light stick above (t1). Allow up to 10 positions.
- **Position counted from the sinker as well** (t3), or the dropper spacing. «1 of 3» is not «1 of 4». Clear labels: «επάνω (σκάφος)» / «βαρίδι».
- **Species:** θράψαλο = Todarodes or Illex; do not assume the genus from the name (ChatGPT).
- **Method order:** follow the trip's last method, not only the species, because people pick gear before species (t2).
- **Lost jig on a swap** → link to «Το έχασα» (t1).
- **Rig card stats:** only with enough data (n ≥ 10), and show n.
- **Moon phase and hours after sunset:** AUTO (t1, t3).

## Proposed split
- **Before 20/12 (1.14.251):**
  - slot line (up to 10), several ★ / count per position;
  - line-stop depth −/+ and seabed AUTO;
  - drift/anchored, light, reel;
  - rig snapshot on every catch, saved rigs as chips;
  - «Κράτα ως αρματωσιά» from the form, toast «Άλλαξε για σήμερα · Ενημέρωση αρματωσιάς»;
  - a short list of rigs in Profile › Εξοπλισμός (rename / delete);
  - lure field only with one ★.
- **After 20/12:**
  - size / colour / glow catalogue per jig;
  - statistics by position, colour and depth;
  - Todarodes / Illex as separate species.
