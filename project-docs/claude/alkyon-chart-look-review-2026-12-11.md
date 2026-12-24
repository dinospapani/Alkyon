# Alkyon · «Πίεση, άνεμος, σελήνη, παλίρροια» chart: look review (11/12/2026)

Dinos 10:56: improve the look of the real `pwCard` chart **without changing what it does**. Scope is visual only. The data, the 11 layers, the 24 h / 3 days / 7 days ranges, tap/drag, the readout and all calculations stay the same.

## Sources

**Screenshots.** Taken from the app (main 1.14.244) using fake weather: 24 h, 3 days and 7 days in EN dark, plus EL dark and EN light. Dinos's real phone photo with all layers on was also used.

**Reviewers.**

| Reviewer | Score | Notes |
|---|---|---|
| Data-viz (Claude) | 5/10 | |
| Angler (Claude) | 5/10 | |
| Accessibility (Claude) | 5/10 | |
| ChatGPT | 7.4/10 | Target 9.2; «make the real-data file 6 the design standard» |

**Code.** The chart is drawn in `v4/pwchart.js` (`B.pwChart`, viewBox W=340) and styled by the `.pwc` rules in `v4/forecast.css` (lines ~61–166, 491–499, 592–605). The layer chips are `.chl` from `bitewx.js` `layerChips`.

**Correction to the reviewers' brief.** In the hPa panel, the dotted line `.pwx` is «Weather pressure» (pressure without the daily wave). It is not the measured pressure. The measured pressure is drawn as a solid orange line for the watch (`.pml`) and a blue dashed line for the phone (`.pml2`). The spec §3 Charts note «Solid line = forecast · dotted = measured» is therefore **wrong**. Write it as: «solid = past · dashed = forecast · dotted = weather pressure without the daily wave · orange = your watch · blue dashed = your phone».

## Merged list (visual only)

1. **P0: chart text larger.**
   - Axis and panel labels go to about 13–13.5 (viewBox units ≈ 12.5 px on screen).
   - Marker labels go to 12, weight 600–700. Today the text is 8.5–10.5.
   - Every in-chart label gets a 3 px `--surface` halo (`paint-order:stroke`).
2. **P0: taller panels with clear gaps.**
   - Panel heights: pressure 86→100, wind 56→66, moon 30→38, tide 34→48, strips 26→34.
   - Gaps: 22/34/24→32/42/34.
   - Each panel's title sits in its own row above the panel (`top−8`), so no marker or line enters it.
3. **P0: line hierarchy.**
   - Pressure and wind: 2.6–2.8 px, forecast dash 7 4.
   - Weather pressure: light cyan dots, 1.8 px.
   - Gusts: 1.6 px, opacity 1.
   - Now line: solid 1.6 px at opacity .6.
4. **P0: no label collisions.**
   - ▲▼ min/max stay inside the plot.
   - Transit label goes above the moon bars.
   - Sunrise/sunset times get their own row above the pressure panel.
   - Tide times move further from their dots.
   - Day labels are not clipped («hursday»). In 7 days use short names and skip a label within 34 units of the previous one.
5. **P1: units.** Tide header becomes «tide · cm» / «παλίρροια · cm». Waves already show «m · s».
6. **P1: contrast.**
   - Dark theme: grid #3A6678, highs #FF8A70, lows #7FD6A8, wave periods #6FC3E8, wind shift #C39BE8, transit/moon label #B7A6F5, tide #39A8C7 / labels #5EC3DF, water #E4A36B.
   - Light theme: grid #CBD9D9, moon bars #8064C9 .28/.55, tide #238DAA, waves #9cc7e0/#327E9E.
7. **P1: layer chips.**
   - On: filled with ✓. Off: outline 1.5 px #426474.
   - 44 px tall, 13.5 px text, 8 px gap.
   - In the redesign they sit **below** the chart (spec §3).
8. **P2: other.**
   - Waves fill .35 with an outline.
   - Moon bars more visible (minor .30, major .60).
   - Optional colour swatch per readout chip.

**Not proposed, because each one changes function:**
- a layers menu or changed default layers;
- smoothing;
- a fixed or rescaled axis;
- dropping labels or moon periods;
- tooltip instead of readout;
- reordering panels so pressure is not first.

## Preview

The before/after images (`cmp-24h/7d/el/light.png`) were rendered from a **local copy only** (`/home/claude/pv`, not pushed). That copy has the geometry changes in `pwchart.js` and the CSS overrides appended to `refine.css`.

Open items:
- With real data (tide curve plus every layer on), the label rules still need checking on Dinos's phone.
- 7 days stays dense by nature.

Status: waiting for Dinos to choose items.
