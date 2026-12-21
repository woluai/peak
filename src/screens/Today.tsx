// Peak — TODAY tab (§6.4 + §2.7): today as a short list of
// objectives that tick themselves off from what gets logged, then this week, the
// main goal and the feed of everything logged.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { usePeak, type ActiveSession } from "../store";
import { SCREEN_STYLE, contentPad } from "./layoutPresets";
import { C, radius } from "../theme";
import { PrimaryButton, GhostButton, Kicker, Row, Section, nums, proseStyle } from "../components/ui";
import { Check, objectiveText } from "../components/game";
import { ThisWeek, resolvePlanItem } from "../components/WeeklyAgenda";
import { FeedList } from "../components/feed/FeedList";
import { computeWeekStatus } from "../engine";
import { buildFeed } from "../engine/feed";
import { goalLadder, etaText } from "../engine/goalLadder";
import { STAT_BY_ID, STAT_OF_TYPE, canMakeUp, findRoutine, isMet, objectivesFor } from "../engine/game";
import { EXERCISE_BY_ID } from "../data/exercises";
import { localDayKey } from "../utils/date";
import { fmtClock, weightToKg } from "../units";
import type { Objective, UnitSystem } from "../types";

type Item = { key: string; text: string; why: string; on: boolean };

export function Today() {
  const s = usePeak();
  const { data, activeSession } = s;

  // Computed inline (cheap + pure) so "today" advances across midnight.
  const now = new Date();
  const week = computeWeekStatus(data.weeklyPlan, data.sessions, now);
  const day = localDayKey(now);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `day` stands in for `now`
  const feed = useMemo(() => buildFeed(data, now), [data, day]);
  const items = useMemo(() => todayItems(data, week.todayItems, day, activeSession), [data, day, activeSession]);

  const met = items.length > 0 && items.every((i) => i.on);
  const sessionsDone = week.todayItems.length > 0 && items.filter((i) => i.key.startsWith("session")).every((i) => i.on);
  const latest = data.sessions.find((x) => x.localDay === day);
  const goal = data.goals.find((g) => g.state !== "achieved");
  const date = now.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });

  // One primary button; the quieter route sits beside it.
  const startOther = (label: string) => <GhostButton onClick={() => s.set({ startOpen: true })}>{label}</GhostButton>;
  let title: string;
  let line: ReactNode = null;
  let actions: ReactNode;
  if (activeSession) {
    title = "In progress";
    line = <ElapsedLine title={activeSession.title || "Untitled"} startedAt={activeSession.startedAt} />;
    actions = <PrimaryButton inline onClick={() => s.set({ activeOpen: true })}>Resume workout</PrimaryButton>;
  } else if (!week.hasPlan) {
    title = "Plan your week";
    line = "Choose your training days once. Each one becomes today's objectives.";
    actions = <><PrimaryButton inline onClick={() => s.openPlanEditor()}>Choose days</PrimaryButton>{startOther("Start a workout")}</>;
  } else if (!items.length) {
    title = "Rest day";
    line = canMakeUp(data, now)
      ? "Nothing planned. You missed a session in the last two days, and you can still make it up today."
      : "Nothing planned. Rest is part of the plan, so it never costs you anything.";
    actions = startOther("Start a workout anyway");
  } else if (sessionsDone) {
    title = met ? "Objectives met" : "Done for today";
    actions = <>{latest && <PrimaryButton inline onClick={() => s.set({ finishedId: latest.id })}>See what moved</PrimaryButton>}{startOther("Another workout")}</>;
  } else {
    title = "Today's objectives";
    const only = week.todayItems.length === 1 ? week.todayItems[0].type : null;
    actions = <><PrimaryButton inline onClick={() => s.startTodayPlan()}>{only === "Cardio" ? "Log it" : "Start workout"}</PrimaryButton>{startOther("Other workout")}</>;
  }

  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 30 }}>
          <QuickLogButton onClick={() => s.set({ logOpen: true })} />
        </div>

        <Kicker>{date}</Kicker>
        <h1 style={{ fontSize: 28, lineHeight: "34px", fontWeight: 650, letterSpacing: "-0.01em", color: C.ink, margin: "6px 0 0" }}>{title}</h1>
        {line && <div style={{ ...proseStyle, ...nums, marginTop: 4 }}>{line}</div>}

        {items.length > 0 && (
          <ul style={{ listStyle: "none", margin: "14px 0 0", padding: 0 }}>
            {items.map((o, i) => (
              <li key={o.key} style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 56 }}>
                <Check on={o.on} size={24} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ ...nums, display: "block", fontSize: 15, lineHeight: "20px", fontWeight: i ? 500 : 600, color: o.on ? C.inkDust : C.ink }}>{o.text}</span>
                  <span style={{ ...nums, fontSize: 13, lineHeight: "18px", color: C.inkDust }}>{o.why}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 18 }}>{actions}</div>

        <ThisWeek week={week} sessions={data.sessions} sys={data.unitSystem} />

        {goal && (
          <Section name="Main goal">
            <Row onClick={() => s.set({ goalDetailId: goal.id })}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 15 }}>{goal.name}</span>
                <span style={{ ...nums, fontSize: 13, color: C.inkDust }}>{etaText(goalLadder(goal, data, now), now)}</span>
              </span>
              <span aria-hidden style={{ color: C.inkWorn }}>›</span>
            </Row>
          </Section>
        )}

        <FeedList items={feed} />
      </div>
    </div>
  );
}

