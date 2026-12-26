// Peak — running as a whole: everywhere you've been on one map, and your best time at each distance.
// Also one run's map, full screen, which plays the run back.

import { useEffect, useMemo, useState } from "react";
import { usePeak } from "../../store";
import { C } from "../../theme";
import { FullScreenOverlay, GhostButton, Section, heroNum, nums, proseStyle, unitStyle } from "../ui";
import { NavBar, Page } from "../Page";
import { oneLine, plain } from "../list";
import { count, distanceName, figClimb, figFar, figMin, fmtShort, joinFig } from "../feed/format";
import { loadRun, useTrack } from "../../data/runs";
import { DISTANCES, decodeTrack, linesOf, thin } from "../../engine/run";
import { cardioOf } from "../../engine/sessionDetail";
import { fmtClock } from "../../units";
import { Z_INDEX } from "../../constants/ui";
import type { Session } from "../../types";
import { StreetMap, type Line } from "./StreetMap";
import { Replay } from "./Replay";

export function RunMapPage() {
  const s = usePeak();
  const points = useTrack(s.mapId);
  if (!s.mapId) return null;
  const title = s.data.sessions.find((x) => x.id === s.mapId)?.title;
  return (
    <FullScreenOverlay z={Z_INDEX.sessionEditor} background={C.ground}>
      <NavBar title={title} onBack={() => s.set({ mapId: null, mapPlay: false })} />
      <div style={{ flex: 1, minHeight: 0 }}>{points && points.length > 1 && <Replay points={points} auto={s.mapPlay} />}</div>
    </FullScreenOverlay>
  );
}

export function RunsPage() {
  const s = usePeak();
  return s.runsOpen ? <Runs /> : null;
}

function Runs() {
  const s = usePeak();
  const { data: { sessions, unitSystem: sys, settings } } = s;
  const recorded = useMemo(() => sessions.filter((x) => x.run), [sessions]);
  const runs = useMemo(() => recorded.filter((x) => x.activity === "run"), [recorded]);
  const [route, setRoute] = useState<Line[] | null>(null);
  const [big, setBig] = useState(false);
  useEffect(() => {
    let gone = false;
    void (async () => {
      const all: Line[] = [];
      for (const x of recorded) { const f = await loadRun(x.id); if (f) all.push(...linesOf(thin(decodeTrack(f.track), 6))); }
      if (!gone) setRoute(all);
    })();
    return () => { gone = true; };
  }, [recorded]);

  const bests = DISTANCES.flatMap(({ m }) => {
    const got = runs.flatMap((x) => { const b = x.run!.bests.find((y) => y.m === m); return b ? [{ x, sec: b.sec }] : []; });
    return got.length ? [{ m, ...got.reduce((a, b) => (b.sec < a.sec ? b : a)) }] : [];
  });
  const far = (x: Session) => cardioOf(x).reduce((n, c) => n + c.km, 0) * 1000;
  const top = (of: (x: Session) => number) => runs.reduce<Session | null>((a, b) => (of(b) > (a ? of(a) : 0) ? b : a), null);
  const longest = top(far), hilly = top((x) => x.run!.upM ?? 0), latest = top((x) => x.run!.elapsedSec);
  const most: [string, Session | null, (x: Session) => string][] = [
    ["Farthest", longest, (x) => joinFig(figFar(far(x), sys))],
    ["Longest", latest, (x) => joinFig(figMin(x.run!.elapsedSec / 60))],
    ["Most climb", hilly, (x) => joinFig(figClimb(x.run!.upM ?? 0, sys))],
  ];
  const total = figFar(recorded.reduce((n, x) => n + far(x), 0), sys);
  const open = (id: string) => s.set({ runsOpen: false, sessionDetailId: id });
  const row = (name: string, value: string, x: Session, key = name) => (
    <button key={key} type="button" className="pk-press" onClick={() => open(x.id)} style={{ ...plain, ...nums, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 40, fontSize: 16 }}>
      <span style={{ ...oneLine, flex: 1, minWidth: 0, color: C.inkDust }}>{name}</span>
      <span style={{ fontWeight: 600 }}>{value}</span>
      <span style={{ minWidth: 52, textAlign: "right", fontSize: 14, color: C.inkWorn }}>{fmtShort(x.createdAt)}</span>
    </button>
  );
  if (big) return (
    <FullScreenOverlay z={Z_INDEX.sessionEditor} background={C.ground}>
      <NavBar title="Running" onBack={() => setBig(false)} />
      <div style={{ flex: 1, minHeight: 0 }}><StreetMap route={route ?? []} thin streets={settings.streets} credit={24} label="Everywhere you've run" /></div>
    </FullScreenOverlay>
  );
  return (
    <Page z={Z_INDEX.sessionEditor} onBack={() => s.set({ runsOpen: false })} title="Running">
      {!recorded.length ? (
        <>
          <p style={proseStyle}>No runs yet</p>
          {s.recorder && <GhostButton onClick={() => { s.set({ runsOpen: false }); s.openRun(); }} style={{ marginTop: 14 }}>Record a run</GhostButton>}
        </>
      ) : (
        <>
          <button type="button" aria-label="Open the map of everywhere you've run" onClick={() => setBig(true)} style={{ ...plain, display: "block", width: "calc(100% + 48px)", height: 260, margin: "14px -24px 0" }}>
            {!!route?.length && <StreetMap route={route} thin still streets={settings.streets} label="Everywhere you've run" />}
          </button>
          <div style={{ ...nums, marginTop: 20 }}><span style={heroNum(40)}>{total.value}</span> <span style={unitStyle}>{total.unit}, {count(recorded.length, "route")}</span></div>
          {bests.length > 0 && <Section name="Bests" top={32}>
            {bests.map((b) => row(distanceName(b.m), fmtClock(b.sec), b.x))}
            {most.map(([name, x, value]) => x && row(name, value(x), x))}
          </Section>}
          <Section name="Runs" top={32}>{recorded.map((x) => row(x.title, joinFig(figFar(far(x), sys)), x, x.id))}</Section>
        </>
      )}
    </Page>
  );
}
