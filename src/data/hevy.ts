// Peak — Hevy's CSV files, in and out: one row per set, in the columns Hevy writes, or one row per
// day of body measurements. Reading says what would be added, so it can be shown first. PURE.

import type { CardioActivity, Equipment, ExerciseDef, LogKind, MeasureId, Measurement, PeakData, Session, SetKind, SetRecord, UnitSystem } from "../types";
import { EXERCISES, EXERCISE_BY_ID } from "./exercises";
import { PATTERN_OF, equipmentLabel, logKindOf, normalizeSearchText, worked } from "./exerciseCatalog";
import { MOVEMENTS } from "./movements";
import { buildOn, withBody } from "./migration";
import { numOf, tidySupersets, toCardio, toRecords, type LogSetInput } from "../engine/workoutDraft";
import { ACTIVITIES, activityOf, startOf } from "../engine/sessionDetail";
import { inToCm, kgToDisplay, kmToDisplay, lbToKg, miToKm } from "../units";
import { localDayKey } from "../utils/date";
import { uid } from "../utils/id";

// ── The file ─────────────────────────────────────────────────────────────────
/** Rows of cells. A quoted cell can hold commas, line breaks and doubled quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const endRow = () => { rows.push([...row, cell]); row = []; cell = ""; };
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += c; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") endRow();
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) endRow();
  return rows.filter((r) => r.some((x) => x.trim()));
}

type Row = Record<string, string | undefined>;
function table(text: string): { columns: string[]; rows: Row[] } {
  const [head = [], ...rows] = parseCsv(text);
  const columns = head.map((h) => h.trim().toLowerCase());
  return { columns, rows: rows.map((r) => Object.fromEntries(columns.map((c, i) => [c, r[i]?.trim()]))) };
}

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
/** "28 Oct 2026, 07:10", "Oct 28, 2026, 7:10 AM" or an ISO date. Hevy names no time zone, so it's this device's. */
export function readDate(text = ""): Date | null {
  const t = text.replace(/[\s,]+/g, " ").trim();
  if (/^\d{4}-\d\d-\d\d/.test(t)) {
    const at = new Date(t.replace(" ", "T") + (t.includes(":") ? "" : "T12:00"));
    return isNaN(+at) ? null : at;
  }
  const m = t.match(/^(?:(\d{1,2}) ([a-z]{3})[a-z]*|([a-z]{3})[a-z]* (\d{1,2})) (\d{4})(?: (\d{1,2}):(\d\d)(?::\d\d)?(?: ([ap])m)?)?$/i);
  const month = MONTHS.findIndex((x) => x.toLowerCase() === (m?.[2] ?? m?.[3])?.toLowerCase());
  if (!m || month < 0) return null;
  const hour = m[8] ? (Number(m[6]) % 12) + (m[8].toLowerCase() === "p" ? 12 : 0) : Number(m[6] ?? 12);
  return new Date(Number(m[5]), month, Number(m[1] ?? m[4]), hour, Number(m[7] ?? 0));
}

// ── Exercise names ───────────────────────────────────────────────────────────
/** The words of a name in any order: "Bench Press (Barbell)" is "Barbell Bench Press". */
const words = (name: string): string =>
  [...new Set(normalizeSearchText(name).replace(/\b(push|pull|sit|chin|step|kick)(up|down|back)\b/g, "$1 $2").replace("skullcrusher", "skull crusher").split(" "))].sort().join(" ");

