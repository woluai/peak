// Peak — full-page LOGGED SESSION report. Tapping a session in the feed opens it:
// one hero number, its stats, the picture, the coach's line, what it moved, then
// the per-set breakdown, cardio efforts, muscle emphasis and notes. An "⋯" menu
// edits or removes it; exercises and cardio efforts tap through to their own
// effort detail. Only real logged content — nothing fabricated.

import { useMemo, type ReactNode } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { FullScreenOverlay, PerArmBadge, BodyweightBadge, Section, Row, heroNum, unitStyle, labelStyle, nums, proseStyle } from "./ui";
import { SessionMenu } from "./SessionMenu";
import { BestLine, BodyLoad, ClayKey, CoachLine, EffortBars, SetLadder, Star, Stats, loadColor } from "./feed/visuals";
import { bestLine, figKg, figKm, figMin, figPace, fmtWhen, joinFig, noteLine, setLabel, type Figure } from "./feed/format";
import { buildFeed, type SessionItem } from "../engine/feed";
import { peakScoreFromPercentile } from "../engine/score";
import { startOf, type SessionCardioRow, type SessionExerciseRow, type SessionSetRow } from "../engine/sessionDetail";
import { setMarks } from "../engine/workoutDraft";
import { LEAF_BY_ID } from "../data/capabilityTree";
import { fmtClock, kgToDisplay, weightUnit } from "../units";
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
      <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 12, padding: "58px 24px 8px" }}>
        <button
          className="pk-press"
          onClick={close}
          aria-label="Back"
          style={{ height: 32, margin: "0 0 0 -4px", padding: "0 4px", display: "flex", alignItems: "center", gap: 8, border: "none", background: "none", color: C.inkDust, fontSize: 15, cursor: "default" }}
        >
          <svg width="7" height="12" viewBox="0 0 7 12" aria-hidden><path d="M6 1L1 6l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          Back
        </button>
        <span style={{ ...nums, marginLeft: "auto", fontSize: 14, color: C.inkWorn, textAlign: "right" }}>
          {item && `${item.type} · ${fmtWhen(startOf({ createdAt: item.at, durationMin: item.summary.durationMin ?? undefined }))}`}
        </span>
        {item && (
          <span style={{ display: "flex", padding: "6px 0" }}>
            <SessionMenu id={id} title={item.title} />
          </span>
        )}
      </div>
      {item ? (
        <Report item={item} />
      ) : (
        <p style={{ ...proseStyle, padding: "0 24px" }}>This session is no longer available.</p>
      )}
    </FullScreenOverlay>
  );
}

