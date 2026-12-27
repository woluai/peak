// What the coach's head does between events, so it's alive and not a sticker. The same ideas as Wolu's bots
// (UnifiedApp/packages/ui/src/face/life.ts), for one face. A gaze is -1..1 each way: x is right, y is down.

export type Eyes = "ready" | "noticed" | "pleased";
export type Mood = "ready" | "noticed" | "listening" | "thinking" | "answering";
export type Gaze = { x: number; y: number };

type Habit = {
  eyes: Eyes;
  /** Moves for as long as it lasts. The others rest on the still drawing, and look about now and then. */
  live?: boolean;
  /** Seconds a glance is held. */
  pace: [number, number];
  /** Where glances land. */
  x: [number, number];
  y: [number, number];
  /** The chance a glance meets your eyes instead. */
  contact: number;
  /** Hops at first, and now and then when it wakes: it wants you. */
  hop?: boolean;
  /** Nods along. */
  nod?: boolean;
};

export const MOODS: Record<Mood, Habit> = {
  ready: { eyes: "ready", pace: [0.8, 2.2], x: [-1, 1], y: [-0.6, 0.8], contact: 0.35 },
  noticed: { eyes: "noticed", pace: [1, 2.4], x: [-0.6, 0.6], y: [-0.3, 0.6], contact: 0.7, hop: true },
  // You're typing: it watches the box, and looks up at you.
  listening: { eyes: "ready", live: true, pace: [1.4, 3.2], x: [-0.5, 0.4], y: [0.7, 1], contact: 0.25 },
  // Off into the distance, slowly.
  thinking: { eyes: "ready", live: true, pace: [1.1, 2.6], x: [-1, 1], y: [-1, -0.5], contact: 0.05 },
  // Reads what it writes.
  answering: { eyes: "ready", live: true, pace: [0.35, 0.9], x: [-0.9, 0.9], y: [0.6, 1], contact: 0.15, nod: true },
};

export const span = ([a, b]: [number, number], r: number) => a + (b - a) * r;

/** Never further out than the edge of the face. */
export function within({ x, y }: Gaze): Gaze {
  const far = Math.max(1, Math.hypot(x, y));
  return { x: x / far, y: y / far };
}

/** Where it looks next, for how many seconds, and how fast the eyes go: mostly a quick jump, sometimes a drift. */
export function glance(h: Habit, rand: () => number = Math.random) {
  const at = rand() < h.contact ? { x: 0, y: 0 } : within({ x: span(h.x, rand()), y: span(h.y, rand()) });
  return { ...at, speed: rand() < 0.75 ? 20 : 5, hold: span(h.pace, rand()) };
}

/** How open the eyes are, `t` seconds into a blink: down fast, up a little slower. */
export const BLINK = 0.18, SHUT = 0.45;
export function lid(t: number) {
  const k = t / BLINK;
  return k < 0 || k >= 1 ? 1 : k < SHUT ? 1 - k / SHUT : (k - SHUT) / (1 - SHUT);
}

export const HOP = 0.5;
/** `t` seconds into a hop: how high (0..1), and how stretched on the way up or squashed as it lands. */
export function hop(t: number) {
  const k = t / HOP;
  return k <= 0 || k >= 1 ? { up: 0, stretch: 0 } : { up: Math.sin(k * Math.PI), stretch: Math.sin(k * Math.PI * 2) * 0.09 };
}