// Hevy's name for something Peak calls otherwise. Only the same lift: a near one would mix two lifts' records.
const SAME: Record<string, string> = {
  "Ab Wheel": "ab-wheel-rollout", "Cable Core Palloff Press": "pallof-press", "Cable Twist (Up to down)": "cable-woodchop", "Knee Raise Parallel Bars": "captains-chair-knee-raise",
  "Lateral Band Walks": "banded-lateral-walk", "EZ Bar Biceps Curl": "ez-bar-curl", "Rope Cable Curl": "cable-hammer-curl", "Seated Incline Curl (Dumbbell)": "incline-dumbbell-curl",
  "Seated Palms Up Wrist Curl": "wrist-curl", "Behind the Back Bicep Wrist Curl (Barbell)": "behind-the-back-wrist-curl", "Calf Press (Machine)": "leg-press-calf-raise",
  "Single Leg Standing Calf Raise": "single-leg-calf-raise", "Single Leg Standing Calf Raise (Dumbbell)": "single-leg-calf-raise", "Butterfly (Pec Deck)": "pec-deck", "Chest Fly (Machine)": "pec-deck",
  "Cable Fly Crossovers": "cable-fly", "Low Cable Fly Crossovers": "low-to-high-cable-fly", "Incline Bench Press (Dumbbell)": "incline-dumbbell-press", "Incline Chest Press (Machine)": "incline-machine-press",
  "Plate Squeeze (Svend Press)": "svend-press", "Standing Cable Glute Kickbacks": "cable-glute-kickback", "Dumbbell Step Up": "box-step-up", "Straight Leg Deadlift": "stiff-leg-deadlift",
  "Dumbbell Row": "dumbbell-row", "Straight Arm Lat Pulldown (Cable)": "straight-arm-pulldown", "Rope Straight Arm Pulldown": "straight-arm-pulldown", "Front Squat": "barbell-front-squat",
  "Overhead Press (Dumbbell)": "dumbbell-shoulder-press", "Seated Overhead Press (Dumbbell)": "dumbbell-shoulder-press", "Seated Shoulder Press (Machine)": "machine-shoulder-press",
  "Shoulder Press (Machine Plates)": "machine-shoulder-press", "Single Arm Landmine Press (Barbell)": "landmine-press", "Single Arm Lateral Raise (Cable)": "cable-lateral-raise",
  "Standing Military Press (Barbell)": "barbell-overhead-press", "Rear Delt Reverse Fly (Cable)": "cable-rear-delt-fly", "Rear Delt Reverse Fly (Dumbbell)": "bent-over-rear-delt-fly",
  "Rear Delt Reverse Fly (Machine)": "reverse-pec-deck", "Chest Supported Incline Row (Dumbbell)": "chest-supported-row", "Chest Supported Y Raise (Dumbbell)": "prone-y-raise",
  "Triceps Extension (Dumbbell)": "overhead-triceps-extension", "Triceps Pressdown": "triceps-pushdown", "Seated Cable Row - V Grip (Cable)": "seated-cable-row", "Seated Cable Row - Bar Grip": "seated-cable-row",
  "Back Extension (Hyperextension)": "back-extension", "Back Extension (Weighted Hyperextension)": "back-extension", "Farmers Walk": "farmer-carry",
  "Running": "run", "Cycling": "cycle", "Spinning": "cycle", "Swimming": "swim", "Rowing Machine": "row-erg", "Elliptical Trainer": "elliptical", "Stair Machine": "stairmaster",
  "Split Squat (Dumbbell)": "", "Single Arm Curl (Cable)": "", // Peak's nearest names are other lifts
};
const NAMES = new Map<string, string>(); // the same lift
const LIKE = new Map<string, string>();  // the same movement, whatever it's loaded with
{
  const add = (map: Map<string, string>, name: string, id: string) => { if (!map.has(words(name))) map.set(words(name), id); };
  for (const [title, id] of Object.entries(SAME)) add(NAMES, title, id);
  for (const all of [false, true]) for (const e of EXERCISES) for (const name of all ? e.aliases ?? [] : [e.name]) {
    add(NAMES, name, e.id);
    add(NAMES, `${name} ${equipmentLabel(e.equipment)}`, e.id);
    add(LIKE, name.replace(/\b(barbell|dumbbell|machine|cable|kettlebell|smith)\b/gi, ""), e.id);
  }
  // A movement with its equipment, as Peak lists it: "Chest Fly (Pec deck)", and "Chest Fly (Machine)" for the same.
  for (const plain of [false, true]) for (const m of MOVEMENTS) for (const [id, label] of m.gear) add(NAMES, `${m.name} ${plain ? equipmentLabel(EXERCISE_BY_ID[id].equipment) : label}`, id);
}

