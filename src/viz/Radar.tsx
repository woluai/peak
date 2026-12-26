// Peak — the spider graph: six stats from E (centre) to S (edge). One outline in the
// overall rank's colour; the dotted line is four weeks ago. A stat with no result leaves a gap.
// With `onPick` each stat's name can be pressed, for when there are no rows under the graph.
import { C } from "../theme";
import { GRADES, stepOf } from "../engine/game";

export type RadarAxis = { name: string; score: number | null; was: number | null };

const CX = 171, CY = 150, INNER = 34.8, STEP = 13.53; // each rank is one ring wide

export function Radar({ axes, color, onPick }: { axes: RadarAxis[]; color: string; onPick?: (i: number) => void }) {
  const radius = (score: number) => {
    const k = stepOf(score);
    const to = GRADES[k + 1]?.from ?? 100;
    return INNER + (k + (score - GRADES[k].from) / (to - GRADES[k].from)) * STEP;
  };
  const at = (i: number, r: number) => {
    const a = (-90 + (i * 360) / axes.length) * (Math.PI / 180);
    return [CX + Math.cos(a) * r, CY + Math.sin(a) * r] as const;
  };
  const edge = INNER + GRADES.length * STEP;
  /** Joins neighbouring tested stats only, so a missing one is a visible gap. */
  const outline = (key: "score" | "was") => {
    const n = axes.length;
    return axes.map((a, i) => {
      const next = axes[(i + 1) % n];
      if (a[key] == null || next[key] == null) return "";
      return `M${at(i, radius(a[key]!)).join(" ")}L${at((i + 1) % n, radius(next[key]!)).join(" ")}`;
    }).join("");
  };
  const scored = axes.flatMap((a, i) => (a.score == null ? [] : [at(i, radius(a.score))]));
  const said = axes.map((a) => `${a.name} ${a.score == null ? "not tested" : `${GRADES[stepOf(a.score)].g}, ${a.score}`}`).join("; ");
  return (
    <svg viewBox="0 0 342 304" width="100%" role={onPick ? "group" : "img"} aria-label={`Your stats: ${said}`} style={{ display: "block", overflow: "visible" }}>
      <g fill="none" stroke={C.focus}>
        {GRADES.map((g, i) => <circle key={g.g} cx={CX} cy={CY} r={INNER + (i + 1) * STEP} strokeOpacity={i === GRADES.length - 1 ? 0.26 : 0.09} />)}
        {axes.map((a, i) => <path key={a.name} d={`M${CX} ${CY}L${at(i, edge).join(" ")}`} strokeOpacity={0.12} />)}
      </g>
      {scored.length > 2 && <path d={`M${scored.map((p) => p.join(" ")).join("L")}Z`} fill={color} fillOpacity={0.28} />}
      <path d={outline("was")} fill="none" stroke={C.focus} strokeOpacity={0.55} strokeWidth={1.2} strokeDasharray=".1 4" strokeLinecap="round" />
      <path d={outline("score")} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {scored.map((p) => <circle key={p.join()} cx={p[0]} cy={p[1]} r={2.5} fill="#fff" />)}
      {axes.map((a, i) => {
        const [x, y] = at(i, edge + 8);
        const side = Math.abs(x - CX) < 2 ? "middle" : x > CX ? "start" : "end";
        const ty = side === "middle" ? (y < CY ? y - 6 : y + 15) : y + 4;
        const label = <text x={x} y={ty} textAnchor={side} fontSize={13} fontWeight={500} fill={a.score == null ? C.inkDust : C.ink}>{a.name}</text>;
        if (!onPick) return <g key={a.name}>{label}</g>;
        return (
          <g key={a.name} role="button" tabIndex={0} aria-label={a.name} style={{ cursor: "pointer" }} onClick={() => onPick(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(i); } }}>
            <rect x={side === "middle" ? x - 36 : side === "start" ? x - 4 : x - 68} y={ty - 27} width={72} height={44} fill="transparent" />
            {label}
          </g>
        );
      })}
    </svg>
  );
}
