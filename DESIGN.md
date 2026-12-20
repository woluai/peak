---
name: Peak
description: An honest coach that turns a goal and a time commitment into a tracked plan, measured against your own trained ceiling.
colors:
  ground: "#110f0d"
  raised: "#191714"
  overlay: "#211f1c"
  ink: "#eeebe5"
  ink-2: "#a8a49e"
  ink-3: "#807d77"
  ghost: "#45423e"
  fill: "rgba(238,235,229,0.05)"
  fill-strong: "rgba(238,235,229,0.08)"
  hairline: "rgba(238,235,229,0.08)"
  accent: "#5eaceb"
  positive: "#6fb880"
  caution: "#de8f57"
  error: "#e8594f"
  capability-1: "#21303c"
  capability-2: "#2a4b66"
  capability-3: "#326893"
  capability-4: "#4086bd"
  capability-5: "#5eaceb"
  capability-6: "#a5d7ff"
  fatigue-1: "#282320"
  fatigue-2: "#4e372a"
  fatigue-3: "#774c33"
  fatigue-4: "#a6653e"
  fatigue-5: "#d77e49"
typography:
  display:
    fontFamily: "Archivo, -apple-system, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 650
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "'tnum' 1, 'lnum' 1"
    fontVariation: "'wdth' 72"
  headline:
    fontFamily: "Archivo, -apple-system, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 650
    lineHeight: "34px"
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Archivo, -apple-system, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: "20px"
  coach:
    fontFamily: "Archivo, -apple-system, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "22px"
  body:
    fontFamily: "Archivo, -apple-system, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "20px"
    fontFeature: "'tnum' 1, 'lnum' 1"
  label:
    fontFamily: "Archivo, -apple-system, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: "14px"
rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "14px"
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
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    rounded: "{rounded.sm}"
    height: "40px"
    padding: "0 18px"
  button-quiet:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "32px"
    padding: "0 12px"
  input-cell:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    height: "28px"
    width: "40px"
  segmented:
    backgroundColor: "{colors.fill}"
    textColor: "{colors.ink-3}"
    rounded: "{rounded.sm}"
    height: "32px"
  segmented-selected:
    backgroundColor: "{colors.overlay}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    height: "28px"
  rest-bar:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    padding: "14px 24px"
---

# Design System: Peak

Reference screens: `src/mocks/screens/direction.tsx` (gallery group "New direction" at `/mocks.html`). Evidence and sources: `reports/Workout app design direction.md`. Product truth lives in `docs/VISION.md` and `docs/SPEC.md`; this file is visual only. It replaces the neon-lime "performance-tech" look, which `src/theme.ts` still carries until the real screens are restyled.

## Overview

**Creative North Star: "Chalk on Iron"**

A gym's honest materials: warm graphite ground, chalk-white ink, and one cool mark for the thing that matters right now. Peak is an operate surface people use between sets and before runs, so the system is restrained everywhere and spends its character on what no other fitness app has: the body map, the ladder toward your own ceiling, and the coach's plain sentence. Everything else steps back so those three read as the brand.

