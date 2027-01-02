// Peak — one exercise, or runs like one of yours: the lift, its rank in a row, how its numbers have moved,
// your bests, every time you did it and the muscles it works. The why is behind the ⓘ.

import { useMemo, useState, type ReactNode } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { Chip, GhostButton, Info, Row, Section, labelStyle, nums, proseStyle } from "./ui";
import { GearMenu } from "./ExerciseCard";
import { ExerciseForm } from "./ExerciseForm";
import { menuButton } from "./Menu";
import { Page } from "./Page";
import { Mark, R } from "./game";
import { plain } from "./list";
import { gapText, liftText } from "./Standards";
import { Icon } from "./Icon";
import { BestMark, BodyLoad } from "./feed/visuals";
import { axisOf, figKm, fmtShort, joinFig, setsLine } from "./feed/format";
import { LiftPanel, canShowLift } from "../viz/LiftPanel";
import { Trend } from "../viz/Trend";
import { buildMusclesWorked, monthAhead } from "../engine/exerciseDetail";
import { gradeOf, nextGrade, testsOf } from "../engine/game";
import { buildCohort } from "../engine";
import { bodyweightOf, kgAtScore } from "../engine/ranks";
import { bestOf, effortsLike, effortsOf, metricsFor, recordsIn, repBests, type Effort, type Metric } from "../engine/lifts";
import { EXERCISE_BY_ID } from "../data/exercises";
import { standardFor, typicalKg, whyNoStandard } from "../data/distributions/strength";
import { exerciseSubtitle, gearFor, isPerArm, logKindOf } from "../data/exerciseCatalog";
import { movementOf } from "../data/movements";
import { loadToDisplay, weightUnit } from "../units";
import { Z_INDEX } from "../constants/ui";
import type { ExerciseDef, LogKind } from "../types";

const FIRST = 5; // rows of history before "All"

export function ExerciseDetail() {
  const { exDetail: spec } = usePeak();
  return !spec ? null : spec.kind === "cardio" ? <Runs key={spec.cardioId} id={spec.cardioId} /> : <Exercise key={spec.exerciseId} id={spec.exerciseId} />;
}

const Shell = ({ title, sub, aside, children }: { title: string; sub?: string; aside?: ReactNode; children: ReactNode }) => {
  const s = usePeak();
  return (
    <Page z={Z_INDEX.exerciseDetail} onBack={() => s.set({ exDetail: null })} title={title} sub={sub} aside={aside}>{children}</Page>
  );
};

function Exercise({ id }: { id: string }) {
  const s = usePeak();
  const { data } = s;
  const [editing, setEditing] = useState(false);
  const ex = EXERCISE_BY_ID[id], movement = movementOf(id);
  const log = logKindOf(ex);
  const efforts = useMemo(() => effortsOf(id, data.sessions), [id, data.sessions]);
  const metrics = useMemo(() => metricsFor(log, efforts), [log, efforts]);
  const muscles = ex ? buildMusclesWorked(ex) : [];
  const figure = canShowLift(id), reps = !!ex && log === "reps", standard = reps && !!standardFor(id);
  const tests = ex && !standard ? testsOf(data, ex.id) : []; // one letter a page
  return (
    <>
      <Shell title={movement?.name ?? ex?.name ?? id} sub={ex && exerciseSubtitle(ex)} aside={ex && <>
        <Info title="This exercise">
          {reps && !standard && <p style={proseStyle}>{whyNoStandard(ex)}</p>}
          {standard && <p style={proseStyle}>Your rank compares you with people who train, of your sex, height and age. Tap it for what each letter takes.</p>}
          {muscles.length > 0 && <p style={proseStyle}>Works {muscles.map((m) => m.label.toLowerCase()).join(", ")}.</p>}
          {metrics.length > 0 && <p style={proseStyle}>{reps && metrics[0].name === "Est. 1RM" && "Est. 1RM is weight × (1 + reps ÷ 30). "}A dashed line on the chart is a month ahead at your recent pace.</p>}
        </Info>
        {ex.custom && !ex.archived && <GhostButton onClick={() => setEditing(true)} style={{ margin: "-2px 0" }}>Edit</GhostButton>}
      </>}>
        {movement && <GearMenu name={movement.name} of={gearFor(id)} on={id} onPick={(exerciseId) => s.set({ exDetail: { kind: "strength", exerciseId } })} align="left" style={{ ...menuButton, marginTop: 12 }} />}
        {figure && <div style={{ margin: `${movement ? 16 : 8}px -24px 0` }}><LiftPanel exerciseId={id} height={280} /></div>}
        {standard && <Standing ex={ex!} />}
        {tests.map((t) => (
          <Row key={t.leafId}>
            <span style={{ flex: 1, color: C.inkDust }}>{t.stat.name}</span>
            <span style={nums}><R g={gradeOf(t.score)} />&nbsp; {t.score}</span>
          </Row>
        ))}
        {metrics.length ? (
          <Log log={log} metrics={metrics} efforts={efforts} perArm={!!ex && isPerArm(ex)} />
        ) : (
          !figure && !standard && <p style={{ ...proseStyle, marginTop: 24 }}>Not done yet</p>
        )}
        {muscles.length > 0 && <div style={{ display: "flex", justifyContent: "center", marginTop: 40 }}><BodyLoad muscles={muscles} w={metrics.length ? 112 : 132} edge={C.ground} /></div>}
      </Shell>
      {editing && <ExerciseForm id={id} onClose={() => setEditing(false)} />}
    </>
  );
}

