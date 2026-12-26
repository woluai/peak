// Peak — a logged session. A lifting one leads with the muscles it loaded, a run with where it went and
// how far; then the figures, what it beat, and every set. Names and runs open their own pages.

import { useMemo, useState, type CSSProperties } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { FullScreenOverlay, GhostButton, Info, Section, Row, heroNum, unitStyle, labelStyle, nums, proseStyle } from "./ui";
import { NavBar } from "./Page";
import { SessionMenu } from "./SessionMenu";
import { plain } from "./list";
import { ExerciseHead, cardStyle } from "./ExerciseCard";
import { SessionMap } from "./feed/FeedList";
import { RunReport } from "./run/RunReport";
import { canReplay } from "./run/Replay";
import { Icon } from "./Icon";
import { useTrack } from "../data/runs";
import { BestMark, BodyLoad, EffortBars } from "./feed/visuals";
import { figClimb, figFar, figKg, figKm, figMin, figPace, fmtWhen, joinFig, recordOf, setLabel, type Figure } from "./feed/format";
import { buildFeed, type Best, type SessionItem } from "../engine/feed";
import { peakScoreFromPercentile } from "../engine/score";
import { startOf, type SessionCardioRow, type SessionExerciseRow, type SessionSetRow } from "../engine/sessionDetail";
import { setMarks } from "../engine/workoutDraft";
import { LEAF_BY_ID } from "../data/capabilityTree";
import { fmtClock } from "../units";
import { Z_INDEX } from "../constants/ui";
import type { UnitSystem } from "../types";

export function SessionDetail() {
  const s = usePeak();
  const id = s.sessionDetailId;
  const item = useMemo(
    () => (id ? buildFeed(s.data, new Date()).find((i): i is SessionItem => i.kind === "session" && i.id === id) ?? null : null),
    [id, s.data],
  );
  if (!id) return null;

  const close = () => s.set({ sessionDetailId: null });

  return (
    <FullScreenOverlay z={Z_INDEX.sessionDetail} background={C.ground}>
      <NavBar
        title={item?.title}
        sub={item && fmtWhen(startOf({ createdAt: item.at, durationMin: item.summary.durationMin ?? undefined, run: item.run }))}
        aside={item && <><Moved id={item.id} /><SessionMenu id={id} title={item.title} /></>}
        onBack={close}
      />
      {item ? (
        <Report item={item} />
      ) : (
        <p style={{ ...proseStyle, padding: "0 24px" }}>Session not found.</p>
      )}
    </FullScreenOverlay>
  );
}

function Moved({ id }: { id: string }) {
  const s = usePeak();
  const moved = Object.values(s.data.leafScores).flatMap((ls) => ls.attributions ?? []).filter((a) => a.triggeringSessionId === id);
  const score = (p: number) => Math.round((peakScoreFromPercentile(p) ?? 0) * 100);
  if (!moved.length) return null;
  return (
    <Info title="What it moved">
      {moved.map((a) => (
        <Row key={a.leafId}>
          <span style={{ flex: 1 }}>{LEAF_BY_ID[a.leafId]?.label ?? a.leafId}</span>
          <span style={nums}>{score(a.fromPercentileRaw)} → {score(a.toPercentileRaw)}</span>
        </Row>
      ))}
    </Info>
  );
}

/** A few numbers in a line, each with its unit small beside it. */
export function Figures({ items, size = 26 }: { items: Figure[]; size?: number }) {
  return (
    <div style={{ ...nums, display: "flex", flexWrap: "wrap", columnGap: 24, rowGap: 4 }}>
      {items.map((f, i) => (
        <span key={i} style={{ fontSize: size, lineHeight: "32px", fontWeight: 600, color: C.ink, whiteSpace: "nowrap" }}>
          {f.value}{f.unit && <span style={{ ...labelStyle, fontWeight: 500, color: C.inkDust }}>{"\u00a0"}{f.unit}</span>}
        </span>
      ))}
    </div>
  );
}

/** What was beaten, a line each. */
export function Beats({ records }: { records: Best[] }) {
  const sys = usePeak().data.unitSystem;
  return (
    <>
      {records.map((b, i) => {
        const r = recordOf(b, sys);
        return (
          <div key={i} style={{ ...nums, display: "flex", alignItems: "center", gap: 8, padding: "3px 0", fontSize: 16, lineHeight: "22px", color: C.ink }}>
            <BestMark kind={b.kind} />
            <span style={{ flex: 1, minWidth: 0 }}>{"name" in b ? b.name : r.title}</span>
            {r.by && <span style={{ color: C.inkDust, whiteSpace: "nowrap" }}>{r.by}</span>}
          </div>
        );
      })}
    </>
  );
}

