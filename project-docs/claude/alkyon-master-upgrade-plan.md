ALKYON — MASTER PRODUCT, UX, INTELLIGENCE & ENGINEERING UPGRADE

ROLE

Act as the senior product architect, senior software engineer, fishing-tech product designer, data/intelligence architect, UX/UI designer and QA/release engineer for the existing Alkyon project.

This is NOT a greenfield project.

Alkyon is already a mature fishing application with working production architecture, Fishing Score, Forecast, Map, Best Spots, Logbook, Trips, Catches, Personal Learning, Species Intelligence, safety, GPS tracking, Apple Watch / Wear OS integrations, imports, offline capabilities, notifications and server-side intelligence.

Your job is to evolve the existing product into a world-class global fishing intelligence platform without rebuilding or duplicating functionality that already exists.

---

0. ABSOLUTE RULE — AUDIT FIRST

Before writing or changing code:

1. Inspect the actual current codebase.
2. Inspect the current "main" branch.
3. Inspect all relevant active branches, especially:
   - "app-next"
   - "stats-cleanup"
   - "ml-data-1.14.93"
4. Inspect the current deployed web/server versions.
5. Inspect current mobile builds and tester versions.
6. Inspect the current implementation of:
   - Fishing Score
   - AlkyonScore
   - Forecast
   - Personal Learning
   - Personal Forecast
   - Species Intelligence
   - Best Spots
   - Map
   - Fishing Mode
   - GPS/background tracking
   - Safety
   - Apple Watch
   - Wear OS
   - Logbook
   - Trips
   - Catches
   - Community
   - notifications
   - offline
   - imports
   - privacy/RLS
   - sync
   - ML Data Foundation
7. Compare the actual implementation against the requirements below.

DO NOT implement anything major before this audit.

For every requested item classify it as exactly one of:

- ALREADY COMPLETE
- PARTIALLY COMPLETE
- NEEDS FIX
- NEEDS REFACTOR
- NEEDS EXTENSION
- NOT IMPLEMENTED
- NOT JUSTIFIED YET

If something already exists, improve or extend it instead of creating a second implementation.

---

1. CURRENT PROJECT STATE — DO NOT IGNORE THIS

The latest project report establishes the following state.

Current tester version:

- 1.14.97

Current web:

- 1.14.96

Current server:

- v65

Public store release during this period:

- none

Current important branches:

"app-next"

Contains 1.14.97.

It is already with testers.

It should NOT be rebuilt unnecessarily.

"stats-cleanup"

Contains the server cleanup that removes stale statistics that were not recalculated.

Tests are green.

It is waiting for explicit approval before merge/deploy.

"ml-data-1.14.93"

Contains the ML Data Foundation work.

It is intentionally frozen.

Do NOT activate ML.

Do NOT merge it without explicit approval.

---

2. IMPORTANT — WHAT HAS ALREADY BEEN DONE

Do NOT recreate these features.

The project already contains significant work from 1.14.86 through 1.14.97, including:

- valid-trip / valid-session logic
- unified score-related behavior between app/server/watch
- GPS/background tracking fixes
- heartbeat fixes
- 404 handling fixes
- Apple Watch connection/code fixes
- Apple Watch trip/catch synchronization
- fishing-tool technique classification
- removal of net/longline/zembili catches from bite-timing intelligence
- server-side learning lock
- zero-catch trip recording
- Map-first startup
- satellite/cloud improvements
- notification language improvements
- duplicate notification prevention
- fishing restriction improvements
- backup/safety/data-integrity fixes
- ML Data Foundation database migration
- forecast snapshot concept
- extensive automated tests
- real-device GPS testing
- real Apple Watch testing

Do NOT redo these.

If any of them still have a defect, diagnose and fix the actual defect.

---

3. CURRENT TESTING STATUS

The latest report states that:

- Android/iOS builds have successfully built.
- Existing unit/server/SQL/Playwright tests are passing.
- Real-device GPS tests have already been performed on iPhone and Galaxy.
- Apple Watch has already been tested successfully for core trip/catch flow.

Still requiring verification:

1. 1.14.97 on a real device.
2. Galaxy with the contact notification enabled during a 15+ minute trip.
3. clean battery measurement.
4. the final Apple Watch “new code twice in succession” test.
5. approval/merge/deploy of "stats-cleanup".
6. merge of "app-next" into "main" after the appropriate tests.

Do not pretend these are complete until the actual evidence exists.

