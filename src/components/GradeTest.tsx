// Peak — a rank test. Before: the result the next rank takes, and where you stand.
// After: passed (the letter takes the screen), missed, or a first result.
import { useMemo, useState, type ReactNode } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { FullScreenOverlay, GhostButton, PrimaryButton, Section, heroNum, nums, proseStyle, unitStyle } from "./ui";
import { BackRow, GradeBar, GradeUp, Mark, aGrade, lowerIsBetter, points, testGap, testName, testTarget, testValue } from "./game";
import { CoachLine } from "./feed/visuals";
import { GRADES, TEST_OPENS_WITHIN, gradeOf, nextGrade, statOfLeaf, stepOf, targetFor, testOpen, testOutcome, testStanding } from "../engine/game";
import { BENCHMARK_BY_LEAF, standardDistanceKm } from "../data/benchmarks";
import { LEAF_BY_ID } from "../data/capabilityTree";
import { paceLabel } from "../units";
import { Z_INDEX } from "../constants/ui";
import { nowISO } from "../utils/date";
import type { LeafId } from "../types";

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

const Title = ({ kicker, children }: { kicker: string; children: ReactNode }) => (
  <>
    <div style={{ fontSize: 15, color: C.inkDust }}>{kicker}</div>
    <h1 style={{ fontSize: 28, lineHeight: "34px", fontWeight: 600, letterSpacing: "-0.01em", color: C.ink, margin: "6px 0 0" }}>{children}</h1>
  </>
);
const Fact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div style={{ ...nums, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, minHeight: 34, fontSize: 15 }}>
    <span style={{ color: C.inkDust }}>{label}</span><span style={{ fontWeight: 600, color: C.ink }}>{children}</span>
  </div>
);
/** What the big number asks for: "or faster", "in one set", "or more". */
const orBetter = (leafId: LeafId) =>
  lowerIsBetter(leafId) ? "or faster" : LEAF_BY_ID[leafId]?.unit === "reps" ? "or more in one set" : LEAF_BY_ID[leafId]?.unit === "kg" ? "or more, for one rep" : "or more";

