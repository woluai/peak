# Peak — Coaching Vision

Product direction set by the owner on 2026-12-19. Where this conflicts with `SPEC.md`, this document wins
(see "What changes in the spec" below). `SPEC.md` still governs scoring math, normalization and the data
contract. The evidence behind the loop below is in `RESEARCH.md` (cited as R§n).

## North star

**The ultimate fitness app: everything someone needs to achieve their fitness goal, in one place.** If a user
has to open another app to reach their goal (a run plan, a lifting log, a food tracker, a sleep tracker), Peak
has a gap.

## The vision, in one paragraph

Peak is an AI coach that gets you to a goal. It starts by learning **what you want** and **how much you can
commit**, then builds a plan with a **milestone** and an honest **expectation** of what you'll achieve by then.
The plan covers the three things that decide the result — **exercise, nutrition and sleep** — and the app tracks
all three, because a plan it cannot measure is a plan it cannot keep. When you fall off the routine, the coach
notices and **adjusts the plan** instead of letting it die. Everything works toward a long-term goal, up to
maxing out your lifetime potential, but the day-to-day experience is about **improvements and short-term wins**.

## The coach keeps it real

The coach is honest about whether the user will reach the goal. If the user isn't doing what the goal takes,
it says so plainly, with the numbers:

> "You've trained 2 of 4 planned days for three weeks and averaged 70 g protein against 150 g. At this rate you
> won't run the marathon on April 12. Either we get back to 4 days, or we move the goal to the fall half."

Rules:

- **Truth over comfort.** Never call a plan on track when the data says it isn't. Never soften an expectation
  to keep the user happy.
- **Specific, not vague.** Say what's missing and by how much, taken from the tracked data.
- **Honest, not shaming.** Talk about the behavior and the outcome, never the person's worth. No guilt-trip copy.
- **Always a way forward.** Every hard truth comes with the choice: do what the goal takes, or change the goal
  or date to match what the user will actually do.
- **Plans the user can actually do.** If the user keeps choosing less, the coach re-plans around what they
  really do and tells them what that will realistically produce. It doesn't pretend the original goal is
  still on.
- **Up front, too.** At intake, if the commitment can't reach the goal by the date, the coach says so before the
  plan starts.

## Self-improvement as a game

Set by the owner on 2026-12-21: getting fitter should feel like a game, the way Duolingo does it for languages.
Everything breaks down into **stats with clear goals and objectives**, and progress is always in view. The references
are Solo Leveling (a status window you raise by training) and Classroom of the Elite (a grade for every attribute),
but **only for physical ability**.

Built on 2026-12-21 from the owner's go-ahead on the recommended mocks. The rules live in `src/engine/game.ts`, the look in
`DESIGN.md`, and every screen is on `/views.html`.

- **A grade is what your body can do.** Each stat gets E, D, C, B, A or S from its existing 0–100 score: D from 20,
  C from 40, B from 55, A from 70, S from 85. On a lift, 97%, 80%, 50%, 20% and 5% of people who train reach them, at your
  sex, height and age ([`STANDARDS.md`](STANDARDS.md), 2026-12-23). On every other test it's about the top 42%, 18%, 7%, 2%
  and 0.5% of all people of your sex, height and age. Work alone never raises a grade; ability does.
- **Grades are the whole game. There are no levels, points or XP** (owner's call, 2026-12-21: first no visible XP, then
  no levels either). Nothing is counted for work done, shown or hidden, so the game never pays anyone to overtrain.
- **Stats:** Strength, Power, Endurance (reps), Stamina (distance), Speed, Mobility. Balance and Agility later.
- **Objectives** are the plan cut into things you can finish today. Each names the stat it trains and ticks itself off
  from what was logged.
- **The letter follows the score, whatever the evidence:** a test, logged sets, or a run of 3 km or more. A stat's score
  is the average of its tests, so passing one may not lift the stat's letter.
- **A grade test is how you settle it.** It opens within three points of the next grade, never earlier, so nobody attempts
  a lift they aren't close to. Missing it costs nothing.
