# Alkyon · handoff for the next design chat (11/12/2026)

The "New catch" (Νέα ψαριά) design chat is finished. The redesign is handed to the implementation chat (`claude/alkyon-new-catch-impl-brief-2026-12-10.md`; its plan is `claude/alkyon-newcatch-a-plan-2026-12-11.md`). The next design chat redesigns **another tab** of the app. Use the same way of working.

## Rules (from Dinos)
- No change to app code without Dinos's yes. A design chat makes mockups, a spec and a brief only.
- Do not break what already works. Map in full screen, spots, coordinates, saved data formats: new fields go **next to** the old ones, and old records do not change.
- Everything on one phone screen (390×844) without scrolling, unless Dinos agrees otherwise. Text ≥ 14 px where it matters.
- Look at how the current app does it first (repo `dinospapani/Alkyon`, mainly `v4/`), then keep it and add the new ideas.
- No future dates or times anywhere.
- Realistic images, not drawn icons: Dinos chose realistic photos for methods (11/12). Images are made in ChatGPT (built-in browser on Dinos's PC) on a dark-teal background. Dinos gave write access to `C:\Users\dinos\Downloads` so files can be saved there without a save dialog.
- Reply to Dinos in Greek, short, mobile-friendly.

## How the New-catch chat worked (copy this)
1. Mockup in a **Claude Design canvas** (Design artifact type). One main `.dc.html` with every state in `renderVals()`, plus small wrapper boards `<dc-import name="Main" scenario=...>` for each state shown on the canvas. The New-catch canvas is https://claude.ai/artifact/6ZWR6gP3kyhuX6XmdXVxfn (slug `2d079f33-288f-4cb2-9f93-d6215a617945`, v23). Make a **new canvas** for a new tab; reuse the style (dark teal `#0C2834`, orange `#F07F5A` primary, rounded plates).
2. Check every board by rendering it before showing Dinos (artifact-emulator skill), and crop to the phone.
3. Reviews: independent Claude reviewers (fishing / logic / UX / data / angler), plus ChatGPT for an outside view. Collect the points into a numbered list and ask Dinos which to take.
4. Write a **DRAFT spec** and an **implementation brief** to the project; the implementation runs in a separate chat.

## Facts the next chat may need
- Background GPS already works with the screen locked: iPhone `AlkTripPlugin` (1.14.94, 808 fixes verified) and Android foreground service. Do not rebuild it.
- Dinos fishes from a boat in Cyprus (also shore and spear); Cyprus rules live in `packs/region-cy.json` / `laws-local.js`.
- Other chats change the app the same day: check `git log` and the latest `*-release-*` / `*-branch-report*` docs before relying on the code.
