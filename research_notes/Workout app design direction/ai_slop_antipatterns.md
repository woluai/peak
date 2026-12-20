# AI slop and template UI: the tells, the counter-moves, and where Peak's current tokens stand

Scope: what designers and AI tool makers in 2024–2026 call "AI slop" or templated UI, how to design distinctively instead, the clichés in fitness UI, and an honest look at Peak's current theme (`src/theme.ts`). Research date: 2026-12-19.

Source quality: most of the "AI slop" writing is blog, Medium or vendor opinion. No systematic study of how often these tells appear was found. The strongest primary sources are AI tool makers' own instructions to their models: Anthropic's blog post and frontend-design skill, the Impeccable skill, and Taylor Finley's "LLM UI Smells" gist, which reached the Hacker News front page in December 2026. The fitness brand pages from Made Good Designs are **unofficial editorial guides**. Their hex values and type "stand-ins" are interpretations, not brand assets, except where they cite the brand's own developer guidelines.

---

## Q1. Which visual tells do designers most often cite as AI or template slop, and why do they read as low-effort?

### Takeaway
The tells come from the model sampling the most probable choice: what is "safe", what offends no one, and what fills the training data. The best-known cluster is Inter, indigo/purple gradients, and identical rounded cards with soft shadows. By late 2026 tool makers also flag "second-order" clusters that appear once purple is banned. One is **near-black with a single neon/acid-green accent and glowing edges**, which is Peak's current look. Another is cream with a serif and a terracotta accent. These read as low-effort because they show up whatever the subject. If you could guess the look from the product category alone, nobody chose it.