- **A missed day can be made up** within two days and counts the same toward the week.
- **No punishment.** No penalty workouts, no guilt. An old grade reads "needs a retest" and keeps its
  letter. Grades stay private and are never ranked against friends (SPEC Decision #9).
- **Most sessions move nothing, and the app says so.** They still count toward the week.

Settled while building:

- **Bodies aren't graded.** It isn't an ability, and grading bodies does harm. Weight and body fat are goals instead (owner's
  call, 2026-12-23): they change, and they're yours to change, so they also can't be what a lift is compared by. They sit at
  the bottom of Stats, beside what's healthy for you.
- **Stamina, Speed and Mobility are on** (`DIMENSION_ENABLED`), and cardio can be logged and planned again.
- **Shoulder mobility is not a graded test:** an S would need a joint angle nobody has.

Still open:

- **S isn't equally hard everywhere.** Lifts were calibrated on 2026-12-23: for a man of 31 at 178 cm it takes a 159 kg bench
  press, which 1 in 20 people who train can do. Runs, jumps, holds and mobility weren't: it still takes a 14:16 5 km, which
  is national class.
- These letters replace the tier names in SPEC §2.3 on Today and Stats; Plan and Coach still use the names.

## Who it serves

Anyone with a concrete physical goal, at any commitment level:

- "I want to run a marathon."
- "I want to do a muscle-up."
- "I want to bench 225." / "I want to get to 15% body fat."
- "I want to be the fittest I can be." (open-ended potential maxing; the Peak Score is the yardstick)

## The coaching loop

```
Intake ──► Plan ──► Track (daily) ──► Review (weekly) ──► Adapt ──┐
  ▲                                                               │
  └────────────── milestone reached → next milestone ◄────────────┘
```

### 1. Intake — goal and commitment

The coach asks, conversationally, for the minimum it needs to plan:

| Input | Why the plan needs it |
|---|---|
| Goal (free text → typed goal, see below) | What we're working toward |
| Target date, if any (race day, event) | Fixes the end of the timeline |
| **Commitment**: training days/week, minutes/session | Sets the volume the plan may prescribe |
| **Commitment**: long-session allowance, for endurance goals (day + max time, e.g. Saturdays up to 2 h 30) | Long runs or rides outgrow a normal session; this caps them separately and sets how long the longest one can be |
| **Commitment**: nutrition willingness (none / hit protein / full calorie target) | Sets how strict nutrition targets are |
| **Commitment**: sleep window the user can actually protect | Sets the sleep target |
| Current level (a short baseline test or recent logs) | Starting point for the milestone ladder |
| Equipment, injuries, sports already played | Constrains exercise selection |
| Build (sex, height, age, bodyweight) | Normalization and nutrition math (already in `BuildProfile`) |

Commitment is a first-class, editable record, not a one-time answer. It is what the coach re-negotiates when
the user falls off.

The coach also sets the expectation that the first two months are about making training automatic, not about
big numbers (habits take a median of ~66 days, R§1).

### 2. Plan — milestone and expectation

From goal + commitment + baseline, the coach produces:

- **A milestone ladder** from today to the goal. The first milestone is close (2–6 weeks) so there is a win soon.
- **The current milestone with an expectation**: what the user should hit by a date *if they keep the
  commitment*, stated as a range ("8–10 strict pull-ups by Feb 15"), never false precision. Uses the existing
  `proj/1` discipline: no trend → no fabricated ETA.
- **A weekly plan** across the three pillars:
  - Exercise: sessions on the user's chosen days (extends today's `WeeklyPlan`).
    - **Each session has a when and where, plus one backup slot** ("if I miss the morning, 20 minutes after
      work"). If-then plans raise follow-through (R§2).
    - Strength work progresses from logged RIR/RPE, and the plan tracks **weekly hard sets per muscle**
      against a range for the goal (R§6).
    - **Single-run distance guard:** a run plan never prescribes a run more than 10% longer than the longest run
      in the last 30 days. That spike is the clearest running-injury signal in the evidence; weekly-mileage
      rules are not (R§7). Run intensity is mostly easy, tuned to experience.
    - **The long run has its own time budget.** It is capped by the long-session allowance, not by minutes per
      session, and every long run shows its expected duration next to its distance ("13.2 km, about 1 h 20").
      The allowance also bounds the peak long run (2 h 30 at easy pace ≈ 25 km); the coach says so when that
      peak is short of what the goal usually takes, and offers more time or a different goal.
  - Nutrition, per commitment level:
    - **Protein target from bodyweight**, ≈1.6 g/kg/day by default, adjustable. This is the "protein" level and
      the most valuable single nutrition target (R§8).
    - **Calorie target from adaptive expenditure** at the "full" level: the starting estimate comes from a
      formula, then it is recalculated weekly from logged intake and the smoothed weight trend. Never from
      watch calorie burn, which is too imprecise (R§8).
    - Body-composition goals change weight at **0.5–1% of bodyweight per week**; the coach flags faster loss.
  - Sleep: a nightly duration target and a consistent bedtime window, read passively where a device exists.

**The first month is built for consistency.** Early consistency is the strongest predictor of who is still
training a year later (R§1), so the first four weeks start **below the stated commitment**: e.g. 3 shorter
sessions when the user offered 5 long ones. Showing up is the first win. Frequency comes first, then session
length and volume grow while the streak holds. The milestone expectation is computed from the full commitment,
and the ramp is shown so the user knows why week 1 looks easy.

If the commitment is too low to reach the goal by the target date, the coach says so up front and offers the
trade: more commitment, a later date, or a smaller first goal. It never hides the gap.

### 3. Track — every pillar the plan depends on

The rule: **every expectation is tied to something the app measures.** That is what lets the coach tell a plan
that isn't working apart from a plan that isn't being followed.

| Pillar | Measured | Source |
|---|---|---|
| Exercise | Sessions, per-set weight/reps/RPE, cardio distance/time/pace, plan adherence | In-app logging (exists), HealthKit workouts |
| Nutrition | Daily calories, protein; **smoothed** bodyweight trend (daily weigh-ins) | Quick log in-app, or a photo estimate; HealthKit / smart scale for bodyweight. Imperfect logging still helps (R§8) |
| Sleep | Duration, bedtime consistency | HealthKit / Google Fit, passive first; manual entry fallback |
| Recovery | Per-muscle fatigue, resting HR | Derived from sets (exists, `engine/recovery.ts`), HealthKit |

Peak cannot guarantee results; it can guarantee that the plan's inputs are measured, so a missed milestone is
always explainable ("you trained 2 of 4 planned days and averaged 6.1 h sleep").

### 4. Review — weekly, and the short-term wins

Each week the coach reports, briefly:

- **Wins first**: PRs, streaks, pillar targets hit, milestone progress, Peak Score movement (structured
  `Attribution`, already specified).
- Adherence per pillar vs. the plan.
- Whether the current milestone is on track, ahead or behind.

### 5. Adapt — falling off is expected, not failure

The coach watches for drift and acts before the plan is abandoned:

| Signal | Example threshold (tunable) | Coach response |
|---|---|---|
| Single missed session | Any | Nothing beyond using the backup slot. One miss doesn't break a habit (R§1) |
| Pattern of misses | 2+ planned sessions missed in a week, or misses two weeks running | Check in; offer a shorter week or move sessions |
| Gone quiet | No log of any kind for 4 days | One low-friction nudge: "10 minutes today?" |
| Restart after a lapse | User returns or re-commits | Offer a clean restart on the next Monday or the 1st (fresh-start effect, R§3) |
| Nutrition drift | Under protein target 4 of 7 days | Simplify the target before raising it again |
| Weight trend off target | Weekly rate outside 0.5–1%, or faster than plan | Recalculate expenditure; adjust calorie target; flag too-fast loss |
| Sleep debt | Multi-night trend: week average 1 h under target. Never one bad night (R§9) | Lower training intensity; flag recovery and injury risk |
| Run spike | A logged run >10% longer than the longest in the last 30 days | Warn; hold the next long run at that distance before progressing |
| Ahead of plan | Milestone hit early | Pull the next milestone forward, raise the bar |
| Plateau | `isProgressionPlateau` (exists) | Change stimulus (variation, deload) |

Adjustments re-plan the **remaining** weeks and, if needed, move the milestone date. They never rewrite
history. Every change is stamped `authoredBy: "ai"` with a reason, so the user can see why the plan moved.

Adapting never means pretending: when drift puts the goal out of reach, the coach says so (see "The coach
keeps it real") before it offers the adjusted plan. A broken streak gets a fresh start, not a zero.

## Goal types

Today `GoalV3` targets a capability-tree node. The coach needs goals that are events and skills too:

| Kind | Example | Done when | Milestones decompose into |
|---|---|---|---|
| `capability` | Top 25% aerobic for my build | Leaf percentile ≥ target | Leaf percentile steps (exists) |
| `performance` | Bench 225, sub-25 5k | A logged result ≥ target | Intermediate numbers on the `proj/1` curve |
| `event` | Finish a marathon on Apr 12 | Event completed (date-bound) | Weekly volume + long-run ladder (10k → half → 30k → taper) |
| `skill` | First muscle-up | User marks it done (video optional) | Prerequisites: 10 strict pull-ups, 15 dips, chest-to-bar pull-ups, transition drills |
| `body_composition` | 15% body fat, or 74 kg | A measurement gets there (built 2026-12-23) | Bodyweight/BF% steps at a safe weekly rate (§3.6 floor guard applies) |
| `potential` | Be as fit as I can be | Never — rolling | Weakest tested leaf first (Decision #6 already makes this the efficient path) |

Skill and event goals are where the AI earns its place: it decomposes them into measurable prerequisites the
app can track.

## What changes in the spec

1. **Decision #15 is reversed.** The AI coach is the core of the product, not a deferred P4 layer. The
   AI-readiness contract in `SPEC.md §6` still applies and is now load-bearing: the coach reads `exportContext()`
   and writes only provenance-stamped `ai-suggested` intent.
2. **Scope widens from exercise to exercise + nutrition + sleep.** Decision #1 (capability over logging) holds:
   nutrition and sleep are tracked because the plan depends on them, not as standalone loggers.
3. **Goals become open-ended** (table above), and commitment becomes a stored, editable record.
4. Decision #18 (goals start empty) and #10 (no fabricated data) still hold: the coach creates goals and plans
   only from what the user tells it.

## Data additions (sketch)

```ts
type Commitment = {
  daysPerWeek: number; minutesPerSession: number;
  longSession?: { weekday: number; maxMinutes: number }; // endurance goals: Sat, 150
  nutrition: "none" | "protein" | "full";
  sleepTargetHours: number; bedtimeWindow?: { start: string; end: string }; // "22:30"
  updatedAt: string; provenance: Provenance;
};

type Milestone = {
  id: string; goalId: string; title: string;
  measure: { kind: "leaf" | "result" | "manual"; nodeId?: string; target?: Quantity };
  expectedBy: { low: string; high: string };   // range, never a single date
  state: "upcoming" | "current" | "done" | "moved";
};

type SessionSlot = {                         // if-then plan for one weekly session
  weekday: number; time: string; place?: string;     // "Tue 18:00, home gym"
  backup?: { weekday: number; time: string; minutes: number };
};

type DailyLog = {                            // one per localDay
  localDay: string;
  calories?: Quantity; protein?: Quantity;
  sleep?: { durationMin: number; bedtime?: string; source: "healthkit" | "manual" };
};

type PlanChange = {                          // why the coach moved the plan
  at: string; reason: string; signals: string[];
  before: unknown; after: unknown; authoredBy: "ai" | "user";
};
```

## What already exists to build on

- Per-set logging, sessions, weekly plan + adherence (`engine/weeklyPlan.ts`).
- Consistency/momentum track (`engine/consistency.ts`).
- Per-muscle recovery (`engine/recovery.ts`).
- Projection with plateau guard (`engine/projection.ts`) and progression/plateau hints (`engine/progressionHint.ts`).
- In-session coach suggestions (latest commit).
- Capability scoring and the Improve screen's "Top opportunities".

Gaps: intake/commitment, the first-month ramp, if-then session slots, goal types beyond `capability`,
milestones with expectations, the single-run guard, weekly sets per muscle, protein and adaptive calorie
targets, nutrition and sleep tracking, HealthKit ingestion, the drift detector, and a coach that
writes the plan (it answers and offers moves today).

## Suggested order

1. **Intake + the first month**: commitment record, typed goals, milestone ladder with expectations, the
   consistency-first ramp, and if-then session slots with a backup. Real LLM coach for intake and plan
   generation only. This comes first because the first 28 days decide retention.
2. **Training rules**: single-run distance guard, RIR/RPE-driven progression (extends `progressionHint.ts`),
   weekly sets per muscle.
3. **Nutrition + sleep** (food log, protein and adaptive calorie targets built 2026-12-26, [`FOOD.md`](FOOD.md)): HealthKit sleep and bodyweight with a smoothed trend; protein target from bodyweight;
   quick calorie/protein log; adaptive expenditure (needs 2–3 weeks of intake + weight data before it's
   trustworthy, so it starts from a formula estimate).
4. **Weekly review + drift detection**: wins first, adherence per pillar, pattern-based misses, fresh-start
   restarts, trend-based sleep and weight adjustments.
5. **Goal libraries**: marathon and muscle-up as the two reference templates, then generalize.

From step 1, record Peak's own outcomes (28-day consistency, retention, milestone hit rate vs. the predicted
range, what users do after a blunt coach message), as RESEARCH.md's "Prove it" section describes.

## Open questions

- ~~Which model runs the coach, and does Peak call it through the Wolu gateway (unified-api)?~~ **Through Wolu (2026-12-26)**, with Qwen4 on the person's own computer when it's on, else Claude Sonnet 5.6 at low effort on their plan. Haiku 5.5 got the plan's days wrong in 3 of 6 tries; Sonnet in none, as fast.
- ~~Nutrition depth: calories + protein only, or full macros?~~ **Both, your choice (2026-12-26):** full macros, protein alone or no targets ([`FOOD.md`](FOOD.md)). Photos too: a model estimates, you check, then it's logged.
- Wearables beyond HealthKit/Google Fit (Garmin, Whoop, Oura)?
- ~~Should ethnicity be a covariate?~~ **No (2026-12-23).** At the same age and height, American groups differ from the average
  in grip strength by 7% at most, and people within one group by about 16%. See [`STANDARDS.md`](STANDARDS.md).
