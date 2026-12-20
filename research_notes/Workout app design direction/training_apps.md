# Training & logging app design: Hevy, Strong, Strava, Runna, NRC, Ladder, Future, Fitbod, Apple Fitness+/Workout (as of Dec 2026)

Scope note: this covers consumer training and logging apps only. Recovery and wearable apps, desktop training platforms, data viz, general craft references and AI-slop anti-patterns are covered by other researchers. 22 tool calls were made. Several primary sources (Strava brand site, Fitbod blog, TechRadar body text, Built for Mars full teardown) were paywalled, 403'd or returned no body. Gaps are marked as such, not filled in.

Labels used: **[official]** means a company or its credited agency. **[review]** means press or reviewer opinion. **[user]** means app-store, forum or social posts. **[unverified 3P]** means a third-party teardown or guide the company has not confirmed.

---

## 1. Typeface, colour system and visual identity: how disciplined is each app?

### Takeaway
Very few of these apps publish their type or colour specs. The hex values that circulate are mostly third-party approximations. The one consistent signal is discipline: a near-black or white base, one strong brand accent, and colour used to *code workout type* (NRC, Runna) rather than for decoration. Strava's single orange is the clearest one-accent identity. Nike/NRC is the most expressive, but it gets that expressiveness from a system ("high expressive ratio from minimal elements").

