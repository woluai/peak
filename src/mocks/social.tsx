// Shared cast, posts and small parts for the social mocks, so every screen shows the
// same people and numbers. Everyone but Alex is invented, and so are their workouts,
// comments and routes. Units: km, minutes, kg.
import type { CSSProperties } from "react";
import type { Effort, LadderSet } from "../engine/feed";
import type { SessionMuscleShare } from "../engine/sessionDetail";
import { T, font } from "./screens/direction";

export type PersonId = "alex" | "maya" | "jordan" | "sam" | "priya" | "theo";
export type Person = { id: PersonId; name: string; initials: string; training: string; followers: number; following: number; weeks: number[] };

/** `weeks` = minutes trained in each of the last 8 weeks, oldest first, current week last. */
export const PEOPLE: Record<PersonId, Person> = {
  alex: { id: "alex", name: "Alex Rivera", initials: "AR", training: "Marathon, Apr 11", followers: 12, following: 5, weeks: [44, 38, 60, 52, 95, 117, 132, 158] },
  maya: { id: "maya", name: "Maya Chen", initials: "MC", training: "Half marathon, Feb 28", followers: 86, following: 64, weeks: [205, 220, 190, 240, 255, 210, 265, 248] },
  jordan: { id: "jordan", name: "Jordan Blake", initials: "JB", training: "Bench press 110 kg", followers: 41, following: 38, weeks: [180, 175, 232, 236, 174, 240, 238, 176] },
  sam: { id: "sam", name: "Sam Okafor", initials: "SO", training: "Five strict muscle-ups", followers: 58, following: 47, weeks: [135, 140, 90, 145, 135, 180, 140, 135] },
  priya: { id: "priya", name: "Priya Nair", initials: "PN", training: "First 10K", followers: 9, following: 14, weeks: [0, 48, 60, 55, 72, 80, 66, 84] },
  theo: { id: "theo", name: "Theo Lindqvist", initials: "TL", training: "Riding through winter", followers: 33, following: 29, weeks: [160, 210, 195, 0, 120, 230, 205, 60] },
};

export type Comment = { by: PersonId; at: string; text: string };
export type ExerciseLine = { name: string; sets: LadderSet[]; prev?: LadderSet[]; bodyweight?: boolean };
export type Post = {
  id: string; by: PersonId; title: string; when: string; place?: string; caption?: string;
  /** Three headline figures, ready for the Stats row. */
  stats: { label: string; value: string; unit?: string }[];
  best?: string; likedBy: PersonId[]; likes: number; liked?: boolean; comments: Comment[];
} & (
  | { kind: "run" | "ride"; km: number; min: number; route: number; splits: number[]; efforts: Effort[] }
  | { kind: "strength"; min: number; exercises: ExerciseLine[]; muscles: SessionMuscleShare[] }
);

const reps = (...r: number[]): LadderSet[] => r.map((n) => ({ kg: null, reps: n }));
const at = (kg: number, ...r: number[]): LadderSet[] => r.map((n) => ({ kg, reps: n }));
const past = (...e: [km: number, min: number][]): Effort[] => e.map(([km, min], i) => ({ id: `e${i}`, at: "", title: "", km, min }));
const m = (group: SessionMuscleShare["group"], label: string, share: number): SessionMuscleShare => ({ group, label, share });

