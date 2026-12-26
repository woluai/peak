// Peak — YOU tab: who you are, your rank, then your six stats, everything you've logged, or every
// exercise you've done. Under the stats: strong and weak muscles, then recovery, and your weight with its goals.
// Before any stat has a score, the three quickest tests stand in for the six rows.
import { useMemo, useState } from "react";
import { usePeak } from "../store";
import { SCREEN_STYLE, STICKY_TOP, contentPad } from "./layoutPresets";
import { C } from "../theme";
import { GhostButton, Info, Section, h2Style, inputStyle, nums, proseStyle } from "../components/ui";
import { R, points, rankColor, testName } from "../components/game";
import { statTests } from "../components/StatDetail";
import { MuscleMap } from "../components/BodyStrength";
import { CoachButton, Icon, initials } from "../components/Icon";
import { ThisWeek } from "../components/History";
import { BodySection, measured } from "../components/Body";
import { LinkRow, RowText, plain } from "../components/list";
import { FeedList } from "../components/feed/FeedList";
import { setsLine } from "../components/feed/format";
import { Radar } from "../viz/Radar";
import { computeRecovery } from "../engine";
import { exerciseRow, type SessionExerciseRow } from "../engine/sessionDetail";
import { STATS, dataAt, gradeOf, nextGrade, standing, testOpen, type StatId } from "../engine/game";
import { nowISO } from "../utils/date";

const FOUR_WEEKS = 28 * 86_400_000;
const FIRST_TESTS = ["strength.bench_1rm", "muscular_endurance.pushups_max", "aerobic.5k"];
const TABS = [["stats", "Stats"], ["workouts", "Workouts"], ["exercises", "Exercises"]] as const;

export function You() {
  const s = usePeak();
  const { data } = s;
  const now = standing(data);
  const { overall } = now;
  const next = overall == null ? null : nextGrade(overall);
  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 16, padding: "8px 48px 10px 0" }}>
          <span aria-hidden style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 72, height: 72, margin: 5, borderRadius: 36, background: C.overlay, color: C.ink, boxShadow: `0 0 0 3px ${C.ground}, 0 0 0 5px ${overall == null ? C.ghost : rankColor(gradeOf(overall))}`, fontSize: 24, fontWeight: 620 }}>
            {data.name ? initials(data.name) : <Icon name="person" size={32} />}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Name />
            <p style={{ ...nums, margin: 0, fontSize: 14, lineHeight: "22px", color: C.inkDust }}>
              {overall == null ? "No rank yet" : <>Rank <R g={gradeOf(overall)} />{next ? <>, {points(next.from - overall)} to <R g={next.g} /></> : ", the top one"}</>}
            </p>
          </div>
          <div style={{ position: "absolute", top: 0, right: 0 }}>
            <CoachButton />
            <button type="button" className="pk-press" aria-label="Settings" onClick={() => s.set({ settingsOpen: true })} style={{ ...plain, display: "grid", placeItems: "center", width: 44, height: 44, marginRight: -7, color: C.inkDust }}><Icon name="sliders" /></button>
          </div>
        </div>

        <div role="tablist" style={{ position: "sticky", top: STICKY_TOP, zIndex: 2, display: "flex", gap: 22, margin: "0 -24px", padding: "0 24px", background: C.ground }}>
          {TABS.map(([id, label]) => {
            const on = s.youTab === id;
            return (
              <button key={id} role="tab" aria-selected={on} onClick={() => s.set({ youTab: id })} style={{ position: "relative", height: 44, padding: 0, border: "none", background: "none", fontSize: 16, fontWeight: 600, color: on ? C.ink : C.inkWorn, cursor: "pointer" }}>
                {label}
                {on && <span style={{ position: "absolute", left: 0, right: 0, bottom: 5, height: 2, borderRadius: 1, background: "currentColor" }} />}
              </button>
            );
          })}
        </div>

        {s.youTab === "stats" ? <YourStats now={now} /> : s.youTab === "workouts" ? <Workouts /> : <Exercises />}
      </div>
    </div>
  );
}

/** Your name, or a way to add it. Tapping it edits it. */
function Name() {
  const s = usePeak();
  const [editing, setEditing] = useState(false);
  const { name } = s.data;
  if (editing) {
    return (
      <input
        autoFocus
        aria-label="Your name"
        defaultValue={name ?? ""}
        placeholder="Your name"
        maxLength={40}
        onBlur={(e) => { s.setName(e.target.value); setEditing(false); }}
        onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setEditing(false); }}
        style={{ ...inputStyle, marginBottom: 6 }}
      />
    );
  }
  return (
    <h1 style={{ ...h2Style, overflowWrap: "anywhere" }}>
      <button onClick={() => setEditing(true)} aria-label={name ? `${name}, edit your name` : undefined} style={{ font: "inherit", letterSpacing: "inherit", color: "inherit", padding: 0, border: "none", background: "none", textAlign: "left", cursor: "pointer" }}>{name ?? "Add your name"}</button>
    </h1>
  );
}