// The muscles an exercise most likely works, from a word in its name: the first that fits.
const LIKELY: [RegExp, string][] = [
  [/calf/, "calf-raise"], [/leg curl|hamstring/, "leg-curl"], [/leg extension/, "leg-extension"], [/wrist/, "wrist-curl"], [/tricep/, "triceps-pushdown"], [/curl/, "dumbbell-curl"],
  [/lateral raise/, "lateral-raise"], [/front raise/, "dumbbell-front-raise"], [/reverse fly|rear delt|pull ?apart/, "bent-over-rear-delt-fly"], [/overhead press|shoulder press|military|handstand/, "barbell-overhead-press"],
  [/squat|leg press|wall sit|box jump/, "barbell-back-squat"], [/lunge|step up/, "walking-lunge"], [/deadlift/, "barbell-deadlift"], [/abduction|clam|hydrant/, "hip-abduction-machine"], [/glute|hip thrust|kick ?back/, "hip-thrust"],
  [/dip/, "dip"], [/push up/, "pushup"], [/chest press|bench press|hex press/, "dumbbell-bench-press"], [/fly|crossover/, "dumbbell-fly"], [/shrug/, "barbell-shrug"], [/pull ?down|(pull|chin|muscle) up/, "lat-pulldown"], [/row/, "barbell-row"],
  [/back extension|superman/, "back-extension"], [/twist|side bend|oblique|landmine 180/, "oblique-crunch"], [/crunch|sit up|(leg|knee) raise|plank|hollow|^ab /, "crunch"],
];

/** The exercise a title names: one of the user's own by its exact name, else one of Peak's. */
export function matchTitle(title: string, own: ExerciseDef[]): ExerciseDef | undefined {
  const t = normalizeSearchText(title);
  // To the letter first: in any order, "High-to-Low Cable Fly" is also "Low-to-High Cable Fly".
  const exact = [...own, ...EXERCISES].find((e) => normalizeSearchText(e.name) === t);
  if (exact) return exact;
  const id = NAMES.get(words(title));
  if (id != null) return EXERCISE_BY_ID[id];
  // A weight on a bodyweight exercise is part of its sets here, not another exercise.
  const plain = EXERCISE_BY_ID[NAMES.get(words(title.replace(/\((weighted|bodyweight)\)/i, ""))) ?? ""];
  return plain?.isBodyweight ? plain : undefined;
}

const some = (sets: LogSetInput[], k: "reps" | "weightKg" | "durationSec" | "distanceM") => sets.some((st) => (st[k] ?? 0) > 0);
/** Whether an exercise can hold these sets, so nothing in them is lost. */
export const holds = (ex: ExerciseDef, sets: LogSetInput[]): boolean => {
  const log = logKindOf(ex);
  return sets.every((st) => (log === "reps" ? st.reps > 0 : log === "time" ? !!st.durationSec : log === "distance" ? !!st.distanceM : !!st.durationSec || !!st.distanceM));
};

/** An exercise Peak doesn't have, made from what its name and its sets say. The muscles are a guess from its
 *  name, for the user to correct, and blank when nothing fits. */
