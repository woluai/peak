// Peak — settings: units, how a workout behaves, and your data: in from Hevy, out to a file and back.

import { useMemo, useState, type ReactNode } from "react";
import { usePeak, usualTitle } from "../store";
import { C } from "../theme";
import { GhostButton, PrimaryButton, Section, Sheet, Stepper, heroNum, nums, proseStyle, unitStyle } from "./ui";
import { Choice, Menu, MenuItem } from "./Menu";
import { Page } from "./Page";
import { Icon } from "./Icon";
import { CheckRow, LinkRow, RowText } from "./list";
import { ExercisePickerModal } from "./ExercisePickerModal";
import { MEASURES } from "./Body";
import { count, fmtDay, fmtShort } from "./feed/format";
import { muscleLabel } from "../data/exerciseCatalog";
import { holds, readHevy, withHevy, writeHevy, type NameMatch } from "../data/hevy";
import { readBackup } from "../data/migration";
import { readGpx, withRuns } from "../data/gpx";
import { runsOf } from "../data/runs";
import { fmtClock } from "../units";
import { localDayKey } from "../utils/date";
import { pickText, pickTexts, saveText } from "../utils/file";
import { MAX_REST, REST_STEP, Z_INDEX } from "../constants/ui";
import type { PeakData, UnitSystem } from "../types";

const UNITS: [UnitSystem, string][] = [["metric", "Kilograms and kilometres"], ["imperial", "Pounds and miles"]];

export function Settings() {
  const s = usePeak();
  if (!s.settingsOpen) return null;
  return <><Main />{s.importOpen && <FromHevy />}</>;
}

function Main() {
  const s = usePeak();
  const { settings, sessions, unitSystem } = s.data;
  const [said, setSaid] = useState<ReactNode>(null);
  const keep = async (name: string, text: string, type: string) => { if (await saveText(name, text, type)) setSaid(`Saved as ${name}.`); };
  const restore = async () => {
    const text = await pickText(".json,application/json");
    if (text == null) return;
    const next = readBackup(text);
    setSaid(next ? null : <span style={{ color: C.error }}>That file isn't a backup from Peak.</span>);
    if (next) s.set({ restoring: next });
  };
  const backUp = async () => {
    const runs = await runsOf(sessions.filter((x) => x.run).map((x) => x.id));
    await keep(`peak-backup-${localDayKey()}.json`, JSON.stringify({ ...s.data, runs }), "application/json");
  };
  const addRuns = async () => {
    const texts = await pickTexts(".gpx,application/gpx+xml");
    if (!texts.length) return;
    const found = texts.map(readGpx).filter((x) => x != null).map((x) => ({ ...x, title: x.title || usualTitle("Cardio", x.points[0].t).replace("cardio", x.activity) }));
    const { data, added, had } = withRuns(s.data, found), bad = texts.length - found.length;
    if (added) s.replaceData(data, `${count(added, "run")} imported`);
    setSaid([
      had && `${count(had, "run")} already here.`,
      bad && `${count(bad, "file")} couldn't be read. A run needs to be a .gpx file with the time at each point.`,
    ].filter(Boolean).join(" ") || null);
  };
  const { native } = s.recorder ?? {};
  return (
    <Page z={Z_INDEX.page} back="You" onBack={() => s.set({ settingsOpen: false })} title="Settings">
      <div style={{ marginTop: 12 }}>
        <Choice label="Units" value={UNITS.find(([id]) => id === unitSystem)![1]}>
          {UNITS.map(([id, name]) => <MenuItem key={id} checked={id === unitSystem} onClick={() => s.setUnitSystem(id)}>{name}</MenuItem>)}
        </Choice>
      </div>
      <Section name="During a workout" top={32}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 48 }}>
          <RowText title="Rest between sets" sub="Each exercise can have its own" />
          <Stepper label="rest" value={settings.restSec ? fmtClock(settings.restSec) : "Off"} onStep={(by) => s.setSettings({ restSec: Math.max(0, Math.min(MAX_REST, settings.restSec + by * REST_STEP)) })} />
        </div>
        <CheckRow on={settings.restSound} onClick={() => s.setSettings({ restSound: !settings.restSound })} title="Sound when rest is over" />
        <CheckRow on={settings.keepAwake} onClick={() => s.setSettings({ keepAwake: !settings.keepAwake })} title="Keep the screen on" />
        <CheckRow on={settings.rpe} onClick={() => s.setSettings({ rpe: !settings.rpe })} title="RPE column" sub="How hard each set felt, from 1 to 10" />
      </Section>
      <Section name="Running">
        {s.recorder && <CheckRow on={settings.autoPause} onClick={() => s.setSettings({ autoPause: !settings.autoPause })} title="Pause when I stop" />}
        {native && <CheckRow on={settings.runVoice} onClick={() => s.setSettings({ runVoice: !settings.runVoice })} title={`Say each ${unitSystem === "imperial" ? "mile" : "kilometer"}`} />}
        <CheckRow on={settings.streets} onClick={() => s.setSettings({ streets: !settings.streets })} title="Streets on maps" sub="The map services see which areas you look at, replays included" />
      </Section>
      <Section name="Your data">
        <p style={{ ...proseStyle, marginTop: -4 }}>{sessions.length ? `Your ${count(sessions.length, "workout")} ${sessions.length === 1 ? "is" : "are"} kept on this device and nowhere else. A backup is one file with everything in it.` : "What you log is kept on this device and nowhere else."}</p>
        {s.saveFailed && <p role="alert" style={{ ...proseStyle, color: C.error }}>Storage here is full, so your latest changes aren't saved. Back up before you close Peak.</p>}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
          <GhostButton onClick={() => void backUp()}>Back up</GhostButton>
          <GhostButton onClick={() => void restore()}>Restore</GhostButton>
          <GhostButton onClick={() => void keep(`peak-workouts-${localDayKey()}.csv`, writeHevy(sessions, unitSystem), "text/csv")}>Export as CSV</GhostButton>
        </div>
        <p aria-live="polite" style={{ ...proseStyle, margin: said ? "10px 0 0" : 0, overflowWrap: "anywhere" }}>{said}</p>
        <div style={{ marginTop: 10 }}><LinkRow onClick={() => s.set({ importOpen: true })}>Import from Hevy</LinkRow><LinkRow onClick={() => void addRuns()}>Import runs from GPX files</LinkRow></div>
      </Section>
      {s.restoring && <Restore next={s.restoring} />}
    </Page>
  );
}

