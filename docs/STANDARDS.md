# Peak — Strength standards, weight and body fat

Built 2026-12-23. What each lift is worth, what's healthy to weigh, where every number comes from, and how far to trust it.

| | Numbers | Rules | Pages |
|---|---|---|---|
| Lifts | `src/data/distributions/strength.ts` | `src/engine/ranks.ts` | `src/components/Standards.tsx` |
| Weight and body fat | `src/engine/composition.ts` | `src/engine/goalLadder.ts` | `src/components/Body.tsx`, `GoalDetail.tsx` |

## In short

- A lift is ranked against **people who train, of your sex, height and age**: the things you can't change.
- **Your weight and body fat are goals**, shown beside what's healthy for you. They never change a rank.
- **B starts at the typical lift** of those people. One in twenty of them reaches S.
- 36 of the 184 built-in exercises have a standard. The others say why they don't.
- A muscle takes the rank of its best lift. Seven muscles can't be ranked yet.

| Rank | Score from | Of people who train | Times the typical lift |
|---|---|---|---|
| D | 20 | nearly all can (97%) | 0.62 |
| C | 40 | 4 in 5 can | 0.81 |
| B | 55 | half can | 1 |
| A | 70 | 1 in 5 can | 1.23 |
| S | 85 | 1 in 20 can | 1.51 |

What D / C / B / A / S take, in kg for one rep, as the app shows them (rounded up, so the number on screen always counts):

| | Man of 30, 178 cm | Woman of 30, 165 cm |
|---|---|---|
| Bench press | 65 / 86 / 105 / 129 / 158 | 34 / 44 / 54 / 66 / 81 |
| Back squat | 86 / 113 / 139 / 171 / 209 | 51 / 67 / 82 / 101 / 124 |
| Deadlift | 99 / 130 / 160 / 196 / 241 | 63 / 83 / 102 / 125 / 154 |
| Overhead press | 39 / 52 / 63 / 78 / 95 | 20 / 27 / 33 / 40 / 49 |
| Pull-up, at 82 and 65 kg | 7 kg of help / 4 reps / 10 reps / +44 / +66 | 23, 13 or 5 kg of help / 3 reps / 8 reps |

## Why height, not body weight

Most tables go by body weight. It's the wrong reference here:

