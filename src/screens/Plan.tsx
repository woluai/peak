// Peak — PLAN tab: where you're headed. The first goal as a ladder toward your
// ceiling (read bottom-up), any other goals as compact rows, then this week's
// recurring plan, day by day, with manual tick-off.
import type { CSSProperties } from "react";
import { usePeak } from "../store";
import { SCREEN_STYLE, contentPad } from "./layoutPresets";
import { C, heat } from "../theme";
import { ScreenTitle, Section, Row, Dot, GhostButton, PrimaryButton, proseStyle, nums, labelStyle } from "../components/ui";
import { computeWeekStatus } from "../engine";
import { goalLadder, etaText, shortDate, type GoalLadder, type Rung } from "../engine/goalLadder";
import { DIM_META } from "../data/capabilityTree";
import { ROUTINE_BY_ID } from "../data/routines";
import { TIER_LABEL } from "../constants";
import type { GoalV3, WeeklyPlanItem } from "../types";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// The section header is baseline-aligned text; pull the 32px button back into its line.
const asideButton = { margin: "-6px 0" };

export function Plan() {
  const s = usePeak();
  const { data } = s;
  const now = new Date();
  const week = computeWeekStatus(data.weeklyPlan, data.sessions, now);
  const goals = data.goals.filter((g) => g.state !== "achieved");
  const [lead, ...others] = goals;

  const summary = [
    goals.length > 0 && plural(goals.length, "goal"),
    week.planCount > 0 && plural(week.planCount, "training day"),
  ].filter(Boolean).join(" · ");

  // Routine names and exercise counts stay live; a deleted routine falls back to
  // the stored title.
  const resolve = (item: WeeklyPlanItem) => {
    const r = item.routineId
      ? ROUTINE_BY_ID[item.routineId] ?? data.routines.find((x) => x.id === item.routineId)
      : undefined;
    return r ? { title: r.name, detail: plural(r.exercises.length, "exercise") } : item;
  };

  const newGoal = (style?: CSSProperties) => (
    <GhostButton style={style} onClick={() => s.set({ goalOpen: true })}>New goal</GhostButton>
  );

  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <ScreenTitle kicker={summary || "Goals and your week"}>Plan</ScreenTitle>

        {lead ? (
          <LeadGoal goal={lead} now={now} />
        ) : (
          <>
            <p style={{ ...proseStyle, margin: "20px 0 12px" }}>No goals yet. Set a target and see it as a ladder from where you are.</p>
            {newGoal()}
          </>
        )}

        {others.length > 0 ? (
          <Section name="Other goals" aside={newGoal(asideButton)}>
            {others.map((g) => <GoalRow key={g.id} goal={g} now={now} />)}
          </Section>
        ) : (
          lead && newGoal({ marginTop: 20 })
        )}

        <Section
          name="Your week"
          aside={week.hasPlan && <GhostButton style={asideButton} onClick={() => s.openPlanEditor()}>Edit</GhostButton>}
        >
          {week.hasPlan ? (
            week.days.map((d) => {
              // Only today or earlier can be ticked by hand; a logged session ticks itself.
              const tickable = !d.isRest && !d.loggedSession && (d.isPast || d.isToday);
              return (
                <Row key={d.dateKey} current={d.isToday} onClick={tickable ? () => s.toggleDayDone(d.dateKey) : undefined} style={{ fontWeight: d.isToday ? 600 : 400 }}>
                  <span style={{ ...nums, width: 48, flexShrink: 0, color: d.isToday ? C.ink : C.inkWorn }}>
                    {d.dayShort} {Number(d.dateKey.slice(8))}
                  </span>
                  <div style={{ flex: 1, minWidth: 0, padding: "4px 0" }}>
                    {d.isRest ? (
                      <span style={{ color: C.inkWorn }}>Rest</span>
                    ) : (
                      d.items.map((item) => {
                        const r = resolve(item);
                        return (
                          <div key={item.id} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                            <span>{r.title}</span>
                            <span style={{ ...nums, fontSize: 12, fontWeight: 400, color: C.inkDust, textAlign: "right" }}>{r.detail}</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                  {tickable ? (
                    // No onClick of its own: the click bubbles to the Row, which toggles once.
                    <button
                      className="pk-press"
                      aria-label={`${d.dayShort} done`}
                      aria-pressed={d.done}
                      style={{ width: 24, height: 24, padding: 0, flexShrink: 0, borderRadius: 4, border: `1.5px solid ${d.done ? "transparent" : C.ghost}`, background: "transparent", color: C.ink, fontSize: 14, cursor: "pointer" }}
                    >
                      {d.done ? "✓" : ""}
                    </button>
                  ) : (
                    <span style={{ width: 24, flexShrink: 0, textAlign: "center", fontSize: 14 }} aria-label={d.done ? "Done" : undefined}>
                      {d.done && "✓"}
                    </span>
                  )}
                </Row>
              );
            })
          ) : (
            <>
              <p style={{ ...proseStyle, margin: "0 0 16px" }}>No weekly plan yet. Set the days you train, and your streak and on-plan rate track against it.</p>
              <PrimaryButton onClick={() => s.openPlanEditor()}>Set up your week</PrimaryButton>
            </>
          )}
        </Section>
      </div>
    </div>
  );
}

const metaOf = (goal: GoalV3, ladder: GoalLadder) =>
  [DIM_META[goal.dimension]?.label, ladder.leaf?.label].filter(Boolean).join(" · ");

// ── Lead goal: the ladder ───────────────────────────────────────────────────
const VALUE_W = 56;
const LABEL_W = 68;
const PAST_SHOWN = 4; // the goal page shows the full history

function LeadGoal({ goal, now }: { goal: GoalV3; now: Date }) {
  const s = usePeak();
  const ladder = goalLadder(goal, s.data, now);
  const recent = ladder.rungs
    .flatMap((r) => (r.kind === "past" ? [r] : []))
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, PAST_SHOWN);
  const topDown = ladder.rungs.filter((r) => r.kind !== "past" || recent.includes(r)).reverse();

  return (
    <button
      className="pk-press"
      onClick={() => s.set({ goalDetailId: goal.id })}
      style={{ display: "block", width: "100%", margin: "24px 0 0", padding: 0, border: "none", background: "none", textAlign: "left", color: C.ink, cursor: "pointer" }}
    >
      <span style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15, fontWeight: 600, lineHeight: "20px" }}>
        {goal.name}
        <span aria-hidden style={{ color: C.inkWorn, fontWeight: 400 }}>›</span>
      </span>
      <span style={{ display: "block", fontSize: 13, lineHeight: "20px", color: C.inkDust }}>{metaOf(goal, ladder)}</span>

      <span style={{ ...labelStyle, ...nums, display: "block", textAlign: "right", margin: "14px 0 4px", paddingRight: LABEL_W + 4 }}>
        Your ceiling · 100
      </span>
      <span style={{ display: "block", position: "relative" }}>
        <span aria-hidden style={{ position: "absolute", top: 0, bottom: 0, right: LABEL_W + 12, borderLeft: `1px dashed ${C.accent}`, opacity: 0.5 }} />
        {topDown.map((r) => (
          <LadderRung key={`${r.kind}-${r.value}-${r.kind === "past" ? r.at.getTime() : ""}`} rung={r} ladder={ladder} now={now} />
        ))}
        {ladder.current == null && <RungLine value="You" label="not tested" color={C.accent} strong />}
      </span>
    </button>
  );
}

function LadderRung({ rung, ladder, now }: { rung: Rung; ladder: GoalLadder; now: Date }) {
  switch (rung.kind) {
    case "past":
      return <RungLine value={rung.value} at={rung.value} label={shortDate(rung.at, now)} color={C.ink} />;
    case "current":
      return <RungLine value={`You · ${rung.value}`} at={rung.value} label="now" color={C.accent} ring strong />;
    case "tier":
      return <RungLine value={rung.value} at={rung.value} label={TIER_LABEL[rung.tier]} color={C.ghost} muted />;
    case "target":
      return (
        <>
          <RungLine value={rung.value} at={rung.value} label="Target" color={C.inkDust} ring strong />
          <span style={{ ...nums, display: "block", fontSize: 11, lineHeight: "14px", color: C.inkDust, margin: `-4px 0 6px ${VALUE_W + 12}px` }}>
            {etaText(ladder, now)}
          </span>
        </>
      );
  }
}

/** One rung: value, a line from 0 to it on the 0–100 scale, then its date or tier. */
function RungLine({ value, at, label, color, ring, strong, muted }: {
  value: number | string;
  at?: number;
  label: string;
  color: string;
  ring?: boolean;
  strong?: boolean;
  muted?: boolean;
}) {
  const text: CSSProperties = { ...nums, flexShrink: 0, fontSize: 13, fontWeight: strong ? 600 : 400, color: muted ? C.inkWorn : C.ink };
  const size = ring ? 11 : muted ? 6 : 8;
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 12, height: 28 }}>
      <span style={{ ...text, width: VALUE_W }}>{value}</span>
      <span style={{ flex: 1, position: "relative", height: 12 }}>
        {at != null && (
          <>
            <span style={{ position: "absolute", top: 5, left: 0, width: `${at}%`, height: 2, background: color }} />
            <span style={{
              position: "absolute", top: 6 - size / 2, left: `calc(${at}% - ${size / 2}px)`, width: size, height: size, boxSizing: "border-box", borderRadius: "50%",
              background: ring ? C.ground : color, border: ring ? `2px solid ${color}` : "none",
            }} />
          </>
        )}
      </span>
      <span style={{ ...text, width: LABEL_W, textAlign: "right" }}>{label}</span>
    </span>
  );
}

