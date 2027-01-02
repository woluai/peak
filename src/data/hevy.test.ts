import { describe, expect, test } from "bun:test";
import { matchTitle, parseCsv, readDate, readHevy, withHevy, writeHevy } from "./hevy";
import { equipmentLabel, fullName, registerExercises } from "./exerciseCatalog";
import { EXERCISES, EXERCISE_BY_ID } from "./exercises";
import { MOVEMENTS } from "./movements";
import { readBackup } from "./migration";
import { emptyPeakData } from "../defaults";
import { startOf } from "../engine/sessionDetail";
import type { PeakData } from "../types";

const build = { sex: "male", heightCm: 178, birthDate: "1998-04-12", ageYears: 28, bodyweightKg: 80, bodyFatPct: null, ffmi: null, capturedAt: "2026-01-01T00:00:00.000Z", source: "manual" };
const EMPTY = { ...emptyPeakData(), onboarded: true, biometric: { build, latestComposition: null } } as unknown as PeakData;
const HEAD = "title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe";
type Got = Extract<NonNullable<ReturnType<typeof readHevy>>, { kind: "workouts" }>;
const read = (rows: string[], d = EMPTY, head = HEAD, picks?: Record<string, string>) => readHevy([head, ...rows].join("\r\n"), d, picks) as Got;

test("a quoted cell keeps its commas, line breaks and quotes", () => {
  expect(parseCsv('\uFEFFa,b\r\n"x, ""y""\nz",2\r\n\r\n,\r\nlast,')).toEqual([["a", "b"], ['x, "y"\nz', "2"], ["last", ""]]);
});

test("both of Hevy's date forms are read as this device's time", () => {
  const at = new Date(2026, 9, 28, 16, 5);
  for (const t of ["28 Oct 2026, 16:05", "Oct 28, 2026, 4:05 PM", "Oct 28, 2026, 4:05\u202fPM", "2026-10-28 16:05:00", "2026-10-28T16:05"]) expect(readDate(t)).toEqual(at);
  expect(readDate("Oct 28, 2026, 12:30 AM")).toEqual(new Date(2026, 9, 28, 0, 30));
  expect(readDate("28 Oct 2026")).toEqual(new Date(2026, 9, 28, 12));
  for (const t of ["", "soon", "28 Foo 2026, 07:10", "2026-99-99"]) expect(readDate(t)).toBeNull();
});

