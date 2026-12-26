// Peak — a rank test. Before: the result the next rank takes, where you stand and how to do it.
// After: passed (the letter takes the screen), missed, or a first result.
import { useMemo, useState, type CSSProperties } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { FullScreenOverlay, GhostButton, PrimaryButton, heroNum, nums, proseStyle } from "./ui";
import { GradeBar, GradeUp, Ladder, Mark, R, lowerIsBetter, points, testGap, testName, testValue } from "./game";
import { Icon } from "./Icon";
import { NavBar } from "./Page";
import { TEST_OPENS_WITHIN, gradeOf, nextGrade, statOfLeaf, targetFor, testOpen, testOutcome, testStanding } from "../engine/game";
import { BENCHMARK_BY_LEAF, standardDistanceKm } from "../data/benchmarks";
import { LEAF_BY_ID } from "../data/capabilityTree";
import { paceLabel } from "../units";
import { Z_INDEX } from "../constants/ui";
import { nowISO } from "../utils/date";
import type { LeafId, UnitSystem } from "../types";

export function GradeTest() {
  const s = usePeak();
  const { testLeaf, testResultId } = s;
  if (!testLeaf) return null;
  const close = () => s.set({ testLeaf: null, testResultId: null });
  return (
    <FullScreenOverlay z={Z_INDEX.gradeTest}>
      {testResultId ? <After key={testResultId} resultId={testResultId} onClose={close} /> : <Before leafId={testLeaf} onClose={close} />}
    </FullScreenOverlay>
  );
}

/** What the big number asks for: "or faster", "in one set", "or more". */
const orBetter = (leafId: LeafId) =>
  lowerIsBetter(leafId) ? "or faster" : LEAF_BY_ID[leafId]?.unit === "reps" ? "or more in one set" : LEAF_BY_ID[leafId]?.unit === "kg" ? "or more, for one rep" : "or more";