function ownExercise(title: string, sets: LogSetInput[]): ExerciseDef {
  const t = title.toLowerCase();
  const log: LogKind = some(sets, "reps") ? "reps" : !some(sets, "distanceM") ? "time" : some(sets, "durationSec") ? "cardio" : "distance";
  const loaded = some(sets, "weightKg");
  const plain = normalizeSearchText(title);
  const like = log === "cardio" ? undefined : EXERCISE_BY_ID[LIKE.get(words(title.split(/ - | \(/)[0])) ?? LIKELY.find(([re]) => re.test(plain))?.[1] ?? ""];
  const gear = (["barbell", "dumbbell", "kettlebell", "cable", "machine", "band"] as Equipment[]).find((e) => t.includes(e));
  return {
    id: uid("own"), name: title, custom: true, log,
    equipment: gear ?? (t.includes("smith") ? "machine" : loaded || log === "cardio" ? "none" : "bodyweight"),
    ...(log === "reps" && (!loaded || /assisted|weighted/.test(t)) ? { isBodyweight: true } : {}),
    ...(log === "reps" && loaded && t.includes("assisted") ? { assisted: true } : {}),
    movementPattern: like && logKindOf(like) === log ? like.movementPattern : PATTERN_OF[log],
    dimension: log === "cardio" ? "aerobic" : "strength",
    primaryMuscles: like?.primaryMuscles ?? [], secondaryMuscles: like?.secondaryMuscles ?? [], muscleWeights: like?.muscleWeights ?? {},
  };
}

// ── Reading ──────────────────────────────────────────────────────────────────
/** What a title in the file becomes. */
export type NameMatch = { title: string; ex: ExerciseDef; sets: LogSetInput[] };
/** What a file would add. `had` were here already; `bad` have a date that can't be read. */
export type HevyFile =
  | { kind: "workouts"; sessions: Session[]; own: ExerciseDef[]; names: NameMatch[]; had: number; bad: number }
  | { kind: "body"; measurements: Measurement[]; had: number; bad: number };

type Block = { title: string; superset: string; note: string; at: number; sets: LogSetInput[] };
type Log = { title: string; start: Date; end: Date | null; notes: string; blocks: Block[] };

/** One time on the clock, so a file read again in another time zone is still the same workout. */
const stamp = (d: Date): string => `${localDayKey(d)}_${d.getHours()}_${d.getMinutes()}`;
const text = (s = ""): string => s.replace(/\\n/g, "\n").trim();
const kindOf = (s = ""): SetKind | undefined => (/warm/i.test(s) ? "warmup" : /drop/i.test(s) ? "drop" : /fail/i.test(s) ? "failure" : undefined);
const setOf = (r: Row): LogSetInput => ({
  kind: kindOf(r.set_type),
  weightKg: numOf(r.weight_kg) || lbToKg(numOf(r.weight_lbs ?? r.weight_lb)) || null,
  reps: Math.max(0, Math.floor(numOf(r.reps))),
  durationSec: Math.max(0, Math.round(numOf(r.duration_seconds))),
  distanceM: numOf(r.distance_km) * 1000 || miToKm(numOf(r.distance_miles ?? r.distance_mi)) * 1000 || numOf(r.distance_meters),
  rpe: numOf(r.rpe) ? Math.min(10, Math.max(1, numOf(r.rpe))) : null,
});

/** Reads either file Hevy exports. `picks` are titles the user matched by hand, by exercise id; "" keeps one as its own.
 *  Null when it's neither file. */
export function readHevy(csv: string, d: PeakData, picks: Record<string, string> = {}): HevyFile | null {
  const { columns, rows } = table(csv);
  if (columns.includes("exercise_title") && columns.includes("start_time")) return readWorkouts(rows, d, picks);
  if (columns[0] === "date" && MEASURE_COLUMNS.some(([, name]) => columns.some((c) => c.startsWith(name)))) return readBody(columns, rows, d);
  return null;
}

function readWorkouts(rows: Row[], d: PeakData, picks: Record<string, string>): HevyFile {
  const logs = new Map<string, Log | null>();
  for (const r of rows) {
    const key = `${r.title}\n${r.start_time}\n${r.end_time}`;
    if (!logs.has(key)) {
      const start = readDate(r.start_time);
      logs.set(key, start && { title: r.title || "Workout", start, end: readDate(r.end_time), notes: text(r.description), blocks: [] });
    }
    const log = logs.get(key), title = r.exercise_title;
    if (!log || !title) continue;
    let b: Block | undefined = log.blocks[log.blocks.length - 1];
    const superset = r.superset_id ?? "", at = r.set_index ? Number(r.set_index) : NaN;
    if (!b || b.title !== title || b.superset !== superset || at <= b.at) log.blocks.push((b = { title, superset, note: text(r.exercise_notes), at, sets: [] }));
    b.at = at;
    const st = setOf(r);
    if (worked(st)) b.sets.push(st);
  }

  const all = [...logs.values()];
  const good = all.filter((x): x is Log => !!x && x.blocks.some((b) => b.sets.length > 0));
  const ids = new Set(d.sessions.map((s) => s.id)), minutes = new Set(d.sessions.map((s) => Math.floor(startOf(s) / 60_000)));
  const fresh = good.filter((x) => !ids.has(`hevy_${stamp(x.start)}`) && !minutes.has(Math.floor(+x.start / 60_000))).sort((a, b) => +a.start - +b.start);

  // Each title is matched once, against every set in the file, so all its workouts agree.
  const setsOf = new Map<string, LogSetInput[]>();
  for (const x of fresh) if (!activityIn(x)) for (const b of x.blocks) if (b.sets.length) {
    if (!setsOf.has(b.title)) setsOf.set(b.title, []);
    setsOf.get(b.title)!.push(...b.sets);
  }
  const own: ExerciseDef[] = [];
  const names = [...setsOf].map(([title, sets]): NameMatch => {
    let ex = title in picks ? EXERCISE_BY_ID[picks[title]] : matchTitle(title, d.customExercises);
    if (!ex || !holds(ex, sets)) own.push((ex = ownExercise(title, sets)));
    return { title, sets, ex };
  });
  const exOf = new Map(names.map((n) => [n.title, n.ex]));

  let seq = d.sessions.reduce((n, s) => Math.max(n, s.seq), 0);
  const sessions = fresh.map((x): Session => {
    const timed = x.end && x.end > x.start;
    const at = (timed ? x.end! : x.start).toISOString();
    const activity = activityIn(x);
    const blocks = x.blocks.filter((b) => b.sets.length);
    return {
      id: `hevy_${stamp(x.start)}`, seq: ++seq, createdAt: at, localDay: localDayKey(new Date(at)), type: activity ? "Cardio" : "Gym", title: x.title,
      build: buildOn(d, at), composition: null,
      entries: activity ? [] : toRecords(tidySupersets(blocks.map((b) => {
        const ex = exOf.get(b.title)!;
        return { exerciseId: ex.id, note: b.note || undefined, superset: b.superset === "" ? undefined : Number(b.superset) + 1, sets: ex.assisted ? b.sets.map((st) => ({ ...st, weightKg: st.weightKg && -st.weightKg })) : b.sets };
      }))),
      cardio: activity && toCardio(blocks.flatMap((b) => b.sets.map((st) => ({ distanceKm: st.distanceM ? st.distanceM / 1000 : null, durationMin: st.durationSec! / 60 })))),
      activity,
      durationMin: timed ? Math.round((+x.end! - +x.start) / 60_000) : undefined,
      notes: [x.notes, ...(activity ? blocks.map((b) => b.note) : [])].filter(Boolean).join("\n") || undefined,
      award: { planned: null, objectives: [] }, // no plan of Peak's asked for it
    };
  });
  return { kind: "workouts", sessions, own, names: names.sort((a, b) => b.sets.length - a.sets.length), had: good.length - fresh.length, bad: all.filter((x) => !x).length };
}

/** A workout that was one run, ride, swim, row or walk and nothing else. */
function activityIn(x: Log): CardioActivity | undefined {
  const of = (b: Block) => (b.sets.every((st) => !st.reps && st.durationSec) ? ACTIVITIES.find(([re]) => re.test(b.title))?.[1] : undefined);
  const blocks = x.blocks.filter((b) => b.sets.length);
  const first = blocks[0] && of(blocks[0]);
  return first && blocks.every((b) => of(b) === first) ? (first as CardioActivity) : undefined;
}

const MEASURE_COLUMNS: [MeasureId, string][] = [
  ["weight", "weight"], ["fat", "fat"], ["neck", "neck"], ["shoulders", "shoulder"], ["chest", "chest"], ["armLeft", "left_bicep"], ["armRight", "right_bicep"],
  ["forearmLeft", "left_forearm"], ["forearmRight", "right_forearm"], ["waist", "waist"], ["abdomen", "abdomen"], ["hips", "hip"],
  ["thighLeft", "left_thigh"], ["thighRight", "right_thigh"], ["calfLeft", "left_calf"], ["calfRight", "right_calf"],
];
function readBody(columns: string[], rows: Row[], d: PeakData): HevyFile {
  const cols = MEASURE_COLUMNS.map(([id, name]) => ({ id, col: columns.find((c) => c.startsWith(name)) }));
  const had = new Set(d.measurements.map((m) => m.id)), times = new Set(d.measurements.map((m) => m.at));
  const measurements: Measurement[] = [];
  let bad = 0, old = 0;
  for (const r of rows) {
    const values: Measurement["values"] = {};
    for (const { id, col } of cols) {
      const v = numOf(col && r[col]);
      if (v > 0) values[id] = /_lbs?$/.test(col!) ? lbToKg(v) : /_in(ches)?$/.test(col!) ? inToCm(v) : v;
    }
    const at = readDate(r.date);
    if (!Object.keys(values).length) continue;
    if (!at) bad++;
    else if (had.has(`hevy_body_${stamp(at)}`) || times.has(at.toISOString())) old++;
    else measurements.push({ id: `hevy_body_${stamp(at)}`, at: at.toISOString(), values });
  }
  return { kind: "body", measurements, had: old, bad };
}

/** The log with a file's contents added, newest first as it's kept. */
export const withHevy = (d: PeakData, f: HevyFile): PeakData =>
  f.kind === "body"
    ? withBody({ ...d, measurements: [...d.measurements, ...f.measurements].sort((a, b) => b.at.localeCompare(a.at)) })
    : { ...d, customExercises: [...d.customExercises, ...f.own], sessions: [...d.sessions, ...f.sessions].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) };

