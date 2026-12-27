// Peak — what you've trained, muscle by muscle: the body tinted by the sets each one got in a workout, a week
// or a month, the ones before it, and where the sets went.

import { useMemo, useRef, useState } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { Chip, Info, Section, cardStyle, labelStyle, nums, panelStyle, proseStyle } from "./ui";
import { IconButton } from "./Icon";
import { Page } from "./Page";
import { LinkRow, plain } from "./list";
import { Figures } from "./SessionDetail";
import { BodyLoad, ClayKey, areaLoads, loadColor } from "./feed/visuals";
import { count, figKg, fmtDay } from "./feed/format";
import { BodyMap } from "../viz/BodyMap";
import { Rose } from "../viz/Rose";
import { keyToDate } from "../engine/feed";
import { partShares, spans, totalsOf } from "../engine/history";
import { muscleSets, type MuscleWork } from "../engine/sessionDetail";
import { ALL_MUSCLES } from "../data/capabilityTree";
import { muscleLabel } from "../data/exerciseCatalog";
import { EXERCISE_BY_ID } from "../data/exercises";
import { MUSCLE_TO_SVG, SVG_TO_MUSCLE } from "../data/muscleMap";
import { localDayKey } from "../utils/date";
import { Z_INDEX } from "../constants/ui";
import type { MuscleGroup, Session } from "../types";

/** Half sets count while there are few of them. */
const setsText = (n: number) => (n < 10 ? Math.round(n * 2) / 2 : Math.round(n)).toLocaleString();

// ── The way in ───────────────────────────────────────────────────────────────
/** This week in small: the body, and the muscles that got the most sets. */
export function MusclesThisWeek() {
  const s = usePeak();
  const { sessions } = s.data;
  const day = localDayKey();
  const [last, now] = useMemo(() => {
    const weeks = spans(sessions, "week", new Date()).slice(-2).map((w) => ({ ...w, work: muscleSets(w.sessions) }));
    return weeks.length > 1 ? weeks : [undefined, weeks[0]];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `day` stands in for now
  }, [sessions, day]);
  const lead = now!.work.length ? now! : last; // on a Monday, last week still says more
  if (!lead?.work.length) return null;
  return (
    <Section name={lead === now ? "Muscles this week" : "Muscles last week"} top={26} inset>
      <button type="button" aria-label="Muscles worked" onClick={() => s.set({ muscles: { by: "week", id: lead.start } })} style={{ ...plain, ...cardStyle, display: "flex", alignItems: "center", gap: 20, width: "100%", padding: "16px 20px" }}>
        <BodyLoad muscles={lead.work} w={62} />
        <span style={{ ...nums, flex: 1, minWidth: 0, display: "grid", gap: 7, fontSize: 14, lineHeight: "20px" }}>
          {lead.work.slice(0, 4).map((m, _, all) => (
            <span key={m.group}>
              <span style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span>{m.label}</span><span style={{ fontWeight: 600 }}>{setsText(m.sets)}</span></span>
              <span style={{ display: "block", height: 5, borderRadius: 3, background: C.hair }}><span style={{ display: "block", width: `${(m.sets / all[0].sets) * 100}%`, height: 5, borderRadius: 3, background: C.accent }} /></span>
            </span>
          ))}
        </span>
      </button>
    </Section>
  );
}

// ── The page ─────────────────────────────────────────────────────────────────
type MusclesBy = "workout" | "week" | "month";
const BY: [MusclesBy, string][] = [["workout", "Workout"], ["week", "Week"], ["month", "Month"]];
/** One workout, week or month. `id` is the workout's own, or the first day. */
type Slot = { id: string; start: string; sessions: Session[] };
const BARS = 6;

export function Muscles() {
  const s = usePeak();
  return s.muscles && <MusclesPage first={s.muscles} />;
}

