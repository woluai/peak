// Peak — STATS tab: what the body can do, graded. The figure beside the overall
// letter, then one row per stat with its bar and the points to its next grade.
// Composition and recovery sit below, ungraded.
import { useMemo } from "react";
import { usePeak } from "../store";
import { SCREEN_STYLE, contentPad } from "./layoutPresets";
import { C } from "../theme";
import { GhostButton, PrimaryButton, Section, labelStyle, nums, proseStyle } from "../components/ui";
import { Delta, GradeBar, Mark, points, testName, testTarget } from "../components/game";
import { CompositionSection, FlatMap, RecoveryRow, figureInput, hasWebGL2, toRegions } from "../components/BodyStrength";
import { CoachLine } from "../components/feed/visuals";
import { STATS, closestGrade, dataAt, gradeOf, nextGrade, standing, targetFor, testOpen, testStanding } from "../engine/game";
import { computeRecovery } from "../engine";
import { Figure3D } from "../viz/fit/Figure3D";
import { FIG_LOOK } from "../viz/fit/muscleFigure";
import { nowISO } from "../utils/date";

const FOUR_WEEKS = 28 * 86_400_000;
const FIRST_TESTS = ["strength.bench_1rm", "muscular_endurance.pushups_max", "aerobic.5k"];

export function Stats() {
  const s = usePeak();
  const { data } = s;
  const now = nowISO();
  const { overall, stats } = useMemo(() => standing(data), [data]);
  const was = useMemo(() => standing(dataAt(data, new Date(Date.now() - FOUR_WEEKS).toISOString())), [data]);
  const recovery = useMemo(() => computeRecovery(data, nowISO()), [data]);
  const figure = useMemo(() => figureInput(data.muscleEstimates), [data.muscleEstimates]);
  const gl = hasWebGL2();

  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        {/* ── Who you are now ── */}
        <div style={{ position: "relative", height: 318 }}>
          {gl ? (
            <Figure3D heat={figure.heat} untested={figure.untested} selected={[]} side={s.bodyView} onSide={(side) => s.set({ bodyView: side })} look={FIG_LOOK} width={342} height={318} shiftX={-64} />
          ) : (
            <div style={{ position: "absolute", right: 20, top: 8 }}><FlatMap view="front" regions={toRegions(data.muscleEstimates)} gl={false} width={130} /></div>
          )}
          <div style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
            <h1 style={{ margin: 0, fontSize: 13, fontWeight: 400, color: C.inkDust }}>Your stats</h1>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 10, marginTop: 28 }}>
              <Mark g={overall == null ? null : gradeOf(overall)} size={104} style={{ lineHeight: 0.8 }} />
              <div style={{ ...nums, fontSize: 13, lineHeight: "18px", color: C.inkDust }}>overall<br />{overall == null ? "no grade yet" : `${overall} / 100`}</div>
            </div>
          </div>
        </div>

        {overall == null && <FirstTests />}

        {/* ── The grades ── */}
        <Section name="Stats" aside={STATS.some(({ id }) => was.stats[id] != null) && "change in 4 weeks"} top={28}>
          {STATS.map(({ id, name }) => {
            const score = stats[id];
            const next = score == null ? null : nextGrade(score);
            const g = score == null ? null : gradeOf(score);
            const note = score == null ? "not tested" : next ? `${points(next.from - score)} to ${next.g}` : "top grade";
            return (
              <button
                key={id}
                className="pk-press"
                onClick={() => s.set({ statOpen: id })}
                aria-label={`${name}, ${g ? `grade ${g}, ${score} of 100, ` : ""}${note}`}
                style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 58, padding: 0, border: "none", background: "none", color: C.ink, textAlign: "left", cursor: "default" }}
              >
                <Mark g={g} size={30} style={{ width: 24 }} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 7 }}>
                    <span style={{ fontSize: 15, fontWeight: 600 }}>{name}</span>
                    <span style={{ ...labelStyle, ...nums }}>{note}</span>
                  </span>
                  <GradeBar score={score} was={was.stats[id]} />
                </span>
                <span style={{ width: 34, textAlign: "right" }}>
                  <span style={{ ...nums, display: "block", fontSize: 15, fontWeight: 600, color: C.ink }}>{score}</span>
                  {score != null && <Delta now={score} was={was.stats[id]} />}
                </span>
              </button>
            );
          })}
        </Section>

        <NextGrade now={now} />

        <CompositionSection />
        <Section name="Recovery">
          <RecoveryRow snap={recovery} onOpen={() => s.set({ recoveryOpen: true })} />
        </Section>
      </div>
    </div>
  );
}

/** Before there is enough to grade: the three quickest tests, and how many are left. */
function FirstTests() {
  const s = usePeak();
  const left = FIRST_TESTS.filter((id) => s.data.leafScores[id]?.percentileRaw == null);
  const done = s.derived.headline.testedLeaves;
  return (
    <div style={{ marginTop: 20 }}>
      <p style={{ ...proseStyle, marginTop: 0 }}>
        {done >= 3 ? "Test a second stat for an overall grade." : `An overall grade needs three tests across two stats. You have ${done}.`} Logged training counts too.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
        {left.map((id) => <GhostButton key={id} onClick={() => s.openTest(id)}>{testName(id)}</GhostButton>)}
      </div>
    </div>
  );
}

/** The coach's one line: the closest grade and the step that gets there. */
function NextGrade({ now }: { now: string }) {
  const s = usePeak();
  const near = useMemo(() => closestGrade(s.data, now), [s.data]);
  const build = s.data.biometric?.build;
  if (!near || !build) return null;
  const at = testStanding(near.leafId, s.data, now)!;
  const next = nextGrade(at.score)!;
  const target = targetFor(near.leafId, next.from, build);
  const lead = `${near.stat.name} is ${points(near.gap)} from ${near.next}.`;
  if (!testOpen(at) || target == null) {
    return <CoachLine top={28}>{lead} Training moves it for now; the {testName(near.leafId).toLowerCase()} test opens when you're within reach.</CoachLine>;
  }
  return (
    <>
      <CoachLine top={28}>{lead} The closest step: {testTarget(near.leafId, target, s.data.unitSystem)}.</CoachLine>
      <PrimaryButton inline onClick={() => s.openTest(near.leafId)} style={{ marginTop: 16 }}>Take the {testName(near.leafId).toLowerCase()} test</PrimaryButton>
    </>
  );
}
