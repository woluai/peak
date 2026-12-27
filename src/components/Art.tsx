// Peak — the line drawings: a workout by its lift, a run, and the four meals. The lifts are stills of the
// animated figure (views/stills.ts makes them), so a list of workouts needs no 3D.

import type { CSSProperties } from "react";
import { C, radius } from "../theme";
import { IconDisc, WORKOUT_ICON } from "./Icon";
import { MuscleDisc } from "../viz/BodyMap";
import { EXERCISE_BY_ID } from "../data/exercises";
import { activityNoun, activityOf } from "../engine/sessionDetail";
import { findRoutine } from "../engine/game";
import type { MealId, RoutineDef, Session, WeeklyPlanItem, WorkoutType } from "../types";

const STILLS = import.meta.glob<string>("../viz/fit/stills/*.webp", { eager: true, query: "?url", import: "default" });
/** The heavier cut ("-s") is for small sizes, where a thin line would fade. */
const still = (id: string, cut: "" | "-s") => STILLS[`../viz/fit/stills/${id}${cut}.webp`];

/** What to draw for a workout: the exercises in it, or what kind of thing it is. */
export type ArtOf = { type: WorkoutType; exercises: string[]; noun?: string };
export const artOfItem = (item: WeeklyPlanItem, title: string, own: RoutineDef[]): ArtOf => ({ type: item.type, exercises: findRoutine(item.routineId, own)?.exercises.map((e) => e.exerciseId) ?? [], noun: activityNoun(title) });
export const artOfSession = (x: Session): ArtOf => ({ type: x.type, exercises: x.entries.map((e) => e.exerciseId), noun: activityOf(x) });
export const artOfRoutine = (r: RoutineDef): ArtOf => ({ type: "Gym", exercises: r.exercises.map((e) => e.exerciseId) });

/** The first of its exercises there's a drawing of. */
const drawn = ({ type, exercises, noun }: ArtOf) => exercises.find((id) => still(id, "")) ?? (type === "Cardio" && noun && !/^(ride|swim|row)$/.test(noun) ? "run" : undefined);

export const hasFigure = (of: ArtOf): boolean => !!drawn(of);

/** Large, on the card of what's up next. */
export function Figure({ of, small, style }: { of: ArtOf; small?: boolean; style?: CSSProperties }) {
  const id = drawn(of);
  return id ? <img src={still(id, small ? "-s" : "")} alt="" draggable={false} style={{ display: "block", objectFit: "contain", ...style }} /> : null;
}

/** Small, at the start of a row. */
export function ArtTile({ of, size = 56 }: { of: ArtOf; size?: number }) {
  const id = drawn(of), main = EXERCISE_BY_ID[of.exercises[0]];
  const tall = id === "pullup"; // mostly posts, so only its top half is shown
  return (
    <span aria-hidden style={{ display: "grid", placeItems: "center", flexShrink: 0, width: size, height: size, borderRadius: radius.lg, background: C.field, overflow: "hidden" }}>
      {id ? <img src={still(id, "-s")} alt="" draggable={false} style={{ display: "block", width: size * (tall ? 1 : 0.86), height: size * (tall ? 1 : 0.86), objectFit: tall ? "cover" : "contain", objectPosition: tall ? "50% 0" : undefined }} />
        : main ? <MuscleDisc ex={main} size={Math.round(size * 0.78)} />
        : <IconDisc name={WORKOUT_ICON[of.type]} size={Math.round(size * 0.64)} />}
    </span>
  );
}

/** A meal in the figure's own line: coral once there's something in it, an outline before. */
export function MealArt({ meal, on, size = 33 }: { meal: MealId; on?: boolean; size?: number }) {
  const food = on ? C.accent : "none", seed = on ? C.onAction : "none";
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={on ? C.focus : C.ghost} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", flexShrink: 0 }}>
      {meal === "breakfast" && <>
        <path d="M11 23c1.5-5.5 7-8 13-8s11.5 2.5 13 8z" fill={food} stroke="none" />
        <path d="M17 19.5l2.5-1M23 18l2.5.5M29.5 20l1.8.8" stroke={seed} strokeWidth="1.8" />
        <path d="M6 23.5h36c0 9.5-7 16.5-18 16.5S6 33 6 23.5ZM18 40.5h12M20 9c-1.5-1.5 1.5-3 0-5M28 9c-1.5-1.5 1.5-3 0-5" />
      </>}
      {meal === "lunch" && <>
        <circle cx="24" cy="24" r="18" /><circle cx="24" cy="24" r="12.5" strokeOpacity=".45" />
        <path d="M16 23c0-5 5-7.5 9-6 3 1 3.5 4 2 6.5-1.5 3-4 5-7 4.5-2.5-.3-4-2-4-5Z" fill={food} stroke="none" />
        <path d="M29 31c0-4 2-6.5 5-7M29 31c-2-1-4-1-6 0" />
      </>}
      {meal === "dinner" && <>
        <path d="M10 22h28v12.5a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5Z" fill={food} />
        <path d="M10 27H5M43 27h-5M8 22h32M12 22c.5-6 6-9 12-9s11.5 3 12 9M24 13V9.5M21.5 9.5h5" />
      </>}
      {meal === "snacks" && <path d="M24 16c-3-2.5-7-2.5-10 .3C9 21 11 33 17 39c2.3 2 4.5.5 7 .5s4.7 1.5 7-.5c6-6 8-18 3-22.7-3-2.8-7-2.8-10-.3Zm0 0c0-4 1.5-7.5 5-9" fill={food} />}
    </svg>
  );
}

/** A ring that fills. Several share one svg. */
export const Ring = ({ at, r, w, share, color }: { at: number; r: number; w: number; share: number; color: string }) => {
  const round = 2 * Math.PI * r;
  return <>
    <circle cx={at} cy={at} r={r} fill="none" stroke={C.overlay} strokeWidth={w} />
    {share > 0 && <circle cx={at} cy={at} r={r} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={`${share * round} ${round}`} transform={`rotate(-90 ${at} ${at})`} />}
  </>;
};
