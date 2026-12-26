# What makes an interface good: evidence, guidance and the tells of a sloppy one

Gathered December 24, 2026. Quotes were read from the linked pages, some through a summarising reader, so check one before publishing it.

**Not seen:** I haven't looked at Peak's screens, so the tells are tests to run, not findings. No study I found isolates text density or number of type sizes in mobile apps.

## 1. EVIDENCE
1. Halving the words raised measured usability 58%; scannable layout 47%; neutral tone 27%; all three 124%. 51 web users, tourism site, 1997. [NN/g](https://www.nngroup.com/articles/concise-scannable-and-objective-how-to-write-for-the-web/)
2. People read at most 28% of a page's words, more likely 20% (estimates). 25 users, 45,237 desktop page views. [NN/g](https://www.nngroup.com/articles/how-little-do-users-read/)
3. Phone comprehension matched desktop, but hard text took about 30 ms more per word. 276 or 286 people (the article gives both). [NN/g](https://www.nngroup.com/articles/mobile-content/)
4. Runners finished watch tasks 1.5–8× faster with visualizations than with text. 20 runners, outdoor track. [IEEE VIS](https://ieeevis.org/year/2024/program/paper_v-short-1146.html)
5. Walking cut phone reading speed about 19%; 20–40% larger text didn't recover it. 16 people. [Schildbach](https://www.uni-ulm.de/fileadmin/website_uni_ulm/iui.inst.100/institut/Papers/Prof_Rukzio/2010/SchildbachMobileHCI2010.pdf)
6. Gaze goes to the top-left, text and images; colour and size matter less. 30 people, 193 mobile UIs. [Aalto](https://userinterfaces.aalto.fi/mobile-saliency/resources/mobile-saliency.pdf)
7. Deeper menus hurt web search, but medium depth and breadth beat the broadest. [Microsoft abstract](https://www.microsoft.com/en-us/research/publication/web-page-design-implications-memory-structure-scent-information-retrieval/)
8. Choice overload averages near zero across 50 experiments (N = 5,036), so it can't justify a link limit. Search snippet only: [Scheibehenne](https://abcwest.cogs.indiana.edu/pmwiki/pdf/scheibehenne.options.2010.pdf)

## 2. GUIDANCE (expert rules, not measurements)
1. "If you can use fewer words, do so"; skip "we" and most "your". [Apple, Writing](https://developer.apple.com/design/human-interface-guidelines/writing)
2. Don't fill space with repeated information; cut adverbs and pleasantries. [WWDC25](https://developer.apple.com/videos/play/wwdc2025/404/)
3. Keep row text succinct and limit rows: show the most relevant, then a way to see more. [Apple, Lists](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables)
4. Do summarize a chart's main message. [Apple, Charts](https://developer.apple.com/design/human-interface-guidelines/charts)
5. At most three text sizes, with two elements at the largest. [NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)
6. More than two disclosure levels usually fails. [NN/g](https://www.nngroup.com/articles/progressive-disclosure/) Icons need visible labels. [NN/g](https://www.nngroup.com/articles/icon-usability/)
7. Fold labels into values: "3 bedrooms", not "Bedrooms: 3". [Refactoring UI](https://www.refactoringui.com/previews/labels-are-a-last-resort)
8. "Don't compete for attention you haven't earned." [Linear](https://linear.app/now/behind-the-latest-design-refresh) Hide complexity until needed. [Family](https://benji.org/family-values)

Material 3's list page didn't load. [Material 1](https://m1.material.io/components/lists.html) caps rows at three lines. I found nothing first-party and relevant from Things or Stripe.

## 3. SLOP TELLS
Sources are opinion; unsourced tells are my judgement.

| Tell | How to spot it | Fix |
|---|---|---|
| Subtitle under a title ([Okada](https://note.com/dhythm/n/n75f78a70e9cc?hl=en)) | Cover it; nothing is lost | Delete |
| Prose restating a number | Same figure twice on screen | Keep the figure |
| Caption narrating a chart | Repeats title, axis or label | State the conclusion or delete |
| Status said twice ([ui-guard](https://github.com/regrevia/ui-guard/issues/4)) | Dot or check plus "Ready" | Keep one; never colour alone |
| Eyebrow above a heading ([Krajewski](https://innovatemap.com/resource/signs-of-ai-generated-ui)) | Small label above a title | Delete |
| Chips on everything (Krajewski) | Chip is neither filter nor status | Plain text |
| Button explained nearby ([Finley](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb)) | Sentence repeats the button's verb | Clearer verb, no sentence |
| "Not X, but Y"; "no X, no Y" ([Wikipedia](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing)) | Search strings for `not just`, `no …, no …` | Say what it is |
| Reflexive threes (Wikipedia) | Three parallel phrases or tiles | Keep what's used |
| Reassurance | "Don't worry", "that's okay", "at your pace" | Delete, unless safety |
| Equal-weight sections ([Codex Design](https://codexdesign.io/guides/ai-ui-design-tells)) | Blur 5–10 px; no focal point | One lead; shrink or move the rest |
| Long run of identical links | Over 7 same-style rows, no grouping | Top few, then "All" |

## 4. BUDGETS
Measure at 390 × 844, default text size, realistic data. Count visible text only.

| Check | Limit | Basis |
|---|---|---|
| Words above the fold, including navigation | ≤ 60; reading screens ≤ 120 | Judgement; direction from E1, E2 |
| Row's second line | ≤ 6 words, one line | Judgement; G3 |
| Rows with a second line | ≤ half, unless it's data | Judgement; E1 |
| Text sizes per screen | ≤ 4: G5's three plus one metric numeral | Adapted from G5 |
| Elements at the largest size | ≤ 2 | G5 |
| Equal links in a run | ≤ 7, then "All" | Judgement; G3, not E8 |
| Prose blocks (8+ words) per screen | ≤ 1; 0 on logging and live run | Judgement; E1, E5 |
| Words per prose block | ≤ 20 | Judgement |
| Same value shown twice | 0 | G2 |
| Live-run metrics | ≤ 3, no sentences | Judgement; E4, E5 |
| Taps from a tab to any detail | ≤ 2 | Adapted from G6; E7 |

**Script:** walk visible text nodes. Count words, distinct computed `font-size`, repeated numbers with units, 8+ word blocks, and consecutive same-class links.

**Exempt:** errors, destructive confirmations, injury or safety advice, empty states (one sentence plus one action), accessibility labels.

**Start with** subtitles, repeated numbers and reassurance: they are pure deletions. Don't fix long lists by nesting deeper (E7).

## Gaps
E7 is abstract only; E1 and E2 are old, non-app studies.
