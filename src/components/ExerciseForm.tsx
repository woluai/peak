// Peak — an exercise of your own: its name, how a set of it is written down, and the muscles it works.

import { useState } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { Chip, GhostButton, PrimaryButton, inputStyle, proseStyle } from "./ui";
import { Choice, MenuItem } from "./Menu";
import { Page } from "./Page";
import { EXERCISE_BY_ID } from "../data/exercises";
import { MUSCLES, PATTERN_OF, equipmentLabel, muscleLabel } from "../data/exerciseCatalog";
import { Z_INDEX } from "../constants/ui";
import { uid } from "../utils/id";
import type { Equipment, ExerciseDef, LogKind, MuscleGroup } from "../types";

type Kind = { name: string; says: string; def: { log: LogKind } & Pick<ExerciseDef, "isBodyweight" | "assisted"> };
const KINDS: Kind[] = [
  { name: "Weight and reps", says: "80 kg × 8", def: { log: "reps" } },
  { name: "Bodyweight reps", says: "12 reps, with weight added if you use it", def: { log: "reps", isBodyweight: true } },
  { name: "Assisted reps", says: "20 kg of help × 8", def: { log: "reps", isBodyweight: true, assisted: true } },
  { name: "Time", says: "1:30, with weight added if you use it", def: { log: "time" } },
  { name: "Weight and distance", says: "40 kg over 50 m", def: { log: "distance" } },
  { name: "Distance and time", says: "5 km in 24:30", def: { log: "cardio" } },
];
const EQUIPMENT: Equipment[] = ["barbell", "dumbbell", "machine", "cable", "bodyweight", "kettlebell", "band", "none"];

export function ExerciseForm({ id, name: startName = "", onClose }: { id?: string; name?: string; onClose: (savedId?: string) => void }) {
  const s = usePeak();
  const was = id ? EXERCISE_BY_ID[id] : undefined;
  const [name, setName] = useState(was?.name ?? startName);
  const [kind, setKind] = useState(() => Math.max(0, KINDS.findIndex((k) => was && k.def.log === was.log && !!k.def.assisted === !!was.assisted && !!k.def.isBodyweight === (was.log === "reps" && !!was.isBodyweight))));
  const [equipment, setEquipment] = useState<Equipment>(was?.equipment ?? "barbell");
  const [main, setMain] = useState<MuscleGroup | null>(was?.primaryMuscles[0] ?? null);
  const [also, setAlso] = useState<MuscleGroup[]>(was?.secondaryMuscles ?? []);

  const cardio = KINDS[kind].def.log === "cardio";
  const taken = s.data.customExercises.some((x) => x.id !== id && !x.archived && x.name.toLowerCase() === name.trim().toLowerCase());
  const ready = name.trim() !== "" && !taken && (cardio || main != null);
  const logged = !!id && s.data.sessions.some((x) => x.entries.some((e) => e.exerciseId === id));

  const save = () => {
    const helpers = cardio ? [] : also.filter((m) => m !== main);
    const share = helpers.length ? 0.7 : 1;
    const ex: ExerciseDef = {
      id: id ?? uid("own"), name: name.trim(), custom: true, equipment, ...KINDS[kind].def, movementPattern: was?.log === KINDS[kind].def.log ? was.movementPattern : PATTERN_OF[KINDS[kind].def.log],
      dimension: cardio ? "aerobic" : "strength",
      primaryMuscles: cardio || !main ? [] : [main], secondaryMuscles: helpers,
      muscleWeights: cardio || !main ? {} : { [main]: share, ...Object.fromEntries(helpers.map((m) => [m, 0.3 / helpers.length])) },
    };
    s.saveExercise(ex);
    onClose(ex.id);
  };

  return (
    <Page z={Z_INDEX.exerciseForm} back="Cancel" onBack={() => onClose()} title={id ? "Edit exercise" : "New exercise"}
      foot={<PrimaryButton disabled={!ready} onClick={save}>Save exercise</PrimaryButton>}>
      <input className="pk-cell" autoFocus={!was} value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" aria-label="Name" maxLength={80} style={{ ...inputStyle, marginTop: 16 }} />
      {taken && <p role="alert" style={{ ...proseStyle, margin: "8px 0 0", color: C.error }}>You already have an exercise with this name.</p>}

      <div style={{ height: 16 }} />
      <Choice label="How you log it" value={KINDS[kind].name} hint={logged ? "Sets you've logged keep the numbers they have." : KINDS[kind].says}>
        {KINDS.map((k, i) => <MenuItem key={k.name} checked={i === kind} onClick={() => setKind(i)}>{k.name}</MenuItem>)}
      </Choice>
      <Choice label="Equipment" value={equipmentLabel(equipment)}>
        {EQUIPMENT.map((e) => <MenuItem key={e} checked={e === equipment} onClick={() => setEquipment(e)}>{equipmentLabel(e)}</MenuItem>)}
      </Choice>
      {!cardio && (
        <>
          <Choice label="Main muscle" value={main ? muscleLabel(main) : "Choose one"}>
            {MUSCLES.map((m) => <MenuItem key={m} checked={m === main} onClick={() => setMain(m)}>{muscleLabel(m)}</MenuItem>)}
          </Choice>
          <div style={{ marginTop: 24, fontSize: 16, fontWeight: 560, color: C.ink }}>Also works</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
            {MUSCLES.filter((m) => m !== main).map((m) => <Chip key={m} active={also.includes(m)} onClick={() => setAlso(also.includes(m) ? also.filter((x) => x !== m) : [...also, m])}>{muscleLabel(m)}</Chip>)}
          </div>
        </>
      )}
      {id && <GhostButton onClick={() => { s.archiveExercise(id); onClose(); }} style={{ marginTop: 40, color: C.error }}>Delete exercise</GhostButton>}
    </Page>
  );
}
