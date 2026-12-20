# Technical integration of the Fit figure (three.js) into Peak (Tauri 2 + React 18 + Vite)

Scope: how to embed the existing sportz Fit figure (`sportz/public/fit.js`, `fit.glb`) in Peak so it looks calm and runs cheaply. Researched 2026-12-19. Local facts come from reading the code and from measurements I ran in a scratch folder (`/tmp/peak3d-measure`, esbuild minify + `gzip -9`, three 0.187.0). Those measurements are cited as "local measurement". Web facts carry links. Nothing in either repo was edited.

**Recommended approach in one paragraph.** Use plain three.js inside one React component (`Figure3D`), with `fit.js` brought into Peak's `src/` almost unchanged: imports from npm, the Draco CDN path removed, and the shader changes listed in Q3. Load that component lazily with `React.lazy`, and show the existing SVG `BodyMap` (or a baked poster) until it is ready. Render on demand only, never with `setAnimationLoop`. Allow at most one live canvas per screen. Every other figure (session detail, exercise detail, feed thumbnails) is an image rendered once by a shared offscreen renderer and cached. Muscle colours are computed in TypeScript by the same function the 2D map and legend use, then passed to the shader as one colour per muscle, so the shader no longer interprets a ramp. Drop the shadow map, the emissive heat boost and most of the rim light. The SVG `BodyMap` stays as the fallback whenever WebGL2 is missing, the context is lost, the user turns 3D off, or (by default) on Linux.

---

## Q1. Vanilla three.js in a React component vs react-three-fiber/drei

### Takeaway
Use vanilla three.js. `fit.js` is an imperative object API (`loadFit()` returns `{ figure, heat, pose, body, … }`), so in react-three-fiber it would sit inside a single `<primitive>` and gain nothing from the library. The React 18 line of r3f (v8) has had no release since February 2025, current r3f needs React 19, and r3f costs about 88 KB gzip more.