function MusclesPage({ first }: { first: { by: MusclesBy; id?: string } }) {
  const s = usePeak();
  const { sessions, unitSystem: sys } = s.data;
  const [by, setBy] = useState(first.by);
  const [id, setId] = useState(first.id);
  const [picked, setPicked] = useState<MuscleGroup | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const day = localDayKey();
  const slots = useMemo((): Record<MusclesBy, Slot[]> => {
    const of = (span: "week" | "month") => spans(sessions, span, new Date()).map((x) => ({ id: x.start, ...x }));
    return { week: of("week"), month: of("month"), workout: sessions.filter((x) => muscleSets([x]).length).map((x) => ({ id: x.id, start: x.localDay, sessions: [x] })).reverse() };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `day` stands in for now
  }, [sessions, day]);

  const all = slots[by], last = all.length - 1;
  const found = all.findIndex((x) => x.id === id);
  const at = found < 0 ? last : found;
  const slot = all[at] as Slot | undefined;
  const work = useMemo(() => muscleSets(slot?.sessions ?? []), [slot]);
  // The bars come in sixes, so they hold still while one after another is looked at.
  const end = last - Math.floor((last - at) / BARS) * BARS;
  const near = useMemo(() => all.slice(Math.max(0, end - BARS + 1), end + 1).map((x) => ({ ...x, work: muscleSets(x.sessions) })), [all, end]);

  /** The same days, as near as the other choice can show them. */
  const switchTo = (next: MusclesBy) => {
    const until = by === "workout" ? undefined : all[at + 1]?.start;
    setId(slot && slots[next].filter((x) => (by === "workout" ? x.start <= slot.start : !until || x.start < until)).pop()?.id);
    setBy(next);
  };
  const info = (
    <Info title="Muscles worked">
      <p style={{ ...proseStyle, margin: 0 }}>A set counts once for the muscles it's for and half for the ones that help, and so does the weight. Warm-ups don't count.</p>
    </Info>
  );
  const chips = <div style={{ display: "flex", gap: 6, marginTop: 8 }}>{BY.map(([x, name]) => <Chip key={x} active={x === by} onClick={() => x !== by && switchTo(x)}>{name}</Chip>)}</div>;
  if (!slot) return <Page z={Z_INDEX.muscles} title="Muscles worked" onBack={() => s.set({ muscles: null })} aside={info}>{chips}<p style={proseStyle}>No workouts yet</p></Page>;

  const load = areaLoads(work);
  const setsOf = (m: MuscleGroup, from: MuscleWork[] = work) => from.find((x) => x.group === m)?.sets ?? 0;
  /** Of the muscles drawn as one area, the one that did more. */
  const inArea = (area: string) => work.find((m) => MUSCLE_TO_SVG[m.group].svgKeys.includes(area))?.group ?? SVG_TO_MUSCLE[area];
  const one = picked && work.find((m) => m.group === picked);
  const total = totalsOf(slot.sessions);
  const idle = ALL_MUSCLES.filter((m) => !setsOf(m));
  const [name, when] = titleOf(by, slot, at - last);
  const step = (icon: "back" | "right", label: string, to: number) => <IconButton name={icon} label={label} disabled={!all[to]} onClick={() => setId(all[to].id)} />;
  const find = (m: MuscleGroup) => {
    setPicked(m);
    top.current!.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <Page z={Z_INDEX.muscles} title="Muscles worked" onBack={() => s.set({ muscles: null })} aside={info}>
      {chips}
      <div ref={top} style={{ ...panelStyle, marginTop: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
          {step("back", `${BY.find(([x]) => x === by)![1]} before`, at - 1)}
          <div aria-live="polite" style={{ ...nums, flex: 1, minWidth: 0, textAlign: "center", fontSize: 16, lineHeight: "22px", color: C.inkDust }}>{name && <span style={{ fontWeight: 600, color: C.ink }}>{name}</span>} {when}</div>
          {step("right", `${BY.find(([x]) => x === by)![1]} after`, at + 1)}
        </div>
        <BodyMap fill={(area) => (load[area] ? loadColor(load[area]) : C.body)} said={(area) => `${muscleLabel(inArea(area))}, ${count(Number(setsText(setsOf(inArea(area)))), "set")}`}
          picked={picked && MUSCLE_TO_SVG[picked].svgKeys[0]} onPick={(area) => setPicked(area ? inArea(area) : null)} />
        <div style={{ display: "flex", justifyContent: "center", marginTop: 14 }}><ClayKey /></div>
      </div>

      <div aria-live="polite" style={{ marginTop: 18 }}>
        {picked && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 2 }}>
            <h2 style={{ margin: 0, fontSize: 16, lineHeight: "24px", fontWeight: 600 }}>{muscleLabel(picked)}</h2>
            <IconButton name="close" size={20} label="Show every muscle" onClick={() => setPicked(null)} />
          </div>
        )}
        {picked && !one ? <p style={{ ...proseStyle, margin: 0 }}>No sets</p> : (
          <Figures size={20} items={one
            ? [{ value: setsText(one.sets), unit: one.sets === 1 ? "set" : "sets" }, ...(one.volumeKg ? [figKg(one.volumeKg, sys)] : [])]
            : [{ value: String(total.sets), unit: total.sets === 1 ? "set" : "sets" }, ...(total.volumeKg ? [figKg(total.volumeKg, sys)] : []), { value: `${work.length} of ${ALL_MUSCLES.length}`, unit: "muscles" }]} />
        )}
        {one && <div style={{ marginTop: 8 }}>{one.from.map((x) => <LinkRow key={x.exerciseId} value={setsText(x.sets)} onClick={() => s.set({ exDetail: { kind: "strength", exerciseId: x.exerciseId } })}>{EXERCISE_BY_ID[x.exerciseId]?.name ?? x.exerciseId}</LinkRow>)}</div>}
      </div>

      {by !== "workout" && near.length > 1 && (
        <Section name={`Each ${by}`} aside={picked ? `${muscleLabel(picked)}, sets` : `of ${ALL_MUSCLES.length} muscles`}>
          <Bars by={by} slots={near} on={slot.id} of={picked ? undefined : ALL_MUSCLES.length} value={(x) => (picked ? setsOf(picked, x.work) : x.work.length)} onPick={setId} />
        </Section>
      )}

      {work.length > 0 && (
        <Section name="Share of sets">
          <Rose parts={partShares(work)} label="Share of sets" />
          <div style={{ ...labelStyle, display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}><span>Sets</span><span style={{ width: 64, textAlign: "right" }}>{figKg(0, sys).unit}</span></div>
          {work.map((m) => (
            <button key={m.group} type="button" className="pk-press" aria-pressed={m.group === picked} onClick={() => find(m.group)} style={{ ...plain, ...nums, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 44, fontSize: 16 }}>
              <span style={{ width: 92, flexShrink: 0 }}>{m.label}</span>
              <span style={{ flex: 1 }}><span style={{ display: "block", width: `${Math.max(3, (m.sets / work[0].sets) * 100)}%`, height: 6, borderRadius: 3, background: loadColor(m.sets / work[0].sets) }} /></span>
              <span style={{ width: 32, textAlign: "right", fontWeight: 600 }}>{setsText(m.sets)}</span>
              <span style={{ width: 64, textAlign: "right", color: C.inkDust }}>{m.volumeKg ? figKg(m.volumeKg, sys).value : "–"}</span>
            </button>
          ))}
          {idle.length > 0 && <p style={{ ...proseStyle, marginTop: 12, maxWidth: "none" }}>No sets: {idle.map((m, i) => (i ? muscleLabel(m).toLowerCase() : muscleLabel(m))).join(", ")}</p>}
        </Section>
      )}
    </Page>
  );
}

