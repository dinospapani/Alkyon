ALKYON — FINAL PRE-RELEASE COMPLETION PASS

Continue from the current Alkyon codebase and current project state.

This is a continuation of the existing project.

Do not restart the project.
Do not repeat completed work.
Do not release yet.

PRIMARY GOAL

We are not going to release Alkyon and then add major functionality afterward.

The goal is:

FINISH THE PLANNED PRODUCT FIRST → VALIDATE IT → THEN RELEASE.

After release, only minor fixes, small UX improvements, performance tuning and maintenance should remain.

---

1. FIRST — VERIFY THE REAL CURRENT STATE

Before changing code:

- inspect the current implementation
- compare it with the latest project plan/status
- verify what is actually complete
- identify what is genuinely unfinished

Do not assume something is unfinished just because it appears in an old plan.

Do not assume something is complete just because a report says it is.

Verify the codebase first.

If an item is already correctly implemented:

DO NOT TOUCH IT.

---

2. COMPLETE ALL MAJOR PLANNED PRODUCT WORK

Work through every major unfinished product area from the current plan.

STAGE 3 — ANSWER FIRST

Complete the remaining:

- score confidence
- Best Nearby fishing point
- clear “Why?” explanation
- one clear primary action
- final Home / “Η μέρα σου” UX

Do not change existing score weights or introduce ML.

---

STAGE 4 — MAP + BEST SPOTS

Complete the remaining planned Map / Best Spots functionality:

- layer hierarchy
- useful layer combinations
- spot cards
- required restrictions
- Best Spots
- spot score
- best fishing time
- unified "simScore"
- clear reasons / explanation

This is a core product area.

Do not leave it for after release.

---

STAGE 5 — FISHING MODE + SAFETY

Complete all remaining code-level functionality:

- Fish
- Lost
- Mark Spot
- Anchor
- MOB
- Voice
- simple trip start
- remaining Fishing Mode UX
- remaining safety UX

Anything requiring a real phone, watch, GPS or sea trip must be prepared completely in code but marked as REAL-WORLD TEST REQUIRED.

Do not fake the result.

---

STAGE 6 — PERSONAL INTELLIGENCE

Complete everything that can be completed now:

- Personal Intelligence foundation
- “Why did I catch here?”
- confidence handling
- explanations
- correct insufficient-data behavior
- required UI and data structures

Do not fabricate intelligence when there is insufficient personal data.

Build the functionality so it becomes useful automatically as real data accumulates.

---

STAGE 7 — DATA QUALITY

Complete the user-facing data status system:

- Verified
- Estimated
- Missing
- Stale

Make these states clear and honest to the user.

Never present missing or stale data as precise current information.

---

STAGE 8 — PERFORMANCE + FINAL FINISH

Complete the planned practical improvements:

- startup performance
- Map performance
- appropriate caching
- timezone handling
- Greek / English checks
- photo optimization
- remaining important UX/readability issues
- final mobile polish

Do not perform unrelated refactors.

---

3. ALSO CLOSE REMAINING STAGE 0 / 2 WORK

Complete every remaining code/configuration/documentation item from Stage 0 and Stage 2 that can safely be completed now.

For:

- real device tests
- real GPS tests
- watch measurements
- sea tests
- Apple approval
- Google Play tester requirements
- external approvals

prepare everything possible, but do not falsely mark them complete.

---

4. RELEASE PREPARATION — BUT NO RELEASE

Prepare the complete release gate:

- Play requirements
- Apple requirements
- Privacy / Data Safety
- screenshots
- store materials
- tester requirements
- final release checklist

But:

DO NOT PUBLISH.

There must be no public release until the major planned product work is complete and I explicitly authorize release.

---

5. STRICTLY DO NOT REOPEN COMPLETED WORK

Do not redo:

- completed P0 Trust work
- completed sync/security work
- completed privacy work
- completed server-timeout work
- completed design foundation
- completed tests
- completed functionality

Do not change:

- scoring weights
- established business logic
- working APIs
- working sync architecture
- working security architecture

Do not introduce ML.

Do not rewrite the app.

Do not introduce a new framework.

Do not create duplicate implementations.

---

6. PRIORITY

Use this order:

P0 / blockers

→ Stage 3 — Answer First

→ Stage 4 — Map + Best Spots

→ Stage 5 — Fishing Mode + Safety

→ Stage 6 — Personal Intelligence

→ Stage 7 — Data Quality

→ Stage 8 — Performance + Finish

→ remaining Stage 0 / Stage 2 items

→ release preparation

Do not stop after Stage 3.

Do not switch to cosmetic polishing while a major product area is still incomplete.

---

7. TEST AFTER EACH MAJOR AREA

Run the appropriate tests after implementation.

Maintain the existing green baseline.

At minimum use the relevant:

- unit tests
- server tests
- SQL tests
- browser tests
- mobile checks
- regression checks

Fix regressions before continuing.

---

8. WHEN SOMETHING CANNOT BE COMPLETED

Do not hide it and do not mark it complete.

Classify it as:

DEVICE TEST REQUIRED

SEA TEST REQUIRED

EXTERNAL APPROVAL REQUIRED

ADDITIONAL TESTERS REQUIRED

NEW REAL USER DATA REQUIRED

or

USER DECISION REQUIRED

Then state exactly what is needed.

---

9. IMPORTANT DEFINITION OF “DONE”

We are not done merely because:

- tests are green
- the app builds
- the current version can be distributed to testers
- the release checklist exists

We are product-complete only when the major planned functionality is implemented.

The remaining list should then contain only:

- minor bugs
- minor UX polish
- performance fine-tuning
- real-world validation
- store/approval requirements
- final release decisions

---

FINAL REPORT

When finished, report only:

COMPLETED

What you completed in this pass.

ALREADY COMPLETE

Major areas that were already complete and therefore not touched.

STILL OPEN

Only genuinely unfinished items.

REAL-WORLD / EXTERNAL VALIDATION

Exactly what requires device, sea, testers, approval or real user data.

TEST RESULTS

Exact test results.

PRODUCT STATUS

Choose exactly one:

MAJOR PRODUCT WORK STILL REMAINING

or

PRODUCT-COMPLETE — ONLY VALIDATION / MINOR POLISH REMAINING

NEXT ACTION

Give only the single most important next action.

---

FINAL RULE

Finish the product first.
Validate it second.
Release it last.

Do not leave major planned functionality for after release.