// Peak — after a session: the stat that moved leads, large, then the objectives.
// Most sessions move nothing, and the quieter version says so plainly.
import { useMemo, useState } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { FullScreenOverlay, GhostButton, PrimaryButton, Section, heroNum, nums, proseStyle, unitStyle } from "./ui";
import { Check, GradeBar, GradeUp, R, aGrade, objectiveText, points } from "./game";
import { LinkRow } from "./list";
import { strongerThan } from "./Standards";
import { BestLine } from "./feed/visuals";
import { bestLine, count, figStat, joinFig } from "./feed/format";
import { STATS, gradeOf, newRanks, nextGrade, stepOf, whatMoved, type StatDef } from "../engine/game";
import { buildFeed, type SessionItem } from "../engine/feed";
import { computeWeekStatus } from "../engine";
import { EXERCISE_BY_ID } from "../data/exercises";
import { Z_INDEX } from "../constants/ui";
import { nowISO } from "../utils/date";
import type { Session } from "../types";

export function Finish() {
  const s = usePeak();
  const session = s.data.sessions.find((x) => x.id === s.finishedId);
  return session ? <Result key={session.id} session={session} /> : null;
}

const nameOf = (id: string) => EXERCISE_BY_ID[id]?.name ?? id;
type Change = { stat: StatDef; before: number | null; after: number; ranked: boolean };

