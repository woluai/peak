# Craft references: what makes software UI feel premium, calm and well made (as of December 2026)

Scope: first-party writing from Linear, Raycast, The Browser Company (Arc/Dia), Vercel Geist and Web Interface Guidelines, Rauno Freiberg, Emil Kowalski, Stripe, Apple HIG (macOS), plus secondary analyses of Things 3 and Teenage Engineering. The aim is techniques that carry over to a data-rich desktop (Tauri) app: Peak. Each section notes the source's date. Anything older than 2024 is marked **[older]**.

---

## 1. What concrete rules do these teams state for type, spacing, colour and motion?

### Takeaway
The teams that publish actual numbers agree on a short list:
- **Colour:** build it in a perceptually uniform space (LCH or Lab) from a few inputs, not by hand-picking dozens of hex values.
- **Text:** desktop body text is about 13 px/pt, with a separate "display" cut for headings.
- **Motion:** UI animation stays under 300 ms with ease-out, a press scales to 0.97, nothing enters from scale(0), and actions started from the keyboard are not animated.
- **Loading:** spinners wait about 150–300 ms before appearing, then stay at least 300–500 ms.

### Cited Findings

**Linear: 2024 redesign ("How we redesigned the Linear UI", 28 Mar 2024)**
- Theme generation moved from HSL to LCH because LCH is perceptually uniform: "a red and a yellow color with lightness 50 will appear roughly equally light to the human eye." — [Linear](https://linear.app/now/how-we-redesigned-the-linear-ui)
- Each theme now comes from three variables ("base color, accent color, and contrast") instead of 98 hand-set ones. The contrast variable exists to support high-contrast accessibility themes. — [Linear](https://linear.app/now/how-we-redesigned-the-linear-ui)
- Elevation is a set of computed surface levels (background, foreground, panels, dialogs, modals), not ad-hoc shadows. — [Linear](https://linear.app/now/how-we-redesigned-the-linear-ui)
- They limited "how much chrome (blue in our case) was used in the calculations" to get a "more neutral and timeless appearance". Early exploration used only black and white opacities to set hierarchy and elevation before any colour went in. — [Linear](https://linear.app/now/how-we-redesigned-the-linear-ui)
- Type: Inter Display for headings ("to add expression while keeping them readable") and regular Inter for everything else. Text and neutral icons were made darker in light mode and lighter in dark mode for contrast. — [Linear](https://linear.app/now/how-we-redesigned-the-linear-ui)
- The article gives no pixel sizes, spacing scale or border specs. — [Linear](https://linear.app/now/how-we-redesigned-the-linear-ui)

**Linear: 2026 refresh ("A calmer interface for a product in motion", Charlie Aufmann and Maxime Heckel, 12 Mar 2026)**
- Two stated principles: (1) "Don't compete for attention you haven't earned": task content stays prominent while navigation and orientation recede. (2) "Structure should be felt, not seen": dividers had multiplied without reason, so they were softened. — [Linear](https://linear.app/now/behind-the-latest-design-refresh)
- The navigation sidebar was dimmed "a few notches" so the main content wins once you have arrived. — [Linear](https://linear.app/now/behind-the-latest-design-refresh)
- Default light and dark palettes moved from cool, blue-ish grey to a warmer, less saturated grey: "Go too warm, though, and the interface risks looking muddy." No hex or LCH values are published. — [Linear](https://linear.app/now/behind-the-latest-design-refresh)
- Tooling: an internal colour tool in the dev toolbar exposes hue, chroma and lightness for each design token, and engineers can share "recipes". Token values go out as JSON and into Figma through a plugin. Old and new UI can be compared with a one-click toggle behind feature flags. — [Linear](https://linear.app/now/behind-the-latest-design-refresh)
- Their success measure: if most people don't notice the change, that is a good sign. — [Linear](https://linear.app/now/behind-the-latest-design-refresh)

**Vercel Geist design system (current docs)**
- Colour: 10 scales (backgrounds, gray, gray-alpha, blue, red, amber, green, teal, purple, pink). Every non-background scale has 10 steps, and each step has a fixed job:
  - 100 default background, 200 hover background, 300 active background
  - 400 default border, 500 hover border, 600 active border
  - 700 high-contrast background, 800 hover on high-contrast
  - 900 secondary text and icons, 1000 primary text and icons
  — [Geist Colors](https://vercel.com/geist/colors)
- Background 1 is the default. Background 2 is "used sparingly when a subtle background differentiation is needed." Gray is the default for text, icons, fills, borders and dividers. Gray-alpha is only for cases where the surface should show through (shadows, overlays). — [Geist Colors](https://vercel.com/geist/colors)
- Borders are solid grey by default. Use alpha borders only where the edge must blend in, and don't overlap them: "Overlapping alpha borders make intersections stand out." Shadows stay translucent, because opaque shadows leave a grey halo. — [Geist Colors](https://vercel.com/geist/colors)
- Type is organised by role, with the size in the class name:
  - Heading: 72/64/56/48/40/32/24/20/16/14
  - Label (single line, generous line height): 20/18/16/14/13/12, with mono variants at 14/13/12
  - Copy (multi-line, taller line height): 24/20/18/16/14/13, with a 13 mono variant
  - Button: 16/14/12, where 14 is the default and 12 is for buttons inside inputs
  - "Strong" and "Subtle" modifiers. The page gives no line-height or weight values.
  — [Geist Typography](https://vercel.com/geist/typography)

**Vercel Web Interface Guidelines (vercel.com/design/guidelines, current)**
- Hit targets: "if the visual target is < 24px, expand its hit target to ≥ 24px". The minimum is 44 px on mobile. — [Vercel guidelines](https://vercel.com/design/guidelines)
- Loading indicators appear after a delay of about 150–300 ms and stay at least 300–500 ms, so they don't flicker. POST, PATCH and DELETE should "complete in <500ms". — [Vercel guidelines](https://vercel.com/design/guidelines)
- Motion rules:
  - Animate only transform and opacity. Never use `transition: all`.
  - Respect `prefers-reduced-motion`.
  - Animations must be interruptible by input.
  - Motion longer than 5 s needs pause, stop or hide controls.
  — [Vercel guidelines](https://vercel.com/design/guidelines)
- Design rules:
  - Use at least two shadow layers (ambient plus direct light).
  - Combine borders and shadows, with semi-transparent borders for edge clarity.
  - Nested radii: the child radius is ≤ the parent's and concentric.
  - Prefer APCA over WCAG 2 for perceptual contrast.
  - On non-neutral backgrounds, tint borders, shadows and text toward the same hue.
  - ±1 px optical adjustments are fine "when perception beats geometry".
  — [Vercel guidelines](https://vercel.com/design/guidelines)
- Content rules:
  - Use `tabular-nums` or monospace wherever numbers are compared.
  - Keep units attached with non-breaking spaces ("10&nbsp;MB").
  - Use real ellipsis and curly quotes.
  - Never use colour alone for status; add a text label.
  — [Vercel guidelines](https://vercel.com/design/guidelines)

**Apple HIG: macOS typography (current docs)**

| Style | Weight | Size / line height (pt) |
|---|---|---|
| Large Title | Regular | 26/32 |
| Title 1 | Regular | 22/26 |
| Title 2 | Regular | 17/22 |
| Title 3 | Regular | 15/20 |
| Headline | Bold | 13/16 |
| Body | Regular | 13/16 |
| Callout | Regular | 12/15 |
| Subheadline | Regular | 11/14 |
| Footnote | Regular | 10/13 |
| Caption 1 | Regular | 10/13 |
| Caption 2 | Medium | 10/13 |

- Source: [Apple HIG Typography](https://developer.apple.com/design/human-interface-guidelines/typography)
- Default text size is 13 pt and the minimum is 10 pt. Avoid Ultralight, Thin and Light at small sizes. macOS has no Dynamic Type. The system font adjusts tracking automatically at each size. — [Apple HIG Typography](https://developer.apple.com/design/human-interface-guidelines/typography)

**Emil Kowalski (Sonner, Vaul, animations.dev)**
- "As a rule of thumb, UI animations should generally stay under 300ms." A 180 ms select feels more responsive than a 400 ms one. — [Emil Kowalski, 7 practical animation tips](https://emilkowal.ski/ui/7-practical-animation-tips)
- Use ease-out for anything entering or leaving the screen. Avoid ease-in for UI. The built-in CSS curves are "usually not strong enough", so use custom ease-out curves (he points to easings.co). — [Emil Kowalski](https://emilkowal.ski/ui/7-practical-animation-tips)
- Press feedback: "A scale of 0.97 on the :active pseudo-class should do the job." Never enter from scale(0); start from 0.9 or more (his demo uses 0.93). — [Emil Kowalski](https://emilkowal.ski/ui/7-practical-animation-tips)
- Popovers scale from their trigger, so set transform-origin to the trigger side. The default "center" is "wrong in most cases". — [Emil Kowalski](https://emilkowal.ski/ui/7-practical-animation-tips)
- Tooltips: delay the first one. Once one is open, neighbouring tooltips open instantly (`transition-duration: 0ms`). His example uses `transform 0.125s ease-out, opacity 0.125s ease-out` from `scale(0.97)` and `opacity 0`. — [Emil Kowalski](https://emilkowal.ski/ui/7-practical-animation-tips)
- A small `filter: blur(2px)` during a transition can smooth a change that still looks wrong after other tweaks. — [Emil Kowalski](https://emilkowal.ski/ui/7-practical-animation-tips)
- Never animate keyboard-initiated actions, which can happen hundreds of times a day. Ask how often the user will see an animation before adding it. Target 60 fps with transform and opacity only. Under main-thread load, prefer CSS or WAAPI over requestAnimationFrame-driven JS such as Framer Motion. — [Emil Kowalski, Great animations](https://emilkowal.ski/ui/great-animations)
- Sonner's toast uses a slightly slower duration with plain `ease` to feel "more elegant". This is a deliberate exception for a component people see rarely. — [Emil Kowalski, Great animations](https://emilkowal.ski/ui/great-animations)
- Vaul's drawer uses `cubic-bezier(0.32, 0.72, 0, 1)` over 500 ms to match the iOS sheet (the curve comes from Ionic). Other details:
  - Drag-to-dismiss is blocked for 100 ms after a scroll reaches the top.
  - Dragging upward past the limit meets increasing damping.
  - Flick velocity can dismiss the drawer regardless of distance.
  — [Emil Kowalski, Building a drawer](https://emilkowal.ski/ui/building-a-drawer-component)

**Stripe: "Designing accessible color systems" (Koopersmith and Miner, Oct 2019) [older, still the canonical reference]**
- Built in CIELAB because HSL lightness is "flawed". Hues were tuned so every hue has the same contrast range ("yellow has the same contrast range as blue"). — [Stripe](https://stripe.com/blog/accessible-color-systems)
- The contrast guarantee is structural: "Any two colors are guaranteed to have sufficient contrast for small text if they are at least five levels apart". Four levels apart is enough for icons and large text. Thresholds are 4.5 and 3.0. Badges move both background and text up one level to keep contrast across hues. — [Stripe](https://stripe.com/blog/accessible-color-systems)

### Inferences
- Three independent systems (Linear 2024, Stripe 2019, Geist's step-to-role mapping) converge on the same idea: generate colour from perceptual rules and assign roles to steps. Hand-picked hex values drift. For Peak, a Geist-style "step N = role" table turns colour choices into lookups rather than taste calls.
- A 13 px body with a bold 13 px headline (Apple) is the desktop density baseline. Web-dashboard defaults of 14–16 px read as less native in a Tauri window.

### Gaps
- Linear publishes no type sizes, spacing scale, radius or LCH values for either redesign.
- Geist's docs page gives no line heights or weights. They live in the Figma system, which I did not access.
- No spacing-grid unit (4 or 8 px) is stated in any first-party source I read.
- I found no first-party source for Emil's preferred custom ease-out cubic-bezier values. They are probably on animations.dev, a paid course, which I did not access.

---

## 2. How do they create hierarchy without boxes and borders everywhere?

### Takeaway
They use contrast and position, not containers. Chrome (sidebar, headers, dividers) is dimmed so content wins. Layers are distinguished by computed surface lightness, with soft rare dividers instead of boxes. Weight and size do the grouping: bold area, lighter project. Controls appear only on hover or when they are relevant.

### Cited Findings
- **Linear 2026:** sidebar dimmed "a few notches". Dividers were rounded, lowered in contrast and reduced in number ("Structure should be felt, not seen"). Coloured team-icon backgrounds were removed and icons scaled down. Density was kept by removing icons, borders and tab size, not information. — [Linear 2026](https://linear.app/now/behind-the-latest-design-refresh)
- **Linear 2024:** hierarchy was first worked out using only black and white opacities. Elevation comes from LCH-computed surface levels. The focus was the "inverted L-shape" of chrome (sidebar plus top header) framing the main view. Labels, icons and buttons in the sidebar and tabs were aligned vertically and horizontally, which "you'll feel after a few minutes of using the app". — [Linear 2024](https://linear.app/now/how-we-redesigned-the-linear-ui)
- **Geist:** each element has three states (default, hover, active) on adjacent steps for both fill (100/200/300) and border (400/500/600). Hierarchy is a small step on one scale, not a new colour. Background 2 is to be used "sparingly". — [Geist Colors](https://vercel.com/geist/colors)
- **Things 3** (MacStories review, 2017) [older]:
  - Layout is "dominated by white space" with bold fonts.
  - In the sidebar, Areas are bold and Projects sit beneath them in a lighter weight, each with a small progress indicator.
  - Headings group tasks inside a project, so grouping is typographic.
  - An opened to-do pops out as a card while "the rest of the list fades into the background", so focus comes from dimming, not a modal frame.
  — [MacStories](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/)
- **Dia** (The Browser Company, "The strategy behind Dia's design", 17 Jun 2025):
  - Progressive disclosure: "The bookmark button and site settings only appear when you hover over the URL."
  - "Profile selectors are only shown if you are actively using a profile."
  - One rule: "there should be a single obvious way to accomplish any task", so there is no duplicate UI.
  - The page colour is extended up into the active tab, so the content tints the chrome instead of chrome boxing the content.
  — [Browser Company](https://browsercompany.substack.com/p/the-strategy-behind-dias-design)
- **Vercel guidelines:** when you do need an edge, combine a semi-transparent border with a layered shadow, and tint both toward the surface hue. — [Vercel guidelines](https://vercel.com/design/guidelines)
- **Teenage Engineering** (per a secondary design study, unverified against TE):
  - Spec grids use 1 px black gaps as dividers, with no radius or shadow.
  - Labels are all-caps monospace with 0.12em tracking.
  — [Blake Crosley TE guide](https://blakecrosley.com/guides/design/teenage-engineering)

### Inferences
- The pattern for Peak: chrome gets less contrast than content, and content groups get headings and spacing rather than cards. Keep borders for interactive edges (inputs, focus) and for genuinely separate layers (popovers), and use translucent multi-layer shadows there.
- "If most people don't notice, that's success" (Linear) is a useful acceptance test for a calming pass.

### Gaps
- No source gives a numeric contrast ratio for "dimmed" chrome versus content.

---

## 3. Which micro-interactions most raise perceived quality?

### Takeaway
The ones that make the app feel instant and physically honest:
- Press scale and immediate response.
- Optimistic updates with undo.
- Loading indicators that neither flicker nor appear for fast actions.
- Animations that come from their origin and can be interrupted.
- `:focus-visible` rings.
- Grouped tooltips with no delay after the first.

Several sources also say that removing animation from frequent actions raises perceived quality.

### Cited Findings
- **Rauno Freiberg, "Invisible details of interaction design":**
  - Animations must yield to new input. The iOS Settings layer ignoring a quick reversal mid-animation feels sluggish.
  - Frequent keyboard and mouse actions may not need motion: "it does start to feel more like cognitive burden after seeing the same animation for the hundredth time." Removing motion from his bookmarking tool made it feel faster.
  — [rauno.me](https://rauno.me/craft/interaction-design)
- **Rauno: gestures and response:**
  - Apply the gesture's effect right away ("feeling the scale delta applying immediately") and animate only past a threshold.
  - Lightweight actions can fire mid-gesture. Destructive ones fire on gesture end.
  - Thrown items keep their momentum and angle.
  — [rauno.me](https://rauno.me/craft/interaction-design)
- **Rauno: spatial consistency:** things animate from where they come from, for example apps launching from their icon. "Great interaction design rewards learning by reusing metaphors." — [rauno.me](https://rauno.me/craft/interaction-design)
- **Rauno: desktop specifics:**
  - macOS context menus appear with no animation, but give a brief highlight blink on selection as confirmation.
  - Fast Cmd-Tab skips the overlay entirely.
  - Screen corners are infinitely large Fitts's-law targets.
  — [rauno.me](https://rauno.me/craft/interaction-design)
- **Emil Kowalski:**
  - 0.97 press scale.
  - Origin-aware popovers.
  - First tooltip delayed, the rest instant.
  - Keyboard-triggered actions not animated.
  - Interruptible CSS transitions rather than keyframes for state changes ("A CSS transition can be interrupted and smoothly transition to a new value").
  — [7 tips](https://emilkowal.ski/ui/7-practical-animation-tips); [Great animations](https://emilkowal.ski/ui/great-animations)
- **Vercel guidelines:**
  - Optimistic updates: change the UI immediately, then roll back or offer Undo on failure.
  - Destructive actions need confirmation or an Undo window.
  - Submit stays enabled until submission starts, then shows a spinner (with an idempotency key). Don't pre-disable it.
  - On submit, focus the first error.
  - ⌘/Ctrl+Enter submits a textarea.
  - Use `:focus-visible`, not `:focus`.
  - Use an ellipsis on labels that open a follow-up ("Rename…") and on progress text ("Saving…").
  — [Vercel guidelines](https://vercel.com/design/guidelines)
- **Things 3:** a long-press lifts a task out of the list for dragging, with haptics on iPhone. The draggable Magic Plus button sets context by where it is dropped (for example, on a day in Upcoming). — [MacStories](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/) [older, 2017]
- **Things 3:** a secondary analysis describes the checkbox completion sequence as about 500 ms, but this is not a Cultured Code statement. — [Blake Crosley, Things study](https://blakecrosley.com/blog/design-study-things) (unverified)
- **Dia:**
  - Mentioned tabs stack in "an animated pile" that animates on hover and expands on click. The team admits it is "mostly superfluous", but it reinforces the context being added.
  - No update banners: updates install while the app is idle or backgrounded.
  — [Browser Company](https://browsercompany.substack.com/p/the-strategy-behind-dias-design)

### Inferences
- For Peak, the biggest wins are likely:
  1. Set logging and check-off that update optimistically, with undo instead of confirm dialogs.
  2. No animation on keyboard-driven navigation or repeated actions such as logging a set.
  3. Animation kept for rare, meaningful state changes, such as finishing a session or a new PR, so delight stays scarce.
- A spinner that appears only after 150–300 ms means most local (Tauri) operations never show one, which reads as speed.

### Gaps
- No source gives measured perceived-quality data for these patterns. The evidence is practitioner judgement.

---

## 4. What do desktop-native apps do differently from web dashboards?

### Takeaway
Native-feeling desktop apps:
- Assume keyboard plus pointer.
- Show more content in fewer nested levels with less modality.
- Put every command in a menu bar and a command palette, and show shortcuts next to actions so users learn them.
- Let windows resize and toolbars be customised.
- Respond almost instantly, and drop animation for frequent actions.
- Default to compact density, with an opt-in "compact" or "spacious" choice.

### Cited Findings
- **Apple HIG, Designing for macOS:**
  - "Leverage large displays to present more content in fewer nested levels and with less need for modality, while maintaining a comfortable information density."
  - "Use the menu bar to give people easy access to all the commands."
  - "Handle keyboard shortcuts to help people accelerate actions and use keyboard-only work styles."
  - Let people resize, hide and move windows, and support full screen.
  - Allow personalisation of toolbars and colours.
  - Touch guidance (added 28 Oct 2026): larger tap targets that expand on touch, "while keeping control size and density the same to stay optimized for keyboard and pointing device input."
  — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos)
- **Apple HIG:** "People frequently have multiple apps open at the same time, and they expect smooth transitions between active and inactive states." In practice this means a distinct inactive-window appearance. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos)
- **Raycast** ("A fresh look and feel", Jul 2022) [older]:
  - Principles: "fast, simple, and delightful".
  - The search bar was made bigger "to reflect its importance".
  - An action bar at the bottom of the window shows the active command's title and any toast on the left, and contextual actions "along with their keyboard shortcut" on the right, so users learn shortcuts.
  - Opt-in Compact Mode.
  - Outline icons with a bolder stroke, sharing one stroke-width and corner-radius rule.
  — [Raycast](https://raycast.com/blog/a-fresh-look-and-feel)
- **Raycast manual:** built to be driven entirely from the keyboard, with custom global hotkeys for any command. — [Raycast manual](https://manual.raycast.com/keyboard-shortcuts)
- **Raycast (secondary analyses, unverified):**
  - A sub-50 ms response target is treated as a hard constraint. — [Blake Crosley Raycast guide](https://blakecrosley.com/guides/design/raycast)
  - Keycap radius is 4 px, and palette rows and inline buttons use 6 px. These values were extracted from the website. — [shadcn.io Raycast tokens](https://www.shadcn.io/design/raycast/raw)
- **Linear:**
  - The Electron app has to feel native on macOS and Windows and in a browser, so browser-only chrome (back/forward, tabs) is removable.
  - "Apple standards" were the reference.
  - Navigation was tested "from very condensed to more spacious configurations".
  - The 2026 refresh made the desktop tab bar compact rather than full-width, with smaller, icon-only tabs.
  — [Linear 2024](https://linear.app/now/how-we-redesigned-the-linear-ui); [Linear 2026](https://linear.app/now/behind-the-latest-design-refresh)
- **Things 3 on Mac:** "Type Travel" means you start typing anywhere to jump or search, with no search box to open first. The Mac app has "excellent keyboard support". — [MacStories](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/) [older]
- **Rauno:** macOS context menus are instant, with no entry animation. — [rauno.me](https://rauno.me/craft/interaction-design)
- **Vercel guidelines:** on fine-pointer devices, set `overscroll-behavior: none` on `<html>`, which removes web-page rubber-banding in an app shell. Virtualise long lists. — [Vercel guidelines](https://vercel.com/design/guidelines)

### Inferences
- For a Tauri app: disable page overscroll and rubber-banding, use the default cursor (not the pointer hand) on app controls, and give the app a menu bar, a ⌘K palette and inline shortcut hints. Show an inactive-window state. Use a 13 px body. Default to compact density, with spacious as an option.
- Type Travel transfers directly: typing in the main view could jump straight to exercise search.

### Gaps
- I found no first-party Raycast numbers for window size, row height or latency. The values above are secondary.
- I did not fetch the HIG's sidebar, toolbar or Liquid Glass pages, so no numeric sidebar widths are included.

---

## 5. How do these products build a distinctive identity while staying restrained?

### Takeaway
They hold everything neutral and spend a deliberate "novelty budget" on one or two signatures: one accent colour used sparingly, one motif such as monospace type, a brand animation, or a single playful object. Distinctiveness comes from consistency of one rule, not from decoration.

### Cited Findings
- **Dia:** "Every product has a novelty budget." Familiar UI covers the basics, so anyone can switch "at 10am on a Tuesday morning". Novelty is spent where familiar patterns don't exist (Chat): a brand animation that "swells" when the chat sidebar opens, distinct styling when a Skill is active, and the animated tab pile. — [Browser Company](https://browsercompany.substack.com/p/the-strategy-behind-dias-design)
- **Teenage Engineering:**
  - The OP-1's 320×160 AMOLED screen gives feedback through "unorthodox line drawings and diagrams". — [Juno review](https://www.juno.co.uk/reviews/2020/01/24/teenage-engineering-op1-review-modern-classics/) [older]
  - Sound on Sound notes the screen colours link on-screen objects to the colour-coded physical encoders. — [Sound on Sound](https://www.soundonsound.com/reviews/teenage-engineering-op1) [older]
  - Each sequencer mode has its own geometric motif. — [Metropolis](https://metropolismag.com/products/teenage-engineerings-new-synthesizer-is-class-one/)
- **Teenage Engineering, per a secondary study (unverified):**
  - Monospace type across products and materials.
  - All-caps labels at 0.12em tracking.
  - Tabular figures.
  - Orange as the single action and identity colour against black, white and aluminium.
  - Four visible parameters mapped to four knobs, with each mode taking the full screen and no persistent navigation.
  - Functions at most two presses away.
  - Playful animated feedback (tape reels, bouncing levels).
  - The Kouthoofd quote "If it doesn't look good, it doesn't sound good" is given without a source.
  — [Blake Crosley TE guide](https://blakecrosley.com/guides/design/teenage-engineering)
- **Things 3:**
  - Cultured Code's motto "We believe simple is hard". — [Apple App Store story](https://apps.apple.com/us/story/id1462498106)
  - Restraint with features: "We get tons of requests from our users, but we're very, very careful in thinking them through" (Werner Jainek). — [Apple App Store story](https://apps.apple.com/us/story/id1462498106)
  - Visual signature: whitespace, bold type, "lovely icons", project progress pies, and the Magic Plus button as a single signature object. — [MacStories](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/) [older]
- **Linear:**
  - Identity comes from neutrality plus Inter Display headings. Blue chrome was deliberately reduced for a "timeless" look. — [Linear 2024](https://linear.app/now/how-we-redesigned-the-linear-ui)
  - The 2026 shift to warm grey shows that temperature alone carries identity. — [Linear 2026](https://linear.app/now/behind-the-latest-design-refresh)
- **Raycast:** the keycap app icon "represents our focus on the app's keyboard accessibility". The brand mark states what the product is for. — [Raycast](https://raycast.com/blog/a-fresh-look-and-feel)

### Inferences
- For Peak: one accent used only for action and progress, a monospace or tabular-figure treatment for every number (weights, reps, times), which suits a data app, and one signature piece of motion such as a PR or session-complete moment. Everything else stays neutral, warm-leaning grey, and familiar.
- Teenage Engineering's "four parameters mapped to four controls" maps neatly onto an in-session logging view: the current set's weight, reps and RPE always visible and keyboard-addressable.

### Gaps
- No primary Teenage Engineering design documentation was found. The read.cv "Inside design at TE" piece returned HTTP 402, so TE type and colour specifics are secondary and unverified.
- I found no primary Cultured Code writing on Things' animation timings.
- Ownership status of The Browser Company is reported inconsistently: some outlets report an Atlassian acquisition for $610M, while a January 2026 blog says it was not acquired. Not relevant to the design findings and not resolved here. — [Yahoo Tech](https://tech.yahoo.com/computing/articles/dia-ai-browser-starts-adding-170158861.html); [everettjf](https://everettjf.github.io/2026/01/02/dia-analyze)

---

## 6. Transferable rules for Peak (synthesis; each tied to a cited source above)

### Takeaway
These are the concrete defaults. Numbers come from the sources named.

### Cited Findings

**Colour**
1. Generate the palette in LCH or OKLCH from a few inputs (base, accent, contrast), not 98 hand-picked tokens. — [Linear 2024](https://linear.app/now/how-we-redesigned-the-linear-ui)
2. Give each step a fixed role:
   - 100/200/300 for fill default, hover and active
   - 400/500/600 for border default, hover and active
   - 700/800 for strong fill and its hover
   - 900 for secondary text, 1000 for primary text
   — [Geist](https://vercel.com/geist/colors)
3. Build contrast into the steps: five steps apart works for small text (4.5:1), four steps for icons and large text (3:1). — [Stripe](https://stripe.com/blog/accessible-color-systems)
4. Lean neutrals slightly warm, without going muddy. Reduce accent colour in chrome. — [Linear 2026](https://linear.app/now/behind-the-latest-design-refresh); [Linear 2024](https://linear.app/now/how-we-redesigned-the-linear-ui)
5. Never show status by colour alone. Prefer APCA for contrast checks. — [Vercel guidelines](https://vercel.com/design/guidelines)

**Type**

6. Desktop body is 13 px with a 16 px line height. The minimum is 10 px. Avoid Light and Thin weights at small sizes. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/typography)
7. Use a display cut for headings and the text cut for everything else. — [Linear 2024](https://linear.app/now/how-we-redesigned-the-linear-ui)
8. Split type tokens by role: label (single line), copy (multi-line), heading and button. — [Geist](https://vercel.com/geist/typography)
9. Use `tabular-nums` for every compared number, and non-breaking spaces between value and unit. — [Vercel guidelines](https://vercel.com/design/guidelines)

**Hierarchy and surfaces**

10. Dim chrome (sidebar, header) below content. Use fewer, softer dividers. — [Linear 2026](https://linear.app/now/behind-the-latest-design-refresh)
11. Work out hierarchy in greyscale first, then add colour. — [Linear 2024](https://linear.app/now/how-we-redesigned-the-linear-ui)
12. Floating layers get two or more translucent shadow layers plus a semi-transparent border. Nested radii are ≤ the parent's and concentric. — [Vercel guidelines](https://vercel.com/design/guidelines); [Geist](https://vercel.com/geist/colors)
13. Show controls only on hover or when relevant, and give each task one obvious way to do it. — [Dia](https://browsercompany.substack.com/p/the-strategy-behind-dias-design)

**Motion**

14. Keep UI transitions under 300 ms (about 180 ms for selects and menus) with a strong custom ease-out. Never use ease-in for UI. — [Emil](https://emilkowal.ski/ui/7-practical-animation-tips)
15. Press feedback is `scale(0.97)`. Entrances start at scale 0.9 or more, never 0. — [Emil](https://emilkowal.ski/ui/7-practical-animation-tips)
16. Popovers use a transform-origin at the trigger. Tooltips open at about 125 ms; the first is delayed and the rest are instant. — [Emil](https://emilkowal.ski/ui/7-practical-animation-tips)
17. Don't animate keyboard-initiated or very frequent actions. Context menus appear instantly. — [Emil](https://emilkowal.ski/ui/great-animations); [Rauno](https://rauno.me/craft/interaction-design)
18. Animate only transform and opacity. Never use `transition: all`. Make animations interruptible. Respect `prefers-reduced-motion`. — [Vercel guidelines](https://vercel.com/design/guidelines)
19. Sheets and drawers use `cubic-bezier(0.32, 0.72, 0, 1)` over 500 ms, matching the iOS sheet; use this sparingly on desktop. — [Emil, Vaul](https://emilkowal.ski/ui/building-a-drawer-component)

**States and feedback**

20. A spinner appears only after 150–300 ms and stays at least 300–500 ms. Mutations should complete in under 500 ms. — [Vercel guidelines](https://vercel.com/design/guidelines)
21. Make updates optimistic, with Undo instead of a confirmation where it's safe. — [Vercel guidelines](https://vercel.com/design/guidelines)
22. Skeletons match the final layout exactly. Design empty, sparse, dense and error states. — [Vercel guidelines](https://vercel.com/design/guidelines)
23. Show errors inline next to the field and focus the first error. Don't pre-disable submit. Use real ellipses on labels like "Saving…". — [Vercel guidelines](https://vercel.com/design/guidelines)

**Desktop and keyboard**

24. Put every command in the menu bar and a command palette. Show each action's shortcut beside it. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos); [Raycast](https://raycast.com/blog/a-fresh-look-and-feel)
25. Show more content in fewer nested levels, with less modality. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos)
26. Let users type anywhere to search (Type Travel). — [MacStories](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/)
27. Hit targets are at least 24 px, expanded invisibly where the visual is smaller. Use `:focus-visible` rings. Set `overscroll-behavior: none` for fine pointers. — [Vercel guidelines](https://vercel.com/design/guidelines)
28. Offer compact and spacious density, tested from condensed to spacious. — [Raycast](https://raycast.com/blog/a-fresh-look-and-feel); [Linear 2024](https://linear.app/now/how-we-redesigned-the-linear-ui)

**Identity**

29. Hold a "novelty budget": familiar basics, with one or two signature moments of motion or colour. — [Dia](https://browsercompany.substack.com/p/the-strategy-behind-dias-design)
30. Use one accent for action and identity, and one consistent type motif. Teenage Engineering uses monospace plus orange, but that evidence is secondary. — [Blake Crosley TE guide](https://blakecrosley.com/guides/design/teenage-engineering)

### Inferences
- Rules 14–20 matter most for Peak's "feels fast" quality, because a local Tauri app can meet them nearly for free.
- Rules 10–13 address the "calm" request directly and match the user's stated preference for fewer boxes and borders.

### Gaps
- Spacing-grid unit, radius scale and exact easing curves for standard UI (as opposed to sheets) have no first-party numbers in the sources read. Choose them internally and document them.
- 2025–2026 "taste" and "craft" essays found in search (uxdesign.cc, Design Observer, Substack) were abstract and gave no concrete techniques, so they were not used.

---

## 7. Source list

- Linear, "How we redesigned the Linear UI" (28 Mar 2024): https://linear.app/now/how-we-redesigned-the-linear-ui
- Linear, "A calmer interface for a product in motion" (Aufmann and Heckel, 12 Mar 2026): https://linear.app/now/behind-the-latest-design-refresh
- Linear changelog, UI refresh (12 Mar 2026), seen in search only: https://linear.app/changelog/2026-03-12-ui-refresh
- Rauno Freiberg, "Invisible details of interaction design": https://rauno.me/craft/interaction-design
- Emil Kowalski, "7 practical animation tips": https://emilkowal.ski/ui/7-practical-animation-tips
- Emil Kowalski, "Great animations": https://emilkowal.ski/ui/great-animations
- Emil Kowalski, "Building a drawer component" (Vaul): https://emilkowal.ski/ui/building-a-drawer-component
- Vercel, Web Interface Guidelines: https://vercel.com/design/guidelines
- Vercel Geist, Colors: https://vercel.com/geist/colors
- Vercel Geist, Typography: https://vercel.com/geist/typography
- Apple HIG, Designing for macOS (change log entry 28 Oct 2026): https://developer.apple.com/design/human-interface-guidelines/designing-for-macos
- Apple HIG, Typography: https://developer.apple.com/design/human-interface-guidelines/typography
- Stripe, "Designing accessible color systems" (Oct 2019): https://stripe.com/blog/accessible-color-systems
- Raycast, "A fresh look and feel" (Jul 2022): https://raycast.com/blog/a-fresh-look-and-feel
- Raycast manual, keyboard shortcuts: https://manual.raycast.com/keyboard-shortcuts
- The Browser Company, "The strategy behind Dia's design" (17 Jun 2025): https://browsercompany.substack.com/p/the-strategy-behind-dias-design
- MacStories, "Things 3: Beauty and Delight in a Task Manager" (2017): https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/
- Apple App Store story, Cultured Code: https://apps.apple.com/us/story/id1462498106
- Secondary, unverified:
  - Blake Crosley TE guide: https://blakecrosley.com/guides/design/teenage-engineering
  - Blake Crosley Things study: https://blakecrosley.com/blog/design-study-things
  - Blake Crosley Raycast guide: https://blakecrosley.com/guides/design/raycast
  - shadcn.io Raycast tokens: https://www.shadcn.io/design/raycast/raw
- TE reviews [older]:
  - Juno: https://www.juno.co.uk/reviews/2020/01/24/teenage-engineering-op1-review-modern-classics/
  - Sound on Sound: https://www.soundonsound.com/reviews/teenage-engineering-op1
  - Metropolis: https://metropolismag.com/products/teenage-engineerings-new-synthesizer-is-class-one/
