import { expect, test } from "bun:test";
import { readGpx, withRuns, writeGpx } from "./gpx";
import { readBackup } from "./migration";
import { emptyPeakData } from "../defaults";
import { decodeTrack } from "../engine/run";
import type { PeakData } from "../types";
import type { TrackPoint } from "../engine/run";

const T0 = Date.UTC(2026, 11, 1, 7);
const points: TrackPoint[] = Array.from({ length: 400 }, (_, i) => ({ t: T0 + i * 1000 + (i > 199 ? 60_000 : 0), lat: 51.5 + (i * 3) / 111_195, lon: -0.12, alt: 20 + i / 40, d: i * 3, s: i, ...(i === 0 || i === 200 ? { cut: true } : {}) }));

test("a run goes out and comes back", () => {
  const got = readGpx(writeGpx('Hills & "sprints"', "run", points))!;
  expect(got.title).toBe('Hills & "sprints"');
  expect(got.activity).toBe("run");
  const end = got.points.at(-1)!;
  expect(Math.abs(end.d - 398 * 3)).toBeLessThan(8); // the pause isn't run
  expect(Math.abs(end.s - 398)).toBeLessThan(3);
  expect(end.alt).toBeCloseTo(29.975, 0);
  expect(got.points.filter((p) => p.cut).length).toBe(2);
});
test("other apps' files: attributes either way round, extensions, sparse points", () => {
  const pts = [0, 1, 2, 3].map((i) => `<trkpt lon='-0.12' lat='${51.5 + i * 0.0002}'><time>2026-12-01T07:00:${String(i * 8).padStart(2, "0")}Z</time><extensions><gpxtpx:hr>150</gpxtpx:hr></extensions></trkpt>`).join("");
  const got = readGpx(`<?xml version="1.0"?><gpx creator="x"><metadata><name>no</name></metadata><trk><name><![CDATA[Evening Walk]]></name><type>walking</type><trkseg>${pts}</trkseg></trk></gpx>`)!;
  expect(got).toMatchObject({ title: "Evening Walk", activity: "walk" });
  expect(Math.abs(got.points.at(-1)!.d - 66.7)).toBeLessThan(2);
  expect(got.points[0].alt).toBeNull();
});
test("not a run", () => {
  expect(readGpx("Date,Title\n1,2")).toBeNull();
  expect(readGpx('<gpx><trk><trkseg><trkpt lat="1" lon="1"></trkpt><trkpt lat="2" lon="2"></trkpt></trkseg></trk></gpx>')).toBeNull();
});
test("runs join the log once", () => {
  const run = readGpx(writeGpx("Hills", "run", points))!, d = { ...emptyPeakData(), biometric: { build: { sex: "male", heightCm: 178, ageYears: 30 } } } as PeakData;
  const first = withRuns(d, [run, run]);
  expect([first.added, first.had]).toEqual([1, 1]);
  const [x] = first.data.sessions;
  expect(x.run!.elapsedSec).toBe(459);
  expect(x.run!.bests.map((b) => b.m)).toEqual([400, 1000]);
  expect(decodeTrack(first.data.runs[x.id].track).at(-1)!.d).toBeCloseTo(run.points.at(-1)!.d, 0);
  expect(withRuns(first.data, [run]).added).toBe(0);
});
test("a backup keeps the routes beside the log", () => {
  const { data } = withRuns({ ...emptyPeakData(), biometric: { build: { sex: "male", heightCm: 178, ageYears: 30 } } } as PeakData, [readGpx(writeGpx("Hills", "run", points))!]);
  const back = readBackup(JSON.stringify(data)) as typeof data;
  expect(back.runs).toEqual(data.runs);
  expect(back.sessions[0].run).toEqual(data.sessions[0].run!);
});
