# Strava: what people like, what they don't, and how its screens are built

Gathered December 24, 2026. Quotes were read from the linked pages, some through a summarising reader, so check one before publishing it.

**Strength:** *many* = several independent people; *few* = 2–4; *one* = one person.

## 1. LOVED
- **L1. Few big live numbers.** Time, split pace and distance are "big and bold… so you can scan them" ([TechRadar, 2024](https://www.techradar.com/health-fitness/strava-is-still-the-best-training-app-for-runners-and-cyclists-but-its-getting-expensive)). One.
- **L2. Restrained color.** "Clean and minimalist", white and gray with orange accents (same review). One.
- **L3. Fast start.** "Just a few taps" (same); "couldn't have been any easier" ([Garage Gym Reviews](https://garagegymreviews.com/strava-fitness-app-review)). Few.
- **L4. Map and stats together.** "Slick" ([T3](https://www.t3.com/active/stravas-latest-update-fixes-a-problem-you-didnt-know-you-had)); "an improvement" ([the5krunner](https://the5krunner.com/2025/07/16/strava-app-redesign/)). Few, reviewers only.
- **L5. A small feed of people you know.** Strava's interviews found this in "almost all" participants; number not given ([2017](https://medium.com/strava-design/understanding-how-athletes-use-the-feed-aae986eaa818)). Many, but old and first-party.
- **L6. Space between posts** separates them well ([Pratt critique, 2023](https://ixd.prattsi.org/2023/01/design-critique-strava-for-iphone/)). One.

## 2. HATED
- **H1. AI summaries.** "Neither is it useful in any way" ([Singletrack](https://singletrackworld.com/forum/bike-forum/strava-athlete-intelligence/): about 19 of 31 posters negative); [TrainerRoad](https://www.trainerroad.com/forum/t/strava-new-ai-feature/97192.md): about 11 of 17. My tallies are approximate. Strava is replacing the feature; its CEO says of the approach, "We shouldn't have done that" ([T3](https://www.t3.com/active/strava-athlete-intelligence-replacement-conversational-ai-1226)). Many; strongest finding.
- **H2. Feed filler:** trivial workouts, joined challenges, a month-end "challenge bomb" ([DC Rainmaker comments, 2021](https://dcrainmaker.com/2021/09/strava-activity-muting.html)). Many.
- **H3. Non-chronological feed** ([Bicycling Australia, 2017](https://bicyclingaustralia.com.au/news/bringbackchronological-strava-make-major-changes-and-users-dont-like-it/)). Many, but old.
- **H4. Unclear record icons.** 4 of 5 testers couldn't tell which button saved the run ([usability test, 2017](https://medium.com/tradecraft-traction/the-struggle-is-real-an-exercise-in-usability-testing-adcc80f2f4b0)). Real test, old version.
- **H5. 2025 activity page** "tries to cram the map, stats and photos onto a single page". Few; *search snippet only* ([thread](https://communityhub.strava.com/general-chat-2/feedback-on-new-mobile-app-interface-for-activities-bad-ui-decisions-8887)).
- **H6. "HUGE pause button"** pressed by accident in a pocket. One; *search snippet only* ([thread](https://communityhub.strava.com/strava-features-chat-5/feedback-on-new-activity-recording-screen-10605)).
- **H7. Buried or tiny stats.** "Have to dig around to find different stats" ([Google Play, 2020](https://play.google.com/store/apps/details?id=com.strava&hl=en_US), 11 found it helpful); text "can be very small" (TechRadar). Few.

## 3. ANATOMY
**Feed card** ([Google Play screenshots](https://play.google.com/store/apps/details?id=com.strava&hl=en_US), so marketing images):
1. Avatar, name, sport icon, time and place
2. Title
3. **Three figures** (Distance, Time, Elevation), plus an Achievements count with small medals
4. One large photo
5. Kudos and comment counts
6. Three icon-only actions
7. A comment preview

- Runs normally show pace; elevation replaces it above 100 ft per mile. A card gets at most one achievement banner ([support](https://support.strava.com/en-us/articles/15401664-activity-stats-in-the-feed)).
- The screenshot shows no splits, charts, calories or heart rate.

**Live screen** ([support](https://support.strava.com/en-us/articles/15402137-how-do-i-record-an-activity-on-strava)):
- Map view with stats; tap the stats for the full view.
- Three main figures: time, split pace, distance (TechRadar, T3).
- Pause button. Beacon, sensor, audio and auto-pause sit in a pull-up sheet.
- I found no published text sizes and no current live screenshot.

**Run page:**
1. Map, with a sheet over it
2. Avatar, name, time and place
3. Title
4. Two-column grid: Distance, Avg Pace, Moving Time, Elevation, Calories (a sixth cell may be hidden)
5. Device (all from the screenshots)
6. AI summary "under the stat box" ([support](https://support.strava.com/en-us/articles/15401629-athlete-intelligence-on-strava))

Further down, exact order unconfirmed: results, splits, effort, pace analysis, heart rate. Personal records also appear as [medals on the map](https://www.bikeradar.com/news/strava-sticker-stats-spring-2025-updates). The lifting page has four figures: Elapsed Time, Total Volume, Total Sets, Avg Heart Rate.

## 4. COPY / AVOID
The numbers are my inference from the findings cited.

1. **Feed card: at most 3 figures**, each with a one-word label. Run: distance, pace, time. (Anatomy)
2. **Feed card: at most 1 record mark**; no splits, charts or calories. (Anatomy, H7)
3. **Feed: workouts only, newest first.** No tips, challenges or promos between cards. (H2, H3, L5)
4. **No generated sentences** on cards or the run page. If a coach note stays, one line, hidden until tapped, with an off switch. (H1)
5. **Live screen: exactly 3 figures** (time, distance, pace), the largest text in the app; everything else in a pull-up sheet. (L1, H7)
6. **Live controls: words, not just icons** ("Pause", "Resume", "Finish"). Finish appears only after Pause, and an accidental touch must not pause. (H4, H6)
7. **Run page order: map, title, up to 6 figures in two columns, splits, then charts.** Tapping the map opens it full screen. Placing splits above charts is my call. (Anatomy, H5, H7)
8. **Coral only for the route, main action and selected tab**; separate cards with space. (L2, L6)

## Gaps
- Reddit was blocked, so there are no first-hand threads. [the5krunner](https://the5krunner.com/2026/12/17/ask-strava-ai-chat/) reports 100+ mostly hostile r/Strava comments on the new AI chat.
- Strava's forum threads now need a login.
- I found no recent usability test.