/** What a log holds: "26 workouts, 2 routines and 14 weigh-ins, the latest workout on Thu Dec 17". */
function holding(d: PeakData): string {
  const parts = [count(d.sessions.length, "workout"), d.routines.length && count(d.routines.length, "routine"), d.customExercises.length && `${count(d.customExercises.length, "exercise")} of your own`, d.measurements.length && count(d.measurements.length, "body measurement")].filter(Boolean) as string[];
  const last = parts.pop();
  return `${parts.length ? `${parts.join(", ")} and ${last}` : last}${d.sessions.length ? `. The latest workout is from ${fmtDay(d.sessions[0].createdAt)}` : ""}.`;
}

function Restore({ next }: { next: PeakData }) {
  const s = usePeak();
  const close = () => s.set({ restoring: null });
  return (
    <Sheet title="Restore this backup?" onClose={close}>
      <p style={{ ...proseStyle, margin: 0 }}><b style={{ fontWeight: 600, color: C.ink }}>In the backup:</b> {holding(next)}</p>
      <p style={proseStyle}><b style={{ fontWeight: 600, color: C.ink }}>Here now, to be replaced:</b> {holding(s.data)}</p>
      <PrimaryButton style={{ marginTop: 22 }} onClick={() => { s.replaceData(next, "Backup restored"); close(); }}>Replace with the backup</PrimaryButton>
    </Sheet>
  );
}

