// Peak — a finished workout as a post: its picture on top, one lead number, and a row for
// what it beat. You lists your own; Home shows other people's, and yours until you follow someone.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePeak } from "../../store";
import { C } from "../../theme";
import { heroNum, nums, panelStyle, pct100, proseStyle, unitStyle } from "../ui";
import { R } from "../game";
import { gradeOf } from "../../engine/game";
import { SessionMenu } from "../SessionMenu";
import { Icon, initials } from "../Icon";
import { buildFeed, type Best, type Post, type RecapItem, type SessionItem, type TestItem } from "../../engine/feed";
import type { UnitSystem } from "../../types";
import { localDayKey } from "../../utils/date";
import { figMin, figStat, fmtDay, fmtShort, heroOf, joinFig, likedLine, recordOf, testFigure } from "./format";
import { BestMark, BodyLoad, EffortBars, RouteMap, ScoreTrack } from "./visuals";
import { useRunMap } from "../../data/runs";

const CHUNK = 12;
/** Everything you've logged, the latest first. */
export function FeedList() {
  const { data } = usePeak();
  const day = localDayKey();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `day` stands in for now
  const items = useMemo(() => buildFeed(data, new Date()), [data, day]);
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
  if (items.length === 0) return <p style={{ ...proseStyle, marginTop: 16 }}>No workouts yet</p>;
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

/** What it beat, and by how much. `said` is the lift already named above it. */
function Record({ best, sys, said }: { best: Best; sys: UnitSystem; said?: string }) {
  const { title, by } = recordOf(best, sys);
  return (
    <div style={{ ...nums, display: "flex", alignItems: "center", gap: 10, marginTop: 10, padding: "8px 12px", borderRadius: 12, background: C.panel, fontSize: 15, lineHeight: "20px" }}>
      <BestMark kind={best.kind} />
      <span style={{ flex: 1, minWidth: 0, fontWeight: 600, color: C.ink }}>{"name" in best && best.name === said ? "New best" : title}</span>
      {by && <span style={{ flexShrink: 0, color: C.accent }}>{by}</span>}
    </div>
  );
}

/** A post's rounded outline, on the page's own colour. Its picture runs to the edges and fades out at the bottom. */
const cardStyle: CSSProperties = { margin: "0 -12px", padding: "0 16px 16px", border: `1px solid ${C.hair}`, borderRadius: 20, overflow: "hidden" };
const cardPanel: CSSProperties = { margin: "0 -16px", padding: "16px 16px 32px", background: `linear-gradient(${C.panel} 45%, transparent)` };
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
  if (item.map || item.run) return <div style={{ margin: panel.margin }}><SessionMap item={item} h={card ? 160 : undefined} fade={card} /></div>;
  if (item.visual?.kind === "cardio") return <div style={panel}><EffortBars efforts={item.visual.efforts} sys={sys} h={84} /></div>;
  if (!exercises.length) return null;
  return (
    <div style={{ ...panel, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18 }}>
      <div style={{ ...nums, minWidth: 0, fontSize: 14, lineHeight: "22px", whiteSpace: "nowrap", color: C.inkDust }}>
        {exercises.slice(0, SHOWN).map((e) => (
          <div key={e.entryId} style={{ display: "flex", gap: 6 }}>
            <span style={{ flexShrink: 0, minWidth: 24 }}>{e.sets.length > 0 && `${e.sets.length} ×`}</span>
            <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", fontWeight: 560, color: C.ink }}>{e.name}</span>
          </div>
        ))}
        {exercises.length > SHOWN && <div>+{exercises.length - SHOWN}</div>}
      </div>
      {muscles.length > 0 && <BodyLoad muscles={muscles} w={card ? 48 : 58} />}
    </div>
  );
}