/** Newest first. "Now" is Sat Dec 19 2026, 10:40, just after Alex's long run. */
export const POSTS: Post[] = [
  {
    id: "alex-long", by: "alex", kind: "run", title: "Long run", when: "Today 09:00", place: "park",
    km: 13.2, min: 80, route: 1, splits: [372, 368, 365, 362, 360, 361, 366, 364, 362, 358, 361, 366, 365],
    stats: [{ label: "Distance", value: "13.2", unit: "km" }, { label: "Time", value: "1 h 20" }, { label: "Pace", value: "6:04", unit: "/km" }],
    efforts: past([11, 67], [5.1, 31], [12, 72], [6.2, 38], [13.2, 80]),
    best: "Longest run so far: 13.2 km, up from 12.0 km", likedBy: [], likes: 0, comments: [],
  },
  {
    id: "maya-21k", by: "maya", kind: "run", title: "Saturday long run", when: "Today 07:40", place: "canal path",
    caption: "Cold, flat, quiet. Legs were fine until 18.",
    km: 21.1, min: 112, route: 2, splits: [326, 322, 320, 318, 317, 316, 318, 315, 314, 316, 315, 317, 314, 316, 315, 317, 318, 322, 324, 325, 322],
    stats: [{ label: "Distance", value: "21.1", unit: "km" }, { label: "Time", value: "1 h 52" }, { label: "Pace", value: "5:18", unit: "/km" }],
    efforts: past([16, 86], [10, 52], [18, 97], [8, 41], [19, 102], [21.1, 112]),
    best: "Longest run so far: 21.1 km, up from 19.0 km", likedBy: ["alex", "jordan", "priya"], likes: 14, liked: true,
    comments: [
      { by: "jordan", at: "09:52", text: "That pace for 21 km is no joke." },
      { by: "priya", at: "10:05", text: "Did you carry water?" },
      { by: "maya", at: "10:11", text: "One bottle. It was gone by km 14." },
    ],
  },
  {
    id: "jordan-push", by: "jordan", kind: "strength", title: "Push day", when: "Fri Dec 18 · 18:20", place: "gym", min: 58,
    caption: "Paused every rep on the last two sets.",
    stats: [{ label: "Time", value: "58", unit: "min" }, { label: "Sets", value: "16" }, { label: "Volume", value: "6,895", unit: "kg" }],
    exercises: [
      { name: "Bench press", sets: [...at(90, 5, 5, 5), ...at(85, 7, 6)], prev: at(87.5, 5, 5, 5, 4, 4) },
      { name: "Overhead press", sets: at(45, 8, 8, 8, 8), prev: at(45, 8, 8, 7, 7) },
      { name: "Incline dumbbell press", sets: at(48, 10, 10, 10, 10), prev: at(44, 10, 10, 10, 10) },
      { name: "Triceps pushdown", sets: at(30, 12, 12, 12), prev: at(30, 12, 12, 10) },
    ],
    muscles: [m("chest", "Chest", 0.42), m("front_delt", "Front delts", 0.26), m("triceps", "Triceps", 0.24), m("side_delt", "Side delts", 0.08)],
    best: "Best bench press: est. 1RM 105 kg, up from 102 kg", likedBy: ["sam", "maya"], likes: 9,
    comments: [{ by: "sam", at: "Fri 19:40", text: "110 by February." }],
  },
  {
    id: "sam-muscleup", by: "sam", kind: "strength", title: "Muscle-up practice", when: "Fri Dec 18 · 07:10", place: "park", min: 45,
    caption: "Three in a row. Slow transition drills did it.",
    stats: [{ label: "Time", value: "45", unit: "min" }, { label: "Sets", value: "10" }, { label: "Reps", value: "75" }],
    exercises: [
      { name: "Strict muscle-up", bodyweight: true, sets: reps(3, 2, 2, 1), prev: reps(2, 2, 1, 1) },
      { name: "Strict pull-up", bodyweight: true, sets: reps(10, 9, 8), prev: reps(10, 8, 8) },
      { name: "Dip", bodyweight: true, sets: reps(15, 13, 12), prev: reps(14, 13, 11) },
    ],
    muscles: [m("lat", "Lats", 0.34), m("triceps", "Triceps", 0.22), m("biceps", "Biceps", 0.18), m("chest", "Chest", 0.16), m("forearms", "Forearms", 0.1)],
    best: "Best muscle-up set: 3 reps, up from 2", likedBy: ["alex", "jordan", "theo"], likes: 21, liked: true,
    comments: [
      { by: "alex", at: "Fri 08:30", text: "How long did the transition take you?" },
      { by: "sam", at: "Fri 08:41", text: "About six weeks of band drills, twice a week." },
    ],
  },
  {
    id: "priya-5k", by: "priya", kind: "run", title: "5K, no walking", when: "Thu Dec 17 · 18:30", place: "riverside",
    caption: "First one without stopping!",
    km: 5, min: 36.5, route: 3, splits: [446, 440, 438, 436, 430],
    stats: [{ label: "Distance", value: "5.0", unit: "km" }, { label: "Time", value: "36:30" }, { label: "Pace", value: "7:18", unit: "/km" }],
    efforts: past([3, 24], [3.5, 28], [4, 31], [4.2, 32], [5, 36.5]),
    best: "Fastest run so far: 7:18 /km, was 7:37 /km", likedBy: ["maya", "alex", "sam"], likes: 11, liked: true,
    comments: [{ by: "maya", at: "Thu 19:02", text: "And the last km was your fastest." }],
  },
  {
    id: "alex-muscleup", by: "alex", kind: "strength", title: "Muscle-up prep", when: "Tue Dec 15 · 07:00", place: "home", min: 40,
    stats: [{ label: "Time", value: "40", unit: "min" }, { label: "Sets", value: "9" }, { label: "Goblet squat", value: "14", unit: "kg" }],
    exercises: [
      { name: "Strict pull-up", bodyweight: true, sets: reps(7, 7, 6), prev: reps(6, 6, 5) },
      { name: "Dip", bodyweight: true, sets: reps(11, 10, 9), prev: reps(10, 9, 8) },
      { name: "Goblet squat", sets: at(14, 10, 10, 10), prev: at(12, 10, 10, 10) },
    ],
    muscles: [m("lat", "Lats", 0.3), m("triceps", "Triceps", 0.2), m("biceps", "Biceps", 0.18), m("chest", "Chest", 0.14), m("quads", "Quads", 0.12), m("glutes", "Glutes", 0.06)],
    best: "Best dip set: 11 reps, up from 10", likedBy: ["sam", "maya"], likes: 6,
    comments: [{ by: "sam", at: "Tue 08:12", text: "Every set up. Keep the last rep clean." }],
  },
  {
    id: "theo-ride", by: "theo", kind: "ride", title: "Sunday ride", when: "Sun Dec 13 · 10:15", place: "coast road",
    km: 42, min: 105, route: 4, splits: [],
    stats: [{ label: "Distance", value: "42.0", unit: "km" }, { label: "Time", value: "1 h 45" }, { label: "Speed", value: "24.0", unit: "km/h" }],
    efforts: past([35, 90], [28, 71], [50, 128], [38, 97], [42, 105]),
    likedBy: ["priya"], likes: 7, comments: [],
  },
];
export const postById = (id: string): Post => POSTS.find((p) => p.id === id)!;

