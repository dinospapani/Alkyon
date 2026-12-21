ALKYON — COMPLETE PRODUCT MASTER PLAN

FINAL PRE-RELEASE EXECUTION

Continue from the current Alkyon codebase.

This is an existing, mature product.

Do not restart it.
Do not rewrite it.
Do not replace working systems unnecessarily.
Do not release it before the planned core product is complete.

The objective is:

«Finish the product → validate it → polish it → release it.»

After release, only minor fixes, small UX improvements, performance tuning and maintenance should remain.

---

0. NON-NEGOTIABLE RULES

Before changing anything:

1. Inspect the current codebase.
2. Verify what is already implemented.
3. Compare it with this plan.
4. Do not repeat completed work.
5. Do not invent missing functionality.
6. Do not remove working functionality.
7. Prefer extending/refactoring existing systems over creating parallel systems.
8. Keep backward compatibility.
9. Keep the existing green test baseline.
10. Do not introduce a new framework or rewrite the application.

Do NOT change without explicit evidence

- existing scoring weights
- established fishing logic
- working safety architecture
- working sync architecture
- working privacy/security architecture
- existing provider integrations
- working forecast behavior

ML

ML is NOT a prerequisite for this plan.

Do not introduce ML simply to make the product appear more intelligent.

The existing explainable approach, confidence, statistical safeguards and personal learning are the foundation.

---

1. PRODUCT VISION

Alkyon should function as:

Fishing intelligence + navigation + weather + personal fishing data + safety

The core product promise:

Know when.
Know where.
Know why.
Know what to do.

The user should not have to interpret dozens of raw environmental layers.

The system should progressively transform:

Data → Interpretation → Recommendation → Action

---

2. TRUST FOUNDATION — P0

This is the foundation beneath everything else.

Data integrity

Complete and maintain:

- incremental sync using "updated_at"
- pagination instead of fixed oldest-record limits
- correct incremental pull
- max-row protection
- tombstone-aware restore
- backup restore that respects deletion state
- server-controlled "updated_at"
- safe conflict handling
- backward-compatible sync behavior

Do not allow deleted records to reappear incorrectly.

---

3. PRIVACY + SECURITY — P0

Ensure:

- friend visibility respects privacy settings
- private catch photos cannot leak to friends
- private location cannot leak
- live location is exposed only during an active trip/session
- sea reports follow correct access rules
- SOS visibility is restricted appropriately
- sensitive server fields are server-controlled
- "notified" and similar fields cannot be manipulated by clients
- records DDL/RLS remains versioned and reproducible
- database security configuration is explicitly verified

The security model must be enforced server-side, not only in UI.

---

4. SAFETY — P0

Safety must work even when the user is not actively looking at the screen.

Complete:

- native background GPS where supported
- Android foreground/background location architecture
- iOS background location architecture
- heartbeat to server
- reliable safety scheduler
- SOS processing
- appropriate radius/visibility rules
- watch security
- expiring watch pairing codes
- rate limiting
- safe versioned watch code
- no execution of uncontrolled GitHub-main code inside the watch function

Where a real device/sea test is required:

implement the complete code first, then mark the remaining validation honestly.

Never claim a sea/device test passed if it was not physically performed.

---

5. UNIFIED INTELLIGENCE CORE — P1

Create one central:

"AlkyonScore"

All relevant screens must use the same scoring engine.

The core should accept normalized inputs such as:

- location
- time
- user profile
- target species
- wind
- gust
- waves
- pressure
- rain
- clouds
- SST
- currents
- chlorophyll
- depth
- slope
- fronts
- learning signals
- other validated environmental inputs

And return:

{
  score,
  reasons[],
  confidence
}

The objective is:

one score, same inputs, same result everywhere.

Home, Forecast, Map, Best Spots, Fishing Mode and relevant recommendations must not calculate independent versions of the score.

---

6. SCORE CONFIGURATION — P1

Move score weights out of scattered hard-coded logic into a controlled configuration.

Do NOT change the existing weights simply for the sake of refactoring.

Instead:

- centralize them
- version them
- make them measurable
- allow evaluation without ML
- preserve explainability

Store the relevant score/result before an outing where appropriate.

Create evaluation data so the system can measure how predictions performed.

A scheduled evaluation process can compare prediction vs observed result.

---

7. SCORE TESTING — P1

Create fast automated tests for:

- score
- time windows
- "hourScore"
- "explainHour"
- personal learning
- Best Spots
- edge-function score parity

The edge implementation must stay aligned with the canonical forecast implementation.

A change to the scoring system must not silently produce different results on:

- client
- service worker
- server
- watch
- Best Spots
- Home

---

8. CONFIDENCE — P1

Confidence must become a first-class product concept.

Use a clear confidence level such as:

- Low
- Medium
- High