function YourStats({ now: { overall, stats } }: { now: ReturnType<typeof standing> }) {
  const s = usePeak();
  const { data } = s;
  const was = useMemo(() => standing(dataAt(data, new Date(Date.now() - FOUR_WEEKS).toISOString())), [data]);
  const recovered = useMemo(() => computeRecovery(data, nowISO()).overall, [data]);
  const scored = STATS.some(({ id }) => stats[id] != null);
  const open = (id: StatId) => s.set({ statOpen: id });
  return (
    <>
      <div style={{ marginTop: 4 }}>
        <Radar axes={STATS.map(({ id, name }) => ({ name, score: stats[id], was: was.stats[id] }))} color={overall == null ? C.inkDust : rankColor(gradeOf(overall))} onPick={scored ? undefined : (i) => open(STATS[i].id)} />
      </div>
      {overall == null && <FirstTests />}
      {scored && (
        <div style={{ marginTop: 4 }}>
          {STATS.map((stat) => {
            const score = stats[stat.id];
            const before = was.stats[stat.id];
            const { lead } = statTests(stat, data);
            // An untested stat's first test is always open; a tested one's once it's close to the next rank.
            const test = lead && testOpen(lead.at) && (lead.at || score == null) ? lead.id : null;
            return (
              <div key={stat.id} role="group" aria-label={stat.name} style={{ position: "relative" }}>
                <button type="button" className="pk-press" onClick={() => open(stat.id)} style={{ ...plain, ...nums, display: "flex", alignItems: "center", width: "100%", height: 44, fontSize: 16 }}>
                  <R g={score == null ? null : gradeOf(score)} style={{ width: 27 }} />
                  <span style={{ fontWeight: 560 }}>{stat.name}</span>
                  {score != null && before != null && before !== score && <span style={{ marginLeft: 8, fontSize: 13, color: C.inkDust }}>{score > before ? `+${score - before}` : `−${before - score}`}</span>}
                  <span style={{ marginLeft: "auto", fontWeight: 600 }}>{score}</span>
                </button>
                {test && <GhostButton onClick={() => s.openTest(test)} style={{ position: "absolute", right: 44, top: 6, height: 32, fontSize: 14 }}>Test</GhostButton>}
              </div>
            );
          })}
        </div>
      )}
      <MuscleMap />
      <div style={{ marginTop: 32 }}>
        <LinkRow value={data.sessions.length ? `${recovered}%` : undefined} onClick={() => s.set({ recoveryOpen: true })}>Recovery</LinkRow>
      </div>
      <BodySection />
    </>
  );
}

/** Before there is enough for a rank: the three quickest tests still to do, one tap each. */
function FirstTests() {
  const s = usePeak();
  const left = FIRST_TESTS.filter((id) => s.data.leafScores[id]?.percentileRaw == null);
  if (!left.length) return null;
  const need = Math.max(1, 3 - s.derived.headline.testedLeaves);
  return (
    <Section name={`${need} ${need === 1 ? "test" : "tests"} to a rank`} top={24} aside={<Info title="Your rank"><p style={{ ...proseStyle, margin: 0 }}>An overall rank needs three tests across two stats. Logged training counts too.</p></Info>}>
      {left.map((id) => <LinkRow key={id} onClick={() => s.openTest(id)}>{testName(id)}</LinkRow>)}
    </Section>
  );
}

function Workouts() {
  const s = usePeak();
  const { data } = s;
  const weight = data.measurements.find((m) => m.values.weight != null)?.values.weight;
  return (
    <>
      <ThisWeek />
      {!data.sessions.length && <LinkRow onClick={() => s.set({ settingsOpen: true, importOpen: true })}>Import from Hevy</LinkRow>}
      <LinkRow value={weight != null ? measured("weight", weight, data.unitSystem) : undefined} onClick={() => s.set({ bodyOpen: true })}>Weight and measurements</LinkRow>
      <LinkRow onClick={() => s.set({ runsOpen: true })}>Running</LinkRow>
      <FeedList />
    </>
  );
}

/** Every exercise you've done, its rank and what you did last time, the latest first. */
function Exercises() {
  const s = usePeak();
  const { sessions, unitSystem: sys } = s.data;
  const done = useMemo(() => {
    const rows = new Map<string, SessionExerciseRow>();
    for (const x of sessions) for (const e of x.entries) if (e.sets.length && !rows.has(e.exerciseId)) rows.set(e.exerciseId, exerciseRow(e, x.build.bodyweightKg));
    return [...rows.values()].map((row) => ({ row, rank: s.derived.lifts[row.exerciseId] }));
  }, [sessions, s.derived.lifts]);
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <GhostButton onClick={() => s.set({ libraryOpen: true })} style={{ flex: 1, height: 44, fontSize: 14 }}>All exercises</GhostButton>
        <GhostButton onClick={() => s.set({ standards: ["all"] })} style={{ flex: 1, height: 44, fontSize: 14 }}>Standards</GhostButton>
      </div>
      {!done.length && <p style={proseStyle}>No exercises yet</p>}
      {done.map(({ row, rank }) => (
        <button key={row.exerciseId} type="button" className="pk-press" onClick={() => s.set({ exDetail: { kind: "strength", exerciseId: row.exerciseId } })} style={{ ...plain, display: "flex", alignItems: "center", width: "100%", minHeight: 58 }}>
          <span style={{ width: 27, flexShrink: 0 }}>{rank && <R g={gradeOf(rank.score)} style={{ fontSize: 16 }} />}</span>
          <RowText title={row.name} sub={setsLine(row.sets, sys, row.perArm)} />
          <span style={{ color: C.ghost, marginRight: -5 }}><Icon name="right" size={20} /></span>
        </button>
      ))}
    </div>
  );
}
