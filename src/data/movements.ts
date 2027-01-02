// Peak — exercises that are one movement on different equipment. A movement is only how they're listed: each stays an
// exercise of its own, by the id logs and routines hold, because a load on one says nothing about a load on another.
// Grips, stances, angles and one arm against two are other movements, not equipment.

/** `gear` is what each is done with, the one most people start on first. */
export type Movement = { id: string; name: string; gear: [exerciseId: string, label: string][] };

export const MOVEMENTS: Movement[] = [
  { id: "bench-press", name: "Bench Press", gear: [["barbell-bench-press", "Barbell"], ["dumbbell-bench-press", "Dumbbell"], ["machine-chest-press", "Machine"], ["smith-bench-press", "Smith machine"]] },
  { id: "incline-press", name: "Incline Bench Press", gear: [["incline-bench-press", "Barbell"], ["incline-dumbbell-press", "Dumbbell"], ["incline-machine-press", "Machine"]] },
  { id: "chest-fly", name: "Chest Fly", gear: [["dumbbell-fly", "Dumbbell"], ["cable-fly", "Cable"], ["pec-deck", "Pec deck"]] },
  { id: "overhead-press", name: "Overhead Press", gear: [["barbell-overhead-press", "Barbell"], ["dumbbell-shoulder-press", "Dumbbell"], ["machine-shoulder-press", "Machine"]] },
  { id: "lateral-raises", name: "Lateral Raise", gear: [["lateral-raise", "Dumbbell"], ["cable-lateral-raise", "Cable"], ["machine-lateral-raise", "Machine"]] },
  { id: "front-raise", name: "Front Raise", gear: [["dumbbell-front-raise", "Dumbbell"], ["cable-front-raise", "Cable"]] },
  { id: "rear-delt-fly", name: "Rear Delt Fly", gear: [["bent-over-rear-delt-fly", "Dumbbell"], ["cable-rear-delt-fly", "Cable"], ["reverse-pec-deck", "Pec deck"]] },
  { id: "seated-row", name: "Seated Row", gear: [["seated-cable-row", "Cable"], ["machine-row", "Machine"]] },
  { id: "shrug", name: "Shrug", gear: [["barbell-shrug", "Barbell"], ["dumbbell-shrug", "Dumbbell"]] },
  { id: "biceps-curl", name: "Biceps Curl", gear: [["barbell-curl", "Barbell"], ["dumbbell-curl", "Dumbbell"], ["ez-bar-curl", "EZ bar"], ["cable-curl", "Cable"]] },
  { id: "hammer-curls", name: "Hammer Curl", gear: [["hammer-curl", "Dumbbell"], ["cable-hammer-curl", "Cable"]] },
  { id: "preacher-curls", name: "Preacher Curl", gear: [["preacher-curl", "Barbell"], ["machine-preacher-curl", "Machine"]] },
  { id: "skull-crusher", name: "Skull Crusher", gear: [["skullcrusher", "Barbell"], ["ez-bar-skullcrusher", "EZ bar"], ["dumbbell-skullcrusher", "Dumbbell"]] },
  { id: "back-squat", name: "Back Squat", gear: [["barbell-back-squat", "Barbell"], ["smith-squat", "Smith machine"]] },
  { id: "glute-kickback", name: "Glute Kickback", gear: [["cable-glute-kickback", "Cable"], ["glute-kickback-machine", "Machine"]] },
];

const OF = new Map(MOVEMENTS.flatMap((m) => m.gear.map(([id, label]) => [id, { movement: m, label }] as const)));

/** The movement an exercise belongs to. Most have no other equipment, and the user's own never do. */
export const movementOf = (exerciseId: string): Movement | undefined => OF.get(exerciseId)?.movement;
/** What it's done with, where the movement comes with a choice. */
export const gearOf = (exerciseId: string): string | undefined => OF.get(exerciseId)?.label;