// ── Other goals: one row each ───────────────────────────────────────────────
function GoalRow({ goal, now }: { goal: GoalV3; now: Date }) {
  const s = usePeak();
  const ladder = goalLadder(goal, s.data, now);
  const { current, target } = ladder;
  const good = ladder.status === "ok" || ladder.status === "reached";

  return (
    <Row onClick={() => s.set({ goalDetailId: goal.id })} style={{ minHeight: 52, padding: "4px 0" }}>
      <button className="pk-press" style={{ flex: 1, minWidth: 0, padding: 0, border: "none", background: "none", textAlign: "left", color: C.ink, cursor: "pointer" }}>
        <span style={{ display: "block", fontSize: 13, fontWeight: 600 }}>{goal.name}</span>
        <span style={{ ...nums, display: "flex", alignItems: "center", gap: 6, marginTop: 2, fontSize: 12, color: C.inkDust }}>
          <Dot color={good ? C.positive : C.inkWorn} />
          {etaText(ladder, now)}
        </span>
      </button>
      <span style={{ width: 96, flexShrink: 0 }}>
        <span style={{ display: "block", position: "relative", height: 6, borderRadius: 3, background: C.ghost }}>
          {current != null && <span style={{ position: "absolute", inset: 0, width: `${current}%`, borderRadius: 3, background: heat(current) }} />}
          {target != null && <span style={{ position: "absolute", top: -3, bottom: -3, left: `calc(${target}% - 1px)`, width: 2, background: C.ink }} />}
        </span>
        <span style={{ ...nums, ...labelStyle, display: "block", textAlign: "right", marginTop: 6 }}>
          {current ?? "not tested"}{target != null && ` → ${target}`}
        </span>
      </span>
    </Row>
  );
}
