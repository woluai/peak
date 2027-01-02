---
name: Peak
description: An honest coach that turns a goal and a time commitment into a tracked plan, measured against your own trained ceiling.
colors:
  ground: "#0B212D"
  panel: "#10303B"
  sheet: "#12303C"
  field: "#17333F"
  disc: "#1D414E"
  disc-2: "#28505E"
  body: "#234A57"
  easy: "#2C5A68"
  ink: "#F1F6F5"
  ink-2: "#9DB8BF"
  ink-3: "#86A2AB"
  ghost: "#55747F"
  fill: "rgba(221,240,242,0.1)"
  hairline: "rgba(221,240,242,0.13)"
  action: "#FA8D64"
  on-action: "#26110A"
  data: "#FF9C78"
  focus: "#DDF0F2"
  positive: "#5CC79E"
  caution: "#E9B65A"
  error: "#F2787A"
  rank-e: "#738A99"
  rank-d: "#43A4BA"
  rank-c: "#45C2AB"
  rank-b: "#80DD8F"
  rank-a: "#D6EA83"
  rank-s: "#FFC645"
typography:
  hero:
    fontFamily: "Archivo, -apple-system, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 600
    letterSpacing: "-0.022em"
    fontFeature: "'tnum' 1, 'lnum' 1"
  headline:
    fontSize: "26px"
    fontWeight: 600
    lineHeight: "32px"
    letterSpacing: "-0.018em"
  page:
    fontSize: "17px"
    fontWeight: 600
    lineHeight: "21px"
    letterSpacing: "-0.01em"
  title:
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "26px"
  section:
    fontSize: "16px"
    fontWeight: 600
    lineHeight: "24px"
  body:
    fontSize: "16px"
    fontWeight: 430
    lineHeight: "24px"
  meta:
    fontSize: "15px"
    lineHeight: "22px"
  label:
    fontSize: "13px"
    lineHeight: "18px"
rounded:
  sm: "8px"
  md: "12px"
  lg: "14px"
  card: "20px"
  sheet: "24px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
  3xl: "40px"
  4xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.on-action}"
    rounded: "{rounded.md}"
    height: "52px"
  button-quiet:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "36px"
  input:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
  panel:
    backgroundColor: "{colors.panel}"
    padding: "16px 24px"
  exercise-card:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.card}"
    padding: "14px 14px 4px"
---

# Design System: Peak

Every screen of the app, running live: `/views.html`. Tokens live in `src/theme.ts`, shared pieces in `src/components/` (`ui.tsx`, `Page.tsx`, `Icon.tsx`, `list.tsx`, `Menu.tsx`, `game.tsx`, `ExerciseCard.tsx`). What the product is lives in `docs/VISION.md` and `docs/SPEC.md`. `/mocks.html` holds old explorations and is not a reference.

## Show it, don't say it

A picture or a number first, a word if it needs one, a sentence almost never. The pictures carry the character; the words stay out of the way.

1. **One question a screen.** The first thing you see answers it. Everything else is smaller, quieter and below.
2. **Say it once.** No value twice on a screen, and nothing in words that a picture or a number on it already shows.
3. **No sentences that explain, reassure, cheer or describe how Peak works.**
4. **The why is one tap away.** What a number means, who it compares you with and where it comes from sit behind the ⓘ at the top right of the page (`Info`), never on it.
5. **A row is one line:** a name and its number. A second line only when it changes what you'd do now, and then five words at most.
6. **One coral button a screen.** The next choices are quiet buttons, or an icon beside the thing they act on. Rare ones wait in ⋯. Never a stack of links.
7. **One or two words** for a section or a button. Fold a label into its number: "13 sets", "5:18 /km", "2:21 to go", "75 kg × 8".
8. **Empty is one short line** and at most one button.
9. **The coach speaks only in the coach's chat.** No tips, praise or generated lines on a page.
10. **Don't bury what's needed every day.** Today's sessions, last time's numbers, the week and saved routines are on the page or one tap away. Cutting words is not hiding data.

Kept whatever the budget: names for screen readers, warnings before anything is lost, what leaves the phone, map credits and other licences, and a way to every source.

**Budgets**, at 390 × 844, counting every visible word:

| | First screen | Sentences | Text sizes |
|---|---|---|---|
| A tab | 45 words | 1 | 4 |
| A page | 35 words | 1 | 4 |
| Mid-workout or mid-run | 15 words | 0 | 4 |

Exercise names, axis labels and what you wrote yourself are data, so a list may run over. `views.html?view=train,food` draws screens side by side, and `&whole` draws each to its end. Why these rules: `reports/What people like in training apps.md`.

## Look

