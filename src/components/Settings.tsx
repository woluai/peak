// Peak — settings: units, how a workout behaves, and your data: in from Hevy, out to a file and back.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePeak, usualTitle } from "../store";
import { C } from "../theme";
import { GhostButton, Info, PrimaryButton, Section, Sheet, Stepper, heroNum, labelStyle, nums, proseStyle, unitStyle } from "./ui";
import { Choice, Menu, MenuItem } from "./Menu";
import { Page } from "./Page";
import { Icon } from "./Icon";
import { CheckRow, LinkRow, RowText, oneLine } from "./list";
import { WoluLogin, WoluMark } from "./WoluLogin";
import { MakerMark, ModelSheet } from "./ModelSheet";
import { goesTo, type Listing } from "../screens/coachModels";
import { ExercisePickerModal } from "./ExercisePickerModal";
import { MEASURES } from "./Body";
import { count, fmtShort } from "./feed/format";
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
import type { Usage, Who, Wolu } from "../wolu";

const UNITS: [UnitSystem, string, string][] = [["metric", "kg, km", "Kilograms and kilometers"], ["imperial", "lb, mi", "Pounds and miles"]];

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
    setSaid(next ? null : <span style={{ color: C.error }}>Not a backup from Peak</span>);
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
      had && `${count(had, "run")} already here`,
      bad && `${count(bad, "file")} skipped: needs GPX with times`,
    ].filter(Boolean).join(". ") || null);
  };
  const { native } = s.recorder ?? {};
  return (
    <Page z={Z_INDEX.page} onBack={() => s.set({ settingsOpen: false })} title="Settings">
      <Choice label="Units" value={UNITS.find(([id]) => id === unitSystem)![1]}>
        {UNITS.map(([id, , name]) => <MenuItem key={id} checked={id === unitSystem} onClick={() => s.setUnitSystem(id)}>{name}</MenuItem>)}
      </Choice>
      {s.wolu && <Account wolu={s.wolu} />}
      <Section name="Workout" top={24}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 48 }}>
          <RowText title="Rest timer" />
          <Stepper label="rest" value={settings.restSec ? fmtClock(settings.restSec) : "Off"} onStep={(by) => s.setSettings({ restSec: Math.max(0, Math.min(MAX_REST, settings.restSec + by * REST_STEP)) })} />
        </div>
        <CheckRow on={settings.restSound} onClick={() => s.setSettings({ restSound: !settings.restSound })} title="Rest sound" />
        <CheckRow on={settings.keepAwake} onClick={() => s.setSettings({ keepAwake: !settings.keepAwake })} title="Keep screen on" />
        <CheckRow on={settings.rpe} onClick={() => s.setSettings({ rpe: !settings.rpe })} title="RPE column" sub="Effort, 1 to 10" />
      </Section>
      <Section name="Running" top={32}>
        {s.recorder && <CheckRow on={settings.autoPause} onClick={() => s.setSettings({ autoPause: !settings.autoPause })} title="Auto-pause" />}
        {native && <CheckRow on={settings.runVoice} onClick={() => s.setSettings({ runVoice: !settings.runVoice })} title={`Say each ${unitSystem === "imperial" ? "mile" : "kilometer"}`} />}
        <CheckRow on={settings.streets} onClick={() => s.setSettings({ streets: !settings.streets })} title="Streets on maps" sub="Map servers see the area" />
      </Section>
      <Section name="Data" top={32}>
        <p style={{ ...proseStyle, margin: "-6px 0 6px" }}>Everything stays on this device{settings.coachAsks && ", except what goes to Wolu"}</p>
        {s.saveFailed && <p role="alert" style={{ ...proseStyle, margin: "0 0 6px", color: C.error }}>Storage is full. Back up before closing Peak.</p>}
        <p aria-live="polite" style={{ ...proseStyle, margin: said ? "0 0 6px" : 0, color: C.ink, overflowWrap: "anywhere" }}>{said}</p>
        <LinkRow onClick={() => void backUp()}>Back up</LinkRow>
        <LinkRow onClick={() => void restore()}>Restore</LinkRow>
        <LinkRow onClick={() => void keep(`peak-workouts-${localDayKey()}.csv`, writeHevy(sessions, unitSystem), "text/csv")}>Export CSV</LinkRow>
        <LinkRow onClick={() => s.set({ importOpen: true })}>Import from Hevy</LinkRow>
        <LinkRow onClick={() => void addRuns()}>Import GPX runs</LinkRow>
      </Section>
      {s.restoring && <Restore next={s.restoring} />}
    </Page>
  );
}