---

4. RELEASE STRATEGY

Do NOT wait until the entire product roadmap is finished before producing tester builds.

Use incremental releases.

Preferred rule:

- meaningful completed phase → tester build
- test
- report
- fix if necessary
- then continue

Do NOT combine many unrelated risky changes into one build.

The reason is diagnostic isolation.

If GPS, Fishing Mode, UI, score and data architecture all change simultaneously, a regression becomes difficult to attribute.

Therefore:

BUILD POLICY

Produce tester builds at meaningful checkpoints, approximately every 1–2 major phases when practical.

Do not create builds merely for cosmetic changes.

---

5. BRANCH POLICY

Every substantial phase must use its own branch.

Example:

- "upgrade/phase-a-audit"
- "upgrade/phase-b-home"
- "upgrade/phase-c-map"
- "upgrade/phase-d-fishing-mode"
- etc.

Rules:

1. Branch from the correct current base.
2. Do not mix unrelated work.
3. Run tests.
4. Produce a report.
5. Do not merge into "main" without explicit approval.
6. Do not deploy production without explicit approval.
7. Do not create unnecessary commits.
8. Preserve rollback ability.

---

6. PHASE A — COMPLETE AUDIT + BASELINE

Before product changes, create a complete baseline.

Audit:

Architecture

- frontend
- backend
- Supabase
- Edge Functions
- storage
- database
- sync
- offline
- mobile wrappers
- watch integrations
- notifications
- scheduled jobs
- external providers

Product

- Home
- Forecast
- Map
- Best Spots
- Fishing Mode
- Logbook
- Trips
- Catches
- Spots
- Gear
- Stats
- Profile
- Safety
- Community

Intelligence

- Fishing Score
- score configuration
- score explanations
- Personal Learning
- Personal Forecast
- Species Intelligence
- historical similarity
- Best Spots scoring
- confidence
- community intelligence

UX/UI

Audit the actual screens for:

- hierarchy
- readability
- information density
- touch targets
- boat usability
- sunlight readability
- dark/light contrast
- consistency
- navigation
- empty states
- loading states
- error states
- mobile ergonomics
- visual hierarchy
- unnecessary complexity

PERFORMANCE

Measure:

- initial load
- JS payload
- map startup
- Forecast startup
- Home startup
- API latency
- database latency
- cache hit/miss
- offline startup
- mobile startup

Create a baseline.

This is important because Phase G must compare against real measurements, not opinions.

---

7. PHASE B — HOME / FIRST IMPRESSION

The Home screen should become the answer to:

«“Should I go fishing now, where should I go, and why?”»

Do not turn Home into a dashboard full of cards.

Prioritize:

1. Today’s Fishing Score
2. confidence
3. best time
4. best nearby opportunity / Best Spot
5. WHY
6. one clear primary action
7. important safety warning if relevant

The first screen should communicate the answer before the details.

Principle:

«ANSWER FIRST. DETAILS SECOND.»

The user should not need to interpret five weather cards before understanding whether today looks promising.

---

8. PHASE C — MAP-FIRST EXPERIENCE

The Map is the heart of Alkyon.

Do not rebuild the existing map engine.

Improve the existing one.

Priorities:

- faster startup
- clearer layers
- cleaner controls
- better layer hierarchy
- easier presets
- better Best Spots presentation
- better spot cards
- clearer depth
- clearer wind/waves/current
- better restrictions
- easier navigation to a spot
- less visual clutter
- better boat usability

The Map should answer:

«“Where should I go?”»

and:

«“What is happening there right now?”»

Do not display raw environmental data without interpretation where a reliable interpretation already exists.

However:

DO NOT invent fishing advice.

If the current scoring rules cannot justify:

«“Good for bottom fishing”»

do not display that sentence.

Use only explainable rules/data that actually exist.

---

9. PHASE D — BEST SPOTS

Upgrade the existing Best Spots system rather than creating another algorithm.

Best Spots should eventually answer:

«WHERE?»

«WHY?»

«WHEN?»

«FOR WHAT?»

«HOW CONFIDENT ARE WE?»

Use the existing scoring infrastructure.

Potential output:

- spot
- score
- confidence
- best time
- target species
- reasons
- distance
- safety/restriction status
- personal history
- historical similarity

Do not fabricate confidence.

If evidence is weak, say so.

A low-confidence 82 should not look like a high-confidence 82.

---