### Cited Findings
**Strava**
- The primary orange is usually listed as **#FC4C02 ("Tangelo", ≈ Pantone 1655 C)** **[unverified 3P]** — [Brand Palettes](https://brandpalettes.com/strava-colors/); [Design Pieces](https://www.designpieces.com/palette/strava-color-palette-hex-and-rgb/). Other sites conflict and list **#CC4200 "Grenadier"** as primary — [colorfyi](https://colorfyi.com/th/brands/strava); [Mobbin brand colours](https://mobbin.com/colors/brand/strava). Treat the exact value as unconfirmed. The official source to check is the [Strava API Brand Guidelines](https://developers.strava.com/guidelines/), which was not readable in this pass.
- The wordmark is described as a custom typeface, or a "heavy athletic sans" **[unverified 3P]** — [Made Good Designs: Strava brand guidelines](https://madegooddesigns.com/strava-brand-guidelines/); [designer portfolio](https://kris-portfolio.pages.dev/work/strava).
- Dark Mode arrived late. Strava announced it with a "revised design" targeted for summer 2024 **[review]** — [TechRadar](https://techradar.com/health-fitness/fitness-apps/strava-is-finally-adding-dark-mod-ai-leaderboards-family-plans-and-more) (body not retrieved; headline and search snippet only).

**Runna**
- No official hex values or typeface are published. One third-party guide offers an *unofficial homage* palette: Pace Blue **#4D65FF**, Track Night **#161616**, Finish Coral **#F07561**, Cool Mist **#F2F5F7**, Paper **#FAFAF8**. Its type is a "friendly geometric sans" following the rounded lowercase of the wordmark, and the specimen uses Plus Jakarta Sans as an explicit *stand-in* **[unverified 3P]** — [Made Good Designs: Runna brand guidelines](https://madegooddesigns.com/runna-brand-guidelines/).
- The same guide reads Runna's site as a near-black theme with brighter accents reserved for actions and highlights **[unverified 3P]** — [Made Good Designs](https://madegooddesigns.com/runna-brand-guidelines/).

**Nike Run Club**
- Nike's own standards say **Futura is used sparingly, for large-scale elements, always in all caps** **[official]** — [Nike GPS standards: fonts and typography](https://gps.standards.nike.com/Brand/fonts-and-typography).
- The UI face is disputed. One article says Nike's web UI moved to **Trade Gothic Bold Condensed**, with Helvetica for body text — [Design Your Way](https://www.designyourway.net/blog/nike-font/). An AI-generated design-system summary says **Helvetica Now Text/Display** **[unverified 3P, low confidence]** — [Kombai](https://kombai.com/examples/design-systems/nike-kombai). Neither source is about the NRC app itself.
- **COLLINS** built NRC's "new, extendable design system" for Audio-Guided Runs and Training Plans. Its key ideas:
  - colour works with **AGR colour codes to distinguish workout types on each day of a plan**
  - a "**Motion Signature** turns static brand elements into kinetic expressions"
  - a "**High Expressive Ratio**": a wide expressive range from minimal elements

  The work won 365: AIGA Year in Design (2021) **[official agency]** — [COLLINS case study](https://wearecollins.com/case-studies/nike-run-club); [AIGA 365 entry](https://aiga-365-design-competition.secure-platform.com/a/gallery/rounds/236/details/52810).
- The app looks like "a white background punctuated by bold black text" **[review]** — [DesignRush](https://www.designrush.com/best-designs/apps/nike-run-club).

**Hevy, Strong, Fitbod, Ladder, Future**
- Reviewers describe Hevy's interface as minimalist and uncluttered **[review/user]** — [RepReturn Hevy review](https://repreturn.com/hevy-app-review/).
- Strong is "simple and clean, with just enough minimalism… no fancy graphics" **[review/user]** — [RepReturn Strong review](https://repreturn.com/strong-app-review/).
- Fitbod's 2024 work refreshed the "look and feel" and **refined its tone** for "a sharper, simpler, and more engaging experience" **[official]** — [Fitbod 2024 product roundup](https://fitbod.me/blog/fitbod-2024-product-roundup/) (403 on fetch; search snippet only).
- App Store users call Ladder's design "beautiful" and "wonderfully designed" **[user]** — [LADDER App Store](https://apps.apple.com/us/app/-/id1502936453).
- One reviewer calls Future's UI an "incredible user interface; very well designed and intuitive" **[review]** — [Future reviews roundup, e.g. Garage Gym Reviews](https://www.garagegymreviews.com/future-app-review).

**Apple**
- watchOS 26 (June 2025) brought the Workout app its "biggest update to its layout and navigation since its introduction", with four corner buttons and Liquid Glass styling **[official/review]** — [Apple Newsroom, June 2025](https://www.apple.com/newsroom/2025/06/watchos-26-delivers-more-personalized-ways-to-stay-active-and-connected/); [MacRumors](https://www.macrumors.com/2025/06/10/apple-watch-workout-app-watchos-26/).
- Apple's Dec 2026 Health/Fitness+ release says nothing about type, colour or motion. The visual signals it does show are context-ordered cards, Activity rings and a glanceable "Health Age" metric **[official]** — [Apple Newsroom, 14 Dec 2026](https://www.apple.com/newsroom/2026/12/the-redesigned-apple-health-app-is-now-available/).

### Inferences
- The premium feel comes from **restraint plus one ownable signal**: Strava's orange, Nike's all-caps Futura used only at display scale, Apple's rings. Nobody premium spreads three accents across the UI. Where many colours appear (NRC, Runna), they are a **semantic code for session type**, not decoration. That directly fits Peak's need to tell strength, run and recovery apart.
- NRC's rule (display face *sparingly*, at large scale, all caps; a neutral grotesk for everything else) is a copyable typographic discipline for a desktop window. Use one expressive display face for hero numbers and session titles, and a quiet text face for tables.

### Gaps
- No official typeface was confirmed for Hevy, Strong, Strava UI, Runna, Ladder, Future or Fitbod. No official hex palettes were found except via unverified third parties. Mobbin and Page Flows screen libraries need logins, so they were not checked.
- Apple apps are generally understood to use SF Pro / SF Compact, with Move/Exercise/Stand rings in red/green/cyan. This was *not* confirmed in this pass and should be verified against Apple HIG before citing.

---

## 2. How the core loop is laid out: live set logger, run-plan workout card, activity feed and detail

### Takeaway
The best strength loggers (Hevy, Strong) share one grammar. A vertical list of exercise blocks; each block is a table of set rows (set # / previous / weight / reps / ✓). One tap ticks a set and auto-starts the rest timer. "Previous" values sit inline, so the user never navigates away. Runna and NRC lay out runs as named sessions with a stated purpose and a warm-up→main→cool-down structure. Strava's 2025 work cut down mode switching on the record screen (metrics now overlay the map).

### Cited Findings
**Hevy (strength logger)**
- Adding a set is a single tap and editing weight or reps takes two taps. A built-in rest timer **starts automatically after each logged set** **[review]** — [RepReturn Hevy review](https://repreturn.com/hevy-app-review/).
- During live workouts, past values show in a "Previous" column **[official]** — [Hevy App Store](https://apps.apple.com/is/app/id1458862350?l=en-gb).
- "+ Add Set" is a grey button. Swiping left reveals a red Delete. Tapping the set number changes its type (warm-up, failure, drop, normal) **[official]** — [Hevy features/help](https://www.hevyapp.com/?p=10508); [Hevy help centre](https://help.hevyapp.com/hc/en-us/articles/35700454899991).
- One user calls Hevy "the best AW [Apple Watch] strength logger" because it shows exercise, reps and weight on **one screen**, plus the previous set and the current set position **[user]** — [Bevel feedback board](https://feedback.bevel.health/feature-requests/p/strength-trainer-ui).
- **Live PR**: a PR raises an in-workout notification, and a medal appears on that set and on the saved workout **[official]** — [Hevy Live PR](https://www.hevyapp.com/features/live-pr/); [Hevy help](https://help.hevyapp.com/hc/en-us/articles/36012016405655).

**Strong**
- Called "the best pure logging app… the interface sets the standard for logging" **[review]** — [RepReturn Strong review (2026)](https://repreturn.com/strong-app-review/).
- The free tier covers unlimited logging, a 450+ exercise library, rest timer, 1RM calculator and history, but limits templates to 3. Premium costs $9.99/mo or $29.99/yr **[review]** — [RepReturn](https://repreturn.com/strong-app-review/).
- Weak spots:
  - 2025 users report bugs, including deleted saved workouts and crashes on finishing a workout, and say the app "has been abandoned for some time" **[user]** — [unitQ scorecard](https://unitq.com/unitq-scorecards/strongworkouttracker).
  - Watch sync is unreliable, and the watch adds only one set at a time **[user]** — [RepReturn](https://repreturn.com/strong-app-review/).

**Ladder / Future / Apple Gym Strength (coach-led strength)**
- Ladder's in-workout screen has an on-screen **countdown timer, a progress bar at the top showing how far through the session you are, and a voiceover announcing the next move** **[review]** — [Bustle](https://www.bustle.com/wellness/ladder-app-review).
- Ladder runs training in 5–6-week blocks that progressively get harder within a chosen track **[review]** — [Garage Gym Reviews](https://www.garagegymreviews.com/ladder-app-review).
- Future's flow: open the app, pick today's workout, tap start, and the coach's audio sets expectations. A **"record form" button mid-workout** sends a clip to the human coach. Coaches check in after sessions and ask whether the next ones should be harder or easier. There is no real-time coaching **[review]** — [Garage Gym Reviews](https://www.garagegymreviews.com/future-app-review); [Healthline](https://www.healthline.com/nutrition/future-fitness-review); [BarBend](https://barbend.com/future-app-review/).
- **Apple Fitness+ Gym Strength (Dec 2026, iOS 27.3)**:
  - personalised four-week plans that adapt to consistency and performance
  - each workout recommends exercises, reps, sets and load, with trainer video demos
  - the user logs exercises, sets and load from the Watch
  - the in-progress screen shows a **timer + rep counter**, with a trainer demo video on iPhone
  - "**Training Note**" (Apple Intelligence) gives coaching plus updates on milestones and weekly wins

  **[official]** — [Apple Newsroom, 14 Dec 2026](https://www.apple.com/newsroom/2026/12/the-redesigned-apple-health-app-is-now-available/).

**Runna / NRC (run plan and workout card)**
- Runna plans show when to run, how long and at what pace **[review]** — [Tom's Guide](https://www.tomsguide.com/reviews/runna-app).
- Every Runna workout has "a well-written description of its purpose" and is laid out from warm-up to cool-down **[review]** — [AOL/Runner's World](https://www.aol.com/articles/inside-controversy-surrounding-strava-run-162700562.html).
- Runna sets pace targets or ranges for most sessions, with effort-based options. Paces come from previous runs and update when race times change **[review/user]** — [Autonomous.ai review](https://www.autonomous.ai/en-IT/ourblog/runna-app-review-what-training-with-runna-is-really-like); [Runna App Store](https://apps.apple.com/gb/app/runna/id1594204443).
- Runna's **Pace Prompter** tells you live to speed up or slow down **[review]** — [TechRadar Runna review](https://www.techradar.com/health-fitness/fitness-apps/runna-review).
- Runna's plans read "like a human coach's notes: named sessions, target paces, plain-language comments" **[unverified 3P]** — [Made Good Designs](https://madegooddesigns.com/runna-brand-guidelines/).
- NRC redesign problem: users didn't realise how much coaching the app had, and couldn't find run types as the library grew. COLLINS cut run types to **three categories: Everyday, Speed, Long**:
  - Everyday runs use a pattern drawn from shoe-sole treads.
  - Speed runs use expressive type for Tempo, Interval, Hill and Fartlek.
  - Long runs use layered, repeating silhouettes (the "trance" of endurance).

  Plan covers use three architectures: numerals for distance plans, illustration for intro plans, and a flexible one for standalone plans **[official agency]** — [COLLINS](https://wearecollins.com/case-studies/nike-run-club).

**Strava (record, feed, activity)**
- The **July 2025 record-screen redesign** put key metrics *over the map*, so there's no MAP/DATA toggle. It also gave PACE more prominence for runs, made sport type and route selection more prominent at the start, and added real-time splits and Live Laps. The reviewer's verdict: "an improvement, but it still ranks low on the excitement scale" **[review]** — [the5krunner, 16 Jul 2025](https://the5krunner.com/2025/07/16/strava-app-redesign/); [BikeRadar](https://www.bikeradar.com/news/strava-redesigned-record-feature).
- Nav history:
  - Tabs went from Home/Explore/Record/Profile/Training to **Home / Maps / Record / Groups / You**.
  - The **You** tab collects Progress (recent activities) and Activities, filterable by sport, distance, time, elevation, date and type. Strava's reason: "easier for users to navigate to the features they're looking for".
  - Note the date: beta reported **March 2021**, older than the requested window.

  **[review]** — [BikeRadar (2021)](https://www.bikeradar.com/news/strava-beta-test-layout/); [road.cc](https://road.cc/index.php/tech_news/new-look-incoming-stravas-app-layout-283095/); [Cycling Weekly](https://cyclingweekly.com/news/product-news/a-new-look-for-strava-app-with-updates-to-the-navigation-bar-498270).
- Sept 2025: the Apple Watch app was redesigned with a "performance-focused" interface and Live Segments **[review]** — [9to5Mac](https://9to5mac.com/2025/09/04/strava-updates-apple-watch-app-introduces-live-segments/); [the5krunner](https://the5krunner.com/2025/09/04/strava-updates-apple-watch-app-with-new-interface-plus-live-segments/).
- A later refresh added a new map engine, searchable routes and **tappable stickers** on activities **[review]** — [T3](https://www.t3.com/us/active/strava-drops-major-refresh-with-new-map-engine-searchable-routes-and-tappable-stickers).

**Apple Workout app (watchOS 26) is a cautionary tale**
- The redesign replaced the big tappable workout tiles with a scrolling full-screen view per workout type plus corner buttons (data view, music, goals, Workout Buddy) **[review]** — [Engadget](https://www.engadget.com/wearables/watchos-26-preview-its-the-little-things-140035949.html).
- Nov 2025 complaints **[user, via press]** — [MacRumors, 20 Nov 2025](https://www.macrumors.com/2025/11/20/apple-watch-users-workout-app-complaints/):
  - the play button appears late, after an animation, and its "touch targets are way too small", so users start the wrong workout or need repeated taps
  - lag, and lost muscle memory from moved controls
  - hard to use with wet hands
  - metrics hidden when custom intervals start

### Inferences
- **The logger table is the core artefact.** Columns are Set · Previous · kg/lb · Reps · ✓. The ✓ is the primary action, and ticking it fires three things: the rest timer, the PR check and the volume tally. This is the pattern most worth copying exactly. **It transfers very well to desktop.** A desktop window can widen the table with RPE, target and rest columns, plus inline history or a chart in a side panel. It can also add keyboard entry: Tab across cells, Enter to tick, ↑/↓ between sets. Mobile apps can't offer that.
- Things that *don't* transfer to desktop: swipe-to-delete (use hover row actions or a ⋯ menu); one-handed bottom sheets; watch-first glance layouts; audio-led coaching as the main interface (useful on the gym floor, not at a desk). Peak's desktop window is more likely a *planning, review and coach* surface than the mid-set device. Make the live logger fast and legible at arm's length (large weight and rep numerals), but expect the deep, analytical surfaces to carry more weight.
- Session = named, with a purpose, and structured. Runna and NRC both present a session as **Name + why it matters + warm-up/main/cool-down + targets**, written like coach notes. This maps directly to Peak's coach copy and to its rule that "each session has a set time, place and one backup slot".
- The watchOS 26 backlash shows that motion must never sit between the user and the primary action. Starting a session or ticking a set has to be instant, with a large target, and never gated by an animation.

### Gaps
- No primary teardown of Fitbod's workout screen was retrieved, so there's nothing sourced on its muscle-recovery heat map or exercise card in this pass. The Fitbod blog returned 403. Nothing sourced on Strava's activity-detail layout (splits table, map hero, kudos and comments order) beyond the record screen. No DC Rainmaker coverage of Runna turned up.

---

## 3. How progress over time is shown, and what reviewers praise or criticise

### Takeaway
Progress is shown in three registers. **Per-set PR medals** (Hevy), **per-activity achievements and segments** (Strava's Live Segments, Local Legend crowns, real-time splits) and **long-run summaries** (Ladder Journal, Apple's Training Note "weekly wins", Health Age line graph). The praised versions are glanceable and tied to the moment. Criticism is mostly about reliability and paywalls, not visual design.

### Cited Findings
- Hevy's PR medals cover only certain record types ("most session reps and best set") **[official]** — [Hevy help](https://help.hevyapp.com/hc/en-us/articles/36012016405655). A user describes them as "small little trophies… every time you break your own PR" **[user]** — [Lemon8](https://lemon8-app.com/mariessajeffrey/7240651475985187329?region=sg).
- Strava's Saved area holds achievements, favourite routes and segments, and **Local Legend crowns**. Progress lives in **You** (2021 layout) **[review]** — [BikeRadar](https://www.bikeradar.com/news/strava-beta-test-layout/). In 2025, subscribers got **Live Segments** with real-time progress against best efforts, plus **real-time splits** **[review]** — [the5krunner](https://the5krunner.com/2025/07/16/strava-app-redesign/).
- The **Ladder Journal** visualises rep and weight progress over time. Each completed day gets "a big green tick" **[review]** — [Bustle](https://www.bustle.com/wellness/ladder-app-review).
- Apple (Dec 2026):
  - Training Note gives updates on **milestones and weekly wins** and shows strength progress
  - Health's Insights tab **re-orders cards by time of day** (sleep or readiness in the morning, rings later)
  - the Longevity tab shows a seven-category visualisation, a **Health Age** metric with drill-down, and a Health Age history line graph

  **[official]** — [Apple Newsroom, Dec 2026](https://www.apple.com/newsroom/2026/12/the-redesigned-apple-health-app-is-now-available/).
- Criticism found:
  - Strong: data loss, crashes and neglect **[user]** — [unitQ](https://unitq.com/unitq-scorecards/strongworkouttracker).
  - Runna: some users report runs failing to record **[user]** — [Trustpilot](https://www.trustpilot.com/review/runna.com?page=2).
  - Ladder: not for "true beginners", limited personalisation, $29.99/mo **[review]** — [Garage Gym Reviews](https://www.garagegymreviews.com/ladder-app-review).
  - Future: about $150–$199/mo and no real-time coaching **[review]** — [Healthline](https://www.healthline.com/nutrition/future-fitness-review); [Garage Gym Reviews](https://www.garagegymreviews.com/future-app-review).

### Inferences
- Peak's build-relative score and "Me" page sit *above* what these apps show, since none of them benchmark against personal potential. But the **PR medal inline on the set row** and a **weekly wins** summary are proven, cheap reward mechanics that fit Peak's rule to "lead with short-term wins".
- Apple's time-of-day card ordering is a good desktop idea: a home dashboard that leads with what matters *now* (today's session in the morning, the review after the session).

### Gaps
- No sourced specifics on chart styling (line versus bar, colour, axis density) for Hevy's or Strong's exercise-history graphs, or for Strava's fitness and progress charts. Those need screenshots from Mobbin or the App Store, which weren't reachable.

---

## 4. Session-end / workout-complete screens: what they look like and why they feel rewarding

### Takeaway
The rewarding end screens make effort **tangible and shareable at the moment of the win**. Hevy's signature move turns total volume into a familiar object ("You lifted an entire bus"). Then it generates a share card straight away, with templates for workout details, PRs or volume on a dark, light or transparent background.

### Cited Findings
- Hevy's post-workout moment, "**You lifted an entire bus**", converts total weight into a familiar object, frames finishing as an achievement, and generates a social card "while the win is fresh" **[unverified 3P — Built for Mars UX Bite, paywalled summary]** — [Built for Mars: Hevy](https://builtformars.com/company/hevy) (profile updated 15 Dec 2026).
- After saving, Hevy users swipe through share designs highlighting workout details, PRs or training volume, on a **dark, light or transparent background**. Medals persist on PR sets in the saved workout **[official]** — [Hevy Shareable](https://www.hevyapp.com/features/shareable/); [Hevy Live PR](https://www.hevyapp.com/features/live-pr/).
- Ladder: a green tick per completed day, and teammates exchange workout awards and selfies in a team chat **[review]** — [Bustle](https://www.bustle.com/wellness/ladder-app-review).
- Future: the human coach follows up after the session, which reviewers describe as accountability **[review]** — [Garage Gym Reviews](https://www.garagegymreviews.com/future-app-review).
- Apple's newsroom does not describe a separate Gym Strength post-workout summary screen **[official]** — [Apple Newsroom, Dec 2026](https://www.apple.com/newsroom/2026/12/the-redesigned-apple-health-app-is-now-available/).

### Inferences
- Copyable end-screen recipe:
  1. one big honest number (volume, duration, sets)
  2. a human-scale comparison
  3. PRs listed with their medal
  4. one line of coach feedback (Future, Apple Training Note)
  5. a share card

  For Peak, the coach line must stay honest per VISION.md: celebrate the real win and never call an off-track plan on track. Peak's no-emoji rule also means using typographic medals and badges rather than emoji trophies.
- On desktop, a share card becomes "copy image" or "export", which is less central. The summary also has room to sit next to the plan's next session, closing the loop rather than ending it.

### Gaps
- No sourced description of Strava's post-activity screen (Athlete Intelligence summary, achievements tray) or NRC's run-complete screen in this pass. Haptics on session end aren't documented in any source found.

---

## 5. Recurring patterns across the good ones vs app-specific signatures (plus motion, haptics, empty states, voice)

### Takeaway
Patterns the good apps share:
- one accent colour, or colour as semantic session-type code
- a big numeral hero for the live metric
- a table-style set logger with inline "previous" values
- one-tap complete that auto-starts timers
- named sessions with a stated purpose
- PRs flagged in context
- an immediate share card

Signatures:
- Strava: orange, segments and crowns, map-first
- NRC: sole-tread patterns, an expressive type system, Futura caps, a motion signature
- Hevy: the volume-as-object payoff and PR medals
- Runna: coach-note session copy and the Pace Prompter
- Future: a human coach and form-video loop
- Apple: rings and context-ordered cards

### Cited Findings
- Motion as identity: NRC's "Motion Signature" turns static brand elements into kinetic ones, generating a "wide expressive range from minimal elements" **[official agency]** — [COLLINS](https://wearecollins.com/case-studies/nike-run-club).
- Motion as liability: the watchOS 26 play button "loads late" behind an animation, and users report slow animations and lag **[user, via press]** — [MacRumors](https://www.macrumors.com/2025/11/20/apple-watch-users-workout-app-complaints/).
- Voice:
  - NRC frames running as "a deeply personal practice" and a "community of support" **[official agency]** — [COLLINS](https://wearecollins.com/case-studies/nike-run-club).
  - Runna is friendly, direct and encouraging, focused on the next session rather than the technology, per its founders' line "We're here for and because of our users" **[unverified 3P]** — [Made Good Designs](https://madegooddesigns.com/runna-brand-guidelines/).
  - Fitbod explicitly "refined our tone" in 2024 **[official]** — [Fitbod 2024 roundup](https://fitbod.me/blog/fitbod-2024-product-roundup/).
- Audio and voice as an interaction channel: Ladder's voiceover announces the next move, Future's coach audio sets up the session, and Runna's Pace Prompter speaks pace corrections **[review]** — [Bustle](https://www.bustle.com/wellness/ladder-app-review); [Garage Gym Reviews](https://www.garagegymreviews.com/future-app-review); [TechRadar](https://www.techradar.com/health-fitness/fitness-apps/runna-review).
- Redesign record, 2023–2026:
  - Strava: Dark Mode and a revised design (2024), the record screen (Jul 2025), the Watch app (Sep 2025) and a map engine with stickers.
  - Fitbod: look-and-feel and tone refresh (2024).
  - Apple: watchOS 26 Workout layout (Jun 2025, backlash Nov 2025), iOS 26.1 manual workout logging and custom workouts in Fitness, and Fitness+ homepage redesign with Gym Strength (Dec 2026).
  - NRC: the COLLINS system (2020–21, older than the window).

  Sources: [TechRadar](https://techradar.com/health-fitness/fitness-apps/strava-is-finally-adding-dark-mod-ai-leaderboards-family-plans-and-more); [the5krunner](https://the5krunner.com/2025/07/16/strava-app-redesign/); [9to5Mac](https://9to5mac.com/2025/09/04/strava-updates-apple-watch-app-introduces-live-segments/); [T3](https://www.t3.com/us/active/strava-drops-major-refresh-with-new-map-engine-searchable-routes-and-tappable-stickers); [Fitbod](https://fitbod.me/blog/fitbod-2024-product-roundup/); [MacRumors](https://www.macrumors.com/2025/06/10/apple-watch-workout-app-watchos-26/); [9to5Mac Fitness](https://9to5mac.com/2025/12/30/ios-26s-fitness-app-has-three-upgrades-ready-for-new-years-goals/); [Apple Newsroom](https://www.apple.com/newsroom/2026/12/the-redesigned-apple-health-app-is-now-available/).

### Inferences
- **Mobile patterns that transfer to Peak's desktop:**
  - the set-logger table (it gets better with width and a keyboard)
  - one-tap ✓ that auto-starts rest
  - inline previous and PR medals
  - named sessions with purpose and structure
  - colour-coding by session type
  - big numeral heroes
  - context-ordered home cards
  - a weekly-wins summary
  - the volume-as-object end beat
- **Ones that don't transfer, or need rethinking:**
  - bottom tab bars (use a left sidebar)
  - swipe gestures (use hover actions)
  - full-screen single-metric watch layouts
  - corner-button watch navigation
  - audio-first coaching
  - share cards as the primary end action
  - map-first record screens (not relevant to gym-first Peak)
- The app-specific signature most worth emulating in *spirit* is NRC's. One small vocabulary of shapes, type and motion is systematised to mark session types (Everyday/Speed/Long ≈ Peak could do Strength/Power/Conditioning). That gives identity without decoration.
- Biggest risk to avoid: Apple's lesson that motion or relayout must not slow the primary action, and Strong's lesson that a lovely, minimal logger loses users if it loses their data.

### Gaps
- Nothing sourced on haptics for any app beyond what's implied. Same for empty states: no source described a first-run or empty logger or feed. NRC's current (2024–26) app typeface is unconfirmed. Hevy, Strong and Fitbod type scale, spacing and density numbers weren't found; they need screenshots measured from Mobbin or the App Store. Hevy's accent blue and Strong's palette weren't found in any source. Nothing confirms whether Future's 2025 "Future: Personalized Workouts" App Store listing (id6744624390) is a separate cheaper or AI product; it returned 404.

### Source list
- Official / agency: [COLLINS: Nike Run Club](https://wearecollins.com/case-studies/nike-run-club) · [Nike GPS typography standards](https://gps.standards.nike.com/Brand/fonts-and-typography) · [AIGA 365 NRC](https://aiga-365-design-competition.secure-platform.com/a/gallery/rounds/236/details/52810) · [Apple Newsroom, Dec 2026 Health/Fitness+](https://www.apple.com/newsroom/2026/12/the-redesigned-apple-health-app-is-now-available/) · [Apple Newsroom, Jun 2025 watchOS 26](https://www.apple.com/newsroom/2025/06/watchos-26-delivers-more-personalized-ways-to-stay-active-and-connected/) · [Hevy Shareable](https://www.hevyapp.com/features/shareable/) · [Hevy Live PR](https://www.hevyapp.com/features/live-pr/) · [Hevy help](https://help.hevyapp.com/hc/en-us/articles/36012016405655) · [Fitbod 2024 roundup](https://fitbod.me/blog/fitbod-2024-product-roundup/) · [Strava API brand guidelines](https://developers.strava.com/guidelines/) · App Store: [Hevy](https://apps.apple.com/is/app/id1458862350?l=en-gb), [Strong](https://apps.apple.com/app/strong/id464254577), [LADDER](https://apps.apple.com/us/app/-/id1502936453), [Runna](https://apps.apple.com/gb/app/runna/id1594204443), [Future](https://apps.apple.com/app/id1288178982), [Fitbod](https://apps.apple.com/app/id1041517543)
- Press / reviews: [the5krunner Strava Jul 2025](https://the5krunner.com/2025/07/16/strava-app-redesign/) · [the5krunner Strava Watch](https://the5krunner.com/2025/09/04/strava-updates-apple-watch-app-with-new-interface-plus-live-segments/) · [BikeRadar Strava layout (2021)](https://www.bikeradar.com/news/strava-beta-test-layout/) · [BikeRadar Strava record](https://www.bikeradar.com/news/strava-redesigned-record-feature) · [road.cc](https://road.cc/index.php/tech_news/new-look-incoming-stravas-app-layout-283095/) · [Cycling Weekly](https://cyclingweekly.com/news/product-news/a-new-look-for-strava-app-with-updates-to-the-navigation-bar-498270) · [9to5Mac Strava Watch](https://9to5mac.com/2025/09/04/strava-updates-apple-watch-app-introduces-live-segments/) · [T3 Strava refresh](https://www.t3.com/us/active/strava-drops-major-refresh-with-new-map-engine-searchable-routes-and-tappable-stickers) · [TechRadar Strava dark mode](https://techradar.com/health-fitness/fitness-apps/strava-is-finally-adding-dark-mod-ai-leaderboards-family-plans-and-more) · [MacRumors watchOS 26 Workout](https://www.macrumors.com/2025/06/10/apple-watch-workout-app-watchos-26/) · [MacRumors complaints Nov 2025](https://www.macrumors.com/2025/11/20/apple-watch-users-workout-app-complaints/) · [Engadget watchOS 26](https://www.engadget.com/wearables/watchos-26-preview-its-the-little-things-140035949.html) · [9to5Mac iOS 26 Fitness](https://9to5mac.com/2025/12/30/ios-26s-fitness-app-has-three-upgrades-ready-for-new-years-goals/) · [TechRadar Runna](https://www.techradar.com/health-fitness/fitness-apps/runna-review) · [Tom's Guide Runna](https://www.tomsguide.com/reviews/runna-app) · [AOL/Runner's World Runna](https://www.aol.com/articles/inside-controversy-surrounding-strava-run-162700562.html) · [Autonomous.ai Runna](https://www.autonomous.ai/en-IT/ourblog/runna-app-review-what-training-with-runna-is-really-like) · [Bustle Ladder](https://www.bustle.com/wellness/ladder-app-review) · [Garage Gym Reviews Ladder](https://www.garagegymreviews.com/ladder-app-review) · [Garage Gym Reviews Future](https://www.garagegymreviews.com/future-app-review) · [Healthline Future](https://www.healthline.com/nutrition/future-fitness-review) · [BarBend Future](https://barbend.com/future-app-review/) · [RepReturn Hevy](https://repreturn.com/hevy-app-review/) · [RepReturn Strong](https://repreturn.com/strong-app-review/) · [DesignRush NRC](https://www.designrush.com/best-designs/apps/nike-run-club)
- Third-party / unverified: [Built for Mars Hevy](https://builtformars.com/company/hevy) · [Made Good Designs Runna](https://madegooddesigns.com/runna-brand-guidelines/) · [Made Good Designs Strava](https://madegooddesigns.com/strava-brand-guidelines/) · [Brand Palettes Strava](https://brandpalettes.com/strava-colors/) · [Design Pieces Strava](https://www.designpieces.com/palette/strava-color-palette-hex-and-rgb/) · [colorfyi Strava](https://colorfyi.com/th/brands/strava) · [Mobbin Strava colours](https://mobbin.com/colors/brand/strava) · [Design Your Way Nike font](https://www.designyourway.net/blog/nike-font/) · [Kombai Nike](https://kombai.com/examples/design-systems/nike-kombai)
- User feedback: [Bevel feedback board (Hevy watch logger)](https://feedback.bevel.health/feature-requests/p/strength-trainer-ui) · [unitQ Strong](https://unitq.com/unitq-scorecards/strongworkouttracker) · [Lemon8 Hevy](https://lemon8-app.com/mariessajeffrey/7240651475985187329?region=sg) · [Trustpilot Runna](https://www.trustpilot.com/review/runna.com?page=2)