- **It's yours to change, so it's a goal.** Ranked by it, losing fat looks like getting stronger, and every step toward a
  weight goal moves every rank. `SPEC.md` said so from the start (§3.2, Decisions #3 and #4).
- **It mostly ranks how lean you are.** In 5,519 Americans, grip strength divided by body weight drops as body fat rises (a
  correlation of −0.70 to −0.77). Divided by height, it doesn't (about 0).
- **Leaving it out costs little.** People of one height, sex and age who train differ by 0.25 in logs; at one body weight it's
  0.24.

**What about the ideal weight for a height?** Going from height to an ideal weight to a lift was tried. The weight for a height
grows with its square and lifts grow with weight, so standards would rise with height to the power 1.1 to 1.4. Real lifts rise
with 0.3 to 0.6, so tall people would be held to far too much. Height is used directly instead, and the ideal weight became the
healthy range under "Weight and body fat".

Two people of one height with the same bench press now rank the same, whatever they weigh.

## How a number is made

`typical lift = the middle of people who train × (height ÷ usual height)^k × age × how the lift compares`

1. **The level: lab tests.** Nuzzo et al. 2024 (CC BY 4.0) pooled one-rep-max tests from published studies, and Isenmann et al.
   2026 tested 393 people. Groups in studies like these average 178 cm (138 of men) and 165 cm (11 of women), so that's the
   usual height. At 30 years old, in kg:

   | | Bench press | Back squat | Deadlift |
   |---|---|---|---|
   | Nuzzo, men / women | 104 / 53 | 143 / 80 | 143 (28 men) |
   | Isenmann, men / women | 104 / 53 | 134 / 85 | 161 / 108 |
   | CrossFit athletes, self-reported | | 143 / 86 | 181 / 107 |
   | 2017 survey, men, self-reported | 96 | 128 | 155 |
   | **Peak** | **104 / 53** | **139 / 82** | **160 / 102** |

   Few people were tested on the deadlift and the results disagree. In 100,000 CrossFit athletes who list both, the deadlift is
   1.24 to 1.26 times the squat, so the level leans on that and on the squat.
2. **Height.** Competition files don't record it and lab groups are too small to show it. Two large sets of people list both
   their height and their lifts. The power `k` each one gives, with one standard error for the smaller set:

   | | Bench press | Back squat | Deadlift | Overhead |
   |---|---|---|---|---|
   | CrossFit athletes, men / women | | 0.26 / 0.26 | 0.61 / 0.60 | 0.62 / 0.69 (clean and jerk) |
   | 2017 survey, drug-free men with a year or more | 0.77 ± 0.23 | 0.50 ± 0.19 | 0.64 ± 0.20 | 0.49 ± 0.24 |
   | **Peak** | **0.6** | **0.3** | **0.6** | **0.6** |

   So 10 cm is worth about 3% on the bar, and under 2% on the squat. CrossFit is about 90,000 people, the survey about 800.
3. **Age: OpenPowerlifting** (public domain, file of 2026-12-19). Raw, drug-tested results since 2015, each lifter's best:
   347,543 people. Each age group's middle result as a share of ages 25 to 34.
4. **How far people spread.** One standard deviation is 0.25 in logs: 0.27 in the lab tests, 0.23 to 0.27 in the survey and
   0.19 to 0.24 in CrossFit. It's used for every lift except pull-ups.
5. **Every other lift** is a share of the bench press, squat or deadlift, from studies that tested it. Most of the 30 tested
   both lifts in the same people. The rest, and Nuzzo's tests of machine presses, pulldowns and curls, are set against people of
   the same sex, age, size and training. The shares are in `MEASURED`, the studies in `STUDIES` and on each lift's page.
6. **The score.** Peak's 0 to 100 scale is laid over that spread so that B starts at the typical lift and S at 1 in 20.

**Nobody said their sex?** They get the men's numbers, and every page says so.

### From a set to one rep

`weight × (1 + reps ÷ 30)`, checked on 912 groups from 261 studies that measured both:

| Reps | Groups | Estimate against the real max | Scatter: bench press | squat | all lifts |
|---|---|---|---|---|---|
| 4 to 6 | 51 | 1.02 | 3% | 4% | 4% |
| 7 to 10 | 184 | 1.01 | 4% | 7% | 7% |
| 11 to 15 | 254 | 1.01 | 6% | 7% | 11% |
| 16 to 20 | 142 | 1.00 | 9% | 7% | 16% |
| 21 to 30 | 158 | 1.00 | 11% | 14% | 19% |
| 31 or more | 119 | 1.14 | 18% | 21% | 33% |

It's right on average up to 30 reps, but long sets scatter, so for a rank a set counts as 15 at most. Records and charts are
unchanged.

### Which result counts

The best set of the last six weeks, or your last rank test if that says more. With neither, your last workout that had
the lift, marked as old. A muscle uses an old lift only when nothing newer says anything about it.

### How long it takes

Men's bench press by years of training, as a share of the typical lift (658 men, Nuzzo 2024): under 6 months 0.59, 6
months to 2 years 0.82, 3 or 4 years 0.90, 5 or 6 years 1.03, 7 or more 1.15. Too few women have been tested this way.

## Which lifts get one

**The rule:** two studies or twenty people, and the studies have to agree about as well as they do on the bench press.
A page calls its number a rough guide when it's worked out from two other lifts, comes from one study, or rests on fewer
than 20 people of that sex.

| No standard | Why | What would bring one |
|---|---|---|
| Leg press, hack squat | Across 17 studies of men who train, the typical leg press ranges sevenfold | Nothing soon: it's the machine being measured |
| Leg extension, leg curl | Studies disagree two- to threefold | The same machine across studies |
| Triceps pushdown, seated row, pec deck, cables | Hardly tested, and a stack's number depends on its pulleys | The same |
| Front squat | One study of 12 people | One more study |
| Calf raises, lunges, split squats, dips, decline bench, push press, flyes, shrugs | Too few people, or done with other equipment than Peak logs | Studies with 20 people or more |
| Your own exercises | Nothing to compare with | |

Rear delts, traps, forearms, calves, shins, abs and obliques have no lift with a standard, so they stay an outline on the
body map. They aren't counted in Strength, up or down.

### Pull-ups

**The one lift that counts your weight**, because it's what you lift. Everything lifted counts, body weight as it was that day.
If you lose weight and keep your strength you do more reps, and the rank stays where it was. Without a weight on file, Peak uses
what people who train usually weigh at that height (a body mass index of 26 for men, 24 for women).

Three studies put it at 0.98, 0.98 and 1.19 times a typical bench press in men and 0.95 and 1.29 in women, so the shares are
1.03 and 1.12, weighted by people. The women's number is rough.

Most of a pull-up is body weight, so people differ less on it: 13% inside a study, against 16 to 18% on the bench press.
That's why its spread is 0.19. Past 15 reps a target is given as weight to add, because a longer set counts as 15. Endurance
ranks the same pull-ups from other data and lands within 25 points at every count from 1 to 15.

## Weight and body fat

Both are goals you set, on You or Train. Peak shows where you are, what's healthy for you, how far you have to go and how long
that takes. No letter, no score.

| | How it's worked out | From |
|---|---|---|
| Healthy body fat | By sex and age, in the table below | Gallagher et al. 2000: 1,626 adults of three ethnic groups, in the US, the UK and Japan |
| Healthy weight | Your weight without its fat, divided by 1 − healthy body fat. **More muscle moves it up** | The same |
| Usual weight at your height, when your body fat isn't known | The middle half: a body mass index of 23.6 to 29.7 for men, 21.7 to 28.5 for women | 3,140 Americans of 18 to 59 who do strength work twice a week or more (NHANES 1999–2006) |
| Muscle for your height | Your weight without its fat ÷ height², against theirs: middle 20 (men) and 16 (women), 0.122 and 0.13 in logs | Body scans of 2,374 of them |
| A healthy pace down | 0.5 to 1% of your weight a week | Helms 2014. In Garthe 2011, losing 0.7% a week kept or added muscle and 1.4% didn't |
| A healthy pace up | 0.25 to 0.5% a week | Iraki 2019 |
| The least you can aim for | 5% body fat for men, 12% for women, and a body mass index of 18.5 | The limits college wrestling sets (Jagim 2024), and the WHO's line for underweight |

| Healthy body fat | Men | Women |
|---|---|---|
| Under 40 | 8 to 20% | 21 to 33% |
| 40 to 59 | 11 to 22% | 23 to 34% |
| 60 and over | 13 to 25% | 24 to 36% |

Someone of 178 cm at 78 kg and 17% carries 64.7 kg without fat. That's healthy at 70 to 81 kg, more muscle than about 6 in 10
men who train, and the lowest goal is 58.6 kg.

- **A date needs four measurements over two weeks, taken since the goal was set.** Until then a goal says how many weeks a
  healthy pace takes.
- **Reached once is reached.** Weight swings from day to day.
- **Under 18 there are no ranges and no body goals**, because all of this was measured on adults.
- **Nobody said their sex?** Both ranges are listed, since they don't even overlap, and the higher limit of 12% holds.

### Why it isn't ranked

- **Weight for a height can't tell fat from muscle.** The typical American man who lifts has a body mass index of 26.2, which
  the usual chart calls overweight. So the "ideal weight" here is a range that follows your muscle.
- **Leaner isn't better past a point.** In 16,155 people more fat raised the risk of dying and more muscle lowered it
  (Sedlmeier 2021). In 16,918 Americans, metabolic syndrome didn't show up below 18% body fat in men and 30% in women
  (Potter 2025). Under the healthy range there's nothing to reward.
- **Home scales can't carry a letter.** Three smart scales got weight within 0.3 kg and body fat 2.2 to 4.4 kg too low (2021,
  153 people against body scans).