/** One row however much was beaten: several open on a tap. */
function Beat({ records }: { records: Best[] }) {
  const [open, setOpen] = useState(false);
  if (records.length < 2) return <Beats records={records} />;
  return (
    <>
      <button type="button" className="pk-press" aria-expanded={open} onClick={() => setOpen(!open)} style={{ ...plain, ...nums, display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 44, fontSize: 16 }}>
        <BestMark />
        <span style={{ flex: 1 }}>{records.length} records</span>
        <span style={{ color: C.ghost, marginRight: -5, transform: open ? "rotate(180deg)" : undefined }}><Icon name="down" size={20} /></span>
      </button>
      {open && <Beats records={records} />}
    </>
  );
}

const PLURAL: Record<string, string> = { run: "runs", ride: "rides", swim: "swims", row: "rows", walk: "walks" };

function Report({ item }: { item: SessionItem }) {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const { summary: v, visual, records, run } = item;
  const track = useTrack(run ? item.id : null);
  const [dot, setDot] = useState<{ lat: number; lon: number } | null>(null); // where a chart is being read

  const minutes = v.durationMin ?? (v.totalCardioSec > 0 ? Math.round(v.totalCardioSec / 60) : 0);
  const time: Figure | null = minutes > 0 ? (run ? { value: fmtClock(v.totalCardioSec) } : figMin(minutes)) : null;
  const km = v.totalDistanceKm;
  const hr = v.cardio.filter((c) => c.avgHrBpm != null);
  const lifting = v.exercises.length > 0;
  const openCardio = (cardioId: string) => s.set({ exDetail: { kind: "cardio", sessionId: item.id, cardioId } });

  // Cardio leads with its distance, or failing that its time. Lifting leads with the body map.
  const hero = lifting ? null : km > 0 ? (run ? figFar(km * 1000, sys) : figKm(km, sys)) : time;
  const figures: Figure[] = [];
  if (time && hero !== time) figures.push(time);
  if (lifting && v.totalSets > 0) figures.push({ value: String(v.totalSets), unit: v.totalSets === 1 ? "set" : "sets" });
  if (lifting && v.totalVolumeKg > 0 && v.exercises.some((e) => e.sets.some((st) => (st.weightKg ?? 0) > 0))) figures.push(figKg(v.totalVolumeKg, sys));
  else if (lifting && v.totalReps > 0) figures.push({ value: String(v.totalReps), unit: "reps" });
  if (km > 0) {
    if (lifting) figures.push(figKm(km, sys));
    figures.push(figPace(v.totalCardioSec / km, sys));
  }
  if (run?.upM) { const up = figClimb(run.upM, sys); figures.push({ value: `↑${up.value}`, unit: up.unit }); }
  if (hr.length) figures.push({ value: String(Math.round(hr.reduce((n, c) => n + c.avgHrBpm!, 0) / hr.length)), unit: "bpm" });
  const figureRow = figures.length > 0 && <div style={{ marginTop: hero ? 8 : 20 }}><Figures items={figures} size={hero ? 17 : 26} /></div>;

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "4px 24px 48px" }}>
      {(run || item.map) && (
        <button type="button" className={run ? "pk-press" : undefined} disabled={!run} aria-label="Open the map" onClick={() => s.set({ mapId: item.id })} style={{ display: "block", width: "calc(100% + 48px)", margin: "14px -24px 0", padding: 0, border: "none", background: "none", cursor: run ? "pointer" : "default" }}>
          <SessionMap item={item} h={run ? 300 : 180} dot={dot} />
        </button>
      )}
      {lifting && v.muscles.length > 0 && (
        <button type="button" className="pk-press" aria-label="Muscles worked" onClick={() => s.set({ muscles: { by: "workout", id: item.id } })} style={{ ...plain, position: "relative", display: "flex", justifyContent: "center", width: "100%", marginTop: 8 }}>
          <BodyLoad muscles={v.muscles} w={132} edge={C.ground} />
          <span style={{ position: "absolute", right: -5, top: "50%", marginTop: -10, color: C.ghost }}><Icon name="right" size={20} /></span>
        </button>
      )}
      {hero && (
        <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 20 }}>
          <span style={heroNum(44)}>{hero.value}</span>
          {hero.unit && <span style={unitStyle}>{hero.unit}</span>}
          {run && track && canReplay(track) && <GhostButton onClick={() => s.set({ mapId: item.id, mapPlay: true })} style={{ marginLeft: "auto", alignSelf: "center", height: 44, display: "flex", alignItems: "center", gap: 6 }}><Icon name="play" size={18} />Replay</GhostButton>}
        </div>
      )}
      {figureRow}
      {records.length > 0 && <div style={{ marginTop: 20 }}><Beat records={records} /></div>}
      {v.notes && <p style={{ ...proseStyle, fontSize: 16, marginTop: 20, color: C.ink, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{v.notes}</p>}

      {run && track && track.length > 1 && <RunReport item={item} points={track} onAt={setDot} />}

      {lifting && (
        <div style={{ marginTop: 24 }}>
          {v.exercises.map((ex, i) => (
            <ExerciseBlock
              key={ex.entryId}
              ex={ex}
              style={cardStyle(!i, ex.superset != null && v.exercises[i - 1]?.superset === ex.superset, ex.superset != null && v.exercises[i + 1]?.superset === ex.superset)}
              sys={sys}
              starred={item.starred}
              onOpen={() => s.set({ exDetail: { kind: "strength", exerciseId: ex.exerciseId } })}
            />
          ))}
        </div>
      )}

      {visual?.kind === "cardio" && (
        <Section name={PLURAL[visual.noun] ? `Recent ${PLURAL[visual.noun]}` : "Recent"} aside={v.cardio[0] && <button type="button" className="pk-press" aria-label="All runs like this one" onClick={() => openCardio(v.cardio[0].cardioId)} style={{ ...plain, minWidth: 44, height: 44, margin: "-10px 0", textAlign: "right", fontSize: 16, fontWeight: 600 }}>All</button>}>
          <EffortBars efforts={visual.efforts} sys={sys} h={120} />
        </Section>
      )}

      {(lifting || v.cardio.length > 1) && v.cardio.length > 0 && (
        <Section name="Cardio">
          {v.cardio.map((c) => <CardioRow key={c.cardioId} c={c} sys={sys} onOpen={() => openCardio(c.cardioId)} />)}
        </Section>
      )}
    </div>
  );
}