/** testGap with its seconds cut short: "33 s". */
const gap = (leafId: LeafId, value: number, target: number, sys: UnitSystem) => testGap(leafId, value, target, sys).replace(/ seconds?$/, "\u00a0s");
const line: CSSProperties = { ...nums, fontSize: 16, lineHeight: "24px", color: C.ink };
const foot: CSSProperties = { marginTop: "auto", paddingTop: 32, display: "flex", flexDirection: "column", gap: 8 };
const body: CSSProperties = { flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", padding: "24px 24px max(30px, env(safe-area-inset-bottom))" };
/** A wide quiet button under or in place of the coral one. */
const quiet: CSSProperties = { width: "100%", height: 48, flexShrink: 0, fontSize: 16 };
const hero = (text: string) => heroNum(text.length > 6 ? 80 : 96); // a marathon time or a four-figure load still fits

function Before({ leafId, onClose }: { leafId: LeafId; onClose: () => void }) {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem;
  const build = data.biometric?.build;
  const at = useMemo(() => testStanding(leafId, data), [data, leafId]);
  const proto = BENCHMARK_BY_LEAF[leafId];
  if (!build || !proto) return null;
  const next = at && nextGrade(at.score);
  const target = next && targetFor(leafId, next.from, build);
  const record = () => s.set({ benchOpen: true, benchLeaf: leafId });
  const open = testOpen(at);
  // With no next rank, the big number is your own, at the top.
  const figure = next && target != null ? testValue(leafId, target, sys, "target") : at ? testValue(leafId, at.value, sys) : null;
  const ranked = !at && !!statOfLeaf(leafId)?.tests.includes(leafId) && targetFor(leafId, 20, build) != null;

  return (
    <>
      <NavBar title={`${testName(leafId)} test`} onBack={onClose} />
      <div style={body}>
        {figure != null && <div style={hero(figure)}>{figure}</div>}
        {next && target != null ? (
          <>
            <div style={{ ...line, color: C.inkDust, marginTop: 8 }}>{orBetter(leafId)}</div>
            <div style={{ ...line, marginTop: 24 }}>
              Now {testValue(leafId, at.value, sys)} · {proto.measure === "time_for_distance" ? `${paceLabel(standardDistanceKm(leafId), Math.floor(target), sys)} to hold` : `${gap(leafId, at.value, target, sys)} to go`}
            </div>
          </>
        ) : at ? (
          <div style={{ ...line, marginTop: 8 }}>Rank <R g={gradeOf(at.score)} /></div>
        ) : ranked && (
          <Ladder score={null} value={(from) => testValue(leafId, targetFor(leafId, from, build)!, sys, "target")} />
        )}

        <ol aria-label="How to do it" style={{ margin: "32px 0 0", padding: 0, listStyle: "none" }}>
          {proto.instructions.split(/(?<=\.) (?=[A-Z0-9])/).map((step, i) => (
            <li key={step} style={{ ...line, display: "flex", gap: 12, marginTop: i ? 10 : 0 }}>
              <span aria-hidden style={{ width: 12, flexShrink: 0, color: C.inkWorn }}>{i + 1}</span>{step}
            </li>
          ))}
        </ol>

        <div style={foot}>
          {next && !open ? (
            <>
              <div style={{ ...line, color: C.inkDust, textAlign: "center" }}>Opens in {points(next.from - TEST_OPENS_WITHIN - at.score)}</div>
              <GhostButton onClick={record} style={quiet}>Log a result</GhostButton>
            </>
          ) : <PrimaryButton onClick={record} style={{ flexShrink: 0 }}>Enter your result</PrimaryButton>}
        </div>
      </div>
    </>
  );
}

function After({ resultId, onClose }: { resultId: string; onClose: () => void }) {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem;
  const out = useMemo(() => testOutcome(data, resultId, nowISO()), [data, resultId]);
  const [reveal, setReveal] = useState(out?.kind === "passed");
  if (!out) return <><NavBar onBack={onClose} /><p style={{ ...proseStyle, padding: "0 24px" }}>Result saved.</p></>;

  const { leafId, before, kind, score, value, stat } = out;
  const build = data.biometric!.build;
  const name = testName(leafId);
  const g = gradeOf(score);
  // The line this attempt was aimed at.
  const aim = before && nextGrade(before.score);
  const aimAt = aim && targetFor(leafId, aim.from, build);
  const figure = testValue(leafId, value, sys);
  const rose = out.statBefore != null && out.statAfter != null && out.statBefore !== out.statAfter;

  return (
    <>
      {reveal && (
        <GradeUp g={g} kicker={`${name} test passed`} line={`${gradeOf(before!.score)} → ${g}`} sub={figure} onDone={() => setReveal(false)} />
      )}
      {/* no way back in the bar: Done is the way out */}
      <h1 style={{ flexShrink: 0, margin: 0, padding: "66px 24px 0", textAlign: "center", fontSize: 17, lineHeight: "21px", fontWeight: 600, color: C.ink }}>{kind === "first" ? name : `${name} test`}</h1>
      <div style={body}>
        {kind === "passed" ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 16 }}>
              <Mark g={gradeOf(before!.score)} size={84} dim />
              <span role="img" aria-label="to" style={{ display: "flex", color: C.inkWorn }}><Icon name="right" size={28} /></span>
              <Mark g={g} size={200} style={{ lineHeight: 0.8 }} />
            </div>
            <div style={{ ...line, fontWeight: 600, margin: "32px 0 16px" }}>{figure}{aimAt != null && <span style={{ fontWeight: 430, color: C.inkDust }}> · {gap(leafId, value, aimAt, sys)} to spare</span>}</div>
          </>
        ) : kind === "first" ? (
          <>
            <Mark g={g} size={200} style={{ lineHeight: 0.8, marginTop: 16, alignSelf: "flex-start" }} />
            <div style={{ ...line, fontWeight: 600, margin: "32px 0 16px" }}>{figure}</div>
          </>
        ) : (
          <>
            <div style={hero(figure)}>{figure}</div>
            <div style={{ ...line, margin: "12px 0 24px" }}>{kind === "held" ? <>Still <R g={g} /></> : aimAt != null && `${gap(leafId, value, aimAt, sys)} short of ${aim!.g}`}</div>
          </>
        )}

        <GradeBar score={score} was={before?.score} h={8} letters />
        {kind === "passed" && out.statAfter != null && (
          <div style={{ ...line, display: "flex", justifyContent: "space-between", gap: 12, marginTop: 32 }}>
            <span style={{ fontWeight: 600 }}>{stat.name}</span>
            <span>{rose && <span style={{ color: C.inkDust }}>{out.statBefore} → </span>}{out.statAfter}</span>
          </div>
        )}

        <div style={foot}>
          <PrimaryButton onClick={onClose} style={{ flexShrink: 0 }}>Done</PrimaryButton>
          {s.statOpen !== stat.id && <GhostButton style={quiet} onClick={() => s.set({ testLeaf: null, testResultId: null, goalDetailId: null, tab: "you", youTab: "stats", statOpen: stat.id })}>See {stat.name}</GhostButton>}
        </div>
      </div>
    </>
  );
}
