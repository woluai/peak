# Peak — For Later

Parked 2026-12-21. **UI comes first right now**, so none of this is being worked on. Each item says what is already
decided and what brings it back. The detail stays in the linked doc.

## Designed or planned, not built

| Idea | Where it stands | Pick it up when |
|---|---|---|
| **Social feed** (follow, like, comment, share) | Screens picked. Accounts, tables, privacy rules and build order are in [`SOCIAL.md`](SOCIAL.md). Log in with Wolu is built, not live, and only shows who you are | The app itself feels right and you want friends on it |
| **Session-end reveal, streak repair, widgets, weekly league** | Rules in [`HABIT.md`](HABIT.md). Mocks picked: Session A, Weekly A, League C, Widget B | The reveal is mostly UI, so it can come early. Widgets need the phone app |
| **Real AI coach** | Direction in [`VISION.md`](VISION.md). Built: answers through Wolu, from Qwen4 on your own computer or from Claude, reading your log, pictures and files, with moves you approve. Not built: planning from a goal or changing anything but a session's day, how hard a picked model thinks, dictation, pictures in the chat after the app closes (only their names stay), and clearing the chat | The chat has been used for a while |
| **More ways to log food** | Built: search, own foods, barcodes typed in, photos (in Add food or sent to the coach, with words), targets and vitamins ([`FOOD.md`](FOOD.md)). Not built: scanning a barcode with the camera (a native plugin and a camera permission), logging to another day from the coach, recipes and saved meals, water, 12 weeks at a time, the coach reading it | You've logged for a few weeks and know which one you miss |
| **Food out of the main document** | Everything is saved as one file on each change. A year of food adds about 700 KB; a tap still took under 15 ms with that much | Saving feels slow, or the browser version runs out of room (about 5 MB) |
| **Sleep tracking** | In the vision, not in the app | Food is solid |
| **Phone app** | The iPhone app builds and records runs. It isn't on TestFlight or the App Store, and Android isn't set up | You want it on other people's phones |

## Onboarding to learn from: Lyfta (noted 2026-12-26)

