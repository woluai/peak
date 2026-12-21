// Peak — a finished workout as a post: what it was, its numbers, one picture, and a small
// mark when it beat something. You lists your own; Home shows other people's.

import { useState, type ReactNode } from "react";
import { usePeak } from "../../store";
import { C } from "../../theme";
import { nums, panelStyle, pct100, proseStyle, score100 } from "../ui";
import { R } from "../game";
import { gradeOf } from "../../engine/game";
import { EllipsisMenu } from "../SessionMenu";
import { Icon, initials, type IconName } from "../Icon";
import type { Best, FeedItem, Post, RecapItem, SessionItem, TestItem } from "../../engine/feed";
import type { SessionExerciseRow } from "../../engine/sessionDetail";
import type { UnitSystem } from "../../types";
import { localDayKey } from "../../utils/date";
import { bestLine, figKg, figMin, figStat, fmtDay, fmtShort, joinFig, testFigure } from "./format";
import { BodyLoad, EffortBars, ScoreTrack, Stats } from "./visuals";

export function FeedList({ items }: { items: FeedItem[] }) {
  if (items.length === 0) return <p style={{ ...proseStyle, marginTop: 16 }}>Workouts you do or log show up here.</p>;
  return (
    // ponytail: renders the whole history; window it if a long log ever scrolls slowly.
    <div style={{ display: "flex", flexDirection: "column", gap: 34, marginTop: 12 }}>
      {items.map((it) =>
        it.kind === "session" ? <SessionEntry key={it.id} item={it} />
          : it.kind === "test" ? <TestEntry key={it.id} item={it} />
          : <WeekHeading key={it.id} item={it} />,
      )}
    </div>
  );
}

const title = { margin: 0, fontSize: 20, lineHeight: "26px", fontWeight: 600, letterSpacing: "-0.01em", color: C.ink } as const;
const meta = { ...nums, display: "block", fontSize: 15, lineHeight: "22px", color: C.inkDust } as const;

/** "Today", "Yesterday", "Thu Dec 17". */
const dayWord = (at: string, now = new Date()): string => {
  const key = localDayKey(new Date(at));
  const back = (n: number) => localDayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n));
  return key === back(0) ? "Today" : key === back(1) ? "Yesterday" : fmtDay(at);
};

const BEST_ICON: Record<Best["kind"], IconName> = { est1rm: "up", reps: "up", longest: "route", longestTime: "route", fastest: "timer" };
/** What it beat, as a mark; the words are on the session's own page. */
const Achievement = ({ best, sys }: { best: Best; sys: UnitSystem }) => (
  <span role="img" aria-label={bestLine(best, sys)} title={bestLine(best, sys)} style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 30, height: 30, margin: "-2px 0", borderRadius: 15, background: C.overlay, color: C.accent }}>
    <Icon name={BEST_ICON[best.kind]} size={19} />
  </span>
);

/** "3 sets of 8 at 60 kg", or the best set when they differ. */
function liftLine(e: SessionExerciseRow, sys: UnitSystem): string {
  const n = `${e.sets.length} ${e.sets.length === 1 ? "set" : "sets"}`;
  const load = (kg: number | null) => (kg ? joinFig(figKg(kg, sys, 1)) : null);
  const same = <K extends "reps" | "weightKg">(k: K) => e.sets.every((x) => x[k] === e.sets[0][k]);
  const [a] = e.sets;
  if (!a) return n;
  if (same("reps") && same("weightKg")) return `${n} of ${a.reps}${load(a.weightKg) ? ` at ${load(a.weightKg)}` : ""}`;
  const top = e.sets.reduce((x, y) => ((y.est1RM ?? y.reps) > (x.est1RM ?? x.reps) ? y : x));
  return `${n}, best ${top.reps}${load(top.weightKg) ? ` at ${load(top.weightKg)}` : " reps"}`;
}