- **It can do harm.** A 2025 review of 38 studies links diet and fitness apps with disordered eating, though it can't say which
  causes which. In a weight-loss app's community, 6.8% of 18,601 people wanted to be underweight (Eikey 2017).

The nearest thing to a rank is the line about muscle: "more muscle for your height than about 6 in 10 men who train".

### What it replaced

The bottom of You had a score out of 100 for muscle and one for body fat. Their curves were guesses: the "ideal" for men was 12%
± 2%, and on a body scan 95 in 100 American men who do strength work are fatter than that.

### How far to trust it

- **The muscle line fits the scans** within 3 points at every tenth for men and within 5 for women.
- **Scans read fatter than home scales.** Men who train run from 16 to 35% on a scan and women from 25 to 48%, so Peak never
  says what share of people are leaner than you.
- **Gallagher's ranges are what people at a healthy body mass index carry**, not a line where illness starts.
- **If your scale reads fat too low**, you look a little more muscular here than you are, and your healthy weight comes out a
  little high.

## Ethnicity

It was an open question in `VISION.md` and `SPEC.md`, and it's **out**. Grip strength in 7,310 Americans of 18 to 59 (NHANES
2011–14), at the same age and height: groups differ from the average by −6% to +3% in men and −7% to +6% in women, while people
inside a group differ by 16.5%. It would add a sensitive question and almost no accuracy.

