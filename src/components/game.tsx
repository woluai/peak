// Peak — the parts stats and ranks are drawn with (DESIGN.md → Ranks), and the words for objectives and test results.

import type { CSSProperties, ReactNode } from "react";
import { C, RANK_COLORS } from "../theme";
import { heroNum, nums } from "./ui";
import { GRADES, nextGrade, stepOf, type Letter } from "../engine/game";
import { LEAF_BY_ID } from "../data/capabilityTree";
import { EXERCISE_BY_ID } from "../data/exercises";
import { fmtClock, fmtHeight, kgToDisplay, lengthUnit, loadToDisplay, metersToLengthDisplay, weightUnit } from "../units";
import { bodyMeasureOf, type BodyMeasure } from "../engine/goalLadder";
import type { Range } from "../engine/composition";
import type { BuildSnapshot, GoalV3, LeafId, Objective, UnitSystem } from "../types";

const WIDTHS = GRADES.map((x, i) => (GRADES[i + 1]?.from ?? 100) - x.from);

/** 0–100 cut at the rank lines: ramp colour up to the score, ghost after, a tick for where it was. */
export function GradeBar({ score, was, h = 6, letters }: { score: number | null; was?: number | null; h?: number; letters?: boolean }) {
  const at = score == null ? -1 : stepOf(score);
  return (
    <div role="img" aria-label={score == null ? "Not tested" : `${score} of 100, rank ${GRADES[at].g}${was != null ? `, was ${was}` : ""}`}>
      <div style={{ position: "relative", display: "flex", gap: 2 }}>
        {GRADES.map((x, i) => (
          <div key={x.g} style={{ flex: WIDTHS[i], height: h, borderRadius: 3, background: C.hair, overflow: "hidden" }}>
            <div style={{ width: `${score == null ? 0 : Math.max(0, Math.min(1, (score - x.from) / WIDTHS[i])) * 100}%`, height: "100%", background: RANK_COLORS[Math.max(0, at)] }} />
          </div>
        ))}
        {was != null && was !== score && <div style={{ position: "absolute", top: -2, bottom: -2, left: `${was}%`, width: 1.5, background: C.inkDust }} />}
      </div>
      {letters && (
        <div aria-hidden style={{ display: "flex", gap: 2, marginTop: 6 }}>
          {GRADES.map((x, i) => <span key={x.g} style={{ flex: WIDTHS[i], fontSize: 13, fontWeight: i === at ? 600 : 430, color: i === at ? RANK_COLORS[i] : C.inkWorn }}>{x.g}</span>)}
        </div>
      )}
    </div>
  );
}

/** A rank letter in its own colour. */
export const rankColor = (g: Letter): string => RANK_COLORS[GRADES.findIndex((x) => x.g === g)];
export function Mark({ g, size, dim, style }: { g: Letter | null; size: number; dim?: boolean; style?: CSSProperties }) {
  return <span style={{ ...heroNum(size), display: "inline-block", fontWeight: 700, color: g == null || dim ? C.ghost : rankColor(g), ...style }}>{g ?? "–"}</span>;
}

/** A rank letter inside a sentence or a row. */
export const R = ({ g, style }: { g: Letter | null; style?: CSSProperties }) => <span style={{ flexShrink: 0, fontWeight: 700, color: g ? rankColor(g) : C.inkDust, ...style }}>{g ?? "–"}</span>;

/** What each rank takes, S first: the ones reached are ticked, the next one is larger with what's left to do.
 *  `score` is null when there's no result yet. */
export function Ladder({ score, value, left, aside }: { score: number | null; value: (from: number) => string; left?: string; aside?: (g: Letter) => string }) {
  const step = score == null ? -1 : stepOf(score);
  return (
    <>
      {[...GRADES].reverse().map((x) => {
        const i = GRADES.indexOf(x);
        const done = i <= step, isNext = i === step + 1 && score != null;
        return (
          <div key={x.g} style={{ position: "relative", display: "flex", alignItems: "center", gap: 12, height: isNext ? 64 : 48 }}>
            {isNext && <span style={{ position: "absolute", left: -12, top: 12, bottom: 12, width: 2, borderRadius: 1, background: C.accent }} />}
            <Mark g={x.g} size={isNext ? 34 : 24} style={{ width: 30 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ ...nums, fontSize: isNext ? 22 : 16, fontWeight: isNext ? 600 : 500, color: isNext ? C.ink : done ? C.inkDust : C.inkWorn }}>{i ? value(x.from) : "Where everyone starts"}</div>
              {isNext && left && <div style={{ ...nums, fontSize: 14, color: C.inkDust, marginTop: 2 }}>{left}</div>}
            </div>
            {aside && i > 0 && <span style={{ ...nums, fontSize: 14, color: C.inkWorn }}>{aside(x.g)}</span>}
            {done && <span role="img" aria-label="Reached" style={{ fontSize: 15, color: C.ink }}>✓</span>}
          </div>
        );
      })}
    </>
  );
}

