// Peak — the activity feed under Today: sessions, tests and weekly recaps,
// newest first. Space separates entries; there are no cards.

import { usePeak } from "../../store";
import { C } from "../../theme";
import { labelStyle, nums, pct100, proseStyle, score100, tierForScore, tierLabel } from "../ui";
import { EllipsisMenu } from "../SessionMenu";
import type { FeedItem, RecapItem, SessionItem, TestItem } from "../../engine/feed";
import { bestLine, figKm, figMin, figStat, fmtDay, fmtShort, fmtWhen, joinFig, noteLine, testFigure } from "./format";
import { BestLine, BodyLoad, CoachLine, DayColumns, EffortBars, ScoreTrack, SetLadder, Stats } from "./visuals";

export function FeedList({ items }: { items: FeedItem[] }) {
  if (items.length === 0) return <p style={{ ...proseStyle, marginTop: 48 }}>Sessions you log show up here.</p>;
  return (
    // ponytail: renders the whole history; window it if a long log ever scrolls slowly.
    <div style={{ display: "flex", flexDirection: "column", gap: 48, marginTop: 48 }}>
      {items.map((it) =>
        it.kind === "session" ? <SessionEntry key={it.id} item={it} />
          : it.kind === "test" ? <TestEntry key={it.id} item={it} />
          : <RecapEntry key={it.id} item={it} />,
      )}
    </div>
  );
}

const titleStyle = { display: "block", fontSize: 15, lineHeight: "20px", fontWeight: 600, color: C.ink } as const;
const metaStyle = { ...labelStyle, ...nums, display: "block", marginTop: 2 } as const;

function SessionEntry({ item }: { item: SessionItem }) {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const { visual, best, note } = item;
  const open = () => s.set({ sessionDetailId: item.id });
  return (
    <article>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <button
          className="pk-press"
          onClick={open}
          style={{ flex: 1, minWidth: 0, padding: 0, background: "none", border: "none", textAlign: "left", cursor: "pointer" }}
        >
          <span style={{ ...titleStyle, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</span>
          <span style={metaStyle}>{fmtWhen(item.at)}</span>
        </button>
        <EllipsisMenu
          actions={[
            { label: "View details", onClick: open },
            { label: "Edit", onClick: () => s.set({ sessionEditId: item.id }) },
            { label: "Remove", danger: true, confirmLabel: "Tap to confirm remove", onClick: () => s.removeSession(item.id) },
          ]}
        />
      </div>
      {/* Pointer convenience; the title button above is the keyboard path. */}
      <div onClick={open} style={{ cursor: "pointer", marginTop: 10 }}>
        <Stats items={item.stats.map((st) => ({ label: st.label, ...figStat(st, sys) }))} />

        {visual?.kind === "gym" && (
          <div style={{ display: "flex", alignItems: "flex-end", gap: 20, marginTop: 14 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <SetLadder sets={visual.sets} prev={visual.prev?.sets} bodyweight={visual.bodyweight} />
              <div style={{ fontSize: 12, color: C.inkDust, marginTop: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{visual.name}</div>
              <div style={{ ...labelStyle, ...nums }}>{visual.prev ? `Reps · outline is ${fmtShort(visual.prev.at)}` : "Reps per set"}</div>
            </div>
            {item.summary.muscles.length > 0 && <BodyLoad muscles={item.summary.muscles} w={52} />}
          </div>
        )}
        {visual?.kind === "cardio" && (
          <div style={{ marginTop: 14 }}>
            <EffortBars efforts={visual.efforts} sys={sys} />
          </div>
        )}

        {best && <BestLine>{bestLine(best, sys)}</BestLine>}
        {note && <CoachLine>{noteLine(note, sys)}</CoachLine>}
      </div>
    </article>
  );
}

function TestEntry({ item }: { item: TestItem }) {
  const sys = usePeak().data.unitSystem;
  const stats = [
    { label: "Result", ...testFigure(item.raw, sys) },
    ...(item.peak != null ? [{ label: "Score", value: score100(item.peak), unit: "/ 100" }, { label: "Tier", value: tierLabel(tierForScore(item.peak)) }] : []),
  ];
  return (
    <article>
      <span style={titleStyle}>{item.label}</span>
      <span style={{ ...metaStyle, marginBottom: 10 }}>{fmtDay(item.at)} · test</span>
      <Stats items={stats} />
      {item.peak != null && (
        <div style={{ marginTop: 14 }}>
          <ScoreTrack score={pct100(item.peak)} prev={item.prev?.peak != null ? pct100(item.prev.peak) : null} />
        </div>
      )}
      {item.prev && (
        <div style={{ ...nums, fontSize: 12, color: C.inkDust, marginTop: 8 }}>
          Previous, {fmtShort(item.prev.at)}: {joinFig(testFigure(item.prev.raw, sys))}
          {item.prev.peak != null && ` · ${score100(item.prev.peak)} / 100`}
        </div>
      )}
    </article>
  );
}

function RecapEntry({ item }: { item: RecapItem }) {
  const sys = usePeak().data.unitSystem;
  const [y, m, d] = item.id.split("-").map(Number);
  const stats = [
    { label: "Sessions", value: String(item.sessions) },
    ...(item.planned != null ? [{ label: "Planned days", value: `${item.done} of ${item.planned}` }] : []),
    ...(item.minutes > 0 ? [{ label: "Time", ...figMin(item.minutes) }] : []),
    ...(item.km > 0 ? [{ label: "Distance", ...figKm(item.km, sys) }] : []),
  ];
  return (
    <article>
      <span style={titleStyle}>Week of {fmtShort(new Date(y, m - 1, d))}</span>
      <span style={{ ...metaStyle, marginBottom: 10 }}>{item.activeDays} active {item.activeDays === 1 ? "day" : "days"}</span>
      <Stats items={stats} />
      <div style={{ marginTop: 12 }}>
        <DayColumns
          h={32}
          days={item.dayMinutes.map((minutes, i) => ({ letter: "MTWTFSS"[i], minutes, state: item.dayActive[i] ? "done" : "rest" }))}
        />
      </div>
    </article>
  );
}
