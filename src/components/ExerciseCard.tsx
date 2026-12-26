// Peak — the card one exercise sits on (DESIGN.md → Workout card), the same while you train and afterwards.

import type { CSSProperties, ReactNode } from "react";
import { C } from "../theme";
import { nums } from "./ui";
import { oneLine, plain } from "./list";
import { MuscleDisc } from "../viz/BodyMap";
import { EXERCISE_BY_ID } from "../data/exercises";

/** Where a superset's cards touch: `up` to the one above, `down` to the one below. */
export const cardStyle = (first: boolean, up: boolean, down: boolean): CSSProperties => ({
  margin: `${first ? 16 : up ? 2 : 12}px -12px 0`, padding: "14px 14px 4px", background: C.panel,
  borderRadius: `${up ? "4px 4px" : "20px 20px"} ${down ? "4px 4px" : "20px 20px"}`,
});

/** What it works, its name, and a line under that. Leads to the exercise's page. */
export const ExerciseHead = ({ id, name, label, onClick, children }: { id: string; name: string; label?: string; onClick: () => void; children?: ReactNode }) => (
  <button type="button" className="pk-press" onClick={onClick} aria-label={label} style={{ ...plain, flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 12, minHeight: 44 }}>
    <MuscleDisc ex={EXERCISE_BY_ID[id]} />
    <span style={{ minWidth: 0 }}>
      <span style={{ ...oneLine, fontSize: 16, lineHeight: "22px", fontWeight: 600 }}>{name}</span>
      {children && <span style={{ ...nums, display: "flex", alignItems: "center", gap: 7, fontSize: 15, lineHeight: "20px", color: C.inkDust }}>{children}</span>}
    </span>
  </button>
);