function Result({ session }: { session: Session }) {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem;
  const { before, after } = useMemo(() => whatMoved(data, session.id, nowISO()), [data, session.id]);
  const lifts = useMemo(() => newRanks(data, session.id, nowISO()), [data, session.id]);
  const item = useMemo(() => buildFeed(data, new Date()).find((i): i is SessionItem => i.kind === "session" && i.id === session.id)!, [data, session.id]);
  const week = computeWeekStatus(data.weeklyPlan, data.sessions, new Date());

  // Biggest news first: a new letter, then the largest rise.
  const changes = STATS.flatMap((stat): Change[] => {
    const [was, is] = [before.stats[stat.id], after.stats[stat.id]];
    return is == null || (was != null && is <= was) ? [] : [{ stat, before: was, after: is, ranked: was == null || stepOf(is) > stepOf(was) }];
  }).sort((a, b) => Number(b.ranked) - Number(a.ranked) || b.after - (b.before ?? 0) - (a.after - (a.before ?? 0)));
  const [lead, ...rest] = changes;
  const held = STATS.filter((x) => after.stats[x.id] != null && !changes.some((c) => c.stat.id === x.id));

  // A letter takes the screen only when one was earned, not for a first measurement: the stat's, or else the best lift's.
  const statUp = lead?.ranked && lead.before != null ? lead : null;
  const liftUp = lifts.find((x) => x.was);
  const [reveal, setReveal] = useState(!!(statUp || liftUp));
  const next = lead && nextGrade(lead.after);
  const award = session.award;
  const met = award?.objectives.filter((o) => o.met).length ?? 0;

  return (
    <FullScreenOverlay z={Z_INDEX.finish}>
      {reveal && statUp && (
        <GradeUp
          g={gradeOf(statUp.after)}
          kicker={statUp.stat.name}
          line={`${statUp.stat.name} is no longer ${aGrade(gradeOf(statUp.before!))}.`}
          sub={next ? `${points(next.from - statUp.after)} to ${next.g}.` : undefined}
          onDone={() => setReveal(false)}
        />
      )}
      {reveal && !statUp && liftUp && (
        <GradeUp
          g={gradeOf(liftUp.is.score)}
          kicker={nameOf(liftUp.is.exerciseId)}
          line={`${nameOf(liftUp.is.exerciseId)} is no longer ${aGrade(gradeOf(liftUp.was!.score))}.`}
          sub={`${strongerThan(liftUp.is.beats, session.build.sex)}.`}
          onDone={() => setReveal(false)}
        />
      )}
      <div style={{ flex: 1, overflowY: "auto", padding: "68px 24px 40px" }}>
        <div style={{ ...nums, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>{[session.title, ...item.stats.map((x) => (x.unit === "count" ? count(x.value, x.label.toLowerCase().slice(0, -1)) : joinFig(figStat(x, sys))))].join(" · ")}</div>
        <h1 style={{ fontSize: 28, lineHeight: "34px", fontWeight: 600, letterSpacing: "-0.01em", color: C.ink, margin: "6px 0 0" }}>
          {!lead ? (lifts.length ? count(lifts.length, "new rank") : "Session done") : lead.before == null ? `Your first ${lead.stat.name} rank` : `${lead.stat.name} went up`}
        </h1>

        {lead ? (
          <>
            <div style={{ display: "flex", alignItems: "baseline", gap: 14, marginTop: 24 }}>
              {lead.before != null && <><span style={{ ...heroNum(56), color: C.inkWorn }}>{lead.before}</span><span aria-label="to" style={{ fontSize: 24, color: C.inkWorn }}>→</span></>}
              <span style={heroNum(112)}>{lead.after}</span><span style={unitStyle}>/ 100</span>
            </div>
            <div style={{ marginTop: 24 }}><GradeBar score={lead.after} was={lead.before} h={8} letters /></div>
            <p style={{ ...proseStyle, ...nums, marginTop: 12 }}>{next ? `${next.g} is ${points(next.from - lead.after)} away.` : "That's the top rank."}</p>
          </>
        ) : (
          <>
            {week.planCount > 0 && (
              <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginTop: 24 }}>
                <span style={heroNum(112)}>{week.doneCount}</span><span style={unitStyle}>of {week.planCount} this week</span>
              </div>
            )}
            {!lifts.length && (
              <p style={{ ...proseStyle, marginTop: 16 }}>
                No rank moved today, and that's normal. Most sessions build toward a change rather than show one.
              </p>
            )}
          </>
        )}

        {lifts.length > 0 && (
          <Section name="New ranks" aside="by lift" top={34}>
            <div style={{ marginTop: -10 }}>
              {lifts.map(({ is, was }) => (
                <LinkRow key={is.exerciseId} onClick={() => s.set({ exDetail: { kind: "strength", exerciseId: is.exerciseId } })}
                  value={<>{was && <><R g={gradeOf(was.score)} /><span aria-label="to"> → </span></>}<R g={gradeOf(is.score)} style={{ fontSize: 17 }} /></>}>
                  {nameOf(is.exerciseId)}
                </LinkRow>
              ))}
            </div>
          </Section>
        )}

        {item.records.length > 0 && (
          <Section name="Records" aside={item.records.length > 1 ? item.records.length : undefined} top={34}>
            <div style={{ marginTop: -14 }}>{item.records.map((b, i) => <BestLine key={i}>{bestLine(b, sys)}</BestLine>)}</div>
          </Section>
        )}

        {(data.weeklyPlan != null || !!award?.objectives.length) && <Section name="Objectives" aside={award?.objectives.length ? `${met} of ${award.objectives.length} met` : undefined} top={34}>
          {award?.objectives.map((o) => (
            <Line key={o.exerciseId} on={o.met} text={`${nameOf(o.exerciseId)}: ${objectiveText(o, sys)}`} right={o.met ? undefined : "next time"} />
          ))}
          {award?.planned
            ? <Line on text={award.planned === "makeup" ? "Made up a missed session" : "Finished the planned session"} />
            : data.weeklyPlan && <p style={{ ...proseStyle, margin: "6px 0 0" }}>This one wasn't on your plan. It still counts toward your ranks.</p>}
        </Section>}

        {rest.length > 0 && (
          <Section name="Also up" top={32}>
            {rest.map((c) => <div key={c.stat.id} style={{ ...nums, display: "flex", justifyContent: "space-between", height: 32, alignItems: "center", fontSize: 15, color: C.ink }}><span>{c.stat.name}</span><span>{c.before == null ? "" : `${c.before} → `}{c.after}</span></div>)}
          </Section>
        )}
        {lead && held.length > 0 && (
          <Section name="No change" top={32}>
            <div style={{ ...nums, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>{held.map((x) => `${x.name} ${after.stats[x.id]}`).join(", ")}.</div>
          </Section>
        )}

        <PrimaryButton onClick={() => s.set({ finishedId: null })} style={{ marginTop: 32 }}>Done</PrimaryButton>
        {session.run && <GhostButton onClick={() => s.set({ finishedId: null, sessionDetailId: session.id })} style={{ width: "100%", height: 48, marginTop: 8 }}>See the whole {session.activity}</GhostButton>}
      </div>
    </FullScreenOverlay>
  );
}

const Line = ({ on, text, right }: { on: boolean; text: string; right?: string }) => (
  <div style={{ ...nums, display: "flex", alignItems: "center", gap: 12, minHeight: 36, fontSize: 15, color: on ? C.ink : C.inkDust }}>
    <Check on={on} size={16} /><span style={{ flex: 1 }}>{text}</span>{right && <span style={{ color: C.inkWorn }}>{right}</span>}
  </div>
);
