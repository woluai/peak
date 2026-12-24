// Peak — one exercise, or runs like one of yours: how its numbers have moved, your bests, the muscles
// it works, and every time you did it.

import { useMemo, useState, type ReactNode } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { Chip, GhostButton, Row, Section, nums, proseStyle } from "./ui";
import { ExerciseForm } from "./ExerciseForm";
import { Page } from "./Page";
import { R, testName } from "./game";
import { LinkRow, plain } from "./list";
import { LiftStanding } from "./Standards";
import { BodyLoad, Star } from "./feed/visuals";
import { axisOf, figKm, fmtDay, fmtShort, joinFig, setsLine } from "./feed/format";
import { LiftPanel, canShowLift } from "../viz/LiftPanel";
import { Trend } from "../viz/Trend";
import { buildMusclesWorked, monthAhead, type MuscleWorked } from "../engine/exerciseDetail";
import { gradeOf, testsOf } from "../engine/game";
import { bestOf, effortsLike, effortsOf, metricsFor, recordsIn, repBests, type Effort, type Metric } from "../engine/lifts";
import { EXERCISE_BY_ID } from "../data/exercises";
import { standardFor } from "../data/distributions/strength";
import { exerciseSubtitle, isPerArm, logKindOf } from "../data/exerciseCatalog";
import { loadToDisplay, weightUnit } from "../units";
import { Z_INDEX } from "../constants/ui";
import type { LogKind } from "../types";

const FIRST = 10; // rows of history before "Show all"

export function ExerciseDetail() {
  const { exDetail: spec } = usePeak();
  return !spec ? null : spec.kind === "cardio" ? <Runs key={spec.cardioId} id={spec.cardioId} /> : <Exercise key={spec.exerciseId} id={spec.exerciseId} />;
}

const Shell = ({ title, sub, aside, children }: { title: string; sub?: string; aside?: ReactNode; children: ReactNode }) => {
  const s = usePeak();
  return (
    <Page z={Z_INDEX.exerciseDetail} back="Back" onBack={() => s.set({ exDetail: null })} title={title} aside={aside}>
      {sub && <div style={{ fontSize: 15, lineHeight: "22px", color: C.inkDust }}>{sub}</div>}
      {children}
    </Page>
  );
};

function Exercise({ id }: { id: string }) {
  const s = usePeak();
  const { data } = s;
  const [editing, setEditing] = useState(false);
  const ex = EXERCISE_BY_ID[id];
  const log = logKindOf(ex);
  const efforts = useMemo(() => effortsOf(id, data.sessions), [id, data.sessions]);
  const metrics = useMemo(() => metricsFor(log, efforts), [log, efforts]);
  const muscles = ex ? buildMusclesWorked(ex) : [];
  const tests = ex ? testsOf(data, ex.id) : [];
  return (
    <>
      <Shell title={ex?.name ?? id} sub={ex && exerciseSubtitle(ex)} aside={ex?.custom && !ex.archived && <GhostButton onClick={() => setEditing(true)} style={{ margin: "-2px 0" }}>Edit</GhostButton>}>
        {canShowLift(id) && <div style={{ margin: "16px -24px 0" }}><LiftPanel exerciseId={id} height={280} /></div>}
        {ex && <div style={{ marginTop: 24 }}><LiftStanding ex={ex} /></div>}
        {ex && standardFor(id) && <div style={{ marginTop: 4 }}><LinkRow onClick={() => s.set({ standards: [id] })}>Strength standards</LinkRow></div>}
        {tests.map((t) => (
          <Row key={t.leafId}>
            <span style={{ flex: 1, color: C.inkDust }}>{testName(t.leafId)} for {t.stat.name.toLowerCase()}</span>
            <span style={nums}><R g={gradeOf(t.score)} />&nbsp; {t.score} / 100</span>
          </Row>
        ))}
        {metrics.length ? (
          <Log log={log} metrics={metrics} efforts={efforts} perArm={!!ex && isPerArm(ex)} />
        ) : (
          <p style={{ ...proseStyle, marginTop: 24 }}>Nothing logged yet. Your chart, records and past sets show up here once you've done it.</p>
        )}
        {muscles.length > 0 && <Muscles muscles={muscles} />}
      </Shell>
      {editing && <ExerciseForm id={id} onClose={() => setEditing(false)} />}
    </>
  );
}

const PLURAL: Record<string, string> = { run: "Runs", ride: "Rides", swim: "Swims", row: "Rows", walk: "Walks" };
function Runs({ id }: { id: string }) {
  const { data } = usePeak();
  const like = useMemo(() => effortsLike(id, data.sessions), [id, data.sessions]);
  if (!like) return null;
  const { noun, km, efforts } = like;
  return (
    <Shell title={`${PLURAL[noun] ?? "Cardio"}${km > 0 ? ` around ${joinFig(figKm(km, data.unitSystem))}` : ""}`}>
      <Log log="cardio" metrics={metricsFor("cardio", efforts).filter((m) => m.name !== "Distance").reverse()} efforts={efforts} />
    </Shell>
  );
}

