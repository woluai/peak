// Peak — a finished workout as a post: its picture on top, one lead number, and a row for
// what it beat. You lists your own; Home shows other people's.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePeak } from "../../store";
import { C } from "../../theme";
import { heroNum, nums, panelStyle, pct100, proseStyle, score100, unitStyle } from "../ui";
import { R } from "../game";
import { gradeOf } from "../../engine/game";
import { SessionMenu } from "../SessionMenu";
import { Icon, initials, type IconName } from "../Icon";
import type { Best, FeedItem, Post, RecapItem, SessionItem, TestItem } from "../../engine/feed";
import type { SessionExerciseRow, SessionSetRow } from "../../engine/sessionDetail";
import type { UnitSystem } from "../../types";
import { localDayKey } from "../../utils/date";
import { figLoad, figMin, figStat, fmtDay, fmtShort, heroOf, joinFig, likedLine, recordOf, setLabel, testFigure } from "./format";
import { BodyLoad, EffortBars, RouteMap, ScoreTrack, Stats } from "./visuals";
import { useRunMap } from "../../data/runs";

const CHUNK = 12;
export function FeedList({ items }: { items: FeedItem[] }) {
  const [shown, setShown] = useState(CHUNK);
  const more = shown < items.length;
  const near = useRef<HTMLSpanElement>(null);
  // The next few are drawn before the end of the last ones comes into view.
  useEffect(() => {
    if (!more) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setShown((n) => n + CHUNK); });
    io.observe(near.current!);
    return () => io.disconnect();
  }, [shown, more]);
  if (items.length === 0) return <p style={{ ...proseStyle, marginTop: 16 }}>Workouts you do or log show up here.</p>;
  return (
    <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 16, marginTop: 12 }}>
      {items.slice(0, shown).map((it) =>
        it.kind === "session" ? <SessionEntry key={it.id} item={it} />
          : it.kind === "test" ? <TestEntry key={it.id} item={it} />
          : <WeekHeading key={it.id} item={it} />,
      )}
      {more && <span ref={near} aria-hidden style={{ position: "absolute", bottom: 0, width: 1, height: 1600, pointerEvents: "none" }} />}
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

const BEST_ICON: Record<Best["kind"], IconName> = { est1rm: "up", reps: "up", hold: "timer", longest: "route", longestTime: "route", fastest: "timer", stretch: "timer" };
/** What it beat, and by how much. */
function Record({ best, sys }: { best: Best; sys: UnitSystem }) {
  const { title, by } = recordOf(best, sys);
  return (
    <div style={{ ...nums, display: "flex", alignItems: "center", gap: 12, marginTop: 16, padding: 12, borderRadius: 14, background: C.panel }}>
      <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 40, height: 40, borderRadius: 20, background: C.overlay, color: C.accent }}><Icon name={BEST_ICON[best.kind]} /></span>
      <span style={{ minWidth: 0 }}>
        <span style={{ display: "block", fontSize: 16, lineHeight: "22px", fontWeight: 600, color: C.ink }}>{title}</span>
        {by && <span style={{ display: "block", fontSize: 15, lineHeight: "20px", color: C.accent }}>{by}</span>}
      </span>
    </div>
  );
}

/** "3 sets of 8 at 60 kg", or the best set when they differ. */
function liftLine(e: SessionExerciseRow, sys: UnitSystem): string {
  const n = `${e.sets.length} ${e.sets.length === 1 ? "set" : "sets"}`;
  const [a] = e.sets;
  if (!a) return e.warmups.length ? "warm-up only" : n;
  if (e.log !== "reps") {
    const one = (x: SessionSetRow) => setLabel({ kg: x.weightKg, reps: x.reps, sec: x.sec, m: x.m }, x.bodyweight, sys, e.perArm);
    const top = e.sets.reduce((x, y) => ((y.sec ?? 0) + (y.m ?? 0) > (x.sec ?? 0) + (x.m ?? 0) ? y : x));
    return e.sets.length === 1 ? one(a) : `${n}, best ${one(top)}`;
  }
  const load = (kg: number | null) => (kg ? joinFig(figLoad(Math.abs(kg), sys)) + (kg < 0 ? " help" : "") : null);
  const same = <K extends "reps" | "weightKg">(k: K) => e.sets.every((x) => x[k] === e.sets[0][k]);
  if (same("reps") && same("weightKg")) return `${n} of ${a.reps}${load(a.weightKg) ? ` at ${load(a.weightKg)}` : ""}`;
  const top = e.sets.reduce((x, y) => ((y.est1RM ?? y.reps) > (x.est1RM ?? x.reps) ? y : x));
  return `${n}, best ${top.reps}${load(top.weightKg) ? ` at ${load(top.weightKg)}` : " reps"}`;
}