describe("workouts", () => {
  const PUSH = '"Push day","28 Oct 2026, 07:10","28 Oct 2026, 08:15","Slept badly.\\nStill good"';
  const rows = [
    `${PUSH},"Bench Press (Barbell)",,"Elbows in",0,"warmup",40,10,,,`,
    `${PUSH},"Bench Press (Barbell)",,"Elbows in",1,"normal",100,5,,,8.5`,
    `${PUSH},"Bench Press (Barbell)",,"Elbows in",2,"dropset","82,5",8,,,`,
    `${PUSH},"Bench Press (Barbell)",,"Elbows in",3,"failure",80,,,,`, // nothing was done
    `${PUSH},"Pull Up (Assisted)",0,"",0,"normal",20,8,,,`,
    `${PUSH},"Lateral Raise (Dumbbell)",0,"",0,"failure",10,15,,,`,
    `${PUSH},"Plank",,"",0,"normal",,,,60,`,
    `${PUSH},"Romanian Deadlift (Dumbbell)",,"",0,"normal",30,10,,,`,
    `${PUSH},"Treadmill",,"",0,"normal",,,2.5,900,`,
    '"Morning run","26 Oct 2026, 06:30","26 Oct 2026, 07:00","","Running",,"Along the river",0,"normal",,,5.2,1740,',
    '"Lost","whenever","whenever","","Running",,"",0,"normal",,,5,1500,',
  ];
  const got = read(rows);
  const push = got.sessions.find((s) => s.title === "Push day")!;

  test("each becomes one workout, with its time, notes and sets", () => {
    expect([got.sessions.length, got.had, got.bad]).toEqual([2, 0, 1]);
    expect(new Date(startOf(push))).toEqual(new Date(2026, 9, 28, 7, 10));
    expect([push.type, push.durationMin, push.notes, push.localDay, push.build.bodyweightKg]).toEqual(["Gym", 65, "Slept badly.\nStill good", "2026-10-28", 80]);
    const bench = push.entries[0];
    expect(bench).toMatchObject({ exerciseId: "barbell-bench-press", note: "Elbows in" });
    expect(bench.warmups!.map((x) => [x.weight!.value, x.reps])).toEqual([[40, 10]]);
    expect(bench.sets.map((x) => [x.kind, x.weight!.value, x.reps, x.rpe])).toEqual([[undefined, 100, 5, 8.5], ["drop", 82.5, 8, null]]);
  });
  test("help on an assisted lift is stored below zero, and supersets stay together", () => {
    expect(push.entries.map((e) => [e.exerciseId.startsWith("own") ? "own" : e.exerciseId, e.superset])).toEqual([
      ["barbell-bench-press", undefined], ["assisted-pullup", 1], ["lateral-raise", 1], ["plank", undefined], ["own", undefined], ["own", undefined],
    ]);
    expect(push.entries[1].sets[0].weight!.value).toBe(-20);
    expect(push.entries[3].sets[0]).toMatchObject({ durationSec: 60, reps: 0, weight: null });
  });
  test("a lift Peak doesn't have comes in as the user's own, working what the same movement works", () => {
    expect(got.own.map((e) => [e.name, e.log, e.equipment, e.primaryMuscles.length > 0])).toEqual([["Romanian Deadlift (Dumbbell)", "reps", "dumbbell", true], ["Treadmill", "cardio", "none", false]]);
  });
  test("a workout that was only a run is a run", () => {
    const run = got.sessions.find((s) => s.title === "Morning run")!;
    expect([run.type, run.activity, run.entries.length, run.notes]).toEqual(["Cardio", "run", 0, "Along the river"]);
    expect(run.cardio![0]).toMatchObject({ distance: { value: 5.2, unit: "km" }, duration: { value: 29, unit: "min" } });
  });
  test("the same file again adds nothing, even after a time was corrected", () => {
    const d = withHevy(EMPTY, got);
    expect(d.sessions.map((s) => s.title)).toEqual(["Push day", "Morning run"]);
    const moved = { ...d, sessions: d.sessions.map((s) => ({ ...s, createdAt: "2026-10-30T10:00:00.000Z" })) };
    for (const x of [d, moved]) expect(read(rows, x)).toMatchObject({ sessions: [], own: [], names: [], had: 2 });
  });
  test("one logged here at the same minute isn't added twice", () => {
    const here = { ...push, id: "session_1" };
    expect(read(rows, { ...EMPTY, sessions: [here] })).toMatchObject({ had: 1, sessions: [{ title: "Morning run" }] });
  });
  test("a match made by hand is used, unless the exercise can't hold those sets", () => {
    const id = (picks: Record<string, string>, title: string) => read(rows, EMPTY, HEAD, picks).names.find((n) => n.title === title)!.ex.id;
    expect(id({ "Romanian Deadlift (Dumbbell)": "romanian-deadlift" }, "Romanian Deadlift (Dumbbell)")).toBe("romanian-deadlift");
    expect(id({ Plank: "barbell-bench-press" }, "Plank")).toStartWith("own");
    expect(id({ Plank: "" }, "Plank")).toStartWith("own");
  });
  test("pounds and miles are kept as kilos and kilometres", () => {
    const head = HEAD.replace("weight_kg", "weight_lbs").replace("distance_km", "distance_miles");
    const s = read(['"A","Dec 7, 2026, 4:00 PM","Dec 7, 2026, 5:00 PM","","Squat (Barbell)",,"",0,"normal",225,5,,,', '"A","Dec 7, 2026, 4:00 PM","Dec 7, 2026, 5:00 PM","","Running",,"",0,"normal",,,1,480,'], EMPTY, head).sessions[0];
    expect(s.entries[0].exerciseId).toBe("barbell-back-squat");
    expect(s.entries[0].sets[0].weight!.value).toBeCloseTo(102.058, 2);
    expect(s.entries[1].sets[0].distanceM).toBeCloseTo(1609.344, 2);
  });
  test("the same exercise twice in a row stays two", () => {
    const at = '"A","1 Dec 2026, 07:00","1 Dec 2026, 08:00",""';
    expect(read([`${at},"Push Up",,"",0,"normal",,10,,,`, `${at},"Push Up",,"",1,"normal",,9,,,`, `${at},"Push Up",,"",0,"normal",,8,,,`]).sessions[0].entries.map((e) => e.sets.length)).toEqual([2, 1]);
  });
  test("what is written reads back the same", () => {
    const d = withHevy(EMPTY, got);
    registerExercises(d.customExercises);
    // Pounds and miles are written to two and three places, so numbers are compared a little coarser than that.
    const near = (n: number | undefined, unit: number) => n && Math.round(n / unit);
    const flat = (s: PeakData["sessions"][number]) => [s.title, s.type, s.activity, startOf(s), s.createdAt, s.notes, s.cardio?.map((c) => [near(c.distance?.value, 0.1), c.duration.value]),
      s.entries.map((e) => [e.exerciseId, e.note, e.superset, [...(e.warmups ?? []), ...e.sets].map((x) => [x.kind, near(x.weight?.value, 0.1), x.reps, x.durationSec, near(x.distanceM, 10), x.rpe])])];
    for (const sys of ["metric", "imperial"] as const) {
      const back = readHevy(writeHevy(d.sessions, sys), { ...d, sessions: [] }) as Got;
      expect(back.own).toEqual([]);
      expect(withHevy({ ...d, sessions: [] }, back).sessions.map(flat)).toEqual(d.sessions.map(flat));
    }
  });
  test("a backup of it restores whole, and a broken one is turned away", () => {
    const d = withHevy(EMPTY, got), file = JSON.stringify(d);
    expect(JSON.stringify(readBackup(file))).toBe(file);
    for (const bad of ["", file.slice(0, -40), "null", "[]", '{"version":3}', JSON.stringify({ ...d, version: 2 }), JSON.stringify({ ...d, biometric: null }), JSON.stringify({ ...d, sessions: [{}] })]) expect(readBackup(bad)).toBeNull();
  });
});

