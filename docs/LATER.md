# Peak — For Later

Parked 2026-12-21. **UI comes first right now**, so none of this is being worked on. Each item says what is already
decided and what brings it back. The detail stays in the linked doc.

## Designed or planned, not built

| Idea | Where it stands | Pick it up when |
|---|---|---|
| **Social feed** (follow, like, comment, share) | Screens picked. Accounts, tables, privacy rules and build order are in [`SOCIAL.md`](SOCIAL.md) | The app itself feels right and you want friends on it |
| **Session-end reveal, streak repair, widgets, weekly league** | Rules in [`HABIT.md`](HABIT.md). Mocks picked: Session A, Weekly A, League C, Widget B | The reveal is mostly UI, so it can come early. Widgets need the phone app |
| **Real AI coach** | Direction in [`VISION.md`](VISION.md). The coach chat works from rules today and offers only questions it can answer; no model is called | The chat has been used for a while |
| **Food and sleep tracking** | In the vision, left out of the app for now: screens show logged data only | Exercise is solid |
| **GPS runs and route maps** | Nothing recorded today. Rule set in `SOCIAL.md`: cut the start and end off on the device | Before runs get a map anywhere |
| **Phone app** | Peak runs on desktop and in the browser. The iOS and Android projects aren't set up | You want it on your phone |

## Logging: left out of the Hevy replacement (2026-12-23)

| Left out | Why, and when to add it |
|---|---|
| **Rest alert with the app in the background** | A web page can't ring once the phone locks. Comes with the phone app, as a notification |
| **Lock-screen and home-screen widgets, a watch app** | Need the phone app |
| **Progress photos** | Pictures would fill the browser's storage. Add with the phone app, or once data is kept in files |
| **A picture of a workout to share** | Comes with the social feed |
| **Heart rate** | Nothing records it. Add with a watch |
| **Pause in the hold timer** | Stop and start again works. Add with recorded runs, where it matters |
| **"Previous" from the same routine only** | Last time is last time, whichever routine it was in. Add it if that proves confusing |
| **Pounds with kilometres, or kilograms with miles** | One switch sets both |
| **Swipe to delete a set** | It's in the set's menu, with Undo |

## Decisions waiting

Nothing is blocked by these today.

- **Social:** ship run posts before there are maps? Who reads abuse reports, and at what address? Minimum age?
  Suggested answers are in `SOCIAL.md` §10.
- **Friends league:** stays off while SPEC Decision #9 (no social leaderboards) stands.
- **Coach, nutrition depth, wearables:** open questions in `VISION.md`.
- **Name:** `SPEC.md` §7.5.
- **How hard each grade is outside of lifts:** "Self-improvement as a game" in `VISION.md`. Lifts are settled
  ([`STANDARDS.md`](STANDARDS.md)).

## Before Peak goes online or into a store

- **Close the old Wolu account service.** `unified-base-api` is retired but still online, and its code lacks a sign-in
  fix that unified-api has. This affects Wolu today, not only Peak, so it's the one item here worth not leaving long.
  Found by reading the code; not tested live. See `SOCIAL.md` §9.
- **Account deletion** for Wolu accounts. Apple requires it.
- **Settle the dev database.** unified-db's README and Makefile name different projects.
- **Set a content security policy.** The app no longer loads anything from outside, so it can be strict.
- **Read Running Level's terms, or replace its numbers.** The running ranks use them (`aerobic.ts`), and it looks like the
  same publisher as Strength Level, which asks for a licence even for unreleased apps ([`STANDARDS.md`](STANDARDS.md)).

## Known gaps in the app

- **Screens still in the old look** are tagged on `/views.html`.
- **S isn't equally hard on every test.** Lifts are calibrated; runs, jumps, holds and mobility aren't (`VISION.md`).
- **148 of the 184 exercises have no rank,** because there isn't enough research or the weight depends on the machine.
  [`STANDARDS.md`](STANDARDS.md) says what would bring each one back. Your calves, abs, forearms, traps and rear delts stay
  blank on the body map for the same reason.
- **Streaks still count days in a row.** `HABIT.md` counts plan days. `SPEC.md` §2.7 and `engine/consistency.ts` change together.
- **The browser version holds about 640 workouts in Safari and 1,290 in Chrome,** then says its storage is full. The
  installed app has no such limit. IndexedDB in `storage.ts` would lift it.
- **Dropped in the redesign:** longest streak, active days and "% on plan" are no longer shown.
- **The New goal form** asks for a weight on a lift and for your weight or body fat, but for a percentile on everything else,
  while Plan shows those goals on a 0–100 scale.
- **"Connect Apple Health" in the first run reads nothing yet.** It says you'll never log your weight by hand; until the phone
  app can read it, you do.
- **`SPEC.md` describes the old screens.** `DESIGN.md` is current.