/** A post's rounded outline, on the page's own colour. Its picture runs to the edges and fades out at the bottom. */
const cardStyle: CSSProperties = { margin: "0 -12px", padding: "0 16px 16px", border: `1px solid ${C.hair}`, borderRadius: 20, overflow: "hidden" };
const cardPanel: CSSProperties = { margin: "0 -16px", padding: "16px 16px 44px", background: `linear-gradient(${C.panel} 45%, transparent)` };
/** How far the title row climbs onto the faded part of the picture. */
const overlap = (item: SessionItem): number => (item.map || item.run ? -48 : item.visual?.kind === "cardio" || item.summary.exercises.length ? -24 : 16);

const SHOWN = 4;
/** Where a run went. A recorded one's map is read first, so its space is held. */
export function SessionMap({ item, h, fade, dot }: { item: SessionItem; h?: number; fade?: boolean; dot?: { lat: number; lon: number } | null }) {
  const { streets } = usePeak().data.settings;
  const recorded = useRunMap(item.run ? item.id : null, streets);
  return <RouteMap map={item.map ?? recorded ?? null} h={h} fade={fade} dot={dot} />;
}
/** The full-width picture: where a run went, else this run against earlier ones, or the lifts beside the muscles they worked. */
export function Picture({ item, sys, card }: { item: SessionItem; sys: UnitSystem; card?: boolean }) {
  const panel = card ? cardPanel : panelStyle;
  const { exercises, muscles } = item.summary;
  if (item.map || item.run) return <div style={{ margin: panel.margin }}><SessionMap item={item} fade={card} /></div>;
  if (item.visual?.kind === "cardio") return <div style={panel}><EffortBars efforts={item.visual.efforts} sys={sys} h={84} /></div>;
  if (!exercises.length) return null;
  return (
    <div style={{ ...panel, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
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

/** The lead number, the rest of the numbers, and the record. */
function Figures({ item, sys, caption }: { item: SessionItem; sys: UnitSystem; caption?: string }) {
  const hero = heroOf(item, sys);
  return (
    <>
      {hero && (
        <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 14 }}>
          <span style={heroNum(44)}>{hero.fig.value}</span>
          {hero.fig.unit && <span style={{ ...nums, ...unitStyle, fontSize: 20 }}>{hero.fig.unit}</span>}
        </div>
      )}
      {hero?.label && <span style={{ ...meta, marginTop: 4 }}>{hero.label}</span>}
      {!!hero?.rest.length && <div style={{ marginTop: 10 }}><Stats size={17} items={hero.rest.map((st) => ({ label: st.label, ...figStat(st, sys) }))} /></div>}
      {caption && <p style={{ margin: "8px 0 0", color: C.ink, overflowWrap: "anywhere" }}>{caption}</p>}
      {item.best && <Record best={item.best} sys={sys} />}
    </>
  );
}

function SessionEntry({ item }: { item: SessionItem }) {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const open = () => s.set({ sessionDetailId: item.id });
  return (
    <article style={cardStyle}>
      {/* Pointer convenience, here and on the figures; the title button is the keyboard path. */}
      <div onClick={open} style={{ cursor: "pointer" }}><Picture item={item} sys={sys} card /></div>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, position: "relative", marginTop: overlap(item) }}>
        <button onClick={open} style={{ flex: 1, minWidth: 0, padding: 0, background: "none", border: "none", textAlign: "left", cursor: "pointer" }}>
          <span style={{ ...title, display: "block" }}>{item.title}</span>
          <span style={meta}>{dayWord(item.at)}</span>
        </button>
        <SessionMenu id={item.id} title={item.title} />
      </div>
      <div onClick={open} style={{ cursor: "pointer" }}><Figures item={item} sys={sys} /></div>
    </article>
  );
}