Hierarchy comes from type size and space, not boxes. Each screen has one large lead element (today's session, the set table, the body map) and everything else recedes beneath it in plain type. Density is generous between groups and compact inside data. Motion is near zero and only ever explains: a thing travels from where it is to where it goes, and a number that changed rolls once. Things that happen often happen instantly.

The old look (near-black #0a0b0d, neon lime with glows, Space Grotesk, JetBrains Mono numbers, one colour per workout type) is an anti-reference. AI tool makers now name that exact combination as a default cluster.

**Key Characteristics:**
- Warm graphite neutrals, chalk ink, one cobalt accent with one meaning.
- One typeface, Archivo, with its condensed width for hero numerals only.
- No cards, no glows, no gradients; groups are separated by space and a heading.
- Colour carries data (capability, fatigue, status), never decoration or category.
- Instant feedback, Undo instead of confirm dialogs, keyboard-first on desktop.

## Colors

Tinted neutrals plus one accent; every other colour is a data scale or a small status mark.

### Primary
- **Cobalt** (accent): marks "you, now, your ceiling" and nothing else: the current set row, today in the week strip, the next milestone, your marker on a distribution, a new record ★, the focus ring, and the top of the capability ramp. Brass (#d6a95b) was tested on the same screens on 2026-12-19 and turned muddy as a ramp fill; cobalt was kept.

### Neutral
- **Graphite Ground** (ground): the window background.
- **Raised Graphite** (raised): sidebar, drawer, the pinned rest bar, table input cells.
- **Overlay Graphite** (overlay): popovers, menus, the command palette, the selected segment, the body-map silhouette.
- **Chalk** (ink): primary text, actual data, the primary button fill. 16.1:1 on ground.
- **Dusty Chalk** (ink-2): secondary text, meta lines, coach-adjacent prose. 7.7:1.
- **Worn Chalk** (ink-3): labels, axis text, column headers, "Previous" values. 4.7:1, the floor: never dim it further.
- **Iron Ghost** (ghost): planned-but-not-done bars, gridlines, rest-day dashes, untested muscles. Non-text only.
- **Chalk Dust** (fill, fill-strong): hover (5%) and pressed or active (8%) fills; quiet buttons and segmented tracks.
- **Hairline** (hairline): rare; input cell borders and the rest bar's top edge only.

### Status
- **Moss** (positive), **Clay** (caution), **Brick** (error): small marks only, always a 6px dot plus a word ("on track", "a bit low"). Brick is for destructive actions and real errors, never a missed day.

### Data ramps
- **Capability** (capability-1 to 6, one hue): strength per muscle, Score, ladders. Rises to the accent, so stronger literally approaches your ceiling. Bands: under 20, 20–39, 40–54, 55–69, 70–84, 85 and up.
- **Fatigue** (fatigue-1 to 5, clay): the recovery map only. Fresh sits near ground.

### Named Rules
**The One Meaning Rule.** The accent means "you, now, your ceiling". If an element is not one of those, it is not cobalt. On most screens the accent appears two or three times.

**The No Category Colour Rule.** Workout types and goal categories get a word and a glyph, never their own colour. Colour is reserved for meaning.

**The No Red Muscle Rule.** Red never fills a muscle; a red body reads as injury. Untested muscles are Iron Ghost with the words "not tested".

**Light theme:** not designed yet. Generate it from the same OKLCH inputs (hue 70–85 neutrals, accent hue 245) rather than inverting hexes.

## Typography

**Display Font:** Archivo at 72% width (condensed), for hero numerals only
**Body Font:** Archivo (with -apple-system, system-ui)

**Character:** one neutral grotesk does all the talking; its condensed width gives the big numbers an athletic, measured voice without a costume font. Licensed OFL; bundle the variable woff2 with the app (the mocks load it from Google Fonts). Tabular figures were verified in both widths.

### Hierarchy
- **Display** (650, 64px hero / 56px score / 36px rest timer, line-height 1, condensed): the one number a screen is about: today's distance, a muscle's score, the rest countdown. One per screen.
- **Headline** (650, 28px, 34px): page and session titles ("Long run", "Muscle-up prep", "Body").
- **Title** (600, 15px, 20px): section and exercise names ("This week", "Strict pull-up").
- **Coach** (400, 15px, 22px, max 34ch): the coach's one sentence. Larger than body because it is the reason the screen exists.
- **Body** (400, 13px, 20px, max 38ch): purpose lines, meta, table cells, pillar rows.
- **Label** (400, 11px, 14px): column headers, axis labels, "Coach", "Rest", "Next". Sentence case.

### Named Rules
**The Tabular Rule.** Every number that can sit beside another number (tables, stats, timers, axes) uses tabular lining figures. No monospace.

**The Unit Rule.** Units are smaller and quieter than their value (15px Dusty Chalk next to a 64px numeral), joined by a non-breaking space: "13.2 km", "5:12 /km", "62 / 100". Durations are written for humans: "about 1 h 20", never seconds.

**The Sentence Case Rule.** No tracked uppercase eyebrows, no monospace labels, no weights under 400 below 15px.

## Layout

A 4px base; steps of 4, 8, 12, 16, 24, 32, 40, 48. Groups are separated by 32–48px of space and a Title, never by a card. Page padding is 24px at the sides. Inside data the rhythm tightens: table rows 36px (set logger) and 26px (dot plots and lists), pillar rows 36px.

Each screen has one lead element, set large and left-aligned; supporting content follows in a single column of meaning. On desktop, detail opens in a right-hand drawer rather than a new page, and a Today control jumps back to now. Offer Comfortable (default) and Compact density; Compact tightens rows, never the space between groups. Hit areas are at least 24px.

**The Felt Not Seen Rule.** If a divider or box is doing the separating, remove it and use space. Hairlines appear only where an edge must exist (an input cell, the pinned rest bar).

**The Ghost Slot Rule.** Where something will be added, show a ghost of it, and let the ghost be the control. A blank session shows one Iron Ghost outline row ("Add an exercise") exactly where the first exercise will land; an unplanned week shows ghost day columns. A new item fills its ghost, so the user sees where it went.

## Elevation & Depth

Flat by default. Depth comes from three tonal steps (ground, raised, overlay). Shadows exist only on things that float over content.

### Shadow Vocabulary
- **Floating** (`box-shadow: 0 1px 2px rgb(0 0 0 / .24), 0 8px 24px rgb(0 0 0 / .32)`): popovers, menus, the command palette, the drawer, with a 1px hairline border.
- **Pinned bar** (`box-shadow: 0 -1px 0 rgba(238,235,229,0.06), 0 -12px 28px rgb(0 0 0 / .32)`): the rest bar pinned to the bottom of a live session.

### Named Rules
**The No Glow Rule.** No zero-offset coloured halos, drop-shadow glows, or gradient fills, on anything. Selection is a Chalk outline, not light.

## Shapes

Small, quiet corners, and most content has no container at all, so radius rarely shows. Input cells and keycaps are gently squared (4px), buttons and rows slightly softer (6px), popovers and the drawer 10px, window-level sheets 14px. Nested radii stay concentric and never exceed the parent. Week bars use 3px; status dots and milestone markers are full circles.

## Components

### Motion

Motion applies to all of them: transitions under 300ms with ease-out `cubic-bezier(0.23, 1, 0.32, 1)`, animate only transform and opacity, everything interruptible. Menus and popovers enter in 150–180ms from scale 0.96 at their trigger and exit in 120ms; context menus are instant; tooltips wait about 400ms the first time, then open instantly; the drawer takes 240–280ms. Logging a set, keyboard actions and shortcut navigation are never animated. Screens and tabs open complete in their first frame, with no staggered build. Spinners appear only after 200ms and stay at least 400ms. The one authored moment is the session-end and new-record reveal (600–900ms total, skippable with a tap or Esc, a cut under reduced motion). It builds in reading order: the lead number first, then its label, then the context lines.

**The Continuity Rule.** Things move from where they are to where they go. A muscle, session or exercise opens its page or drawer from the tapped row or region, and Back collapses it into the same spot; the reverse path is never a generic fade. An added exercise slides into its ghost slot and the rows below make room. Nothing appears from nowhere in the middle of the screen. Same 240–280ms budget as the drawer; under reduced motion it becomes a 150ms crossfade.

**The Changed Number Rule.** When a figure changes because of something the user just did on the same screen (session volume after an edit, a plan's weekly minutes while a session is dragged, a Score after a retest), its digits roll to the new value in about 250ms on tabular figures, so the eye catches what moved. Never on first render: a number that rolls when a screen opens claims a change that did not happen. The action that caused it, such as the ✓ on a set, stays instant.

**The In-Place Confirmation Rule.** A commit confirms where the finger already is: the button's label swaps for a ✓ for about 600ms, then the button returns or the screen moves on. No toast, no modal, no confetti. When the thing just made has a home (a finished session's bar in the week strip), it settles there under the Continuity Rule.

### Buttons
- **Shape:** slightly soft (6px).
- **Primary:** Chalk fill with Graphite text, 40px tall, 14px semibold. One per screen ("Start long run", "Finish session"). Actions use ink, not the accent.
- **Quiet:** Chalk Dust fill, Chalk text, 32px, 13px medium ("+30 s", "Skip").
- **Press / Focus:** drops instantly to scale 0.97 and releases over 120ms; focus is a 2px cobalt outline offset 2px, on `:focus-visible` only. Default cursor on app controls.

### Inputs / Fields
- **Style:** input cells in tables are Raised Graphite, 28 × 40px, 4px corners, hairline border, placeholder shows the previous value in Worn Chalk.
- **Focus:** the border turns cobalt. No glow, no fill change.

### Segmented control
- **Style:** a Chalk Dust track with 2px inset; the selected segment is Overlay Graphite with Chalk text, the others Worn Chalk. Only when there is a real choice (Front / Back); a single value is a plain label.

### Navigation
- **Style:** icon and word: a 22px single-weight line icon (1.5px stroke, round caps) above an 11px label. Flat, no capsule, no top border. The current tab's icon and label are Chalk, label semibold; the others are Worn Chalk, label medium. Never the accent, never a filled icon.
- **Structure:** four tabs, Today · Plan · Body · Coach. Logging is not a tab: a live session takes the whole screen and the tab bar gives way; quick logs (meal, weigh-in, unplanned session) open from a + on Today.

### Set logger (signature)
- **Structure:** exercise Title with its goal on the right ("goal 15"), then a table: Set · Previous · kg · Reps · RPE · ✓. Bodyweight reads "BW".
- **Current row:** a 2px cobalt bar in the left margin and input cells; the row itself is not filled. Done rows are Dusty Chalk with a Chalk ✓; later rows Worn Chalk.
- **Logging:** one tap or Enter on ✓ logs the set, starts rest and checks for a record in one instant, optimistic action with Undo (⌘Z). Tab moves between cells. A record shows a cobalt ★ on the row and one plain line beneath the block ("12 dips, one past your best").
- **Rest bar:** pinned to the bottom on Raised Graphite: "Rest" with a 36px condensed countdown, "Next" with the next set, then quiet "+30 s" and "Skip".

### Builders (weekly plan, session builder)
- **Live summary:** the heading writes itself from the choices ("Push · Bench, dips, rows"), with a ghost line before anything is chosen.
- **Consequences beside the controls:** total time ("about 55 min"), weekly minutes against the commitment, and the long run's allowance update as you change things, under the Changed Number Rule.
- **Commit:** the button only confirms what is already on screen. Nothing new is revealed after pressing it.

### Coach line (signature)
- One sentence in the Coach style under a small "Coach" Label: what changed, because of which signal, what it means this week. No bubble, no avatar, no side bar. The inputs behind it open from "Why" as reviewable notes.

### Week strip
- Seven columns. Planned sessions are Iron Ghost outlines sized by minutes; done sessions fill with Chalk; today's planned session is a cobalt outline; rest days are a short Iron Ghost dash. Day letters in Label, today in Chalk semibold.

### Status rows
- Label on the left, value in Chalk, then a 6px status dot and one word on the right. Never colour alone, never a filled row.

### Milestone ladder
- One horizontal Iron Ghost track. Done milestones are Chalk dots, the next milestone a cobalt ring, later ones small ghost dots. Each shows distance and duration ("16 km, ≈ 1 h 35"); the race shows its date. Expected dates are ranges in prose beneath ("Jan 24 – Feb 7"), never a single day.

### Body map (signature)
- Large and left-aligned with the selected muscle beside it: name, a 56px condensed score "/ 100", "of your ceiling", what builds it and its rank among tested muscles. Fills use the capability ramp; the silhouette is Overlay Graphite; the selected muscle gets a Chalk outline; untested muscles are Iron Ghost. Under it, the ramp as a 6px bar labelled "Starting" to "Your ceiling" with the "not tested" swatch, then a sorted dot plot of every muscle.

### Charts
- Horizontal Iron Ghost gridlines only, three to five ticks, direct labels instead of legends, two text sizes (Label for axes, Body for annotations). Plan in Iron Ghost, your actuals in Chalk, cobalt for now or next. Race day, milestones, deloads and sick days are marked and labelled on the chart. Hover shows a 1px crosshair and updates the chart's header figure in place; arrow keys step by session or week. On touch, press and drag does what hover does, and release clears it. Values live in the header figure, not printed on the marks. Switching range (Week / Month) moves the existing marks to their new positions instead of redrawing, so the eye keeps its place. Lifts: per-session dots with a smoothed line. Weekly load: ghost planned columns behind solid done columns. Readiness: a line inside a ghost "normal for you" band. Rankings: sorted dot plots, never radar charts.

## Do's and Don'ts

### Do:
- **Do** give every screen one lead element in Display or Headline and let the rest recede.
- **Do** keep the accent to "you, now, your ceiling", usually two or three places per screen.
- **Do** show every long run's duration beside its distance ("up to 13.2 km · about 1 h 20").
- **Do** use the same computed number for a metric everywhere it appears.
- **Do** design the empty, sparse, dense and error state of every view; skeletons match the final layout.
- **Do** show plans as ghosts behind actuals, so the gap is visible without a red word.
- **Do** move things from where they are to where they go, and send Back along the same path.
- **Do** show the result while it is being configured; the commit button only confirms it.

### Don't:
- **Don't** use neon accents, glows, halos, or gradient fills, including the old lime #c6ff3d.
- **Don't** nest cards, or put a coloured bar down the side of a box.
- **Don't** give workout types or goal categories their own colours.
- **Don't** fill a muscle with red or use a rainbow or stoplight ramp.
- **Don't** use Space Grotesk, JetBrains Mono, or any monospace for numbers or labels; no tracked uppercase eyebrows.
- **Don't** use emoji; monochrome glyphs (✓ ★ →) are fine.
- **Don't** build equal-size stat grids, radial gauges, glowing score rings, or radar charts.
- **Don't** animate a set tick, a keyboard action, or anything that stands before a Start button; no `transition: all`.
- **Don't** add pulsing "live" dots or LIVE / SYNCED badges to static states.
- **Don't** use streak flames, guilt copy, or hype verbs ("Crush it", "Unlock", "Supercharge").
- **Don't** ask for confirmation on reversible actions; act and offer Undo.
- **Don't** roll, count up or animate a number on first render; only real changes move.
- **Don't** put read-only values in pill or button shapes; a filled shape means it can be pressed.
- **Don't** stage entrance builds on screens people open every day, or celebrate a routine action with confetti or bursts.
- **Don't** design a screen that needs studio photography to look right; it must hold up with the user's real numbers and no images.