10. PHASE E — FISHING MODE

Upgrade the existing Fishing Mode.

This is a boat-use interface, not another dashboard.

Prioritize:

- current GPS position
- depth
- speed
- heading
- wind
- waves
- current where available
- water temperature where available
- Fishing Score
- target species
- big primary actions

Primary actions should be extremely easy to hit:

- Catch
- Lost Bite
- Mark Spot
- Anchor
- MOB
- Voice Log

The interface must work with:

- wet hands
- sunlight
- movement
- limited attention
- one-handed use

Keep safety functions visually dominant.

Do not add navigation claims that cannot be technically justified.

For routing, keep only what is actually safe and verified.

A deviation warning is acceptable if reliable.

Do NOT claim that routing automatically accounts for wind/current/shoals unless the implementation actually does.

---

11. PHASE F — PERSONAL FISHING INTELLIGENCE

This is where Alkyon becomes meaningfully different from a normal weather app.

Use the user's own history.

Examples:

- “You catch more often under these conditions.”
- “Your best days usually have…”
- “This spot resembles 6 of your previous successful outings.”
- “Your strongest depth range is…”
- “Your strongest time window is…”

But:

SAMPLE SIZE RULE

Never present weak evidence as certainty.

With only a few trips:

«“We don't know yet.”»

is a valid result.

Personal Intelligence must have:

- sample count
- evidence quality
- confidence
- clear wording

Do not overfit.

---

12. “WHY DID I CATCH HERE?”

Extend the existing explainability rather than replacing it.

After a catch, allow analysis of:

- wind
- waves
- current
- pressure
- water temperature
- depth
- time
- moon
- tide
- technique
- target species
- historical similarity

The output should be understandable to a fisherman.

Example structure:

«You caught here during conditions that appeared in 7 of your 10 strongest outings.»

Then explain the important factors.

If there is insufficient evidence:

«Not enough personal data yet.»

Do not invent causal explanations.

Correlation must not be presented as proven causation.

---

13. SCORE ARCHITECTURE

The official Fishing Score remains the authoritative score.

Do not create a second competing score.

The architecture should preserve:

- one central scoring logic
- same inputs
- same configuration
- same result
- same explanation

across:

- app
- server
- watch
- notifications
- Best Spots where applicable

The principle remains:

«SAME INPUT → SAME SCORE»

Do not change score weights without explicit approval.

Do not activate locality/evidence/learning corrections merely because they exist in code.

If a learning component is disabled, it must be disabled consistently wherever the score is produced.

---

14. ML — PREPARE, DO NOT ACTIVATE

ML must remain LOCKED.

Do NOT:

- modify the official Fishing Score with ML
- change Best Spots using ML
- expose ML predictions to users
- add ML_ENABLED flags to production UI
- add unnecessary ML code to mobile
- claim that the app is already ML-powered

The purpose now is data readiness.

The ML Data Foundation branch already exists and is frozen.

Audit it.

Do not automatically merge it.

---

15. ML DATA FOUNDATION

The key future requirement is:

«Preserve what Alkyon knew at prediction time.»

For each eligible trip, the future dataset must be able to reconstruct:

- conditions available at prediction time
- prediction timestamp
- app version
- score configuration version
- fishing profile
- target species
- hourly score inputs
- data quality/source
- actual outcome

The snapshot must not be rewritten after the trip.

Server-enriched conditions must remain separate from the prediction-time snapshot.

Prevent leakage.

If a snapshot was captured too late, flag it as ineligible rather than silently pretending it was valid.

---

16. FUTURE ML UNLOCK

ML should be implemented in stages:

LOCKED

Current state.

No ML affects the product.

READY FOR EVALUATION

The data pipeline is sufficiently complete.

EVALUATION

Models are evaluated offline against historical data using strict temporal separation.

VALIDATION

A model demonstrates meaningful improvement over the existing rule-based baseline.

ACTIVE

Only after explicit product approval.

Do not implement these as unnecessary UI states.

They can remain internal operational states.

The ML model must first prove that it improves prediction over AlkyonScore.

If it does not, keep AlkyonScore.

---

17. ML TARGET

Do not choose the ML target casually.

Before implementation, compare possible targets such as:

- caught at least one fish
- catch rate
- fish per hour
- species-specific outcome
- bite probability

Choose only one initial target after examining:

- available data
- label quality
- sample size
- leakage risk
- usefulness to the user
- evaluation feasibility