/** One row that opens the lift's standards: your letter and how far the next one is.
 *  Never done, it's what people like you lift. */
function Standing({ ex }: { ex: ExerciseDef }) {
  const s = usePeak();
  const build = s.data.biometric?.build, sys = s.data.unitSystem;
  if (!build) return null;
  const who = buildCohort(build), bw = bodyweightOf(build), r = s.derived.lifts[ex.id];
  const next = r && nextGrade(r.score);
  return (
    <button type="button" className="pk-press" onClick={() => s.set({ standards: [ex.id] })} style={{ ...plain, ...nums, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 56, marginTop: 12, fontSize: 16 }}>
      {r && <Mark g={gradeOf(r.score)} size={34} />}
      <span style={{ flex: 1, color: C.inkDust }}>{!r ? "Typical" : next ? <>{gapText(ex, r, kgAtScore(ex.id, next.from, who)!, bw, sys)} to <R g={next.g} /></> : "Top rank"}</span>
      {!r && <span style={{ fontWeight: 600 }}>{liftText(ex, typicalKg(ex.id, who)!, bw, sys, "target")}</span>}
      <span style={{ color: C.ghost, marginRight: -5 }}><Icon name="right" size={20} /></span>
    </button>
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
  const open = (id: string) => s.set({ exDetail: null, muscles: null, sessionDetailId: id }); // the pages that would cover it

  return (
    <>
      {metrics.length > 1 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 20 }}>
          {metrics.map((x, i) => <Chip key={x.name} active={i === at} onClick={() => setPicked(i)}>{x.name}</Chip>)}
        </div>
      )}
      <div style={{ marginTop: 16 }}>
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
        <Section name="Rep records">
          {reps.map((r) => <Best key={r.reps} what={`${r.reps} rep${r.reps === 1 ? "" : "s"}`} value={`${loadToDisplay(r.kg, sys).toLocaleString()}\u00a0${weightUnit(sys)}`} at={r.at} onClick={() => open(r.id)} />)}
        </Section>
      )}

      <Section name="History">
        {efforts.slice(0, all ? undefined : FIRST).map((e) => (
          <button key={e.id} type="button" className="pk-press" onClick={() => open(e.id)} style={{ ...plain, ...nums, display: "block", width: "100%", minHeight: 40, padding: "6px 0", fontSize: 16, lineHeight: "22px" }}>
            <span style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
              <span style={{ minWidth: 76, whiteSpace: "nowrap", color: C.inkDust }}>{fmtShort(e.at)}{records.has(e.id) && <> <BestMark size={16} label="Record" /></>}</span>
              <span style={{ flex: 1, minWidth: 0, textAlign: "right" }}>{setsLine(e.sets, sys, perArm)}</span>
            </span>
            {e.note && <span style={{ display: "block", color: C.inkWorn, overflowWrap: "anywhere" }}>{e.note}</span>}
          </button>
        ))}
        {!all && efforts.length > FIRST && <GhostButton onClick={() => setAll(true)} style={{ marginTop: 8 }}>All {efforts.length}</GhostButton>}
      </Section>
    </>
  );
}

const Best = ({ what, value, at, onClick }: { what: string; value: string; at: string; onClick: () => void }) => (
  <button type="button" className="pk-press" onClick={onClick} style={{ ...plain, ...nums, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 36, fontSize: 16 }}>
    <span style={{ flex: 1, color: C.inkDust }}>{what}</span>
    <span style={{ fontWeight: 600 }}>{value}</span>
    <span style={{ ...labelStyle, minWidth: 52, textAlign: "right" }}>{fmtShort(at)}</span>
  </button>
);
