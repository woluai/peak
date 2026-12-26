// Peak — the small sheets over a workout: plates for the bar, the order of the exercises, and what to
// superset one with.

import { useState } from "react";
import { usePeak, type LiveExercise } from "../../store";
import { C, radius } from "../../theme";
import { Sheet, Stepper, nums, panelStyle, proseStyle } from "../ui";
import { DropMark, RowText, itemRow, plain, useDrag } from "../list";
import { Icon } from "../Icon";
import { platesFor } from "../../engine/workoutDraft";
import { EXERCISE_BY_ID } from "../../data/exercises";
import { loadToDisplay, weightToKg, weightUnit } from "../../units";
import { FLOATING } from "../../constants/ui";
import type { PeakData, UnitSystem } from "../../types";

const nameOf = (e: LiveExercise) => EXERCISE_BY_ID[e.exerciseId]?.name ?? e.exerciseId;
const setsOf = (e: LiveExercise) => { const n = e.sets.length; return `${n} set${n === 1 ? "" : "s"}${e.superset != null ? ", in a superset" : ""}`; };

// ── Plates ───────────────────────────────────────────────────────────────────
/** What the bar weighs for a lift, in the unit on screen. */
export const barFor = (data: PeakData, exerciseId: string): number => {
  const own = data.barKg[exerciseId];
  return own != null ? loadToDisplay(own, data.unitSystem) : data.unitSystem === "imperial" ? 45 : 20;
};

/** "20 + 10 each side", "3 × 45 each side, 1 lb short". */
export function platesText(weight: number, bar: number, sys: UnitSystem): string {
  const { each, off } = platesFor(weight, bar, sys);
  if (off < 0) return `Under the ${bar}\u00a0${weightUnit(sys)} bar`;
  const short = off > 0 ? `, ${off}\u00a0${weightUnit(sys)} short` : "";
  if (!each.length) return `Just the bar${short}`;
  const groups = [...new Set(each)].map((p) => { const n = each.filter((x) => x === p).length; return n > 1 ? `${n} × ${p}` : `${p}`; });
  return `${groups.join(" + ")} each side${short}`;
}

/** One end of the bar with its plates in the order they go on. `k` shrinks it, and small it has no room for numbers. */
export function Plates({ each, sys, k = 1 }: { each: number[]; sys: UnitSystem; k?: number }) {
  const heaviest = sys === "imperial" ? 45 : 25;
  return (
    <span aria-hidden style={{ ...nums, display: "flex", alignItems: "center", gap: 3 * k }}>
      <span style={{ width: 56 * k, height: 8 * k, marginRight: -3 * k, background: C.overlay2 }} />
      <span style={{ width: 8 * k, height: 28 * k, borderRadius: 2 * k, background: C.ghost }} />
      {each.map((p, i) => {
        const size = Math.sqrt(p / heaviest);
        return <span key={i} style={{ display: "grid", placeItems: "center", flexShrink: 0, width: (16 + 14 * size) * k, height: (34 + 92 * size) * k, borderRadius: 4 * k, background: C.ghost, color: C.ink, fontSize: 13, fontWeight: 600 }}>{k === 1 && p >= 10 ? p : ""}</span>;
      })}
      <span style={{ flex: 1, minWidth: 56 * k, height: 14 * k, marginLeft: -3 * k, background: C.overlay2 }} />
    </span>
  );
}

export function PlateSheet({ exerciseId, weight, onClose }: { exerciseId: string; weight: number; onClose: () => void }) {
  const s = usePeak();
  const sys = s.data.unitSystem, unit = weightUnit(sys);
  const bar = barFor(s.data, exerciseId);
  const { each } = platesFor(weight, bar, sys);
  const step = sys === "imperial" ? 5 : 2.5;
  return (
    <Sheet title={`${weight}\u00a0${unit}`} onClose={onClose}>
      <p style={{ ...proseStyle, ...nums, margin: "-10px 0 16px" }}>{platesText(weight, bar, sys)}</p>
      <div style={{ ...panelStyle, display: "grid", alignItems: "center", height: 164, padding: 0, overflow: "hidden" }}><Plates each={each} sys={sys} /></div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", minHeight: 48, marginTop: 14, fontSize: 16, fontWeight: 560, color: C.ink }}>
        Bar
        <Stepper label="bar weight" w={64} value={`${bar}\u00a0${unit}`} onStep={(by) => s.setBar(exerciseId, weightToKg(Math.max(0, Math.min(60, bar + by * step)), sys))} />
      </div>
    </Sheet>
  );
}