function Report({ item }: { item: SessionItem }) {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const { summary: v, visual, records, note } = item;

  const minutes = v.durationMin ?? (v.totalCardioSec > 0 ? Math.round(v.totalCardioSec / 60) : 0);
  const added = v.exercises.some((e) => e.sets.some((st) => (st.weightKg ?? 0) > 0));
  const km = v.totalDistanceKm;
  const hr = v.cardio.filter((c) => c.avgHrBpm != null);

  // One hero number: volume (or reps) for strength, distance for cardio, else time.
  const heroKind = v.exercises.length ? (added && v.totalVolumeKg > 0 ? "volume" : "reps") : km > 0 ? "distance" : minutes > 0 ? "time" : null;
  const hero: Figure | null =
    heroKind === "volume" ? { ...figKg(v.totalVolumeKg, sys), unit: `${weightUnit(sys)} total volume` }
      : heroKind === "reps" ? { value: String(v.totalReps), unit: "reps" }
        : heroKind === "distance" ? figKm(km, sys)
          : heroKind === "time" ? figMin(minutes)
            : null;

  const stats: (Figure & { label: string })[] = [];
  if (minutes > 0 && heroKind !== "time") stats.push({ label: "Time", ...figMin(minutes) });
  if (v.totalSets > 0) stats.push({ label: "Sets", value: String(v.totalSets) });
  if (heroKind === "volume") stats.push({ label: "Reps", value: String(v.totalReps) });
  if (heroKind === "reps" && v.totalVolumeKg > 0) stats.push({ label: "Volume", ...figKg(v.totalVolumeKg, sys) });
  if (km > 0) {
    if (heroKind !== "distance") stats.push({ label: "Distance", ...figKm(km, sys) });
    stats.push({ label: "Pace", ...figPace(v.totalCardioSec / km, sys) });
  }
  if (hr.length) stats.push({ label: "Heart rate", value: String(Math.round(hr.reduce((n, c) => n + c.avgHrBpm!, 0) / hr.length)), unit: "bpm" });

  const moved = Object.values(s.data.leafScores)
    .flatMap((ls) => ls.attributions ?? [])
    .filter((a) => a.triggeringSessionId === item.id);
  const score = (p: number) => Math.round((peakScoreFromPercentile(p) ?? 0) * 100);

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "4px 24px 48px" }}>
      <h1 style={{ fontSize: 28, lineHeight: "34px", fontWeight: 600, letterSpacing: "-0.01em", color: C.ink, margin: 0, overflowWrap: "anywhere" }}>{item.title}</h1>
      {hero && (
        <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 14 }}>
          <span style={heroNum(64)}>{hero.value}</span>
          {hero.unit && <span style={unitStyle}>{hero.unit}</span>}
        </div>
      )}
      {stats.length > 0 && <div style={{ marginTop: 16 }}><Stats items={stats} size={22} /></div>}
      {records.map((b, i) => <BestLine key={i}>{bestLine(b, sys)}</BestLine>)}
      {v.notes && <p style={{ ...proseStyle, marginTop: 16, color: C.ink, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{v.notes}</p>}

      {v.muscles.length > 0 && (
        <Section name="Session load" aside={<ClayKey />} top={32}>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <BodyLoad muscles={v.muscles} w={128} />
          </div>
        </Section>
      )}
      {visual?.kind === "cardio" && (
        <Section name="Against recent efforts" aside={visual.efforts[visual.efforts.length - 1].km != null ? `${sys === "imperial" ? "mi" : "km"} and pace` : "minutes"} top={32}>
          <EffortBars efforts={visual.efforts} sys={sys} h={96} />
        </Section>
      )}

      {note && <CoachLine top={32}>{noteLine(note, sys)}</CoachLine>}

      {moved.length > 0 && (
        <Section name="What it moved">
          {moved.map((a) => (
            <Row key={a.leafId}>
              <span style={{ flex: 1 }}>{LEAF_BY_ID[a.leafId]?.label ?? a.leafId}</span>
              <span style={nums}>{score(a.fromPercentileRaw)} → {score(a.toPercentileRaw)} / 100</span>
            </Row>
          ))}
        </Section>
      )}

      {v.exercises.length > 0 && (
        <Section name="Exercises" aside={v.exercises.length}>
          <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
            {v.exercises.map((ex, i) => (
              <ExerciseBlock
                key={ex.entryId}
                ex={ex}
                superset={ex.superset != null && { starts: v.exercises[i - 1]?.superset !== ex.superset, ends: v.exercises[i + 1]?.superset !== ex.superset }}
                sys={sys}
                prev={item.prevLifts[ex.exerciseId]}
                starred={item.starred}
                onOpen={() => s.set({ exDetail: { kind: "strength", exerciseId: ex.exerciseId } })}
              />
            ))}
          </div>
        </Section>
      )}

      {v.cardio.length > 0 && (
        <Section name="Cardio" aside={v.cardio.length}>
          {v.cardio.map((c) => (
            <CardioRow key={c.cardioId} c={c} sys={sys} onOpen={() => s.set({ exDetail: { kind: "cardio", sessionId: item.id, cardioId: c.cardioId } })} />
          ))}
        </Section>
      )}

      {v.muscles.length > 0 && (
        <Section name="Muscle emphasis">
          {v.muscles.map((m) => (
            <Row key={m.group} style={{ minHeight: 26 }}>
              <span style={{ width: 84, flexShrink: 0, color: C.inkDust }}>{m.label}</span>
              <span style={{ flex: 1, display: "flex" }}>
                <span style={{ width: `${Math.max(2, (m.share / v.muscles[0].share) * 100)}%`, height: 6, borderRadius: 3, background: loadColor(m.share / v.muscles[0].share) }} />
              </span>
              <span style={{ ...nums, width: 34, textAlign: "right" }}>{Math.round(m.share * 100)}%</span>
            </Row>
          ))}
          <p style={{ ...labelStyle, margin: "10px 0 0" }}>
            Estimated emphasis across this session's work — the same attribution Peak uses to infer your strength.
          </p>
        </Section>
      )}
    </div>
  );
}

