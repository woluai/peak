// Peak — log a session you already did (§6.4). Gated on the store's logOpen flag;
// Today's "Log it" opens it on the planned workout through logPreset.
import { useEffect, useState } from "react";
import { usePeak, type LogEntryInput, type LogSetInput } from "../../store";
import { C } from "../../theme";
import {
  Sheet, Field, Chip, PrimaryButton, GhostButton, UnitToggle, DurationInput, inputStyle, cellInput, labelStyle, nums, PerArmBadge,
} from "../ui";
import { EXERCISE_BY_ID } from "../../data/exercises";
import { isPerArm } from "../../data/exerciseCatalog";
import { ExercisePickerModal } from "../ExercisePickerModal";
import { ENABLED_WORKOUT_TYPES } from "../../data/capabilityTree";
import { activityNoun } from "../../engine/feed";
import type { CardioActivity, WorkoutType } from "../../types";
import { distanceToKm, distanceUnit, paceLabel, weightToKg } from "../../units";
import { NumInput, num } from "./shared";

// Active product cut: which session types can be logged (see capabilityTree).
const WORKOUT_TYPES: WorkoutType[] = ENABLED_WORKOUT_TYPES;

const ACTIVITIES: CardioActivity[] = ["run", "ride", "swim", "row", "walk"];
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const plainButton = { background: "none", border: "none", padding: 0, width: 28, height: 36, color: C.inkWorn, fontSize: 16, cursor: "default" } as const;
const GRID = { display: "grid", gridTemplateColumns: "24px 1fr 1fr 1fr 28px", gap: 8, alignItems: "center" } as const;

type DraftSet = { weight: string; reps: string; rpe: string };
type DraftEntry = { exerciseId: string; sets: DraftSet[] };