test("an exercise is matched by its own name, and by the movement and equipment Peak lists it as", () => {
  for (const e of EXERCISES) for (const name of [e.name, fullName(e)]) expect([name, matchTitle(name, [])?.id]).toEqual([name, e.id]);
  for (const m of MOVEMENTS) for (const [id] of m.gear) {
    const plain = EXERCISE_BY_ID[id].equipment, same = m.gear.filter(([x]) => EXERCISE_BY_ID[x].equipment === plain);
    if (same.length === 1) expect([m.name, plain, matchTitle(`${m.name} (${equipmentLabel(plain)})`, [])?.id]).toEqual([m.name, plain, id]);
  }
  expect(matchTitle("Chest Fly (Machine)", [])?.id).toBe("pec-deck");
  expect(matchTitle("Incline Bench Press (Smith Machine)", [])).toBeUndefined();
});

test("body measurements come in whole, once", () => {
  const csv = "date,weight_kg,fat_percent,neck_cm,shoulder_cm,left_bicep_cm,hips_cm\n\"2 Dec 2026, 07:00\",81.4,17.5,,,38,\n\"1 Nov 2026, 07:00\",82,,,,,99\n\"1 Oct 2026, 07:00\",,,,,,";
  const f = readHevy(csv, EMPTY)!;
  if (f.kind !== "body") throw new Error("not body");
  expect(f.measurements.map((m) => m.values)).toEqual([{ weight: 81.4, fat: 17.5, armLeft: 38 }, { weight: 82, hips: 99 }]);
  const d = withHevy(EMPTY, f);
  expect(d.biometric!.build.bodyweightKg).toBe(81.4);
  expect(readHevy(csv, d)).toMatchObject({ measurements: [], had: 2 });
});

test("another file is turned away", () => {
  for (const csv of ["", "hello", "date,steps\n2026-01-01,9000", '{"version":3}']) expect(readHevy(csv, EMPTY)).toBeNull();
});
