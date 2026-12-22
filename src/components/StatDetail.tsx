// Peak — one stat's full page: its letter and score, the line rising toward the next
// rank, then what each rank takes on each of its tests, and what moved it lately.
// Strength adds the body: map, snapshots, lift curves and every muscle.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { Chip, FullScreenOverlay, GhostButton, PrimaryButton, Section, nums, proseStyle } from "./ui";
import { BackRow, Delta, Mark, forWhom, points, testGap, testName, testValue, toNext } from "./game";
import { BodyStrength } from "./BodyStrength";
import { fmtShort } from "./feed/format";
import {
  GRADES, STAT_BY_ID, TEST_OPENS_WITHIN, gradeOf, gradeWindow, nextGrade, recentRaises, stepOf, targetFor, testOpen, testStanding, timeline,
  type StatDef, type TimelinePoint,
} from "../engine/game";
import { percentileFromPeakScore } from "../engine/score";
import { Z_INDEX } from "../constants/ui";
import { nowISO } from "../utils/date";
import type { LeafId } from "../types";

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
  const raises = useMemo(() => recentRaises(data, stat.id, now), [data]);
  const score = line[line.length - 1].standing.stats[stat.id];
  const muscles = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!s.statMuscles) return;
    const el = muscles.current, page = el?.parentElement;
    if (el && page) page.scrollTop = el.offsetTop - page.offsetTop; // only this page, not the ones around it
    s.set({ statMuscles: false });
  }, []);

  return (
    <FullScreenOverlay z={Z_INDEX.statDetail}>
      <BackRow label="Back" onClick={() => s.set({ statOpen: null })} />
      <div style={{ flex: 1, overflowY: "auto", padding: "14px 24px 48px" }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
          <Mark g={score == null ? null : gradeOf(score)} size={104} style={{ lineHeight: 0.8 }} />
          <div>
            <h1 style={{ margin: 0, fontSize: 28, lineHeight: "34px", fontWeight: 600, letterSpacing: "-0.01em", color: C.ink }}>{stat.name}</h1>
            <div style={{ ...nums, fontSize: 15, color: C.inkDust, marginTop: 2 }}>{score == null ? stat.means : `${score} / 100, ${toNext(score)}`}</div>
          </div>
        </div>

        {score != null && <Climb stat={stat} line={line} now={now} />}
        <Takes stat={stat} now={now} />

        {score != null && (
          <Section name="What raises it" aside="last 2 weeks">
            {raises.length === 0 && <p style={{ ...proseStyle, margin: 0 }}>Nothing logged in the last two weeks.</p>}
            {raises.slice(0, 8).map((r) => (
              <button
                key={r.id}
                className="pk-press"
                disabled={r.kind === "test"}
                onClick={() => s.set({ sessionDetailId: r.id })}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", minHeight: 34, padding: 0, border: "none", background: "none", textAlign: "left", fontSize: 15, color: C.ink, cursor: "default" }}
              >
                <span>{r.title}<span style={{ ...nums, color: C.inkWorn }}> · {fmtShort(r.at)}</span></span>
                {r.delta ? <Delta now={r.delta} was={0} /> : <span style={{ fontSize: 14, color: C.inkWorn }}>no change</span>}
              </button>
            ))}
          </Section>
        )}

        {stat.id === "strength" && (
          <div ref={muscles}>
            <Section name="Strength by muscle" aside="against your own ceiling" top={48}>
              <BodyStrength />
            </Section>
          </div>
        )}
      </div>
    </FullScreenOverlay>
  );
}

// ── The line toward the next rank ───────────────────────────────────────────
const W = 342, H = 220, L = 24, MAX_AHEAD = 12; // weeks drawn past today

function Climb({ stat, line, now }: { stat: StatDef; line: TimelinePoint[]; now: string }) {
  const pts = line.flatMap((p) => { const v = p.standing.stats[stat.id]; return v == null ? [] : [{ v, week: -p.weeksAgo, date: p.date }]; });
  const last = pts[pts.length - 1];
  const next = nextGrade(last.v);
  const win = gradeWindow(line, stat.id, now);
  if (pts.length < 2) return <p style={{ ...proseStyle, marginTop: 20 }}>Your line starts here. Two weeks of training and it shows where you're heading.</p>;

  const weeksTo = (d: Date) => (d.getTime() - Date.parse(now)) / (7 * 86_400_000);
  const wedge = win && next && weeksTo(win.high) <= MAX_AHEAD ? { low: Math.max(0.2, weeksTo(win.low)), high: weeksTo(win.high) } : null;
  const from = pts[0].week;
  const to = wedge ? wedge.high + 0.6 : 1;
  const lo = GRADES[stepOf(Math.min(...pts.map((p) => p.v)))].from;
  const hi = next ? Math.min(100, next.from + 4) : 100;
  const x = (week: number) => L + 8 + ((week - from) / (to - from)) * (W - L - 14);
  const y = (v: number) => H - ((v - lo) / (hi - lo)) * H;
  const text = (color: string): CSSProperties => ({ ...nums, fontSize: 13, fill: color });

  return (
    <>
      <svg viewBox={`0 0 ${W} ${H + 24}`} width="100%" style={{ display: "block", marginTop: 32, overflow: "visible" }} role="img"
        aria-label={`${stat.name} went from ${pts[0].v} to ${last.v} since ${fmtShort(pts[0].date)}.`}>
        {GRADES.filter((g) => g.from >= lo && g.from <= hi).map((g) => {
          const goal = g.g === next?.g;
          return (
            <g key={g.g}>
              <line x1={L} x2={W} y1={y(g.from)} y2={y(g.from)} stroke={goal ? C.accent : C.ghost} strokeDasharray={goal ? "4 4" : undefined} opacity={goal ? 0.9 : 0.6} />
              <text x={0} y={y(g.from) + (g.from === lo ? -4 : 5)} fill={goal ? C.accent : C.inkWorn} fontSize={15} fontWeight={650}>{g.g}</text>
            </g>
          );
        })}
        {wedge && next && <path d={`M${x(0)} ${y(last.v)}L${x(wedge.low)} ${y(next.from)}L${x(wedge.high)} ${y(next.from)}Z`} fill={C.accent} stroke={C.accent} strokeWidth={1.5} strokeLinejoin="round" opacity={0.25} />}
        <path d={pts.map((p, i) => `${i ? "L" : "M"}${x(p.week)} ${y(p.v)}`).join("")} fill="none" stroke={C.ink} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(0)} cy={y(last.v)} r={5} fill={C.accent} />
        <text x={x(from)} y={H + 20} style={text(C.inkWorn)}>{fmtShort(pts[0].date)}</text>
        <text x={x(0)} y={H + 20} textAnchor={wedge ? "middle" : "end"} style={text(C.ink)}>now</text>
        {wedge && wedge.high > 1.5 && <text x={W} y={H + 20} textAnchor="end" style={text(C.inkWorn)}>{fmtShort(win!.high)}</text>}
      </svg>
      {next && (
        <p style={{ margin: "16px 0 0", fontSize: 16, lineHeight: "24px", maxWidth: "34ch", color: C.ink }}>
          {win ? `At this pace you reach ${next.g} ${range(win.low, win.high)}.` : `No steady climb yet, so no date for ${next.g}.`}
        </p>
      )}
    </>
  );
}