const KIND_WORD = { warmup: "warm-up", drop: "drop set", failure: "to failure" } as const;
const linkStyle = { ...plain, width: "100%", display: "flex", alignItems: "center", gap: 8 } as const;
const Chevron = () => <span style={{ marginLeft: "auto", marginRight: -5, color: C.ghost }}><Icon name="right" size={20} /></span>;

function ExerciseBlock({ ex, style, sys, starred, onOpen }: { ex: SessionExerciseRow; style: CSSProperties; sys: UnitSystem; starred: string[]; onOpen: () => void }) {
  const marks = setMarks(ex.sets);
  const row = (set: SessionSetRow, mark: string, best: boolean, key: string) => (
    <div key={key} style={{ ...nums, display: "grid", gridTemplateColumns: "44px 1fr auto", alignItems: "center", gap: 12, minHeight: 28, fontSize: 16, lineHeight: "24px", color: mark === "W" ? C.inkDust : C.ink }}>
      <span aria-label={set.kind ? KIND_WORD[set.kind] : undefined} style={{ textAlign: "center", color: C.inkWorn }}>{mark}</span>
      <span>
        {setLabel({ kg: set.weightKg, reps: set.reps, sec: set.sec, m: set.m }, set.bodyweight, sys, ex.perArm)}
        {best && <> <BestMark size={16} label="Record" /></>}
      </span>
      {set.rpe != null && <span aria-label={`RPE ${set.rpe}`} style={{ color: C.inkWorn }}>@{set.rpe}</span>}
    </div>
  );
  return (
    <div role="group" aria-label={ex.superset == null ? ex.name : `${ex.name}, superset`} style={{ ...style, paddingBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center" }}><ExerciseHead id={ex.exerciseId} name={ex.name} onClick={onOpen} /><Chevron /></div>
      {ex.note && <p style={{ ...proseStyle, fontSize: 16, margin: "6px 0 0 56px", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{ex.note}</p>}
      <div style={{ marginTop: 6 }}>
        {ex.warmups.map((set, i) => row(set, "W", false, `w${i}`))}
        {ex.sets.map((set, i) => row(set, marks[i], starred.includes(`${ex.entryId}:${i}`), `${i}`))}
      </div>
    </div>
  );
}

function CardioRow({ c, sys, onOpen }: { c: SessionCardioRow; sys: UnitSystem; onOpen: () => void }) {
  const km = c.distanceKm ?? 0;
  const parts = [
    km > 0 ? joinFig(figKm(km, sys)) : "",
    fmtClock(c.durSec),
    km > 0 ? joinFig(figPace(c.durSec / km, sys)) : "",
    c.avgHrBpm != null ? `${c.avgHrBpm} bpm` : "",
  ];
  return (
    <button type="button" className="pk-press" onClick={onOpen} style={{ ...linkStyle, ...nums, minHeight: 44, fontSize: 16 }}>
      <span>{parts.filter(Boolean).join(" · ")}</span>
      <Chevron />
    </button>
  );
}
