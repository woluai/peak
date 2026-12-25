// Where the phone is. On an iPhone a small native recorder (src-tauri/plugins/run-recorder) writes the run
// down itself, screen on or off, and the app asks for what it hasn't seen. In a browser the page has to do
// it, and only while it's open: good enough to try things out.

import { invoke } from "@tauri-apps/api/core";
import { isTauri } from "./storage";
import type { Row } from "./engine/run";

/** "rough": allowed, but only to within a few kilometres. */
export type Access = "ask" | "denied" | "rough" | "ok";
export type Here = { lat: number; lon: number; acc: number; age: number /* seconds */ };
export type Seen = { access: Access; here: Here | null; rows: Row[] };
export type StartOptions = { top: number; unit: number; word: string; voice: boolean; autoPause: boolean };

export type Recorder = {
  native: boolean;
  /** What's been recorded so far, and where you are now. */
  poll: () => Promise<Seen>;
  /** The GPS warms up before a run, so the start is where you started. */
  watch: () => Promise<void>;
  unwatch: () => Promise<void>;
  start: (o: StartOptions) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  clear: () => Promise<void>;
};

const call = <T = void>(command: string, args?: Record<string, unknown>) => invoke<T>(`plugin:run-recorder|${command}`, args);

function iphone(): Recorder {
  let rows: Row[] = [];
  return {
    native: true,
    poll: async () => {
      const got = await call<{ access: Access; total: number; rows: Row[]; here?: [number, number, number, number] }>("poll", { from: rows.length });
      // Fewer than last time: it's another run, or none.
      rows = got.total < rows.length ? (got.rows.length === got.total ? got.rows : []) : got.rows.length ? [...rows, ...got.rows] : rows;
      return { access: got.access, rows, here: got.here ? { lat: got.here[0], lon: got.here[1], acc: got.here[2], age: got.here[3] } : null };
    },
    watch: () => call("watch"),
    unwatch: () => call("unwatch"),
    start: (o) => { rows = []; return call("start", o); },
    pause: () => call("pause"),
    resume: () => call("resume"),
    clear: () => { rows = []; return call("clear"); },
  };
}

const ROWS_KEY = "peak.run_rows.v1";
function browser(): Recorder {
  let rows: Row[] = [], here: (Omit<Here, "age"> & { t: number }) | null = null, access: Access = "ask", id: number | null = null, kept = 0;
  try { rows = JSON.parse(localStorage.getItem(ROWS_KEY) ?? "[]") as Row[]; } catch { /* unreadable: nothing to carry on */ }
  const running = () => { for (let i = rows.length - 1; i >= 0; i--) if (rows[i].length === 2) return rows[i][1] === 1; return false; };
  const keep = () => { kept = Date.now(); try { localStorage.setItem(ROWS_KEY, JSON.stringify(rows)); } catch { /* full: the run goes on in memory */ } };
  const listen = () => {
    id ??= navigator.geolocation.watchPosition(({ timestamp: t, coords: c }) => {
      access = "ok";
      here = { lat: c.latitude, lon: c.longitude, acc: c.accuracy, t };
      if (!running()) return;
      rows = [...rows, [t, c.latitude, c.longitude, c.accuracy, c.altitude ?? 0, c.altitudeAccuracy ?? -1, c.speed ?? -1]];
      if (Date.now() - kept > 5000) keep();
    }, (e) => { if (e.code === e.PERMISSION_DENIED) { access = "denied"; stop(); } }, { enableHighAccuracy: true, maximumAge: 0 });
  };
  const stop = () => { if (id != null) navigator.geolocation.clearWatch(id); id = null; here = null; };
  const mark = (on: 0 | 1) => { rows = [...rows, [Date.now(), on]]; keep(); };
  return {
    native: false,
    poll: async () => { if (running()) listen(); return { access, rows, here: here && { ...here, age: (Date.now() - here.t) / 1000 } }; },
    watch: async () => listen(),
    unwatch: async () => { if (!running()) stop(); },
    start: async () => { rows = []; mark(1); listen(); },
    pause: async () => { mark(0); stop(); },
    resume: async () => { mark(1); listen(); },
    clear: async () => { stop(); rows = []; localStorage.removeItem(ROWS_KEY); },
  };
}

const onPhone = () => /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** Null where there's nothing to record with: the Mac app, which doesn't come along on a run. */
export const recorder: Recorder | null = typeof navigator === "undefined" ? null : isTauri() ? (onPhone() ? iphone() : null) : navigator.geolocation ? browser() : null;

export const openPhoneSettings = () => call("settings");
/** The phone's share sheet with a file in it. Null where there isn't one to open this way. */
export const shareFile = !recorder?.native ? null : (name: string, text: string) => call<{ done: boolean }>("share", { name, text }).then((x) => x.done);