/** The lead number, the rest of the numbers, and the record. */
function Figures({ item, sys, caption }: { item: SessionItem; sys: UnitSystem; caption?: string }) {
  const hero = heroOf(item, sys);
  return (
    <>
      {hero && (
        <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 10 }}>
          <span style={heroNum(44)}>{hero.fig.value}</span>
          {hero.fig.unit && <span style={{ ...nums, ...unitStyle, fontSize: 20 }}>{hero.fig.unit}</span>}
        </div>
      )}
      {hero?.label && <span style={{ ...meta, marginTop: 2 }}>{hero.label}</span>}
      {!!hero?.rest.length && (
        <div style={{ ...nums, display: "flex", flexWrap: "wrap", columnGap: 20, marginTop: 6, fontSize: 17, lineHeight: "24px", fontWeight: 600, color: C.ink }}>
          {hero.rest.map((st) => {
            const f = figStat(st, sys);
            // A bare count says what it counts.
            const unit = st.unit === "count" ? st.label.toLowerCase().slice(0, st.value === 1 ? -1 : undefined) : f.unit;
            return <span key={st.label} style={{ whiteSpace: "nowrap" }}>{f.value}{unit && <span style={{ ...unitStyle, fontSize: 14 }}>{"\u00a0"}{unit}</span>}</span>;
          })}
        </div>
      )}
      {caption && <p style={{ margin: "8px 0 0", color: C.ink, overflowWrap: "anywhere" }}>{caption}</p>}
      {item.best && <Record best={item.best} sys={sys} said={hero?.label} />}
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
  const { data, name } = usePeak();
  const sys = data.unitSystem;
  const [liked, setLiked] = useState(false);
  const { item } = post;
  const likes = post.likes + (liked ? 1 : 0);
  const faces = [...(liked ? [name || "You"] : []), ...post.likedBy].slice(0, 3);
  const likers = [...(liked ? ["You"] : []), ...post.likedBy];
  const who = likedLine(likers, likes);
  return (
    <article style={{ ...cardStyle, paddingBottom: 4 }}>
      <Picture item={item} sys={sys} card />
      <div style={{ display: "flex", alignItems: "center", gap: 12, position: "relative", marginTop: overlap(item) }}>
        <Face size={52} style={{ fontSize: 17 }}>{initials(post.name)}</Face>
        <div style={{ minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 16, lineHeight: "20px", fontWeight: 600, color: C.ink }}>{post.name}</span>
          <h2 style={{ ...meta, margin: 0, fontWeight: 430 }}>{item.title}, {dayWord(item.at).replace(/^(Today|Yesterday)$/, (w) => w.toLowerCase())}</h2>
        </div>
      </div>
      <Figures item={item} sys={sys} caption={post.caption} />
      <div style={{ ...nums, display: "flex", alignItems: "center", gap: 16, marginTop: 8, fontSize: 15, lineHeight: "20px", color: C.inkDust }}>
        <div role={likes ? "img" : undefined} aria-label={!likes ? undefined : likers.length ? `Liked by ${who}` : `${likes} likes`} style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 10 }}>
          {faces.length > 0 && <span style={{ display: "flex", flexShrink: 0, isolation: "isolate" }}>{faces.map((f, i) => <Face key={f} size={26} ring={2} style={{ position: "relative", zIndex: 3 - i, marginLeft: i ? -6 : 0, fontSize: 13 }}>{f[0].toUpperCase()}</Face>)}</span>}
          {likes > 0 && <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{who}</span>}
        </div>
        <button aria-label="Like" aria-pressed={liked} onClick={() => setLiked(!liked)} style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 44, height: 44, margin: "0 -11px", padding: 0, border: "none", background: "none", color: C.ink, cursor: "pointer" }}><Icon name="heart" fill={liked} /></button>
        {post.comments > 0 && (
          <span role="img" aria-label={`${post.comments} ${post.comments === 1 ? "comment" : "comments"}`} style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0, height: 44 }}><Icon name="coach" size={20} />{post.comments}</span>
        )}
      </div>
    </article>
  );
}

function TestEntry({ item }: { item: TestItem }) {
  const sys = usePeak().data.unitSystem;
  const fig = testFigure(item.raw, sys);
  const [value, ...more] = fig.value.split(" "); // a max is "100 kg × 3"
  const unit = [...more, fig.unit].join(" ").trim();
  return (
    <article style={{ ...cardStyle, paddingTop: 16 }}>
      <h3 style={title}>{item.label}</h3>
      <span style={meta}>{dayWord(item.at)}</span>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, margin: "14px 0 0" }}>
        <span style={heroNum(44)}>{value}</span>
        {unit && <span style={{ ...nums, ...unitStyle, fontSize: 20 }}>{unit}</span>}
        {item.peak != null && <R g={gradeOf(pct100(item.peak))} style={{ marginLeft: "auto", fontSize: 32, lineHeight: 1 }} />}
      </div>
      {item.peak != null && (
        <div style={{ marginTop: 12 }}>
          <ScoreTrack score={pct100(item.peak)} prev={item.prev?.peak != null ? pct100(item.prev.peak) : null} />
        </div>
      )}
      {item.prev && <div style={{ ...nums, fontSize: 14, color: C.inkDust, marginTop: 8 }}>{fmtShort(item.prev.at)}: {joinFig(testFigure(item.prev.raw, sys))}</div>}
    </article>
  );
}

/** A past week, as the heading over its workouts. */
function WeekHeading({ item }: { item: RecapItem }) {
  const [y, m, d] = item.id.split("-").map(Number);
  const line = [`${item.sessions} ${item.sessions === 1 ? "workout" : "workouts"}`, item.minutes > 0 && joinFig(figMin(item.minutes))].filter(Boolean).join(" · ");
  return (
    <h2 style={{ ...nums, display: "flex", alignItems: "baseline", gap: 10, margin: "20px 0 -4px", fontSize: 16, lineHeight: "24px", fontWeight: 600, color: C.ink }}>
      Week of {fmtShort(new Date(y, m - 1, d))}
      <span style={{ fontSize: 15, fontWeight: 430, color: C.inkDust }}>{line}</span>
    </h2>
  );
}