/** What it's called, and when it was: "This week" and "Dec 14 – 20", or "Push Day" and "Fri Dec 11". `ago` is 0 for the latest. */
function titleOf(by: MusclesBy, { start, sessions }: Slot, ago: number): [string, string] {
  const d = keyToDate(start);
  if (by === "workout") return [sessions[0].title || "Workout", fmtDay(d.getTime())];
  if (by === "month") return [d.toLocaleDateString(undefined, { month: "long" }), String(d.getFullYear())];
  const to = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 6);
  return [ago === 0 ? "This week" : ago === -1 ? "Last week" : "", new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", ...(to.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }).formatRange(d, to)];
}

/** Six in a row, the one on the page in coral, and a tap goes to another. `of` is what a full one would be. */
function Bars<T extends Slot>({ by, slots, on, of, value, onPick }: { by: MusclesBy; slots: T[]; on: string; of?: number; value: (x: T) => number; onPick: (id: string) => void }) {
  const most = of ?? Math.max(...slots.map(value), 1);
  return (
    <div style={{ ...nums, display: "flex", gap: 8 }}>
      {slots.map((x, i) => {
        const d = keyToDate(x.start), here = x.id === on, v = value(x);
        const month = d.toLocaleDateString(undefined, { month: "short" });
        const when = by === "month" ? month : !i || keyToDate(slots[i - 1].start).getMonth() !== d.getMonth() ? `${month} ${d.getDate()}` : String(d.getDate());
        return (
          <button key={x.id} type="button" className="pk-press" aria-pressed={here} aria-label={`${by === "month" ? month : `Week of ${month} ${d.getDate()}`}, ${setsText(v)}`} onClick={() => onPick(x.id)}
            style={{ ...plain, flex: 1, maxWidth: 64, minWidth: 0, textAlign: "center", fontSize: 13, lineHeight: "18px", fontWeight: here ? 600 : undefined, color: here ? C.ink : C.inkDust }}>
            {setsText(v)}
            <span style={{ display: "flex", alignItems: "flex-end", height: 92, margin: "4px 0 6px", borderRadius: 8, overflow: "hidden", background: of ? C.panel : undefined }}>
              <span style={{ width: "100%", height: v ? `${Math.max(4, (v / most) * 100)}%` : 0, borderRadius: 8, background: here ? C.accent : C.easy }} />
            </span>
            <span style={{ whiteSpace: "nowrap" }}>{when}</span>
          </button>
        );
      })}
    </div>
  );
}
