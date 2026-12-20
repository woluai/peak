# Desktop and web training platforms, and the craft of fitness data visualisation (as of December 2026)

Scope: how desktop-class training tools lay out data-dense screens (plan calendar, weekly load, progression, activity detail), plus data-viz craft rules a designer can copy for Peak (Tauri desktop: Today, weekly plan, marathon milestones toward Apr 11, per-muscle strength scores with percentiles, recovery body map, weekly reviews).

Method note: about 19 searches and fetches. The vendor blogs, support docs and forum threads are primary sources. Several platform sources are older than 2024 and are labelled with their dates. Observable Plot's pointer docs returned HTTP 429 and could not be read, so no claims rest on them.

## 1. How the best desktop training tools lay out a plan calendar / week view and a long-range progression view; what users praise or hate

### Takeaway
The settled desktop pattern is a week-per-row calendar with a weekly-totals summary, a planned-vs-completed load bar chart docked above it, and a detail drawer instead of page navigation. Density toggles (expanded/compact/minimal) are standard. Users push back when a redesign spends screen space, flattens the number hierarchy, or hides fields they log every day behind a click.

### Cited Findings

**TrainerRoad (new calendar, announced 2024-09-17)**
- A load chart sits at the top of the calendar: weekly completed (green bars) vs planned (grey bars) over time — [TrainerRoad support: What is Calendar](https://support.trainerroad.com/hc/en-us/articles/360015831912-What-is-Calendar-)
- In the 2024 calendar this chart is "larger and easier to read". Clicking a week's bar jumps to that week. Events, FTP changes and training phases are marked under the bars. The chart can be collapsed — [TrainerRoad forum announcement](https://www.trainerroad.com/forum/t/announcing-the-new-and-improved-calendar/96041.md)
- Clicking a day, a planned workout, a completed activity or a plan opens a drawer that slides in from the right (scheduling, details, performance summary). A right-click menu handles copy, edit and delete. The calendar keeps its scroll position across refreshes and has a "Today" button to jump back — [TrainerRoad forum announcement](https://www.trainerroad.com/forum/t/announcing-the-new-and-improved-calendar/96041.md)
- Complaints were about mobile support (small screens not supported), slow delete and a missing RPE edit in the drawer. The thread had no density or legibility complaints — [same thread](https://www.trainerroad.com/forum/t/announcing-the-new-and-improved-calendar/96041.md)
- Long-running confusion: the planned weekly TSS figure has disagreed with the chart, and unplanned workouts were counted inconsistently (threads from 2018 to the mid-2020s) — [Calendar bug thread](https://www.trainerroad.com/forum/t/calendar-bug-1-overview-bar-do-not-correspond-with-planed-tss-of-that-week/2543.md); [TSS display too confusing?](https://www.trainerroad.com/forum/t/tss-display-in-calendar-view-too-confusing/21393)

**TrainingPeaks (card refresh, published 2020-08, updated 2021-12; older but still the current card model)**
- Bright compliance colour is confined to a strip at the top of each workout card, and the rest of the card is toned down so the text has higher contrast. The old card was black text on a red fill ("not easy to look at"). The new card meets WCAG 2.0 contrast — [TrainingPeaks calendar refresh](https://www.trainingpeaks.com/coach-blog/trainingpeaks-calendar-refresh/)
- Titles, subtext, compliance blocks and icons have "consistent sizing, shape, and placement" across all cards, so the calendar stays scannable for compliance while stats and titles stay readable — [same](https://www.trainingpeaks.com/coach-blog/trainingpeaks-calendar-refresh/)
- Compliance states are green, yellow, orange, red and grey (planned or uncompleted). The athlete guide does not say whether it shows the refreshed calendar or the older one — [TrainingPeaks athlete user guide](https://www.trainingpeaks.com/learn/trainingpeaks-athlete-user-guide/)
- Week Controls copy whole blocks of workouts (coach blog, 2025-08) — [5 calendar efficiency features](https://www.trainingpeaks.com/coach-blog/speed-up-your-coaching-with-5-trainingpeaks-calendar-efficiency-features/)

**intervals.icu**
- The calendar has display modes: "Compact leaves out intervals, minimal also leaves out the name of the activity and flags" — [intervals.icu forum: Calendar and fitness updates](https://forum.intervals.icu/t/calendar-and-fitness-updates/5551/12.md)
- 2026 calendar announcements: customisable calendar colours, an activity "skyline" mini-chart on calendar cards, and "Shrink warmup, cooldown and commutes on the calendar" (last activity 2026-08-19) — [intervals.icu announcements](https://forum.intervals.icu/c/announcements/7?page=1)
- The fitness chart is the classic Performance Management Chart. "Fitness" is a 42-day exponentially weighted average of load (CTL). Days tagged "sick" appear on the chart, which explains dips — [intervals.icu](https://intervals.icu); [TrainerRoad forum thread on intervals.icu](https://www.trainerroad.com/forum/t/thoughts-on-intervals-icu-data-breakdown/24698?page=18)
- **Activity page header redesign (2026-12-07):** name and description come first, then a meta line (date, time, type, gear). Nine key stats per sport (a 3×3 grid on phone), with everything else behind "All fields". Interval chips sit directly above the charts — [intervals.icu forum: New activity page header](https://forum.intervals.icu/t/new-activity-page-header-and-summary-is-here/134105)
- Pushback on that redesign: the collapsed view shows "all values in the same size and without grouping them", so distance and time lost their emphasis. The stat order was confusing (cadence between load and intensity). The layout "takes up much more screen space and makes inefficient use of the available space". RPE, feel and weight are "hidden away in a collapsed menu". The dark background and rounded corners read as stylised rather than clean. Free users could switch back to the classic view — [same thread](https://forum.intervals.icu/t/new-activity-page-header-and-summary-is-here/134105)

**Stryd PowerCenter**
- Calendar redesign (2024-05): an expanded view (detail per day) and a condensed view (more days visible). There is an optional weekly summary of miles, Running Stress Score and duration, and several runs per day are supported. Planned structured workouts appear alongside drill and plyometric suggestions — [Stryd blog](https://blog.stryd.com/2024/05/30/power-up-your-training-with-the-new-stryd-powercenter-calendar-view/)
- Load chart (2020): orange bars for RSS per run, with a white line for the 42-day average — [Introducing the new PowerCenter](https://blog.stryd.com/2020/02/11/introducing-the-new-powercenter/)
- Workouts can be dragged from the library onto the calendar (2025-03) — [Stryd Workout Builder](https://blog.stryd.com/2025/03/20/introducing-the-all-new-workout-builder-editor-in-stryd-powercenter/)

**COROS Training Hub (docs; launched 2021)**
- Load management chart: 12 weeks of base fitness, load impact and fatigue. A 12-week weekly bar chart can be sorted by load, distance or time. A 4-week chart shows rolling 7-day load. The annual chart covers the past 6 months and the coming 6 months of weekly load. The calendar estimates how planned workouts would change fitness — [COROS Training Hub athlete tutorial](https://support.coros.com/hc/en-us/articles/4412383468180-COROS-Training-Hub-Athlete-Tutorial)

**Garmin Connect web (2024 redesign)**
- The redesign (public beta 2024-01-08) focused on the Home/Dashboard. Web got the same "In Focus" and "At a Glance" card layout, and card changes sync between web and mobile — [DC Rainmaker walkthrough](https://www.dcrainmaker.com/2024/01/garmin-connect-mobile-revamp-walk-through.html); [Wareable hands-on](https://www.wareable.com/garmin/garmin-connect-app-update-2024-hands-on)
- Reception was split. Wareable said the change avoided "watering down" the secondary menus, while Garmin forum users called it "a major step backwards" — [Wareable](https://www.wareable.com/garmin/garmin-connect-app-update-2024-hands-on); [Garmin forum](https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-web/401145/fixes-and-improvements-after-the-redesign)
- Garmin Connect+ (paid tier) launched 2025-03-27 — [Garmin Rumors wiki](https://wiki.garminrumors.com/Connect%2B)

**Strava web**
- Analysis view: hovering over the elevation profile or any performance chart updates the readouts (distance, time, speed, elevation) at that point. Click-and-drag on a chart zooms into that section — [Strava support: Ride activity pages](https://support.strava.com/hc/en-us/articles/216919577-Ride-Activity-Pages)
- Spring 2025: Activity Details puts the map, route and media on one page. The progress summary chart gained a comparison mode against past periods (subscribers) — [BikeRadar](https://www.bikeradar.com/news/strava-sticker-stats-spring-2025-updates); [endurance.biz](https://endurance.biz/2025/industry-news/strava-revamps-athlete-intelligence-leaderboards-flyovers-and-progress-analytics)

**Runalyze**
- "Marathon shape" is Runalyze's own heuristic for correcting optimistic VO2max-based race predictions. It uses 26 weeks of weekly volume and 10 weeks of long runs, weighted 2/3 volume and 1/3 long runs. Targets are 10k ≈17%, half ≈42.5%, marathon 100%, 100 km 288%. A sub-3 marathon needs about 92 km/week and an average long run of 31 km — [Runalyze glossary: Marathon shape](https://runalyze.com/glossary/marathon-shape); [Runalyze blog](https://blog.runalyze.com/features/new-marathon-shape-for-other-distances)
- Runalyze's own 2022 review reports a median of 106% against prediction once shape is factored in (vendor figure) — [Runalyze blog](https://blog.runalyze.com/?p=4117)

**Hevy web**
- The web app covers building and planning routines, exercise-progress analysis and friends' workouts. One App Store reviewer: "the desktop browser is wicked sleek… faster on computer rather than phone" for building routines. Graph history is limited on the free tier (three months per an unofficial page) and unlimited on Pro — [Hevy App Store listing](https://apps.apple.com/app/id1458862350); [Hevy features](https://www.hevyapp.com/features/track-workouts/)

**Newer entrant: "My Running Dashboard" (beta, 2026-07)**
- Browser dashboard. It leads with one headline number, Relative Fitness Level (today's fitness as % of all-time peak). Charts plot a 6-week smoothed trend over per-run dots ("together they cover ground that neither view covers alone"), along with fitness/fatigue/freshness and race predictions. A "Time Machine" offers a date picker and slider, day-step arrows and a one-tap return to today. Past predictions stay frozen as they were made. Sanity checks stop a half-marathon prediction from coming out faster than the 10k — [the5krunner](https://the5krunner.com/2026/07/13/my-running-dashboard-analytics/)
- Its critique: Strava and Garmin "show you what happened" but "do not tell you what it means for your fitness" — [same](https://the5krunner.com/2026/07/13/my-running-dashboard-analytics/)

### Inferences
- A pattern Peak can copy: week rows (Mon–Sun) plus a right-hand weekly-totals column; a planned-vs-done bar strip above that doubles as navigation (click a week to scroll to it); race and milestone markers under the bars; a right drawer for detail; a "Today" jump.
- Compliance or status colour belongs in a thin strip or dot (the TrainingPeaks lesson), never as a card fill.
- Offer density modes. Keep the stats users log every session (RPE, bodyweight) visible in the default view, because hiding them was the main complaint about the intervals.icu redesign.
- Keep a hierarchy among numbers: one or two lead figures larger, the rest smaller and grouped by meaning.
- Show what the numbers mean, not just what happened: this is the 2026 entrant's whole pitch, and it matches Peak's honest-coach goal.

### Gaps
- No usable 2024–2026 sources on Final Surge's calendar or chart layout. Search returned only comparison listicles.
- No primary source for Hevy web's chart forms (e1RM line, volume bars) or its layout.
- Garmin Connect web: no 2025–2026 web-specific redesign found.

## 2. Which chart forms suit Peak's data

### Takeaway
Most of Peak's data is change over time. Use lines for continuous trends (e1RM, readiness, fitness), columns for weekly totals with planned shown as a ghost or outline, a sorted dot or bar layout for per-muscle ranking, a distribution strip for percentile position, and sparklines in tables. The FT Visual Vocabulary groups exactly these needs.

### Cited Findings
- FT Visual Vocabulary "Change over time": the line chart is the standard choice. Columns suit one series at a time. A column-plus-line combination shows an amount and a rate together (e.g. weekly load bars plus a rolling-average line) — [Flourish on FT vocabulary](https://flourish.studio/2018/09/28/choosing-the-right-visualisation/); [FT chart-doctor repo](https://github.com/Financial-Times/chart-doctor/blob/main/visual-vocabulary/README.md)
- "Ranking" (where an item's place matters more than its value): ordered bars, slope charts, bump charts — [data.europa.eu visual vocabulary](https://data.europa.eu/apps/data-visualisation-guide/visual-vocabulary)
- "Distribution": histograms; beeswarm or dot plots for individual points (these break down when many points share a value) — [same](https://data.europa.eu/apps/data-visualisation-guide/visual-vocabulary)
- Platform precedent for load: bars per activity or week plus a 42-day average line (Stryd, intervals.icu, TrainerRoad's planned grey vs completed green) — [Stryd](https://blog.stryd.com/2020/02/11/introducing-the-new-powercenter/); [TrainerRoad support](https://support.trainerroad.com/hc/en-us/articles/360015831912-What-is-Calendar-)
- A smoothed trend line over per-session dots is used for efficiency and fitness, because the trend shows direction and the dots show variability — [the5krunner](https://the5krunner.com/2026/07/13/my-running-dashboard-analytics/)
- COROS's annual chart puts 6 months of history beside 6 months of planned weekly load in one view, which suits a build toward a fixed race date — [COROS tutorial](https://support.coros.com/hc/en-us/articles/4412383468180-COROS-Training-Hub-Athlete-Tutorial)
- Runalyze's marathon shape shows race readiness as a % of a target built from volume and long runs — [Runalyze glossary](https://runalyze.com/glossary/marathon-shape)
- Sparklines suit small multiples: "several sparklines may be grouped together as elements of a small multiple" — [Wikipedia: Sparkline](https://en.wikipedia.org/wiki/Sparkline)
- Tufte's normal-range band: show the normal range as a grey band, and readings outside it are the ones to look at. Avoid "vulgar stoplight charts" — [Tufte: Sparkline theory and practice](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/)

### Inferences (recommendations for Peak)
- **Strength progression per lift:** dots per session (best e1RM) with a smoothed line, and the next milestone as a dashed horizontal reference line labelled directly at the right edge. A table of lifts uses one sparkline per row (small multiples) with start and end values printed beside it.
- **Weekly volume/load:** columns per week, with planned as an outline or light grey column behind done as a solid column. An optional rolling-average line goes on the same axis. The bar strip also works as the navigator above the weekly plan.
- **Marathon build-up (to Apr 11):** a timeline from today to race day. Weekly distance columns plus long-run distance dots. The plan's future weeks are drawn lighter or hatched, and a vertical race-day rule is labelled "Apr 11". The ≤10% long-run cap can be drawn as a thin ceiling step line, so the honest limit is visible.
- **Milestone ladder:** a single horizontal track (or vertical rungs) with done, current and next markers, and an expected-range band for the projected date (honest uncertainty, not a single point).
- **Readiness trend:** a line inside a grey normal band (Tufte), with only out-of-band points accented. No red/amber/green stoplight fills.
- **Percentile position:** a thin density curve or a dot strip of the reference population, with the user's marker and a direct label ("72nd pct"). For per-muscle comparison, a sorted dot plot (ranking) beats a radar chart.
- **Recovery body map:** a sequential single-hue ramp (light to saturated), not rainbow colours (see question 3 on colour).

### Gaps
- No primary sources found that evaluate radar or spider charts against dot plots specifically for strength profiles. The recommendation above is inferred from the FT ranking category.
- No source compared percentile bell-curve displays in fitness apps.

## 3. How to typeset numbers and units, and how the best apps keep charts calm

### Takeaway
Use lining, tabular figures in a sans-serif with tabular numerals (mono not required), and a multiplexed font if numbers switch weight. Put units in axis labels and tooltips. Use two text sizes in charts, grey for everything that isn't data, and save the accent colour for the one series that matters.

### Cited Findings
- Use lining figures with tabular spacing: each digit takes the same width, so "124.17 will be the same length as a 680.90, but shorter than a 1,111.17." Proportional figures suit running text only — [Datawrapper: fonts for data visualization](https://www.datawrapper.de/blog/fonts-for-data-visualization)
- Prefer multiplexed fonts, where each character takes the same width in every weight, so bolding a number in a table doesn't shift columns. Sans-serif is usually best. Roboto, Lato, Open Sans, Source Sans Pro and Noto Sans have tabular lining figures — [same](https://www.datawrapper.de/blog/fonts-for-data-visualization)
- "Tabular numerals are a must when displaying numbers in tables" — [data.europa.eu: fonts for numbers](https://data.europa.eu/apps/data-visualisation-guide/fonts-for-numbers)
- Chart text defaults: "sans-serif, regular, sentence case… >12px, (almost) black". Use only two clearly different sizes for labels and annotations (e.g. 12px grey and 14px black) and add emphasis with weight — [Datawrapper: text in data visualizations](https://www.datawrapper.de/blog/text-in-data-visualizations)
- Units go in axis labels, tooltips and annotations, not only in the description. Use 12.8k rather than 12,831. A format like `0.[0]` drops a trailing ".0". Tooltips name the quantity ("3.4% unemployed", not "3.4%"). Avoid rotated axis labels. Outline text that sits on gridlines with the background colour — [same](https://www.datawrapper.de/blog/text-in-data-visualizations)
- Colour count: "Choose 3–10 different colors". With four categories at most, use a minimal palette. Pew: "use shades of a single hue in most charts" — [Datawrapper: colors for data vis style guides](https://www.datawrapper.de/blog/colors-for-data-vis-style-guides)
- "Gray is the most important color in data visualization", for context, missing data and less important data. Use several greys: gridlines lighter than axis labels, titles darker still — [same](https://www.datawrapper.de/blog/colors-for-data-vis-style-guides)
- Keep the brand or accent colour for the single most important element. finn.no left its brand blue out of multi-colour charts because it "will stand out as more important". De-emphasise other series with lower opacity — [same](https://www.datawrapper.de/blog/colors-for-data-vis-style-guides)
- Categorical colours should differ in lightness (still distinguishable in greyscale). Sequential ramps need a wide lightness range. Darker steps get more saturation. WCAG asks 3:1 for graphics and 4.5:1 for text. Most real palettes miss 3:1, so outlines and strokes help — [same](https://www.datawrapper.de/blog/colors-for-data-vis-style-guides)
- Tufte: maximise data-ink, erase non-data ink. Sparklines have no frames or tick marks. "Avoid all data frames" because the layout of numbers and words is the grid. Use one colour or "a judicious mix of 2". Label start and end values, and tie an accent dot to a printed number — [Tufte notebook](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/); [Tufte's data-ink principles](https://jtr13.github.io/cc19/tuftes-principles-of-data-ink.html)
- Aspect ratio: charts somewhat wider than tall, banked so average slopes sit near 45° (a "lumpy profile"). Tufte cites about 5:1 for a financial sparkline and 20:1 for a baseball season — [Tufte notebook](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/)
- Give opposite outcomes the same visual weight (Tufte's critique: "The whiskers showing wins are too light compared to the whiskers showing losses") — [same](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/)
- Status colour as a top strip with neutral card bodies made the TrainingPeaks calendar WCAG-compliant and easier to read — [TrainingPeaks](https://www.trainingpeaks.com/coach-blog/trainingpeaks-calendar-refresh/)

### Inferences
- Peak: set `font-variant-numeric: tabular-nums lining-nums` on every stat, table and axis. Print the unit smaller and lighter than the value ("142 kg", "5:12 /km"), separated by a thin space. Keep units out of bold. Right-align numeric table columns.
- Monospace is unnecessary. A sans-serif with tabular figures aligns digits without looking like code.
- Calm defaults: horizontal gridlines only (lightest grey), no vertical gridlines, no chart borders, the y-axis on the side the eye reads last, at most 3–5 ticks. Plan and context in grey; the user's actual data in the neutral ink colour; one accent for "now" or "next".

### Gaps
- Unit sizing ratios (e.g. unit at 70% of value size) are not specified in any source found. Treat them as a design choice.
- No source compared specific fonts (e.g. Inter vs SF) for multiplexing.

## 4. Interaction patterns that make desktop charts feel good without clutter

### Takeaway
The proven desktop set is a hover readout that updates fixed stat fields (not a floating tooltip box), drag-to-zoom (brushing) on time series, click-a-bar to navigate, collapsible chart panels, and a "Today" or return-to-now control when moving through time.

### Cited Findings
- Strava: the hover cursor updates the value readouts on the page (distance, time, speed, elevation) at that point on any chart, and click-and-drag selects a range to zoom — [Strava support](https://support.strava.com/hc/en-us/articles/216919577-Ride-Activity-Pages)
- TrainerRoad: clicking a week in the top load chart scrolls the calendar to it. The chart collapses. A right drawer holds detail. Scroll position persists, and a Today button returns to now — [TrainerRoad forum](https://www.trainerroad.com/forum/t/announcing-the-new-and-improved-calendar/96041.md)
- My Running Dashboard: "Time Machine" with a date picker, slider, day-step arrows and one-tap return to today, behind an icon — [the5krunner](https://the5krunner.com/2026/07/13/my-running-dashboard-analytics/)
- intervals.icu puts interval chips directly above the activity charts as a selection aid (2026-12) — [intervals.icu forum](https://forum.intervals.icu/t/new-activity-page-header-and-summary-is-here/134105)
- Put exact values in tooltips or annotations rather than on the chart. Tooltips name the metric — [Datawrapper text guide](https://www.datawrapper.de/blog/text-in-data-visualizations)
- Label series directly instead of with legends where possible. Datawrapper does this by default for line charts on desktop — [same](https://www.datawrapper.de/blog/text-in-data-visualizations)

### Inferences
- Peak: hovering a chart shows a thin vertical crosshair, and the chart's header stat ("Week of Mar 2 · 48 km of 52 planned") updates in place. That is calmer than a floating box. A small tooltip is reserved for dense point charts.
- Arrow keys step the crosshair by session or week, Home and End jump to the ends, and Esc clears the selection. This is the keyboard twin of hover and also covers accessibility.
- Drag to zoom (brush) only on long time series (e1RM history, the marathon build), with a "Reset" link that appears only while zoomed.

### Gaps
- Observable Plot's pointer and crosshair documentation could not be fetched (HTTP 429), so no cited specifics on pointer radius or tip behaviour.
- No platform source documented keyboard navigation of charts. The keyboard pattern above is an inference.

## 5. What separates a polished sports chart from a generic dashboard chart

### Takeaway
A polished sports chart is about this athlete's goal: planned beside actual, events and race dates marked on the axis, honest ranges, and one lead number with its meaning. A generic dashboard chart is a styled container of equal-weight series with a legend.

### Cited Findings
- Event and phase annotation under the load bars (events, FTP changes, training phases) — [TrainerRoad](https://www.trainerroad.com/forum/t/announcing-the-new-and-improved-calendar/96041.md)
- Planned vs completed drawn together (grey vs green) — [TrainerRoad support](https://support.trainerroad.com/hc/en-us/articles/360015831912-What-is-Calendar-); COROS shows future planned load beside the past — [COROS](https://support.coros.com/hc/en-us/articles/4412383468180-COROS-Training-Hub-Athlete-Tutorial)
- A single headline number relative to your own peak; predictions kept honest (frozen history, sanity checks, flagged bad data) — [the5krunner](https://the5krunner.com/2026/07/13/my-running-dashboard-analytics/)
- Annotate outliers and the reasons for unusual values. Put explanations next to what they explain — [Datawrapper text guide](https://www.datawrapper.de/blog/text-in-data-visualizations); intervals.icu shows "sick" days on the fitness chart to explain dips — [TrainerRoad forum on intervals.icu](https://www.trainerroad.com/forum/t/thoughts-on-intervals-icu-data-breakdown/24698?page=18)
- Tufte's sports examples pack a season into one dense row (win/loss whiskers, home/road distinguished). He warns against over-reading streaks: compare against randomised sequences, because "Hard to see the difference between real and random" — [Tufte notebook](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/)
- Generic-looking styling was criticised in 2026: the dark background and rounded corners in the intervals.icu redesign read as "stylised" rather than clean, and same-size, ungrouped values lost hierarchy — [intervals.icu forum](https://forum.intervals.icu/t/new-activity-page-header-and-summary-is-here/134105)

### Inferences
- Peak charts should always carry context marks: race day, milestone targets, deload weeks, sick or missed days, each labelled in place.
- Show the plan as a ghost layer, so the gap between plan and actual is the story. This is where the coach's honesty becomes visible.
- Avoid card-in-card containers, legends, gradient fills, 3D or radial gauges, and equal-weight stat grids.

### Gaps
- Nightingale (Data Visualization Society) sports-dashboard teardowns and Dribbble/Medium case studies were not reached within the search budget.

### Source list
- TrainerRoad calendar announcement (2024-09): https://www.trainerroad.com/forum/t/announcing-the-new-and-improved-calendar/96041.md
- TrainerRoad support, What is Calendar: https://support.trainerroad.com/hc/en-us/articles/360015831912-What-is-Calendar-
- TrainerRoad TSS confusion threads: https://www.trainerroad.com/forum/t/tss-display-in-calendar-view-too-confusing/21393 ; https://www.trainerroad.com/forum/t/calendar-bug-1-overview-bar-do-not-correspond-with-planed-tss-of-that-week/2543.md
- TrainingPeaks calendar refresh (2020/2021): https://www.trainingpeaks.com/coach-blog/trainingpeaks-calendar-refresh/
- TrainingPeaks athlete guide: https://www.trainingpeaks.com/learn/trainingpeaks-athlete-user-guide/
- TrainingPeaks calendar efficiency (2025-08): https://www.trainingpeaks.com/coach-blog/speed-up-your-coaching-with-5-trainingpeaks-calendar-efficiency-features/
- intervals.icu activity header redesign (2026-12-07): https://forum.intervals.icu/t/new-activity-page-header-and-summary-is-here/134105
- intervals.icu announcements: https://forum.intervals.icu/c/announcements/7?page=1
- intervals.icu calendar display modes: https://forum.intervals.icu/t/calendar-and-fitness-updates/5551/12.md
- intervals.icu fitness discussion: https://www.trainerroad.com/forum/t/thoughts-on-intervals-icu-data-breakdown/24698?page=18
- Stryd calendar (2024-05): https://blog.stryd.com/2024/05/30/power-up-your-training-with-the-new-stryd-powercenter-calendar-view/
- Stryd PowerCenter (2020): https://blog.stryd.com/2020/02/11/introducing-the-new-powercenter/
- Stryd Workout Builder (2025-03): https://blog.stryd.com/2025/03/20/introducing-the-all-new-workout-builder-editor-in-stryd-powercenter/
- COROS Training Hub tutorial: https://support.coros.com/hc/en-us/articles/4412383468180-COROS-Training-Hub-Athlete-Tutorial
- Garmin Connect 2024: https://www.dcrainmaker.com/2024/01/garmin-connect-mobile-revamp-walk-through.html ; https://www.wareable.com/garmin/garmin-connect-app-update-2024-hands-on ; https://forums.garmin.com/apps-software/mobile-apps-web/f/garmin-connect-web/401145/fixes-and-improvements-after-the-redesign ; https://wiki.garminrumors.com/Connect%2B
- Strava analysis: https://support.strava.com/hc/en-us/articles/216919577-Ride-Activity-Pages ; https://www.bikeradar.com/news/strava-sticker-stats-spring-2025-updates ; https://endurance.biz/2025/industry-news/strava-revamps-athlete-intelligence-leaderboards-flyovers-and-progress-analytics
- Runalyze marathon shape: https://runalyze.com/glossary/marathon-shape ; https://blog.runalyze.com/features/new-marathon-shape-for-other-distances ; https://blog.runalyze.com/?p=4117
- Hevy: https://apps.apple.com/app/id1458862350 ; https://www.hevyapp.com/features/track-workouts/
- My Running Dashboard (2026-07): https://the5krunner.com/2026/07/13/my-running-dashboard-analytics/
- Datawrapper fonts: https://www.datawrapper.de/blog/fonts-for-data-visualization
- Datawrapper text: https://www.datawrapper.de/blog/text-in-data-visualizations
- Datawrapper colours: https://www.datawrapper.de/blog/colors-for-data-vis-style-guides
- EU data viz guide (fonts for numbers / visual vocabulary): https://data.europa.eu/apps/data-visualisation-guide/fonts-for-numbers ; https://data.europa.eu/apps/data-visualisation-guide/visual-vocabulary
- FT Visual Vocabulary: https://github.com/Financial-Times/chart-doctor/blob/main/visual-vocabulary/README.md ; https://flourish.studio/2018/09/28/choosing-the-right-visualisation/
- Tufte sparklines: https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/ ; https://jtr13.github.io/cc19/tuftes-principles-of-data-ink.html ; https://en.wikipedia.org/wiki/Sparkline