Confidence must reflect actual evidence quality.

It must not simply be another visual version of the score.

Consider:

- data completeness
- data freshness
- sample size
- agreement between sources
- personal-data availability
- environmental uncertainty
- model/logic stability

The user should understand:

72 with High confidence

is different from:

72 with Low confidence.

---

9. HOME — “Η ΜΕΡΑ ΣΟΥ”

The Home screen should answer the user's question within seconds.

The main structure should communicate:

How good is today?

Score + confidence

When?

Best time

Where?

Best nearby spot

Why?

Two or three strongest reasons

What should I do?

One primary action

Example conceptual structure:

72 · Good
High confidence
Best: 16:00–17:00
Best nearby: Point X
Why: stable wind + suitable sea state
[Go / Open spot]

Do not overload the Home screen with ten competing cards.

The user should understand the recommendation before seeing the raw forecast detail.

---

10. HOME UX / VISUAL DESIGN

Continue the established Γ+ direction, but keep it restrained.

The target is:

premium marine instrument

not a gaming interface.

Priorities:

- strong hierarchy
- obvious primary action
- large readable numbers
- restrained orange
- semantic colors only where meaningful
- strong selected states
- clear active navigation
- sufficient spacing
- fewer competing cards
- clear grouping
- outdoor readability
- minimum 12px text
- contrast target ≥4.5:1
- touch targets ≥44px

Avoid unnecessary:

- gradients
- glass effects
- excessive shadows
- decorative animations
- crowded information
- excessive orange
- visual noise

If the current implementation is already better than a proposed visual change:

do not change it.

---

11. MAP — P1 / P2

The Map remains a core product surface.

Existing raw layers should be organized around user intent.

The user should not need to understand 27 independent layers to make a fishing decision.

Create clear layer hierarchy and useful combinations such as:

Bottom / Structure

- depths
- contours
- seabed
- slope
- shoals

Water

- SST
- currents
- chlorophyll
- fronts

Weather

- wind
- gusts
- waves
- rain
- clouds
- pressure

Fishing

- Best Spots
- catches
- personal spots
- species-related intelligence

Safety / Navigation

- ports
- ramps
- restricted zones
- hazards
- route

---

12. BEST SPOTS

Best Spots should become one of the flagship Alkyon features.

Improve the existing scan rather than replacing it.

Each recommended spot should communicate:

- location
- score
- confidence
- best time
- target species
- main reasons
- relevant environmental conditions
- distance
- safety/restriction context

Use one unified score mechanism.

Do not maintain a separate Best Spots scoring philosophy.

The existing server scan can continue to use:

- depth
- slope
- fronts
- user's catches
- distance
- safety boundaries
- environmental conditions

But add the missing:

- confidence
- best time per spot
- broader species support through data packs
- clear explanation

---

13. SPECIES INTELLIGENCE

The existing species knowledge should evolve into a scalable data-driven system.

Do not hard-code every new geographic expansion into application logic.

Create:

Species Packs

and:

Region Packs

using structured data such as JSON.

A species pack can contain:

- species
- season
- preferred time
- SST range
- depth range
- techniques
- bait/lure information
- environmental preferences
- regional applicability

A region pack can define:

- species availability
- rules
- local environmental behavior
- relevant fishing knowledge
- localized constraints

This makes:

new region = data

rather than:

new region = rewrite code.

---

14. “WHY HERE?”

The current explanation system should expand from:

Why this hour?

to:

Why this place?

For a catch or recommendation, explain the strongest contributing factors:

- depth
- structure
- SST
- current
- wind
- wave state
- time
- species preference
- personal history
- similar successful conditions

Where enough personal data exists, communicate meaningful similarity such as:

“Similar to 6 previous successful catches.”

Do not fabricate similarity when sample size is insufficient.

---

15. PERSONAL FISHING INTELLIGENCE

Preserve the existing safeguards:

- minimum sample thresholds
- shrinkage
- cross-validation
- learning brakes

Do not let tiny datasets dominate recommendations.

Build toward:

Personal Forecast

and:

Why did I catch here?

Personal intelligence should progressively answer:

- Where do I personally succeed?
- Under which wind?
- At what depth?
- At what time?
- With which species?
- With which technique?
- Under which water conditions?
- What worked recently?
- What resembles my successful trips?

The system should distinguish:

community knowledge

from:

my personal evidence.

---

16. TRIP SUMMARY

After a trip, provide a useful summary:

What worked

- location
- time
- species
- technique
- conditions

What did not

- poor periods
- poor conditions
- unsuccessful techniques

What to try next time

Only where evidence supports the recommendation.

Include confidence.

The goal is to turn each trip into better future intelligence.

---

17. FISHING MODE

Fishing Mode should become the primary operational interface while on the water.