const SHOWN = 4;
/** The full-width picture: the lifts beside the muscles they worked, or this run against earlier ones. */
export function Picture({ item, sys }: { item: SessionItem; sys: UnitSystem }) {
  const { exercises, muscles } = item.summary;
  if (item.visual?.kind === "cardio") return <div style={panelStyle}><EffortBars efforts={item.visual.efforts} sys={sys} h={84} /></div>;
  if (!exercises.length) return null;
  return (
    <div style={{ ...panelStyle, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
      <div style={{ ...nums, minWidth: 0, fontSize: 14, lineHeight: "19px", fontWeight: 560, color: C.ink }}>
        {exercises.slice(0, SHOWN).map((e, i) => (
          <div key={e.entryId} style={{ marginTop: i ? 5 : 0 }}>
            {e.name}
            <span style={{ display: "block", fontSize: 13, lineHeight: "17px", fontWeight: 430, color: C.inkDust }}>{liftLine(e, sys)}</span>
          </div>
        ))}
        {exercises.length > SHOWN && <div style={{ marginTop: 5, fontSize: 13, fontWeight: 430, color: C.inkDust }}>and {exercises.length - SHOWN} more</div>}
      </div>
      {muscles.length > 0 && <BodyLoad muscles={muscles} w={58} />}
    </div>
  );
}

function Body({ item, sys, sub }: { item: SessionItem; sys: UnitSystem; sub?: ReactNode }) {
  return (
    <>
      {sub}
      <div style={{ margin: "12px 0 16px" }}><Stats size={19} items={item.stats.map((st) => ({ label: st.label, ...figStat(st, sys) }))} /></div>
      <Picture item={item} sys={sys} />
    </>
  );
}

function SessionEntry({ item }: { item: SessionItem }) {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const open = () => s.set({ sessionDetailId: item.id });
  return (
    <article>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <button onClick={open} style={{ flex: 1, minWidth: 0, padding: 0, background: "none", border: "none", textAlign: "left", cursor: "pointer" }}>
          <span style={{ ...title, display: "block" }}>{item.title}</span>
          <span style={meta}>{dayWord(item.at)}</span>
        </button>
        {item.best && <Achievement best={item.best} sys={sys} />}
        <EllipsisMenu
          actions={[
            { label: "View details", onClick: open },
            { label: "Edit", onClick: () => s.set({ sessionEditId: item.id }) },
            { label: "Remove", danger: true, confirmLabel: "Tap to confirm remove", onClick: () => s.removeSession(item.id) },
          ]}
        />
      </div>
      {/* Pointer convenience; the title button above is the keyboard path. */}
      <div onClick={open} style={{ cursor: "pointer" }}><Body item={item} sys={sys} /></div>
    </article>
  );
}

/** Someone you follow. */
export function PostEntry({ post }: { post: Post }) {
  const sys = usePeak().data.unitSystem;
  const [liked, setLiked] = useState(false);
  const { item } = post;
  const act = { ...nums, display: "flex", alignItems: "center", gap: 7, height: 44, fontSize: 14 } as const;
  return (
    <article>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
        <span aria-hidden style={{ display: "grid", placeItems: "center", width: 40, height: 40, borderRadius: 20, background: C.overlay, color: C.ink, fontSize: 14, fontWeight: 600 }}>{initials(post.name)}</span>
        <span>
          <span style={{ display: "block", fontSize: 16, lineHeight: "20px", fontWeight: 560, color: C.ink }}>{post.name}</span>
          <span style={{ fontSize: 14, lineHeight: "20px", color: C.inkDust }}>{dayWord(item.at)}</span>
        </span>
      </div>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <h3 style={title}>{item.title}</h3>
        {item.best && <Achievement best={item.best} sys={sys} />}
      </div>
      <Body item={item} sys={sys} sub={post.caption && <p style={{ ...meta, margin: 0 }}>{post.caption}</p>} />
      <div style={{ display: "flex", gap: 18, marginTop: 4, color: C.inkDust }}>
        <button aria-pressed={liked} aria-label={`Like, ${post.likes + (liked ? 1 : 0)}`} onClick={() => setLiked(!liked)} style={{ ...act, padding: 0, border: "none", background: "none", color: liked ? C.ink : C.inkDust, cursor: "pointer" }}><Icon name="heart" fill={liked} />{post.likes + (liked ? 1 : 0)}</button>
        <span aria-label={`${post.comments} comments`} style={act}><Icon name="coach" size={20} />{post.comments}</span>
      </div>
    </article>
  );
}

function TestEntry({ item }: { item: TestItem }) {
  const sys = usePeak().data.unitSystem;
  const stats = [
    { label: "Result", ...testFigure(item.raw, sys) },
    ...(item.peak != null ? [{ label: "Score", value: score100(item.peak), unit: "/ 100" }, { label: "Rank", value: <R g={gradeOf(pct100(item.peak))} /> }] : []),
  ];
  return (
    <article>
      <h3 style={title}>{item.label}</h3>
      <span style={{ ...meta, marginBottom: 12 }}>{dayWord(item.at)}, test</span>
      <Stats size={19} items={stats} />
      {item.peak != null && (
        <div style={{ marginTop: 14 }}>
          <ScoreTrack score={pct100(item.peak)} prev={item.prev?.peak != null ? pct100(item.prev.peak) : null} />
        </div>
      )}
      {item.prev && (
        <div style={{ ...nums, fontSize: 14, color: C.inkDust, marginTop: 8 }}>
          Previous, {fmtShort(item.prev.at)}: {joinFig(testFigure(item.prev.raw, sys))}
          {item.prev.peak != null && `, ${score100(item.prev.peak)} / 100`}
        </div>
      )}
    </article>
  );
}

/** A past week, as the heading over its workouts. */
function WeekHeading({ item }: { item: RecapItem }) {
  const [y, m, d] = item.id.split("-").map(Number);
  const line = [`${item.sessions} ${item.sessions === 1 ? "session" : "sessions"}`, item.minutes > 0 && joinFig(figMin(item.minutes))].filter(Boolean).join(", ");
  return (
    <h2 style={{ ...nums, display: "flex", alignItems: "baseline", gap: 10, margin: "8px 0 -14px", fontSize: 16, lineHeight: "24px", fontWeight: 600, color: C.ink }}>
      Week of {fmtShort(new Date(y, m - 1, d))}
      <span style={{ fontSize: 15, fontWeight: 430, color: C.inkDust }}>{line}</span>
    </h2>
  );
}
