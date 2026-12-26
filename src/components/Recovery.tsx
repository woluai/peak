// Peak — muscle recovery: how recovered you are, the body tinted by how tired each muscle is,
// then only the muscles still recovering. Derived from logged sets (engine/recovery.ts).
// Tapping a muscle shows its own number and what last trained it.

import { useMemo, useState } from "react";
import { usePeak } from "../store";
import { C, FATIGUE_RAMP } from "../theme";
import { Dot, Info, heroNum, nums, panelStyle, proseStyle, unitStyle } from "./ui";
import { Page } from "./Page";
import { computeRecovery, RECOVERY, type MuscleRecovery } from "../engine";
import { BodyMap } from "../viz/BodyMap";
import { MUSCLE_TO_SVG } from "../data/muscleMap";
import { nowISO } from "../utils/date";
import { Z_INDEX } from "../constants/ui";

/** The work-done ramp over 0–100 fatigue; its first step is the body itself, so a fresh muscle doesn't tint. */
const tint = (fatigue: number) => FATIGUE_RAMP[Math.round((fatigue / 100) * (FATIGUE_RAMP.length - 1))];

export function Recovery() {
  const s = usePeak();
  return s.recoveryOpen ? <RecoveryPage /> : null;
}

function RecoveryPage() {
  const s = usePeak();
  const snap = useMemo(() => computeRecovery(s.data, nowISO()), [s.data]);
  const [picked, setPicked] = useState<string | null>(null); // an SVG region
  // A region shows its most tired group (front and side delts share one); muscles come most tired first.
  const byKey: Record<string, MuscleRecovery> = {};
  for (const m of snap.muscles) for (const k of MUSCLE_TO_SVG[m.group].svgKeys) byKey[k] ??= m;
  const sel = picked ? byKey[picked] : undefined;
  const tired = snap.muscles.filter((m) => !m.ready);

  return (
    <Page
      z={Z_INDEX.recovery}
      title="Recovery"
      onBack={() => s.set({ recoveryOpen: false })}
      aside={
        <Info title="Recovery">
          <p style={{ ...proseStyle, margin: 0 }}>
            Each logged set tires the muscles it works, and about two thirds of that fades every {RECOVERY.tauHours} hours. A muscle is ready again at {100 - RECOVERY.readyThreshold}%. The big number is the average of them all. Sleep, food and soreness aren't measured.
          </p>
        </Info>
      }
    >
      <div aria-live="polite">
        <div style={heroNum(64)} aria-label={`${sel?.recovered ?? snap.overall}% recovered`}>{sel?.recovered ?? snap.overall}<span style={unitStyle}>%</span></div>
        <div style={{ ...nums, minHeight: 22, fontSize: 14, lineHeight: "22px", color: C.inkDust }}>
          {sel && `${sel.label} · ${sel.last ? `${sel.last.title}, ${sel.last.dayLabel.toLowerCase()}` : "not trained"}`}
        </div>
      </div>
      <div style={{ ...panelStyle, marginTop: 12, padding: 24 }}>
        <BodyMap fill={(area) => tint(byKey[area]?.fatigue ?? 0)} said={(area) => byKey[area] && `${byKey[area].label}, ${byKey[area].recovered}% recovered`} picked={picked} onPick={setPicked} />
      </div>
      <div style={{ marginTop: 16 }}>
        {!tired.length && <p style={{ margin: 0, fontSize: 16, lineHeight: "24px", color: C.ink }}>All fresh</p>}
        {tired.map((m) => (
          <div key={m.group} style={{ ...nums, display: "flex", alignItems: "center", gap: 12, minHeight: 44, fontSize: 16, color: C.ink }}>
            <Dot color={tint(m.fatigue)} size={10} />
            <span style={{ flex: 1 }}>{m.label}</span>
            <span style={{ color: C.inkDust }}>{m.readyIn.replace("in ", "")}</span>
          </div>
        ))}
      </div>
    </Page>
  );
}