/** An objective is met or it isn't. */
export const Check = ({ on, size = 20 }: { on: boolean; size?: number }) => (
  <span role="img" aria-label={on ? "Met" : "Not met yet"} style={{ width: size, height: size, borderRadius: size / 2, flexShrink: 0, boxSizing: "border-box", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.6, lineHeight: 1, background: on ? C.accent : "transparent", border: on ? "none" : `1.5px solid ${C.ghost}`, color: C.onAction }}>
    {on ? "✓" : ""}
  </span>
);

/** Change since an earlier score. */
export const Delta = ({ now, was }: { now: number | null; was: number | null }) => {
  if (now == null) return null;
  const text = was == null ? "new" : now === was ? "same" : now > was ? `+${now - was}` : `−${was - now}`;
  return <span style={{ ...nums, fontSize: 14, color: was != null && now > was ? C.inkDust : C.inkWorn }}>{text}</span>;
};

/** The back row at the top of a full page. */
export function BackRow({ label, onClick, aside }: { label: string; onClick: () => void; aside?: ReactNode }) {
  return (
    <div style={{ flexShrink: 0, padding: "54px 24px 8px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <button className="pk-press" onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 6, height: 32, margin: "0 0 0 -4px", padding: "0 4px", border: "none", background: "none", color: C.inkDust, fontSize: 15, cursor: "default" }}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden><path d="M10 4L6 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {label}
      </button>
      {aside}
    </div>
  );
}

/** The app's one authored reveal: a rank just earned takes the whole screen. Tap anywhere to go on. */
export function GradeUp({ g, kicker, line, sub, onDone }: { g: Letter; kicker: string; line: string; sub?: ReactNode; onDone: () => void }) {
  return (
    <button
      autoFocus
      onClick={onDone}
      style={{ position: "absolute", inset: 0, zIndex: 1, display: "flex", flexDirection: "column", overflow: "hidden", padding: "72px 24px 48px", border: "none", outline: "none", background: C.ground, color: C.ink, textAlign: "left", cursor: "default" }}
    >
      <span className="pk-reveal-text" style={{ fontSize: 16, color: C.inkDust }}>{kicker}</span>
      <span className="pk-reveal-letter" style={{ flex: 1, display: "flex", alignItems: "center", marginLeft: -10 }}><Mark g={g} size={470} style={{ lineHeight: 0.75 }} /></span>
      <span className="pk-reveal-text" style={{ fontSize: 28, lineHeight: "34px", fontWeight: 600, letterSpacing: "-0.01em" }}>{line}</span>
      {sub && <span className="pk-reveal-more" style={{ ...nums, fontSize: 15, lineHeight: "22px", color: C.inkDust, marginTop: 10 }}>{sub}</span>}
      <span className="pk-reveal-more" style={{ marginTop: 26, fontSize: 15, color: C.inkWorn }}>Tap to continue</span>
    </button>
  );
}

// ── Words ────────────────────────────────────────────────────────────────────
export const points = (n: number) => `${n} ${n === 1 ? "point" : "points"}`;
/** "9 points to B", or "at the top" at S. */
export const toNext = (score: number): string => {
  const next = nextGrade(score);
  return next ? `${points(next.from - score)} to ${next.g}` : "at the top rank";
};

/** "8 in one set", "6 reps at 80 kg", "3 sets of 8". */
export function objectiveText(o: Objective, sys: UnitSystem): string {
  if (o.sets > 1) return `${o.sets} sets of ${o.reps}`;
  const bodyweight = EXERCISE_BY_ID[o.exerciseId]?.isBodyweight;
  if (o.kg == null) return `${o.reps} in one set`;
  return `${o.reps} ${o.reps === 1 ? "rep" : "reps"} at ${bodyweight ? "+" : ""}${loadToDisplay(o.kg, sys)}\u00a0${weightUnit(sys)}`;
}

const TEST_NAME: Record<LeafId, string> = {
  "strength.bench_1rm": "Bench press", "strength.squat_1rm": "Back squat", "strength.deadlift_1rm": "Deadlift", "strength.ohp_1rm": "Overhead press",
  "muscular_endurance.pushups_max": "Push-ups", "muscular_endurance.pullups_max": "Pull-ups", "muscular_endurance.plank": "Plank",
  "aerobic.5k": "5\u00a0km", "aerobic.mile": "1\u00a0mile", "aerobic.10k": "10\u00a0km", "anaerobic.400m": "400\u00a0m", "anaerobic.sprint_repeats": "40 m repeats", "anaerobic.max_effort_60s": "60 s effort",
  "mobility.spine": "Sit and reach", "mobility.hip": "Hips", "mobility.shoulder": "Shoulders", "mobility.ankle": "Ankles",
};
/** A test's short name on chips and headings. */
export const testName = (leafId: LeafId): string => TEST_NAME[leafId] ?? LEAF_BY_ID[leafId]?.label ?? leafId;

/** "an E", "a D". */
export const aGrade = (g: Letter): string => `${"EAS".includes(g) ? "an" : "a"} ${g}`;

/** Who the targets are for: "a man of 31 at 178 cm". */
export const forWhom = (b: BuildSnapshot, sys: UnitSystem): string =>
  `${b.sex === "male" ? "a man" : b.sex === "female" ? "a woman" : "someone"} of ${b.ageYears} at ${fmtHeight(b.heightCm, sys)}`;

/** Lower results are better on the clock, apart from holds. */
export const lowerIsBetter = (leafId: LeafId): boolean => LEAF_BY_ID[leafId]?.unit === "sec" && !leafId.endsWith(".plank");

type As = "target" | "result";
const up = (v: number, as: As, dp = 0) => {
  const f = 10 ** dp;
  return as === "target" ? Math.ceil(v * f - 1e-6) / f : Math.round(v * f) / f;
};
/** A test's unit. "weight" and "fat" are the body's own, and go by their names. */
const unitOf = (leafId: LeafId): string => LEAF_BY_ID[leafId]?.unit ?? leafId;
/** A result in the unit it's shown in, rounded. Targets round toward the harder side,
 *  so hitting the number on screen always counts. */
function shown(leafId: LeafId, value: number, sys: UnitSystem, as: As): number {
  switch (unitOf(leafId)) {
    case "kg": return up(kgToDisplay(value, sys, 3), as);
    case "weight": return kgToDisplay(value, sys, 1); // your own, and neither way is the harder one
    case "fat": return Math.round(value * 10) / 10;
    case "sec": {
      if (!lowerIsBetter(leafId)) return up(value, as);
      const f = value < 20 ? 10 : 1; // sprints keep a decimal
      return (as === "target" ? Math.floor(value * f) : Math.round(value * f)) / f;
    }
    case "m": return inMeters(leafId) ? up(value, as, value < 20 ? 1 : 0) : up(metersToLengthDisplay(value, sys, 3), as);
    default: return up(value, as);
  }
}
const inMeters = (leafId: LeafId) => leafId === "power.med_ball_throw" || leafId === "anaerobic.max_effort_60s";

function withUnit(leafId: LeafId, v: number, sys: UnitSystem): string {
  switch (unitOf(leafId)) {
    case "kg": case "weight": return `${v}\u00a0${weightUnit(sys)}`;
    case "fat": return `${v}%`;
    case "sec": return v < 20 && lowerIsBetter(leafId) ? `${v.toFixed(1)}\u00a0s` : fmtClock(v);
    case "degree": return `${v}°`;
    case "m": return `${v}\u00a0${inMeters(leafId) ? "m" : lengthUnit(sys)}`;
    default: return String(v);
  }
}
/** A result on a test, or your weight or body fat, in human units. */
export const testValue = (leafId: LeafId, value: number, sys: UnitSystem, as: As = "result"): string => withUnit(leafId, shown(leafId, value, sys, as), sys);

/** A target as something to do: "5 km in 25:53 or faster", "39 push-ups in one set". */
export function testTarget(leafId: LeafId, value: number, sys: UnitSystem): string {
  const v = testValue(leafId, value, sys, "target");
  const name = testName(leafId);
  if (lowerIsBetter(leafId)) return `${name} in ${v} or faster`;
  switch (LEAF_BY_ID[leafId]?.unit) {
    case "kg": return `${name}, ${v} for one rep`;
    case "reps": return `${v} ${name.toLowerCase()} in one set`;
    case "sec": return `${name} for ${v}`;
    default: return `${name}, ${v}`;
  }
}

/** How far a result is from a target, as the two read on screen: "28 seconds", "3 reps", "8 kg". */
export function testGap(leafId: LeafId, value: number, target: number, sys: UnitSystem): string {
  const gap = Math.abs(shown(leafId, value, sys, "result") - shown(leafId, target, sys, "target"));
  const count = (word: string) => `${Math.round(gap * 10) / 10} ${word}${gap === 1 ? "" : "s"}`;
  switch (LEAF_BY_ID[leafId]?.unit) {
    case "sec": return gap < 60 ? count("second") : `${fmtClock(gap)} min`;
    case "reps": return count("rep");
    default: return withUnit(leafId, Math.round(gap * 10) / 10, sys);
  }
}

/** What a goal is called. One for your weight or body fat names itself, so it follows the unit. */
export function goalName(goal: GoalV3, sys: UnitSystem): string {
  const id = bodyMeasureOf(goal);
  return id ? `Get to ${testValue(id, goal.target!.targetQuantity!.value, sys)}${id === "fat" ? " body fat" : ""}` : goal.name;
}
/** "70 to 81 kg", "8 to 20%". */
export const rangeText = (id: BodyMeasure, [low, high]: Range, sys: UnitSystem, dp = 0): string =>
  id === "fat" ? `${low} to ${high}%` : `${kgToDisplay(low, sys, dp)} to ${kgToDisplay(high, sys, dp)}\u00a0${weightUnit(sys)}`;
/** "5 to 11 weeks". */
export const weeksText = ([low, high]: Range): string => (low === high ? `${low} ${low === 1 ? "week" : "weeks"}` : `${low} to ${high} weeks`);