/** The Wolu account. Nothing in Peak needs one. */
function Account({ wolu }: { wolu: Wolu }) {
  const s = usePeak();
  const [who, setWho] = useState<Who | null>();   // undefined until the keychain has answered
  const [usage, setUsage] = useState<Usage | null>(); // undefined while it's being read
  const [open, setOpen] = useState(false);
  const [why, setWhy] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [listing, setListing] = useState<Listing | null>(); // undefined while it's being read
  const list = () => { setListing((l) => l ?? undefined); wolu.models().then(setListing, () => setListing((l) => l ?? null)); };
  const { coachAsks, coachModel } = s.data.settings;
  const turn = useRef(0);                         // an answer to an older question is dropped
  const readUsage = (mine: number) => wolu.usage().catch(() => null).then((u) => { if (mine === turn.current) setUsage(u); });
  useEffect(() => {
    const mine = ++turn.current, tell = (w: Who | null) => { if (mine === turn.current) setWho(w); };
    void wolu.account().then(tell).then(() => wolu.check()).then(tell).catch(() => tell(null)).then(() => readUsage(mine));
    return () => { turn.current++; };
  }, [wolu]);

  const signOut = async () => {
    turn.current++;
    setWho(null);
    setWhy(null);
    s.setSettings({ coachAsks: false, coachModel: undefined }); // whoever is next says so for themselves
    setListing(undefined);
    try { await wolu.signOut(); } catch { setWho(who); setWhy("Couldn't sign out. Try again."); }
  };
  if (who === undefined) return null;
  return (
    <Section name="Account" top={24}>
      {who
        ? (
          <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 48 }}>
            <RowText title={who.name || who.email || "Signed in"} sub={who.name ? who.email : "Wolu"} />
            <GhostButton onClick={() => void signOut()}>Sign out</GhostButton>
          </div>
        )
        : (
          <GhostButton onClick={() => setOpen(true)} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, width: "100%", height: 48, fontSize: 16 }}>
            <WoluMark size={20} />Log in with Wolu
          </GhostButton>
        )}
      {who && usage !== null && <Plan usage={usage} />}
      {who && <CheckRow on={coachAsks} onClick={() => s.setSettings({ coachAsks: !coachAsks })} title="Use Wolu" sub={`Sends photos of food, and your questions to the coach with your log, to ${goesTo(coachModel)}`} />}
      {who && coachAsks && (
        <LinkRow onClick={() => { setPicking(true); list(); }} value={<span style={{ display: "flex", alignItems: "center", gap: 8, maxWidth: 220 }}>{coachModel && <MakerMark model={coachModel} size={18} />}<span style={oneLine}>{coachModel?.name ?? "Automatic"}</span></span>}>Model</LinkRow>
      )}
      {picking && <ModelSheet listing={listing} value={coachModel} onPick={(m) => s.setSettings({ coachModel: m })} onRetry={list} onClose={() => setPicking(false)} />}
      <p role="alert" style={{ ...proseStyle, margin: why ? "0 0 6px" : 0, color: C.error }}>{why}</p>
      {open && <WoluLogin wolu={wolu} onClose={() => setOpen(false)} onDone={(w) => { setWho(w); setUsage(undefined); setOpen(false); void readUsage(++turn.current); }} />}
    </Section>
  );
}

