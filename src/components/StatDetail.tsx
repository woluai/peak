// Peak — one stat's full page: its letter and score, the line rising toward the next
// rank, then what each rank takes on its tests, and what moved it lately. Who the
// targets are for and where the numbers come from are behind ⓘ. Strength adds the body.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { Chip, FullScreenOverlay, GhostButton, Info, PrimaryButton, Section, heroNum, nums, proseStyle, unitStyle } from "./ui";
import { Delta, Ladder, Mark, forWhom, points, testGap, testName, testValue, toNext } from "./game";
import { BodyStrength } from "./BodyStrength";
import { NavBar } from "./Page";
import { YourLifts, whoCan } from "./Standards";
import { fmtShort } from "./feed/format";
import {
  GRADES, STAT_BY_ID, TEST_OPENS_WITHIN, gradeOf, gradeWindow, nextGrade, recentRaises, stepOf, targetFor, testOpen, testStanding, timeline,
  type StatDef, type TestStanding, type TimelinePoint,
} from "../engine/game";
import { percentileFromPeakScore } from "../engine/score";
import { Z_INDEX } from "../constants/ui";
import { nowISO } from "../utils/date";
import type { LeafId, PeakData } from "../types";

/** A stat's tests that have targets for this build, and the one to lead with: closest to its next rank. */
export function statTests(stat: StatDef, data: PeakData): { tests: Test[]; lead?: Test } {
  const build = data.biometric?.build;
  const tests = build ? stat.tests.filter((id) => targetFor(id, 20, build) != null).map((id) => ({ id, at: testStanding(id, data) })) : [];
  const gap = (t: Test) => (t.at ? (nextGrade(t.at.score)?.from ?? 200) - t.at.score : 999);
  return { tests, lead: [...tests].sort((a, b) => gap(a) - gap(b))[0] };
}
type Test = { id: LeafId; at: TestStanding | null };

export function StatDetail() {
  const s = usePeak();
  if (!s.statOpen) return null;
  return <StatPage key={s.statOpen} stat={STAT_BY_ID[s.statOpen]} />;
}

function StatPage({ stat }: { stat: StatDef }) {
  const s = usePeak();
  const { data } = s;
  const now = nowISO();
  const line = useMemo(() => timeline(data, now), [data]);
  const raises = useMemo(() => recentRaises(data, stat.id, now).filter((r) => r.delta).slice(0, 8), [data]);
  const score = line[line.length - 1].standing.stats[stat.id];
  const next = score == null ? null : nextGrade(score);
  const { tests, lead } = useMemo(() => statTests(stat, data), [data]);
  const [picked, setPicked] = useState<LeafId | null>(null);
  const test = tests.find((t) => t.id === picked) ?? lead;
  const muscles = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!s.statMuscles) return;
    const el = muscles.current, page = el?.parentElement;
    if (el && page) page.scrollTop = el.offsetTop - page.offsetTop; // only this page, not the ones around it
    s.set({ statMuscles: false });
  }, []);

  return (
    <FullScreenOverlay z={Z_INDEX.statDetail}>
      <NavBar title={stat.name} onBack={() => s.set({ statOpen: null })} aside={<About stat={stat} test={test} />} />
      <div style={{ flex: 1, overflowY: "auto", padding: "14px 24px 48px" }}>
        {score == null ? (
          <p style={{ margin: 0, fontSize: 22, fontWeight: 600, color: C.ink }}>Not tested</p>
        ) : (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
            <Mark g={gradeOf(score)} size={104} style={{ lineHeight: 0.8 }} />
            <div>
              <div style={heroNum(34)}>{score}<span style={unitStyle}>{" / 100"}</span></div>
              <div style={{ ...nums, fontSize: 16, color: C.inkDust, marginTop: 4 }}>{next ? toNext(score) : "Top rank"}</div>
            </div>
          </div>
        )}

        {score != null && <Climb stat={stat} line={line} now={now} />}
        {test && <Takes tests={tests} test={test} onPick={setPicked} />}

        {stat.id === "strength" && (
          <>
            <div ref={muscles}><BodyStrength /></div>
            <YourLifts />
          </>
        )}

        {raises.length > 0 && (
          <Section name="Last 2 weeks">
            {raises.map((r) => (
              <button
                key={r.id}
                className="pk-press"
                disabled={r.kind === "test"}
                onClick={() => s.set({ sessionDetailId: r.id })}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", minHeight: 44, padding: 0, border: "none", background: "none", textAlign: "left", fontSize: 16, color: C.ink, cursor: "default" }}
              >
                <span>{r.title}<span style={{ ...nums, color: C.inkWorn }}> · {fmtShort(r.at)}</span></span>
                <Delta now={r.delta} was={0} />
              </button>
            ))}
          </Section>
        )}
      </div>
    </FullScreenOverlay>
  );
}

/** Behind ⓘ: who the targets are for, where your number comes from and when its test opens. */
function About({ stat, test }: { stat: StatDef; test?: Test }) {
  const { data } = usePeak();
  const build = data.biometric?.build, sys = data.unitSystem, at = test?.at;
  const next = at ? nextGrade(at.score) : null;
  const lifts = stat.id === "strength"; // its scores are set against people who train, the others against everyone
  const topOneIn = Math.round(1 / (1 - percentileFromPeakScore(0.8451)) / 25) * 25;
  return (
    <Info title={stat.name}>
      <div style={{ ...proseStyle, ...nums, margin: 0, display: "flex", flexDirection: "column", gap: 12 }}>
        {build && (
          <span>
            Targets are for {forWhom(build, sys)}.{" "}
            {lifts ? `Of people who train, ${GRADES.slice(1).map((g) => whoCan(g.g).replace(" can", ` can do ${g.g}`)).join(", ")}.` : `S is about 1 in ${topOneIn} people like you.`}
          </span>
        )}
        {test && at && (
          <span>
            {testName(test.id)}: you're at {testValue(test.id, at.value, sys)}{at.source === "logged" ? ", worked out from logged training" : ""}.
            {at.stale && " It's old, so log a fresh one."}
            {next && !testOpen(at) && ` The ${next.g} test opens at ${points(next.from - TEST_OPENS_WITHIN)}, and you have ${at.score}.`}
          </span>
        )}
        {!at && <span>{stat.means}</span>}
        {lifts && <span>A muscle takes the rank of its best lift. An outline has no rank yet, or no standard.</span>}
      </div>
    </Info>
  );
}