You picked this as a good first run for an app like Peak. [The post](https://x.com/statistics1012/status/2136590812599537904)
has a video, and [Onbo Hub](https://onbo-hub.com/apps/lyfta) lists the flow: 30 screens. The video shows the first 17. The
other 13 are locked there, so only their kinds are known: a tour, another permission, sign-up, loading, then four paywall screens.

**The 17 seen, in order:** welcome, gender, goals, "100 million lifts", what you'll do most, muscles to focus on, how you heard
of it, why you track, training for something special, benefits, experience, ratings, days a week, reminders, how long you'll
stick to it, a 3-month commitment, equipment.

The right-hand column is a suggestion, not a decision.

| What Lyfta does | For Peak |
|---|---|
| **Answers are pictures.** You tap a drawn body for gender, and picking Glutes or Arms lights those muscles, front and back | The best idea here. Peak already draws the body |
| **One question a screen,** big tap targets, almost no typing | Peak's "Your build" asks three things at once, mostly typed |
| **Goals, days a week, equipment, experience** | `VISION.md`'s intake needs the first three, and today's first run asks for none of them. First tests cover experience |
| **"3 days a week" is marked Recommended** | Good default. The first month starts below it anyway (`VISION.md`) |
| **Reminders are explained before the iPhone asks** | Use it when reminders exist, after the days question |
| **A bar shows how far along you are,** with Back beside it | Already there |
| **Ratings, "100 million lifts", benefits, how you heard of it, the commitment chart, paywalls** | Leave out: they sell and don't change the plan |

## Logging: left out of the Hevy replacement (2026-12-23)

| Left out | Why, and when to add it |
|---|---|
| **Rest alert with the app in the background** | A web page can't ring once the phone locks. Comes with the phone app, as a notification |
| **Lock-screen and home-screen widgets, a watch app** | Need the phone app |
| **Progress photos** | Pictures would fill the browser's storage. Add with the phone app, or once data is kept in files |
| **A picture of a workout to share** | Comes with the social feed |
| **Heart rate** | Nothing records it. Add with a watch |
| **Pause in the hold timer** | Stop and start again works. Recorded runs have it, where it matters |
| **"Previous" from the same routine only** | Last time is last time, whichever routine it was in. Add it if that proves confusing |
| **Pounds with kilometres, or kilograms with miles** | One switch sets both |
| **Swipe to delete a set** | It's in the set's menu, with Undo |

## Running: left out (2026-12-24)

| Left out | Why, and when to add it |
|---|---|
| **The run on the lock screen** (a Live Activity) | Needs a widget built beside the app in Swift. The first thing to add |
| **Satellite photos outside the US** | The free source stops at the border. Worldwide ones need a key, and cost money past a free allowance |
| **A replay to share as a video** | It plays in the app only. Comes with the social feed |
| **Heart rate and cadence** | Need a watch or a strap, or Apple Health |
| **Recording a ride** | Ride files import. Recording needs speed instead of pace, and its own auto-pause |
| **Planned routes and turn-by-turn** | The dashed line is designed in `DESIGN.md`. Needs a way to draw or import a route |
| **Trimming or joining a run** | Finish late and the walk home counts. Add it when that has annoyed you twice |
| **Segments, leaderboards, live location** | Need accounts and a server |
| **Pace adjusted for hills** | Splits show the climb beside the pace instead |
| **Streets without a connection** | A run records and draws its route anyway; streets come in the next time it's opened online |
| **TCX and FIT files** | GPX covers the exports of Strava, Garmin and Apple's Health tools. FIT is a binary format |
| **Android recording** | The same plugin needs a Kotlin half |

## Taken off the screens to cut words (2026-12-24)

What people like and can't stand in Strava, Hevy, Runna and the rest: [`the report`](<../reports/What people like in training apps.md>).

| Taken off | Where it went |
|---|---|
| **Coaching while you lift:** notes, "Too easy", "Too hard", swapping the sets you have left | Nowhere yet. The rules wait in `engine/progressionHint.ts` for the coach |
| **Lift curves and "Most improved"** on Strength | Each lift's own page has its curve. Every muscle shows what it gained in eight weeks |
| **Which head of a muscle a lift works** | The figure lights it. The table is gone |
| **"Built by":** the three exercises that work a muscle most | Nowhere yet |
| **What to train, on Recovery** | Tap a muscle for how recovered it is |
| **Volume and set counts mid-workout** | A bar fills as you go. The totals come when you finish |
| **A goal's 0–100 score, its gates and its name** | A goal is named by its target and drawn in its own unit |
| **Estimated max beside each set** | On the exercise's page |
| **A mark on a set that's a record, mid-workout** | A goal ticks itself as you beat it. Records come when you finish |
| **Sets a week, averaged over four weeks or three months** | Muscles worked has every week and month |

## Decisions waiting

Nothing is blocked by these today.

- **Social:** who reads abuse reports, and at what address? Minimum age?
  Suggested answers are in `SOCIAL.md` §10.
- **Friends league:** stays off while SPEC Decision #9 (no social leaderboards) stands.
- **Coach, wearables:** open questions in `VISION.md`.
- **Name:** `SPEC.md` §7.5.
- **How hard each grade is outside of lifts:** "Self-improvement as a game" in `VISION.md`. Lifts are settled
  ([`STANDARDS.md`](STANDARDS.md)).

## Before Peak goes online or into a store

- **Close the old Wolu account service.** `unified-base-api` is retired but still online, and its code lacks a sign-in
  fix that unified-api has. This affects Wolu today, not only Peak, so it's the one item here worth not leaving long.
  Found by reading the code; not tested live. See `SOCIAL.md` §9.
- **Account deletion** for Wolu accounts. Apple requires it, as Peak can create one.
- **Settle the dev database.** unified-db's README and Makefile name different projects.
- **Set a content security policy.** The app no longer loads anything from outside, so it can be strict.
- **Read Running Level's terms, or replace its numbers.** The running ranks use them (`aerobic.ts`), and it looks like the
  same publisher as Strength Level, which asks for a licence even for unreleased apps ([`STANDARDS.md`](STANDARDS.md)).

## Known gaps in the app

- **S isn't equally hard on every test.** Lifts are calibrated; runs, jumps, holds and mobility aren't (`VISION.md`).
- **148 of the 184 exercises have no rank,** because there isn't enough research or the weight depends on the machine.
  [`STANDARDS.md`](STANDARDS.md) says what would bring each one back. Your calves, abs, forearms, traps and rear delts stay
  blank on the body map for the same reason.
- **Streaks still count days in a row.** `HABIT.md` counts plan days. `SPEC.md` §2.7 and `engine/consistency.ts` change together.
- **The browser version holds about 640 workouts in Safari and 1,290 in Chrome,** then says its storage is full. The
  installed app has no such limit. IndexedDB in `storage.ts` would lift it.
- **Dropped in the redesign:** longest streak, active days and "% on plan" are no longer shown.
- **Apple Health isn't connected.** The first-run step that said it was has been removed; it comes back when the phone app can read it.
- **`SPEC.md` describes the old screens.** `DESIGN.md` is current.