function Before({ leafId, onClose }: { leafId: LeafId; onClose: () => void }) {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem;
  const build = data.biometric?.build;
  const at = useMemo(() => testStanding(leafId, data, nowISO()), [data, leafId]);
  const proto = BENCHMARK_BY_LEAF[leafId];
  if (!build || !proto) return null;
  const next = at && nextGrade(at.score);
  const target = next && targetFor(leafId, next.from, build);
  const stat = statOfLeaf(leafId);
  const name = testName(leafId);
  const record = () => s.set({ benchOpen: true, benchLeaf: leafId });
  const race = proto.measure === "time_for_distance";
  const open = testOpen(at);

  return (
    <>
      <BackRow label="Back" onClick={onClose} />
      <div style={{ flex: 1, overflowY: "auto", padding: "14px 24px 40px" }}>
        {next && target != null ? (
          <>
            <Title kicker={`${stat?.name ?? "Rank"} test`}>{name}, rank {next.g}</Title>
            <div style={{ ...heroNum(96), marginTop: 26 }}>{testValue(leafId, target, sys, "target")}</div>
            <div style={{ fontSize: 16, color: C.inkDust, marginTop: 8 }}>{orBetter(leafId)}</div>
            <Section name="Where you stand" top={36}>
              <Fact label={at.source === "tested" ? "Your last result" : "Estimated from your training"}>{testValue(leafId, at.value, sys)}</Fact>
              <Fact label="To find">{testGap(leafId, at.value, target, sys)}</Fact>
              {race && <Fact label="Pace to hold">{paceLabel(standardDistanceKm(leafId), Math.floor(target), sys)}</Fact>}
            </Section>
          </>
        ) : (
          <>
            <Title kicker={stat ? `${stat.name} test` : "Test"}>{at ? `${name}, already ${aGrade("S")}` : `First ${name.toLowerCase()} test`}</Title>
            <p style={{ ...proseStyle, marginTop: 12 }}>{at ? `Your ${testValue(leafId, at.value, sys)} is at the top rank. A new result keeps it current.` : "Any result gives you a rank, so there's nothing to pass or miss."}</p>
            {!at && stat?.tests.includes(leafId) && targetFor(leafId, 20, build) != null && (
              <Section name="What each rank takes" top={32}>
                {GRADES.slice(1).map((x) => <Fact key={x.g} label={x.g}>{testValue(leafId, targetFor(leafId, x.from, build)!, sys, "target")}</Fact>)}
              </Section>
            )}
          </>
        )}

        <Section name="How to do it" top={32}>
          <p style={{ ...proseStyle, margin: 0 }}>{proto.instructions}</p>
        </Section>

        {next && !open
          ? <CoachLine top={26}>You're {points(next.from - at.score)} short, so keep training first. This test opens at {next.from - TEST_OPENS_WITHIN}, when you're close enough to pass it safely.</CoachLine>
          : <CoachLine top={26}>Go on fresh legs, not the day after a hard session. A miss costs nothing.</CoachLine>}
        <div style={{ marginTop: 24 }}>
          {next && !open ? <GhostButton onClick={record}>Log a result anyway</GhostButton> : <PrimaryButton onClick={record}>Enter your result</PrimaryButton>}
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
  if (!out) return <><BackRow label="Back" onClick={onClose} /><p style={{ ...proseStyle, padding: "0 24px" }}>Result saved.</p></>;

  const { leafId, before, kind, score, value, stat } = out;
  const build = data.biometric!.build;
  const name = testName(leafId);
  const g = gradeOf(score);
  const next = nextGrade(score);
  const nextTarget = next && targetFor(leafId, next.from, build);
  // The line this attempt was aimed at.
  const aim = before && nextGrade(before.score);
  const aimAt = aim && targetFor(leafId, aim.from, build);
  const figure = testValue(leafId, value, sys);
  const better = !!before && (lowerIsBetter(leafId) ? value < before.value : value > before.value);
  const statLine = [
    out.statAfter != null && (out.statBefore == null ? `${stat.name} starts at ${out.statAfter}, rank ${gradeOf(out.statAfter)}.` : out.statAfter === out.statBefore ? `${stat.name} stays at ${out.statAfter}.` : `${stat.name} goes from ${out.statBefore} to ${out.statAfter}${gradeOf(out.statBefore) !== gradeOf(out.statAfter) ? `, rank ${gradeOf(out.statAfter)}` : ""}.`),
    out.overallAfter != null && out.overallBefore !== out.overallAfter && (out.statBefore == null && out.overallBefore != null ? `Overall is ${out.overallAfter} now that ${stat.name} counts.` : `Overall is now ${out.overallAfter}.`),
  ].filter(Boolean).join(" ");

  return (
    <>
      {reveal && (
        <GradeUp g={g} kicker={`${name} test passed`} line={`${out.statBefore != null && out.statAfter != null && stepOf(out.statAfter) > stepOf(out.statBefore) ? stat.name : `Your ${name.toLowerCase()} rank`} is no longer ${aGrade(gradeOf(before!.score))}.`} sub={<>{figure}.{nextTarget != null && next && ` ${next.g} takes ${testValue(leafId, nextTarget, sys, "target")}.`}</>} onDone={() => setReveal(false)} />
      )}
      <div style={{ flex: 1, overflowY: "auto", padding: "68px 24px 40px" }}>
        {kind === "passed" ? (
          <>
            <div style={{ fontSize: 15, color: C.inkDust }}>{name} test passed</div>
            <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 30 }}>
              <Mark g={gradeOf(before!.score)} size={84} dim /><span aria-label="to" style={{ fontSize: 28, color: C.inkWorn }}>→</span><Mark g={g} size={200} style={{ lineHeight: 0.8 }} />
            </div>
            <div style={{ ...nums, fontSize: 22, fontWeight: 600, marginTop: 34, color: C.ink }}>{figure}, {testGap(leafId, value, aimAt!, sys)} to spare</div>
          </>
        ) : kind === "first" ? (
          <>
            <Title kicker={`${name} test`}>Your first {name.toLowerCase()} rank</Title>
            <Mark g={g} size={200} style={{ lineHeight: 0.8, marginTop: 34 }} />
            <div style={{ ...nums, fontSize: 22, fontWeight: 600, marginTop: 34, color: C.ink }}>{figure}</div>
          </>
        ) : (
          <>
            <Title kicker={`${name} test`}>{kind === "held" ? "Still at the top rank" : aimAt == null ? "Result saved" : `${testGap(leafId, value, aimAt, sys)} short of ${aim!.g}`}</Title>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 26 }}><span style={heroNum(96)}>{figure}</span>{better && <span style={unitStyle}>best yet</span>}</div>
          </>
        )}

        <div style={{ marginTop: 28 }}><GradeBar score={score} was={before?.score} h={8} letters /></div>
        <p style={{ ...proseStyle, ...nums, marginTop: 14 }}>
          {kind === "missed" && `Still ${aGrade(g)}${score > before!.score ? `, and ${points(score - before!.score)} up` : ""}. Nothing is lost. `}
          {statLine}
        </p>
        {next && nextTarget != null && <CoachLine top={26}>Next is {next.g}: {testTarget(leafId, nextTarget, sys)}, {points(next.from - score)} away.{kind === "missed" && " Give training a couple of weeks before trying again."}</CoachLine>}

        <div style={{ display: "flex", gap: 12, marginTop: 28 }}>
          <PrimaryButton inline onClick={onClose}>Done</PrimaryButton>
          {s.statOpen !== stat.id && <GhostButton style={{ height: 40 }} onClick={() => s.set({ testLeaf: null, testResultId: null, goalDetailId: null, tab: "you", youTab: "stats", statOpen: stat.id })}>See {stat.name}</GhostButton>}
        </div>
      </div>
    </>
  );
}