export function LogSheet() {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const [type, setType] = useState<WorkoutType>("Gym");
  const [title, setTitle] = useState("");
  const [entries, setEntries] = useState<DraftEntry[]>([]);
  const [picking, setPicking] = useState(false);
  const [durationMin, setDurationMin] = useState("");
  const [notes, setNotes] = useState("");
  // cardio
  const [cDist, setCDist] = useState("");
  const [cDurSec, setCDurSec] = useState<number | null>(null);
  const [cHr, setCHr] = useState("");
  const [activity, setActivity] = useState<CardioActivity>("run");

  // Opened from today's plan: start on that workout.
  useEffect(() => {
    if (!s.logOpen || !s.logPreset) return;
    const { type: planned, title: name } = s.logPreset;
    setType(planned);
    setTitle(name);
    const noun = activityNoun(name) as CardioActivity;
    if (ACTIVITIES.includes(noun)) setActivity(noun);
  }, [s.logOpen, s.logPreset]);

  const isCardio = type === "Cardio";

  const reset = () => {
    setType("Gym"); setTitle(""); setEntries([]); setPicking(false);
    setDurationMin(""); setNotes(""); setCDist(""); setCDurSec(null); setCHr(""); setActivity("run");
  };
  const close = () => { reset(); s.set({ logOpen: false, logPreset: null }); };

  // Append picks from the shared exercise picker (each starts with one blank set).
  const addExercises = (ids: string[]) =>
    setEntries((es) => [...es, ...ids.map((id) => ({ exerciseId: id, sets: [{ weight: "", reps: "", rpe: "" }] }))]);
  const removeEntry = (idx: number) => setEntries((es) => es.filter((_, i) => i !== idx));
  const addSet = (ei: number) =>
    setEntries((es) => es.map((e, i) => i === ei ? { ...e, sets: [...e.sets, { weight: "", reps: "", rpe: "" }] } : e));
  const removeSet = (ei: number, si: number) =>
    setEntries((es) => es.map((e, i) => i === ei ? { ...e, sets: e.sets.filter((_, j) => j !== si) } : e));
  const setSetField = (ei: number, si: number, field: keyof DraftSet, v: string) =>
    setEntries((es) => es.map((e, i) => i === ei
      ? { ...e, sets: e.sets.map((st, j) => j === si ? { ...st, [field]: v } : st) }
      : e));

  const canSave = isCardio
    ? cDurSec != null && cDurSec > 0
    : entries.some((e) => e.sets.some((st) => num(st.reps) != null && num(st.reps)! > 0));

  const save = () => {
    if (isCardio) {
      const d = num(cDist);
      s.logSession({
        type, title: title || cap(activity), activity,
        cardio: [{ distanceKm: d != null ? distanceToKm(d, sys) : null, durationMin: (cDurSec ?? 0) / 60, avgHr: num(cHr) ?? null }],
        durationMin: cDurSec != null ? Math.round(cDurSec / 60) : undefined,
        notes: notes || undefined,
      });
    } else {
      const built: LogEntryInput[] = entries
        .map((e) => ({
          exerciseId: e.exerciseId,
          sets: e.sets
            .filter((st) => num(st.reps) != null && num(st.reps)! > 0)
            .map((st): LogSetInput => {
              const w = num(st.weight);
              return { weightKg: w != null ? weightToKg(w, sys) : null, reps: num(st.reps)!, rpe: num(st.rpe) ?? null };
            }),
        }))
        .filter((e) => e.sets.length > 0);
      s.logSession({ type, title: title || undefined, entries: built, durationMin: num(durationMin), notes: notes || undefined });
    }
    reset();
  };

  if (!s.logOpen) return null;

  return (
    <Sheet title="Log a session" onClose={close}>
      {WORKOUT_TYPES.length > 1 && (
        <Field label="Type">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {WORKOUT_TYPES.map((t) => (
              <Chip key={t} active={type === t} onClick={() => setType(t)}>{t}</Chip>
            ))}
          </div>
        </Field>
      )}

      <Field label="Title">
        <input value={title} placeholder={isCardio ? cap(activity) : `${type} Session`} onChange={(e) => setTitle(e.target.value)} style={inputStyle} />
      </Field>

      {isCardio ? (
        <>
          <Field label="Activity">
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {ACTIVITIES.map((a) => <Chip key={a} active={a === activity} onClick={() => setActivity(a)}>{cap(a)}</Chip>)}
            </div>
          </Field>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
            <div style={{ flex: 1 }}>
              <Field label={`Distance (${distanceUnit(sys)})`}>
                <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}><UnitToggle kind="distance" /></div>
                <NumInput value={cDist} onChange={setCDist} placeholder={sys === "imperial" ? "3.1" : "5"} step="0.1" />
              </Field>
            </div>
            <div style={{ flex: 1 }}><Field label="Average heart rate"><NumInput value={cHr} onChange={setCHr} placeholder="155" /></Field></div>
          </div>
          <Field
            label="Duration"
            hint={
              cDurSec && num(cDist)
                ? `Pace ${paceLabel(distanceToKm(num(cDist)!, sys), cDurSec, sys)}`
                : undefined
            }
          >
            <DurationInput valueSec={cDurSec} onChange={setCDurSec} showHours />
          </Field>
        </>
      ) : (
        <>
          {entries.map((entry, ei) => {
            const ex = EXERCISE_BY_ID[entry.exerciseId];
            const isBw = ex?.isBodyweight ?? false;
            const name = ex?.name ?? entry.exerciseId;
            return (
              <div key={ei} style={{ margin: "8px 0 24px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 16, fontWeight: 600, color: C.ink }}>{name}</span>
                  {ex && isPerArm(ex) && <PerArmBadge />}
                  <button className="pk-press" onClick={() => removeEntry(ei)} style={{ ...plainButton, marginLeft: "auto" }} aria-label={`Remove ${name}`}>×</button>
                </div>
                {/* A bodyweight lift's weight column is optional added load. */}
                <div style={{ ...labelStyle, ...GRID, textAlign: "center" }}>
                  <span style={{ textAlign: "left" }}>Set</span>
                  <span>{isBw && "+ "}<UnitToggle kind="weight" /></span>
                  <span>Reps</span><span>RPE</span><span />
                </div>
                {entry.sets.map((st, si) => (
                  <div key={si} style={{ ...GRID, minHeight: 44 }}>
                    <span style={{ ...nums, fontSize: 15, color: C.inkDust }}>{si + 1}</span>
                    <NumInput value={st.weight} onChange={(v) => setSetField(ei, si, "weight", v)} placeholder={isBw ? "0" : "–"} step="0.5" label={`${name}, set ${si + 1} weight`} style={cellInput} />
                    <NumInput value={st.reps} onChange={(v) => setSetField(ei, si, "reps", v)} placeholder="0" label={`${name}, set ${si + 1} reps`} style={cellInput} />
                    <NumInput value={st.rpe} onChange={(v) => setSetField(ei, si, "rpe", v)} placeholder="–" label={`${name}, set ${si + 1} RPE`} style={cellInput} />
                    <button className="pk-press" onClick={() => removeSet(ei, si)} style={plainButton} aria-label={`Remove set ${si + 1}`}>−</button>
                  </div>
                ))}
                <GhostButton onClick={() => addSet(ei)} style={{ marginTop: 6 }}>Add set</GhostButton>
              </div>
            );
          })}

          <GhostButton onClick={() => setPicking(true)} style={{ marginBottom: 18 }}>Add exercise</GhostButton>
        </>
      )}

      {!isCardio && <Field label="Duration (min)"><NumInput value={durationMin} onChange={setDurationMin} placeholder="Optional" /></Field>}
      <Field label="Notes">
        <textarea value={notes} placeholder="Optional" onChange={(e) => setNotes(e.target.value)} rows={2} style={{ ...inputStyle, resize: "none" }} />
      </Field>

      <PrimaryButton onClick={save} disabled={!canSave}>Save session</PrimaryButton>

      <ExercisePickerModal
        open={picking}
        mode="add"
        existingExerciseIds={entries.map((e) => e.exerciseId)}
        onClose={() => setPicking(false)}
        onAdd={addExercises}
      />
    </Sheet>
  );
}