// ── The numbers ──────────────────────────────────────────────────────────────
function Log({ log, metrics, efforts, perArm }: { log: LogKind; metrics: Metric[]; efforts: Effort[]; perArm?: boolean }) {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const [picked, setPicked] = useState(0);
  const [all, setAll] = useState(false);
  const at = Math.min(picked, metrics.length - 1), m = metrics[at];
  const axis = axisOf(m.unit, sys);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `axis` follows from the metric and the unit
  const points = useMemo(() => efforts.filter((e) => m.of(e) > 0).map((e) => ({ at: e.at, value: axis.of(m.of(e)) })).reverse(), [efforts, m, sys]);
  const reps = useMemo(() => (log === "reps" ? repBests(efforts) : []), [log, efforts]);
  const records = useMemo(() => recordsIn(efforts, log), [log, efforts]);
  const open = (id: string) => s.set({ exDetail: null, sessionDetailId: id });

  return (
    <>
      {metrics.length > 1 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 20 }}>
          {metrics.map((x, i) => <Chip key={x.name} active={i === at} onClick={() => setPicked(i)}>{x.name}</Chip>)}
        </div>
      )}
      <div style={{ marginTop: 20 }}>
        <Trend key={m.name} points={points} axis={axis} ahead={at || m.lower ? null : monthAhead(points)} label={`${m.name} over time`} />
      </div>

      {efforts.length > 1 && (
        <Section name="Records">
          {metrics.map((x) => {
            const best = bestOf(x, efforts), a = axisOf(x.unit, sys);
            return best && <Best key={x.name} what={x.best} value={joinFig(a.fig(a.of(best.value)))} at={best.effort.at} onClick={() => open(best.effort.id)} />;
          })}
        </Section>
      )}
      {reps.length > 1 && (
        <Section name="Heaviest for each number of reps">
          {reps.map((r) => <Best key={r.reps} what={`${r.reps} rep${r.reps === 1 ? "" : "s"}`} value={`${loadToDisplay(r.kg, sys).toLocaleString()}\u00a0${weightUnit(sys)}`} at={r.at} onClick={() => open(r.id)} />)}
        </Section>
      )}

      <Section name="History" aside={`${efforts.length} workout${efforts.length === 1 ? "" : "s"}`}>
        {efforts.slice(0, all ? undefined : FIRST).map((e) => (
          <button key={e.id} type="button" className="pk-press" onClick={() => open(e.id)} style={{ ...plain, display: "block", width: "100%", padding: "7px 0" }}>
            <span style={{ ...nums, display: "flex", alignItems: "baseline", gap: 6, fontSize: 16, lineHeight: "21px", fontWeight: 560 }}>{fmtDay(e.at)}{records.has(e.id) && <span role="img" aria-label="Record"><Star /></span>}</span>
            <span style={{ ...nums, display: "block", fontSize: 15, lineHeight: "22px", color: C.inkDust }}>{setsLine(e.sets, sys, perArm)}</span>
            {e.note && <span style={{ display: "block", fontSize: 15, lineHeight: "22px", color: C.inkWorn, overflowWrap: "anywhere" }}>{e.note}</span>}
          </button>
        ))}
        {!all && efforts.length > FIRST && <GhostButton onClick={() => setAll(true)} style={{ marginTop: 10 }}>Show all {efforts.length}</GhostButton>}
      </Section>
    </>
  );
}

const Best = ({ what, value, at, onClick }: { what: string; value: string; at: string; onClick: () => void }) => (
  <button type="button" className="pk-press" onClick={onClick} style={{ ...plain, ...nums, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 36, fontSize: 16 }}>
    <span style={{ flex: 1, color: C.inkDust }}>{what}</span>
    <span style={{ fontWeight: 600 }}>{value}</span>
    <span style={{ minWidth: 52, textAlign: "right", fontSize: 14, color: C.inkWorn }}>{fmtShort(at)}</span>
  </button>
);

const sentence = (s: string) => s[0] + s.slice(1).toLowerCase();
function Muscles({ muscles }: { muscles: MuscleWorked[] }) {
  return (
    <Section name="Muscles worked">
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 20 }}>
        <div style={{ ...nums, flex: 1, minWidth: 0 }}>
          {muscles.map((m) => (
            <div key={m.group} style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 16, lineHeight: "22px" }}>{m.label} <span style={{ color: C.inkDust }}>{Math.round(m.share * 100)}%</span></div>
              {m.regions.length > 1 && <div style={{ fontSize: 14, lineHeight: "19px", color: C.inkWorn }}>{m.regions.map((r, i) => `${i ? r.label.toLowerCase() : sentence(r.label)} ${Math.round(r.share * 100)}%`).join(", ")}</div>}
            </div>
          ))}
        </div>
        <BodyLoad muscles={muscles} w={72} edge={C.ground} />
      </div>
    </Section>
  );
}