### Cited Findings
**Why it happens**
- Anthropic names the cause "distributional convergence": "Safe design choices–those that work universally and offend no one–dominate web training data". Without guidance, an LLM landing page "will almost always conform to Inter fonts, purple gradients on white backgrounds, and minimal animations" (Prithvi Rajasekaran, Justin Wei, Alexander Bricken et al., 12 Nov 2025). — [Anthropic: Improving frontend design through Skills](https://claude.com/blog/improving-frontend-design-through-skills)
- The same post says the model also converges on **Space Grotesk** as its "distinctive" fallback, and tells it to avoid that too. — [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills)
- Banning the top default just moves the model to the next one, which the write-up calls the "second-order taste trap". It links this partly to preference-tuning and output homogenization research. — [yage.ai, 12 Dec 2026](https://yage.ai/share/llm-ui-smells-two-step-audit-en-20261212.md); [arXiv 2510.01171](https://arxiv.org/abs/2510.01171)
- Tailwind's default indigo is blamed for "every AI-generated interface on earth [being] purple". The same piece says Tailwind's creator publicly apologized for making indigo the default button colour. — [DEV: blame Tailwind's indigo-500](https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p); [DEV: how to fix the AI-generated look](https://dev.to/alanwest/how-to-fix-the-ai-generated-look-in-your-frontend-1ahh)
- shadcn/ui criticism: it is built on Radix, which "enforces predictable behavior and shape. Good for accessibility. Bad for originality", so every dropdown and datepicker looks identical. — [Design Systems Collective: tired of every Tailwind/shadcn app looking the same](https://www.designsystemscollective.com/is-anyone-else-tired-of-every-tailwind-shadcn-app-looking-the-same-69c545e73114)
- One unverified lead: a Korean post cites a University of Washington paper, "Interrogating Design Homogenization in Web Vibe Coding" (March 2026). I could not confirm it. — [brunch.co.kr](https://brunch.co.kr/@kim-yezi/15)

**The tells, by category** (the sources overlap heavily)
- *Anthropic's frontend-design skill, current plugin text (v1.1.1, read locally).* It lists five clusters AI design falls into:
  1. Cream #F4F1EA with a high-contrast serif and a terracotta accent near #D97757.
  2. **"A near-black background with a single bright acid-green or vermilion accent"**.
  3. Broadsheet hairlines, zero radius, newspaper columns.
  4. "The SaaS-card kit": identical rounded cards, one radius on everything, the same rgba(0,0,0,.1) shadow, gradient washes.
  5. Template chrome: tracked ALL-CAPS eyebrows, "A · B · C" meta strings, "WORD — fragment" labels, **"tinted near-black (#0B0B0B, #111) standing in for black; a monospace face for small data labels"**, and "→" appended to buttons.

  It also flags the "big number with a small label, supporting stats, and a gradient accent" hero, one accented word in a headline, all-caps labels, 01/02/03 numbering on content that isn't a sequence, and fade-and-slide-up on every section. — [Anthropic frontend-design skill (GitHub)](https://github.com/anthropics/skills/tree/main/skills/frontend-design). The quotes come from the locally installed plugin, which may be newer than the blog post.
- *Impeccable skill (Paul Bakaus), craft-floor and new-work references, read locally.*
  - Calibration clusters: cream + serif + terracotta; **"near-black with one neon accent and glowing edges"**; broadsheet + italic serif + tracked mono labels; neobrutalist flat ink with hard offset shadows.
  - Self-test: "if someone could guess your aesthetic from the category alone, or from category-plus-avoidance, rework".
  - "Refuse" list: same-size icon + heading + text cards as page structure ("nested cards are always wrong"); the hero-metric template; eyebrow kickers (a hard ban); 01/02/03 section numbers; gradient text; decorative glass/blur; a coloured bar down one side of a rounded box; hard offset shadows outside real neobrutalism; "Sparklines, progress rings, and soft-shadowed rounded rectangles standing in for content"; **"Monospace as a costume for 'technical'"**; emoji or Unicode glyphs instead of an icon system; geometric masks faking organic cut-outs; light or dark "picked by category".
  - Depth check: **"A zero-offset colored halo is decoration."**
  - Its "training-data defaults" font list: Fraunces, Playfair Display, Cormorant, Lora, Crimson, Newsreader, Syne, **Space Grotesk, Space Mono**, IBM Plex, Inter-as-display, DM Sans, DM Serif, Outfit, Plus Jakarta Sans, Instrument Sans. — [Impeccable](https://impeccable.style) (local copy `~/.claude/skills/impeccable/reference/craft-floor.md`, `new-work.md`)
- *Taylor Finley, "LLM UI Smells & How to Avoid Them"* (HN front page 6 Dec 2026):
  1. Monospace uppercase eyebrows and "tactical furniture" ("01 — FUNCTION, NOT FORM // ACTIVE | 37 UNITS").
  2. Context leakage: the UI explaining its own build ("All files processed locally…").
  3. **Pulsing neon green/blue dots and ACTIVE / VERIFIED / LIVE / SYNCED badges on static states.**
  4. Indigo/violet #6366f1 / #8b5cf6, 135° gradients, aurora blobs.
  5. "Fingernail" cards with a top pill tab, and cards nested in cards.
  6. Emoji prefixes on headings and nav.
  7. Inflated verbs (Elevate, Supercharge, Unleash, Streamline, Empower, Unlock, Transform), "It's not just a dashboard".
  8. The second-order "tasteful AI" trap: cream #FBF9F5, Fraunces/Playfair/Cormorant with JetBrains Mono, terracotta or sage, decorative "//".

  — [Finley gist](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb); [HN thread](https://news.ycombinator.com/item?id=50783703); [Simon Willison's test](https://simonwillison.net/2026/Dec/7/llm-ui-smells/)
- *Kosta Canatselis, "Spot the Slop"* (23 Jul 2026), seven tells:
  1. "Typography with no opinion" (Inter + system fallback), the highest-leverage fix.
  2. Decorative purple-blue gradients.
  3. Generic headlines ("Scale without limits").
  4. "Uniform everything": the same padding, radius and card height across the screen.
  5. Missing empty/loading/error states.
  6. No motion, or the same fade-in everywhere.
  7. Everything visible at once.

  He also notes the left-edge coloured accent line on panels. — [world.hey.com/kostac](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)
- *925 Studios:*
  - Inter as "the safest possible answer".
  - Indigo-to-purple gradients behind headlines, gradient "Get Started" buttons, a dark hero.
  - Three equal feature cards with soft shadows.
  - Thin, interchangeable line icons.
  - "Build faster. Ship smarter."-style copy that never says who the product is for.

  — [925studios.co](https://www.925studios.co/blog/ai-slop-design-tells)
- *Common page skeleton:* hero → features grid → social proof → pricing → FAQ → footer; heavily rounded corners and the same drop shadow on every card, "often with a frosted glass panel somewhere". — [codemyspec: vibe-coded websites look the same](https://codemyspec.com/blog/vibe-coded-websites-look-the-same.md)

### Inferences
- **Why these read as low-effort:**
  1. They are context-free. The same device appears whatever the subject, so it signals nobody chose it.
  2. They are uniform. One radius, one shadow and one card for everything flattens hierarchy, so the eye can't find the primary element.
  3. They are decoration posing as information: glows, eyebrows, pulsing "live" dots and fake numbering suggest data or state that isn't there.
  4. They have become recognisable as machine defaults, so users now take them as a signal of low investment. The Finley and Anthropic lists naming them is itself evidence the association exists.
- The tells have shifted from first-order (purple, Inter) to second-order (cream/serif/terracotta, **near-black/neon**, mono eyebrows). Simply "not purple" no longer escapes the pattern.

### Gaps
- No quantitative frequency data (for example, the share of AI landing pages using Inter). "Two of three" claims come from vendor blogs without method.
- The University of Washington homogenization paper could not be verified.
- I did not fetch Vercel v0's own guidance on distinctive output, so v0 is not covered.

---

## Q2. Which counter-strategies do respected designers recommend? Concrete font and palette alternatives

### Takeaway
The consistent advice: give the model or designer **positive anchors** from the subject's own world, not just a ban list. Then:
- commit to one typographic voice
- use a dominant neutral with one owned, semantic accent instead of an even spread of hues
- vary scale and radius on purpose to build hierarchy
- use real content and states
- use one authored motion moment
- write literal, product-specific copy

Spend the boldness in one place.

### Cited Findings
- **Anchor in the subject.** "The subject's industry, subject matter, materials, and vernacular are where distinctive visual choices come from." Write a 4–6 hex palette, type roles and an ASCII layout, then check the plan against "the generic default you would produce for any similar page" before building. — [Anthropic frontend-design skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design)
- **Bans alone fail; use two steps.** Give positive anchors at generation time (a component spec, screenshots you like, a real-world reference domain), then run the slop checklist as a separate audit pass that only removes noise. — [yage.ai](https://yage.ai/share/llm-ui-smells-two-step-audit-en-20261212.md)
- **Colour.** "Dominant colors with sharp accents outperform timid, evenly-distributed palettes"; draw on "IDE themes and cultural aesthetics". — [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills). "High-contrast neutrals with one deliberate, brand-specific accent. Prefer a flat, confident solid color over a gradient." — [Finley gist](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb). Use colour semantically and name tokens by function (primary action, warning, success), not "gradient-start". — [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)
- **Pick a colour strategy before picking colours.** Impeccable's options:
  - Restrained: tinted neutrals plus one accent, common on screens people operate.
  - Committed: one saturated colour on 30–60% of the surface.
  - Full palette: 3–4 named roles.
  - Drenched.

  "Dark or light is never a default: write one sentence of physical scene (who uses this, where, under what light)." — [Impeccable new-work](https://impeccable.style)
- **Typography.** "Typography carries the personality"; one or two families, clearly distinct; a scale from *The Elements of Typographic Style*; type treatment used as an active design element; lines under 80 characters. — [Anthropic skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design). Make a deliberate decision, one display face and one body face. Linear's modified face, Stripe's bespoke serif and Vercel's commissioned Geist are examples of decided type; custom type isn't required. — [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)
- **Specific font suggestions from sources** (they conflict; see below):
  - Anthropic's 2025 blog: code aesthetic JetBrains Mono, Fira Code, Space Grotesk; editorial Playfair Display, Crimson Pro; technical IBM Plex, Source Sans 3; distinctive Bricolage Grotesque, Newsreader. Pair high-contrast faces and use extreme weight and size jumps. — [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills)
  - Impeccable lists Space Grotesk, Space Mono, IBM Plex, Newsreader, Plus Jakarta Sans and DM Sans as **training-data defaults that "mean you stopped looking"**. Using one needs "a reason no other face could satisfy", and tech wanting a mono is called out as the kind of association the list exists to break. Operate surfaces (tools people use) are "well served by system stacks and workhorse UI faces". — [Impeccable](https://impeccable.style)
  - "Neo-grotesk fatigue": the problem is *defaulting* to Inter, not Inter itself. Named alternatives: Libre Franklin (warmer Helvetica feel), Jost, Albert Sans, General Sans, Manrope. — [fontalternatives.com: neo-grotesk fatigue 2026](https://fontalternatives.com/blog/neo-grotesk-fatigue-2026/); [neutral but not boring grotesks](https://fontalternatives.com/blog/neutral-but-not-boring-grotesks/)
  - Klim Type Foundry's **Die Grotesk** (Oct 2025), a Helvetica reinterpretation and Klim's first retail variable font. Commercial licence. — [fontalternatives.com: fonts like Die Grotesk](https://fontalternatives.com/blog/fonts-like-die-grotesk/)
- **Layout and hierarchy.** Separate content with spacing, rules and type hierarchy instead of cards. Make "the primary workspace large and asymmetric", keep secondary details compact. — [Finley gist](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb). Vary on purpose: the primary element bigger, closer and heavier, secondary elements receding. — [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c). Break the row of three cards with asymmetry and a different rhythm. — [925 Studios](https://www.925studios.co/blog/ai-slop-design-tells). Structural devices (borders, numbering, labels) "encode useful information about the content rather than decorate it". — [Anthropic skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design)
- **Depth and chrome.** Shadows carry an offset and a soft blur. Theme the browser surfaces nobody drew: selection, caret, scrollbars, focus rings, **tabular numerals**. Impeccable calls this "the cheapest signal that a page was built rather than assembled". — [Impeccable craft-floor](https://impeccable.style)
- **Motion.** "One well-orchestrated page load with staggered reveals" over scattered micro-interactions. — [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills). Motion that answers a user action (opening, expanding, confirming) is welcome. Fade-and-slide on every section and hover on every card read as AI-generated. — [Anthropic skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design). Animate only in-flight processes; badges only for exceptional states ("SYNCING (3 items left)", ERROR). — [Finley gist](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb)
- **Copy.** Plain and literal: "Assign bugs, track progress, and ship updates" instead of a slogan. — [Finley](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb). Name things by what users understand; active-voice CTAs that keep one name through the flow ("Publish" → "Published"); errors don't apologize; empty states invite action. — [Anthropic skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design). Ask: would the founder say it out loud? — [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)
- **Icons.** One consistent single-weight set (Lucide, Phosphor, Heroicons), used only where it adds clarity; no emoji in controls. — [Finley](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb)
- **Restraint.** "Spend your boldness in one place… before leaving the house… remove one accessory." — [Anthropic skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design)

### Inferences
- The sources conflict on fonts. Anthropic's 2025 blog *recommended* JetBrains Mono, Space Grotesk, IBM Plex and Newsreader as alternatives. Within a year Impeccable and Finley list those same faces as the new tells, and the Anthropic blog itself flags Space Grotesk. This is the second-order trap in action: **any font a model is told to prefer becomes the next default.** No single name on these lists is "safe", only a face chosen for a stated reason tied to the subject.
- Candidate faces for a gym/coaching app from general knowledge. **Not verified in this pass**: check specimens and desktop/app licences before use. They come from foundries known for sports, industrial or engineering character rather than "startup tech":
  - Grilli Type: GT America (has condensed and compressed widths), GT Flexa, GT Standard
  - Dinamo: ABC Diatype, ABC Monument Grotesk (has a Semi-Mono)
  - Klim: Söhne (has Söhne Mono and condensed cuts), Founders Grotesk (has condensed cuts), Die Grotesk
  - Commercial Type: Graphik, Atlas Grotesk (has Atlas Typewriter)
  - Pangram Pangram: Neue Montreal, PP Formula (condensed sports-display)
  - Displaay: Rules/Monument families

  The fitness-relevant idea (see Q4) is a **condensed or compressed sport-display width** paired with a workhorse text face that has strong **tabular figures**. That replaces a mono-as-costume for numbers. It is Nike's own pattern: Futura Condensed Extra Bold over Trade Gothic/Helvetica.
- For Peak's screens (Impeccable's "Operate" mode, logging and planning), the sources point to a Restrained colour strategy. Colour should do real jobs, like readiness, strain and target-hit, not decorate.

### Gaps
- Commercial licence terms for desktop/Tauri embedding (app licence vs desktop licence) were not checked for any foundry.
- No Typewolf or foundry-authored "alternatives to Inter" piece was fetched. The font aggregator sources are SEO-style directories.

---

## Q3. What guidance do AI tool makers give to avoid generic output?

### Takeaway
Anthropic's guidance has moved from listing fonts to avoid and to prefer (Nov 2025) to listing *clusters* to avoid plus a process: ground in the subject, plan tokens, check the plan for defaults, critique screenshots. Impeccable adds hard bans and a "guessable from the category" self-test. Community skills (Finley, StyleSeed, refero, pixelslop) are mostly ban lists. Their own critics say bans alone shift the default rather than remove it.

### Cited Findings
- Anthropic's Nov 2025 skill is about 400 tokens of guidance on typography, colour, motion and backgrounds:
  - avoid Inter, Roboto, Open Sans, Lato, Arial and system fonts, and purple-on-white gradients
  - "Create atmosphere and depth rather than defaulting to solid colors"
  - vary light and dark themes, and "think outside the box" to avoid converging on a new default

  — [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills); [paddo.dev on the plugin](https://paddo.dev/blog/claude-code-plugins-frontend-design/)
- The current plugin text (v1.1.1) replaces font lists with the five-cluster calibration list in Q1 and a two-pass method:
  1. Plan: palette as 4–6 hex, type roles, ASCII layout, principles.
  2. Review the plan for genericness, then build and critique with screenshots.

  It also says "the brief's own words always win". — [Anthropic frontend-design skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design) (local copy)
- Impeccable: "The brief wins"; "Refinement preserves; redesign replaces"; the craft-floor bans; the calibration and self-test in Q1. — [Impeccable](https://impeccable.style)
- Community ban lists and skills: Finley's gist; a ux-skill "Anti AI slop ban list"; the refero skill's anti-ai-slop reference; the pixelslop pattern catalog; StyleSeed (an MIT-licensed rulebook). — [Laith0003 ux-skill wiki](https://github.com/Laith0003/ux-skill/wiki/Anti-AI-slop-ban-list.md); [refero anti-ai-slop](https://raw.githubusercontent.com/referodesign/refero_skill/f78b4eccf112d7a179b92afeafdd7e8684560ac2/references/anti-ai-slop.md); [pixelslop catalog](https://cdn.jsdelivr.net/npm/pixelslop@0.3.8/dist/skill/resources/ai-slop-patterns.md); [DEV: StyleSeed](https://dev.to/kiwibreaksme/your-vibe-coded-app-looks-ugly-heres-the-one-file-fix-4ef0)
- Practical advice from practitioners: exact token values beat adjectives ("modern and clean" produces generic output). Screenshot a site you love, turn it into a design.md, and make the tool follow it on every screen. — [codemyspec](https://codemyspec.com/blog/vibe-coded-websites-look-the-same.md); [925 Studios](https://www.925studios.co/blog/ai-slop-design-tells)

### Inferences
- The method that holds up is: a written design file with exact tokens, plus subject-world references, plus a separate audit pass. Peak should keep its direction in a DESIGN.md-style file with explicit tokens and reasons, so future AI-assisted edits don't drift back to defaults.

### Gaps
- Vercel v0 and Google Stitch documentation were not fetched. Their guidance is not represented here.

---

## Q4. Fitness UI: recurring clichés, and how the leading brands own a look

### Takeaway
"Dark background + neon green (or electric blue) accent" is openly recommended by fitness-design roundups as *the* strength-app look. That makes it the category default. WHOOP already owns the strongest version: near-black, monochrome, one electric teal-green. Brands that stand out own **one** thing hard and keep the rest disciplined:
- Strava: one orange, user GPS art, "athlete" voice
- WHOOP: monochrome plus one electric accent, serious tone
- Nike: condensed Futura display over a workhorse sans
- Oura: semantic colour, progressive disclosure, warmth
- Runna: coach-shaped structure, dark base with blue and coral

Behavioural clichés (daily streak flames, ring knock-offs, guilt-driven badges) are near-universal and criticised.

### Cited Findings
**Category clichés**
- "Dark backgrounds with neon green or electric blue accents signal intensity and performance — common in strength training apps". Recovery, yoga and mindfulness apps lean to clean light themes, with forest green for wellness. — [canvasbuilder: dark mode fitness designs 2026](https://canvasbuilder.co/blog/fitness-website-design-trends-2026); [DesignRush fitness app examples](https://www.designrush.com/best-designs/apps/trends/fitness-app-design-examples). Both are vendor roundups that *promote* the style.
- Red and orange are the most popular fitness app icon colours, green second; black/dark themes are rising among premium brands. — [iconikai](https://www.iconikai.com/generate-icon-fitness). Vendor source, low reliability.
- 7 of the top 10 fitness apps use streaks. Streaks' short-term lift "ultimately cannibalizes long-term growth". Weekly streaks are the suggested alternative: Peloton counts streak weeks, not days. — [Mind the Product: designing streaks](https://www.mindtheproduct.com/designing-streaks-for-long-term-user-growth/)
- Critique: fitness apps trade athletic progression for daily engagement. Streaks, leaderboards, badges and feeds are retention tools; gamified goals can "manufacture" guilt; major platforms don't account for rest days. Apple's rings turn movement into "a points game". — [the5krunner, Jun 2026](https://the5krunner.com/2026/06/09/how-modern-fitness-apps-ruin-real-progress/); [APA blog on gamification of fitness](https://blog.apaonline.org/2023/02/06/reflections-on-the-gamification-of-fitness/); [Android Authority](https://androidauthority.com/gamification-exercise-learning-3164413)

**How brands own a look**
- **Strava.** Strava Orange **#FC5200** is the only brand hex Strava publishes (developer guidelines, for links and "Powered by Strava" buttons). The wordmark is heavy capitals; the app icon is an orange tile with a chevron. Imagery comes from users' own GPS "Strava art" and Flyby maps. The voice is playful and inclusive: every user is an "athlete", "anyone who sweats" (James Quarles). Strava agreed to acquire Runna (reported 17 Apr 2025). The typeface is not documented; the guide's Barlow is a stand-in. — [Made Good Designs: Strava guide (unofficial, 25 Oct 2026)](https://madegooddesigns.com/strava-brand-guidelines/). A design roundup describes Strava as a dark background with bright orange accents. — [DesignRush](https://www.designrush.com/best-designs/apps/trends/fitness-app-design-examples)
- **WHOOP.** Its official brand guidelines PDF lists black #000000. — [WHOOP Brand & Design Guidelines (developer.whoop.com)](https://developer.whoop.com/assets/files/WHOOP%20-%20Brand%20&%20Design%20Guidelines-bdea3554e94b4ea09e68695b1e8dc8e7.pdf)
  - Third-party guides describe "a disciplined base plus one electric accent": near-black #0B0B0B, white, WHOOP Green **#00F19F**, Deep Teal #04704A. Status red/yellow/green is reserved for function, and Strain Blue #0093E7 is in-app only. The wordmark is a geometric, stencil-like sans, face undocumented. The personality is "focused, serious and performance-oriented". — [Made Good Designs: WHOOP guide (unofficial, 1 Sep 2026)](https://madegooddesigns.com/whoop-brand-guidelines/); [the5krunner: how WHOOP shapes its brand identity](https://the5krunner.com/2025/02/15/how-whoop-shapes-its-brand-identity/)
  - Conflict: a community token site claims a lime accent #a0d10b with Inter. Treat it as unreliable. — [webdesignhot](https://www.webdesignhot.com/design.md/whoop/)
  - WHOOP has a multiyear creative partnership with designer Samuel Ross. — [WHOOP press](https://www.whoop.com/us/en/press-center/whoop-and-samuel-ross-mbe-announce-multiyear-global-creative-partnership/)
- **Oura.** In Instrument's 2025 app redesign:
  - progressive disclosure
  - a "unified semantic color system" where colour says whether a habit or environment supports or strains health
  - three-level data viz: at-a-glance rings, bars and colour; focused metrics; exploratory long-term trends
  - a simplified component language
  - an aimed feel of "lighter, faster, and more grounded, with warmth"

  — [Instrument: Oura app](https://instrument.com/work/oura-app). Press notes the redesign replaced "separate boxes delivering each biometric" with flow between categories, and some colours change with biometrics. — [9to5Google](https://9to5google.com/2025/10/20/oura-app-redesign/); [TechCrunch](https://www.techcrunch.com/2025/10/20/oura-launches-redesigned-app-and-cumulative-stress-feature)
- **Nike.** The wordmark is custom lettering from Futura Bold Condensed (Oblique); "Just Do It" was set in Futura Condensed Extra Bold. Captured guidelines list Futura Extra Bold Condensed for heads, Trade Gothic for subheads and body, and Helvetica for body; a third party lists Helvetica Now for UI. Nike's standards require any non-Nike font to be properly licensed. — [cedilla.studio](https://www.cedilla.studio/blog/nike-logo-font); [Nike brand guidelines (SlideShare)](https://www.slideshare.net/slideshow/nike-brand-guidelines/266124553); [Nike GPS standards](https://gps.standards.nike.com/Brand/fonts-and-typography); [kombai (third party)](https://kombai.com/examples/design-systems/nike-kombai). A roundup says Nike Run Club uses a clean white background with neon accents. — [DesignRush](https://www.designrush.com/best-designs/apps/trends/fitness-app-design-examples)
- **Runna.** The structure is borrowed from a personal coach: plans laid out day by day, each session named, with a target pace and a plain-language note. The voice is friendly, direct and focused on the next session, not the technology. Unofficial reading of the palette: dark base #161616, saturated blue #4D65FF, coral #F07561; the type stand-in is Plus Jakarta Sans. Runna publishes no hex values. — [Made Good Designs: Runna guide (unofficial)](https://madegooddesigns.com/runna-brand-guidelines/)

### Inferences
- **What a generic fitness app looks like:**
  - near-black ground with a neon lime/green or electric blue accent
  - glowing rings or arcs around a big number (a hero-metric tile), stat-tile grids of identical rounded cards
  - a flame streak counter, badges, exclamatory copy ("Crush it!", "Beast mode")
  - stock athlete photos or 3D blobs
  - a condensed italic "sporty" display used as costume
- The leaders each own one asset and are disciplined about the rest. Strava owns a single orange plus user-generated map art. WHOOP owns monochrome plus one green, and has credibility as the serious option. Oura owns semantic colour plus calm progressive disclosure. Runna owns the coach's plan structure. Nike owns condensed Futura.
- **Peak's distinct story** ("closeness to your trained ceiling", per-muscle capability, an honest coach) is a content asset no competitor has. The direction should make that the owned thing: the body map, the capability ladder, the weekly plan. A colour that looks like WHOOP's would undercut it.
- Peak already avoids some behavioural clichés: no emoji, a typographic streak badge, earned activity only. The remaining risk is mostly visual.

### Gaps
- Official typefaces for Strava, WHOOP and Runna were not found; all named faces are stand-ins from unofficial guides. Strava's 2024–2025 rebrand agency is unknown. Results were student or freelance portfolios only, e.g. [kris-portfolio](https://kris-portfolio.pages.dev/work/strava).
- No Brand New / Under Consideration reviews of fitness brands were found in this pass.
- No designer essay specifically naming "neon lime on black" as a *fitness* cliché was found. The cliché claim rests on vendor roundups that recommend it plus the AI-tool calibration lists that flag it in general.

---

## Assessment of Peak's current tokens (`src/theme.ts`)

Current tokens, as read from the file:
- `screen` #0a0b0d, `card` #16181d, `inner` #0f1115
- `accent` lime #c6ff3d, plus mint #3dffb0, blue #5aa9ff, orange #ff8a3d, red #ff4d3d / #ff5a3c, and yellow #ffd23f in goal categories
- `glow.drop` / `glow.box` are zero-offset coloured halos (`0 0 14px c`)
- radius scale 4/8/12/16/20/30
- Space Grotesk for text, JetBrains Mono for numbers
- the file's own comment: "performance-tech" dark theme

**Verdict: yes, it reads as generic, and it hits several of the specific clusters that 2025–2026 tool makers name.**

| Token | Matching tell | Source |
|---|---|---|
| #0a0b0d ground + #c6ff3d accent | "near-black background with a single bright acid-green… accent"; "near-black with one neon accent and glowing edges"; "tinted near-black (#0B0B0B, #111) standing in for black" | [Anthropic skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design); [Impeccable](https://impeccable.style) |
| `glow.drop` / `glow.box` halos | "A zero-offset colored halo is decoration"; "glowing edges" | [Impeccable](https://impeccable.style) |
| Space Grotesk | Named by Anthropic as the face Claude converges on; on Impeccable's training-data defaults list | [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills); [Impeccable](https://impeccable.style) |
| JetBrains Mono for numbers | "a monospace face for small data labels" (template chrome); Finley's cream-trap pairing; Impeccable allows mono for data or measurement but bans it "as a costume for technical" | [Anthropic skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design); [Finley](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb) |
| Lime/green on black for a strength app | Described as the "common in strength training apps" default; WHOOP owns near-black + electric teal-green | [canvasbuilder](https://canvasbuilder.co/blog/fitness-website-design-trends-2026); [Made Good: WHOOP](https://madegooddesigns.com/whoop-brand-guidelines/) |
| 5–6 saturated accents at similar brightness (lime, mint, blue, orange, red, yellow), each a workout type or goal category | The opposite of "dominant colors with sharp accents"; colour coding categories, not meaning | [Anthropic blog](https://claude.com/blog/improving-frontend-design-through-skills); [Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c) |
| `card` / `inner` / `innerAlt` / `lockCard` surface stack | Signals card-in-card nesting ("nested cards are always wrong") | [Impeccable](https://impeccable.style); [Finley](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb) |

What's defensible and worth keeping in spirit:
- A dark ground is justifiable *if* tied to a scene, such as a gym with a phone or laptop at arm's length. Impeccable says to choose it from the use scene, not the category.
- Tabular, measurement-grade numerals are right for a logging app. The fix is a text face with strong tabular figures, or a deliberately chosen mono/semi-mono with a stated reason, not dropping aligned numbers.
- The thermal `heat()` ramp is semantic, since colour encodes capability. That is the Oura-style "colour means something" move, and it is the place colour should live.

Implied direction from the sources (inference, for the synthesis writer):
1. **Retire the neon lime and the halo glows.** If dark stays, use a true dark neutral tinted from the subject (iron, chalk, rubber flooring), not #0a0b0d plus a glow.
2. **One owned colour with one job.** For example, a single accent reserved for "you, now / your ceiling". Push the other hues into a semantic data scale (the heat ramp) instead of identity colours per workout type.
3. **Replace Space Grotesk** with a face chosen for a stated reason. A sport-display condensed width plus a workhorse text face with tabular figures follows the Nike and Strava "heavy athletic" pattern without copying them.
4. **Reduce surface layers.** Separate with space and type, not card-in-card. Let one element per screen (the body map, the score ladder) be large and asymmetric.
5. **Motion only on user actions** and one authored moment, such as the score reveal. No pulsing "live" dots.

Skipped in this pass: a visual audit of the running app. This assessment is from tokens only.

---

## Source list
- Anthropic, "Improving frontend design through Skills" (12 Nov 2025) — https://claude.com/blog/improving-frontend-design-through-skills
- Anthropic frontend-design skill — https://github.com/anthropics/skills/tree/main/skills/frontend-design (current text read from local plugin v1.1.1)
- Impeccable (Paul Bakaus) — https://impeccable.style (local copy: craft-floor.md, new-work.md)
- Taylor Finley, LLM UI Smells gist — https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb ; HN https://news.ycombinator.com/item?id=50783703 ; Simon Willison https://simonwillison.net/2026/Dec/7/llm-ui-smells/
- yage.ai two-step audit (12 Dec 2026) — https://yage.ai/share/llm-ui-smells-two-step-audit-en-20261212.md
- arXiv homogenization paper — https://arxiv.org/abs/2510.01171
- Kosta Canatselis, Spot the Slop (23 Jul 2026) — https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c
- 925 Studios, AI slop tells — https://www.925studios.co/blog/ai-slop-design-tells
- DEV (alanwest), Tailwind indigo — https://dev.to/alanwest/why-every-ai-built-website-looks-the-same-blame-tailwinds-indigo-500-3h2p
- Design Systems Collective, shadcn sameness — https://www.designsystemscollective.com/is-anyone-else-tired-of-every-tailwind-shadcn-app-looking-the-same-69c545e73114
- codemyspec, vibe-coded sites look the same — https://codemyspec.com/blog/vibe-coded-websites-look-the-same.md
- fontalternatives.com, neo-grotesk fatigue / Die Grotesk — https://fontalternatives.com/blog/neo-grotesk-fatigue-2026/ , https://fontalternatives.com/blog/fonts-like-die-grotesk/
- Made Good Designs (unofficial guides): Strava https://madegooddesigns.com/strava-brand-guidelines/ ; WHOOP https://madegooddesigns.com/whoop-brand-guidelines/ ; Runna https://madegooddesigns.com/runna-brand-guidelines/
- WHOOP official brand guidelines PDF — https://developer.whoop.com/assets/files/WHOOP%20-%20Brand%20&%20Design%20Guidelines-bdea3554e94b4ea09e68695b1e8dc8e7.pdf
- the5krunner, WHOOP brand identity — https://the5krunner.com/2025/02/15/how-whoop-shapes-its-brand-identity/ ; fitness apps vs progression — https://the5krunner.com/2026/06/09/how-modern-fitness-apps-ruin-real-progress/
- Instrument, Oura app — https://instrument.com/work/oura-app ; 9to5Google — https://9to5google.com/2025/10/20/oura-app-redesign/
- Nike: cedilla.studio https://www.cedilla.studio/blog/nike-logo-font ; Nike GPS standards https://gps.standards.nike.com/Brand/fonts-and-typography ; SlideShare guidelines https://www.slideshare.net/slideshow/nike-brand-guidelines/266124553
- Mind the Product, designing streaks — https://www.mindtheproduct.com/designing-streaks-for-long-term-user-growth/
- canvasbuilder (vendor), dark fitness designs — https://canvasbuilder.co/blog/fitness-website-design-trends-2026 ; DesignRush — https://www.designrush.com/best-designs/apps/trends/fitness-app-design-examples
