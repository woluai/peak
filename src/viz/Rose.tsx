// Peak — how a whole divides, around a circle (DESIGN.md → Pictures): a petal each, its area the share.

import { C } from "../theme";
import { loadColor } from "../components/feed/visuals";
import { nums } from "../components/ui";
import { W } from "./Trend";

const R = 96, MID = W / 2, CY = 144;
const place = (deg: number, r: number) => [MID + r * Math.sin((deg * Math.PI) / 180), CY - r * Math.cos((deg * Math.PI) / 180)].map((n) => n.toFixed(1)).join(" ");
/** "12%", and never 0% for something that was there. */
const percent = (share: number) => (share < 0.005 ? "<1%" : `${Math.round(share * 100)}%`);

/** `parts` go clockwise from the top, and the biggest reaches the circle. One with nothing keeps its place and its name. */
export function Rose({ parts, label }: { parts: { name: string; share: number }[]; label: string }) {
  const most = Math.max(...parts.map((p) => p.share));
  const turn = 360 / parts.length;
  return (
    <svg viewBox={`0 0 ${W} 292`} width="100%" role="img" aria-label={`${label}: ${parts.map((p) => `${p.name} ${p.share ? percent(p.share) : "none"}`).join(", ")}`} style={{ ...nums, display: "block" }}>
      <circle cx={MID} cy={CY} r={R} fill="none" stroke={C.ghost} opacity={0.6} />
      {parts.map((p, i) => {
        const at = i * turn, r = R * Math.sqrt(p.share / most), side = Math.sin((at * Math.PI) / 180);
        const [x, y] = place(at, R + 15).split(" ").map(Number);
        const down = y > CY ? 10 : y < CY - R / 2 ? -10 : 0; // clear of the circle, above and below
        return (
          <g key={p.name} textAnchor={side > 0.2 ? "start" : side < -0.2 ? "end" : "middle"}>
            {p.share > 0 && <path d={`M${place(at, 0)}L${place(at - turn / 2 + 2, r)}A${r} ${r} 0 0 1 ${place(at + turn / 2 - 2, r)}Z`} fill={loadColor(p.share / most)} />}
            <text x={x} y={y + down + (p.share ? -3 : 5)} fontSize={13} fill={p.share ? C.inkDust : C.inkWorn}>{p.name}</text>
            {p.share > 0 && <text x={x} y={y + down + 14} fontSize={16} fontWeight={600} fill={C.ink}>{percent(p.share)}</text>}
          </g>
        );
      })}
    </svg>
  );
}