/** Initials on Overlay Graphite: no photos in the mocks, no colour per person. */
export function Avatar({ who, size = 36, style }: { who: PersonId; size?: number; style?: CSSProperties }) {
  const p = PEOPLE[who];
  return (
    <span role="img" aria-label={p.name} style={{ width: size, height: size, borderRadius: size / 2, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#33302b", color: T.ink, font: `600 ${Math.round(size * 0.36)}px ${font}`, ...style }}>
      {p.initials}
    </span>
  );
}

const GLYPH = {
  like: "M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z",
  comment: "M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5Z",
  share: "M12 15V4M8 7.5 12 3.5l4 4M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13",
  copy: "M9 9h9.5A1.5 1.5 0 0 1 20 10.5V19a1.5 1.5 0 0 1-1.5 1.5H10A1.5 1.5 0 0 1 8.5 19V9ZM15.5 9V5A1.5 1.5 0 0 0 14 3.5H5.5A1.5 1.5 0 0 0 4 5v8.5A1.5 1.5 0 0 0 5.5 15h3",
  people: "M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM3.5 19c.4-3.2 2.6-5 5.5-5s5.1 1.8 5.5 5M16 5.5a2.7 2.7 0 0 1 0 5.2M17 14.2c2 .5 3.2 2.2 3.5 4.8",
  camera: "M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2.5h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5V17a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17ZM12 9.5a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v8.5H6Z",
  back: "M14.5 5.5 8 12l6.5 6.5",
  search: "M10.5 4.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM15 15l4.5 4.5",
} as const;
export type Glyph = keyof typeof GLYPH;
export function Icon({ name, size = 20, filled, color = "currentColor" }: { name: Glyph; size?: number; filled?: boolean; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ display: "block", flexShrink: 0 }}>
      <path d={GLYPH[name]} fill={filled ? color : "none"} stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * An abstract route line per seed, no map. Real shapes need GPS. Private by default: `trim`
 * leaves out that share of both ends. Only `owner` (the author, editing) sees them, dashed.
 */
export function RouteShape({ seed, h = 140, trim = 0.09, stroke = 2.5, owner }: { seed: number; h?: number; trim?: number; stroke?: number; owner?: boolean }) {
  const all = Array.from({ length: 181 }, (_, i) => {
    const a = (i / 180) * Math.PI * 2 * 0.97 + seed;
    const r = 1 + 0.17 * Math.sin((2 + (seed % 3)) * a + seed) + 0.07 * Math.cos(5 * a + seed * 2);
    return [170 + 132 * r * Math.cos(a), 100 + 70 * r * Math.sin(a + 0.25 * Math.sin(seed * 3))];
  });
  const line = (pts: number[][]) => pts.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("");
  const cut = Math.round(all.length * trim);
  const shown = all.slice(cut, all.length - cut);
  const end = shown[shown.length - 1];
  return (
    <svg viewBox="-10 -5 360 210" style={{ width: "100%", height: h, display: "block" }} role="img" aria-label={trim ? "Route shape, start and end hidden" : "Route shape"}>
      {owner && trim > 0 && <path d={line(all)} fill="none" stroke={T.ghost} strokeWidth={stroke} strokeDasharray="2 6" strokeLinecap="round" />}
      <path d={line(shown)} fill="none" stroke={T.ink} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={shown[0][0]} cy={shown[0][1]} r="5" fill={T.ink} />
      <circle cx={end[0]} cy={end[1]} r="5" fill={T.ground} stroke={T.ink} strokeWidth="2" />
    </svg>
  );
}
