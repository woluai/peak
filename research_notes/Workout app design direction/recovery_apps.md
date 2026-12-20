# Recovery, health and wearable companion apps: visual and interaction design (as of Dec 2026)

Scope: WHOOP, Oura, Bevel, Athlytic, Gentler Streak, Apple Health/Fitness, Google Health/Fitbit, Garmin Connect, Eight Sleep. Research pass on 2026-12-19, using about 18 searches and fetches. Primary sources were used where they could be fetched. WHOOP's own "all-new home screen" page returned 403, so WHOOP details come from search snippets of WHOOP pages and from The 5K Runner. Anything not backed by a fetched or snippet-quoted source is in **Gaps**. That includes most hex values and typefaces: no company publishes them in the sources found here.

---

## 1. How each app shows one headline number and the 2–3 numbers behind it, and what keeps it calm

### Takeaway
The dominant pattern is **three peer scores at the top**: Sleep / Recovery / Strain on WHOOP, and Sleep / Readiness / Activity on Oura. Tapping any one opens its own deep-dive page with its contributors. Calm comes from bounded scales (0–100 or a percentage), personal-baseline framing ("normal for you"), and a single prioritised daily message: Oura's "One Big Thing" and daily highlight, Eight Sleep's Autopilot banner. Apps that explain a score with targets alone, without telling the user what to do with them (Bevel strain, Athlytic), get criticised as vague or confusing.