const range = (low: Date, high: Date) => (+high - +low < 4 * 864e5 ? `around ${fmtShort(high)}` : `between ${fmtShort(low)} and ${fmtShort(high)}`);

// ── What each rank takes ────────────────────────────────────────────────────
function Takes({ stat, now }: { stat: StatDef; now: string }) {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem;
  const build = data.biometric?.build;
  // Lead with the test closest to its next rank, then any with a result, then the first.
  const tests = useMemo(() => {
    if (!build) return [];
    return stat.tests.filter((id) => targetFor(id, 20, build) != null).map((id) => ({ id, at: testStanding(id, data, now) }));
  }, [data]);
  const gap = (t: (typeof tests)[number]) => (t.at ? (nextGrade(t.at.score)?.from ?? 200) - t.at.score : 999);
  const [picked, setPicked] = useState<LeafId | null>(null);
  const test = tests.find((t) => t.id === picked) ?? [...tests].sort((a, b) => gap(a) - gap(b))[0];
  if (!build || !test) return null;

  const { id, at } = test;
  const step = at ? stepOf(at.score) : -1;
  const next = at ? nextGrade(at.score) : null;
  const target = next && targetFor(id, next.from, build);
  const topOneIn = Math.round(1 / (1 - percentileFromPeakScore(0.8451)) / 25) * 25;

  return (
    <Section name="What each rank takes" top={36}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
        {tests.map((t) => <Chip key={t.id} active={t.id === id} onClick={() => setPicked(t.id)}>{testName(t.id)}</Chip>)}
      </div>
      {[...GRADES].reverse().map((x) => {
        const i = GRADES.indexOf(x);
        const done = i <= step;
        const isNext = i === step + 1 && !!at;
        const value = i ? testValue(id, targetFor(id, x.from, build)!, sys, "target") : "Where everyone starts";
        return (
          <div key={x.g} style={{ position: "relative", display: "flex", alignItems: "center", gap: 12, height: isNext ? 64 : 48 }}>
            {isNext && <span style={{ position: "absolute", left: -12, top: 12, bottom: 12, width: 2, borderRadius: 1, background: C.accent }} />}
            <Mark g={x.g} size={isNext ? 34 : 24} style={{ width: 30 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ ...nums, fontSize: isNext ? 22 : 16, fontWeight: isNext ? 600 : 500, color: isNext ? C.ink : done ? C.inkDust : C.inkWorn }}>{value}</div>
              {isNext && at && target != null && (
                <div style={{ ...nums, fontSize: 14, color: C.inkDust, marginTop: 2 }}>
                  you're at {testValue(id, at.value, sys)}, {testGap(id, at.value, target, sys)} to go
                </div>
              )}
            </div>
            {done && <span role="img" aria-label="Reached" style={{ fontSize: 15, color: C.ink }}>✓</span>}
          </div>
        );
      })}
      <p style={proseStyle}>
        For {forWhom(build, sys)}. S is about 1 in {topOneIn} people like you.
        {at?.source === "logged" && " Your number is worked out from logged training."}
        {at?.stale && " It's old now, so a fresh result would help."}
      </p>

      <div style={{ marginTop: 20 }}>
        {testOpen(at) ? (
          <PrimaryButton inline onClick={() => s.openTest(id)}>{at ? `Take the ${next!.g} test` : `Take the first ${testName(id).toLowerCase()} test`}</PrimaryButton>
        ) : (
          <>
            {next && <p style={{ ...proseStyle, margin: "0 0 12px" }}>The {next.g} test opens at {next.from - TEST_OPENS_WITHIN}, when you're close enough to pass it safely. You're at {points(at!.score)}.</p>}
            <GhostButton onClick={() => s.set({ benchOpen: true, benchLeaf: id })}>Log a result</GhostButton>
          </>
        )}
      </div>
    </Section>
  );
}
