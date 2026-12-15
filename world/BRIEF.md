# Brief: Alkyon fishing methods per country (15/12/2026)

## The app
Alkyon is a recreational fishing forecast + catch logbook app (Android/iOS/web), made in Cyprus by Dinos (Greek-speaking angler, boat fisherman). Scope is worldwide; today it has law support for CY, GR, ES, FR, HR, IT, MT, SI. UI languages: Greek and English.

When a user logs a catch, the "New catch" form has these tabs/rows:
1. **Ψάρεμα (Fishing type / platform):** Boat · Shore · Lake/dam · Spearfishing. (No River, no Ice, no Kayak today.)
2. **Μέθοδος (Method):** picture cards (e.g. Boat: Vertical, Trolling, Casting, Float, Octopus; plus species-specific cards for squid, flying squid, cuttlefish), each card has **styles / techniques** (e.g. Vertical → Slow jigging, Tai rubber, Tenya…).
3. **Σε τι τσίμπησε (Bit on):** three tabs: **Lure** (user's lures or 23+ generic lure types), **Bait** (rig first, then bait tiles: dead/fresh bait), **Live bait**.
4. **Εξοπλισμός (Gear):** rod & reel set or hand line; passive gear (longline, net, trap).
5. Details: depth, sinker, boat state, etc. **Laws:** minimum size, bag limit, closed seasons, method bans shown as amber notes.

The exact current lists (methods, techniques, rigs, baits, lure types) are in `/home/claude/rev/app-current.md`. READ IT FIRST. Stored values are the Greek strings in those arrays; they must never change meaning (old catches use them). New items can be added; local names can be shown as labels.

## Problem
Today the method list depends only on the fishing type, never on the country. Every country sees the same Greek/Cypriot-first list. Some local techniques are missing, some names clash (Italian "drifting" = tuna chumming; ours = boat drifting), and some methods are illegal in some countries (e.g. live fish bait banned in Germany/Switzerland; longline from shore / drone in Greece).

## Goal
Proposal for a **region pack** (data, JSON-like) per country: which method cards show and in what order, which techniques/styles, local names (native language + English), which rigs, baits and lure types matter, what to hide or warn by law.

## Rules for you
- Research on the web. Prefer **official sources** (government fisheries sites, legal texts, FAO/FAOLEX) for every legal claim; give the URL. If only a forum/blog says it, mark it **UNVERIFIED**.
- Don't invent. If unsure, say so.
- Recreational (non-commercial) fishing only.
- Reuse existing app values where the technique is the same (give the exact existing Greek value). Only propose NEW values when there is no equivalent.
- Keep it practical: for each country, the TOP methods real anglers use (ordered by how common), not an encyclopedia. Rare things go to "Other techniques".
- Write in English. Be concise. Tables welcome.

## Output: write ONE markdown file to the path given in your task, with exactly these sections per country:
### <Country> (ISO code)
1. **Fishing types used** (boat / shore / lake / river / ice / kayak / spear) and how common.
2. **Method cards, in order, per fishing type** → techniques under each. For each technique: existing app value (exact Greek string) OR `NEW: <Greek label> / <English label>`, plus the local-language name.
3. **Baits** (top 6–10 per fishing type): existing tile id/value or NEW (Greek / English / local name).
4. **Rigs** and **lure types**: which existing ones matter, which NEW are needed.
5. **Legal constraints that change the UI** (hide / warn), each with source URL and VERIFIED/UNVERIFIED.
6. **Name clashes / translation traps.**

Then a final section **## Cross-country summary for this region**: new values needed (deduplicated), and changes per tab (Fishing type, Method, Techniques, Lure, Bait, Live bait, Rigs, Gear, Laws).
