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
---

# Design System: Peak

Every screen of the app, running live: `/views.html`. The approved mock is "Three tabs: Home, Train and You" in the Design app. Tokens live in `src/theme.ts`, shared pieces in `src/components/ui.tsx` and `game.tsx`. Product truth lives in `docs/VISION.md` and `docs/SPEC.md`; this file is visual only. `/mocks.html` holds older explorations and is not a reference.

## Overview

Flat dark teal, soft white text, and one warm coral. The app should feel like a good game for adults: colourful where it earns it (your rank, your data, what you've done), plain everywhere else. Never bland, and never cartoonish: the coach's head is the one character with something to say, and it stays flat and minimal; the figure that demonstrates lifts is a plain outline with no face.

- One background colour, edge to edge. No gradients behind content (a post's picture fades out at its foot), no glow, no scenery.
- One full-width picture per thing: the goal graph, the lifts and the muscles they work, a run. It sits on a slightly lighter panel that runs to both edges.
- Everything else is plain type on the ground, separated by space. No cards in cards.
- Coral means a button or your own data. Rank colours mean a rank. Nothing else is coloured.

## Colors

- **Ground / panel / sheet / field / disc:** five steps of one teal, dark to light. Ground is the screen, panel sits behind pictures, sheet is anything that slides up, field is an input or the selected day, disc is a round icon.
- **Ink, ink-2, ink-3:** main text, second line, labels and idle tabs. Nothing dimmer carries text.
- **Ghost:** rings and dashes for what hasn't happened. Never text.
- **Action coral:** the main button, one per screen, with near-black text. Also the dot for a new coach message and the streak peak.
- **Data coral:** your line, your bars, a done session, a met target.
- **Easy teal:** easy effort, and earlier efforts beside the latest.
- **Status:** green, amber and red only as a small dot beside a word. Red is for errors and removing things, never a missed day.

### Rank colours
E slate, D teal, C sea green, B green, A lime, S gold. They grow out of the ground teal and brighten with each rank, so brighter always means stronger; S breaks the run with gold. A letter always wears its own colour, and any 0–100 score is drawn in the colour of its rank. The outline of the spider graph and the ring around your initials take the overall rank's colour.

### Work done
How hard a session loaded a muscle, and how tired it is, runs from the plain body teal to full data coral. It never means strength.

### Named Rules
**The Two Jobs Rule.** Coral is a button or your data. If an element is neither, it isn't coral.

**The No Category Colour Rule.** Workout types and goals get an icon and a word, never their own colour.

**The No Decoration Rule.** Anything that looks like data is data.

## Typography

Archivo at its normal width, for everything (OFL, shipped in `src/fonts/`). Big numbers are 34–44px, 600, tight. A page's own heading is 26/32; an item inside it (a session, a post) 20/26; a section name 16/24 semibold; body 16/24; a second line 15/22 in ink-2; labels, axes and badges 13/18. Tab labels are 12px, the only text under 13.

### Named Rules
**The Tabular Rule.** Every number uses tabular lining figures. No monospace.

**The Unit Rule.** Units are smaller and quieter than their value, joined by a non-breaking space: "13.2 km", "5:12 /km". Durations are written for humans: "1 h 20", never seconds. A load reads the way it was typed ("41.25 kg"); one typed in the other unit is rounded to a decimal ("132.3 lb") without changing what's stored.

**The Sentence Case Rule.** No uppercase eyebrows, no letter-spaced labels.

## Layout

A 4px base; steps of 4, 8, 12, 16, 24, 32, 40, 48. Groups are separated by 32–48px of space and a Title, never by a card. Page padding is 24px at the sides. Inside data the rhythm tightens: table rows 40px (set logger) and 26px (dot plots and lists), pillar rows 36px.

Each screen has one lead element, set large and left-aligned; supporting content follows in a single column of meaning. On desktop, detail opens in a right-hand drawer rather than a new page, and a Today control jumps back to now. Offer Comfortable (default) and Compact density; Compact tightens rows, never the space between groups. Hit areas are at least 24px.

**The Felt Not Seen Rule.** If a divider or box is doing the separating, remove it and use space. Hairlines appear only where an edge must exist (an input cell, the pinned rest bar).

**The Say What It Means Rule.** A lead number never stands alone. Under it goes one plain verdict, then one comparison with your own past or your plan: "62 / 100", "stronger than most of your other muscles", "4 up since November". Nothing else competes at that size. The verdict must be earned: with too little data the line says so ("two sessions so far, too early to call") instead of sounding sure. Clocks are exempt. A screen of equal tiles is what happens when nobody picks the lead number.

**The Ghost Slot Rule.** Where something will be added, show a ghost of it, and let the ghost be the control. A blank session shows one ghost outline row ("Add an exercise") exactly where the first exercise will land; an unplanned week shows ghost day columns. A new item fills its ghost, so the user sees where it went.

## Elevation & Depth

Flat by default. Depth comes from three tonal steps (ground, raised, overlay). Shadows exist only on things that float over content.

### Shadow Vocabulary
- **Floating** (`box-shadow: 0 1px 2px rgb(0 0 0 / .24), 0 8px 24px rgb(0 0 0 / .32)`): popovers, menus, the command palette, the drawer, with a 1px hairline border.
- **Pinned bar** (`box-shadow: 0 -1px 0 rgba(238,235,229,0.06), 0 -12px 28px rgb(0 0 0 / .32)`): the rest bar pinned to the bottom of a live session.

### Named Rules
**The No Glow Rule.** No zero-offset coloured halos, drop-shadow glows, or gradient fills, on anything. Selection is a white outline, not light.

## Shapes

Cells 8px, buttons and rows 12px, selected areas 14px, sheets 24px at the top. Icon discs, ticks and avatars are circles. Panels behind pictures have no corners: they run to both edges. A post in the feed is the exception: a 20px card.

## Components

### Motion

Motion applies to all of them: transitions under 300ms with ease-out `cubic-bezier(0.23, 1, 0.32, 1)`, animate only transform and opacity (the Swap Rule's height and label blur, and the lead-in's blur, are the only exceptions), everything interruptible. Menus and popovers enter in 150–180ms from scale 0.96 at their trigger and exit in 120ms; context menus are instant; tooltips wait about 400ms the first time, then open instantly; the drawer takes 240–280ms. Logging a set, keyboard actions and shortcut navigation are never animated. Screens and tabs open complete in their first frame, with no staggered build. Spinners appear only after 200ms and stay at least 400ms. The one authored moment is the session-end and new-record reveal (600–900ms total, skippable with a tap or Esc, a cut under reduced motion). It builds in reading order: the lead number first, then its label, then the context lines.

**Tokens.** Code uses these names, never raw milliseconds: `--ease-out` `cubic-bezier(0.23, 1, 0.32, 1)`; `--dur-quick` 120ms (exits, press release); `--dur-base` 180ms (menus, popovers, swaps); `--dur-move` 260ms (drawer, continuity moves, height changes); `--dur-roll` 250ms (changed numbers); `--dur-reveal` 800ms (the session-end reveal, nothing else). Under reduced motion every move becomes a crossfade of at most 150ms; nothing that carries information is dropped.

**The Continuity Rule.** Things move from where they are to where they go. A muscle, session or exercise opens its page or drawer from the tapped row or region, and Back collapses it into the same spot; the reverse path is never a generic fade. An added exercise slides into its ghost slot and the rows below make room. Nothing appears from nowhere in the middle of the screen. Same 240–280ms budget as the drawer; under reduced motion it becomes a 150ms crossfade.

**The Changed Number Rule.** When a figure changes because of something the user just did on the same screen (session volume after an edit, a plan's weekly minutes while a session is dragged, a Score after a retest), its digits roll to the new value in about 250ms on tabular figures, so the eye catches what moved. Digits roll up when the value rises and down when it falls. Never on first render: a number that rolls when a screen opens claims a change that did not happen. The action that caused it, such as the ✓ on a set, stays instant. During a drag that changes a value continuously, such as a slider, figures follow the finger with no roll; a roll that is always catching up reads as lag. Clocks never roll: the rest countdown and session timer change in place each second, because a ticking roll is motion that never stops.

**The Swap Rule.** When a control's content changes, it changes in its own slot. The button keeps its width while its label gives way to a spinner and then a ✓, one number rolls into the next, and the segmented thumb slides to the new choice. Labels and icons may pass through a 2px blur as they cross, which makes two states read as one object; numbers and anything being read never blur. A container whose content changes size (a drawer section, a tab's list, an expanded row) animates its height over `--dur-move` while the new content fades in, so nothing below it jumps.

**The In-Place Confirmation Rule.** A commit confirms where the finger already is: the button's label swaps for a ✓ for about 600ms (through a spinner first if it takes longer than 200ms), then the button returns or the screen moves on. No toast, no modal, no confetti. When the thing just made has a home (a finished session's bar in the week strip), it settles there under the Continuity Rule.

### Buttons
- **Primary:** coral with near-black text, 52px and full width, or 40px beside something. One per screen.
- **Quiet:** a faint fill with white text, 36px, up to 48px when it stands alone.
- **Row link:** a plain 46px row with a chevron, for the places a page leads to ("Edit your week").
- **Press / Focus:** drops to scale 0.97 and releases over 120ms; focus is a 2px pale outline.

### Inputs / Fields
- **Style:** input cells in tables are the sheet colour, 28px high and 40–56px wide, 8px corners, hairline border; the placeholder shows last time's value, or the routine's, in ink-3.
- **Focus:** the border turns coral. No glow, no fill change.

### Menus
- A ⋯, or a quiet button that shows its current choice and a down chevron. The panel floats over the page on the disc colour, pinned to its button, and opens upward when there's no room below. The current choice has a ✓; removing something is red and last. Never a native select.
- Esc closes the menu or sheet on top. It never closes a page, where it could cost someone what they typed.

### Segmented control
- **Style:** a the quiet fill track with 2px inset; the selected segment is the disc colour with ink text, the others ink-3. Only when there is a real choice (Front / Back); a single value is a plain label.

### Navigation
- **Three tabs:** Home, Train, You. A 22px line icon over a 12px word; You is your initials in a circle, filled when active. Flat, no capsule. The page fades out under the bar.
- **Coach** is a chat, not a tab: the coach's head at the top right of all three tabs that stays put while the page scrolls. Wide eyes and a coral dot mean it noticed something. It isn't shown during a workout or while editing.
- A live workout takes the whole screen. Minimized, it is a bar above the tabs with "Resume".

### Set logger (signature)
One table writes down a live workout, a past one and a routine. Only its columns differ: a routine has a rep range and no ✓, a past workout has no "Previous".
- **Structure:** the exercise's name, which opens its page; its objective with a ring that fills when it's met, or "Last time Dec 11"; then Set · Previous · kg · Reps · RPE · ✓. A hold has a time instead of reps, a carry a distance, a run a distance and a time. Bodyweight reads "BW" and its weight is what's added ("+ kg") or the help ("− kg").
- **Current row:** a 2px coral bar in the left margin and input cells; the row itself is not filled. Done rows are ink-2 with an ink ✓; later rows ink-3.
- **Logging:** one tap or Enter on ✓ logs the set with the numbers it is showing, grey ones included (typing 0 means no weight), starts rest and checks for a record in one instant, optimistic action. Tapping ✓ again takes it back; removing a set or an exercise shows the undo bar. Tapping "Previous" copies it in. A record shows a coral ★ on the row and one plain line beneath the block ("12 reps, 1 more than your best").
- **Kinds of set:** the Set column is the number, or W, D or F for a warm-up, a drop set and one taken to failure, in the same ink. Tapping it opens the kinds. A drop set starts no rest before it, and a warm-up never counts toward records, volume or a muscle's sets.
- **Superset:** a 2px ghost rail down the left margin of its exercises, under a small "Superset". Ticking a set moves on to the partner, and rest starts when the round is done.
- **Plates:** for a barbell, one quiet line across from "Add set" ("25 + 2.5 each side"). It opens the end of the bar drawn with its plates and a stepper for the bar's own weight.
- **Everything else** is in the exercise's ⋯: swap, reorder, superset, a note, warm-up sets, and its own rest on a stepper.
- **Save page:** the name, when it was and how long, a note, and the sets nobody ticked as one sentence with "Tick them". It offers to keep the workout as a routine only when that would change something.
- **Rest bar:** pinned to the bottom on the sheet colour: "Rest" with a 36px countdown, "Next" with the next set, then quiet "+30 s" and "Skip".
- **Rest you can read from the floor:** the bar itself is the timer. A quiet fill (fill-strong) spans the bar when rest starts and empties toward the left edge as it runs down, behind the text and with no edge line or colour, so the time left reads at a glance from two metres. It moves once a second, in step with the digits, by `transform: scaleX`. "+30 s" refills it over `--dur-move`. Labels on the bar are ink-2 (5.9:1 over the fill). At zero the fill is gone and the label reads "Rest over"; nothing pulses or flashes.

### Week editor (signature)
- The whole week on one page, a row per day and any number of sessions in it, drawn like Train: a disc, a name, one quiet line. Rest days say "Rest". The day name with its plus adds to that day.
- **Moving:** drag by the grip, or hold the session and drag. The list stays still while it moves: the day under the finger fills with the field colour, a coral line shows the place, and the session slides in on release. The list scrolls when held near an edge.
- **Without dragging:** tapping a session opens the same move as seven day buttons, so nothing depends on a drag.
- Every change shows the undo bar. Nothing is kept until Save.
- Working the same muscles two days running is one caution line on the first of the two days. It states what repeats and never blocks.

### Builders (weekly plan, session builder)
- **Live summary:** the heading writes itself from the choices ("Push · Bench, dips, rows"), with a ghost line before anything is chosen.
- **Consequences beside the controls:** total time ("about 55 min"), weekly minutes against the commitment, and the long run's allowance update as you change things, under the Changed Number Rule.
- **Commit:** the button only confirms what is already on screen. Nothing new is revealed after pressing it.

### Sliders and steppers
- **Which one:** a slider is for feeling out a trade-off (minutes a session, the long run's allowance, the target date). A stepper is for a small exact count (days a week, sets, rest seconds). Never a slider for a number someone already knows, such as a weight.
- **Slider:** a 4px ghost track, ink up to a 20px ink thumb, in a hit area at least 44px tall. It snaps to steps a person would say out loud (5 min, 15 min). What the coach suggests is a small ink-2 tick labelled in words ("suggested"), never a coral one.
- **While dragging:** the value sits above the thumb at Title size, clear of the finger, and returns to its row on release. The consequence line stays directly under the track in everyday terms ("about 3 h 20 a week, 8–10 pull-ups by Feb 15"). Nothing else on the screen blurs, dims or moves: the reason to drag is to watch the rest of the plan answer.
- Arrow keys move one step. Every slider has a real label and a spoken value.

### Timed efforts and live runs
Holds and cardio exercises in a workout have this timer: the lead-in, then the time as the one number, "Stop", which ticks the set, and "Cancel". It rings at the target and keeps counting. A run or a walk recorded with the phone's GPS has the whole screen (`src/components/run/`).
- **Lead-in:** only when the clock starts itself and the user has to get into position (a hold, a time trial, a run). The real screen loads at once and sits blurred underneath, so three seconds of waiting also hide the loading. On top: what is about to start ("3 km run"), then 3, 2, 1 as the Display numeral, changed in place, with "Cancel" and "Start now". At zero the blur lifts over `--dur-move`. This is the only blurred screen in the app. Lifting sets never get a lead-in.
- **Live screen:** one Display number, the one the session is aimed at (distance for a distance run, time for a timed one), with a thin ghost bar filling with ink toward the target. Two supporting figures at most. One line under them says what matters most right now: a lost signal, the split you just ran, what's left. Then a full-width "Pause"; paused, it's "Resume" with "Finish" under it, so a run can't end on one tap. Everything else waits for the session page.
- **Before:** the map finds you while you choose, so the start is where you started. Activity and target are the only choices, and both already have an answer.
- **Lock:** a quiet button beside Pause ignores touches from sweat, rain or a pocket. While locked, "Hold to unlock" takes the place of both buttons, and holding fills it from the left; screen readers and keyboards get a plain Unlock button.
- **Route:** the planned route is a dashed ghost line and the part you have run is solid ink over it, with a coral dot for you, now. The map itself is teal, never coloured tiles (a replay's satellite view is the one exception, and only once asked for), and its buttons are the ground colour so they read over any street. No planned route, no dashed line. Peak has no planned routes yet.

### Replay
A finished run played back, on its full-screen map (`src/components/run/Replay.tsx`). "Replay" beside the distance opens it already playing; tapping the map opens it still, with the whole route in view.
- **Camera:** flies in to a tilt behind you, then follows, turning late enough that a wobble in the GPS doesn't swing it. The line draws itself in coral up to an ink dot, buildings stand up in teal, and at the end it lifts back to the whole route. A replay takes 14 to 60 seconds, whatever the distance, and goes faster where you did. These are the only long moves in the app outside the reveal. Under reduced motion the camera stays above and only the line moves.
- **Figures:** distance, pace over the 200 m around you, and moving time, on the map where it fades into the ground. They follow the replay with no digit roll.
- **Ruler:** the run slides under a fixed ink needle, a tick each twentieth of a kilometre or mile, coral once it's been run. Drag it to look anywhere; a flick glides on. It pauses the replay, and so does a hand on the map. It's a slider to a keyboard or screen reader: arrows move a tenth, Page Up and Page Down a whole one.
- **Satellite:** a button on the map, only for runs in the US, where the photos are free (USGS). Streets, names and buildings make way for it. Off each time a run is opened.

### Undo bar
- The only transient bar in the app. One at a time, floating above the tab bar (or the rest bar in a live session) on the disc colour with the Floating shadow: what happened in the past tense, then a quiet "Undo" ("Set removed · Undo").
- A new one replaces the old one; they never stack. It stays about 6 s and holds while touched or hovered.

### Ranks (signature)
- **Letter:** E, D, C, B, A or S in its own colour. No badges or shields.
- **Spider graph:** six stats, one ring per rank, thin lines. A single outline in the overall rank's colour, small white dots, and a faint dotted line for four weeks ago. An untested stat leaves a gap.
- **Stat row:** letter, name, change in four weeks, "11 points to B", score. "Test for D" replaces the points when the test is in reach.
- **Rank bar:** six segments filled to the exact score, with a thin tick for where it was.
- **A lift's rank:** the letter at 72px, then one line in words, "Stronger than 31% of men your age and height who train", and the set it came from. Under the bar, what the next letter takes and a set that would do it ("B takes 105 kg, 12 kg more, such as 87.5 kg × 7"). Never done, it says what people like you lift. No standard, one line says why, and no letter.
- **Ladder:** a row per letter, S first: what it takes, and who can ("1 in 5 can"). Reached rows have a ✓, and the next one is larger with a coral mark and what's left.
- **No levels:** ranks are the only standing. Never a level, XP or a bar for work done.
- **Results after a workout:** lead with the one thing that moved. When nothing did, say plainly that it's normal; never invent a win.
- **New letter:** the one full-screen moment, under 800ms, a tap moves on, no confetti. One per workout: the stat's, or the best lift's when no stat changed. A first letter doesn't take the screen.
- **New ranks:** the lifts that got a letter or a better one, as rows on the result, "C → B". Each opens its page.
- **A miss** reads as a distance ("16 seconds short of D") and keeps the old letter. Never red.

### Coach head (signature)
- A flat peach head with two tall dark eyes and a green sweatband. No outline, hair, nose or mouth; only the eyes change. The drawing and its other expressions are "Coach head" in the Design app.
- It is 34px in the top right button, drawn in the small cut: no stripe on the band, eyes slightly larger.
- Its peach and green belong to the coach alone and never mean data or a rank.

### Coach chat (signature)
- Opens with the one thing it noticed, as a sentence, then the evidence as a picture, then what to do about it. Questions it can answer wait at the bottom; tapping one asks it.
- Your side is a rounded bubble on the right. The coach's side is plain text, no bubble or avatar.
- Every line comes from your own numbers. There is no text box until something can really answer it.

### Coach line (signature)
- One sentence in the Coach style under a small "Coach" Label: what changed, because of which signal, what it means this week. No bubble, no avatar, no side bar. The inputs behind it open from "Why" as reviewable notes.
- **Why is tied to the words.** Each reason names its signal, value and date ("Slept 5 h 40, Tuesday"). Tapping or focusing a reason keeps the words it supports in ink while the rest of the sentence falls to ink-3; tapping again clears it. Any part of the sentence with no reason behind it gets cut, not shown. No source chips inside the sentence: it has to read as speech first.

### Week
- **Train:** seven columns, one disc per session, several a day. Coral is done, teal is planned, a dash is rest. The chosen day has a tinted column, and its sessions follow below, each with its own Start.
- **Train without a plan:** "Start a workout" leads, full width and coral, with "Log a past workout" under it. Planning a week and picking a goal wait below as quiet buttons. Nobody has to plan to log.
- **Home:** the same week as ticks and rings beside the streak, a coral peak with the number of weeks kept.

### Status rows
- Label on the left, value in ink, then a 6px status dot and one word on the right. Never colour alone, never a filled row.

### Milestone ladder
- One horizontal ghost track. Done milestones are ink dots, the next milestone a coral ring, later ones small ghost dots. Each shows distance and duration ("16 km, ≈ 1 h 35"); the race shows its date. Expected dates are ranges in prose beneath ("Jan 24 – Feb 7"), never a single day.
- Later milestones are ghosts, never padlocks. Nothing is being withheld: someone who can run 10 km today may log it today, and the ladder catches up.

### Body map (signature)
- Flat, front and back side by side on a panel. Fills use the rank colours and the silhouette is the disc colour. A muscle with no score is an outline with no fill, so it can't pass for a weak one. The selected muscle gets a white outline.
- **On the Strength page:** tapping a muscle selects it. Under the map: its letter and score "/ 100", the lift it comes from ("from your barbell row"), and a button that replays past weeks. Further down, what builds it, the rank colours as a 6px bar with each letter under its colour and a "no rank yet" swatch, then a sorted dot plot of every muscle.
- **On You:** the same map with the three strongest and three weakest muscles listed under it. Tapping a muscle opens the Strength page at that muscle.

### Lift figure
- A line drawing of a body doing the exercise on its equipment, rep after rep, for the exercises that have one (`src/viz/fit/lifts.js`). The muscles it works are filled with coral, stronger the harder they work, from the same split the "Muscles worked" list shows. Nothing else on the body is drawn.
- **Look:** flat, no light or shadow. A pale even outline round a slim, ordinary build: no muscle contours, face, clothes or shoes, and hands are one simple shape each. The body is see-through to the panel but hides the equipment behind it. Muscles are smooth rounded patches that run together where they meet, with no outline of their own. Equipment is flat quiet teal, always dimmer than the outline.
- Each lift is seen from the side its main muscles face.
- **Exercise page:** leads the page on a full-width panel. **Picker:** a play disc beside the name opens it inside the row, one at a time, without choosing the exercise.
- It has a Pause button, starts paused under reduced motion, and stops when scrolled away. Drag turns it. An exercise without one shows nothing in its place.

### Exercise page
- One order for every exercise: how it's done, your rank with a row to its standards, a chip for each thing it's measured by (est. 1RM, heaviest, volume, reps), that number large with its change in words, the line, then records, the heaviest for each number of reps, every past workout, and the muscles it works.
- A bodyweight exercise is charted by reps until weight is added. Runs open the same page against others of about the same distance.
- Records and past workouts open the workout they came from.

### Strength standards
- **The list:** every lift with a standard, by body part: your letter (a ghost dash without one), the lift, and what someone like you typically lifts.
- **A lift's page:** your rank, the ladder, then what each letter takes by height and by age. Letters head the columns in their colours. Your own row is put in its place among the round numbers, in white with the coral mark. "Men" and "Women" are chips over both tables.
- **Where it comes from** closes every page: how many people were tested, how many were women, "take it as a rough guide" where it is one, and a link to each study.
- Weights are rounded up, so lifting the number on screen always counts.

### Weight and body fat
- **A goal, never a rank:** no letter, score or rank colour, and no word that judges ("overweight", "ideal"). What's healthy is a range and says who it's for ("healthy for you").
- **On You:** your weight at 40px with body fat beside it, then the track: a teal band for the range on a ghost line, you as a coral dot, and a white ring wherever a goal would put you. Under it one line about muscle, then your goals as rows.
- **Setting one:** "Now" and "Goal" side by side. Two lines under them answer as you type: what's healthy, then how far and how many weeks. Under the healthy range the first line says so with a caution dot; a goal that's too low gives the reason and leaves the button off.
- **A goal's page:** your number at 64px with what's left across from it, the line toward the goal, "Weigh in", then when: a range of dates once there are four measurements over two weeks, and the weeks a healthy pace takes until then.
- **On Train** a goal that means going down is drawn going down, with its numbers at the top right where the line leaves room.
- Nobody under 18 is shown a range or offered one of these goals.

### Your training
- Weeks as bars with your average in words, a month where a day with a workout is a coral disc that opens it, and the sets each muscle got in a week, drawn in the work-done colours.
- **Weight and measurements:** a chip for each thing you measure, its line, and the entries below. A blank box is something you didn't measure, never a zero.
- **Settings** are plain rows: a choice opens a menu, a switch is a round ✓, a duration a stepper.
- **Files:** a restore or an import first says what it would add or replace, in counts and dates, on the page with the button that does it. Undo takes back the whole of it.

### Post
- **Card:** each post is a 20px rounded card with a hairline outline, 12px from the screen edges and 16px apart, on the ground colour with no fill. Its record row is the one box allowed inside a card.
- The picture comes first, filling the top of the card and fading into it, so there is no edge between picture and words. Who and what sit on the faded part. A map fades itself; bars, lifts and body maps stay solid and only the panel behind them fades. Then one 44px number: the distance, or one lift's best set with its name under it (the lift that set the record, else the first one done). The other numbers sit small below it, then the caption.
- **Record:** when it beat something, one panel row with a coral icon, what it was ("Longest run so far") and by how much in coral ("2.1 km farther"). One per post; no record, no row.
- Home shows other people, with initials and never photos. Likes are named: three small circles and "Priya, Theo and 12 others liked this". Your own workouts are under You, without the circle or likes.
- **Route map:** a run with a recorded route leads with its map instead of the past-runs bars: streets, parks and water in quiet teals, the route in coral, no start or end marker. "© OpenMapTiles © OpenStreetMap" sits in a corner in ghost ink; their licence asks for it. Tapping the map opens it full screen, to drag, pinch and play back.
- **A recorded run's page:** the map, distance, then time, pace and climb. Under them one chart, pace or elevation, that reads out where you touch it; a bar for each kilometre or mile with the quickest in coral; and the best times inside the run.
- Only show what was logged: no route without GPS, no heart-rate zones without heart-rate data.

### Charts
- Horizontal ghost gridlines only, three to five ticks, direct labels instead of legends, two text sizes (Label for axes, Body for annotations). Plan in ghost, your actuals in ink, coral for now or next. Race day, milestones, deloads and sick days are marked and labelled on the chart. Hover shows a 1px crosshair and updates the chart's header figure in place; arrow keys step by session or week. On touch, press and drag does what hover does, and release clears it. Values live in the header figure, not printed on the marks. Switching range (Week / Month) moves the existing marks to their new positions instead of redrawing, so the eye keeps its place. Lifts: per-session dots with a smoothed line. Weekly load: ghost planned columns behind solid done columns. Readiness: a line inside a ghost "normal for you" band.
- **One point is no chart.** Show the number and its day, and draw the line from the second one on.
- **How far back** is a menu across from the figure (3 months, 1 year, All time), only once there's more than three months to see.
- **The frame is the plan.** When there is a planned end (a 40-minute run, a 12-week block), the axis runs to it from the first point, so the empty part shows what is left.
- **Name the line.** A reference line says what it means at its own end, in words ("your usual pace"), not just its value.
- **Explain the dip.** Where a logged fact accounts for a drop (a hill, a sick day, a deload), it is written at the point. When nothing logged explains it, say nothing; never guess a cause.

## Do's and Don'ts

### Do:
- **Do** give every screen one lead element in Display or Headline and let the rest recede.
- **Do** keep coral to buttons and your own data.
- **Do** show every long run's duration beside its distance ("up to 13.2 km · about 1 h 20").
- **Do** use the same computed number for a metric everywhere it appears.
- **Do** design the empty, sparse, dense and error state of every view; skeletons match the final layout.
- **Do** show plans as ghosts behind actuals, so the gap is visible without a red word.
- **Do** move things from where they are to where they go, and send Back along the same path.
- **Do** show the result while it is being configured; the commit button only confirms it.

### Don't:
- **Don't** use neon accents, glows, halos, or gradient fills, apart from the fade under the tab bar and at the foot of a post's picture.
- **Don't** nest cards, or put a coloured bar down the side of a box.
- **Don't** give workout types or goal categories their own colours.
- **Don't** fill a muscle with red; it reads as an injury.
- **Don't** use Space Grotesk, JetBrains Mono, or any monospace for numbers or labels; no tracked uppercase eyebrows.
- **Don't** use emoji; monochrome glyphs (✓ ★ →) are fine.
- **Don't** build equal-size stat grids, radial gauges or glowing score rings.
- **Don't** animate a set tick, a keyboard action, or anything that stands before a Start button; no `transition: all`.
- **Don't** add pulsing "live" dots or LIVE / SYNCED badges to static states.
- **Don't** use streak flames, guilt copy, or hype verbs ("Crush it", "Unlock", "Supercharge").
- **Don't** ask for confirmation on reversible actions; act and offer Undo.
- **Don't** roll, count up or animate a number on first render; only real changes move.
- **Don't** put read-only values in pill or button shapes; a filled shape means it can be pressed.
- **Don't** stage entrance builds on screens people open every day, or celebrate a routine action with confetti or bursts.
- **Don't** design a screen that needs studio photography to look right; it must hold up with the user's real numbers and no images.
- **Don't** dress a number up as scenery (flames for calories, waves for water, dot-matrix bars, an illustrated road). The picture must carry the value, or go.
- **Don't** put information only behind hover; every hover reveal has a tap equivalent.