// ── From Hevy ────────────────────────────────────────────────────────────────
/** A file from Hevy: what's in it and what each exercise becomes, before any of it is kept. */
function FromHevy() {
  const s = usePeak();
  const { data, importFile } = s;
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [choosing, setChoosing] = useState<NameMatch | null>(null);
  const [all, setAll] = useState(false);
  const f = useMemo(() => (importFile == null ? null : readHevy(importFile, data, picks)), [importFile, data, picks]);

  const choose = async () => {
    const text = await pickText(".csv,text/csv");
    if (text == null) return;
    setPicks({});
    s.set({ importFile: text });
  };
  const close = () => s.set({ importOpen: false, importFile: null });
  const [things, what] = f?.kind === "body" ? [f.measurements.map((m) => m.at), "measurement"] : [f?.sessions.map((x) => x.createdAt) ?? [], "workout"];
  const n = things.length, [from, to] = [things.reduce((a, b) => (a < b ? a : b), things[0]), things.reduce((a, b) => (a > b ? a : b), things[0])];
  const add = () => {
    s.replaceData(withHevy(data, f!), `${count(n, what)} imported`);
    s.set({ importOpen: false, importFile: null, settingsOpen: false, tab: "you", youTab: "workouts", bodyOpen: f!.kind === "body" });
  };

  const own = f?.kind === "workouts" ? f.names.filter((x) => f.own.includes(x.ex)) : [];
  const matched = f?.kind === "workouts" ? f.names.filter((x) => !f.own.includes(x.ex)) : [];
  const row = (x: NameMatch) => (
    <Match key={x.title} name={x} own={own.includes(x)} onChoose={() => setChoosing(x)} onOwn={() => setPicks({ ...picks, [x.title]: "" })} />
  );

  return (
    <>
      <Page z={Z_INDEX.page} back="Settings" onBack={close} title="Import from Hevy"
        foot={n ? <PrimaryButton onClick={add}>Import {count(n, what)}</PrimaryButton> : <PrimaryButton onClick={() => void choose()}>{importFile == null ? "Choose file" : "Choose another file"}</PrimaryButton>}>
        {importFile == null ? (
          <>
            <p style={proseStyle}>In Hevy, open Settings, then Export & Import Data, and export your workouts. Choose that file here.</p>
            <p style={proseStyle}>Every set comes with its weight, reps, kind and RPE, and every workout with its date, length, supersets and notes. Hevy's file has no routines or photos in it.</p>
            <p style={proseStyle}>Body measurements are a second file. It goes in the same way.</p>
          </>
        ) : !f ? (
          <p role="alert" style={{ ...proseStyle, color: C.error }}>That isn't a file from Hevy. It should end in .csv and hold your workouts or your measurements.</p>
        ) : (
          <>
            {n ? (
              <>
                <div style={{ marginTop: 20 }}><span style={heroNum(40)}>{n.toLocaleString()}</span> <span style={unitStyle}>new {what}{n === 1 ? "" : "s"}</span></div>
                <p style={{ ...proseStyle, ...nums }}>{[...new Set([fmtShort(from), fmtShort(to)])].join(" to ")}{f.kind === "body" && `: ${MEASURES.filter(([id]) => f.measurements.some((m) => m.values[id] != null)).map(([, label]) => label.toLowerCase()).join(", ")}`}.</p>
              </>
            ) : <p style={proseStyle}>{f.had ? `Everything in this file is already here: ${count(f.had, what)}.` : "There's nothing in this file to add."}</p>}
            {n > 0 && f.had > 0 && <p style={proseStyle}>{count(f.had, what)} already here {f.had === 1 ? "stays" : "stay"} as {f.had === 1 ? "it is" : "they are"}.</p>}
            {f.bad > 0 && <p style={proseStyle}>{count(f.bad, what)} can't be added, because Peak can't read the date.</p>}
            {own.length > 0 && (
              <Section name="Added as your own exercises" aside={own.length} top={32}>
                <p style={{ ...proseStyle, marginTop: -4, marginBottom: 6 }}>Peak doesn't have these. Tap one to use an exercise it does have.</p>
                {own.map(row)}
              </Section>
            )}
            {matched.length > 0 && (
              <Section name="Matched to Peak's exercises" aside={matched.length} top={32}>
                {all ? matched.map(row) : <GhostButton onClick={() => setAll(true)}>See all {matched.length}</GhostButton>}
              </Section>
            )}
          </>
        )}
      </Page>
      {choosing && (
        <ExercisePickerModal mode="swap" title={choosing.title} only={(ex) => holds(ex, choosing.sets)} onClose={() => setChoosing(null)}
          onPick={(id) => setPicks({ ...picks, [choosing.title]: id })} />
      )}
    </>
  );
}

/** Hevy's name for an exercise and what it becomes. */
function Match({ name: { title, ex, sets }, own, onChoose, onOwn }: { name: NameMatch; own: boolean; onChoose: () => void; onOwn: () => void }) {
  return (
    <Menu label={`${title}, ${own ? "its own exercise" : ex.name}`} align="left" width={250} style={{ width: "100%", height: "auto", minHeight: 54, justifyContent: "space-between", gap: 8, textAlign: "left" }}
      trigger={<><RowText title={title} sub={own ? [count(sets.length, "set"), ...ex.primaryMuscles.map((m) => muscleLabel(m).toLowerCase())].join(", ") : ex.name} /><Icon name="down" size={18} /></>}>
      <MenuItem onClick={onChoose}>Choose {own ? "an" : "another"} exercise</MenuItem>
      {!own && <MenuItem onClick={onOwn}>Keep as its own exercise</MenuItem>}
    </Menu>
  );
}
