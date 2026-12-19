# Peak — Habit Loop Spec

Draft, 2026-12-19. How Peak makes showing up feel good and easy to keep doing: the session-end reveal, widget
states, streak rules with repair, and a weekly league. Builds on `VISION.md` (the coach, the first-month ramp,
if-then slots) and `RESEARCH.md` (cited as R§n). Where a rule here changes `SPEC.md`, it says so.

Ground rules, from the research and Peak's own decisions:

- **Reward showing up, not volume.** Nothing here pays out for training beyond the plan; that is how
  gamification turns into XP farming and overtraining.
- **The bar to keep the streak is tiny; the plan is separate.** Duolingo's biggest measured streak win was
  letting one lesson keep the streak, apart from the daily goal (D14 retention +3.3%).
- **A broken streak never shows a zero.** Showing a broken streak lowers later effort; being able to repair one
  softens that (Silverman & Barasch 2023).
- **Honest, never guilt.** Widget and reminder copy follows the coach rules in `VISION.md`: name the behavior,
  give a way forward, no panicked mascot and no passive-aggression.
- **No public or social leaderboards** (SPEC Decision #9). The league field is your own past weeks.

## Where it lives

| Screen | What changes |
|---|---|
| `ActiveSession` | Live PR banner when a set is checked; Finish opens the reveal instead of closing |
| **New `SessionComplete` overlay** | The four-beat reveal below, shown after `finishSession()` commits |
| `Log` → `WeeklyAgenda` card | Plan-day streak replaces the active-day streak; at-risk and repair states; league row |
| **New Monday reveal overlay** | Last week's league result and this week's target, on the first open of the week |
| `Log` → league page (from the league row) | This week's standing against your past weeks |
| `Score` → `MomentumBadge` | Shows the plan-day streak (momentum stays off the Peak Score, §2.7) |
| `Improve` | Coach entry for streak pause (sick/injured) and restart dates |
| Home-screen widget (needs a mobile target) | The widget states below. Peak ships as Tauri desktop only today, so the same states drive the `WeeklyAgenda` header until a mobile target exists |

## 1. Session-end reveal

`finishSession()` commits the session, then opens `SessionComplete`. Each beat comes in staggered
(~120 ms apart, a light spring) and numbers count up. Tapping skips to the end; a single **Done** button closes it.
A normal session takes about 4 seconds; a milestone takes longer.

1. **The work.** Duration, sets, volume (or distance and pace), counting up.
2. **Records.** One card per PR with a medal: est. 1RM, heaviest set, rep PR, longest run, fastest pace
   (reuses the PR logic in `engine/exerciseDetail.ts`). With no PR, show the best **vs. last time** deltas
   ("Bench +2.5 kg, Rows +1 rep"). With no history: "Baseline set. Next time we compare." Never an empty beat.
3. **Streak.** Only when this session completes today's plan day: the number ticks up and today's dot fills in
   the week strip. Milestone days (3, 7, 14, 30, 66, 100, 365) get the large version and a share card. They are
   weighted early because 2→3 days is a 50% jump and 200→201 is 0.5%; 66 days is the median time for a habit to
   become automatic (R§1).
4. **Progress and the coach.** The week's on-plan ring (e.g. 3/4) and the current milestone bar move forward,
   followed by one coach line drawn from the data ("Third session this week. That's the most since you
   started."). The milestone bar starts from the real intake baseline, never from empty, so the user can see
   how far they've come (goal gradient), and never from made-up data (Decision #10).

Big motion (full-screen, particles) is reserved for PRs and milestones so it keeps meaning something. A normal
session gets the staggered cards only.

**During the session:** when a checked set is a PR, a banner slides down ("New est. 1RM · Bench 102.5 kg"),
with one haptic (`navigator.vibrate`, already used for the rest timer). It can be turned off in settings.

## 2. Streak rules (plan days, with repair)

The unit is the **plan day**, not the active day. A daily active-day streak, which `engine/consistency.ts`
computes today, pushes people to train every day. That is the wrong habit for lifting or running.

| Day type | Counts when |
|---|---|
| Training day (from the weekly plan) | Any finished session, including the backup slot, with at least 1 completed working set or 10 minutes of cardio. Any length, any routine. |
| Rest day | Automatically. Rest is part of the plan. |
| No plan yet | Any session counts; up to 2 non-training days in a row count as rest. |

**At risk, then repair, not broken:**
- A missed training day moves the streak to **at risk** (amber, hourglass) for 48 hours. A make-up session in that
  window repairs it, and the streak continues as if nothing happened. This is the if-then backup slot from
  `VISION.md`, given a deadline.
- **Passes:** keeping a 7-day streak banks one pass, with at most 2 banked. A pass is used automatically when a
  repair window closes without a make-up. Passes cost nothing; this is not a store item. Duolingo found that
  allowing 2 freezes instead of 1 raised DAU without more days off.
- **Pause:** sick, injured or travelling, the user tells the coach (from `Improve`), and the streak freezes for
  up to 14 days. Paused days don't count either way.

**When it does break:** don't show a big zero. Show "Longest: 34 days. Your next session starts a new streak,"
and the coach offers a fresh-start date (next Monday or the 1st, R§3). The longest streak stays visible.

**Spec change:** `ConsistencyTrack.currentStreakDays` becomes plan days, and `longestStreakDays` follows suit.
Add `streakState` and `passes` (below). The momentum formula in §2.7 is unchanged and simply reads the new
streak. Update `SPEC.md` §2.7 and `engine/consistency.ts` and its tests together.

## 3. Widget states

One glance answers "what does today ask of me, and is it done?" The coach speaks in Peak's voice, without a
mascot. States, in priority order:

| State | When | Shows |
|---|---|---|
| PR today | A PR was logged today | The PR, plus the streak |
| Done | Today's plan day is complete | Filled ring, "Done · next: Thu Legs" |
| Rest day | Plan rest day | "Rest day · counts toward your 12-day streak", tonight's sleep target |
| Up next | Training day, before the slot | "Push · 45 min · 6:00 pm" |
| Backup | Past the slot, not done | "Backup: 20 min after 8 pm" (the if-then backup) |
| At risk | Last 3 h of the day, or inside a repair window | Amber, hourglass: "20 minutes keeps your 12-day streak" / "Make up Tuesday by Thu" |
| Fresh start | Streak broke | "Fresh start Monday · Longest 34 days" (no zero) |

Copy rotates from a small set of templates per state, with no line repeated within 3 days (new lines persuade
better, Duolingo's bandit work). Tapping the widget opens the session for today's plan, or the backup.

**The one reminder** reads the same state. At most one push on a training day, at the backup slot time if the
session isn't done, plus at most one at-risk push in the final 3 hours. Never on rest days. After 7 ignored
reminders in a row, stop and say so plainly: "Reminders are off for now. Turn them back on in Settings."

## 4. Weekly league (against your own weeks)

The field is **you this week against your last 8 weeks** ("Week of Dec 1", ...). No other people are in it, so
Decision #9 holds, and the competitor is still your past self.

**Points** go only to work the plan asked for, so training more than the plan can't win:

| Earns | Points |
|---|---|
| Planned session done | 10 |
| Done in the backup slot or as a repair | 8 |
| PR | 5 (max 3 per week) |
| Protein target hit (if the user committed to nutrition) | 2 / day |
| Sleep target hit | 2 / day |
| Sessions beyond the plan | 0 |

Points scale with the plan, so the first-month ramp in `VISION.md` raises the bar week by week on its own.

**Tiers:** Trailhead → Switchback → Ridge → Summit → Peak. Finishing in the **top 3 of your 9 weeks** promotes
one tier; the **bottom 3** demotes one (never below Trailhead). Peak has no promotion: you stay by finishing in
the top 3. Ties go to the higher on-plan rate.

**During the week** (`WeeklyAgenda` row, league page): a live standing with the promotion line, e.g. "4th of 9.
One more session passes Week of Nov 24." No countdowns that create pressure.

**Monday reveal** (first open of the week, fresh-start effect R§3): last week's place and tier change, one
coach line, and this week's target ("4 sessions beats 6 of your weeks"). If last week was empty, skip the
ranking and open on the fresh start.

With fewer than 3 past weeks, show the standing but promote on any on-plan week, so the first month still
moves up.

## Data additions (sketch)

```ts
type StreakState = "on" | "at_risk" | "paused" | "broken";

// ConsistencyTrack (SPEC §2.7) gains:
streakState: StreakState;
repairDeadline?: string;          // ISO; set while at_risk
passes: number;                   // 0–2 banked
pausedUntil?: string;             // set by the coach on request

type LeagueTier = "trailhead" | "switchback" | "ridge" | "summit" | "peak";
type LeagueWeek = {
  weekStart: string;              // local Monday "YYYY-MM-DD"
  points: number; onPlanRate: number;
  rank?: number;                  // among this week + last 8, set at week close
  tierBefore: LeagueTier; tierAfter?: LeagueTier;
};
```

All of it is derived on-device from sessions, the weekly plan and daily logs. It is exported in
`exportContext()` so the coach can talk about it (Decision #16).

## Build order

1. **Plan-day streak + repair + passes** in `engine/consistency.ts`, with tests. Everything else reads it.
2. **Session-end reveal + live PR banner.** This touches the most sessions and needs no new data.
3. **Weekly league + Monday reveal.**
4. **Widget**, once Peak has a mobile target. Until then, its states drive the `WeeklyAgenda` header.

## Measure

On-device, per `RESEARCH.md` "Prove it": 28-day consistency, repair-window use and success rate, how often passes
are used, what users do after a break (return within 7 days?), and whether a promoted week is followed by an
on-plan week.

## Open questions

- **A friends league** (opt-in, people you invite) would mean lifting Decision #9. It is not specced here.
- Whether the share card on milestones should exist at all, given Peak is private-first.
- Exact cardio minimum for a training day (10 minutes is a placeholder).
