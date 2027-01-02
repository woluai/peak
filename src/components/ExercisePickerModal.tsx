// Peak — finding an exercise: to add some to a workout, to swap one for another, or just to look one up. A movement is
// one row, with its equipment chosen on it; what comes out is always the exercise, equipment and all.

import { useEffect, useMemo, useRef, useState } from "react";
import { usePeak } from "../store";
import { C, radius } from "../theme";
import { GhostButton, PrimaryButton, inputStyle, labelStyle, proseStyle, useEscape } from "./ui";
import { Check } from "./game";
import { Icon, IconButton } from "./Icon";
import { Menu, MenuItem, menuButton } from "./Menu";
import { plain } from "./list";
import { ExerciseForm } from "./ExerciseForm";
import { LiftPanel, canShowLift } from "../viz/LiftPanel";
import { EXERCISE_BY_ID } from "../data/exercises";
import { MUSCLES, alternativesFor, equipmentLabel, fullName, library, matchesQuery, muscleLabel, rowsOf, usual, type MovementRow } from "../data/exerciseCatalog";
import { gearOf, movementOf } from "../data/movements";
import type { Equipment, ExerciseDef, MuscleGroup } from "../types";
import { GearMenu } from "./ExerciseCard";
import { FLOATING, Z_INDEX } from "../constants/ui";

const RECENT = 8;

