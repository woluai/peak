// Peak — the run being recorded, as it stands this second.

import { useEffect, useMemo, useState } from "react";
import { usePeak } from "../../store";
import { TOP_SPEED, clockOf, isPaused, linesOf, trackOf, type TrackPoint } from "../../engine/run";
import type { Seen } from "../../gps";
import type { Line } from "./StreetMap";

export type Live = { seen: Seen | null; points: TrackPoint[]; m: number; sec: number; paused: boolean; still: boolean; route: Line[] };

export function useLive(on: boolean): Live {
  const { recorder, activeRun, data: { settings: { autoPause } } } = usePeak();
  const [seen, setSeen] = useState<Seen | null>(null);
  useEffect(() => {
    if (!on || !recorder) return;
    let gone = false;
    const ask = () => { if (document.visibilityState === "visible") recorder.poll().then((x) => { if (!gone) setSeen(x); }, () => { /* asked again in a second */ }); };
    ask();
    const id = setInterval(ask, 1000);
    document.addEventListener("visibilitychange", ask); // back from the lock screen: catch up at once
    return () => { gone = true; clearInterval(id); document.removeEventListener("visibilitychange", ask); };
  }, [on, recorder]);

  const rows = activeRun && seen ? seen.rows : null;
  const top = TOP_SPEED[activeRun?.activity ?? "run"] ?? 9;
  // ponytail: the whole track again each second, about 5 ms after three hours. Carry it on from the last fix if runs get longer.
  const track = useMemo(() => trackOf(rows ?? [], top), [rows, top]);
  const route = useMemo(() => linesOf(track.points), [track]);
  const last = track.points[track.points.length - 1], paused = isPaused(rows ?? []);
  const waiting = paused || track.still;
  const sec = autoPause && last ? last.s + (waiting ? 0 : Math.max(0, Date.now() - last.t) / 1000) : clockOf(rows ?? [], Date.now());
  return { seen, points: track.points, m: last?.d ?? 0, sec, paused, still: track.still && !paused && autoPause, route };
}