It should be calm and extremely simple.

Large actions:

- Fish
- Lost
- Mark Spot
- Anchor
- MOB
- Voice

Also surface live context where useful:

- current depth
- current
- score
- wind
- wave
- return time
- distance from port
- safety state
- trolling speed

Do not overload the screen.

The user should be able to operate it with minimal attention.

---

18. VOICE LOG

Expand voice logging so that natural fishing speech can capture structured information.

Examples:

- fish species
- weight
- location
- depth
- technique
- bait/lure
- lost fish
- mark spot

Where speech recognition is unavailable offline:

- queue the event
- process it when connectivity returns
- never lose the user's record

---

19. NAVIGATION

Navigation should account for fishing-specific safety.

Improve route planning to:

- avoid shoals/dry areas
- respect known hazards
- provide deviation warning
- provide simple course correction
- show ETA
- maintain distance from ports
- incorporate wind/current correction where reliable data exists

The route engine should not blindly treat the sea as an empty plane.

---

20. OFFLINE FIRST

Improve the existing offline system.

Complete:

- area download
- tile quota
- storage visibility
- cleanup
- cache management
- forecast caching
- real sync queue
- offline-created records
- safe replay when connection returns

The user should know:

what is available offline

before leaving shore.

---

21. DATA QUALITY

Every important environmental value should be able to communicate its state:

- Verified
- Estimated
- Missing
- Stale

Also retain source metadata where appropriate:

{
  value,
  source,
  timestamp
}

Do not present stale data as live.

Do not silently substitute unreliable values.

---

22. PERFORMANCE

Work toward the planned performance target:

<3 seconds startup

and improve Map performance from the existing baseline.

Priorities:

- minify/defer build assets
- reduce first-load JavaScript
- lazy-load non-critical code
- separate photos/help assets
- optimize map markers
- use canvas where appropriate
- optimize provider calls
- cache weather by cell
- avoid unnecessary repeated calculations

Do not sacrifice correctness for benchmark numbers.

---

23. OUTDOOR READABILITY

This is a fishing application.

Sunlight readability is not cosmetic.

Ensure:

- minimum 12px text
- contrast ≥4.5:1 where applicable
- buttons ≥44px
- strong selected states
- readable secondary text
- no low-contrast gray-on-gray information
- no tiny map controls

Validate on real devices in daylight.

---

24. GLOBAL COVERAGE

Alkyon is global.

Do not design the architecture as Cyprus-only.

Improve global coverage through:

- GEBCO/depth coverage messaging
- regional data packs
- species packs
- regional rules
- timezone-aware notifications
- localized content
- provider abstraction where needed

If data does not exist in a region:

tell the user clearly.

Do not imply false precision.

---

25. TIMEZONES

All user-facing times must respect the user's relevant local timezone.

This applies to:

- forecast
- best time
- sunrise/sunset
- tides
- alerts
- push notifications
- trip times
- historical records
- personal analytics

Push schedules must follow the user's timezone.

---

26. IMPORTS

Keep the existing broad import capability.

Improve architecture with a parser registry rather than scattered parsing logic.

Support existing formats and make future formats easier to add.

Imports should preserve:

- location
- time
- depth
- temperature
- catches
- route
- relevant metadata

Where data is unavailable:

mark it as unavailable rather than inventing it.

---

27. COMMUNITY

Community intelligence should remain privacy-aware.

Future community intelligence can use:

- anonymous aggregates
- k-anonymity
- “friends only” privacy levels
- cell-based aggregation
- species statistics
- sea reports

Do not expose exact private locations.

Do not use small samples to imply certainty.

ML/community modeling should wait until enough real data exists.

---

28. WATCHES

Maintain secure integration for:

- Apple Watch
- Wear OS
- Garmin where applicable

Priorities:

- secure pairing
- expiring codes
- rate limits
- versioned watch payloads
- reliable sync
- relevant fishing/safety information

Do not make the watch dependent on executing uncontrolled remote source code.

---

29. RELEASE / STORE READINESS

Do not release until the core product is complete.

Prepare:

Google Play

- closed testing requirements
- required tester duration
- questionnaire
- Data Safety
- screenshots
- store metadata
- policy compliance

Apple

- App Privacy
- App Store registration
- metadata
- screenshots
- TestFlight
- review requirements

Prepare everything, but do not publish without explicit approval.

---

30. ARCHITECTURE

Preserve the current vanilla JS / PWA / Capacitor architecture unless a specific technical reason requires otherwise.

Do not perform a framework rewrite.

The intended architecture is:

forecast.js
    ↓
AlkyonScore
    ↓
reasons + confidence
    ↓
Home
Map
Best Spots
Fishing Mode
Personal Intelligence
Trip Summary
Watch

The intelligence layers should build on the same core.

