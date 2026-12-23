// Peak — when a workout began and how long it took.

import type { CSSProperties, ReactNode } from "react";
import { C } from "../../theme";
import { inputStyle, nums } from "../ui";
import { joinFig, figMin } from "../feed/format";
import { localDayKey } from "../../utils/date";
import { pad2 } from "../../units";

export type When = { start: number; min: number | null };
/** ISO time it ended, which is what a workout is filed under. Never later than now. */
export const endOf = ({ start, min }: When): string => new Date(Math.min(Date.now(), start + (min ?? 0) * 60_000)).toISOString();

const field: CSSProperties = { ...inputStyle, ...nums, width: "auto", height: 40, padding: "0 10px", colorScheme: "dark" };
const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <label style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 48, fontSize: 16, fontWeight: 560, color: C.ink }}><span style={{ flex: 1 }}>{label}</span>{children}</label>
);

export function WhenFields({ value: { start, min }, onChange, took = true }: { value: When; onChange: (v: When) => void; took?: boolean }) {
  const at = new Date(start);
  const day = localDayKey(at), time = `${pad2(at.getHours())}:${pad2(at.getMinutes())}`;
  // A cleared picker gives "", which keeps the moment it had.
  const move = (d: string, t: string) => { const ms = Date.parse(`${d || day}T${t || time}`); if (Number.isFinite(ms)) onChange({ start: ms, min }); };
  return (
    <div>
      <Line label="Date"><input className="pk-cell" type="date" max={localDayKey()} value={day} onChange={(e) => move(e.target.value, time)} style={field} /></Line>
      <Line label={took ? "Started at" : "Time"}><input className="pk-cell" type="time" value={time} onChange={(e) => move(day, e.target.value)} style={field} /></Line>
      {took && <Line label="Took">
        {min != null && min >= 60 && <span style={{ ...nums, fontSize: 15, fontWeight: 430, color: C.inkWorn }}>{joinFig(figMin(min))}</span>}
        <input className="pk-cell" inputMode="numeric" value={min ?? ""} placeholder="–" onFocus={(e) => e.currentTarget.select()} onChange={(e) => { const n = parseInt(e.target.value.replace(/\D/g, ""), 10); onChange({ start, min: n > 0 ? Math.min(n, 1440) : null }); }} style={{ ...field, width: 64, textAlign: "center" }} />
        <span style={{ fontSize: 15, fontWeight: 430, color: C.inkDust }}>min</span>
      </Line>}
    </div>
  );
}