/** Today's plan as rows: each planned session, then what to beat in it. */
function todayItems(data: ReturnType<typeof usePeak>["data"], planned: ReturnType<typeof computeWeekStatus>["todayItems"], day: string, live: ActiveSession | null): Item[] {
  const sys = data.unitSystem;
  const paid = data.sessions.filter((x) => x.localDay === day && x.award?.planned).reverse(); // oldest first
  const ticked = !!data.weeklyPlan?.completions.includes(day); // done elsewhere, marked by hand
  const before = data.sessions.filter((x) => x.localDay !== day);
  return planned.flatMap((p, k) => {
    const { title, detail } = resolvePlanItem(p, data.routines);
    const done = paid[k];
    const stat = STAT_OF_TYPE[p.type];
    const rows: Item[] = [{
      key: `session-${p.id}`, text: detail ? `${title}, ${detail}` : title, why: stat ? STAT_BY_ID[stat].name : p.type,
      on: !!done || ticked,
    }];
    const routine = findRoutine(p.routineId, data.routines);
    const objectives: (Objective & { met?: boolean })[] = done ? done.award!.objectives : routine && !ticked ? objectivesFor(routine, before, sys) : [];
    for (const o of objectives) {
      rows.push({
        key: `${p.id}-${o.exerciseId}`, text: EXERCISE_BY_ID[o.exerciseId]?.name ?? o.exerciseId,
        why: `${objectiveText(o, sys)} · ${STAT_BY_ID[o.kg == null && EXERCISE_BY_ID[o.exerciseId]?.isBodyweight ? "endurance" : "strength"].name}`,
        on: o.met ?? isMet(o, liveSets(live, o.exerciseId, sys)),
      });
    }
    return rows;
  });
}

/** Sets already ticked off in the workout that's running. */
const liveSets = (live: ActiveSession | null, exerciseId: string, sys: UnitSystem) =>
  (live?.exercises ?? []).filter((e) => e.exerciseId === exerciseId).flatMap((e) => e.sets).filter((x) => x.done)
    .map((x) => ({ kg: parseFloat(x.weight) > 0 ? weightToKg(parseFloat(x.weight), sys) : null, reps: Math.floor(parseFloat(x.reps) || 0) }));

function QuickLogButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="pk-press"
      onClick={onClick}
      aria-label="Log a past session or cardio"
      style={{ width: 32, height: 32, margin: "-6px 0", padding: 0, flexShrink: 0, borderRadius: radius.md, border: "none", background: C.fill, color: C.ink, display: "flex", alignItems: "center", justifyContent: "center", cursor: "default" }}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
        <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}

/** Session name and a ticking elapsed clock; the interval only lives while mounted. */
function ElapsedLine({ title, startedAt }: { title: string; startedAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const elapsed = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  return <>{title} · {fmtClock(elapsed)}</>;
}
