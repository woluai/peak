// Peak — the body from the front and the back: a map you can tap, and a round close-up of what one exercise works.

import type { KeyboardEvent } from "react";
import { C } from "../theme";
import { BACK, FRONT } from "../data/bodyGeometry";
import { MUSCLE_TO_SVG } from "../data/muscleMap";
import { areaLoads, loadColor } from "../components/feed/visuals";
import { Icon } from "../components/Icon";
import type { ExerciseDef, MuscleGroup } from "../types";

const SIDES = [FRONT, BACK];

/** Both sides, each area in the colour `fill` gives it. One with something to say can be picked, and again to let it go. */
export function BodyMap({ fill, said, picked, onPick }: {
  fill: (area: string) => string; said: (area: string) => string | undefined; picked: string | null; onPick: (area: string | null) => void;
}) {
  return (
    <div style={{ display: "flex", justifyContent: "center", gap: 16 }}>
      {SIDES.map((g, i) => (
        <svg key={i} viewBox={g.viewBox} role="group" aria-label={i ? "Back" : "Front"} style={{ flex: 1, minWidth: 0, maxWidth: 170, display: "block" }}>
          <path d={g.silhouette} fill={C.body} />
          {Object.entries(g.muscles).map(([area, d]) => {
            const label = said(area);
            const pick = () => onPick(area === picked ? null : area);
            return (
              <path
                key={area} d={d} fill={fill(area)} stroke={C.panel} strokeWidth={3}
                {...(label && {
                  role: "button", tabIndex: 0, style: { cursor: "pointer" }, "aria-pressed": area === picked, "aria-label": label, onClick: pick,
                  onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } },
                })}
              />
            );
          })}
          {/* On top, or its neighbours would cover half of the line. */}
          {picked && g.muscles[picked] && <path d={g.muscles[picked]} fill="none" stroke={C.ink} strokeWidth={7} strokeLinejoin="round" pointerEvents="none" />}
        </svg>
      ))}
    </div>
  );
}

const CLOSE = 380; // how much of the body's 500 the close-up shows
/** Halfway down each area. The outlines are absolute, so every second number is a y. */
const MIDDLE = Object.fromEntries(SIDES.flatMap((g) => Object.entries(g.muscles)).map(([area, d]) => {
  const ys = d.match(/-?[\d.]+/g)!.map(Number).filter((_, i) => i % 2);
  return [area, (Math.min(...ys) + Math.max(...ys)) / 2];
}));

/** What an exercise works, close enough to make out beside its name. */
export function MuscleDisc({ ex, size = 44 }: { ex?: ExerciseDef; size?: number }) {
  const works = (Object.entries(ex?.muscleWeights ?? {}) as [MuscleGroup, number][]).map(([group, share]) => ({ group, share })).sort((a, b) => b.share - a.share);
  const main = works[0] && MUSCLE_TO_SVG[works[0].group];
  const load = areaLoads(works);
  const side = main?.view === "back" ? BACK : FRONT;
  return (
    <span aria-hidden style={{ display: "grid", placeItems: "center", flexShrink: 0, width: size, height: size, borderRadius: size / 2, overflow: "hidden", background: C.ground, color: C.accent }}>
      {main ? (
        <svg viewBox={`60 ${MIDDLE[main.svgKeys[0]] - CLOSE / 2} ${CLOSE} ${CLOSE}`} width={size} height={size} style={{ display: "block" }}>
          <path d={side.silhouette} fill={C.body} />
          {Object.entries(side.muscles).map(([area, d]) => load[area] > 0 && <path key={area} d={d} fill={loadColor(load[area])} />)}
        </svg>
      ) : <Icon name={ex?.dimension === "aerobic" ? "run" : "gym"} size={Math.round(size * 0.5)} />}
    </span>
  );
}
