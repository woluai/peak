// Peak — the last look before a run is kept: where it went, its name, and a note.

import { useMemo, useState } from "react";
import { usePeak, usualTitle, type ActiveRun } from "../../store";
import { C } from "../../theme";
import { GhostButton, PrimaryButton, TextBox, TitleInput, proseStyle } from "../ui";
import { Page } from "../Page";
import { RouteMap, Stats } from "../feed/visuals";
import { figClimb, figFar, figPace } from "../feed/format";
import { climbOf } from "../../engine/run";
import { routeOnly } from "../../engine/runMap";
import { fmtClock } from "../../units";
import { Z_INDEX } from "../../constants/ui";
import type { Live } from "./useLive";

export const MIN_M = 10; // less than this isn't a route

export function SaveRun({ run, live: { points, m, sec }, onBack }: { run: ActiveRun; live: Live; onBack: () => void }) {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const [title, setTitle] = useState(run.title ?? "");
  const [notes, setNotes] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const some = m >= MIN_M;
  const map = useMemo(() => (some ? routeOnly(points) : null), [points, some]);
  const climb = useMemo(() => climbOf(points), [points]);
  const usual = usualTitle("Cardio", Date.parse(run.startedAt)).replace("cardio", run.activity);

  const save = async () => {
    setBusy(true);
    if (!(await s.finishRun({ title: title.trim() || usual, notes, points, sec }))) { setFailed(true); setBusy(false); }
  };
  if (!some) return (
    <Page z={Z_INDEX.picker} back={run.activity === "walk" ? "Walk" : "Run"} onBack={onBack} title="Nothing to save yet" foot={<GhostButton onClick={s.discardRun} style={{ width: "100%", height: 52, color: C.error }}>Discard</GhostButton>}>
      <p style={proseStyle}>The GPS hasn't seen you go anywhere. Go back and carry on, or discard this one.</p>
    </Page>
  );
  return (
    <Page z={Z_INDEX.picker} back={run.activity === "walk" ? "Walk" : "Run"} onBack={onBack} foot={<PrimaryButton onClick={() => void save()} disabled={busy}>Save {run.activity}</PrimaryButton>}>
      <TitleInput value={title} onChange={setTitle} placeholder={usual} label="Title" />
      <div style={{ margin: "14px -24px 0" }}><RouteMap map={map} /></div>
      <div style={{ marginTop: 18 }}>
        <Stats items={[{ label: "Distance", ...figFar(m, sys) }, { label: "Time", value: fmtClock(sec) }, { label: "Pace", ...figPace(sec / (m / 1000), sys) }, ...(climb && climb.up >= 1 ? [{ label: "Climb", ...figClimb(climb.up, sys) }] : [])]} size={22} />
      </div>
      {failed && <p role="alert" style={{ ...proseStyle, color: C.error }}>Storage here is full, so this couldn't be saved. It's still being held: make some room and try again.</p>}
      <TextBox value={notes} onChange={setNotes} placeholder="How did it go?" aria-label="Notes" style={{ marginTop: 20, minHeight: 88 }} />
    </Page>
  );
}
