// Peak — a day's eating as a ring: how much of the target, and how much of that was protein, carbs and fat.
import { C } from "../theme";
import { MACROS } from "../engine/food";
import { heroNum, labelStyle, nums } from "../components/ui";
import type { MacroId, Macros } from "../types";

/** Protein is the one people chase, so it's the coral one. The other two differ in lightness as well as hue. */
export const MACRO_COLOR: Record<MacroId, string> = { protein: C.accent, carbs: "#A9C3C9", fat: "#4A8496" };

export function MacroRing({ eaten, target, lead, size = 138 }: { eaten: Macros; target?: number; lead: "kcal" | "protein"; size?: number }) {
  const T = 11, r = (size - T) / 2, round = 2 * Math.PI * r;
  const amount = eaten[lead];
  const parts = lead === "protein" ? [["protein", amount] as const] : MACROS.map(([id, , per]) => [id, eaten[id] * per] as const);
  const sum = parts.reduce((n, [, v]) => n + v, 0);
  const full = target ? Math.min(1, amount / target) : amount > 0 ? 1 : 0;
  let at = 0;
  const unit = lead === "kcal" ? "kcal" : "g protein";
  return (
    <div role="img" aria-label={`${Math.round(amount).toLocaleString()}${target ? ` of ${target.toLocaleString()}` : ""} ${lead === "kcal" ? "calories" : "grams of protein"}`} style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: "block", transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.field} strokeWidth={T} />
        {sum > 0 && parts.map(([id, v]) => {
          const len = (v / sum) * full * round, from = at;
          at += len;
          return <circle key={id} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={MACRO_COLOR[id]} strokeWidth={T} strokeDasharray={`${Math.max(0, len - (parts.length > 1 ? 2 : 0))} ${round}`} strokeDashoffset={-from} />;
        })}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 5 }}>
        <span style={heroNum(34)}>{Math.round(amount).toLocaleString()}</span>
        <span style={{ ...labelStyle, ...nums }}>{target ? `of ${target.toLocaleString()} ${unit}` : unit}</span>
      </div>
    </div>
  );
}