Flat dark teal, soft white text, one warm coral. A good game for adults: colourful where it earns it (your rank, your data, what you've done), plain everywhere else. Never bland, never cartoonish.

- **Ground, panel, sheet, field, disc:** five steps of one teal, dark to light: the screen, behind a picture, anything that slides up, an input or the selected day, a round icon.
- **Ink, ink-2, ink-3:** main text, second line, labels. Nothing dimmer carries text. Ghost is for what hasn't happened, never text.
- **Coral has two jobs:** a button, or your own data. If it's neither, it isn't coral.
- **Rank colours only mean a rank:** E slate, D teal, C sea green, B green, A lime, S gold. Brighter is stronger. Any 0–100 score is drawn in the colour of its rank.
- **Work done** (how hard a muscle was loaded, how tired it is) runs from body teal to full coral. It never means strength.
- **Easy teal** is easy effort, and earlier efforts beside the latest. Green, amber and red only appear as a small dot beside a word. Red is for errors and removing things, never a missed day.
- Workout types and goals get an icon and a word, never their own colour.
- Flat: no gradients (a post's picture fades at its foot, a replay's map fades under its figures, the page fades under the tab bar), glow, halo or scenery. A shadow only under what floats: `0 1px 2px rgb(0 0 0 / .24), 0 8px 24px rgb(0 0 0 / .32)`.
- Corners: 8px bars, 12px buttons, cells and rows, 14px selected areas, 20px cards and the live bar, 24px the top of a sheet. A panel behind a picture has none and runs to both edges.

### Type
Archivo for everything (OFL, in `src/fonts/`), with tabular lining figures.

| | Size |
|---|---|
| The one lead number or letter | 34–104px, 600, tight |
| A tab's heading | 26/32 |
| A session or a post | 20/26 |
| A page's name in its bar | 17/21, 600 |
| Section, body, row | 16/24, sections 600 |
| Second line | 14–15 |
| Labels, axes | 13/18 |

- Sentence case. No uppercase or letter-spaced labels, no small label over a heading.
- A unit is smaller and quieter than its value: "13.2 km", "5:12 /km". Durations are for people: "1 h 20". A load reads the way it was typed.

### Layout
- 24px at the sides, a 4px base. 32–40px of space separates groups, never a box or a rule. Four things are cards: a post, an exercise in a workout, a group on Today, and the exercises on a planned workout's page. On Today a card is 12px from the edges, its rows are parted by a hairline, and there's never a card inside a card. A hairline only where an edge must exist.
- One lead element, then a single column. No grids of equal tiles; the two on Today are its switch.
- Anything you press is at least 44px to the finger. An icon alone is for back, close, add, edit, info, search, send and ⋯; anything else has its word.

## Parts

- **Bar** (`NavBar`, `Page`): back chevron, or ✕ on a form that can be left without saving; the page's name in the middle; at most two icons on the right. The page starts with its picture or number, not with its name again.
- **Section** (`Section`): a one or two word name, and beside it one short fact or one icon.
- **Row** (`Row`, `LinkRow`, `RowText`): 44–56px.
- **Buttons:** coral 52px and full width, or 40px beside something. Quiet: a faint fill, 36–48px, two side by side when they're equals. Both drop to 0.97 when pressed. Focus is a 2px pale outline.
- **Menu** (`Menu`, `EllipsisMenu`, `Choice`): floats on the disc colour, pinned to its button. ✓ on the current choice, removing is red and last. Never a native select or a `title` tooltip.
- **Sheet:** slides up for one small thing to choose, enter or read. Esc closes the menu or sheet on top, never a page where something was typed.
- **Input:** field colour, no border; it turns coral on focus. The placeholder is last time's value.
- **Stepper** for a small exact count. Never a slider for a number someone already knows.
- **Chip** only for a real choice or filter. Nothing that only informs has a filled shape.
- **Undo bar:** the only bar that comes and goes. "Set removed · Undo", 6 s, one at a time. Act and offer Undo rather than asking first.
- **Tabs:** Home, Today, Coach, You. Today is two rings, the week's sessions in coral around the day's food in pale teal. The coach is its own face; wide eyes and a dot mean it noticed something. You is your initials.
- **Live bar** (`MiniBar`): a workout or run minimized, over the tabs on every one. Pale, with the next exercise, the set, and one clock. While you rest the pale part empties as the time runs out.

## Screens

- **Home:** weeks kept in a row on a coral peak, this week as discs, then the people you follow, or your own workouts until you follow someone.
- **Today:** the week, then two tiles that are always there, Train and Food, each a drawing with where it stands. The tile that's on has a white outline and decides what the days show and what's below. No heading: the tab names it.
- **Today, on Train:** the days as discs (coral done, teal planned, dash rest). The next session is a large card, its lift drawn, with the one Start; the day's others are rows under it. Then the main goal as a line to its target, the muscles this week's sets went to, and the last few workouts.
- **Before you start:** press a planned session. The lift moving, then every exercise with what to beat; a run shows its repeats or your last few.
- **Today, on Food:** the days as rings, as full as each day was. The day as a ring split into protein, carbs and fat, then one card of four meals, each with its own +. Pressing a meal opens its foods. A food is its name, how much, and one number. Going over a target looks the same as reaching it: no red, no warning. Someone tracking protein alone sees no calories on the day.
- **Add food:** what this meal usually has, as you last had it, before anything is typed. + adds it in place and turns to ✓; the row itself opens how much. Looking outside the phone is its own button and says where it goes. The camera beside the search box opens the phone's own picker, then a sheet: the photo, each food with ✓ and its amount, the sum, Add. Nothing is logged before Add. While it looks, the sheet says where the photo went.
- **Coach:** a chat and nothing else, laid out like a messaging app. Its face is at the top in the middle at 56px (36px while you type), its name under it, then a hairline; no status line. The face is alive (`CoachHead`, `coachLife.ts`): it glances about and blinks, goes wide-eyed and hops when it noticed something, looks away while it thinks, reads along and nods while it writes, watches the box while you type, follows your finger, and is pleased when you tap it, log food from the chat or let it move a session. Its messages are on the left on the panel colour, yours on the right on the lighter disc. Bubbles from one person sit 4px apart, 16px from the other's, and the last has its bottom corner turned in on that person's side. A message is words, components, or both in any order. A component is a card as wide as the chat, the same drawing the app uses elsewhere, live and pressable; the words beside it say what it means and never repeat its numbers. One or two to an answer, and none when a sentence does. A few quick replies in one row above the box, never the same as a button on a card. Food you photograph or describe comes back as a card: the meal, each food with ✓ and its amount, the sum, Add. Once added it reads "Added to lunch", and a row opens the entry. A corrected one shrinks to "Corrected below". Sets you say you did come back the same way: each exercise with its equipment to change and its sets, then one button that names the workout they go to. No quick replies under either. The box is Wolu's phone composer: a 20px card with a hairline, the text on top, + and a coral Send under it as 28px circles, and what's attached as 64px tiles above. + goes straight to the phone's picker, with no menu. Where a number came from is a sheet, one tap away. Before its first question goes to Wolu, one button says what's sent and to whom. While it answers there are three dots, then the words as they come, and Send is Stop.
- **You:** the spider graph and six rows, the body, what you weigh. Your workouts and exercises are the other two tabs. Your name is the Wolu account's until you type one.
- **A stat:** letter and score, the line toward the next rank, what each rank takes.
- **A goal:** where you are at 64px with what's left across from it, the line to the target, when. A weight or body fat goal has no letter or rank colour and no word that judges; under the healthy range or too low, it says so.
- **Post:** a 20px card with a hairline outline and no fill, 12px from the edges. Its picture fills the top and fades into it. Then one 44px number, the rest small on one line, the caption, and at most one record row. Likes are named. Initials, never photos.
- **Finished:** the one thing that moved, up to three numbers, new records, Done. When nothing moved it doesn't say so. A new letter is the one full-screen moment: under 800ms, a tap moves on, one per workout.
- **Workout card:** a card for each exercise, the same in a live workout, a past one and a routine. At its head a round close-up of the muscles it works, its name, and the goal or last time. Where a movement comes with a choice of equipment, that's beside ⋯: a pick swaps what's left, and ticked sets stay as they were. Then Set · Previous · kg · Reps · ✓: one tap on ✓ logs what the row shows and starts rest, and the row becomes one band with a coral ✓. At its foot the plates for a barbell, Add set and Note. The rest (kinds of set, swap, superset, how long you rest) is behind the set's number or the exercise's ⋯. The cards of a superset touch.
- **While you train** there's no rest time on a set and no mark for a record: a goal ticks itself, and records wait for the end. One rest timer, pinned to the bottom: the bar itself empties as time runs out.
- **Muscles worked:** a workout, a week or a month. The body tinted by sets, then how many, the ones before it, the share each part of the body got, and each muscle's sets and weight. Tap a muscle and the page is about that one.
- **Live run:** one huge number, two small ones, a word on every button. Finish only shows once paused, and Lock ignores rain and pockets. A replay follows you round on a tilted map; a ruler scrubs it.
- **Week editor:** a row per session under its day. Drag, or tap to pick a day. Nothing is kept until Save.
- **Adding exercises:** one row a movement. Its equipment is on the row: the last one used, else the most common. A search or a filter that names equipment leaves only that one.
- **An exercise:** how it's done, its rank, its line, then records and past sets. Each equipment has its own of all of these: the choice is under the title and turns to the other's page.
- **Standards:** your letter, the ladder, and one table by height or age with your own row in place.
- **Settings:** plain rows. Account is one button, Log in with Wolu, or your name with Sign out beside it and the Wolu plan under it: what's used of the limit, a bar, the day it resets, and a check that turns its use for the coach and food photos off and says where they go. Under it, Model opens Wolu's phone picker in Peak's colours: a tall sheet with search, a chip per maker, Automatic, the last few picked, then every model under its maker with the maker's mark. The login screen it opens is Wolu's own, in Wolu's colours and type: the one screen that doesn't look like Peak. Under its email field are two quiet buttons, Sign in with browser and Sign in with QR code; the code is black on white so a camera can read it. A restore or an import says what it adds or replaces, in counts, before its button.

## Pictures

- **Anything that looks like data is data.** Solid is what you did, ghost is planned or before, coral is yours.
- **Charts:** three to five ghost gridlines, labels at the ends of lines instead of a legend, two text sizes. The value under your finger shows in the figure above it, never on hover alone. One point is no chart: show the number. Where a planned end exists the axis runs to it, so the gap is what's left.
- **Rank:** the letter in its colour. A bar of six segments filled to the score, a thin tick for where it was. The ladder has a row per letter, the next one larger. No badges, shields, levels, XP, rings or gauges. (The food ring is a day filling up, not a rank.)
- **Macros:** protein coral, carbs pale teal, fat mid teal, in the ring, the bars and the averages.
- **Spider graph:** one thin outline in your overall rank's colour, a dotted one for four weeks ago. An untested stat leaves a gap.
- **Body map:** front and back, flat, in rank colours for strength or the coral ramp for work. A muscle with no score is an outline with no fill, so it can't pass for a weak one. Never red. One you can tap gets a white outline when you do.
- **Sets per muscle:** a set counts once for the muscles it's for and half for the ones that help, planned or done, on every body, bar and list. Warm-ups don't count.
- **Muscle close-up** (`MuscleDisc`): the body cropped to what an exercise works, 44px and round, always beside its name.
- **Wheel** (`Rose`): how a whole divides. A petal for each part, its area the share, the biggest reaching the circle.
- **Record** (`BestMark`): a small coral arrow, timer or route beside the number. Never a star.
- **Drawings** (`ArtTile`, `Figure`, `MealArt`): a workout is its first lift that has a drawing, held still; a run is a runner; without one, the muscle close-up. A meal is an outline until there's something in it, then its food is coral. Always beside a name. `src/views/stills.ts` makes the lifts from the figure below.
- **Lift figure:** a line drawing doing the lift, its muscles filled with coral by how hard they work. No face, no contours, equipment dimmer than the body. Drag turns it, starts paused under reduced motion.
- **Maps:** quiet teal streets, the route in coral, credits in a corner. Satellite only on a replay and only once asked for.
- **Logo:** the climb. Two round-ended strokes meet in a peak: the way up coral, the far side ink, a gap between them, on ground. Drawn in `src-tauri/icons/source`; `npm run icons` makes every platform's from it.
- **Coach's head:** flat peach, two tall eyes, a green band with a white stripe from 36px up. Its colours mean the coach and nothing else.

## Motion

Under 300ms, `cubic-bezier(0.23, 1, 0.32, 1)`, transform and opacity only, always interruptible. `--dur-quick` 120ms, `--dur-base` 180ms, `--dur-move` 260ms, `--dur-roll` 250ms, `--dur-reveal` 800ms (a new letter, nothing else).

- Things move from where they are to where they go. Back takes the same path.
- A number rolls only when something you just did changed it. Never on first render, and a clock never rolls.
- A control changes in its own slot: its label becomes a ✓, the button keeps its width.
- Logging a set, tabs and anything before a Start button are never animated. No entrance builds.
- The coach's face is the one thing that moves by itself. It rests on its still drawing between looks, changes its eyes only in a blink, and stops off screen. On the tab it moves only when it has something to say. A new message rises 8px into the chat in 180ms.
- Reduced motion: the coach is a still picture, and a crossfade of 150ms at most, nothing lost.

## Don't

- Emoji (✓ → are fine), stars, streak flames, guilt, hype verbs, confetti, pulsing "live" dots.
- Cards in cards, a coloured bar down the side of a box, a pill round something that can't be pressed.
- A number dressed up as scenery. The picture carries the value or goes.
- A guess at why a number moved. If nothing logged explains it, say nothing.