// ── Order ────────────────────────────────────────────────────────────────────
export function ReorderSheet({ list, onMove, onClose }: { list: LiveExercise[]; onMove: (id: string, at: number) => void; onClose: () => void }) {
  const [picked, setPicked] = useState<string | null>(null); // tapped: moves by buttons, so nothing depends on a drag
  const { scroller, ghost, drop, handlers } = useDrag(list, (id, _day, at) => onMove(id, at), (id) => setPicked(picked === id ? null : id));
  const lifted = drop && list.find((e) => e.id === drop.id);
  const others = list.filter((e) => e.id !== drop?.id);
  const step = (i: number, by: 1 | -1) => { if (list[i + by]) onMove(list[i].id, i + by); };
  const grip = <span data-grip style={{ display: "grid", placeItems: "center", width: 44, height: 56, marginRight: -10, flexShrink: 0, color: C.inkWorn, cursor: "grab", touchAction: "none" }}><Icon name="grip" size={20} /></span>;
  const button = (i: number, by: 1 | -1) => (
    <button type="button" className="pk-press" aria-label={`Move ${nameOf(list[i])} ${by < 0 ? "up" : "down"}`} disabled={!list[i + by]} onClick={() => step(i, by)} style={{ ...plain, display: "grid", placeItems: "center", width: 36, height: 36, borderRadius: radius.md, background: C.fill, color: list[i + by] ? C.ink : C.ghost }}>
      <span style={{ display: "flex", transform: by > 0 ? "rotate(180deg)" : undefined }}><Icon name="up" size={18} /></span>
    </button>
  );
  return (
    <Sheet title="Order" onClose={onClose}>
      <div ref={scroller} style={{ position: "relative", maxHeight: 480, overflowY: "auto", margin: "-8px -24px 0", padding: "0 24px" }}>
        <div data-day>
          {list.map((e, i) => (
            <div key={e.id}>
              {drop && others[drop.at] === e && <DropMark />}
              <div data-item={e.id} onPointerDown={(x) => { if (!(x.target as Element).closest("[aria-label^=Move]")) handlers.down(x, e.id, 0); }} style={{ ...itemRow, gap: 8, opacity: drop?.id === e.id ? 0.3 : 1 }}>
                <button type="button" aria-expanded={picked === e.id} onClick={() => handlers.click(e.id)} onKeyDown={(x) => { if (x.key === "ArrowUp" || x.key === "ArrowDown") { x.preventDefault(); step(i, x.key === "ArrowUp" ? -1 : 1); } }} style={{ ...plain, flex: 1, minWidth: 0, display: "flex", height: 56, alignItems: "center" }}>
                  <RowText title={nameOf(e)} sub={setsOf(e)} />
                </button>
                {picked === e.id ? <>{button(i, -1)}{button(i, 1)}</> : grip}
              </div>
            </div>
          ))}
          {drop && drop.at >= others.length && <DropMark />}
        </div>
        {lifted && (
          <div ref={ghost} aria-hidden style={{ ...itemRow, position: "absolute", top: 0, left: 12, right: 12, width: "auto", padding: "0 12px", zIndex: 3, borderRadius: radius.lg, background: C.overlay, boxShadow: FLOATING, pointerEvents: "none" }}>
            <RowText title={nameOf(lifted)} sub={setsOf(lifted)} />{grip}
          </div>
        )}
      </div>
    </Sheet>
  );
}

// ── Supersets ────────────────────────────────────────────────────────────────
export function SupersetSheet({ list, of, onPick, onClose }: { list: LiveExercise[]; of: LiveExercise; onPick: (id: string) => void; onClose: () => void }) {
  return (
    <Sheet title="Superset with" onClose={onClose}>
      {list.filter((e) => e !== of).map((e) => (
        <button key={e.id} type="button" className="pk-press" onClick={() => { onClose(); onPick(e.id); }} style={{ ...plain, display: "flex", alignItems: "center", width: "100%", minHeight: 54 }}>
          <RowText title={nameOf(e)} sub={setsOf(e)} />
        </button>
      ))}
    </Sheet>
  );
}