Do not create separate competing scoring systems.

---

31. CODE ORGANIZATION

Over time:

- reduce global IIFE dependence
- gradually move toward ES modules
- split oversized map code
- maintain clear domain boundaries
- create parser registry
- centralize configuration
- avoid duplicated business logic

This is a gradual refactor.

Do not stop product development for a large rewrite.

---

32. I18N

Keep localization scalable.

Use translation keys/catalogs rather than hard-coded strings when expanding beyond the current languages.

Do not introduce a large localization rewrite unless needed for the actual launch requirements.

---

33. COMMUNITY INTELLIGENCE — FUTURE P3

This is deliberately later.

Once sufficient real data exists, investigate:

- anonymous aggregate patterns
- k-anonymity
- privacy-preserving statistics
- species/location trends
- environmental success patterns
- ML only where justified by real data

Do not build speculative ML now.

---

34. WHAT MUST NOT BE LOST

Preserve the strongest existing differentiators:

- explainable score
- one forecast logic
- personal learning safeguards
- Best Spots
- species intelligence
- Fishing Mode
- voice logging
- safety
- sounder/import integrations
- offline functionality
- watch support
- personal fishing history

The objective is to make these systems more reliable, unified and understandable, not replace them.

---

35. PRODUCT UX PRINCIPLE

Every important screen should answer:

DATA

What is happening?

INTERPRETATION

What does it mean?

RECOMMENDATION

What should I do?

ACTION

What is the next thing I can do?

Avoid making the fisherman interpret raw data himself.

---

36. DEFINITION OF PRODUCT COMPLETE

Alkyon is NOT product-complete merely because:

- it builds
- tests pass
- it is in TestFlight
- it is in Play testing
- the release checklist exists

Alkyon is product-complete when the major planned areas are implemented:

Home / Forecast
Unified Score + Confidence
Map
Best Spots
Species Intelligence
Personal Intelligence
Why Here
Fishing Mode
Safety
Voice
Navigation
Offline
Data Quality
Performance
Global readiness
Privacy / Security

After that, only validation, minor bugs, polish and release requirements should remain.

---

37. EXECUTION ORDER

Use this order unless the current codebase proves another dependency is required:

PHASE A — TRUST

P0 reliability, sync, privacy, security, safety.

PHASE B — INTELLIGENCE CORE

AlkyonScore, confidence, configuration, tests.

PHASE C — ANSWER FIRST

Home, best time, best nearby spot, why, primary action.

PHASE D — MAP + BEST SPOTS

Map interpretation, Best Spots, confidence, best time, species.

PHASE E — FISHING MODE + SAFETY

Operational interface, logging, navigation and safety.

PHASE F — PERSONAL INTELLIGENCE

Personal patterns, Why Here, Trip Summary.

PHASE G — DATA QUALITY

Verified / Estimated / Missing / Stale.

PHASE H — OFFLINE / PERFORMANCE / GLOBAL

Offline reliability, performance, timezone, global data and packs.

PHASE I — FINAL UX

Outdoor readability, clarity, hierarchy, responsive polish.

PHASE J — RELEASE GATE

Store requirements, testers, privacy, screenshots and final validation.

Do not release before Phases A–I are product-complete.

---

38. FINAL EXECUTION RULE

For every task:

1. Inspect first.
2. Verify current state.
3. Reuse existing implementation.
4. Make the smallest safe change.
5. Test it.
6. Fix regressions.
7. Continue.

If an item is already complete:

leave it unchanged.

If an item requires real-world validation:

finish the code and preparation, then mark the validation honestly.

If an item requires new user data:

build the system correctly and handle insufficient data honestly.

If an item is speculative:

do not build it unless it is required by this plan.

---

FINAL REPORT

After the entire pass, report:

COMPLETED

All major product work completed.

ALREADY COMPLETE

Important systems verified and intentionally not changed.

STILL OPEN

Only genuinely unfinished items.

REAL-WORLD VALIDATION

Device, sea, watch, GPS and store requirements.

DATA DEPENDENCIES

Items that require additional real user data.

TEST RESULTS

Exact results.

PRODUCT COMPLETENESS

Choose exactly:

MAJOR PRODUCT WORK REMAINING

or

PRODUCT-COMPLETE — ONLY VALIDATION / MINOR POLISH REMAINING

RELEASE STATUS

Do not release.

State whether the app is:

NOT PRODUCT-COMPLETE

or

PRODUCT-COMPLETE — READY FOR FINAL VALIDATION

or

READY FOR RELEASE APPROVAL

---

FINAL PRINCIPLE

Build the complete Alkyon first.

Make it trustworthy.

Make it understandable.

Make it useful on the water.

Make it global.

Validate it in the real world.

Then release it.

Do not use the release as the beginning of the unfinished product.