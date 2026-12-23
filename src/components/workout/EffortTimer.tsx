// Peak — a hold or a cardio effort on the clock (DESIGN.md → Timed efforts): three seconds to get into
// position over the blurred screen, then one number and the way to your target.

import type { ActiveSession } from "../../store";
import { usePeak } from "../../store";
import { C } from "../../theme";
import { GhostButton, PrimaryButton, heroNum, nums, unitStyle } from "../ui";
import { ring, useNow, useRingAt } from "./live";
import { EXERCISE_BY_ID } from "../../data/exercises";
import { fmtClock } from "../../units";
import { Z_INDEX } from "../../constants/ui";
import { useEffect } from "react";

export const LEAD_MS = 3000;

export function EffortTimer({ a, onStop }: { a: ActiveSession; onStop: (sec: number) => void }) {
  const s = usePeak();
  const { exId, setId, from, target } = a.timing!;
  const now = useNow(true, 200);
  const lead = Math.ceil((from - now) / 1000);
  const sec = Math.max(0, Math.floor((now - from) / 1000));
  const e = a.exercises.find((x) => x.id === exId);
  const at = e?.sets.findIndex((x) => x.id === setId) ?? -1;
  const { restSound } = s.data.settings;
  useRingAt(target ? from + target * 1000 : null, restSound);
  const waiting = lead > 0;
  useEffect(() => { if (!waiting && Date.now() - from < 1000) ring(restSound); }, [waiting]);

  const off = () => s.editActive((x) => ({ ...x, timing: null }));
  const name = EXERCISE_BY_ID[e?.exerciseId ?? ""]?.name ?? "Set";
  const togo = target - sec;
  return (
    <div role="dialog" aria-label={`${name}, timer`} style={{ position: "absolute", inset: 0, zIndex: Z_INDEX.modal, background: C.ground, color: C.ink }}>
      <div aria-hidden={waiting} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", padding: "84px 24px max(30px, env(safe-area-inset-bottom))", filter: waiting ? "blur(16px)" : "none", transition: "filter 260ms cubic-bezier(0.23, 1, 0.32, 1)" }}>
        <div style={{ fontSize: 20, lineHeight: "26px", fontWeight: 600 }}>{name}</div>
        <div style={{ ...nums, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>Set {at + 1} of {e?.sets.length ?? 1}</div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div role="timer" style={heroNum(sec >= 3600 ? 84 : 112)}>{fmtClock(sec)}</div>
          {target > 0 && (
            <>
              <div aria-hidden style={{ height: 4, marginTop: 28, borderRadius: 2, background: C.hair, overflow: "hidden" }}>
                <div style={{ height: "100%", background: C.ink, transformOrigin: "left", transform: `scaleX(${Math.min(1, sec / target)})` }} />
              </div>
              <div style={{ ...nums, ...unitStyle, marginTop: 12 }}>{togo > 0 ? `${fmtClock(togo)} to ${fmtClock(target)}` : togo === 0 ? "That's your target" : `${fmtClock(-togo)} past ${fmtClock(target)}`}</div>
            </>
          )}
        </div>
        <PrimaryButton onClick={() => onStop(sec)} disabled={waiting}>Stop</PrimaryButton>
        <GhostButton onClick={off} style={{ height: 48, marginTop: 8, background: "none", color: C.inkDust }}>Cancel</GhostButton>
      </div>
      {waiting && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 24px" }}>
          <div style={{ fontSize: 20, lineHeight: "26px", fontWeight: 600, textAlign: "center" }}>{name}{target ? `, ${fmtClock(target)}` : ""}</div>
          <div role="timer" aria-live="assertive" style={{ ...heroNum(170), margin: "28px 0 40px" }}>{lead}</div>
          <div style={{ display: "flex", gap: 10 }}>
            <GhostButton onClick={off} style={{ height: 48 }}>Cancel</GhostButton>
            <GhostButton onClick={() => s.editActive((x) => ({ ...x, timing: { ...x.timing!, from: Date.now() } }))} style={{ height: 48 }}>Start now</GhostButton>
          </div>
        </div>
      )}
    </div>
  );
}
