// Peak — the week editor: seven days, each holding any number of sessions. Drag one to
// another day (or hold it, then drag), or tap it for the same move without dragging.
// Nothing is kept until Save; the last change can be undone.
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { usePeak } from "../store";
import { C, radius } from "../theme";
import { Z_INDEX } from "../constants/ui";
import { Chip, FullScreenOverlay, GhostButton, PrimaryButton, Section, Sheet, fieldLabelStyle, h2Style, inputStyle, nums, panelStyle, proseStyle } from "./ui";
import { Icon, IconDisc, WORKOUT_ICON } from "./Icon";
import { BodyLoad } from "./feed/visuals";
import { BUILTIN_ROUTINES } from "../data/routines";
import { WEEKLY_TEMPLATES } from "../data/weeklyTemplates";
import { ENABLED_WORKOUT_TYPES } from "../data/capabilityTree";
import { EMPTY_WEEK_DAYS, backToBack, mondayIndex, moveItem } from "../engine";
import { routineMuscles } from "../engine/sessionDetail";
import { findRoutine, planItemText } from "../engine/game";
import { uid } from "../utils/id";
import type { RoutineDef, WeeklyPlanItem, WorkoutType } from "../types";

type Days = WeeklyPlanItem[][];
type NewItem = Omit<WeeklyPlanItem, "id">;
type Drop = { id: string; from: number; day: number; at: number };

const LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const TYPE_LABEL: Record<WorkoutType, string> = { Gym: "Workout", Cardio: "Run or cardio", Mobility: "Mobility", Sport: "Sport" };
const list = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} and ${x[x.length - 1]}`);
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function WeeklyPlanEditor() {
  return usePeak().planEditorOpen ? <Editor /> : null;
}

function Editor() {
  const s = usePeak();
  const own = s.data.routines;
  const [days, setDays] = useState<Days>(() => {
    const seen = new Set<string>(); // older saves could repeat an id
    return (s.data.weeklyPlan?.days ?? EMPTY_WEEK_DAYS).map((d) => d.map((x) => {
      const id = seen.has(x.id) ? uid("pitem") : x.id;
      seen.add(id);
      return { ...x, id };
    }));
  });
  const [undo, setUndo] = useState<{ text: string; was: Days } | null>(null);
  const [addTo, setAddTo] = useState<number | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 6000);
    return () => clearTimeout(t);
  }, [undo]);

  const change = (next: Days, text: string) => { setUndo({ text, was: days }); setDays(next); };
  const name = (x: WeeklyPlanItem) => planItemText(x, own).title;
  const move = (id: string, day: number, at?: number) => {
    const next = moveItem(days, id, day, at);
    if (next.every((d, i) => d.every((x, j) => x.id === days[i][j]?.id) && d.length === days[i].length)) return;
    const item = days.flat().find((x) => x.id === id)!;
    change(next, days[day].includes(item) ? `${name(item)} reordered` : `${name(item)} moved to ${LONG[day]}`);
  };
  const add = (item: NewItem, to: number[]) => {
    change(days.map((d, i) => (to.includes(i) ? [...d, { ...item, id: uid("pitem") }] : d)), `${name({ ...item, id: "" })} added to ${list([...to].sort().map((i) => LONG[i]))}`);
    setAddTo(null);
  };

  const { scroller, ghost, drop, handlers } = useDrag(days, move, setOpenId);
  const open = days.flat().find((x) => x.id === openId);
  const lifted = drop && days.flat().find((x) => x.id === drop.id);
  const total = days.flat().length;
  const today = mondayIndex(new Date());
  const again = backToBack(lifts(days, own).map((d) => d.map(routineMuscles)));

  const templates = (
    <Section name={total ? "Start over from a template" : "Start from a template"} top={total ? 32 : 26}>
      <div style={{ margin: "-6px 0 0" }}>
        {WEEKLY_TEMPLATES.map((t) => (
          <button
            key={t.id}
            className="pk-press"
            onClick={() => { change(t.days.map((d) => d.map((x) => ({ ...x, id: uid("pitem") }))), `${t.name} filled in`); scroller.current?.scrollTo({ top: 0 }); }}
            style={{ ...plain, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", minHeight: 60 }}
          >
            <span>
              <span style={{ display: "block", fontSize: 16, lineHeight: "22px", fontWeight: 560 }}>{t.name}</span>
              <span style={{ display: "block", fontSize: 14, lineHeight: "20px", color: C.inkDust }}>{t.blurb}</span>
            </span>
            <span aria-hidden style={{ display: "flex", gap: 5, flexShrink: 0 }}>
              {t.days.map((d, i) => <span key={i} style={{ width: 10, height: 10, borderRadius: 5, boxSizing: "border-box", background: d.length ? C.accent : "none", border: d.length ? "none" : `1.25px solid ${C.ghost}` }} />)}
            </span>
          </button>
        ))}
      </div>
    </Section>
  );

  return (
    <FullScreenOverlay z={Z_INDEX.planEditor}>
      <div style={{ flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "54px 24px 8px" }}>
        <button className="pk-press" onClick={() => s.closePlanEditor()} style={{ ...plain, height: 44, fontSize: 16, color: C.inkDust }}>Cancel</button>
        <PrimaryButton inline onClick={() => s.saveWeeklyPlan(days)}>Save</PrimaryButton>
      </div>

      <div ref={scroller} style={{ position: "relative", flex: 1, overflowY: "auto", padding: "6px 24px 96px" }}>
        <h1 style={h2Style}>Your week</h1>
        <p style={{ ...nums, ...proseStyle, margin: "2px 0 0" }}>
          {total ? `${count(total, "session")} on ${count(days.filter((d) => d.length).length, "day")}, every week` : "Fill in a week once and it repeats. Tap a day to add to it."}
        </p>

        {!total && templates}

        <div style={{ margin: "14px -10px 0" }}>
          {days.map((d, i) => {
            const target = drop?.day === i;
            const others = d.filter((x) => x.id !== drop?.id);
            // Its dot stays in view beside the lifted session.
            const mark = target && others.length > 0 && <div style={{ position: "relative", zIndex: 1 }}><span style={{ position: "absolute", left: -8, right: 10, top: -1, height: 2, borderRadius: 1, background: C.accent }} /><span style={{ position: "absolute", left: -14, top: -4, width: 8, height: 8, borderRadius: 4, background: C.accent }} /></div>;
            return (
              <div key={i} data-day={i} style={{ display: "flex", padding: "0 0 0 10px", borderRadius: radius.lg, background: target ? C.field : "none" }}>
                <button className="pk-press" onClick={() => setAddTo(i)} aria-label={`Add to ${LONG[i]}`} style={{ ...plain, display: "flex", alignItems: "center", gap: 3, width: 68, height: d.length ? 56 : 48, flexShrink: 0, fontSize: 15, fontWeight: i === today ? 700 : 560, color: i === today ? C.ink : C.inkDust }}>
                  <span style={{ width: 33 }}>{LONG[i].slice(0, 3)}</span>
                  <span style={{ color: C.inkWorn }}><Icon name="plus" size={18} /></span>
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {d.map((x) => (
                    <div key={x.id}>
                      {others[drop?.at ?? -1] === x && mark}
                      <button
                        data-item={x.id}
                        onPointerDown={(e) => handlers.down(e, x.id, i)}
                        onClick={() => handlers.click(x.id)}
                        aria-label={`${name(x)}, ${LONG[i]}. Move or change`}
                        style={{ ...plain, ...itemRow, opacity: drop?.id === x.id ? 0.3 : 1 }}
                      >
                        <ItemBody item={x} own={own} />
                      </button>
                    </div>
                  ))}
                  {drop && drop.at >= others.length && mark}
                  {again[i] && <div style={{ margin: "-4px 0 8px 46px", fontSize: 13, lineHeight: "18px", color: C.caution }}>{again[i]} again on {LONG[(i + 1) % 7]}</div>}
                  {!d.length && <button onClick={() => setAddTo(i)} tabIndex={-1} aria-hidden style={{ ...plain, width: "100%", height: 48, fontSize: 15, fontWeight: 430, color: C.inkWorn }}>Rest</button>}
                </div>
              </div>
            );
          })}
        </div>

        <WeekLoad days={days} own={own} />
        {total > 0 && templates}
        {total > 0 && <GhostButton style={{ marginTop: 20, color: C.inkDust }} onClick={() => { change(EMPTY_WEEK_DAYS, "Week cleared"); scroller.current?.scrollTo({ top: 0 }); }}>Clear the week</GhostButton>}

        {lifted && (
          <div ref={ghost} aria-hidden style={{ ...itemRow, position: "absolute", top: 0, left: 90, right: 6, width: "auto", paddingLeft: 10, zIndex: 3, borderRadius: radius.lg, background: C.overlay, boxShadow: "0 1px 2px rgb(0 0 0 / .24), 0 8px 24px rgb(0 0 0 / .32)", pointerEvents: "none" }}>
            <ItemBody item={lifted} own={own} on />
          </div>
        )}
      </div>

      <div aria-live="polite" style={{ position: "absolute", left: 24, right: 24, bottom: 28, zIndex: 2 }}>
        {undo && !drop && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 48, padding: "0 6px 0 16px", borderRadius: radius.md, background: C.overlay, boxShadow: "0 1px 2px rgb(0 0 0 / .24), 0 8px 24px rgb(0 0 0 / .32)", fontSize: 15, color: C.ink }}>
            <span style={{ minWidth: 0, padding: "10px 0", lineHeight: "20px" }}>{undo.text}</span>
            <button className="pk-press" onClick={() => { setDays(undo.was); setUndo(null); }} style={{ ...plain, height: 44, padding: "0 10px", fontSize: 15, fontWeight: 600 }}>Undo</button>
          </div>
        )}
      </div>

      {addTo != null && <AddSheet day={addTo} days={days} onAdd={add} onClose={() => setAddTo(null)} />}
      {open && (
        <ItemSheet
          key={open.id}
          item={open}
          day={days.findIndex((d) => d.includes(open))}
          title={name(open)}
          onDone={(edit, to) => {
            setOpenId(null);
            const next = edit ? days.map((d) => d.map((x) => (x === open ? { ...x, ...edit } : x))) : days;
            const title = edit?.title ?? name(open);
            if (!days[to].includes(open)) change(moveItem(next, open.id, to), `${title} moved to ${LONG[to]}`);
            else if (edit) change(next, `${title} changed`);
          }}
          onRemove={() => { change(days.map((d) => d.filter((x) => x !== open)), `${name(open)} removed`); setOpenId(null); }}
        />
      )}
    </FullScreenOverlay>
  );
}

const plain = { padding: 0, border: "none", background: "none", color: C.ink, textAlign: "left", cursor: "pointer" } as const;
const itemRow = { display: "flex", alignItems: "center", gap: 12, width: "100%", height: 56, userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" } as const;
const oneLine = { display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;

function ItemBody({ item, own, on }: { item: WeeklyPlanItem; own: RoutineDef[]; on?: boolean }) {
  const { title, detail } = planItemText(item, own);
  return (
    <>
      <IconDisc name={WORKOUT_ICON[item.type]} on={on} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ ...oneLine, fontSize: 16, lineHeight: "21px", fontWeight: 560, color: C.ink }}>{title}</span>
        {detail && <span style={{ ...oneLine, ...nums, fontSize: 14, lineHeight: "19px", color: C.inkDust }}>{detail}</span>}
      </span>
      <span data-grip style={{ display: "grid", placeItems: "center", width: 44, height: 56, flexShrink: 0, color: C.inkWorn, cursor: "grab", touchAction: "none" }}><Icon name="grip" size={20} /></span>
    </>
  );
}

// ── Dragging ────────────────────────────────────────────────────────────────
const HOLD_MS = 280, EDGE = 70;

/** Lifts a session on a drag from its grip, any mouse drag, or a held finger. The list stays still
 *  while it moves: places are measured once at the lift, in the scroller's own coordinates. */
function useDrag(days: Days, onDrop: (id: string, day: number, at: number) => void, onTap: (id: string) => void) {
  const scroller = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const run = useRef<{ up: boolean; stop: () => void } | null>(null);
  const eatClick = useRef(false);
  const top = useRef(0);
  const settle = useRef<string | null>(null);
  const latest = useRef(onDrop);
  latest.current = onDrop;
  const follow = () => { if (ghost.current) ghost.current.style.transform = `translateY(${top.current}px) scale(1.02)`; };

  useEffect(() => {
    // Has to be there before the touch starts, or iOS scrolls the list under a held session.
    const el = scroller.current!;
    const hold = (e: TouchEvent) => { if (run.current?.up && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchmove", hold, { passive: false });
    return () => { el.removeEventListener("touchmove", hold); run.current?.stop(); };
  }, []);

  useLayoutEffect(follow, [drop]); // the copy's first frame is already under the finger

  // The dropped session slides from the finger into its place.
  useLayoutEffect(() => {
    const id = settle.current;
    if (drop || !id) return;
    settle.current = null;
    const el = scroller.current?.querySelector<HTMLElement>(`[data-item="${id}"]`);
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ transform: `translateY(${top.current - local(scroller.current!)(el.getBoundingClientRect().top)}px)` }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  }, [drop, days]);

  const down = (e: ReactPointerEvent<HTMLElement>, id: string, from: number) => {
    if (!e.isPrimary || e.button !== 0) return;
    run.current?.stop();
    eatClick.current = false;
    const box = scroller.current!, row = e.currentTarget, pointer = e.pointerId;
    const direct = e.pointerType === "mouse" || !!(e.target as Element).closest("[data-grip]");
    const start = { x: e.clientX, y: e.clientY };
    let at = e.clientY, frame = 0, now: Drop | null = null;
    let grab = 0, spots: { bottom: number; mids: number[] }[] = [];

    const lift = () => {
      const y = local(box);
      const middle = (el: Element) => { const r = el.getBoundingClientRect(); return y((r.top + r.bottom) / 2); };
      grab = y(start.y) - y(row.getBoundingClientRect().top);
      spots = [...box.querySelectorAll("[data-day]")].map((d) => ({
        bottom: y(d.getBoundingClientRect().bottom),
        mids: [...d.querySelectorAll<HTMLElement>("[data-item]")].filter((x) => x.dataset.item !== id).map(middle),
      }));
      self.up = eatClick.current = true;
      frame = requestAnimationFrame(tick);
    };
    const place = () => {
      const py = local(box)(at);
      top.current = py - grab;
      follow();
      const hit = spots.findIndex((d) => py < d.bottom);
      const day = hit < 0 ? 6 : hit;
      const index = spots[day].mids.filter((m) => m < py).length;
      if (now?.day !== day || now.at !== index) setDrop((now = { id, from, day, at: index }));
    };
    // Every frame, so the list can scroll under a finger that's resting at the edge.
    const tick = () => {
      const r = box.getBoundingClientRect();
      const over = at < r.top + EDGE ? at - r.top - EDGE : at > r.bottom - EDGE ? at - r.bottom + EDGE : 0;
      if (over) box.scrollTop += Math.max(-1, Math.min(1, over / EDGE)) * 9;
      place();
      frame = requestAnimationFrame(tick);
    };
    const moved = (m: PointerEvent) => {
      if (m.pointerId !== pointer) return;
      at = m.clientY;
      if (self.up) return;
      const far = Math.hypot(m.clientX - start.x, m.clientY - start.y);
      if (direct && far > 4) lift();
      else if (!direct && far > 8) self.stop(); // a scroll, not a hold
    };
    const ended = (m: PointerEvent) => {
      if (m.pointerId !== pointer) return;
      if (self.up) { at = m.clientY; place(); }
      const done = self.up && m.type === "pointerup" ? now : null;
      self.stop();
      if (!done) return;
      settle.current = id;
      latest.current(id, done.day, done.at);
    };
    const key = (k: KeyboardEvent) => { if (k.key === "Escape") self.stop(); };
    const timer = direct ? 0 : window.setTimeout(lift, HOLD_MS);
    const self = {
      up: false,
      stop: () => {
        clearTimeout(timer);
        cancelAnimationFrame(frame);
        window.removeEventListener("pointermove", moved);
        window.removeEventListener("pointerup", ended);
        window.removeEventListener("pointercancel", ended);
        window.removeEventListener("keydown", key);
        run.current = null;
        setDrop(null);
      },
    };
    window.addEventListener("pointermove", moved);
    window.addEventListener("pointerup", ended);
    window.addEventListener("pointercancel", ended);
    window.addEventListener("keydown", key);
    run.current = self;
  };

  const click = (id: string) => { if (eatClick.current) eatClick.current = false; else onTap(id); };
  return { scroller, ghost, drop, handlers: { down, click } };
}

/** Turns a point on the screen into the scroller's own coordinates (the gallery draws phones smaller). */
function local(box: HTMLElement) {
  const r = box.getBoundingClientRect();
  const scale = r.height / box.offsetHeight || 1;
  return (clientY: number) => (clientY - r.top) / scale + box.scrollTop;
}

// ── What the week adds up to ────────────────────────────────────────────────
const MAIN = { chest: "chest", lat: "back", front_delt: "shoulders", biceps: "biceps", triceps: "triceps", abs: "abs", glutes: "glutes", quads: "quads", hamstrings: "hamstrings", calves: "calves" } as const;

const lifts = (days: Days, own: RoutineDef[]) => days.map((d) => d.flatMap((x) => findRoutine(x.routineId, own) ?? []));

/** The muscles the week's lifting reaches, and what it leaves out. */
function WeekLoad({ days, own }: { days: Days; own: RoutineDef[] }) {
  const all = lifts(days, own).flat();
  if (!all.length) return null;
  const muscles = routineMuscles({ exercises: all.flatMap((r) => r.exercises) });
  const share = (id: string) => muscles.find((m) => m.group === id)?.share ?? 0;
  const ids = Object.keys(MAIN) as (keyof typeof MAIN)[];
  const most = [...ids].sort((a, b) => share(b) - share(a)).slice(0, 3).map((x) => MAIN[x]);
  const none = ids.filter((x) => share(x) < 0.02).map((x) => MAIN[x]);
  return (
    <div style={{ ...panelStyle, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 18, marginTop: 18 }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 16, lineHeight: "22px", fontWeight: 600, color: C.ink }}>What the lifting works</div>
        <p style={{ margin: "4px 0 0", fontSize: 14, lineHeight: "20px", color: C.inkDust }}>
          Mostly {list(most)}.{none.length > 0 && none.length < 7 && ` Little or nothing for ${list(none)}.`}
        </p>
      </div>
      <BodyLoad muscles={muscles} w={48} />
    </div>
  );
}

// ── Sheets ──────────────────────────────────────────────────────────────────
function DayPicks({ on, onPick }: { on: number[]; onPick: (day: number) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 5, marginBottom: 20 }}>
      {LONG.map((d, i) => (
        <button key={d} className="pk-press" onClick={() => onPick(i)} aria-pressed={on.includes(i)} aria-label={d} style={{ height: 44, padding: 0, border: "none", borderRadius: radius.md, background: on.includes(i) ? C.ink : C.fill, color: on.includes(i) ? C.ground : C.inkDust, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>{d.slice(0, 3)}</button>
      ))}
    </div>
  );
}

function Fields({ title, detail, type, onTitle, onDetail }: { title: string; detail: string; type: WorkoutType; onTitle: (x: string) => void; onDetail: (x: string) => void }) {
  return (
    <>
      <label style={{ ...fieldLabelStyle, marginBottom: 14 }}>Name
        <input value={title} placeholder={type === "Cardio" ? "Easy run" : "Name"} onChange={(e) => onTitle(e.target.value)} style={{ ...inputStyle, marginTop: 6 }} />
      </label>
      <label style={{ ...fieldLabelStyle, marginBottom: 20 }}>How much, if you know
        <input value={detail} placeholder={type === "Cardio" ? "10 km, or 5 × 800 m" : "30 min"} onChange={(e) => onDetail(e.target.value)} style={{ ...inputStyle, marginTop: 6 }} />
      </label>
    </>
  );
}

/** Pick something for one day, or for several at once. */
function AddSheet({ day, days, onAdd, onClose }: { day: number; days: Days; onAdd: (item: NewItem, to: number[]) => void; onClose: () => void }) {
  const s = usePeak();
  const [to, setTo] = useState([day]);
  const [type, setType] = useState<WorkoutType>("Gym");
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  // Other sessions you already plan or have logged, so they don't need typing again.
  const known = new Map<string, NewItem>();
  for (const x of [...days.flat(), ...s.data.sessions.slice(0, 60)]) {
    const key = x.title.trim().toLowerCase();
    if (x.type === type && type !== "Gym" && key && !known.has(key)) known.set(key, { type, title: x.title, detail: "detail" in x ? x.detail : undefined });
  }
  const starters = type === "Cardio" && !known.size ? ["Easy run", "Long run", "Intervals", "Tempo run"] : [];
  const where = to.length === 1 ? LONG[to[0]] : `${to.length} days`;
  return (
    <Sheet title={`Add to ${where}`} onClose={onClose}>
      <DayPicks on={to} onPick={(d) => setTo((x) => (!x.includes(d) ? [...x, d] : x.length > 1 ? x.filter((y) => y !== d) : x))} />
      {ENABLED_WORKOUT_TYPES.length > 1 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>
          {ENABLED_WORKOUT_TYPES.map((t) => <Chip key={t} active={t === type} onClick={() => setType(t)}>{TYPE_LABEL[t]}</Chip>)}
        </div>
      )}
      {type === "Gym"
        ? [...s.data.routines, ...BUILTIN_ROUTINES].map((r) => (
          <PickRow key={r.id} item={{ type, routineId: r.id, title: r.name }} sub={count(r.exercises.length, "exercise")} onClick={() => onAdd({ type, routineId: r.id, title: r.name }, to)}>
            <BodyLoad muscles={routineMuscles(r)} w={24} edge={C.raised} />
          </PickRow>
        ))
        : (
          <>
            {[...known.values()].map((x) => <PickRow key={x.title} item={x} sub={x.detail} onClick={() => onAdd(x, to)}><span style={{ color: C.inkWorn }}><Icon name="plus" size={20} /></span></PickRow>)}
            <div style={{ height: 14 }} />
            {starters.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>{starters.map((x) => <Chip key={x} active={x === title} onClick={() => setTitle(x)}>{x}</Chip>)}</div>}
            <Fields {...{ title, detail, type }} onTitle={setTitle} onDetail={setDetail} />
            <PrimaryButton disabled={!title.trim()} onClick={() => onAdd({ type, title: title.trim(), detail: detail.trim() || undefined }, to)}>Add to {where}</PrimaryButton>
          </>
        )}
    </Sheet>
  );
}

function PickRow({ item, sub, onClick, children }: { item: NewItem; sub?: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button className="pk-press" onClick={onClick} style={{ ...plain, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 64 }}>
      <IconDisc name={WORKOUT_ICON[item.type]} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ ...oneLine, fontSize: 16, lineHeight: "21px", fontWeight: 560 }}>{item.title}</span>
        {sub && <span style={{ ...oneLine, ...nums, fontSize: 14, lineHeight: "19px", color: C.inkDust }}>{sub}</span>}
      </span>
      {children}
    </button>
  );
}

/** One planned session: move it without dragging, reword it, or take it out. */
function ItemSheet({ item, day, title: was, onDone, onRemove }: { item: WeeklyPlanItem; day: number; title: string; onDone: (edit: { title: string; detail?: string } | null, day: number) => void; onRemove: () => void }) {
  const [title, setTitle] = useState(item.title);
  const [detail, setDetail] = useState(item.detail ?? "");
  const close = (to = day) => {
    const edit = { title: title.trim() || item.title, detail: detail.trim() || undefined };
    onDone(edit.title !== item.title || edit.detail !== item.detail ? edit : null, to);
  };
  return (
    <Sheet title={was} onClose={() => close()}>
      <div style={fieldLabelStyle}>Day</div>
      <DayPicks on={[day]} onPick={close} />
      {!item.routineId && <Fields {...{ title, detail }} type={item.type} onTitle={setTitle} onDetail={setDetail} />}
      <div style={{ display: "flex", gap: 10 }}>
        <GhostButton style={{ flex: 1, height: 48 }} onClick={onRemove}>Remove</GhostButton>
        <GhostButton style={{ flex: 1, height: 48 }} onClick={() => close()}>Done</GhostButton>
      </div>
    </Sheet>
  );
}
