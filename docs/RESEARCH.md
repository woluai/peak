# Peak — What the evidence says gets results

Research pass, 2026-12-19. Question: what does the evidence say decides whether someone reaches a fitness goal,
and which features must Peak have to make that likely? Companion to `VISION.md`.

Read the strength of evidence column honestly: much of fitness behavior research is observational, small or
heterogeneous. Where it's thin, the feature is still worth building only if it's cheap or the downside is low.

## The short answer

Results come from **showing up consistently for months**, doing **progressively harder training**, eating
**enough protein** at the **right calorie balance**, and **sleeping enough**. The first is by far the hardest
and the one most apps fail at: in a 389,481-user strength app cohort, only **10% of beginners** were still
training at 12 months, and the single strongest predictor of who stayed was **how consistent they were in their
first 28 days**.

So Peak's job, in priority order:

1. **Win the first month.** Make early consistency easy, even at the cost of a less ambitious start.
2. **Close the loop.** Goal → plan → track → feedback, every week. The combination works; the parts alone are weak.
3. **Handle lapses without letting one become a quit.**
4. **Prescribe training that actually progresses**, and keep runners out of injury.
5. **Get protein, calories and sleep right**, measured from data that's actually accurate.

## Findings

### 1. Adherence is the main problem

| Finding | Strength | Source |
|---|---|---|
| 389,481 Fitbod users: 12-month adherence 10.1% (beginners), 18.3% (intermediate), 25.8% (advanced). Median dropout at 19 weeks for beginners. | Large cohort, observational | [Fitbod cohort](https://pmc.ncbi.nlm.nih.gov/articles/PMC13500638/) |
| Active days in the **first 28 days** was the strongest dropout predictor (HR 0.73 per SD at week 11), fading over time. Demographics mattered less. | Large cohort | same |
| Authors' advice: build a sustainable weekly routine over ambitious schedules; **frequency first, then session length**; reinforce early consistency in onboarding. | Expert recommendation | same |
| Habits take a median of ~66 days to become automatic, ranging 18–254 days. **One missed day didn't hurt**; repeated misses did. | Small study (96) | [UCL / Lally](https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit) |

**So Peak needs:**
- An onboarding month designed for consistency: the first plan **starts below the stated commitment** (e.g. 3 short
  sessions if the user says 5 long ones) and grows as streaks hold.
- Frequency before volume: count "showed up" as the primary early win.
- Expectation-setting at intake: "the first 2 months are about making this automatic."
- The drift detector should react to **patterns of misses**, not a single missed day.

### 2. The control loop: self-monitoring + goals + feedback

| Finding | Strength | Source |
|---|---|---|
| Component network meta-analysis of 130 mHealth RCTs: **self-monitoring** and **gamification** had the clearest positive effects on activity (small). Feedback alone was uncertain. | Meta-analysis | [Bayesian CNMA](https://pmc.ncbi.nlm.nih.gov/articles/PMC13834829) |
| Feedback: d ≈ 0.29 for activity, largest when **combined with goal setting**. | Meta-analysis | [IJBNPA 2023](https://link.springer.com/article/10.1186/s12966-023-01555-6) |
| Self-monitoring paired with goal setting + feedback beats self-monitoring without them; feedback alone shows no benefit. | Meta-review | [Self-regulation meta-review](https://pmc.ncbi.nlm.nih.gov/articles/PMC7571594/) |
| Specific, difficult goals beat "do your best" (meta-analytic d .42–.80), **up to the point a goal becomes unachievable** or commitment lapses. For new complex skills, **learning goals** beat outcome goals. | Decades of meta-analyses | [Locke & Latham 2002](https://goal-lab.psych.umn.edu/orgpsych/2020/readings/5.%20Motivation/Locke%20&%20Latham%20(2002).pdf), [2006](https://home.ubalt.edu/tmitch/642/Articles%20syllabus/locke%20latham%20new%20dir%20GS%20curr%20dir%20psy%20sci%202006.pdf) |
| If-then plans ("if it's 6pm Tuesday, then I go to the gym") raise follow-through: g ≈ 0.31 for physical activity, smaller after bias correction. | Meta-analyses | [Implementation intentions](https://pmc.ncbi.nlm.nih.gov/articles/PMC8149892) |

**So Peak needs:**
- The full loop in one place (this is the VISION.md loop; the evidence says don't ship any piece without the others).
- Goals that are **hard but achievable** for this user's commitment, which is exactly the "keep it real" coach:
  the coach's job is to keep the goal in the achievable-but-hard band and say so when it leaves it.
- For skill goals (muscle-up), **process milestones** (prerequisites, drills) rather than just the outcome.
- **If-then planning** baked into the weekly plan: each session has a when and where, plus one backup
  ("if I miss the morning, 20 minutes after work").
- Small gamification is supported (streaks, milestones). Public leaderboards stay out (SPEC Decision #9).

### 3. Lapses, restarts and how the coach talks

| Finding | Strength | Source |
|---|---|---|
| Relapse-prevention theory (Marlatt's abstinence violation effect): how a person interprets a slip decides whether it turns into a relapse; a harsh, global reading ("I've blown it") leads to more lapses. | Theory, widely used clinically | [Schumacher 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5794568) |
| But in that diet study, **lower** momentary self-criticism predicted more same-day lapses. Self-compassion vs. self-criticism is **mixed**. "What-the-hell" spirals usually last a day. | Mixed, small | same, [Time / Polivy](https://time.com/archive/6933047/why-falling-off-the-wagon-isnt-fatal) |
| **Fresh start effect**: gym visits jump at new weeks, months, years and after birthdays. Starting commitments on a Monday beats a Thursday. | Field data | [Dai, Milkman & Riis 2014](https://faculty.wharton.upenn.edu/wp-content/uploads/2014/06/Dai_Fresh_Start_2014_Mgmt_Sci.pdf) |
| Autonomy-supportive coaching is strongly linked to autonomous motivation (ρ ≈ .39), which predicts long-term exercise; controlled motivation doesn't. | Meta-analyses | [Autonomy support MA](https://findanexpert.unimelb.edu.au/scholarlywork/1631145-autonomy-support-in-sport-and-exercise-settings--a-systematic-review-and-meta-analysis), [SDT review](https://pmc.ncbi.nlm.nih.gov/articles/PMC3441783/) |

**So Peak needs**, and this sharpens how the coach keeps it real:
- **Blunt about the behavior, never about the person.** "You trained 2 of 4 days" (specific, fixable), never
  "you're not committed" (global, about the person). Mixed evidence on self-criticism supports being honest
  about the miss; relapse-prevention theory warns against making it about who the user is.
- **Choice with every hard truth.** Autonomy support means the user picks the next step; the coach states the
  consequences of each option honestly.
- **Restart on a fresh-start date.** After a lapse, offer a clean restart tied to the next Monday or the 1st.
- Never let a streak reset feel like losing everything (see Lally: one miss doesn't break a habit).

### 4. Coaching: human, app, AI

| Finding | Strength | Source |
|---|---|---|
| Adding phone coaching to a Fitbit app didn't raise activity over the app alone (12 months, veterans). | RCT | [Stay Strong](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC7435619/) |
| Dietitian coaching raised engagement but not weight loss beyond a personalized platform. | RCT | [JMIR 2020](https://www.jmir.org/2020/11/e17494) |
| A smartphone weight-loss meta-analysis found only app + intensive human coaching or feedback gave significant loss at 3 and 6 months. | Meta-analysis (abstract only, not opened) | via search summary |
| Voice AI coaching (smart speaker) increased activity vs. control; the text-message version didn't. | Small RCT | [PATH trial](https://www.nature.com/articles/s41746-021-00539-9) |
| An LLM exercise partner gave **steadier encouragement and a more reliable working alliance** than human peers; humans gave stronger social presence. | Preprint RCT (280) | [arXiv 2602.01918](https://arxiv.org/pdf/2602.01918) |
| Adaptive (reinforcement-learning) nudges in 13,463 Fitbit users raised steps modestly. | Large RCT | [PEARL, JMIR 2026](https://www.jmir.org/2026/1/e91156) |

**So Peak needs:**
- An AI coach that is **proactive and personal** (feedback on the user's own data), not generic notifications.
  Generic text nudges are the weakest form in the trials.
- A **working relationship**: the coach remembers the user's reasons, constraints and history.
- Evidence for AI coaching specifically is early. Measure our own outcomes (see "Prove it" below).

### 5. Commitment devices

| Finding | Strength | Source |
|---|---|---|
| Gym commitment contracts with real penalties raised visits and goal attainment. | RCTs | [Stockholm, 1,629 members](https://lup.lub.lu.se/search/files/173497229/WP23_4.pdf), [NBER w26161](https://www.nber.org/papers/w26161.pdf) |
| Paid incentives doubled gym use during the incentive period but **faded afterward**; a self-funded commitment group kept more visits 12–18 months later. | Field experiment | [NBER w18580](https://www.nber.org/system/files/working_papers/w18580/w18580.pdf) |

**So Peak could offer** an optional, user-set commitment (a stake, or a public-to-a-friend pledge) for users who
want it. Nice-to-have, not core; it's opt-in because forced stakes fit poorly with autonomy support.

### 6. Training that progresses

| Finding | Strength | Source |
|---|---|---|
| More weekly sets per muscle → more growth (graded dose-response), with **diminishing returns**; strength saturates at lower volume than size. | Meta-analyses (one preprint) | [Schoenfeld 2017](https://www.pubmed.gov/27433992/), [Pelland preprint](https://sportrxiv.org/index.php/server/preprint/view/460) |
| RPE/RIR autoregulation matches percentage-based programs for strength (MD +2 kg, n.s.). Either works; RIR adapts to bad days. | Meta-analysis | [Hickmott 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC8762534) |
| Combining running and lifting: no meaningful interference with whole-muscle strength or size. | Meta-analysis | [Schumann 2022](https://link.springer.com/article/10.1007/s40279-021-01587-7) |
| Polarized (mostly easy, some hard) training improves VO2peak more than other distributions; one RCT suggests **novices do better on pyramidal**, experienced runners on polarized. | Meta-analysis + RCT | [Sports Med 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11329428) |

**So Peak needs:**
- Progressive overload with **RIR/RPE logging** (already captured per set) driving next-session targets
  (extends `progressionHint.ts`).
- **Weekly sets per muscle** tracked against a target range per goal, so the plan can show "chest: 6 of 10–20
  sets this week."
- Hybrid goals (marathon + strength) are fine to combine; the planner doesn't need to forbid them.
- Run plans with a **mostly-easy** intensity distribution, tuned by experience.

### 7. Running injuries

| Finding | Strength | Source |
|---|---|---|
| Runner injury incidence is high: commonly 37–40%, up to ~85% in novices. | Systematic reviews | [Training parameters review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9528699) |
| Garmin-RUNSAFE, 5,205 runners: a **single run more than 10% longer than the longest run in the last 30 days** raised overuse-injury rate (HRR 1.64 for +10–30%, 2.28 for >100%). **Weekly mileage ratios and ACWR were not linked** to injury. | Large cohort, industry-funded, self-reported injury | [BJSM 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110) |

**So Peak needs:**
- A **single-run distance guard**: the plan never prescribes a run more than ~10% past the longest run in the
  last 30 days, and the coach warns when a logged run does. Cheap to build, directly relevant to marathon goals.
- Don't build an ACWR / weekly-10%-rule engine; the best current evidence doesn't support it.

### 8. Nutrition

| Finding | Strength | Source |
|---|---|---|
| Protein: gains in lean mass from training plateau around **~1.6 g/kg/day** (upper CI ~2.2); benefit for older adults at 1.2–1.6 g/kg. | Meta-analyses | [Morton 2018](https://pubmed.ncbi.nlm.nih.gov/28698222/), [JCSM 2022](https://pubmed.ncbi.nlm.nih.gov/35187864/) |
| Fat loss while keeping muscle: about **0.5–1% of bodyweight per week**; slower (≤0.5%) preserves more lean mass for lean athletes. | Reviews + trials | [Helms 2014](https://jissn.biomedcentral.com/track/pdf/10.1186/1550-2783-11-20), [PMC12377079](https://pmc.ncbi.nlm.nih.gov/articles/PMC12377079) |
| Dietary self-monitoring is consistently linked to weight loss; **low-intensity tracking also works**. No clear dose-response. | Systematic reviews, weak | [Raber 2021](https://www.cambridge.org/core/journals/public-health-nutrition/article/systematic-review-of-the-use-of-dietary-selfmonitoring-in-behavioural-weight-loss-interventions-delivery-intensity-and-effectiveness/476B83589088637C6740BA801B92185D), [Burke 2011](https://pubmed.ncbi.nlm.nih.gov/21185970/) |
| Frequent self-weighing correlates with greater weight loss. | Review | [Curr Cardiovasc Risk Rep 2024](https://link.springer.com/article/10.1007/s12170-024-00746-5) |
| Wearable calorie-burn estimates are imprecise and vary by activity and model. | Meta-analyses | [BJSM 2020](https://bjsm.bmj.com/content/54/6/332.abstract), [JMIR 2022](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9047731/) |
| MacroFactor's approach: estimate real expenditure from **logged intake + smoothed weight trend**, recalculated weekly, instead of trusting device calorie burn. | Product approach | [MacroFactor](https://macrofactor.com/macrofactors-algorithms-and-core-philosophy/) |

**So Peak needs:**
- A **protein target from bodyweight** (≈1.6 g/kg default, adjustable) as the simplest high-value nutrition
  feature. Fits the "protein only" commitment level.
- **Rate-of-change targets** for body-composition goals (0.5–1%/week), with the coach flagging faster loss.
- **Adaptive expenditure**: calorie targets recalibrated weekly from intake and a smoothed weight trend. Never
  set targets from watch calorie burn.
- A **smoothed weight trend** (daily weigh-ins via HealthKit/smart scale) instead of raw daily weights.
- Low-friction logging; tracking imperfectly still helps.

### 9. Sleep

| Finding | Strength | Source |
|---|---|---|
| Young athletes sleeping **<8 h** have higher injury risk; the link is clearer in adolescents than adults. | Reviews, mostly observational | [Milewski 2014](https://pubmed.ncbi.nlm.nih.gov/25028798/), [Young athletes review](https://pubmed.ncbi.nlm.nih.gov/31679145/) |
| Extending sleep ~111 min/night improved sprint times and shooting accuracy (~9%) in 11 college basketball players. | Very small, uncontrolled | [Mah 2011](https://pubmed.ncbi.nlm.nih.gov/21731144/) |
| Prolonged sleep loss may reduce muscle protein synthesis; one short night matters less than accumulated restriction. | Mechanistic reviews | [PMC10745648](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10745648/) |

**So Peak needs:**
- **Passive sleep tracking** (HealthKit/Google Fit) with a duration target and bedtime consistency; no manual
  burden when a device exists.
- Act on **multi-night trends**, not one bad night: sustained short sleep → lower intensity, flag injury risk.
- The coach should be honest that sleep evidence for adults is weaker than for protein or training. It's tracked
  because the downside of chronic short sleep is real, not because a number guarantees gains.

## The feature list

**Must have to make results likely** (strong evidence or core to the loop):

| # | Feature | Evidence | Status |
|---|---|---|---|
| 1 | Consistency-first onboarding month (start below stated commitment, frequency first) | §1 | New |
| 2 | Goal → plan → track → weekly feedback loop | §2 | In VISION.md |
| 3 | Hard-but-achievable goals, re-checked weekly; honest coach when they slip out of reach | §2, §3 | In VISION.md |
| 4 | Process milestones for skill goals | §2 | In VISION.md (goal types) |
| 5 | If-then session planning with a backup slot | §2 | New |
| 6 | Pattern-based drift detection (not single misses) + fresh-start restarts | §1, §3 | Partly in VISION.md |
| 7 | Behavior-specific, non-shaming candor with user choice | §3 | In VISION.md, sharpened here |
| 8 | Progressive overload from RIR/RPE + weekly sets per muscle | §6 | Partly built (`progressionHint.ts`) |
| 9 | Single-run distance guard (≤ +10% of 30-day longest run) | §7 | New |
| 10 | Protein target from bodyweight | §8 | New |
| 11 | Adaptive expenditure from intake + weight trend; rate-of-change targets | §8 | New |
| 12 | Passive sleep tracking with trend-based adjustments | §9 | New |
| 13 | Personal, proactive AI coach with memory of the user | §4 | In VISION.md |

**Should have:** mostly-easy run intensity distribution by experience (§6), streaks and milestone celebrations
(§2), smoothed weight trend chart (§8), voice coaching (§4).

**Optional:** opt-in commitment stakes (§5).

**Don't build:** ACWR / weekly 10%-rule injury scoring (§7), calorie targets from watch burn (§8), generic
untargeted push nudges (§4), public leaderboards (SPEC Decision #9).

## Prove it: measure Peak's own results

The evidence base is thin in exactly the place Peak lives (AI coaching for individual goals). Peak should measure
its own outcomes from day one, privately and on-device first:

- 28-day consistency rate and 12-week / 12-month retention (benchmark: 10% of beginners at 12 months).
- Milestone hit rate vs. the coach's predicted range (is the coach calibrated, or optimistic?).
- What happens after a coach "keep it real" message: does the user re-commit, change the goal, or leave?

These are what tell us whether the honest coach works, rather than assuming it does.