// ── The line toward the next rank ───────────────────────────────────────────
const W = 342, H = 220, L = 24, MAX_AHEAD = 12; // weeks drawn past today

function Climb({ stat, line, now }: { stat: StatDef; line: TimelinePoint[]; now: string }) {
  const pts = line.flatMap((p) => { const v = p.standing.stats[stat.id]; return v == null ? [] : [{ v, week: -p.weeksAgo, date: p.date }]; });
  const last = pts[pts.length - 1];
  const next = nextGrade(last.v);
  const win = gradeWindow(line, stat.id, now);
  if (pts.length < 2) return null; // one point is no chart, and the number is above it

  const weeksTo = (d: Date) => (d.getTime() - Date.parse(now)) / (7 * 86_400_000);
  const wedge = win && next && weeksTo(win.high) <= MAX_AHEAD ? { low: Math.max(0.2, weeksTo(win.low)), high: weeksTo(win.high) } : null;
  const from = pts[0].week;
  const to = wedge ? wedge.high + 0.6 : 1;
  const lo = GRADES[stepOf(Math.min(...pts.map((p) => p.v)))].from;
  const hi = next ? Math.min(100, next.from + 4) : 100;
  const x = (week: number) => L + 8 + ((week - from) / (to - from)) * (W - L - 14);
  const y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const text = (color: string): CSSProperties => ({ ...nums, fontSize: 13, fill: color });
  const date = next && win && (+win.high - +win.low < 4 * 864e5 ? fmtShort(win.high) : `${fmtShort(win.low)} to ${fmtShort(win.high)}`);

  return (
    <svg viewBox={`0 0 ${W} ${H + 24}`} width="100%" style={{ display: "block", marginTop: 32, overflow: "visible" }} role="img"
      aria-label={`${stat.name} went from ${pts[0].v} to ${last.v} since ${fmtShort(pts[0].date)}.${date ? ` On course for ${next!.g}, ${date}.` : ""}`}>
      {GRADES.filter((g) => g.from >= lo && g.from <= hi).map((g) => {
        const goal = g.g === next?.g;
        return (
          <g key={g.g}>
            <line x1={L} x2={W} y1={y(g.from)} y2={y(g.from)} stroke={goal ? C.accent : C.ghost} strokeDasharray={goal ? "4 4" : undefined} opacity={goal ? 0.9 : 0.6} />
            <text x={0} y={y(g.from) + (g.from === lo ? -4 : 5)} fill={goal ? C.accent : C.inkWorn} fontSize={16} fontWeight={650}>{g.g}</text>
          </g>
        );
      })}
      {wedge && next && <path d={`M${x(0)} ${y(last.v)}L${x(wedge.low)} ${y(next.from)}L${x(wedge.high)} ${y(next.from)}Z`} fill={C.accent} stroke={C.accent} strokeWidth={1.5} strokeLinejoin="round" opacity={0.25} />}
      <path d={pts.map((p, i) => `${i ? "L" : "M"}${x(p.week)} ${y(p.v)}`).join("")} fill="none" stroke={C.ink} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(0)} cy={y(last.v)} r={5} fill={C.accent} />
      {date && <text x={W} y={y(next.from) - 9} textAnchor="end" style={text(C.ink)}>{date}</text>}
      {x(0) - x(from) > 80 && <text x={x(from)} y={H + 20} style={text(C.inkWorn)}>{fmtShort(pts[0].date)}</text>}
      <text x={x(0)} y={H + 20} textAnchor={wedge ? "middle" : "end"} style={text(C.ink)}>now</text>
    </svg>
  );
}

// ── What each rank takes ────────────────────────────────────────────────────
function Takes({ tests, test: { id, at }, onPick }: { tests: Test[]; test: Test; onPick: (id: LeafId) => void }) {
  const s = usePeak();
  const sys = s.data.unitSystem, build = s.data.biometric!.build;
  const next = at ? nextGrade(at.score) : null;
  const target = next && targetFor(id, next.from, build);

  return (
    <div style={{ marginTop: 36 }}>
      {tests.length > 1 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
          {tests.map((t) => <Chip key={t.id} active={t.id === id} onClick={() => onPick(t.id)}>{testName(t.id)}</Chip>)}
        </div>
      )}
      <Ladder
        score={at && at.score}
        value={(from) => testValue(id, targetFor(id, from, build)!, sys, "target")}
        left={at && target != null ? `${testGap(id, at.value, target, sys).replace(/ min$/, "")} to go` : undefined}
      />
      <div style={{ marginTop: 20 }}>
        {testOpen(at) ? (
          <PrimaryButton onClick={() => s.openTest(id)}>{at ? `Take the ${next!.g} test` : tests.length > 1 ? "Take the first test" : `Take the ${testName(id).toLowerCase()} test`}</PrimaryButton>
        ) : (
          <GhostButton onClick={() => s.set({ benchOpen: true, benchLeaf: id })} style={{ width: "100%", height: 44 }}>Log a result</GhostButton>
        )}
      </div>
    </div>
  );
}
