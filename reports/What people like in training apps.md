# What people like in training apps, and what Peak does about it

December 24, 2026. Five passes over Strava, Hevy, Strong, Fitbod, Boostcamp, Jefit, Runna, Nike Run Club, Garmin Connect, Apple Fitness, WHOOP, Oura, Gentler Streak and MacroFactor: about 11,000 App Store reviews, forums, press and design studies. The notes with every source are in `research_notes/What people like in training apps/`. Review counts are keyword matches, so they show themes and not votes. Reddit couldn't be reached.

## What people love

- **Few, big numbers.** Strava's record screen has three figures and its feed card has three. Nike is praised for "the most basic metrics at the most visual".
- **Being shown what to do today.** The most common praise for Runna is that it takes out the guesswork.
- **Last time's numbers in the row, and one tap to log a set.** 62 Hevy reviews mention the first and none of them are low ones.
- **Simple and uncluttered.** Those words are in about one in four Hevy reviews and one in five for Strong.
- **Records.** 90 Hevy reviews bring up PRs or medals. One small moment is enough.
- **Pictures that carry information:** muscle maps, exercise demos, the map of a run.
- **A score first and the reason one tap away.** Apple's Sleep Score says it in about 22 words, with an ⓘ in the corner.

## What people hate

- **Generated sentences about their own workout.** The strongest finding by far. Strava is replacing its AI summaries; its chief executive says "We shouldn't have done that". Google let people hide the coach from its health app after a poll where half said the new look is worse to use.
- **A coach that speaks unasked, or praises everything.**
- **Filler in the feed:** challenges, promotions, trivial activities.
- **Things they need every day being buried.** Garmin's 2024 redesign spread one screen of numbers over many cards. Strong, Jefit and Boostcamp were all marked down for redesigns that added steps.
- **A rest timer under every set,** pop-ups and unclear finish choices.
- **Icons that don't say what they do.** In a 2017 test, four of five people couldn't tell which Strava button saved their run.
- **Pause turning into Stop** by accident.

## What makes an interface good

- Halving the words on a page raised measured usability by 58%. Cutting, laying out for scanning and a neutral tone together raised it by 124% (Nielsen Norman Group, 51 people, 1997).
- People read about a fifth of the words on a page (NN/g, 45,000 page views).
- Runners read pictures on a watch 1.5 to 8 times faster than text (IEEE VIS 2024, 20 people).
- Walking slows reading on a phone by about a fifth, and larger text doesn't win it back.
- Apple: use fewer words if you can, don't repeat information, skip pleasantries. Refactoring UI: labels are a last resort, "3 bedrooms" beats "Bedrooms: 3". Linear: don't compete for attention you haven't earned.
- Nesting deeper isn't the answer to a long list; showing the few that matter and then "All" is.

## What Peak does about it

The ten rules and the budgets at the top of `DESIGN.md`. The word limits are our own judgement, set from the first two points above and from counting words on screens people praise. The rule the reviews add to "fewer words" is the last one: **don't bury what's needed every day.**

| Found | In Peak |
|---|---|
| Three figures | A post has one big number and at most three small ones; a live run has one and two |
| Today first | Today's sessions and their Start are on Train's first screen |
| Last time in the row | "Previous" and grey numbers that one tap logs |
| No generated sentences | The coach only speaks in its own chat |
| Reason one tap away | One ⓘ, always at the top right |
| One rest timer | Pinned to the bottom, the bar itself runs down |
| Clear buttons | Icons alone only for back, close, add, edit, info, search and ⋯ |
| No accidental stop | Finish appears only once a run is paused, and Lock ignores pockets |
