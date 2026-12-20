# Tasteful 3D in product UI: craft notes (as of 2026-12-19)

Scope: when real-time 3D earns its place inside an app interface, and the craft choices that keep it calm. These notes feed a plan for a white toon-shaded figure with a 29-muscle heat map in Peak, a desktop Tauri app with a dark graphite ground (#110f0d), chalk ink (#eeebe5), one cobalt accent (#5eaceb), motion under 300 ms with ease-out, and a single authored animation moment.

Source quality note: the strongest sources are primary write-ups from teams that shipped 3D: Stripe (globe, 2020), GitHub (globe, 2020), Lusion (Awwwards case study, 2019), Apple's HIG (Motion page, updated 2025-09-09), NN/g, Emil Kowalski, Duolingo's design guidelines and the three.js manual. The 2024–2026 "3D as gimmick" critiques are mostly agency blogs, so they count as practitioner opinion, not evidence. Several requested references could not be covered in this pass's tool budget; they are listed under Gaps.

## 1. When does 3D add information rather than decoration, and which restrained product 3D is praised?

### Takeaway
3D earns its place when depth or rotation shows something a flat view cannot, or shows it more compactly: a globe shows geography in under 20% of the area a flat map needs, and a configurator reduces uncertainty before purchase. Rotating logos and floating shapes that explain nothing are the standard examples of gimmicks. Apple's rule, "don't add motion for the sake of adding motion", applies to 3D in the same way.

### Cited Findings
- Stripe chose a sphere over a 2D map because it "takes up less than 20% of the screen area required to display the world in two dimensions", shows relative size and shape more accurately, and is more satisfying to interact with ("spinning a globe is much more satisfying than scanning a map"). — [Stripe: To design and develop an interactive globe](https://stripe.com/blog/globe)
- Stripe's globe encodes real data (arcs show payment flows from countries where Stripe accepts payments to countries where businesses use it). An earlier version grouped dots by country, but that feature was turned off for the landing page. They removed information density rather than adding it. — [Stripe globe](https://stripe.com/blog/globe)
- GitHub's globe encodes live data (blue spikes for open PRs, pink arcs for merged PRs). Hovering shows the PR, repo, timestamp, language and locations, and each arc is clickable, which the team saw as a major gain in immersion. The 3D is a view of real activity, not an ornament. — [GitHub: How we built the GitHub globe (2020)](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Apple HIG: "Add motion purposefully, supporting the experience without overshadowing it. Don't add motion for the sake of adding motion. Gratuitous or excessive animation can distract people and may make them feel disconnected or physically uncomfortable." — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Apple visionOS: "For each key moment in your app, find the minimum level of immersion that suits it best — don't assume that every moment needs to be fully immersive"; "Use windows for contained, UI-centric experiences." The flat UI is the default, and depth is reserved for distinctive moments. — [Apple HIG: Designing for visionOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-visionos.md)
- Critique: 3D risks becoming a gimmick mainly because it slows sites and frustrates users (compared to Flash). — [Webdesigner Depot](https://webdesignerdepot.com/the-rise-of-3d-web-design-innovation-or-just-another-flashy-distraction/) (opinion, undated in result)
- Critique: "3D for the sake of 3D" is a trap; spinning logos and floating menus are typical overuse. — [High Conversion Web Design](https://www.highconversionwebdesign.co.uk/how-to-leverage-3d-graphics-in-website-design-without-slowing-it-down/) (agency opinion)
- A common mistake is a rotating 3D logo or floating shape that does not help the user understand anything; the advice is to cut it. — [Wix Fresh: 3D website examples 2026](https://www.wixfresh.com/post/3d-websites) (vendor roundup)
- James Bugra (quoted): businesses often treat 3D and AR as surface-level add-ons, when 3D should be used where it reduces uncertainty. — [DesignRush: 3D product configurators](https://www.designrush.com/agency/ecommerce/trends/3d-product-configurators)
- Counterpoint: one 2025 trends piece says three-dimensional visuals are "no longer gimmicks", but still recommends selective use. — [Eleven Eleven Studio, 2025](https://elevenelevenstud.io/2025/09/02/2025-web-design-trends-in-a-nutshell/)
- Lusion, a showcase studio, rejected a minimal look because they wanted room for "epic, real-time, interactive experiences to blow people's minds". That is right for a portfolio site and the opposite of a product-UI goal. — [Awwwards: Lusion case study (2019)](https://awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html)

### Inferences
- A test that follows from the sources: ask whether removing the 3D would lose information (spatial distribution, which side of the body, front versus back) or only atmosphere. A body heat map passes the test because it encodes which muscles are loaded and where they sit. A slowly spinning figure on a screen with no muscle data fails it.
- Praised product 3D (Stripe, GitHub) is a data surface with one hero object, and the data is real. Peak's figure fits the same pattern when it shows the user's real fatigue or training load, and slides into decoration when it is used as a mascot.
- Showcase studios (Lusion, Active Theory) optimise for spectacle. Use them for technique (baking, precomputation), not for taste calibration in a product UI.

### Gaps
- NN/g has no article in this pass that specifically assesses the usability of 3D in product UI; only its animation-duration guidance was found (see section 3).
- No primary source was found on the AirPods/iPhone configurators, Apple Fitness/Health 3D, Vercel/Linear 3D landing pieces, or Teenage Engineering's 3D. These were not researched for lack of tool budget, not because sources are known to be missing.

## 2. Which materials and lighting read as premium and calm on a dark UI, and which read as cheap or game-like?

### Takeaway
Sourced examples of calm product 3D avoid textures and photoreal PBR. They use few lights, flat or banded shading, a soft halo or edge fade instead of hard aliased silhouettes, and colour that comes from data rather than the material. Matcaps and toon ramps give consistent, cheap, controllable shading without a lighting rig. Specific "premium versus game-like" judgements are mostly unsourced and are given below as inferences.

### Cited Findings
- GitHub: "We don't use any textures: we point four lights at a sphere." Land is about 12,000 five-sided circles laid out with an InstancedMesh. — [GitHub globe](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- GitHub put a custom-shader halo on the back of a sphere scaled to 1.15× the globe (rotated 0.03π about X and Y) to hide the pixelated edge, because antialiasing was off. A distance-based fragment shader fades dot alpha as dots recede, to cut moiré at the edges. Edge treatment is where low-quality 3D shows first. — [GitHub globe](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Stripe: a semi-transparent ocean sphere (about 50×50 segments), about 20,000 land dots (cut from 60,000) and arcs drawn with a custom fragment shader. Each live country gets a unique colour from a PNG mask. Colour is data. — [Stripe globe](https://stripe.com/blog/globe)
- Both Stripe and GitHub turned antialiasing off for performance. Stripe accepted slightly pixelated arcs; GitHub hid the edges with the halo. — [Stripe globe](https://stripe.com/blog/globe); [GitHub globe](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Matcaps "feel almost like cheating in a good way": shading without lights or a full PBR environment, consistent and fast; MeshMatcapNodeMaterial can be customised with TSL on WebGPU (three.js forum, March 2026). — [three.js forum: Why matcaps look so good](https://discourse.threejs.org/t/why-matcaps-look-so-good/90664)
- Lusion baked normals, AO, thickness and two diffuse lighting passes into images, then combined them with two matcaps to get a translucent object that switches between two states. Baked lighting plus matcap gives a high-end look at low runtime cost. — [Awwwards: Lusion case study](https://awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html)
- three.js ships MeshToonMaterial (cel shading splits diffuse into a few bands); fewer gradient steps read as more stylised. A matcap can be layered on top of a standard material to keep a stylised look with some lighting response. — [Three.js From Zero: stylized NPR](https://masterallarts.pages.dev/learn/threejs-from-zero/s4-09-stylized-npr/); [Maxon Redshift docs: Matcap](https://help.maxon.net/r3d/3dsmax/en-us/Content/html/Texture+Matcap.html) (tutorial and vendor docs)
- Apple, for moving objects in visionOS: keep the moving object's brightness similar to the rest of the content, and lower contrast or raise translucency so large moving objects read as less intense. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Duolingo's shape rules for stylised characters: rounded edges on every shape ("Pointy shapes are off-brand"), and about 15 shapes is "Good!" while 30 is "Too many shapes" (6 is "too abstract"). Simple pieces make a character easier to pose. — [Duolingo design: Illustration](https://design.duolingo.com/illustration); [Duolingo design: Characters](https://design.duolingo.com/illustration/characters)

### Inferences (unsourced; flagged as design judgement)
- On #110f0d, a pure-white figure with a 2–3 band toon ramp risks the highest-contrast element on screen out-shouting the chalk type. Tint the figure's lit band towards the chalk ink (#eeebe5) and keep the shadow band well above the ground, so the silhouette reads without a glow or rim light. That keeps to Peak's no-glow rule; GitHub's halo is a glow and does not transfer.
- Things that read as "game-like": specular hotspots, saturated multi-colour, bloom, outline-heavy cel shading, ground shadows with hard edges, and constant idle motion. Calmer choices: no specular, few bands, a soft contact shadow or none, and colour used only for data (the heat map).
- Heat-map colour: following Stripe and GitHub (colour = data), use a single-hue ramp from figure-white to cobalt (#5eaceb) for load, rather than a rainbow or red-hot ramp. That keeps the one-accent rule. Whether cobalt or a warm hue reads better as "fatigue" is a decision for the visualisation researchers.
- Matcap versus toon for Peak: both are lighting-rig free and deterministic. A matcap baked from the design system's own palette guarantees on-brand shading from every angle, but it rotates with the camera, which is fine for a constrained orbit. MeshToonMaterial needs one directional light and a gradient map. Either is far cheaper and calmer than PBR plus an HDRI.

### Gaps
- No sourced guidance was found on colour for 3D objects on dark UIs specifically, or on toon versus PBR as perceived premiumness. Nintendo (Mii, Ring Fit) and Teenage Engineering material choices were not researched.
- No source was found on matcap limitations (view-dependence); the forum thread did not cover them.

## 3. Motion rules: autorotate, idle breathing, camera speed, animating state changes, reduced motion

### Takeaway
The sources agree: keep UI motion under about 300 ms with ease-out, reserve longer motion for rare, big moments, make every animation cancellable and optional, avoid sustained oscillation (especially around 0.2 Hz), use fades instead of moving things when the movement says nothing, and treat autorotate as moving content that must be stoppable. Under reduced motion it should be off, and arguably off by default.

### Cited Findings
- Emil Kowalski: UI animations "should also usually be shorter than 300ms"; use ease-out for responsive feedback; never animate keyboard-initiated actions; consider how often a user will see an animation; don't animate everywhere or it loses impact; animations should be interruptible; animate only transform and opacity. — [Emil Kowalski: Great animations](https://emilkowal.ski/ui/great-animations)
- NN/g: most UI animations run 100–500 ms; elsewhere in the same article, 100–400 ms, with 400 ms "very slow", for big movements only. Simple feedback (toggle) about 100 ms; modals and substantial changes 200–300 ms. Animations are far more often too long than too short. The two ranges conflict slightly within the page. — [NN/g: Animation duration](https://nngroup.com/articles/animation-duration)
- Apple: "Avoid showing objects that oscillate in a sustained way. In particular, you want to avoid showing an oscillation that has a frequency of around 0.2 Hz because people can be very sensitive to this frequency." If oscillation is needed, keep amplitude low. This bears directly on idle "breathing" loops, since a calm breath cycle of about 5 s is exactly 0.2 Hz. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Apple: "In general, avoid letting people rotate a virtual world… even when they control the rotation and the movement is subtle. Instead, consider using instantaneous directional changes during a quick fade-out." Also: "Consider using fades when you need to relocate an object." (visionOS context; the world-rotation rule is about the surroundings, not a small object in a window.) — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Apple: "Consider giving people a stationary frame of reference." Motion is easier to handle when it is contained within an area that does not move. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Apple: "Let people cancel motion… don't make people wait for an animation to complete"; "In apps, generally avoid adding motion to UI interactions that occur frequently"; "Make motion optional… avoid using it as the only way to communicate important information." — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Apple: feedback animations should be "brief and precise", "precisely tied to a successful action". — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- GitHub's landing animation eases 6% toward the target each frame (exponential approach), and a merge ring scales up while its opacity falls (opacity = 1 − scale). The placeholder-to-live transition runs 600 ms with `ease`, scaling from 0.8 to 1 with a crossfade. This is a one-time load moment; 600 ms is above the 300 ms UI rule. — [GitHub globe](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Stripe arcs draw over 2.5 s (ambient landing-page motion), scroll drives rotation (`rotation.y += scrollDelta * 0.0016`), and all animation pauses during scroll. — [Stripe globe](https://stripe.com/blog/globe)
- Lusion limited camera look-around to about 1.72° driven by the cursor: a tiny, bounded parallax, not free orbit. — [Awwwards: Lusion case study](https://awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html)
- WCAG 2.2.2: users must be able to pause, stop or hide moving content that starts automatically, lasts more than 5 s and is shown alongside other content. WebAIM recommends that animated elements be paused by default. `prefers-reduced-motion` reflects only an OS setting, so an in-app motion setting is a useful complement. — [web.dev: Animation and motion](https://web.dev/learn/accessibility/motion); [WebAIM: Carousels](https://webaim.org/techniques/carousels/); [W3C: SC 2.3.3 Animation from Interactions](https://w3c.github.io/wcag/understanding/animation-from-interactions)
- Under reduced motion, swap motion for a fade (Kowalski), or skip per-frame rotation entirely (react-three-a11y sample; one canvas app's case study stops autorotate under `prefers-reduced-motion: reduce`). — [Emil Kowalski](https://emilkowal.ski/ui/great-animations); [@react-three/a11y docs](https://docsearch.algolia.com/mcp/docs/repo/pmndrs/react-three-a11y); [Orrery ADR-025](https://chipi.github.io/orrery/docs/adr/ADR-025) (single-project example)

### Inferences
- Autorotate: none in Peak. It is ongoing motion that WCAG treats as needing a pause control, it competes with text, and the sources' autorotating globes are landing-page hero pieces, not tools.
- Idle breathing: none, or at most an amplitude so low it reads as a still image. Apple's 0.2 Hz warning lands right on a natural breath rate. A still figure is the calm default.
- Muscle "heating up" state change: animate only the heat colour (a uniform or vertex-colour lerp) over about 200–300 ms ease-out, with no camera move. It is a state change, which is a sanctioned use (Kowalski). Under reduced motion, apply the new state instantly or as a ≤150 ms crossfade. The one authored moment (session end or new record) can run longer, in line with GitHub's 600 ms one-time reveal, but stays cancellable and is never the only carrier of the information. Text states the result.
- Camera moves between preset views (front/back, or exercise poses): either a short ease-out tween under 300 ms, or Apple's pattern of fade out, cut, fade in, which is usually calmer for a 180° turn than a visible swing.
- Orbit limits (inferred from Lusion's 1.72° and Apple's anti-rotation stance): lock to yaw only, clamp pitch, disable zoom and pan, and snap back to the nearest preset on release with a ≤300 ms ease-out. Hover can highlight a muscle; drag is the only thing that rotates.

### Gaps
- No sourced FOV numbers for product-UI 3D were found. Stripe, GitHub and Lusion do not state FOV. Rauno Freiberg and Paco Coursey's writing was not retrieved, so their specific rules are not included. Spline's and Rive's own guidance on idle states was not retrieved.

## 4. How 3D shares a screen with text and charts

### Takeaway
The sourced pattern is one hero 3D object per view, sized and placed so it does not dominate, inside a stationary frame, with text carrying the actual information. Off-screen 3D is hidden and stopped. Precomputed or static renders are preferred wherever live interaction adds nothing.

### Cited Findings
- Stripe hides the globe once the page scrolls past `window.innerHeight`, stopping all animation and moving it off-screen. It never coexists with content it is not about. — [Stripe globe](https://stripe.com/blog/globe)
- Apple: keep content within the field of view; avoid motion at its edges ("People can be particularly sensitive to motion that occurs in their peripheral vision"); give a stationary frame of reference. Applied to a 2D screen, a moving 3D canvas in the periphery of a reading task is a distraction. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Apple: for large moving objects, consider "keeping a window's size fairly small", and lower contrast or raise translucency. Size limits are a comfort tool. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Lusion combined an offline-rendered video (Redshift) with a light real-time overlay (a point light following the cursor, a glTF of about 150 KB) instead of rendering everything live. — [Awwwards: Lusion case study](https://awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html)
- Apple: don't use motion as the only way to communicate. Back up visual state with other channels. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)

### Inferences
- One live canvas per screen at most. Elsewhere, such as list thumbnails, the 13 exercise poses in a picker, or history rows, use static renders (pre-rendered PNG/WebP or SVG silhouettes of the same model), so the app is not running several WebGL contexts and the look stays identical.
- The figure is a figure, not the page. It sits beside the numbers it explains, and the text and chart remain the source of truth. Every heat value shown on the body also appears as a label or row, which also covers accessibility.
- On a no-cards design system, the canvas needs a transparent background that sits directly on the graphite ground, with no frame or vignette, so the figure reads as part of the page rather than an embedded widget.
- Keep the figure away from the screen edges and out of the periphery of reading areas if it ever moves.

### Gaps
- No source gave concrete size ratios (for example, the share of the viewport for a 3D hero in an app). Apple Health/Fitness and Teenage Engineering layout examples were not researched.

## 5. Loading, fallback and performance practices

### Takeaway
Render on demand, not in a constant loop, for scenes driven by user input. Show a static poster first and crossfade to the live scene. Monitor frame rate and degrade quality automatically. Cap the pixel ratio. Stop rendering off-screen. Plan a static-image fallback.

### Cited Findings
- three.js manual: most examples render continuously, but a scene can render only in response to events (resize, OrbitControls change, GUI change). — [three.js manual: Rendering on demand](https://threejs.org/manual/en/rendering-on-demand)
- React Three Fiber: in demand mode the scene is completely idle when nothing is happening, which saves battery and keeps fans quiet. Direct object mutation needs a manual `invalidate()`. A counterpoint from the forum: a running loop needs no "warm up", so on-demand suits viewers and editors, while continuously animated scenes suit a loop. — [R3F: Scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance); [three.js forum: requestAnimationFrame in R3F](https://discourse.threejs.org/t/requestanimationframe-in-react-three-fiber/41967.md)
- GitHub targets 60 fps and degrades quality if it fails to "maintain 55.5 FPS over the last 50 frames". There are four tiers, and each step lowers the pixel ratio (2.0 to 1.5), shows fewer PRs (×2/3), raycasts less often (+4 frames) and thins dot density (×0.65, about 12k to 8k). — [GitHub globe](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- GitHub shows a Figma-made SVG placeholder first, then crossfades to WebGL with the Web Animations API (600 ms, ease, scale 0.8 to 1), avoiding DOM changes during the transition to prevent stutter. — [GitHub globe](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
- Stripe targets 60 fps, culls geometry it does not need, turned antialiasing off (a significant gain on every device), pauses animation during scroll and stops everything off-screen. They were "prepared to fall back to a static image" if 60 fps was not reachable. The hardest device was a laptop without a dedicated GPU driving a 5K display. — [Stripe globe](https://stripe.com/blog/globe)
- Apple (games): "maintaining a consistent frame rate of 30 to 60 fps"; let people trade visuals for battery life. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
- Cap the pixel ratio with `Math.min(devicePixelRatio, 2)` (a forum correction of a common `Math.max` bug). `dpr={2}` on a large window gave one project a 9.7-megapixel buffer, so budget pixels and not just DPR (Codrops, 2026). — [three.js forum: HiDPI](https://discourse.threejs.org/t/hidpi-fractional-scaling-performance-pitfalls-and-best-practices/87114); [Codrops: Sixty Frames for the Record (2026-08-22)](https://tympanus.net/codrops/2026/08/22/sixty-frames-for-the-record-a-three-js-game-seven-fly-throughs-and-a-wall-of-crts/)
- Draw calls: "the less draw calls you have, the better" (Three.js Journey, Bruno Simon); measure with Spector.js or `renderer.info.render.calls`. Rules of thumb found are under 100 per frame and under 200 for web games; these are unofficial. — [Three.js Journey: Performance tips](https://www.threejs-journey.com/lessons/performance-tips); [Utsubo: 100 three.js tips (2026)](https://www.utsubo.com/blog/threejs-best-practices-100-tips)
- Lusion precomputed cloth in Houdini and baked vertex animation into textures (keyframes every 11 frames, 16-bit ints). The results were about 983 KB on desktop (4,096 vertices) and 246 KB on mobile (1,024 vertices). Baking replaces runtime simulation. — [Awwwards: Lusion case study](https://awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html)

### Inferences
- For Peak (Tauri WebView on desktop): use demand rendering for the figure. Frames are drawn only on drag, hover-highlight change, heat-state tween or resize, so an idle screen costs zero GPU. Target 60 fps during interaction, cap DPR at 2 (or budget around 4 MP for the canvas), and keep the whole figure, with 29 muscle regions as vertex colours or one material with a data texture, in a handful of draw calls.
- The poster-first pattern fits Peak: render a static image of the current heat state (or the neutral figure) instantly, then swap to the live canvas when it is ready, with a short opacity crossfade (≤300 ms in Peak's system, shorter than GitHub's 600 ms). Under reduced motion, cut with no scale.
- Bake the 13 exercise poses as static pose data (or pre-rendered stills for lists) instead of running animation at runtime.
- Fallback: if WebGL init fails or the frame-rate monitor drops below the floor tier, keep the static poster permanently. The figure must never be required to read the data.

### Gaps
- No source gave Tauri-specific WebGL performance notes. Technical integration is another researcher's lane. Spline's runtime loading guidance was not retrieved.

## 6. Transferable rules for Peak (concrete, with numbers where sourced)

### Takeaway
Treat the figure as a calm, mostly still data surface: one per screen, poster first, rendered on demand, colour only for data, no autorotate or breathing, constrained orbit with snap-back, and state changes as short colour tweens. Save longer motion for the one authored reveal.

### Cited Findings (rules, with their sources)
1. **Earn it with information.** Use 3D only where it shows spatial data the flat UI cannot (which muscle, front or back), and cut decorative spinning. — [Stripe globe](https://stripe.com/blog/globe); [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md); [Wix Fresh](https://www.wixfresh.com/post/3d-websites)
2. **Lowest sufficient intensity.** Default to the flat UI and use the 3D figure only for the moments that need it ("minimum level of immersion"). — [Apple HIG: Designing for visionOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-visionos.md)
3. **UI motion ≤300 ms with ease-out**; feedback about 100 ms; substantial changes 200–300 ms; 400 ms+ only for rare, large moves. — [Emil Kowalski](https://emilkowal.ski/ui/great-animations); [NN/g](https://nngroup.com/articles/animation-duration)
4. **No sustained oscillation**, especially around 0.2 Hz; if any idle motion exists, keep the amplitude low. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
5. **No autorotate.** Any auto-motion over 5 s needs a pause control (WCAG 2.2.2), and the recommended default is paused. — [WebAIM](https://webaim.org/techniques/carousels/); [web.dev](https://web.dev/learn/accessibility/motion)
6. **Fade rather than travel** when relocating or flipping views, if the travel carries no meaning. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
7. **Bounded look-around.** Lusion's cursor parallax is about 1.72°. Treat that as the reference for "barely there" ambient response, if any. — [Awwwards: Lusion](https://awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html)
8. **Cancellable, never blocking, never the only channel.** Pair every heat state with text. — [Apple HIG: Motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)
9. **Reduced motion:** stop all unsolicited motion, and replace tweens with an instant change or a short fade. Also offer an in-app motion setting, since the OS flag alone is not enough. — [Emil Kowalski](https://emilkowal.ski/ui/great-animations); [web.dev](https://web.dev/learn/accessibility/motion)
10. **Colour is data.** The material stays neutral, and hue appears only where it encodes something. — [Stripe globe](https://stripe.com/blog/globe); [GitHub globe](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
11. **No textures and few lights.** Shading comes from a toon ramp or a matcap, not PBR plus an HDRI. — [GitHub globe](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/); [three.js forum: matcaps](https://discourse.threejs.org/t/why-matcaps-look-so-good/90664)
12. **Simple, rounded forms** for a stylised body: about 15 shapes "good", 30 "too many"; no pointy shapes. — [Duolingo design](https://design.duolingo.com/illustration)
13. **Render on demand.** The idle canvas costs nothing. — [three.js manual](https://threejs.org/manual/en/rendering-on-demand); [R3F](https://r3f.docs.pmnd.rs/advanced/scaling-performance)
14. **60 fps target with automatic degradation** (GitHub: below 55.5 fps over 50 frames, step down a tier: DPR 2.0 to 1.5, density ×0.65). — [GitHub globe](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/)
15. **Cap DPR at 2 (`Math.min`) and budget megapixels.** — [three.js forum](https://discourse.threejs.org/t/hidpi-fractional-scaling-performance-pitfalls-and-best-practices/87114); [Codrops 2026](https://tympanus.net/codrops/2026/08/22/sixty-frames-for-the-record-a-three-js-game-seven-fly-throughs-and-a-wall-of-crts/)
16. **Poster first, then crossfade to live** (GitHub: SVG placeholder, then 600 ms ease crossfade with scale 0.8 to 1, no DOM changes mid-transition). Keep a static fallback ready (Stripe). — [GitHub globe](https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/); [Stripe globe](https://stripe.com/blog/globe)
17. **Stop when off-screen or scrolling.** — [Stripe globe](https://stripe.com/blog/globe)
18. **Bake, don't simulate.** Precompute poses, lighting and animation into data or textures. — [Awwwards: Lusion](https://awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html)

### Inferences (Peak-specific translations, unsourced)
- Orbit: yaw only, pitch clamped to a few degrees, no zoom or pan. On release, snap to the nearest of front, back or three-quarter in ≤300 ms ease-out. Hover highlights a muscle (instant, or about 100 ms), and only drag rotates.
- Heat change: lerp the vertex or uniform colour over 200–300 ms ease-out with no camera move. Under reduced motion, apply it instantly.
- Session-end and new-record reveal (the one authored moment): the only place where a longer sequence (≈600 ms to 1 s) and a camera move are justified. It must be skippable, and the result is also stated in text.
- One live canvas per screen. Pose thumbnails and history use pre-rendered stills of the same model.
- Figure shading: chalk-tinted (#eeebe5) lit band, shadow band well above the #110f0d ground, no rim light, glow, bloom or specular. Cobalt (#5eaceb) only as the load ramp.
- FOV: no sourced number was found. A narrow, near-orthographic FOV (roughly 20–35°) is a common choice for product shots because it minimises perspective distortion on a figure; this is unverified convention, so test it.

### Gaps
- Not covered in this pass (tool budget): Rauno Freiberg, Paco Coursey, Spline and Rive official guidance, Teenage Engineering, Nintendo (Mii, Ring Fit), Apple Fitness/Health 3D and the AirPods/iPhone configurators, Vercel/Linear globes, Active Theory case studies, Bruno Simon's own writing on restraint (only his performance lesson was found), and NN/g on 3D specifically.
- No sourced FOV or camera-framing numbers for product 3D.

### Sources
- Stripe, "To design and develop an interactive globe" (2020): https://stripe.com/blog/globe
- GitHub, "How we built the GitHub globe" (2020-12): https://blog.github.com/engineering/engineering-principles/how-we-built-the-github-globe/
- Apple HIG, Motion (change log to 2025-09-09): https://developer.apple.com/design/human-interface-guidelines/motion.md
- Apple HIG, Designing for visionOS: https://developer.apple.com/design/human-interface-guidelines/designing-for-visionos.md
- Apple WWDC23 session 10078 (motion comfort in spatial design; seen in search only, not fetched): https://developer.apple.com/videos/play/wwdc2023-10078
- Emil Kowalski, "Great animations": https://emilkowal.ski/ui/great-animations
- NN/g, "Animation duration": https://nngroup.com/articles/animation-duration
- Awwwards, Lusion case study (2019): https://awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html
- Codrops, Lusion profile (2026-04-13; seen in search only): https://tympanus.net/codrops/2026/04/13/lusion-where-digital-craft-meets-ambitious-experimentation/
- three.js manual, Rendering on demand: https://threejs.org/manual/en/rendering-on-demand
- React Three Fiber, Scaling performance: https://r3f.docs.pmnd.rs/advanced/scaling-performance
- three.js forum, "Why matcaps look so good" (2026-03): https://discourse.threejs.org/t/why-matcaps-look-so-good/90664
- three.js forum, HiDPI and fractional scaling: https://discourse.threejs.org/t/hidpi-fractional-scaling-performance-pitfalls-and-best-practices/87114
- Codrops, "Sixty Frames for the Record" (2026-08-22): https://tympanus.net/codrops/2026/08/22/sixty-frames-for-the-record-a-three-js-game-seven-fly-throughs-and-a-wall-of-crts/
- Three.js Journey, Performance tips (Bruno Simon): https://www.threejs-journey.com/lessons/performance-tips
- Utsubo, 100 three.js tips (2026): https://www.utsubo.com/blog/threejs-best-practices-100-tips
- Three.js From Zero, Stylized NPR: https://masterallarts.pages.dev/learn/threejs-from-zero/s4-09-stylized-npr/
- Maxon Redshift docs, Matcap: https://help.maxon.net/r3d/3dsmax/en-us/Content/html/Texture+Matcap.html
- Duolingo design guidelines, Illustration and Characters: https://design.duolingo.com/illustration ; https://design.duolingo.com/illustration/characters
- web.dev, Animation and motion (accessibility): https://web.dev/learn/accessibility/motion
- WebAIM, Carousels: https://webaim.org/techniques/carousels/
- W3C, Understanding SC 2.3.3: https://w3c.github.io/wcag/understanding/animation-from-interactions
- @react-three/a11y docs: https://docsearch.algolia.com/mcp/docs/repo/pmndrs/react-three-a11y
- Orrery ADR-025 (single-project example): https://chipi.github.io/orrery/docs/adr/ADR-025
- Webdesigner Depot, "The Rise of 3D Web Design": https://webdesignerdepot.com/the-rise-of-3d-web-design-innovation-or-just-another-flashy-distraction/
- High Conversion Web Design, 3D without slowing down: https://www.highconversionwebdesign.co.uk/how-to-leverage-3d-graphics-in-website-design-without-slowing-it-down/
- Wix Fresh, 3D website examples 2026: https://www.wixfresh.com/post/3d-websites
- DesignRush, 3D product configurators: https://www.designrush.com/agency/ecommerce/trends/3d-product-configurators
- Eleven Eleven Studio, 2025 trends: https://elevenelevenstud.io/2025/09/02/2025-web-design-trends-in-a-nutshell/