## Who trains

- **How many:** 35% of American men and 27% of women did strength work at least twice a week in 2020. At 18 to 44 it's 45%
  and 34%; at 65 and over, 22% and 17% (CDC). So the middle here is well above the middle of the street.
- **How big:** the middle American man is 175 cm and 87 kg, the middle woman 161 cm and 74 kg (NHANES). The people in the
  lab tests average 178 cm and 83 kg, and 165 cm and 65 kg.
- **Age:** the bench press holds from 27 to 45, then falls to 95% at 50, 85% at 60 and 71% at 70. The squat falls faster: 86%,
  75% and 60%. Grip strength at the same height, which NHANES measured in everyone, falls more slowly: about 95%, 89% and 82%.

## Checks

Against published figures that weren't used to build it. `src/engine/ranks.test.ts` and `composition.test.ts` hold the model to
these.

| Check | Published | Peak |
|---|---|---|
| Bench press ÷ body weight at 20 to 29, men: 60th and 80th percentile of the Cooper Institute's clients | 1.14 and 1.32 | typical lifter 1.24, in between |
| The same for women | 0.70 and 0.80 | 0.80, at the 80th |
| Squat, bench press, deadlift ÷ body weight at 18 to 35, men: 90th percentile of powerlifters (van den Hoek 2024) | 2.83, 1.95, 3.25 | S takes 2.54, 1.90, 2.93, so it's short of that |
| The same for women | 2.26, 1.35, 2.66 | 1.89, 1.22, 2.36 |
| Pull-ups for Strength against pull-ups for Endurance, 1 to 15 reps | other data | 18 points apart at most for men, 24 for women |

## Known limits

- **The height slope on the bench press rests on 847 men** in an anonymous survey, and it's loose: 0.77, with a 95% range of
  0.3 to 1.2. The 0.6 used is what the deadlift and the clean and jerk show in far more people. For a man of 188 cm that range
  is 2 kg less to 4 kg more than the 108 kg Peak calls typical.
- **S isn't equally hard on every lift.** Among competing men of 25 to 34 and about that size it beats 88% on the bench press,
  67% on the squat and 69% on the deadlift (women: 85, 62 and 73%).
- **Women are 1 in 5 of the people tested on the bench press** and 1 in 3 on the squat. Five lifts had none: dumbbell bench
  press, dumbbell shoulder press, overhead triceps extension, hammer curl and trap bar deadlift.
- **The age curve comes from people who compete.** Grip strength falls more slowly, so past 55 the ranks may be a little easy.
- **Most studies test people in their twenties.** Two used here are older or include sore shoulders: Jurik 2025 (mean age 48)
  and Naunton 2026 (mean age 54, half with shoulder pain).