### Cited Findings
- r3f versions are tied to React versions: `@react-three/fiber@8` pairs with `react@18`, and `@react-three/fiber@9` pairs with `react@19`. — [r3f installation docs](https://r3f.docs.pmnd.rs/getting-started/installation)
- The newest r3f, 9.8.2 (2026-10-14), declares the peer dependency `react >=19 <19.4`. Installing it next to React 18 fails with ERESOLVE. — local measurement (`npm i` in scratch dir); [npm @react-three/fiber](https://www.npmjs.com/package/@react-three/fiber)
- The last v8 release (the React 18 line) is 8.18.0, published 2025-02-19, with peers `react >=18 <19`. The matching drei line is 9.122.0 (peers `react ^18`, `@react-three/fiber ^8`). drei's `latest` tag is 10.7.9. — local `npm view`; [npm @react-three/drei](https://www.npmjs.com/package/@react-three/drei)
- The v9 migration guide presents v9 as a React 19 compatibility release. Its code changes are mostly typing (`Props` → `CanvasProps`, automatic ThreeElements JSX typing). — [r3f v9 migration guide](https://r3f.docs.pmnd.rs/tutorials/v9-migration-guide)
- In r3f, `frameloop="demand"` "will render frames whenever it detects prop changes", and `invalidate()` "merely requests a new frame"; calling it several times does not render several times. drei controls invalidate automatically; without drei you wire the controls' `change` event to `invalidate`. — [r3f Scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance)
- Plain three.js gets the same result from the manual's render-on-demand pattern: render on the controls' `change` event and on resize, through a guarded `requestRenderIfNotRequested()`, so it never loops. — [three.js manual: Rendering on demand](https://threejs.org/manual/en/rendering-on-demand.html)
- Bundle cost, measured with react/react-dom external (Peak already ships them):

  | Entry | min | gzip |
  |---|---|---|
  | three + GLTFLoader + DRACOLoader + OrbitControls (namespace import, as fit.js does) | 653 KB | 164 KB |
  | three named imports + GLTFLoader, no Draco/OrbitControls | 626 KB | 158 KB |
  | r3f 8.18 + three + GLTFLoader + DRACOLoader | 941 KB | 252 KB |
  | r3f 8.18 + drei 9.122 (OrbitControls, useGLTF) + three | 975 KB | 262 KB |

  — local measurement (esbuild 0.x, three 0.187.0)
- drei's `useGLTF` points Draco at Google's CDN by default (`https://www.gstatic.com/draco/versioned/decoders/1.5.5/`) unless you call `useGLTF.setDecoderPath`. — local read of `node_modules/@react-three/drei/core/Gltf.js` line 8 (drei 9.122.0)

### Inferences
- Choosing r3f today means either staying on a React 18 line that has been frozen for 22 months, or upgrading Peak to React 19 first. Neither is justified for one figure.
- In vanilla three.js, "render on demand" is about 10 lines: one `requestRender()` that schedules a single `requestAnimationFrame`, called from `heat()`, selection, controls `change`, the ResizeObserver and the snap tween. That removes the main ergonomic argument for r3f's `frameloop="demand"`.
- Reuse: fit.js's `loadFit()`/`heat()`/`pose()`/`body()` and the `EXERCISES`/`lift()` code in fit.html can be copied in as TypeScript-adjacent JS (or `// @ts-check` JS) with three import changes. It needs `@types/three` for the React wrapper only.
- r3f becomes worth revisiting if Peak moves to React 19 and starts building many declarative 3D scenes (gym equipment, exercise playback across screens).

### Gaps
- I did not find an official maintenance statement for r3f v8 (whether it still gets security or three-compat fixes). "Frozen" is inferred from the release date only.

---

## Q2. Rendering cost on desktop webviews, on-demand rendering, canvases per screen, static images

### Takeaway
WebGL2 is available in all three Tauri webviews on current OS versions, but each has a failure mode: Linux WebKitGTK can silently fall back to software WebGL, Windows Chromium is removing its SwiftShader fallback, and old macOS lacks WebGL2. Render on demand, allow one live canvas per screen, and draw everything else as cached images from one shared renderer.

### Cited Findings
**WebGL availability and known issues**
- three.js `WebGLRenderer` throws "WebGL 1 is not supported since r163". WebGL2 is required. — local read of `three/src/renderers/WebGLRenderer.js` (r187)
- Safari 15 (Sept 2021) added WebGL2 and moved WebGL onto Metal. caniuse marks Safari 10.1–14.1 as "disabled by default". — [WebKit: New features in Safari 15](https://webkit.org/blog/11989/new-webkit-features-in-safari-15/); [caniuse webgl2](https://caniuse.com/webgl2)
- Tauri 2 apps support macOS 10.13+ by default (`bundle > macOS > minimumSystemVersion`). Peak's `tauri.conf.json` does not set this value. — [Tauri macOS bundle docs](https://v2.tauri.app/distribute/macos-application-bundle/); local read of `src-tauri/tauri.conf.json`
- On macOS 13–15, WKWebView caps `requestAnimationFrame` at 60 fps whatever the display refresh rate. Tauri issue #13978 was closed as not planned. A community plugin says Apple removed the cap in macOS 26. (Secondary source; the plugin README.) — [tauri-plugin-macos-fps README](https://docs.rs/crate/tauri-plugin-macos-fps/0.1.0/source/README.md)
- One report (Oct 2025): a Babylon.js scene was smooth in Safari and Chrome but jittery in a Tauri WKWebView at a reported 60 fps, on an M2 Pro. No cause or fix was found. — [Babylon forum, Oct 2025](https://forum.babylonjs.com/t/performance-between-safari-and-wkwebview-tauri/60811)
- Linux (WebKitGTK), Tauri docs last updated 2026-11-25:
  - Blank or white windows, mostly on NVIDIA. The fixes are `WEBKIT_DISABLE_DMABUF_RENDERER=1` (turns off the faster path) and, as a last resort, `WEBKIT_DISABLE_COMPOSITING_MODE=1`.
  - "WebGL2 context creation can succeed even when a software rasterizer backs it", which gives low frame rates with no error.
  - The renderer string is masked ("Apple GPU" on every Linux machine).
  - Tauri recommends a non-WebGL fallback on Linux and possibly a user setting.

  — [Tauri: Linux graphics issues](https://v2.tauri.app/develop/debug/linux-graphics/)
- Windows (WebView2 = Chromium): Chromium intends that "WebGL context creation will fail instead of falling back to SwiftShader". Edge's `EnableUnsafeSwiftShader` policy (Edge ≥139) is described as temporary. A Jan 2026 thread says that if WARP is unavailable, "there will be no software WebGL fallback". — [blink-dev: Intent to Remove SwiftShader Fallback](https://groups.google.com/a/chromium.org/g/blink-dev/c/yhFguWS_3pM); [Edge policy EnableUnsafeSwiftShader](https://learn.microsoft.com/en-ca/DeployEdge/microsoft-edge-policies/enableunsafeswiftshader)
- A blocklisted GPU driver can make `getContext('webgl')` return `null` in Chromium instead of falling back to software. (Older thread.) — [chromium-html5 group](https://groups.google.com/a/chromium.org/g/chromium-html5/c/ScLAs0ezxfc)

**Number of contexts**
- WebKit moved from a hard stop at 64 contexts to the cross-browser behaviour: about 16 concurrent active WebGL contexts, after which the oldest is lost with a console warning ("Too many active WebGL contexts. Oldest context will be lost"). Chromium reportedly allows 16 per domain on desktop and 8 on Android. — [WebKit bug 156689](https://bugs.webkit.org/show_bug.cgi?id=156689); [WebKit commit](https://webkit.googlesource.com/WebKit/+/70e10861eb2fbd9d0862fd8702874c25ae5d8bfd%5E%21); [Mozilla bug 1421481 (comment citing Chromium limits)](https://bugzilla.mozilla.org/show_bug.cgi?id=1421481). These figures are old (2016 era) and secondhand for Chromium.
- The sportz v3 prototypes already embed the figure as iframes of `fit.html?embed`. `home.html` has two on one page, and each runs `renderer.setAnimationLoop` continuously with a 2048² PCF soft shadow map. — local read of `sportz/public/app/v3/home.html` lines 1073, 1334; `fit.html` lines 82–93, 315

**Render-on-demand mechanics**
- OrbitControls dispatch `change` whenever the camera moves. With damping on, `controls.update()` has to keep running every frame until the motion settles, which is why the manual uses a guarded request function. — [three.js manual: Rendering on demand](https://threejs.org/manual/en/rendering-on-demand.html); [OrbitControls docs](https://threejs.org/docs/pages/OrbitControls.html)
- OrbitControls' `end` event fires on pointerup and ignores damping. Detecting "damping finished" needs a debounce on `change`. (Forum answer, not official.) — [three.js forum: OrbitControls on damping end](https://discourse.threejs.org/t/orbitcontrols-on-damping-end/21173)
- r3f's docs name the continuous 60 fps loop as "what generally drains batteries the most and makes fans spin up". — [r3f Scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance)

**Static images**
- OffscreenCanvas with a WebGL context works in Safari 17+ (iOS and macOS). Safari 16.4–16.6 shipped OffscreenCanvas with 2D only. Safari 17.1 on macOS Ventura reportedly had no WebGL in workers, and a WebKit maintainer called that intended, so detect support inside the worker. — [caniuse OffscreenCanvas webgl](https://caniuse.com/mdn-api_offscreencanvas_getcontext_webgl_context); [WebKit bug 253431](https://bugs.webkit.org/show_bug.cgi?id=253431); [WebKit bug 183720](https://bugs.webkit.org/show_bug.cgi?id=183720)
- three's GLTFLoader already avoids `createImageBitmap` on Safari < 17 and Firefox < 98, which shows the three.js team treats ImageBitmap on older WebKit as unreliable. — local read of `three/examples/jsm/loaders/GLTFLoader.js` line 2707 (r187)
- `preserveDrawingBuffer` defaults to `false` in WebGLRenderer. — local read of `WebGLRenderer.js` line 81

### Inferences
**Rules to adopt**
1. **Never `setAnimationLoop` for the body map.** Render only when one of these happens: a heat or colour change, a selection or hover change, a camera change (drag or snap tween), a resize, a context restore, or the first load. With damping off, a drag costs one render per pointer move and the figure goes idle at 0 fps afterwards. If damping stays, keep the guarded rAF loop alive only while `change` keeps firing.
2. **Drop the shadow map** (fit.html's 2048² PCFSoft shadow plus floor). On graphite ground the 16% shadow hardly shows, and it doubles the draw work. It is the biggest single saving.
3. **`renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`** (already in fit.html). Use `antialias: true` (12k triangles is cheap) and `powerPreference: 'low-power'` so dual-GPU Macs don't wake the discrete GPU. This is my inference; I could not find a source for its effect inside WKWebView.
4. **At most one live WebGL canvas per screen.** Peak's window is 460×920, a single column, so the Body screen's lead body map (and the Recovery map, a separate overlay) is the only live one. Every other figure is an `<img>`: SessionDetail, ExerciseDetail, feed cards and the v3-style "today's muscles" mini figures. This stays far below the ~16-context limit, and shaders and geometry exist once in memory.
5. **One shared offscreen renderer makes the images.** Pose, heat and camera are set, then `renderer.render()`, then the result is copied out in the same task (`ctx2d.drawImage(renderer.domElement, …)` or `canvas.toBlob`). That works without `preserveDrawingBuffer`. Cache by `hash(colours, view, size, dpr)`. Re-render only when that user's scores change. Prefer this to OffscreenCanvas in a worker: the worker route needs Safari 17+, behaves differently on Ventura, and needs a worker-safe copy of fit.js.
6. **Bake images at build time only for user-independent states:** the neutral figure front and back, used as the poster while the 3D chunk loads, plus any marketing or empty-state art. Anything showing a user's heat must be rendered at runtime, because it is personal data.
7. **Pause and free.** Stop rendering when the canvas is offscreen (IntersectionObserver) or the window is hidden (`visibilitychange`). On unmount call `renderer.dispose()` and `renderer.forceContextLoss()` so leaving the screen hands the context back.
8. **Linux:** Tauri itself says WebGL can silently run in software and the GPU can't be detected. Default Linux to the 2D SVG map (or poster images) and offer a "3D figure" setting, or time the first `render()` and fall back if it is slow. The second option is my inference with an untested threshold (for example, a first frame over 50 ms after warm-up).
9. **Windows:** `getContext('webgl2')` may simply return null on blocklisted GPUs now that SwiftShader is going, so the 2D fallback path must be real, not theoretical.
10. **macOS:** set `bundle.macOS.minimumSystemVersion` to at least `"12.0"` if 3D is a headline feature. My inference is that WKWebView follows the system Safari, WebGL2 arrived in Safari 15, and Safari 15 was offered to 10.15 and 11 but not to 10.13 or 10.14. Otherwise keep the 2D fallback for old Macs.

### Gaps
- I found no measured GPU or battery figures for an idle on-demand three.js canvas compared with a 60 fps loop inside WKWebView or WebView2. The claim that "continuous costs power" rests on the r3f docs' qualitative statement.
- I couldn't confirm which WebKit bug is the reported "skinned mesh + `powerPreference: 'high-performance'` → 20 fps" issue (search snippets mention one fixed in Aug 2024 but I did not fetch it). Treat it as unverified.
- Tauri issue #13978 (the 60 fps cap) is cited through a third-party README. I did not open the issue itself.
- I did not measure the per-frame fragment cost of the 29-capsule loop on real hardware.

---

## Q3. Recolouring the heat map to Peak's ramps (with the muscle mapping table)

### Takeaway
Leave the capsule geometry alone and change what the shader paints. Pass one final sRGB colour per muscle (computed in TypeScript by the same banded function the 2D map and legend use) plus a 0/1 coverage weight. Remove the emissive heat boost and the floor shadow. Make the body Overlay Graphite with tightly bounded toon shading, so token colours on screen match the legend. Of Peak's 39 sub-regions, 33 map directly to one of the figure's muscles or to a group capsule; two figure muscles (serratus, adductors) have no Peak data.

### Cited Findings
**Figure facts**
- The figure has 29 muscles, each a single capsule `[from, to, radius, facing, cut]` in bind space and mirrored by `abs(vRest.x)`: Chest 3, Shoulders 3, Arms 5, Core 4, Back 5, Legs 9. — local read of `sportz/public/fit.js` lines 19–61
- The shader is generated from `MUSCLES`. The capsule count and `heat[MUSCLE_NAMES.length]` are templated in, so adding or splitting a muscle is a data-only change. — `fit.js` lines 80–110, 124–133
- Current colouring:
  - `RAMP = ['#ffd84d', '#ff8a1f', '#ee2f2a']`, mixed over a white body by `smoothstep(0., .22, h)`.
  - Emissive boost `totalEmissiveRadiance += hot * h * .18` (a glow), plus a Fresnel rim `0.12 * pow(1 - N·V, 3)`.
  - `MeshToonMaterial({ color: '#ffffff', gradientMap: TONES })` with TONES `[0,0,0,20,90,160,220,255]`.
  - Lights: ambient `#dde5ff` at 1.57 and directional `#fff7d9` at 1.87.

  — `fit.js` lines 66–110, 132; `fit.html` lines 86–94
- `fit.glb` is one skinned mesh: 6,002 vertices, 12,000 triangles, attributes POSITION/NORMAL f32, JOINTS_0 u8, WEIGHTS_0 f32, 24 joints, no animations, `KHR_draco_mesh_compression` **required**. — local measurement (`gltf-transform inspect`)

**Peak facts**
- Peak's data taxonomy has 17 `MuscleGroup` values and 39 sub-regions (`MUSCLE_REGIONS`). Sub-regions are an attribution layer for exercise emphasis. Capability scores live at group level. — local read of `src/types.ts` line 52; `src/data/muscleRegions.ts`
- DESIGN.md:
  - Capability ramp `#21303c → #2a4b66 → #326893 → #4086bd → #5eaceb → #a5d7ff`, with bands under 20, 20–39, 40–54, 55–69, 70–84 and 85+.
  - Fatigue ramp `#282320 → #4e372a → #774c33 → #a6653e → #d77e49`.
  - Silhouette Overlay Graphite `#211f1c`; untested muscles Iron Ghost `#45423e` with the words "not tested"; selected muscle gets a Chalk outline.
  - "No Glow Rule"; "No Red Muscle Rule"; motion under 300 ms with `cubic-bezier(0.23, 1, 0.32, 1)`.

  — local read of `DESIGN.md`
- `src/theme.ts` still holds the old thermal `heat()` ramp (`#ff4d3d` … `#3f54a8`) and `untested: "#23262d"`. DESIGN.md says theme.ts "still carries" the old look until the screens are restyled. — local read of `src/theme.ts` lines 27–52; `DESIGN.md` Overview
- three's GLTFLoader supports `KHR_mesh_quantization`. — local read of GLTFLoader.js (r187)

**Mapping table: Peak region → Fit muscle**

Key: **1:1** = direct; **N→1** = several Peak regions share one figure capsule; **—** = no counterpart.

| Peak MuscleGroup | Peak region id(s) | Fit muscle (fit.js `MUSCLES`) | Kind | Note |
|---|---|---|---|---|
| chest | chest_upper | upperChest | 1:1 | clavicular head |
| chest | chest_mid | midChest | 1:1 | sternal |
| chest | chest_lower | lowerChest | 1:1 | |
| front_delt | front_delt | frontDelts | 1:1 | |
| side_delt | side_delt | sideDelts | 1:1 | better than the 2D SVG, which shares "delts" |
| rear_delt | rear_delt | rearDelts | 1:1 | |
| biceps | biceps_long_head, biceps_short_head, biceps_brachialis | biceps | N→1 | heads not separated on the figure |
| triceps | triceps_long | tricepsLong | 1:1 | |
| triceps | triceps_lateral | tricepsLateral | 1:1 | |
| triceps | triceps_medial | — | — | deep head; fold into the triceps group value on both capsules, never paint alone |
| forearms | forearms_flexors | forearmFlexors | 1:1 | palm side |
| forearms | forearms_extensors | forearmExtensors | 1:1 | |
| forearms | forearms_brachioradialis | forearmExtensors | N→1 | judgement call: closest facing capsule (radial or top side) |
| lat | lat_upper, lat_lower | lats | N→1 | could split into two capsules (data-only change) if region emphasis must show |
| trap | trap_upper | upperTraps | 1:1 | |
| trap | trap_mid | midTraps | 1:1 | |
| trap | trap_lower | lowerTraps | 1:1 | |
| lower_back | lower_back | lowerBack | 1:1 | |
| abs | abs_upper | upperAbs | 1:1 | |
| abs | abs_lower | lowerAbs | 1:1 | |
| abs | abs_deep | — | — | TVA is not visible; fold into the abs group value |
| obliques | obliques_external, obliques_internal | obliques | N→1 | |
| glutes | glutes_max_upper, glutes_max_lower | gluteMax | N→1 | |
| glutes | glutes_med_min | gluteMed | 1:1 | |
| quads | quads_rectus_femoris | rectusFemoris | 1:1 | |
| quads | quads_vastus_lateralis | outerQuad | 1:1 | |
| quads | quads_vastus_medialis | innerQuad | 1:1 | |
| hamstrings | hamstrings_lateral, hamstrings_medial | hamstrings | N→1 | |
| calves | calves_gastroc_medial, calves_gastroc_lateral, calves_soleus | calves | N→1 | |
| tibialis | tibialis | tibialis | 1:1 | |
| (none) | — | serratus | — | no Peak group; paint as plain body, **not** "untested" |
| (none) | — | adductors | — | no Peak group; plain body (or add an `adductors` group to Peak later) |

Group-level view (for capability, where scores exist only per group): each of the 17 groups lights every figure muscle listed against it above. For example, chest → upperChest, midChest, lowerChest; triceps → tricepsLong, tricepsLateral; forearms → forearmFlexors, forearmExtensors. This matches what the 2D `BodyMap` already does for chest, abs, lats and traps bands.

**Aggregation rule for N→1 rows:** for emphasis or attribution weights (`regionWeightsForExercise`, which are additive and sum back to the group), **sum** the regions. For fatigue, use **max** (the most-fatigued head decides). For capability, use the **group score**.

### Inferences
**Shader changes (all inside `heated()` in fit.js)**
1. **Colour comes from TypeScript, not the shader.** Replace `uniform vec3 ramp[3]` and the 3-stop mix with `uniform vec3 tint[29]` and keep `heat[29]` as a 0–1 coverage weight: 1 for any muscle with data or "untested", 0 for plain body.
   - In `heatAt()`, accumulate `sumW += w; col += w * tint[i]; h = max(h, w)` and output `col / max(sumW, 1e-4)`. This gives smooth seams where neighbouring capsules overlap, instead of the current `max()`, which only works for one hue.
   - TypeScript fills `tint` with `capabilityColor(score)` (banded, per DESIGN), `fatigueColor(level)` or Iron Ghost for untested. The 3D figure, the SVG map, the 6 px legend bar and the dot plot then all use one function. That is DESIGN's rule "use the same computed number for a metric everywhere".
   - Write colours with `THREE.Color.setStyle(hex)`, which converts sRGB to linear because ColorManagement is on by default, so the output pass returns the token hex.
2. **Coverage edge:** keep `smoothstep(.45, 1., d)` and `smoothstep(0., .22, h)`. They make the soft-edged "muscle under the skin" look, and that softness is not a glow.
3. **Remove the emissive heat term** `hot * h * .18`. It brightens hot muscles with added light, which is exactly what the No Glow Rule bans, and it shifts colours off-token.
4. **Rim:** drop it, or keep a neutral chalk rim at about 0.03–0.04 (down from 0.12) applied to the body only. On Overlay Graphite against Graphite Ground, the tonal step alone separates the silhouette. A strong white Fresnel on a dark ground reads as a halo.
5. **Body and lighting that keep token colours exact.** With physically based lights, the final pixel is `colour × irradiance`, so fit.html's lights (total intensity about 3.4) would wash `#21303c` toward grey. There are two ways to fix this.
   - (a) **Recommended:** make the shading self-contained, effectively an unlit toon. Use `MeshBasicMaterial`, or `MeshToonMaterial` with lights off and a fixed view-space key direction. Compute `tone = texture(TONES, N·L)` and output `mix(shadeColour, litColour, tone)` with `litColour = token` and `shadeColour = mix(token, ground #110f0d, ~0.35)`. The lit side then shows the exact legend colour, and the turn into shade is a bounded darkening that never lightens.
   - (b) Keep the scene lights and calibrate them (for example ambient about 0.6 and key about 0.5 in neutral white, both untinted) by reading back pixels until a camera-facing patch returns the token hex. Option (b) is more fragile, because every light change shifts colours.
   - Either way the base body is Overlay `#211f1c` (DESIGN's silhouette token) and the canvas clears to transparent over `#110f0d`.
   - The current TONES ramp `[0,0,0,20,90,160,220,255]` is too contrasty on dark colours. Flatten it to about `[150,170,195,215,235,250,255,255]` (my starting values, to tune by eye) so the shade side is still legible.
   - Use neutral light colours. The cool ambient `#dde5ff` and warm `#fff7d9` would tint the capability and fatigue ramps.
6. **Untested muscles:** tint Iron Ghost `#45423e` with weight 1. Against an Overlay body it reads as a lighter, neutral patch, distinct from capability-1 `#21303c` (cool and dark) and from plain body. The words "not tested" stay in the DOM legend and detail. Serratus and adductors (no Peak data) get weight 0, so they show as plain body. Optionally a fine hatch (`step(fract(dot(vRest,…)*k))`) would separate untested without relying on hue, but that adds visual noise and is not needed.
7. **Selection outline (Chalk), no post-processing:** add `uniform float sel` (muscle index, -1 for none). For the selected muscle's own weight `ws`, draw chalk where `abs(ws - 0.55) < fwidth(ws) * 1.2`, an iso-contour line. `fwidth` is core in WebGL2 GLSL ES 3.0. For "dim the rest" (BodyMap dims to 0.4 opacity), mix non-selected tints 60% toward the body colour.
8. **Fatigue mode:** the same shader with `fatigueColor`. Fresh fatigue-1 `#282320` is nearly the body colour, which matches DESIGN's "Fresh sits near ground".
9. **Low-capability muscles fade into the body.** capability-1 `#21303c` on body `#211f1c` differs mainly in hue. This is intended ("stronger approaches your ceiling"), but it means untested has to be the lighter neutral patch (point 6), or users will confuse "weak" with "no data". A designer should check this.
10. **Optional optimisation later, not needed for on-demand rendering:** the capsules are fixed in bind space, so per-vertex weights could be baked once on load (top-2 muscle index and weight as one vec4 attribute), cutting the 29-iteration fragment loop to two lookups.

### Gaps
- The colour correctness of option (a) versus (b) still needs a pixel readback test in WKWebView. I did not run the figure.
- Whether brachioradialis should map to the extensors or the flexors capsule, or get its own capsule, is an anatomy and placement call for whoever owns the capsules.
- Whether the capability ramp should be stepped (bands, as DESIGN lists) or continuous on the figure is a design decision. The plan above works for either, because TypeScript owns the colour.

---

## Q4. Interaction: picking, constrained orbit, front/back snap, keyboard, 2D fallback

### Takeaway
Pick by raycasting the mesh, then running the shader's own capsule-weight function in JavaScript at the hit point, so what you click is what is painted. Constrain the camera to yaw only with zoom and pan off. Snap front and back from Peak's existing Front/Back segmented control. Keep the DOM muscle list as the keyboard and screen-reader path. Use the SVG `BodyMap` whenever WebGL2 is unavailable or lost. Under reduced motion, show a still 3D render with instant snaps rather than switching to 2D.

### Cited Findings
- fit.html's controls today are `enablePan: false, enableDamping: true, minDistance 1.6, maxDistance 7, maxPolarAngle 1.62`. Zoom is on and the pitch is free. — local read of `fit.html` line 100
- OrbitControls fires `change` on camera transforms and `end` on interaction end. Its documented constraints include min/max polar and azimuth angles and `enableZoom` / `enablePan`. — [OrbitControls docs](https://threejs.org/docs/pages/OrbitControls.html)
- The v3 `me.html` prototype already uses a front and back camera snap: `FRONT = [0.7, 0.95, 3.3]`, `BACK = [-1, 0.95, -3.2]`, chosen per dimension on hover. — local read of `sportz/public/app/v3/me.html` lines 1177–1194
- DESIGN.md calls for a segmented control "only when there is a real choice (Front / Back)". It also says motion under 300 ms ease-out, everything interruptible, focus as a 2 px cobalt outline, hit areas ≥24 px, keyboard-first on desktop, and "a cut under reduced motion". — local read of `DESIGN.md`
- The existing 2D `BodyMap` takes `muscles`, `selected`, `onSelect`, `view`, `regionKey`, `regionScores` and `colorFor`. It is the natural fallback and shares the same props shape. — local read of `src/viz/BodyMap.tsx`
- Tauri recommends a non-WebGL fallback for WebGL paths on Linux. — [Tauri: Linux graphics issues](https://v2.tauri.app/develop/debug/linux-graphics/)

### Inferences
**Picking**
- Run `Raycaster.intersectObject(mesh)` on click, and on hover throttled to one per rAF. three's raycaster handles SkinnedMesh. In the map's rest pose, transform the hit point and the interpolated face normal back to bind space with `mesh.matrixWorld` inverse.
- Then evaluate the same function as `heatAt()`, ported to JavaScript with the same `caps` array (`|x|` mirror, segment distance / radius, facing smoothstep). Pick the muscle with the largest weight above about 0.3; otherwise report no muscle.
- This makes the picked muscle exactly match the painted one, which beats a "nearest capsule centre" heuristic: the biceps and triceps share a bone and are separated only by `facing`.
- Hover highlight means one re-render, not a loop.
- GPU ID-buffer picking is unnecessary for one 12k-triangle mesh.

**Orbit**
- Set `minPolarAngle = maxPolarAngle ≈ π/2 − 0.12` (a slight look-down at chest height) for yaw only.
- Turn off `enableZoom`, so wheel and trackpad scroll the page rather than zoom, and keep `enablePan` off.
- Turn off `enableDamping`. Damping needs a per-frame loop and adds motion DESIGN doesn't ask for.
- Azimuth can stay unlimited, since a body is meant to be turned round.

**Front/back snap**
- The segmented control (Front / Back) tweens the azimuth to 0 or π over about 240 ms with `cubic-bezier(0.23,1,0.32,1)` (rAF only during the tween).
- After a free drag ends, the segmented control shows whichever side is nearer. Don't auto-snap the camera on release, because that fights the user.
- Selecting a back-only muscle from the list (`view: "back"` in MUSCLE_REGIONS) snaps to Back, as the me.html prototype does on hover.

**Keyboard and accessibility**
- The canvas is decorative-plus-pointer. The accessible path is the DOM: the sorted muscle dot plot or list under the map (DESIGN already specifies one), with each row a button that sets `selected`.
- Wrap the canvas in a focusable `role="group"` with `aria-label="Body map, front view"`. ← and → rotate 45°, F and B (or the segmented control) snap. Announce the selection in an `aria-live="polite"` region ("Lats, 62 of 100, of your ceiling").
- Don't use OrbitControls' `listenToKeyEvents`: it maps the arrows to panning.

**2D fallback rules (all use the existing `BodyMap` SVG)**
1. `canvas.getContext('webgl2')` returns null (Windows blocklist, macOS < 12 with no WebGL2) → 2D.
2. `webglcontextlost` → show 2D at once. On `webglcontextrestored`, rebuild and go back to 3D.
3. Linux → 2D by default with a "3D figure" setting, or 3D gated by a first-frame timing check.
4. A user setting to turn 3D off, for people who just prefer the flat map.
5. Lazy chunk still loading or failed → poster image (or 2D).

**Reduced motion (`prefers-reduced-motion: reduce`)**
- Keep 3D but make it still: snaps become cuts (one render), there is no tween, and dragging still works because it is direct manipulation, not animation.
- The brief suggested switching to 2D under reduced motion. I chose not to, because a static 3D render has no motion. Switch if the product owner prefers.

### Gaps
- I didn't verify whether three r187's `Raycaster` returns `intersection.barycoord`, which would make interpolating the hit normal easier. Interpolating `face.a/b/c` attributes by hand works either way.
- I did not measure raycast cost on the 12k-triangle skinned mesh in WKWebView. For one mesh I expect well under a frame, but that is unmeasured.

---

## Q5. Loading: bundling three and the .glb locally, Draco/meshopt, lazy loading, poster first, sizes

### Takeaway
Install `three@0.187.0` from npm and lazy-load the figure as its own Vite chunk: about 158–164 KB gzip, roughly doubling Peak's current 174 KB main chunk, which is why it must be lazy. Import `fit.glb` with `?url`. Either ship the Draco decoder locally or, more simply, re-export the GLB uncompressed (344 KB from disk), which drops the wasm decoder and its Blob worker. Don't use gltf-transform's default meshopt pass: it quantizes positions, which breaks fit.js's bind-space capsules, and in my run it pruned the skin.

### Cited Findings
- three r187 was released 2026-10-30 (r186 24 Sep, r185 1 Jul, r184 16 Apr). The release notes I read show no WebGLRenderer deprecation and no switch of the default renderer to WebGPU. — [three.js releases](https://github.com/mrdoob/three.js/releases) (only the first ~100k characters of the page were read)
- Forum and blog reports (2025–26) say WebGPURenderer can be slower than WebGLRenderer on CPU and first frame for many-mesh scenes, as of r183. — [three.js forum](https://discourse.threejs.org/t/webgpurenderer-forcewebgl-true-vs-webglrenderer/87805/2) (secondary, from search summary)
- three's package `exports` include `"./addons/*"` (mapping to examples/jsm), so fit.js's `import … from 'three/addons/loaders/GLTFLoader.js'` resolves unchanged from npm. — local read of `three/package.json` (0.187.0)
- Vite's `KNOWN_ASSET_TYPES` doesn't include `glb` or `gltf`. A `.glb` therefore needs `import url from './fit.glb?url'`, `assetsInclude: ['**/*.glb']`, or placement in `public/`. — local read of Peak's `node_modules/vite/dist/node/constants.js` lines 87–126 (Vite 6)
- fit.js loads Draco from `https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/draco/gltf/`, and fit.html's import map loads three 0.170.0 from jsDelivr. A desktop app must not do either, since it would fail offline. — local read of `fit.js` line 114, `fit.html` lines 59–64
- DRACOLoader builds its worker from a Blob URL (`URL.createObjectURL(new Blob([body]))` → `new Worker(...)`), uses WebAssembly when available, and says "WebAssembly is required when using a custom decoder path". — local read of `three/examples/jsm/loaders/DRACOLoader.js` lines 388–444
- Peak's `tauri.conf.json` has `"csp": null` today. — local read
- Decoder file sizes in three 0.187.0, as raw / gzip:
  - `draco_decoder.wasm`: 192 KB / 63 KB
  - `draco_wasm_wrapper.js`: 58 KB / 12 KB
  - `draco_decoder.js` (asm.js fallback): 512 KB / 107 KB
  - `meshopt_decoder.module.js`: 29 KB / 8 KB

  — local measurement
- `fit.glb` variants, as raw / gzip:
  - As shipped (Draco): 72 KB / 66 KB
  - Draco removed, uncompressed: 344 KB / 237 KB
  - `gltf-transform meshopt` default: 82 KB / 64 KB. This adds `EXT_meshopt_compression` and `KHR_mesh_quantization` as **required**, and the CLI logged "prune: Removed … Skin (1), Accessor (3)".

  — local measurement (gltf-transform CLI, current npm)
- r187's GLTFLoader lists `KHR_meshopt_compression` (the KHR version) among supported extensions. — local read of GLTFLoader.js line 99
- Peak's current production main chunk is 596 KB min / 174 KB gzip. — local measurement of `dist/assets/index-BdmlpX0_.js`
- Peak's Vite build target is `safari13` (or `chrome105` on Windows). — local read of `vite.config.ts`

### Inferences
**Packaging**
1. `npm i three@0.187.0` and `npm i -D @types/three`. Pin the version, since three makes breaking changes between r-releases.
2. Copy `fit.js` into `src/viz/fit/` with only these edits:
   - the Draco path (or no Draco at all)
   - the GLB URL: `import fitUrl from './fit.glb?url'` instead of `new URL('fit.glb', import.meta.url)`
   - the shader colour changes from Q3

   Keep sportz as the authoring source (Blender `fit_kit.py`). Copy the GLB as a build artifact and note its source commit.

**Compression choice**
- (a) **Recommended:** re-export `fit.glb` without Draco, either by changing `blender/fit_kit.py`'s export flag or with a gltf-transform pass that drops `KHR_draco_mesh_compression`. That gives 344 KB read from local disk, no wasm, no Blob worker, no decode wait and no CSP exceptions.
- (b) Keep Draco and copy `three/examples/jsm/libs/draco/gltf/{draco_decoder.wasm,draco_wasm_wrapper.js}` into `public/draco/` with `setDecoderPath('/draco/')`. That adds about 250 KB raw. If a CSP is later turned on, it then needs `worker-src blob:` and `script-src 'wasm-unsafe-eval'`. This follows from DRACOLoader's Blob worker plus WebAssembly; I did not test it against Tauri's CSP injection.
- Bytes are a wash between the two (about 340 KB versus 320 KB raw), so pick the simpler runtime.
- (c) **Avoid** the default meshopt pass:
  - `KHR_mesh_quantization` moves positions into a quantized space with a dequantizing node transform. fit.js assumes the geometry's `position` is in bind space with x=0 on the midline (`abs(vRest.x)` mirror) and computes its scale `m` from the bounding box, so quantization would misplace every capsule.
  - The skin was pruned in my run.
  - If you do want meshopt, run it without quantization and check that the skin survives.

**Lazy chunk and poster first**
- `const Figure3D = React.lazy(() => import('./viz/Figure3D'))` inside `<Suspense fallback={<Poster/>}>`. Vite will split three (about 158–164 KB gzip, 626–653 KB min) into its own chunk. Start the import early (on app idle, or on hovering the Body tab) so it is usually ready before the user arrives.
- The poster is a build-time PNG or WebP of the neutral figure (front and back) at the same size and framing as the canvas. Swap to the canvas on its first render, with no fade (DESIGN: near-zero motion). The same `<img>` slot serves the runtime-rendered personal thumbnails from Q2.
- In a desktop app loaded from disk, parsing and compiling about 650 KB of JS and compiling the shader program matter more than download. Warm the shader with `renderer.compile(scene, camera)` during idle after the chunk loads.

**Build target**
- `safari13` down-levels three's modern syntax through esbuild. That is harmless, but WebGL2 needs Safari 15 anyway, so the 3D path is effectively Safari 15+ / macOS 10.15+ with updated Safari. Older systems go to the 2D fallback.

### Gaps
- I did not measure Vite's actual chunk for three inside Peak's build; the numbers above are from esbuild with equivalent imports. Vite/Rollup tree-shaking could differ by a few KB.
- I did not measure shader compile or first-frame time in WKWebView or WebView2.
- I didn't verify whether Tauri 2's CSP handling adds nonces or hashes that would interfere with DRACOLoader's Blob worker. It is untested because Peak has CSP off.
- I didn't investigate why gltf-transform's meshopt command pruned the Skin. It may be a CLI default or something in this file.

---

### Source list
- r3f Scaling performance — https://r3f.docs.pmnd.rs/advanced/scaling-performance
- r3f installation (version pairing) — https://r3f.docs.pmnd.rs/getting-started/installation
- r3f v9 migration guide — https://r3f.docs.pmnd.rs/tutorials/v9-migration-guide
- npm @react-three/fiber — https://www.npmjs.com/package/@react-three/fiber
- npm @react-three/drei — https://www.npmjs.com/package/@react-three/drei
- three.js releases — https://github.com/mrdoob/three.js/releases
- three.js manual, Rendering on demand — https://threejs.org/manual/en/rendering-on-demand.html
- three.js OrbitControls docs — https://threejs.org/docs/pages/OrbitControls.html
- three.js forum, OrbitControls on damping end — https://discourse.threejs.org/t/orbitcontrols-on-damping-end/21173
- three.js forum, WebGPURenderer vs WebGLRenderer — https://discourse.threejs.org/t/webgpurenderer-forcewebgl-true-vs-webglrenderer/87805/2
- Tauri, Linux graphics issues (updated 2026-11-25) — https://v2.tauri.app/develop/debug/linux-graphics/
- Tauri, macOS application bundle — https://v2.tauri.app/distribute/macos-application-bundle/
- tauri-plugin-macos-fps README (60 fps cap, issue #13978) — https://docs.rs/crate/tauri-plugin-macos-fps/0.1.0/source/README.md
- Babylon forum, Safari vs WKWebView in Tauri (Oct 2025) — https://forum.babylonjs.com/t/performance-between-safari-and-wkwebview-tauri/60811
- WebKit, New features in Safari 15 — https://webkit.org/blog/11989/new-webkit-features-in-safari-15/
- caniuse WebGL2 — https://caniuse.com/webgl2
- caniuse OffscreenCanvas getContext webgl — https://caniuse.com/mdn-api_offscreencanvas_getcontext_webgl_context
- WebKit bug 253431 (OffscreenCanvas 2D-only in 16.4) — https://bugs.webkit.org/show_bug.cgi?id=253431
- WebKit bug 183720 (WebGL in workers, Ventura) — https://bugs.webkit.org/show_bug.cgi?id=183720
- WebKit bug 156689 and commit (context limit 16, oldest lost) — https://bugs.webkit.org/show_bug.cgi?id=156689 ; https://webkit.googlesource.com/WebKit/+/70e10861eb2fbd9d0862fd8702874c25ae5d8bfd%5E%21
- Mozilla bug 1421481 (cites Chromium per-domain limits) — https://bugzilla.mozilla.org/show_bug.cgi?id=1421481
- blink-dev, Intent to Remove SwiftShader fallback — https://groups.google.com/a/chromium.org/g/blink-dev/c/yhFguWS_3pM
- Microsoft Edge policy EnableUnsafeSwiftShader — https://learn.microsoft.com/en-ca/DeployEdge/microsoft-edge-policies/enableunsafeswiftshader
- chromium-html5, getContext null on blocklisted driver — https://groups.google.com/a/chromium.org/g/chromium-html5/c/ScLAs0ezxfc
- Local code read: `sportz/public/fit.js`, `fit.html`, `fit.glb`, `README.md` (Fit figure section), `public/app/v3/{home,me,train}.html`; Peak `package.json`, `vite.config.ts`, `src-tauri/tauri.conf.json`, `src/viz/BodyMap.tsx`, `src/data/muscleMap.ts`, `src/data/muscleRegions.ts`, `src/types.ts`, `src/theme.ts`, `DESIGN.md`
- Local measurements (2026-12-19, `/tmp/peak3d-measure`): esbuild bundle sizes; three 0.187.0 decoder file sizes; gltf-transform inspect and convert of fit.glb; npm registry peer dependencies and dates; Peak `dist/` main chunk size
