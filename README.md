# Peak

**Peak** is an athletic progress tracker built as a [Tauri 2](https://tauri.app) app that targets
**desktop (macOS / Windows / Linux) and mobile (iOS / Android)** from one React + TypeScript codebase.

It began as an implementation of the `Peak.dc.html` prototype exported from
[Claude Design](https://claude.ai/design) — a dark "performance-tech" look with lime/mint accents on
near-black, Space Grotesk + JetBrains Mono type, and a muscle heat map as the centerpiece. That look is being
retired: the current visual system is [`DESIGN.md`](DESIGN.md) (flat dark teal, coral, colour-coded ranks), and every screen runs live at `/views.html` (`npm run dev`). `npm run page` builds that page into one offline HTML file (`dist/page/views.html`), which is what the Wolu Page "Peak: every view" holds.

> Unlike the other entries in this repo (which are `kind: node-service` marketplace bundles), Peak is a
> standalone, original Tauri application — there is no upstream to vendor.

## Features

Four tabs:

- **Home**: your streak of weeks, this week's days, and the people you follow (your own workouts until
  accounts exist).
- **Today**: two tiles, always in sight. **Train** has the week by day, the next session with its Start, your goal and your
  last workouts; neither a plan nor a goal is needed to log. **Food** has what you ate against your targets, meal by meal.
- **Coach**: a chat built on rules and your own numbers. A message can hold live components as well as words: a day's sessions, a day's food, goals, test scores and the plan's last five weeks (`src/screens/coachParts.tsx`). Logged in to Wolu, and once you say yes, a model answers from your log (`src/screens/coachModel.ts`); otherwise the rules do, for the questions they know (`src/screens/coachReplies.ts`).
- **You**: your rank, six stats on a spider graph, recovery, your weight and body fat with your goals for them, everything
  you've logged, your measurements, and settings.

### Logging

- **Live workout**: a card for each exercise, with the muscles it works. Sets with weight, reps, time, distance and, if you
  turn it on, RPE; warm-ups, drop sets and sets to failure; supersets, notes, swap and reorder; last time's numbers greyed
  in, so one tap repeats them; a rest timer, a timer for holds and cardio, and the plates for each side. Records are worked
  out when you finish. Leave the page and it keeps going; it survives a reload.
- **Runs and walks**: recorded with the phone's GPS, screen on or off; see [Running](#running).
- **Exercises**: 184 built in and your own, searchable by muscle and equipment. Each has a page with charts, records
  and every past workout.
- **Routines** in folders, started, edited, copied, or saved from a workout you've done.
- **History**: every workout can be edited, repeated or deleted, and a past one can be logged. By week, and on a
  calendar.
- **Muscles worked**: the sets and weight each muscle got in a workout, a week or a month, on a body you can tap, with the
  exercises they came from and the weeks before.
- **Your data**: import Hevy's CSV of workouts or measurements (running it twice adds nothing twice), export to the same
  format, and back up and restore everything. Kilograms or pounds.

### Running

- **Record a run**: distance, time and pace on a map that follows you, a target to run to, pause by hand or when you stop,
  a lock against rain and pockets, and each kilometre or mile said aloud. It keeps going with the screen off, and picks
  up again if the phone closes Peak.
- **Afterwards**: the route on a street map, pace and elevation charts, splits, climb, and your best time from 400 m to a
  marathon inside any run. **Running**, on You, has every route on one map and your bests.
- **Replay**: a camera flies along behind you while the route draws itself, with your distance, pace and time as you went.
  Drag the ruler under it to look anywhere. Runs in the US can be seen from above, on
  [USGS](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer) photos: free, with no key.
- **GPX** in and out, one run or many at once, so runs can come from Strava, Garmin and the rest. A GPX file with no
  times in it is a plan, not a run, and is left out.
- Free to run: the GPS is the phone's, and streets come from [OpenFreeMap](https://openfreemap.org) with no key or account.

### Food

- **Log a food in one tap**: each meal lists what you usually have, as you last had it, and the whole meal can be repeated.
  5,000 foods are built in, with cups, slices, grams and ounces. Add your own, or look a packaged one up by name or barcode.
- **From a photo**: a model says what's on the plate and about how much. Change or take off what's wrong, then add it.
  Use the camera in Add food, or send the photo to the coach, where you can also just say what you ate.
  Needs a Wolu login.
- **Targets** for calories, protein, carbs and fat from your body, how active you are and your weight goal. After a week they're
  corrected by your own log. Or set your own, track protein alone, or have none.
- **Averages and vitamins**: an average day over a week or a month, 21 vitamins and minerals against what you need, sodium and
  saturated fat.
- **The numbers** come from the USDA, the National Academies and Open Food Facts: [`docs/FOOD.md`](docs/FOOD.md).

### Ranks

- **36 lifts have a rank from E to S**, against people who train, of your sex, height and age. Each has a table of what every
  rank takes at any height and age, and links to the studies behind it.
- **Your muscles and your Strength stat** follow from those lifts, and a workout shows the ranks it earned.
- **Your weight and body fat are goals, never a rank.** You see what's healthy for you with the muscle you have, how long a
  healthy pace takes, and a date once your own weigh-ins give one.
- **The numbers** come from dozens of lab studies, 90,000 CrossFit athletes, 347,543 powerlifters and US body scans:
  [`docs/STANDARDS.md`](docs/STANDARDS.md).

## Data — stored on device

Nothing is hard-coded into the screens and nothing you log leaves the device, unless you turn on Wolu for the coach and food photos (below). Drawing streets asks OpenFreeMap for the
map around a run, so it sees the area but not the route. A replay asks for the map all along the route, and for USGS photos if you choose
them, so those services could tell roughly where it went. Settings turns all of that off.
Searching packaged foods sends what you typed to Open Food Facts, and only when you press it. The routes of recorded runs are kept
apart from the rest (`src/data/runs.ts`), and a backup holds both. Everything else lives in a single JSON document
persisted **on-device**:

- **Native (desktop / iOS / Android)** → the official [`tauri-plugin-store`](https://tauri.app), which
  writes the document into the per-platform app-data directory (registered in `src-tauri/src/lib.rs`,
  permitted via `src-tauri/capabilities/default.json`).
- **Web (`npm run dev`)** → `localStorage`, which is still on-device for the webview.

The backend is chosen at runtime (`src/storage.ts`). A workout or a run in progress has a key of its own, so ticking a set
never rewrites the whole log. Everything is stored in kilograms, metres and seconds, and converted at the edge of the
screen (`src/units.ts`). The types are in `src/types.ts`, what a new user starts with in `src/defaults.ts`.

**Adding a field:** give it a default in `emptyPeakData()`. Don't raise `DATA_VERSION`: a log older than it is reset.

## Stack

| Layer | Tech |
|-------|------|
| Shell | Tauri 2 (Rust), desktop + mobile (`mobile_entry_point` in `src-tauri/src/lib.rs`) |
| Frontend | React 18 + TypeScript + Vite |
| State | A small React context store (`src/store.tsx`), hydrated from device storage |
| Persistence | `tauri-plugin-store` (native) / `localStorage` (web) via `src/storage.ts` |
| Visualizations | Hand-built React/SVG: charts, body map, radar (`src/viz/`); `three` for the figure that shows a lift (`src/viz/fit/`) |

The UI is responsive: on a wide desktop window it floats inside an iPhone device frame (matching the prototype);
on a narrow / mobile viewport the frame drops away and the app fills the screen edge-to-edge (see `src/styles.css`).

## Develop

```bash
cd apps/peak
npm install

# Web only (fast iteration), opens http://localhost:1430
npm run dev

# Desktop app (Tauri dev window)
npm run tauri:dev

# Production build (frontend typecheck + bundle, then native build)
npm run build         # frontend only (tsc --noEmit && vite build)
npm run tauri:build   # full desktop bundle (.app/.dmg, .msi, .deb/.AppImage)

npm test              # the engine, the importer and the stored data (bun)
```

### Mobile

Tauri 2 generates the native iOS/Android projects on demand into `src-tauri/gen/` (git-ignored). Icons for both
platforms are already generated under `src-tauri/icons/{ios,android}`. Settings for the iPhone app are in
`src-tauri/Info.ios.plist`, so they survive generating the project again.

```bash
# iOS (requires Xcode)
brew install xcodegen
rustup target add aarch64-apple-ios aarch64-apple-ios-sim && rustup component add llvm-tools
npm run ios:init      # scaffolds src-tauri/gen/apple
npm run ios:dev       # build + run on a simulator/device

# Android (requires Android SDK + NDK)
npm run android:init
npm run android:dev
```

Recording a run is a small Swift plugin, `src-tauri/plugins/run-recorder`: it writes each GPS reading to a file on the
phone, and the app asks for what it hasn't seen (`src/gps.ts`). `Meter.swift` measures distance the same way as
`trackOf` in `src/engine/run.ts`, so change the two together. In a browser the page records instead, but only while it's
open. The Mac app has no recorder and Android's isn't written.

## Log in with Wolu

Settings has it on iPhone, Mac and Windows; a browser and Android don't, and Linux would forget it on quitting (`keyring` has no
store turned on there). Peak works the same without it, and logging in uploads nothing. The coach and food photos are separate: "Use Wolu" turns them on and Settings turns them off. A photo of food from Add food is sent alone, without your log; one sent to the coach goes with the question, like any other. Each question then sends the chat, what you attach (with the two questions after it too) and a summary of your log (no name, notes or routes) through Wolu to Qwen4 on your own computer when one is on and shares it (Wolu Inference, free), or else to Anthropic's Claude on your Wolu plan. If your computer fails before it says anything, Claude answers instead. Settings → Model picks one model from Wolu's catalog or your computers instead (`src/screens/coachModels.ts`, `src/components/ModelSheet.tsx`); that one is asked alone, with nothing to fall back on. The makers' marks in `src/assets/makers` are copies of Wolu's. The chat is kept on the device with your log, pictures only by name. When a question comes to 150,000 tokens with everything sent along, the same model first turns the older part of the chat into notes, which go in its place from then on; the chat on screen stays whole (`src/screens/coachMemory.ts`). A model that holds less, your own Qwen4 included, gets notes sooner. Wolu keeps none of the text. The screen is Wolu's own, with two ways in besides a password: Wolu's website in the browser, and a QR code for a phone that's signed in
(`src/components/WoluLogin.tsx`), and the tokens stay in the keychain (`src-tauri/plugins/wolu-account`).

Builds use `https://wolu.ai`. For a local Wolu, pass the address to cargo (Xcode drops a shell variable):

```bash
npm run tauri dev -- -- --config 'env.PEAK_WOLU="http://localhost:9000"'
```

## Chat actions server

`server/` is what Wolu calls when a chat reads or changes Peak data in the person's account. It's built as any outside
developer would build it, on `@unifiedai/sdk/server` alone: a plain fetch handler with no database and none of the app's
code. It only reads (with the two-minute token in each request) and answers with the writes for Wolu to make. Until Peak
has copied its data to the account (`state/sync`), every action refuses. The actions are in `server/actions.ts`.

The SDK's server entry isn't published yet, so link a built checkout of `uni-sdk` once:

```bash
(cd path/to/uni-sdk && bun install && bun run build && bun link)
cd server && bun install

bun test                                                  # signed requests against a stand-in for Wolu
WOLU_API_URL=http://localhost:9000 bun index.ts           # serves on :3000, or PORT
```

Deployed, it needs:

- A public `https` address (Bun, or a Cloudflare Worker with `server/index.ts` as its entry). No secrets and no storage.
- `WOLU_API_URL` set to the API that signs its requests, if that isn't the SDK's default. A Worker needs
  `nodejs_compat` to see it.
- Peak's row in `registered_apps` to name it. The id `peak` is Wolu's, so `registerApp` refuses it:
  `ENDPOINT_URL=https://... bun server/register.ts` writes `server/registry-row.json`, and its `endpoint_url` and
  `actions` go on the row together. Run it again when an action's declaration changes.

A repeated request is only remembered by the instance that saw it. That costs nothing here, since the server writes
nothing.

## Layout

```
apps/peak/
├── index.html                 # the app; views.html is the gallery of every screen, mocks.html the older sketches
├── package.json               # scripts + deps
├── vite.config.ts             # Tauri-aware Vite config (port 1430, mobile host)
├── server/                    # the chat actions server, deployed on its own (above)
├── src/
│   ├── main.tsx               # React root
│   ├── App.tsx                # device frame, tabs, and the pages and sheets over them
│   ├── store.tsx              # React-context store (holds all data, hydrates + persists)
│   ├── storage.ts             # on-device persistence (tauri-plugin-store / localStorage)
│   ├── types.ts, defaults.ts  # the stored document, and what a new user starts with
│   ├── units.ts               # kg/lb, km/mi, durations
│   ├── theme.ts, styles.css   # colour and type tokens; frame, responsive rules, keyframes
│   ├── screens/               # Home, Today (Train, Food), Coach, You, Onboarding
│   ├── components/            # pages and sheets; workout/ is the exercise card shared by live, past and routine
│   ├── engine/                # everything worked out from the log: records, history, volume, ranks, plans, food
│   ├── data/                  # exercises, muscles, benchmarks, foods, Hevy's CSV in and out, migrations
│   ├── viz/                   # Trend chart, Radar, body map, the wheel, the lift figure (fit/)
│   ├── views/                 # /views.html: every screen and state, with sample data
│   └── utils/, constants/, fonts/, mocks/
└── src-tauri/                 # Rust shell (plugins: store for the data, opener for links, run-recorder for GPS, wolu-account for sign-in), capabilities, icons
```

## Design provenance

The visual spec comes from the Claude Design handoff bundle (`Peak.dc.html`). The prototype's intent — captured
in its chat transcript — was a goal-centric athletic tracker with an obvious-milestone model and a muscle heat
map as the hero. This implementation recreates that output in React/Tauri rather than copying the prototype's
internal templating.