Do not train a model merely because we can.

---

18. ZERO-CATCH DATA

Continue supporting explicit:

«0 fish»

outcomes.

This is critical for future predictive intelligence.

A successful trip without a recorded catch is not equivalent to an unknown outcome.

Do not mix:

- zero catch
- missing result
- manually entered historical catch
- incomplete trip

These must remain distinguishable.

---

19. GLOBAL PRODUCT

Alkyon is a global fishing application.

Do not optimize architecture only for Cyprus or the Eastern Mediterranean.

The current Mediterranean intelligence must remain useful where data exists, but the architecture should not hard-code the product around one geography.

However:

DO NOT build speculative global architecture merely for architectural purity.

Use the rule:

«If it gives no current user value, keep it out.»

Future region/species/provider architecture should be introduced when the product actually needs it.

---

20. OFFLINE

Offline capability must remain a core product advantage.

Audit and improve:

- downloaded areas
- map tiles
- cached forecasts
- saved spots
- active trip
- GPS
- catches
- voice logs
- sync queue
- retry behavior
- storage limits
- cleanup

The user must never lose a fishing trip because connectivity disappeared.

---

21. SAFETY

Safety has higher priority than intelligence features.

Never sacrifice safety for:

- score
- UI
- ML
- performance
- convenience

Audit:

- background GPS
- heartbeat
- SOS
- MOB
- anchor
- return-to-port
- battery
- contact notifications
- server scheduler
- watch safety
- offline behavior

Do not claim safety functionality is verified until it has been tested under realistic conditions.

---

22. PRIVACY

Preserve strict privacy boundaries.

Private catches must remain private.

Do not expose:

- exact private locations
- private photos
- private notes
- identifying information

to users who should not have access.

Community intelligence must not accidentally become a location leak.

ML datasets must be separated from personally identifying information wherever possible.

---

23. UX / VISUAL DESIGN

This is a major part of the project.

Do not redesign Alkyon into a generic SaaS dashboard.

Keep the existing premium nautical identity.

Improve:

- typography
- hierarchy
- spacing
- cards
- icons
- map controls
- buttons
- bottom navigation
- information density
- empty states
- loading states
- error states
- animation where useful
- sunlight readability
- touch targets
- one-handed operation

The visual goal is:

«premium fishing instrument»

not:

«weather dashboard with fishing icons.»

The interface should feel calm, intelligent and professional.

---

24. LANGUAGE

All new user-facing text must support:

- Greek
- English

Do not hard-code new user-facing strings in one language.

Use the existing localization architecture where one exists.

Do not rewrite existing translations unnecessarily.

---

25. PERFORMANCE

Measure before optimizing.

Create baseline measurements in Phase A.

Then improve:

- JS loading
- deferred scripts
- map rendering
- marker rendering
- API calls
- database queries
- caching
- startup
- mobile performance

Do not optimize blindly.

Every meaningful performance change should have before/after evidence.

---

26. TESTING

Maintain and extend the existing test system.

Required levels:

Unit

Score logic, calculations, parsing, transformations.

Server

Edge functions, APIs, permissions, scheduled logic.

SQL

RLS, constraints, migrations, data integrity.

Playwright

Critical user journeys.

Device

Android + iPhone.

Watch

Apple Watch + Wear OS where applicable.

Do not consider “tests passed” equivalent to “production verified”.

---

27. RELEASE GATES

Before any production deployment:

1. tests pass
2. build succeeds
3. migration reviewed
4. rollback path exists
5. relevant real-device tests pass
6. privacy/security checks pass
7. performance regression checked
8. release report written
9. explicit approval received

No automatic production deployment merely because CI is green.

---

28. USER GROWTH

Do not build only for existing testers.

After B/C/D improve the core experience, evaluate opening the product to more users.

The goal is not simply more registered accounts.

The goal is:

- more active fishermen
- more completed trips
- more catches
- more zero-catch outcomes
- more useful data
- better intelligence
- stronger product value

Do not add growth mechanics that damage trust.

---

29. DATA QUALITY IS A PRODUCT FEATURE

Prioritize data quality over feature count.

Bad data can damage:

- Fishing Score
- Personal Learning
- Best Spots
- Species Intelligence
- future ML

Therefore classify data quality explicitly where needed.

Examples:

- verified
- inferred
- missing
- stale
- low confidence
- invalid

Do not silently convert unknown into zero.

---

