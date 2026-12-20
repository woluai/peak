// Peak — PLAN tab: where you're headed. This week's recurring plan, day by day, and
// goals with their projected ETA.
// Milestones, the first-month ramp and the season view land here as they're built.
import { usePeak } from "../store";
import { SCREEN_STYLE, contentPad } from "./layoutPresets";
import { C } from "../theme";
import { ScreenTitle, Section, Row, Dot, GhostButton, PrimaryButton, proseStyle, nums, score100 } from "../components/ui";
import { computeWeekStatus, peakScoreFromPercentile } from "../engine";
import { LEAF_BY_ID, DIM_META } from "../data/capabilityTree";
import { ROUTINE_BY_ID } from "../data/routines";
import { projLabel } from "./Coach";
import type { GoalV3, WeeklyPlanItem } from "../types";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// The section header is baseline-aligned text; pull the 32px button back into its line.
const asideButton = { margin: "-6px 0" };

export function Plan() {
  const s = usePeak();
  const { data } = s;
  const week = computeWeekStatus(data.weeklyPlan, data.sessions, new Date());

  const summary = [
    data.goals.length > 0 && plural(data.goals.length, "goal"),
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

  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <ScreenTitle kicker={summary || "Goals and your week"}>Plan</ScreenTitle>

        <Section
          name="Your week"
          top={24}
          aside={week.hasPlan && <GhostButton style={asideButton} onClick={() => s.openPlanEditor()}>Edit</GhostButton>}
        >
          {week.hasPlan ? (
            week.days.map((d) => (
              <Row key={d.dateKey} current={d.isToday} style={{ fontWeight: d.isToday ? 600 : 400 }}>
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
                <span style={{ width: 12, flexShrink: 0, textAlign: "right" }} aria-label={d.done ? "Done" : undefined}>
                  {d.done && "✓"}
                </span>
              </Row>
            ))
          ) : (
            <>
              <p style={{ ...proseStyle, margin: "0 0 16px" }}>No weekly plan yet. Set the days you train, and your streak and on-plan rate track against it.</p>
              <PrimaryButton onClick={() => s.openPlanEditor()}>Set up your week</PrimaryButton>
            </>
          )}
        </Section>

        <Section name="Goals" aside={<GhostButton style={asideButton} onClick={() => s.set({ goalOpen: true })}>New goal</GhostButton>}>
          {data.goals.length === 0 ? (
            <p style={{ ...proseStyle, margin: 0 }}>No goals yet. Set one to track a target and see when you might reach it.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              {data.goals.map((g) => <Goal key={g.id} goal={g} />)}
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

function Goal({ goal }: { goal: GoalV3 }) {
  const s = usePeak();
  const leaf = goal.target?.nodeId ? LEAF_BY_ID[goal.target.nodeId] : undefined;
  const target = goal.target?.targetPercentileRaw;
  const proj = leaf ? s.projectLeaf(leaf.id) : null;
  const meta = [
    DIM_META[goal.dimension]?.label,
    leaf?.label,
    target != null && `${score100(peakScoreFromPercentile(target))}\u00a0/\u00a0100`,
  ].filter(Boolean).join(" · ");

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <span style={{ fontSize: 15, fontWeight: 600, lineHeight: "20px", color: C.ink }}>{goal.name}</span>
        <button
          className="pk-press"
          onClick={() => s.removeGoal(goal.id)}
          aria-label="Remove goal"
          style={{ width: 24, height: 24, margin: "-2px -6px -2px 0", flexShrink: 0, padding: 0, background: "none", border: "none", color: C.inkWorn, fontSize: 18, lineHeight: 1, cursor: "default" }}
        >×</button>
      </div>
      <div style={{ ...nums, fontSize: 13, lineHeight: "20px", color: C.inkDust }}>{meta}</div>
      {proj && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, fontSize: 12, color: C.inkDust }}>
          <Dot color={proj.state === "ok" ? C.positive : C.inkWorn} />
          {projLabel(proj).text}
        </div>
      )}
    </div>
  );
}
