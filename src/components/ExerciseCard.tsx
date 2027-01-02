// Peak — the card one exercise sits on (DESIGN.md → Workout card), the same while you train and afterwards.

import type { CSSProperties, ReactNode } from "react";
import { C } from "../theme";
import { nums } from "./ui";
import { oneLine, plain } from "./list";
import { Icon } from "./Icon";
import { Menu, MenuItem } from "./Menu";
import { MuscleDisc } from "../viz/BodyMap";
import { EXERCISE_BY_ID } from "../data/exercises";
import { gearOf } from "../data/movements";
import type { ExerciseDef } from "../types";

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

/** What a movement is done with, and the other equipment there is for it. */
export const GearMenu = ({ name, of, on, onPick, align, style }: { name: string; of: ExerciseDef[]; on: string; onPick: (id: string) => void; align?: "left"; style?: CSSProperties }) => of.length < 2 ? <span style={{ flexShrink: 0, fontSize: 14, color: C.inkDust }}>{gearOf(on)}</span> : (
  <Menu label={`${name}, equipment: ${gearOf(on)}`} align={align} width={190} trigger={<>{gearOf(on)}<Icon name="down" size={18} /></>} style={{ width: "auto", height: 44, gap: 2, fontSize: 14, whiteSpace: "nowrap", ...style }}>
    {of.map((e) => <MenuItem key={e.id} checked={e.id === on} onClick={() => { if (e.id !== on) onPick(e.id); }}>{gearOf(e.id)}</MenuItem>)}
  </Menu>
);