### Cited Findings
**WHOOP (2025 home-screen revamp, Oct 2025)**
- Sleep, Recovery and Strain sit at the top of the redesigned home screen as three separate dials, each with its own deep-dive page. WHOOP's 2025 recap also mentions iOS widgets that put the three scores on the lock screen. — [WHOOP, everything launched in 2025 (search snippet)](https://www.whoop.com/us/en/thelocker/everything-whoop-launched-in-2025/)
- WHOOP describes a "completely customizable dashboard" where users reorder and prioritise features, plus an all-new action button for Journal, WHOOP Live or starting an activity. — [WHOOP home screen article (search snippet; page 403 on fetch)](https://www.whoop.com/us/en/thelocker/the-all-new-whoop-home-screen/)
- Over a few years the app moved from a multi-tab, swipe-between layout to "a more dense, scrollable home page". In the Oct 2025 revamp the Action (+) button became "more prominent and placed centrally" and Coach moved to the right of the bottom bar, where it stays visible on past days. Coach now remembers user interests. — [The 5K Runner, Oct 2025](https://the5krunner.com/2025/10/15/whoop-homescreen-gets-a-revamp/)
- Recovery is 0–100%, calculated each morning from HRV, resting HR, sleep and respiratory rate. Green 67–100 means "primed" for high strain, yellow 34–66 suits moderate strain, and red 0–33 (one WHOOP page says 1–33) means rest or active recovery. — [WHOOP Recovery 101](https://whoop.com/thelocker/how-does-whoop-recovery-work-101); band edges conflict slightly across WHOOP pages ([WHOOP community](https://www.community.whoop.com/t/what-is-the-recovery-score-and-how-is-it-calculated/107))
- Strain runs 0–21 on a logarithmic scale: Light 0–9, Moderate 10–13, High 14–17, All Out 18–21. Each extra point gets harder to earn, and WHOOP says nobody will reach 21 in practice. — [WHOOP Strain 101](https://whoop.com/thelocker/how-does-whoop-strain-work-101)

**Oura (Oct 2024 redesign with Ring 4; further refresh Oct 2025)**
- Five tabs (Home, Readiness, Sleep, Activity, Resilience) became three: Today, Vitals and My Health. Today has Sleep, Readiness and Activity shortcuts at the top, then a time-of-day "daily highlight", a day timeline with tags, and "Discoveries" that link tagged habits to changes in the data. — [Oura blog, 2024-10-03](https://ouraring.com/blog/new-oura-app-experience/)
- Vitals shows each metric against **the user's personal baseline range**, "what is normal for them and when values shift". A down arrow reveals the top contributors, a side arrow opens full details, and the user can swipe between metrics. This is progressive disclosure in three steps. — [Oura blog](https://ouraring.com/blog/new-oura-app-experience/)
- My Health holds slower metrics such as Cardiovascular Age and Stress Resilience, with weekly, quarterly and yearly reports on "strengths and areas to improve". — [Oura blog](https://ouraring.com/blog/new-oura-app-experience/)
- In the Oct 2025 refresh, Today leads with one key insight, "One Big Thing", chosen from the most relevant scores. Parts of the app "change color depending on biometrics", and Oura Advisor (its AI) sits under My Health. — [9to5Google, 2025-10-20](https://9to5google.com/2025/10/20/oura-app-redesign/)

**Eight Sleep (Spring 2025 redesign)**
- The main screens went from four to two (Home and the Sleep & Health report). The Sleep Fitness Score comes first, with "in range / out of range" status. Its inputs (time slept, consistency, quality) sit directly underneath, so users can see where points were lost. — [Eight Sleep blog](https://www.eightsleep.com/blog/discover-the-2025-spring-release/)
- Score bands: 90–100 excellent, 70–90 good, below 70 means sleep needs attention. — [Eight Sleep, sleep fitness score](https://eightsleep.com/blog/sleep-fitness-score)
- Benchmarks compare the user with their own history or with healthy ranges by age and gender. Charts can be scrubbed, and individual points can be tapped for exact values. — [Eight Sleep blog](https://www.eightsleep.com/blog/discover-the-2025-spring-release/)

**Google Fitbit (redesign announced Aug 2025, public preview Oct 2025)**
- There are four tabs: Today, Fitness, Sleep and Health. Each uses the same structure, data visualisation on top and a feed of cards below. Today's "focus metrics" are a **ring for weekly cardio load** plus bars for steps, readiness and sleep, and the user can choose which appear. — [Engadget](https://www.engadget.com/ai/a-closer-look-at-googles-ai-health-coach-and-the-redesigned-fitbit-app-160041881.html)
- The Today tab keeps its four focus metrics in a more compact layout, and a floating "Ask Coach" button appears on every page. — [9to5Google, Aug 2025](https://9to5google.com/2025/08/20/fitbit-app-coach-redesign/)

**Garmin Connect**
- Training Readiness is "a score and a short message" each day. Manual editions differ in their tiers. One lists green High 50–74 ("Good to go"), orange Moderate 25–49, red Low 1–24, and Poor below that. A later edition adds blue (75–94) and purple "Prime" (95–100) at the top. — [Garmin manual](https://www8.garmin.com/manuals/webhelp/GUID-85E8D94D-E009-4EDD-A980-C9EE59C1F323/EN-US/GUID-C21BE0C8-A08E-4DA1-B6C6-2E0E2DDDB372.html)

**Bevel / Athlytic (Apple Watch companions)**
- Bevel combines sleep, recovery, strain and stress into an "Energy Bank" daily metric and sets a daily target strain. One reviewer said the target strain is something "you don't really know how to implement", and another cancelled over "vague, unhelpful guidance". — [Autonomous.ai Bevel review 2026](https://www.autonomous.ai/ourblog/bevel-app-review), [App Store listing](https://apps.apple.com/us/app/bevel-all-in-one-health-app/id6456176249)
- Athlytic computes Recovery from HRV and resting HR and gives a daily **Target Exertion range** based on it. TechRadar singles out its "Apple-esque ring slider" that shows exertion achieved against the target. App Store reviewers say the design is "confusing at times" and that the Watch and phone sometimes show different numbers (for example 56 against 40). — [TechRadar](https://www.techradar.com/computing/websites-apps/this-app-turns-my-apple-watch-into-a-whoop-band), [App Store](https://apps.apple.com/us/app/athlytic-ai-fitness-coach/id1543571755)

### Inferences
- The copyable default is **one headline number plus three contributor rows directly underneath, each with an in-range/out-of-range mark**, then one sentence. Eight Sleep's "score first, inputs directly beneath" is the cleanest documented version. For Peak, the Peak Score should sit above three or so sub-scores, with the coach's one-line "why" next to it.
- A target range (Athlytic's exertion band, Bevel's target strain) reads as calmer than a pass/fail goal, but only if a plain action comes with it. A number on its own gets called "vague".
- Different surfaces showing different numbers (Athlytic's Watch against phone) damages trust quickly. Peak should compute the score once and show the same value everywhere, with the same timestamp.
- **Desktop transfer:** the mobile "three dials, then tap for a deep dive" pattern becomes a wide window naturally. Put the score and its contributors in a left column, the explanation and trend in the centre, and keep drill-down panels inline instead of pushing new pages. Oura's "down arrow reveals contributors" maps to an expandable row.

### Gaps
- I found no first-party description of WHOOP's dial geometry, stroke widths or the exact layout of the 2025 dials (the main page returned 403).
- Garmin Body Battery's visual treatment, in Connect or on the watch, was not sourced in this pass.
- No source covered Apple Health or Apple Fitness readiness. Apple has no first-party readiness score in the sources found; Activity rings are a goal-progress pattern, not a readiness pattern.
- Bevel's dial and card visuals came from no design source, only reviews.

---

## 2. Colour semantics for good / caution / bad, and how apps avoid traffic-light overload

### Takeaway
WHOOP and Garmin use a literal three-band traffic light (green / yellow / red, with Garmin adding blue and purple at the top). Oura and Eight Sleep **reduce the colour to small status marks** (Eight Sleep's green and red dots, Oura's "colour changes based on biometrics" accents). Fitbit keeps **one fixed colour per domain** (purple for sleep, teal for steps) instead of colouring by good or bad. The calmer apps keep red for small markers and don't fill large areas with it.

### Cited Findings
- WHOOP Recovery uses green 67–100, yellow 34–66 and red 0–33. Each colour comes with a prescription: primed, moderate strain, or rest. — [WHOOP Recovery 101](https://whoop.com/thelocker/how-does-whoop-recovery-work-101)
- Garmin Training Readiness tiers run purple Prime (95–100), blue (75–94), green, orange and red. The top tiers are cool, prestigious colours, not "extra green". Each tier comes with a short message. — [Garmin manual](https://www8.garmin.com/manuals/webhelp/GUID-85E8D94D-E009-4EDD-A980-C9EE59C1F323/EN-US/GUID-C21BE0C8-A08E-4DA1-B6C6-2E0E2DDDB372.html) (tiers differ by manual edition)
- Eight Sleep uses green and red **dots** to show in or out of range at a glance. — [Eight Sleep blog](https://www.eightsleep.com/blog/discover-the-2025-spring-release/)
- In Oura's app, parts of the interface "change color depending on biometrics" for quick visual cues. — [9to5Google](https://9to5google.com/2025/10/20/oura-app-redesign/)
- Fitbit uses purple for sleep data and teal for steps, colours carried over from earlier versions, and added dark mode in the redesign. — [Engadget](https://www.engadget.com/ai/a-closer-look-at-googles-ai-health-coach-and-the-redesigned-fitbit-app-160041881.html), [Notebookcheck](https://www.notebookcheck.net/Fitbit-health-coach-and-new-dark-mode-on-the-way-in-redesigned-app.1093076.0.html)

### Inferences
- There are two separate colour axes, and they should not be mixed: **domain colour** (sleep is purple, strength is X) and **status colour** (in range or out). WHOOP spends both on the same dial, which is part of why it reads as a dashboard and Oura reads calm.
- For Peak's fatigue body map, use one hue at varying intensity (a single sequential ramp) rather than green-yellow-red per muscle. A red-filled body reads as injury. Keep a warm accent for "needs rest" as small markers or labels only.
- Garmin's choice to make the top tiers blue and purple is worth copying for a potential-relative Peak Score. The best state then feels earned and premium, not "safe green".

### Gaps
- **No hex values were confirmed from first-party sources** for WHOOP, Oura, Garmin, Fitbit or Apple. Community-cited Apple Activity ring values (Move about #FA114F, Exercise about #92E82A, Stand about #1EEAEF) and WHOOP's teal, blue and green are from memory and unverified. Sample them from current App Store screenshots before using them.
- Oura's exact status palette (the warm amber "pay attention" accents seen in screenshots) is undocumented in the sources found.

---

## 3. How apps explain why a score is what it is (contributors, plain sentences, AI coach), and what gets praised

### Takeaway
There are three layers: (1) **contributor rows** (Oura's top contributors, Eight Sleep's three inputs), (2) **one prioritised sentence** (Oura's daily highlight / One Big Thing, Garmin's short message, Eight Sleep's Autopilot banner), and (3) **a conversational coach** (WHOOP Coach, Oura Advisor, Fitbit's Gemini coach, Athlytic's "Ask Athlytic"). Fitbit's coach is the best-documented example of explaining plan changes. It uses weekly targets instead of daily pass/fail, cuts the target after poor sleep, and keeps editable "Coach Notes". Reviewers called it more forgiving.

### Cited Findings
- Fitbit coach: onboarding asks about goals, equipment, injuries and medical history, and stores the answers as **"Coach Notes" in the Health tab, where users can review and delete them**. Plans follow weekly targets, so a missed cardio session on a strength day isn't penalised. Reported poor sleep or a long day lowers that week's cardio target, and a sore back prompts modification tips ("real-time check-ins and adjustments"). — [Engadget](https://www.engadget.com/ai/a-closer-look-at-googles-ai-health-coach-and-the-redesigned-fitbit-app-160041881.html)
- Engadget's reviewer found the weekly, holistic approach more forgiving than daily scoring. She raised trust and privacy concerns and said Google must be clear that the coach doesn't replace a doctor or certified coach. — [Engadget](https://www.engadget.com/ai/a-closer-look-at-googles-ai-health-coach-and-the-redesigned-fitbit-app-160041881.html)
- Android Central's month-long hands-on found the new design and insights appealing. — [Android Central](https://www.androidcentral.com/apps-software/ai/fitbit-personal-health-coach-preview-hands-on)
- Oura: the daily highlight is chosen by time of day and by biometric changes. "Discoveries" correlate tagged habits with outcomes, and My Health is framed as "the 'so what?' of your health" (Laura Furman, Staff PM). — [Oura blog](https://ouraring.com/blog/new-oura-app-experience/)
- WHOOP Coach now remembers user interests and adapts to past interactions. It previously used the latest data but didn't know the user's interests. — [The 5K Runner](https://the5krunner.com/2025/10/15/whoop-homescreen-gets-a-revamp/)
- Eight Sleep shows Autopilot insights about how its own adjustments improved Deep and REM sleep, as a centred banner with a recap icon. In other words the system explains what it changed and why. — [Eight Sleep blog](https://www.eightsleep.com/blog/discover-the-2025-spring-release/)
- Gentler Streak's CEO: "Statistics are just numbers. Without knowing how to interpret them, they are meaningless." The app favours explanation over raw numbers. — [Apple Developer, Behind the Design](https://developer.apple.com/news/?id=3m0ht22s)
- Negative example: Bevel's strain target was criticised for lacking actionable guidance. — [Autonomous.ai](https://www.autonomous.ai/ourblog/bevel-app-review)

### Inferences
- For Peak's "AI coach explains plan changes", the Fitbit and Eight Sleep pattern transfers directly. State **what changed, because of which signal, and what it means for this week**, for example "Lowered Thursday's volume: two short nights and quads still recovering." Show the inputs the coach used as inspectable, deletable notes, which builds trust.
- Weekly framing makes a miss less punishing than daily pass/fail, which fits Peak's VISION rule about adapting after lapses without shaming.
- One prioritised sentence beats a feed of insights. Oura moved from many data points to a single "One Big Thing".

### Gaps
- I found no source quoting actual WHOOP Coach, Oura Advisor or Fitbit coach response copy, so tone samples are missing.
- No design-community teardown (Mobbin, Medium) praising a specific explanation pattern was found in this pass.

---

## 4. What WHOOP's and Oura's redesigns changed, the stated reasoning, and what users disliked

### Takeaway
Oura **consolidated** five tabs into three: Today as a "Top Stories" front page, Vitals as personal-baseline metrics, and My Health as long-term trends. The stated reason was that members had to "sift through multiple data points". WHOOP went **denser**: a single scrollable, customisable home with the three dials, a central action button and an always-visible Coach. Reaction to WHOOP's look stays mixed, with users calling it less refined than Oura. The big 2025 WHOOP backlash was about upgrade pricing, not the UI.

### Cited Findings
- Oura's reasoning: "members have had to sift through multiple data points to distill the need-to-know insights", and "We wanted to make the Today tab like the 'Top Stories' page of a news app" (Laura Furman). The redesign is tied to "simplicity in hardware and software". — [Oura blog, 2024-10-03](https://ouraring.com/blog/new-oura-app-experience/)
- Oura's Oct 2025 refresh brought a "new visual design" meant to make data easier to scan, colour that follows biometrics, One Big Thing, and Cumulative Stress. Oura called it a "more personal approach to health data". — [9to5Google](https://9to5google.com/2025/10/20/oura-app-redesign/)
- WHOOP moved from swipeable tabs to a dense scrollable home. A reviewer had criticised the Action and Coach buttons as "poorly placed and easily overlooked" before the Oct 2025 fix. — [The 5K Runner](https://the5krunner.com/2025/10/15/whoop-homescreen-gets-a-revamp/)
- A WHOOP community member said the interface "doesn't feel quite as polished or visually refined as Oura's". — [WHOOP community, Enhancing UI/UX](https://www.community.whoop.com/t/enhancing-whoop-s-ui-ux/17028)
- A WHOOP community post from 2026-10-22, "Why is the WHOOP app so ugly? PLEASE FIX", has no specifics and no staff reply. — [WHOOP community](https://www.community.whoop.com/t/why-is-the-whoop-app-so-ugly-please-fix/16558.md)
- The earlier 2023 WHOOP home screen was reviewed as "looks pretty but is it as intuitive?" (older source). — [The 5K Runner, 2023](https://the5krunner.com/2023/03/28/new-whoop-home-screen-looks-pretty-but-is-it-as-intuitive/)
- The 2025 "Whoopgate" backlash was about the WHOOP 5.0/MG upgrade fee, not app design. — [TechCrunch, 2025-05-11](https://techcrunch.com/2025/05/11/fitness-tracker-whoop-faces-unhappy-customers-over-upgrade-policy)
- Eight Sleep's redesign kept the old chart styles and changed navigation only. One App Store reviewer found the new app hard to read at a glance in the morning, and the redesign dropped some Autopilot controls, which the developer acknowledged. — [Eight Sleep blog](https://www.eightsleep.com/blog/discover-the-2025-spring-release/), [App Store](https://apps.apple.com/us/app/eight-sleep/id1086913845) (review details via search summary, unverified)

### Inferences
- Both redesigns converge on the same idea: **put three scores on top, then a short prioritised feed, with depth behind a tap**. Oura got there by subtraction (fewer tabs, one big insight). WHOOP got there by addition (more on one scroll, customisation), and WHOOP is the one users call cluttered or unpolished.
- For Peak on desktop, take Oura's direction: a "Today" front page with the Peak Score, one coach sentence and today's session; a "Body" page with the recovery map and baselines; and a "Progress" page for long trends.

### Gaps
- I found no Reddit thread specifically about the Oura 2024 or 2025 redesign. Reaction to the 2024 redesign (some users disliked losing the dedicated Readiness and Sleep tabs) is from memory and unverified.
- WHOOP's own stated design reasoning could not be read (403).

---

## 5. Apps known for a gentle or humane feel, and the concrete choices that produce it

### Takeaway
Gentler Streak, winner of the 2024 Apple Design Award for Social Impact, is the reference. It uses guidance over pushing, a mascot that speaks as "what your heart would be telling you", sick, injured and break states, on-device privacy, monthly comparison with your own history instead of others, and a celebration of small efforts ("If a 15-minute walk is what your body can do…"). Fitbit's weekly, non-punitive targets and Oura's personal-baseline ranges are the mainstream versions of the same idea.

### Cited Findings
- Gentler Streak won the 2024 Apple Design Award for Social Impact for its focus on physical and mental health with encouraging reminders. — [Apple Newsroom, June 2024](https://www.apple.com/newsroom/2024/06/apple-announces-winners-of-the-2024-apple-design-awards)
- Its mascot, Yorhart ("yor-hart"), is abstract. It "helps you establish a relationship with the app and with yourself, because it's what your heart would be telling you." Example copy: "Good news from Yorhart: This user's needs and capabilities are being met perfectly." — [Apple Developer, Behind the Design](https://developer.apple.com/news/?id=3m0ht22s)
- The tone "guides but doesn't push". Statistics are "repositioned" to be approachable, charts are "simple, easy-to-understand", and the design is "colorful, approachable". The Monthly Summary focuses "less on comparison and more on progress". — [Apple Developer](https://developer.apple.com/news/?id=3m0ht22s)
- Quotes: "We want it to feel like a compass…" and "If a 15-minute walk is what your body can do at that moment, that's great." (Katarina Lotrič, CEO). "I worked out too much. I needed something that let me know when it was enough." (Andrej Mihelič, designer). — [Apple Developer](https://developer.apple.com/news/?id=3m0ht22s)
- Users can mark themselves sick, injured or on a break, and health data stays on device through HealthKit. — [Sketch blog interview (search summary)](https://sketch.com/blog/gentler-streak)
- Fitbit's weekly targets don't penalise a missed session, and the reviewer called them more forgiving. — [Engadget](https://www.engadget.com/ai/a-closer-look-at-googles-ai-health-coach-and-the-redesigned-fitbit-app-160041881.html)
- Oura frames metrics as "what is normal for them", a personal baseline rather than a population norm. — [Oura blog](https://ouraring.com/blog/new-oura-app-experience/)

### Inferences
Cross-app patterns, the copyable list for Peak:
1. **Personal baseline first.** Show "normal for you" bands behind every trend (Oura). Peak can still show general-population percentiles, but as secondary context.
2. **A state the user can declare.** Sick, injured, travelling or on a break pauses streaks and reframes the copy (Gentler Streak). This fits Peak's VISION lapse handling.
3. **Weekly targets over daily pass/fail** (Fitbit).
4. **One sentence, then numbers** (Oura's One Big Thing, Garmin's message, Eight Sleep's banner).
5. **Status colour as small marks; domain colour as identity.** Avoid full-bleed red.
6. **Top tier in a premium hue, not "more green"** (Garmin's blue and purple).
7. **Explain system-made changes** (Eight Sleep's Autopilot recap, Fitbit's adjustments) with inspectable inputs (Coach Notes).
8. **Stable numbers across surfaces** (Athlytic shows the opposite).
- On tone, Gentler Streak's copy is warm and second-person. Peak's VISION also calls for bluntness about goals that won't be reached. Gentler Streak supplies the "no shame" half, but it is softer than Peak needs. Pair its warmth with Peak's plain numbers.
- **Desktop transfer:** Gentler Streak and Oura are phone-first. Their calm comes from content choices (one message, baselines, permission to rest) more than layout, so it carries over to a Tauri window intact. Wide layouts tempt density, which is WHOOP's failure mode, so keep the Today view to one column of meaning even when the window is wide.

### Gaps
- Gentler Streak's Activity Path visual (the recommended-range band), its typography and its motion were not covered by the fetched source. The Sketch blog interview was not fetched in full.
- No source in this pass gave typefaces for any app. WHOOP's custom grotesk and Oura's typeface are unconfirmed, so check app bundles or brand guidelines.
- Motion (dial fill animations, haptics) was not documented in any source found.
- Dark versus light: WHOOP and Oura default to dark (from memory, unverified). Fitbit added dark mode in 2025 ([Notebookcheck](https://www.notebookcheck.net/Fitbit-health-coach-and-new-dark-mode-on-the-way-in-redesigned-app.1093076.0.html)). There was no source for Eight Sleep or Bevel themes.

---

## Sources
- WHOOP: [All-new home screen](https://www.whoop.com/us/en/thelocker/the-all-new-whoop-home-screen/) (403, snippet only) · [Everything WHOOP launched in 2025](https://www.whoop.com/us/en/thelocker/everything-whoop-launched-in-2025/) · [Recovery 101](https://whoop.com/thelocker/how-does-whoop-recovery-work-101) · [Strain 101](https://whoop.com/thelocker/how-does-whoop-strain-work-101) · [The 5K Runner, Oct 2025](https://the5krunner.com/2025/10/15/whoop-homescreen-gets-a-revamp/) · [The 5K Runner, 2023](https://the5krunner.com/2023/03/28/new-whoop-home-screen-looks-pretty-but-is-it-as-intuitive/) · [Community: Enhancing UI/UX](https://www.community.whoop.com/t/enhancing-whoop-s-ui-ux/17028) · [Community: "so ugly"](https://www.community.whoop.com/t/why-is-the-whoop-app-so-ugly-please-fix/16558.md) · [TechCrunch on upgrade backlash](https://techcrunch.com/2025/05/11/fitness-tracker-whoop-faces-unhappy-customers-over-upgrade-policy)
- Oura: [New Oura app experience (2024-10-03)](https://ouraring.com/blog/new-oura-app-experience/) · [9to5Google redesign (2025-10-20)](https://9to5google.com/2025/10/20/oura-app-redesign/)
- Gentler Streak: [Apple Developer, Behind the Design](https://developer.apple.com/news/?id=3m0ht22s) · [Apple Newsroom ADA 2024](https://www.apple.com/newsroom/2024/06/apple-announces-winners-of-the-2024-apple-design-awards) · [Sketch blog](https://sketch.com/blog/gentler-streak)
- Fitbit / Google: [Engadget closer look](https://www.engadget.com/ai/a-closer-look-at-googles-ai-health-coach-and-the-redesigned-fitbit-app-160041881.html) · [9to5Google Aug 2025](https://9to5google.com/2025/08/20/fitbit-app-coach-redesign/) · [Android Central hands-on](https://www.androidcentral.com/apps-software/ai/fitbit-personal-health-coach-preview-hands-on) · [Notebookcheck dark mode](https://www.notebookcheck.net/Fitbit-health-coach-and-new-dark-mode-on-the-way-in-redesigned-app.1093076.0.html)
- Eight Sleep: [2025 Spring Release](https://www.eightsleep.com/blog/discover-the-2025-spring-release/) · [Sleep Fitness score](https://eightsleep.com/blog/sleep-fitness-score) · [App Store](https://apps.apple.com/us/app/eight-sleep/id1086913845)
- Garmin: [Training Readiness manual](https://www8.garmin.com/manuals/webhelp/GUID-85E8D94D-E009-4EDD-A980-C9EE59C1F323/EN-US/GUID-C21BE0C8-A08E-4DA1-B6C6-2E0E2DDDB372.html)
- Bevel / Athlytic: [Bevel App Store](https://apps.apple.com/us/app/bevel-all-in-one-health-app/id6456176249) · [Autonomous.ai Bevel review](https://www.autonomous.ai/ourblog/bevel-app-review) · [Athlytic App Store](https://apps.apple.com/us/app/athlytic-ai-fitness-coach/id1543571755) · [TechRadar on Athlytic](https://www.techradar.com/computing/websites-apps/this-app-turns-my-apple-watch-into-a-whoop-band)