/** What's gone of the Wolu plan, counted the way Wolu's own settings do. Holds its place while it's being read. */
function Plan({ usage: u }: { usage?: Usage }) {
  const gone = u && u.limit > 0 ? Math.min(1, u.used / u.limit) : 0, out = gone >= 1;
  return (
    <div style={{ ...nums, margin: "8px 0 6px", fontSize: 14, lineHeight: "19px", color: C.inkDust }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
        <span>{u ? `${u.plan} plan` : "Plan"}</span>
        {u && u.limit > 0 && <span><b style={{ fontWeight: 600, color: out ? C.error : C.ink }}>${u.used.toFixed(2)}</b> of ${u.limit.toFixed(2)}</span>}
      </div>
      {(!u || u.limit > 0) && (
        <div role="progressbar" aria-label="Wolu plan used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={u && Math.round(gone * 100)} style={{ height: 5, margin: "8px 0 6px", borderRadius: 3, background: C.hair, overflow: "hidden" }}>
          <div style={{ width: `${gone * 100}%`, height: "100%", borderRadius: 3, background: out ? C.error : C.accent }} />
        </div>
      )}
      <div style={{ minHeight: u ? 0 : 19 }}>{u && u.limit > 0 && [out && "Limit reached", u.resets && `Resets ${fmtShort(u.resets)}`].filter(Boolean).join(" · ")}</div>
    </div>
  );
}

const HOLDS: [string, (d: PeakData) => number][] = [
  ["Workouts", (d) => d.sessions.length], ["Routines", (d) => d.routines.length],
  ["Own exercises", (d) => d.customExercises.length], ["Measurements", (d) => d.measurements.length], ["Foods logged", (d) => d.foodLog?.length ?? 0],
];

function Restore({ next }: { next: PeakData }) {
  const s = usePeak();
  const close = () => s.set({ restoring: null });
  const last = (d: PeakData) => (d.sessions.length ? fmtShort(d.sessions[0].createdAt) : "–");
  const rows = HOLDS.map(([name, of]) => [name, of(s.data), of(next)] as const).filter(([, now, then]) => now || then);
  return (
    <Sheet title="Restore backup" onClose={close}>
      <div role="table" aria-label="Here now and in the backup" style={{ ...nums, display: "grid", gridTemplateColumns: "1fr auto auto", columnGap: 28, rowGap: 10, fontSize: 16 }}>
        {[["", "Here", "Backup"] as const, ...rows, ["Latest", last(s.data), last(next)] as const].map(([name, now, then], i) => (
          <div role="row" key={i} style={{ display: "contents", ...(i ? {} : labelStyle) }}>
            <span role="rowheader" style={{ color: C.inkDust }}>{name}</span>
            <span role="cell" style={{ textAlign: "right", color: C.inkWorn }}>{now}</span>
            <span role="cell" style={{ textAlign: "right", color: i ? C.ink : C.inkWorn, fontWeight: i ? 600 : 430 }}>{then}</span>
          </div>
        ))}
      </div>
      <p style={{ ...proseStyle, marginTop: 20 }}>Replaces what's here</p>
      <PrimaryButton style={{ marginTop: 12 }} onClick={() => { s.replaceData(next, "Backup restored"); close(); }}>Restore</PrimaryButton>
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
      <Page z={Z_INDEX.page} onBack={close} title="Import from Hevy"
        aside={<Info title="Hevy files"><p style={{ ...proseStyle, margin: 0 }}>Every set keeps its weight, reps, kind and RPE. Workouts keep their date, length, supersets and notes. Hevy's file has no routines or photos. Body measurements are a second file, imported the same way. Exercises Peak doesn't have are added as yours, and you can tap one to swap it.</p></Info>}
        foot={n ? <PrimaryButton onClick={add}>Import {count(n, what)}</PrimaryButton> : <PrimaryButton onClick={() => void choose()}>{importFile == null ? "Choose file" : "Choose another"}</PrimaryButton>}>
        {importFile == null ? (
          <p style={proseStyle}>In Hevy: Settings › Export & Import Data</p>
        ) : !f ? (
          <p role="alert" style={{ ...proseStyle, color: C.error }}>Not a file from Hevy</p>
        ) : (
          <>
            <div style={{ ...nums, marginTop: 20 }}>
              {n || f.had ? <><span style={heroNum(40)}>{(n || f.had).toLocaleString()}</span> <span style={unitStyle}>{n ? `new ${what}${n === 1 ? "" : "s"}` : "already here"}</span></> : <span style={unitStyle}>Nothing to add</span>}
            </div>
            {n > 0 && <p style={{ ...proseStyle, ...nums }}>{[...new Set([fmtShort(from), fmtShort(to)])].join(" to ")}{f.kind === "body" && <><br />{MEASURES.filter(([id]) => f.measurements.some((m) => m.values[id] != null)).map(([, label], i) => (i ? label.toLowerCase() : label)).join(", ")}</>}</p>}
            {n > 0 && f.had > 0 && <p style={{ ...proseStyle, ...nums }}>{f.had.toLocaleString()} already here, unchanged</p>}
            {f.bad > 0 && <p style={proseStyle}>{count(f.bad, what)} skipped: unreadable date</p>}
            {own.length > 0 && (
              <Section name="New exercises" aside={own.length} top={32}>
                {own.map(row)}
              </Section>
            )}
            {matched.length > 0 && (
              <Section name="Matched" aside={matched.length} top={32}>
                {all ? matched.map(row) : <GhostButton onClick={() => setAll(true)}>Show all</GhostButton>}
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