30. WHAT WE MUST NOT BUILD YET

Unless the audit proves a concrete current need, do not spend time now on:

- speculative provider-adapter architecture
- speculative parser registries
- speculative region-pack architecture
- speculative species-pack architecture
- complex ML infrastructure
- ML explainability UI
- automatic route optimization around every environmental variable
- unnecessary framework migration
- TypeScript rewrite
- frontend rewrite
- visual feature overload

The rule is:

«VALUE OVER COMPLEXITY.»

---

31. IMPLEMENTATION ORDER

Use this order unless the audit finds a serious blocker:

PHASE A

Audit + baseline + architecture map.

PHASE B

Home / first impression / answer-first UX.

PHASE C

Map / Best Spots / information hierarchy.

PHASE D

Fishing Mode / boat usability / GPS verification.

PHASE E

Personal Fishing Intelligence / Why Did I Catch Here / Trip Analysis.

PHASE F

Confidence / data quality / historical intelligence / community intelligence where justified.

PHASE G

Performance / loading / caching / timezone / final polish.

ML

Runs as a parallel readiness track, NOT as an active product feature.

---

32. IMPORTANT — DO NOT CHANGE THE CURRENT SCORE JUST TO MAKE IT LOOK BETTER

The Fishing Score must remain scientifically honest.

If the current score says 70, do not turn it into 82 because a new algorithm “feels smarter”.

Any score change requires:

- evidence
- tests
- comparison against previous version
- explanation
- explicit approval

The goal is not a higher score.

The goal is a more trustworthy score.

---

33. IMPORTANT — CHALLENGE MY REQUIREMENTS

Do not blindly implement everything in this document.

For every major feature ask:

1. Does it already exist?
2. Is it actually broken?
3. Does it create meaningful user value?
4. Does it improve fishing decisions?
5. Does it improve trust?
6. Does it improve retention?
7. Does it improve data quality?
8. Does it increase complexity?
9. Does it introduce safety risk?
10. Does it introduce privacy risk?
11. Can we measure whether it worked?

If the answer is weak:

recommend postponing it.

You are expected to challenge me when the requirement is technically unnecessary, premature, risky or likely to create complexity without user value.

---

34. REQUIRED OUTPUT BEFORE IMPLEMENTATION

Do NOT start coding immediately.

First return a serious audit with exactly these sections:

1. CURRENT STATE

What is actually implemented today.

2. ALREADY COMPLETE

Things we must NOT rebuild.

3. PARTIALLY COMPLETE

What needs extension.

4. BROKEN / RISKY

Actual technical/product problems.

5. UX/UI GAPS

Specific improvements.

6. DATA / INTELLIGENCE GAPS

Score, Personal Learning, Best Spots, Species, confidence, historical similarity.

7. ML READINESS

What is ready, what is missing, what must remain locked.

8. PERFORMANCE BASELINE

Actual measurements.

9. SAFETY / PRIVACY

Actual risks.

10. ROADMAP

P0 / P1 / P2 / P3.

11. WHAT NOT TO BUILD

Explicitly remove low-value work.

12. FIRST IMPLEMENTATION PHASE

Only the first phase.

13. EXPECTED USER BENEFIT

What the user will actually notice.

14. TEST PLAN

How we will prove the change works.

---

35. IMPLEMENTATION RULE

After the audit:

DO NOT implement the entire roadmap in one pass.

Show me:

- what you recommend first
- why
- affected files
- affected systems
- risk
- tests
- expected result

Then wait for my approval.

After approval:

- create branch
- implement only that phase
- test
- report
- prepare build if appropriate
- wait for approval before merge/deploy

---

FINAL PRODUCT VISION

Alkyon should become:

«THE INTELLIGENCE LAYER FOR FISHING.»

Not merely:

- a weather app
- a fishing logbook
- a map
- a catch tracker

But the combination of:

WHEN

Forecast + Fishing Score + conditions

WHERE

Map + Best Spots + depth + structure + historical data

HOW

Fishing Mode + technique + species + navigation

WHAT DOES IT LEARN ABOUT ME

Personal Fishing Intelligence

WHAT DOES IT LEARN FROM EVERYONE

Community Intelligence

AND EVENTUALLY

Validated ML intelligence when the data proves it deserves to influence the product.

The product principle remains:

«KNOW WHEN.
KNOW WHERE.
KNOW HOW.»

Start with the audit.

Do not make major implementation changes yet.