export function ExercisePickerModal({ mode, swapFor, title: named, only, inUse = [], onClose, onAdd, onPick }: {
  mode: "add" | "swap" | "browse";
  swapFor?: string;
  title?: string;
  only?: (ex: ExerciseDef) => boolean;                     // leaves out what can't be chosen
  inUse?: string[];
  onClose: () => void;
  onAdd?: (ids: string[]) => void;
  onPick?: (id: string) => void;                           // swap and browse: one tap chooses, and browsing goes on
}) {
  const { data } = usePeak();
  const [q, setQ] = useState("");
  const [muscle, setMuscle] = useState<MuscleGroup | "cardio" | null>(null);
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [chosen, setChosen] = useState<Record<string, string>>({}); // equipment picked on a row, by its movement
  const [shown, setShown] = useState<string | null>(null); // the exercise being demonstrated, one at a time
  const [making, setMaking] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  useEscape(onClose);

  // Bring a demonstration that opened under the footer into view.
  useEffect(() => {
    const row = shown && list.current?.querySelector('[data-shown="true"]');
    if (!row) return;
    const under = row.getBoundingClientRect().bottom + 8 - list.current!.getBoundingClientRect().bottom;
    if (under > 0) list.current!.scrollTop += under;
  }, [shown]);

  /** How often each exercise has been done, the latest first. */
  const done = useMemo(() => {
    const times = new Map<string, number>();
    for (const x of data.sessions) for (const e of x.entries) times.set(e.exerciseId, (times.get(e.exerciseId) ?? 0) + 1);
    return times;
  }, [data.sessions]);
  const all = useMemo(
    () => library(data.customExercises).filter((e) => e.id !== swapFor && !(mode === "swap" && inUse.includes(e.id)) && (!only || only(e))),
    [data.customExercises, swapFor, mode, inUse.join()],
  );
  const gear = useMemo(() => [...new Set(all.map((e) => e.equipment))].sort((a, b) => equipmentLabel(a).localeCompare(equipmentLabel(b))), [all]);

  const choices = useMemo(() => new Map(rowsOf(all).map((row) => [row.key, row.of])), [all]);

  const sections = useMemo<{ title?: string; items: MovementRow[] }[]>(() => {
    const text = q.trim().toLowerCase();
    if (text || muscle || equipment) {
      const listed = (e: ExerciseDef) => movementOf(e.id)?.name ?? e.name;
      const named = (e: ExerciseDef) => (`${e.name} ${listed(e)}`.toLowerCase().includes(text) ? 1 : 0);
      return [{
        items: rowsOf(all
          .filter((e) => matchesQuery(e, q) && (!muscle || (muscle === "cardio" ? e.dimension === "aerobic" : e.primaryMuscles.includes(muscle))) && (!equipment || e.equipment === equipment))
          .sort((a, b) => named(b) - named(a) || (done.get(b.id) ?? 0) - (done.get(a.id) ?? 0) || listed(a).localeCompare(listed(b)))),
      }];
    }
    const first = mode === "swap" && swapFor
      ? { title: "Same muscles", items: rowsOf(alternativesFor(swapFor).filter((e) => all.includes(e))) }
      : { title: "Recent", items: rowsOf([...done.keys()].map((id) => all.find((e) => e.id === id)).filter((e): e is ExerciseDef => !!e)).slice(0, RECENT) };
    return [first, { title: "All exercises", items: rowsOf(all).sort((a, b) => a.name.localeCompare(b.name)) }].filter((x) => x.items.length);
  }, [all, q, muscle, equipment, mode, swapFor, done]);

  const choose = (id: string) => {
    if (mode === "add") setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
    else { if (mode === "swap") onClose(); onPick?.(id); }
  };
  /** The equipment a row stands for: picked on it, already ticked, or else the last one used. */
  const exOf = ({ key, of }: MovementRow): ExerciseDef => choices.get(key)?.find((e) => e.id === chosen[key]) ?? of.find((e) => picked.includes(e.id)) ?? usual(of, done.keys());
  const regear = (key: string, from: string, to: string) => {
    setChosen({ ...chosen, [key]: to });
    if (picked.includes(from)) setPicked([...new Set(picked.map((x) => (x === from ? to : x)))]); // the tick goes along
  };
  /** Another search or filter asks anew, so what was picked on a row for the last one doesn't hold. */
  const look = (fn: () => void) => { fn(); setChosen({}); };
  const title = named ?? (mode === "add" ? "Add exercises" : mode === "browse" ? "Exercises" : `Swap ${EXERCISE_BY_ID[swapFor ?? ""]?.name ?? "exercise"}`);

  return (
    <>
      <div onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: mode === "browse" ? Z_INDEX.page : Z_INDEX.picker, background: "rgba(4,14,20,0.6)", animation: "fadeIn .2s ease", display: "flex", alignItems: "flex-end" }}>
        <div role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()} style={{ width: "100%", height: "92%", display: "flex", flexDirection: "column", overflow: "hidden", background: C.raised, borderRadius: `${radius.xxl}px ${radius.xxl}px 0 0`, boxShadow: FLOATING, animation: "sheetUp .26s cubic-bezier(.23,1,.32,1)" }}>
          <div style={{ flexShrink: 0, padding: "20px 24px 12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <h2 style={{ flex: 1, minWidth: 0, margin: 0, fontSize: 20, lineHeight: "26px", fontWeight: 600, color: C.ink }}>{title}</h2>
              <IconButton name="plus" label="New exercise" onClick={() => setMaking(true)} style={{ color: C.ink }} />
              <button type="button" className="pk-press" onClick={onClose} aria-label="Close" style={{ ...plain, display: "grid", placeItems: "center", width: 36, height: 36, marginRight: -8, color: C.inkDust }}><Icon name="close" /></button>
            </div>
            <input className="pk-cell" value={q} placeholder="Search" aria-label="Search exercises" enterKeyHint="search" autoCorrect="off" onChange={(e) => look(() => setQ(e.target.value))} style={{ ...inputStyle, margin: "14px 0 10px" }} />
            <div style={{ display: "flex", gap: 8 }}>
              <Menu label="Muscle" align="left" width={220} style={menuButton} trigger={<>{muscle === "cardio" ? "Cardio" : muscle ? muscleLabel(muscle) : "Any muscle"}<Icon name="down" size={18} /></>}>
                <MenuItem checked={!muscle} onClick={() => look(() => setMuscle(null))}>Any muscle</MenuItem>
                {MUSCLES.map((m) => <MenuItem key={m} checked={m === muscle} onClick={() => look(() => setMuscle(m))}>{muscleLabel(m)}</MenuItem>)}
                <MenuItem checked={muscle === "cardio"} onClick={() => look(() => setMuscle("cardio"))}>Cardio</MenuItem>
              </Menu>
              <Menu label="Equipment" align="left" width={200} style={menuButton} trigger={<>{equipment ? equipmentLabel(equipment) : "Any equipment"}<Icon name="down" size={18} /></>}>
                <MenuItem checked={!equipment} onClick={() => look(() => setEquipment(null))}>Any equipment</MenuItem>
                {gear.map((e) => <MenuItem key={e} checked={e === equipment} onClick={() => look(() => setEquipment(e))}>{equipmentLabel(e)}</MenuItem>)}
              </Menu>
            </div>
          </div>

          <div ref={list} style={{ flex: 1, overflowY: "auto", padding: "0 24px 24px" }}>
            {sections.map((sec, i) => (
              <section key={sec.title ?? "found"} style={{ marginTop: i ? 24 : 0 }}>
                {sec.title && <div style={{ ...labelStyle, padding: "8px 0 2px" }}>{sec.title}</div>}
                {sec.items.map((row) => {
                  const ex = exOf(row), at = `${i}${row.key}`;
                  return (
                    <Exercise key={row.key} ex={ex} name={row.name} gear={choices.get(row.key) ?? row.of} onGear={(id) => regear(row.key, ex.id, id)}
                      mode={mode} on={picked.includes(ex.id)} inUse={inUse.includes(ex.id)} onClick={() => choose(ex.id)}
                      shown={shown === at && canShowLift(ex.id)} onShow={canShowLift(ex.id) ? () => setShown(shown === at ? null : at) : undefined} />
                  );
                })}
              </section>
            ))}
            {sections[0]?.items.length === 0 && (
              <div style={{ paddingTop: 16 }}>
                <p style={{ ...proseStyle, margin: 0 }}>No matches</p>
                {q.trim() && <GhostButton onClick={() => setMaking(true)} style={{ marginTop: 14 }}>Create “{q.trim()}”</GhostButton>}
              </div>
            )}
          </div>

          {mode === "add" && (
            <div style={{ flexShrink: 0, padding: "12px 24px max(24px, env(safe-area-inset-bottom))" }}>
              <PrimaryButton disabled={!picked.length} onClick={() => { onClose(); onAdd?.(picked); }}>
                {picked.length ? `Add ${picked.length} exercise${picked.length > 1 ? "s" : ""}` : "Add"}
              </PrimaryButton>
            </div>
          )}
        </div>
      </div>
      {making && <ExerciseForm name={q.trim()} onClose={(id) => { setMaking(false); if (id) { setQ(""); choose(id); } }} />}
    </>
  );
}