// ── Writing ──────────────────────────────────────────────────────────────────
const TITLE_OF: Record<string, string> = { run: "Running", ride: "Cycling", swim: "Swimming", row: "Rowing Machine", walk: "Walking" };
const quote = (s: string): string => `"${s.replace(/"/g, '""').replace(/\r?\n/g, "\\n")}"`;
const when = (ms: number): string => {
  const d = new Date(ms), p = (n: number) => String(n).padStart(2, "0");
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${p(d.getHours())}:${p(d.getMinutes())}`;
};

/** Every workout as Hevy would export it, for a spreadsheet or another app. */
export function writeHevy(sessions: Session[], sys: UnitSystem): string {
  const [weight, distance] = sys === "imperial" ? ["weight_lbs", "distance_miles"] : ["weight_kg", "distance_km"];
  const out = [["title", "start_time", "end_time", "description", "exercise_title", "superset_id", "exercise_notes", "set_index", "set_type", weight, "reps", distance, "duration_seconds", "rpe"].map(quote).join(",")];
  for (const s of sessions) {
    const head = [s.title, when(startOf(s)), when(Date.parse(s.createdAt)), s.notes ?? ""].map(quote);
    const row = (title: string, superset: number | undefined, note: string, i: number, st: Partial<SetRecord>) => out.push([
      ...head, quote(title), superset != null ? superset - 1 : "", quote(note), i, quote(st.kind === "drop" ? "dropset" : st.kind ?? "normal"),
      st.weight ? kgToDisplay(Math.abs(st.weight.value), sys, 2) : "", st.reps || "", st.distanceM ? kmToDisplay(st.distanceM / 1000, sys, 3) : "", st.durationSec ? Math.round(st.durationSec) : "", st.rpe ?? "",
    ].join(","));
    for (const e of s.entries) [...(e.warmups ?? []).map((x) => ({ ...x, kind: "warmup" as const })), ...e.sets].forEach((st, i) => row(EXERCISE_BY_ID[e.exerciseId]?.name ?? e.exerciseId, e.superset, e.note ?? "", i, st));
    s.cardio?.forEach((c, i) => row(TITLE_OF[activityOf(s)] ?? s.title, undefined, "", i, { distanceM: (c.distance?.value ?? 0) * 1000, durationSec: c.duration.value * 60 }));
    if (!s.entries.length && !s.cardio?.length) row(s.title, undefined, "", 0, { durationSec: (s.durationMin ?? 0) * 60 }); // a game or a stretch: only its time is known
  }
  return out.join("\n") + "\n";
}
