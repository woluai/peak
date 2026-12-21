// Shared numbers and parts for the "stats and grades" mocks.
// Grade = what the body can do (tested, 0-100 of your ceiling). There are no levels or points.
// Targets are real: solved from src/engine for a man of 31, 178 cm. Alex's own scores and history are invented.
import type { CSSProperties, ReactNode } from "react";
import { COBALT, T, hero, nums } from "./screens/direction";

export type Letter = "E" | "D" | "C" | "B" | "A" | "S";
/** The same six steps as the capability ramp in DESIGN.md, so a colour and a letter always agree. */
export const GRADES: { g: Letter; from: number }[] = [
  { g: "E", from: 0 }, { g: "D", from: 20 }, { g: "C", from: 40 }, { g: "B", from: 55 }, { g: "A", from: 70 }, { g: "S", from: 85 },
];
export const stepOf = (s: number) => GRADES.reduce((k, x, i) => (s >= x.from ? i : k), 0);
export const gradeOf = (s: number): Letter => GRADES[stepOf(s)].g;
export const nextOf = (s: number) => GRADES[stepOf(s) + 1] ?? null;
export const pts = (n: number) => `${n} ${n === 1 ? "point" : "points"}`;

export type Stat = {
  id: string; name: string; means: string; score: number | null; was: number | null;
  test: string; now: string; takes: string[]; // takes: D, C, B, A, S
};
export const STATS: Stat[] = [
  { id: "strength", name: "Strength", means: "how much you can lift once", score: 46, was: 43, test: "Bench press, one rep", now: "88 kg", takes: ["62 kg", "82 kg", "101 kg", "125 kg", "154 kg"] },
  { id: "power", name: "Power", means: "how explosive you are", score: 31, was: 30, test: "Vertical jump", now: "34 cm", takes: ["28 cm", "40 cm", "50 cm", "60 cm", "71 cm"] },
  { id: "endurance", name: "Endurance", means: "how many you can do", score: 52, was: 47, test: "Push-ups in one set", now: "36", takes: ["14", "25", "39", "60", "93"] },
  { id: "stamina", name: "Stamina", means: "how long you can keep going", score: 18, was: 9, test: "5 km", now: "26:10", takes: ["25:48", "22:15", "19:36", "16:56", "14:16"] },
  { id: "speed", name: "Speed", means: "how fast you are flat out", score: 28, was: 28, test: "400 m", now: "1:52", takes: ["1:58", "1:42", "1:30", "1:17", "1:05"] },
  { id: "mobility", name: "Mobility", means: "how far you can move", score: null, was: null, test: "Sit and reach", now: "", takes: [] },
];
export const stat = (id: string) => STATS.find((s) => s.id === id)!;
export const OVERALL = { score: 35, was: 31 };

const FLEX = GRADES.map((x, i) => (GRADES[i + 1]?.from ?? 100) - x.from);

/** 0-100 cut at the grade lines. Reached steps take their ramp colour, the rest stay ghost; the tick is four weeks ago. */
export function GradeBar({ score, was, h = 6, letters }: { score: number | null; was?: number | null; h?: number; letters?: boolean }) {
  const at = score == null ? -1 : stepOf(score);
  return (
    <div>
      <div style={{ position: "relative", display: "flex", gap: 2 }}>
        {GRADES.map((x, i) => {
          const part = score == null ? 0 : Math.max(0, Math.min(1, (score - x.from) / FLEX[i]));
          return (
            <div key={x.g} style={{ flex: FLEX[i], height: h, borderRadius: 1.5, background: "rgba(238,235,229,0.09)", overflow: "hidden" }}>
              <div style={{ width: `${part * 100}%`, height: "100%", background: COBALT.ramp[Math.max(2, at)] }} />
            </div>
          );
        })}
        {was != null && was !== score && <div style={{ position: "absolute", top: -2, bottom: -2, left: `${was}%`, width: 1.5, background: T.ink2 }} />}
      </div>
      {letters && (
        <div style={{ display: "flex", gap: 2, marginTop: 6 }}>
          {GRADES.map((x, i) => <span key={x.g} style={{ flex: FLEX[i], fontSize: 11, fontWeight: i === at ? 650 : 400, color: i === at ? T.ink : T.ink3 }}>{x.g}</span>)}
        </div>
      )}
    </div>
  );
}

/** A grade as a mark. S is the ceiling, so S alone takes the accent. */
export function Mark({ g, size, dim, style }: { g: Letter | null; size: number; dim?: boolean; style?: CSSProperties }) {
  return <span style={{ ...hero(size), display: "inline-block", fontWeight: 750, color: g == null || dim ? T.ghost : g === "S" ? COBALT.accent : T.ink, ...style }}>{g ?? "–"}</span>;
}

/** Round check: an objective is met or it isn't. */
export const Check = ({ on, size = 20 }: { on: boolean; size?: number }) => (
  <span aria-hidden style={{ width: size, height: size, borderRadius: size / 2, flexShrink: 0, boxSizing: "border-box", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.6, background: on ? T.ink : "transparent", border: on ? "none" : `1.5px solid ${T.ghost}`, color: T.ground }}>{on ? "✓" : ""}</span>
);

export const Delta = ({ now, was }: { now: number; was: number }) => (
  <span style={{ ...nums, fontSize: 12, color: now > was ? T.ink2 : T.ink3 }}>{now > was ? `+${now - was}` : now < was ? `−${was - now}` : "same"}</span>
);

export const Line = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div style={{ fontSize: 15, lineHeight: "22px", maxWidth: "34ch", ...style }}>{children}</div>
);