/** Every exercise there is, from You. An exercise's page opens over it. */
export function Library() {
  const s = usePeak();
  if (!s.libraryOpen) return null;
  return <ExercisePickerModal mode="browse" onClose={() => s.set({ libraryOpen: false })} onPick={(exerciseId) => s.set({ exDetail: { kind: "strength", exerciseId } })} />;
}

function Exercise({ ex, name, gear, onGear, mode, on, inUse, onClick, shown, onShow }: {
  ex: ExerciseDef; name: string; gear: ExerciseDef[]; onGear: (id: string) => void;
  mode: "add" | "swap" | "browse"; on: boolean; inUse: boolean; onClick: () => void;
  shown: boolean; onShow?: () => void; // onShow: only for exercises with a drawing
}) {
  const muscle = ex.primaryMuscles[0], own = gearOf(ex.id);
  const quiet = { flexShrink: 0, fontSize: 14, color: C.inkDust } as const;
  return (
    <div data-shown={shown}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {onShow ? (
          <button type="button" className="pk-press" onClick={onShow} aria-expanded={shown} aria-label={`Show how to do ${fullName(ex)}`} style={{ ...plain, flexShrink: 0, display: "grid", placeItems: "center", width: 34, height: 34, borderRadius: 17, background: C.overlay }}>
            <Icon name={shown ? "close" : "play"} size={18} fill={!shown} />
          </button>
        ) : (
          <span aria-hidden style={{ flexShrink: 0, display: "grid", placeItems: "center", width: 34, color: C.ghost }}><Icon name="gym" size={20} /></span>
        )}
        <button type="button" className="pk-press" onClick={onClick} aria-pressed={mode === "add" ? on : undefined} aria-label={own && `${fullName(ex)}${inUse ? ", added" : ""}`} style={{ ...plain, flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 12, minHeight: 52, padding: "4px 0" }}>
          <span style={{ flex: 1, minWidth: 0, fontSize: 16, lineHeight: "21px", fontWeight: 560, color: C.ink }}>{name}</span>
          {(inUse || !own) && <span style={quiet}>{inUse ? "Added" : muscle ? muscleLabel(muscle) : "Cardio"}</span>}
          {mode === "add" && !own && <span aria-hidden style={{ display: "flex" }}><Check on={on} size={22} /></span>}
        </button>
        {own && <GearMenu name={name} of={gear} on={ex.id} onPick={onGear} />}
        {/* The same press as the name, so the row works to its end. */}
        {mode === "add" && own && <button type="button" tabIndex={-1} aria-hidden onClick={onClick} style={{ ...plain, flexShrink: 0, display: "flex", alignItems: "center", height: 52 }}><Check on={on} size={22} /></button>}
      </div>
      {shown && <div style={{ margin: "4px -24px 8px" }}><LiftPanel exerciseId={ex.id} height={240} /></div>}
    </div>
  );
}