const SET_COLS = { ...nums, display: "grid", gridTemplateColumns: "28px 1fr 36px 72px 14px", gap: 8, alignItems: "center" } as const;
const KIND_WORD = { warmup: "warm-up", drop: "drop set", failure: "to failure" } as const;
const linkStyle = { width: "100%", display: "flex", alignItems: "center", gap: 8, padding: 0, background: "none", border: "none", textAlign: "left", color: C.ink, cursor: "pointer" } as const;
const Chevron = (): ReactNode => <span aria-hidden style={{ marginLeft: "auto", color: C.inkWorn, fontSize: 16, lineHeight: 1 }}>›</span>;

function ExerciseBlock({ ex, superset, sys, prev, starred, onOpen }: {
  ex: SessionExerciseRow;
  superset: { starts: boolean; ends: boolean } | false;
  sys: UnitSystem;
  prev?: SessionItem["prevLifts"][string];
  starred: string[];
  onOpen: () => void;
}) {
  const bodyweight = ex.sets[0]?.bodyweight ?? false;
  const lift = ex.log === "reps";
  const marks = setMarks(ex.sets);
  const row = (set: SessionSetRow, mark: string, star: boolean, key: string) => (
    <div key={key} style={{ ...SET_COLS, minHeight: 26, fontSize: 15, color: mark === "W" ? C.inkDust : C.ink }}>
      <span aria-label={set.kind ? KIND_WORD[set.kind] : undefined} style={{ color: C.inkWorn }}>{mark}</span>
      <span>{setLabel({ kg: set.weightKg, reps: set.reps, sec: set.sec, m: set.m }, set.bodyweight, sys, ex.perArm)}</span>
      <span style={{ color: C.inkDust }}>{set.rpe ?? ""}</span>
      <span style={{ textAlign: "right", color: C.inkDust }}>{lift && set.est1RM != null && mark !== "W" ? `${kgToDisplay(set.est1RM, sys, 0)} ${weightUnit(sys)}` : ""}</span>
      <span>{star && <span aria-label="best so far"><Star /></span>}</span>
    </div>
  );
  return (
    <div style={{ position: "relative" }}>
      {superset && <span aria-hidden style={{ position: "absolute", left: -14, top: superset.starts ? 4 : -32, bottom: superset.ends ? 4 : 0, width: 2, borderRadius: 1, background: C.ghost }} />}
      {superset && superset.starts && <div style={labelStyle}>Superset</div>}
      <button className="pk-press" onClick={onOpen} style={{ ...linkStyle, minHeight: 32 }}>
        <span style={{ fontSize: 16, fontWeight: 600 }}>{ex.name}</span>
        {ex.perArm && <PerArmBadge />}
        {bodyweight && lift && <BodyweightBadge />}
        <Chevron />
      </button>
      {ex.note && <p style={{ ...proseStyle, margin: "2px 0 0", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{ex.note}</p>}
      {lift && ex.sets.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <SetLadder sets={ex.sets.map((x) => ({ kg: x.weightKg, reps: x.reps }))} prev={prev?.sets} bodyweight={bodyweight} h={72} />
          {prev && <div style={{ ...labelStyle, ...nums, marginTop: 6 }}>Outline is the previous session.</div>}
        </div>
      )}
      <div style={{ ...SET_COLS, ...labelStyle, marginTop: 10 }}>
        <span>Set</span>
        <span>{lift ? "Load × reps" : "Done"}</span>
        <span>RPE</span>
        <span style={{ textAlign: "right" }}>{lift && "Est. 1RM"}</span>
        <span />
      </div>
      {ex.warmups.map((set, i) => row(set, "W", false, `w${i}`))}
      {ex.sets.map((set, i) => row(set, marks[i], starred.includes(`${ex.entryId}:${i}`), `${i}`))}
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
    <button className="pk-press" onClick={onOpen} style={{ ...linkStyle, ...nums, minHeight: 36, fontSize: 15 }}>
      <span>{parts.filter(Boolean).join(" · ")}</span>
      <Chevron />
    </button>
  );
}
