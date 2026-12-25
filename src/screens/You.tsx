// Peak — YOU tab: who you are, your rank, then your six stats, everything you've logged, or every
// exercise you've done. Under the stats: strong and weak muscles, then recovery, and your weight with its goals.
import { useMemo, useState } from "react";
import { usePeak } from "../store";
import { SCREEN_STYLE, STICKY_TOP, contentPad } from "./layoutPresets";
import { C } from "../theme";
import { GhostButton, Section, h2Style, inputStyle, nums, proseStyle } from "../components/ui";
import { R, points, rankColor, testName } from "../components/game";
import { MuscleMap, RecoveryRow } from "../components/BodyStrength";
import { CoachButton, Icon, initials } from "../components/Icon";
import { ThisWeek } from "../components/History";
import { BodySection, measured } from "../components/Body";
import { LinkRow, RowText, plain } from "../components/list";
import { FeedList } from "../components/feed/FeedList";
import { fmtShort, setsLine } from "../components/feed/format";
import { Radar } from "../viz/Radar";
import { computeRecovery } from "../engine";
import { buildFeed } from "../engine/feed";
import { exerciseRow, type SessionExerciseRow } from "../engine/sessionDetail";
import { STATS, TEST_OPENS_WITHIN, dataAt, gradeOf, nextGrade, standing } from "../engine/game";
import { localDayKey, nowISO } from "../utils/date";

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
            <p style={{ ...nums, margin: 0, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>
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
  const recovery = useMemo(() => computeRecovery(data, nowISO()), [data]);
  return (
    <>
      <div style={{ marginTop: 4 }}>
        <Radar axes={STATS.map(({ id, name }) => ({ name, score: stats[id], was: was.stats[id] }))} color={overall == null ? C.inkDust : rankColor(gradeOf(overall))} />
      </div>
      {overall == null && <FirstTests />}
      <div style={{ marginTop: 4 }}>
        {STATS.map((stat) => {
          const score = stats[stat.id];
          const before = was.stats[stat.id];
          const next = score == null ? null : nextGrade(score);
          const ready = next && next.from - score! <= TEST_OPENS_WITHIN;
          return (
            <button key={stat.id} className="pk-press" onClick={() => s.set({ statOpen: stat.id })} style={{ ...nums, display: "flex", alignItems: "baseline", width: "100%", minHeight: 44, padding: "10px 0 0", border: "none", background: "none", color: C.ink, textAlign: "left", cursor: "pointer" }}>
              <R g={score == null ? null : gradeOf(score)} style={{ width: 27, fontSize: 17 }} />
              <span style={{ fontSize: 16, fontWeight: 560 }}>{stat.name}</span>
              {score != null && before != null && before !== score && <span style={{ marginLeft: 8, fontSize: 13, color: C.inkDust }}>{score > before ? `+${score - before}` : `−${before - score}`}</span>}
              <span style={{ marginLeft: "auto", fontSize: 15, color: C.inkDust }}>
                {score == null ? "Not tested" : !next ? "Top rank" : ready ? <>Test for <R g={next.g} /></> : <>{points(next.from - score)} to <R g={next.g} /></>}
              </span>
              <span style={{ width: 44, textAlign: "right", fontSize: 19, fontWeight: 600 }}>{score}</span>
            </button>
          );
        })}
      </div>
      <MuscleMap />
      <Section name="Recovery"><RecoveryRow snap={recovery} onOpen={() => s.set({ recoveryOpen: true })} /></Section>
      <BodySection />
    </>
  );
}

/** Before there is enough for a rank: the three quickest tests, and how many are left. */
function FirstTests() {
  const s = usePeak();
  const left = FIRST_TESTS.filter((id) => s.data.leafScores[id]?.percentileRaw == null);
  const done = s.derived.headline.testedLeaves;
  return (
    <div style={{ margin: "8px 0 18px" }}>
      <p style={{ ...proseStyle, marginTop: 0 }}>
        {done >= 3 ? "Test a second stat for an overall rank." : `An overall rank needs three tests across two stats. You have ${done}.`} Logged training counts too.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
        {left.map((id) => <GhostButton key={id} onClick={() => s.openTest(id)}>{testName(id)}</GhostButton>)}
      </div>
    </div>
  );
}

function Workouts() {
  const s = usePeak();
  const { data } = s;
  const day = localDayKey();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `day` stands in for now
  const feed = useMemo(() => buildFeed(data, new Date()), [data, day]);
  const weight = data.measurements.find((m) => m.values.weight != null)?.values.weight;
  return (
    <>
      <ThisWeek />
      {!data.sessions.length && <LinkRow onClick={() => s.set({ settingsOpen: true, importOpen: true })}>Import from Hevy</LinkRow>}
      <LinkRow value={weight != null ? measured("weight", weight, data.unitSystem) : undefined} onClick={() => s.set({ bodyOpen: true })}>Weight and measurements</LinkRow>
      <LinkRow onClick={() => s.set({ runsOpen: true })}>Running</LinkRow>
      <FeedList items={feed} />
    </>
  );
}

/** Every exercise you've done, what you did last time and its rank, the latest first. */
function Exercises() {
  const s = usePeak();
  const { sessions, unitSystem: sys } = s.data;
  const done = useMemo(() => {
    const rows = new Map<string, { at: string; row: SessionExerciseRow }>();
    for (const x of sessions) for (const e of x.entries) if (e.sets.length && !rows.has(e.exerciseId)) rows.set(e.exerciseId, { at: x.createdAt, row: exerciseRow(e, x.build.bodyweightKg) });
    return [...rows.values()].map((x) => ({ ...x, rank: s.derived.lifts[x.row.exerciseId] }));
  }, [sessions, s.derived.lifts]);
  return (
    <div style={{ marginTop: 6 }}>
      <LinkRow onClick={() => s.set({ libraryOpen: true })}>All exercises</LinkRow>
      <LinkRow onClick={() => s.set({ standards: ["all"] })}>Strength standards</LinkRow>
      {!done.length && <p style={{ ...proseStyle, marginTop: 4 }}>The ones you've done show up here, each with its chart, records and past sets.</p>}
      {done.map(({ at, row, rank }) => (
        <button key={row.exerciseId} type="button" className="pk-press" onClick={() => s.set({ exDetail: { kind: "strength", exerciseId: row.exerciseId } })} style={{ ...plain, display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 58 }}>
          <RowText title={row.name} sub={`${fmtShort(at)} · ${setsLine(row.sets, sys, row.perArm)}`} />
          {rank && <R g={gradeOf(rank.score)} style={{ fontSize: 17 }} />}
          <span style={{ color: C.ghost, marginRight: -5 }}><Icon name="right" size={20} /></span>
        </button>
      ))}
    </div>
  );
}