/** Someone's initials in a circle; `ring` cuts it out of the one it overlaps. */
const Face = ({ children, size, ring = 0, style }: { children: ReactNode; size: number; ring?: number; style?: CSSProperties }) => (
  <span aria-hidden style={{ display: "grid", placeItems: "center", flexShrink: 0, width: size, height: size, borderRadius: size / 2, background: C.overlay, boxShadow: `0 0 0 ${ring}px ${C.ground}`, color: C.ink, fontWeight: 600, ...style }}>{children}</span>
);

/** Someone you follow. */
export function PostEntry({ post }: { post: Post }) {
  const { data } = usePeak();
  const sys = data.unitSystem;
  const [liked, setLiked] = useState(false);
  const { item } = post;
  const likes = post.likes + (liked ? 1 : 0);
  const faces = [...(liked ? [data.name || "You"] : []), ...post.likedBy].slice(0, 3);
  const act = { ...nums, display: "flex", alignItems: "center", gap: 7, height: 44, fontSize: 15 } as const;
  return (
    <article style={{ ...cardStyle, paddingBottom: 4 }}>
      <Picture item={item} sys={sys} card />
      <div style={{ display: "flex", alignItems: "center", gap: 12, position: "relative", marginTop: overlap(item) }}>
        <Face size={52} style={{ fontSize: 17 }}>{initials(post.name)}</Face>
        <div style={{ minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 16, lineHeight: "20px", fontWeight: 600, color: C.ink }}>{post.name}</span>
          <h3 style={{ ...meta, margin: 0, fontWeight: 430 }}>{item.title}, {dayWord(item.at).replace(/^(Today|Yesterday)$/, (w) => w.toLowerCase())}</h3>
        </div>
      </div>
      <Figures item={item} sys={sys} caption={post.caption} />
      {likes > 0 && (
        <div style={{ ...nums, display: "flex", alignItems: "center", gap: 10, marginTop: 16, fontSize: 15, lineHeight: "20px", color: C.inkDust }}>
          {faces.length > 0 && <span style={{ display: "flex", isolation: "isolate" }}>{faces.map((f, i) => <Face key={f} size={26} ring={2} style={{ position: "relative", zIndex: 3 - i, marginLeft: i ? -6 : 0, fontSize: 13 }}>{f[0].toUpperCase()}</Face>)}</span>}
          <span>{likedLine([...(liked ? ["You"] : []), ...post.likedBy], likes)}</span>
        </div>
      )}
      <div style={{ display: "flex", gap: 24, marginTop: 4, color: C.inkDust }}>
        <button aria-pressed={liked} onClick={() => setLiked(!liked)} style={{ ...act, padding: 0, border: "none", background: "none", color: C.ink, cursor: "pointer" }}><Icon name="heart" fill={liked} />Like</button>
        {post.comments > 0 && <span style={act}><Icon name="coach" size={20} />{post.comments} {post.comments === 1 ? "comment" : "comments"}</span>}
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
    <article style={{ ...cardStyle, paddingTop: 16 }}>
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
    <h2 style={{ ...nums, display: "flex", alignItems: "baseline", gap: 10, margin: "20px 0 -4px", fontSize: 16, lineHeight: "24px", fontWeight: 600, color: C.ink }}>
      Week of {fmtShort(new Date(y, m - 1, d))}
      <span style={{ fontSize: 15, fontWeight: 430, color: C.inkDust }}>{line}</span>
    </h2>
  );
}
