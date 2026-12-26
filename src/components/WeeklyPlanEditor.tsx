// Peak — the week editor: seven days, each holding any number of sessions. Drag one to
// another day (or hold it, then drag), or tap it for the same move without dragging.
// Nothing is kept until Save; the last change can be undone.
import { useState } from "react";
import { usePeak } from "../store";
import { C, radius } from "../theme";
import { FLOATING, Z_INDEX } from "../constants/ui";
import { Chip, Dot, FullScreenOverlay, GhostButton, PrimaryButton, Section, Sheet, inputStyle, nums, panelStyle } from "./ui";
import { Icon, IconDisc, WORKOUT_ICON } from "./Icon";
import { NavBar } from "./Page";
import { EllipsisMenu } from "./Menu";
import { UndoBar, useDrag, itemRow, oneLine, plain, DropMark } from "./list";
import { BodyLoad } from "./feed/visuals";
import { count } from "./feed/format";
import { BUILTIN_ROUTINES } from "../data/routines";
import { WEEKLY_TEMPLATES, type WeeklyTemplate } from "../data/weeklyTemplates";
import { ENABLED_WORKOUT_TYPES } from "../data/capabilityTree";
import { EMPTY_WEEK_DAYS, backToBack, mondayIndex, moveItem } from "../engine";
import { routineMuscles } from "../engine/sessionDetail";
import { findRoutine, planFacts, planItemText } from "../engine/game";
import { uid } from "../utils/id";
import type { RoutineDef, WeeklyPlanItem, WorkoutType } from "../types";

type Days = WeeklyPlanItem[][];
type NewItem = Omit<WeeklyPlanItem, "id">;

const LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const TYPE_LABEL: Record<WorkoutType, string> = { Gym: "Workout", Cardio: "Run", Mobility: "Mobility", Sport: "Sport" };
const list = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} and ${x[x.length - 1]}`);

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
  const [templating, setTemplating] = useState(false);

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

  const toTop = () => scroller.current?.scrollTo({ top: 0 });
  const templates = <Templates onPick={(t) => { change(t.days.map((d) => d.map((x) => ({ ...x, id: uid("pitem") }))), `${t.name} filled in`); setTemplating(false); toTop(); }} />;

  return (
    <FullScreenOverlay z={Z_INDEX.planEditor}>
      <NavBar
        cancel
        title="Your week"
        onBack={() => s.closePlanEditor()}
        aside={
          <>
            {total > 0 && <EllipsisMenu label="Week options" actions={[
              { label: "Use a template", onClick: () => setTemplating(true) },
              { label: "Clear week", danger: true, onClick: () => { change(EMPTY_WEEK_DAYS, "Week cleared"); toTop(); } },
            ]} />}
            <PrimaryButton inline onClick={() => s.saveWeeklyPlan(days)}>Save</PrimaryButton>
          </>
        }
      />

      <div ref={scroller} style={{ position: "relative", flex: 1, overflowY: "auto", padding: "6px 24px 96px" }}>
        {!total && <Section name="Templates" top={6}>{templates}</Section>}

        <div style={{ margin: total ? "0 -10px" : "20px -10px 0" }}>
          {days.map((d, i) => {
            const target = drop?.day === i;
            const others = d.filter((x) => x.id !== drop?.id);
            // Its dot stays in view beside the lifted session.
            const mark = target && others.length > 0 && <DropMark />;
            return (
              <div key={i} data-day={i} style={{ display: "flex", padding: "0 0 0 10px", borderRadius: radius.lg, background: target ? C.field : "none" }}>
                <button className="pk-press" onClick={() => setAddTo(i)} aria-label={`Add to ${LONG[i]}`} style={{ ...plain, display: "flex", alignItems: "center", gap: 3, width: 68, height: d.length ? 56 : 44, flexShrink: 0, fontSize: 15, fontWeight: i === today ? 700 : 560, color: i === today ? C.ink : C.inkDust }}>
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
                  {again[i] && <div style={{ display: "flex", alignItems: "center", gap: 6, margin: "-2px 0 6px 46px", fontSize: 13, lineHeight: "18px", color: C.inkDust }}><Dot color={C.caution} />{again[i]} again tomorrow</div>}
                  {!d.length && <button onClick={() => setAddTo(i)} tabIndex={-1} aria-hidden style={{ ...plain, width: "100%", height: 44, fontSize: 15, fontWeight: 430, color: C.inkWorn }}>{total > 0 && "Rest"}</button>}
                </div>
              </div>
            );
          })}
        </div>

        <WeekLoad days={days} own={own} />

        {lifted && (
          <div ref={ghost} aria-hidden style={{ ...itemRow, position: "absolute", top: 0, left: 90, right: 6, width: "auto", paddingLeft: 10, zIndex: 3, borderRadius: radius.lg, background: C.overlay, boxShadow: FLOATING, pointerEvents: "none" }}>
            <ItemBody item={lifted} own={own} on />
          </div>
        )}
      </div>

      <UndoBar text={drop ? null : undo?.text ?? null} onUndo={() => { setDays(undo!.was); setUndo(null); }} onGone={() => setUndo(null)} />

      {templating && <Sheet title="Use a template" onClose={() => setTemplating(false)}>{templates}</Sheet>}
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

/** Each template is its name and the days it fills. */
function Templates({ onPick }: { onPick: (t: WeeklyTemplate) => void }) {
  return (
    <div style={{ marginTop: -6 }}>
      {WEEKLY_TEMPLATES.map((t) => (
        <button key={t.id} className="pk-press" onClick={() => onPick(t)} aria-label={`${t.name}, ${count(t.days.filter((d) => d.length).length, "day")} a week`} style={{ ...plain, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", minHeight: 48 }}>
          <span style={{ fontSize: 16, lineHeight: "22px", fontWeight: 560 }}>{t.name}</span>
          <span aria-hidden style={{ display: "flex", gap: 5, flexShrink: 0 }}>
            {t.days.map((d, i) => <span key={i} style={{ width: 10, height: 10, borderRadius: 5, boxSizing: "border-box", background: d.length ? C.accent : "none", border: d.length ? "none" : `1.25px solid ${C.ghost}` }} />)}
          </span>
        </button>
      ))}
    </div>
  );
}

function ItemBody({ item, own, on }: { item: WeeklyPlanItem; own: RoutineDef[]; on?: boolean }) {
  const { title, detail } = planItemText(item, own);
  return (
    <>
      <IconDisc name={WORKOUT_ICON[item.type]} on={on} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ ...oneLine, fontSize: 16, lineHeight: "21px", fontWeight: 560, color: C.ink }}>{title}</span>
        {detail && <span style={{ ...oneLine, ...nums, fontSize: 14, lineHeight: "19px", color: C.inkDust }}>{planFacts(detail)}</span>}
      </span>
      <span data-grip style={{ display: "grid", placeItems: "center", width: 44, height: 56, flexShrink: 0, color: C.inkWorn, cursor: "grab", touchAction: "none" }}><Icon name="grip" size={20} /></span>
    </>
  );
}

// ── What the week adds up to ────────────────────────────────────────────────
const MAIN = { chest: "chest", lat: "back", front_delt: "shoulders", biceps: "biceps", triceps: "triceps", abs: "abs", glutes: "glutes", quads: "quads", hamstrings: "hamstrings", calves: "calves" } as const;

const lifts = (days: Days, own: RoutineDef[]) => days.map((d) => d.flatMap((x) => findRoutine(x.routineId, own) ?? []));

/** The muscles the week's lifting reaches, on a body. Words only for one or two it misses. */
function WeekLoad({ days, own }: { days: Days; own: RoutineDef[] }) {
  const all = lifts(days, own).flat();
  if (!all.length) return null;
  const muscles = routineMuscles({ exercises: all.flatMap((r) => r.exercises) });
  const share = (id: string) => muscles.find((m) => m.group === id)?.share ?? 0;
  const ids = Object.keys(MAIN) as (keyof typeof MAIN)[];
  const most = [...ids].sort((a, b) => share(b) - share(a)).slice(0, 3).map((x) => MAIN[x]);
  const none = ids.filter((x) => share(x) < 0.02).map((x) => MAIN[x]);
  return (
    <div role="group" aria-label={`What the week works: mostly ${list(most)}${none.length ? `. Light on ${list(none)}` : ""}`} style={{ ...panelStyle, display: "flex", flexDirection: "column", alignItems: "center", gap: 8, marginTop: 16 }}>
      <BodyLoad muscles={muscles} w={60} />
      {none.length > 0 && none.length < 3 && <div style={{ fontSize: 14, lineHeight: "20px", color: C.inkDust }}>Light on {list(none)}</div>}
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

function Fields({ title, detail, type, onTitle, onDetail, onEnter }: { title: string; detail: string; type: WorkoutType; onTitle: (x: string) => void; onDetail: (x: string) => void; onEnter?: () => void }) {
  const much = type === "Cardio" ? "Distance" : "How long";
  const key = (e: React.KeyboardEvent) => { if (e.key === "Enter") onEnter?.(); };
  return (
    <>
      <input value={title} placeholder="Name" aria-label="Name" enterKeyHint="done" onKeyDown={key} onChange={(e) => onTitle(e.target.value)} style={{ ...inputStyle, marginBottom: 10 }} />
      <input value={detail} placeholder={much} aria-label={much} enterKeyHint="done" onKeyDown={key} onChange={(e) => onDetail(e.target.value)} style={{ ...inputStyle, marginBottom: 20 }} />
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
          <PickRow key={r.id} title={r.name} label={`${r.name}, ${count(r.exercises.length, "exercise")}`} onClick={() => onAdd({ type, routineId: r.id, title: r.name }, to)}>
            <BodyLoad muscles={routineMuscles(r)} w={20} edge={C.raised} />
          </PickRow>
        ))
        : (
          <>
            {[...known.values()].map((x) => <PickRow key={x.title} title={x.title} sub={planFacts(x.detail)} onClick={() => onAdd(x, to)} />)}
            {known.size > 0 && <div style={{ height: 14 }} />}
            {starters.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>{starters.map((x) => <Chip key={x} active={x === title} onClick={() => setTitle(x)}>{x}</Chip>)}</div>}
            <Fields {...{ title, detail, type }} onTitle={setTitle} onDetail={setDetail} />
            <PrimaryButton disabled={!title.trim()} onClick={() => onAdd({ type, title: title.trim(), detail: detail.trim() || undefined }, to)}>Add to {where}</PrimaryButton>
          </>
        )}
    </Sheet>
  );
}

function PickRow({ title, sub, label, onClick, children }: { title: string; sub?: string; label?: string; onClick: () => void; children?: React.ReactNode }) {
  return (
    <button className="pk-press" onClick={onClick} aria-label={label} style={{ ...plain, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 52 }}>
      <span style={{ ...oneLine, flex: 1, minWidth: 0, fontSize: 16, lineHeight: "21px", fontWeight: 560 }}>{title}</span>
      {sub && <span style={{ ...oneLine, ...nums, maxWidth: "55%", fontSize: 14, color: C.inkDust }}>{sub}</span>}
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
    <Sheet title={item.routineId ? was : `Edit ${TYPE_LABEL[item.type].toLowerCase()}`} onClose={() => close()}>
      <DayPicks on={[day]} onPick={close} />
      {!item.routineId && <Fields {...{ title, detail }} type={item.type} onTitle={setTitle} onDetail={setDetail} onEnter={() => close()} />}
      <GhostButton style={{ width: "100%", height: 48, color: C.error }} onClick={onRemove}>Remove</GhostButton>
    </Sheet>
  );
}