- **A muscle takes its best lift**, so one lift with a rough standard can set that muscle's rank.
- **It can't see technique.** Depth, pauses and arm length aren't logged.
- **A lift goal set before 2026-12-23** was a percentile and keeps its score, so its weight may read a little differently. New
  ones store the weight.

## What can't be used

**Strength Level** asks for a licence before its standards, percentiles or exercise data go into another product, including
free and unreleased ones. That covers working out ratios, rankings or hidden scores from them, and naming the source doesn't
replace it. It also says anyone may build their own standards from data they have the right to use, which is what this is.
None of its numbers are here. Don't add any, not even as a check. https://strengthlevel.com/data-licensing

The tables Peak had before cited Symmetric Strength, ExRx and Strength Level. They're gone.

**Running Level** looks like the same publisher, and the running norms (`aerobic.ts`) still use its numbers. Read its terms, or
replace them, before Peak is released.

## Changing a standard

1. Edit `MEASURED` (a lift) or `MAINS` and `SPREAD` (all of them), and add the study to `STUDIES`.
2. Raise the version of `LIFT_NORM` in `src/data/capabilityTree.ts`. Saved scores are then played back from the log, so a
   chart never mixes two scales.
3. Run `npm test`, and look at the lift's page in `/views.html`.
4. Change this file.

For weight and body fat there's only `src/engine/composition.ts`, its test, and the page that explains it (`BodyRanges` in
`Standards.tsx`). Nothing about them is stored, so there's no version to raise.

## Sources

| Source | Used for | Licence |
|---|---|---|
| [Nuzzo et al. 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10933212), data at https://osf.io/s94gf/ | Level, spread, sets to one rep, years of training | CC BY 4.0 |
| [Isenmann et al. 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13338387) | Level | Facts cited |
| [CrossFit athletes](https://www.kaggle.com/datasets/ulrikthygepedersen/crossfit-athletes) | Height, spread, deadlift beside squat | CC BY 4.0 |
| [2017 survey of lifters](https://www.kaggle.com/datasets/raford2/2017-census-data-for-4chans-fitness-board) | Height | CC0 |
| [OpenPowerlifting](https://www.openpowerlifting.org) | Age | Public domain. It asks for: "This page uses data from the OpenPowerlifting project, https://www.openpowerlifting.org." |
| The other 29 studies in `STUDIES`, each linked on its lift's page | Every other lift | Facts cited, nothing copied |
| [NHANES](https://wwwn.cdc.gov/nchs/nhanes/) and its [body scans](https://wwwn.cdc.gov/Nchs/Nhanes/Dxa/Dxa.aspx) | Weight and muscle for a height, grip strength, ethnicity | Public domain |
| [Gallagher et al. 2000](https://pubmed.ncbi.nlm.nih.gov/10966886/), its table as printed in [Akindele 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC5349253/) | Healthy body fat | Facts cited |
| [Potter 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC11913102/), [Sedlmeier 2021](https://pubmed.ncbi.nlm.nih.gov/33437985/) | Body fat, muscle and health | Facts cited |
| [Helms 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492/), [Garthe 2011](https://pubmed.ncbi.nlm.nih.gov/21558571/), [Iraki 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6680710/) | Pace | Facts cited |
| [Jagim 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10795649/), [WHO](https://www.who.int/data/gho/data/themes/topics/topic-details/GHO/body-mass-index) | The least a goal can ask for | Facts cited |
| [Smart scales, 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8122302/), [app review, 2025](https://pubmed.ncbi.nlm.nih.gov/39671845/), [Eikey 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5658641/) | Why there's no rank | Facts cited |
| [CDC, MMWR 71(18)](https://www.cdc.gov/mmwr/volumes/71/wr/mm7118a6.htm) | How many people train | Public domain |
| [van den Hoek et al. 2024](https://pubmed.ncbi.nlm.nih.gov/39060209/) and the Cooper Institute's bench press norms, [printed by ACE](https://contentcdn.eacefitness.com/assets/certification/ace-answers/forms/pt/38_Bench-Press_Assessment_Protocol.pdf) | Checks only | Facts cited |
