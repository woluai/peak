// Peak — putting food down: finding it (what you usually have first), from a photo, how much, and foods of your own.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePeak } from "../../store";
import { C, radius } from "../../theme";
import { FLOATING, Z_INDEX } from "../../constants/ui";
import { GhostButton, PrimaryButton, Sheet, heroNum, inputStyle, labelStyle, nums, proseStyle, useEscape } from "../ui";
import { Icon, IconButton } from "../Icon";
import { Menu, MenuItem, menuButton } from "../Menu";
import { Page } from "../Page";
import { RowText, plain } from "../list";
import { loadFoods, searchFoods } from "../../data/foods";
import { findPackaged, isBarcode } from "../../data/packaged";
import { askAbout, readPhoto, type Seen } from "../../data/photo";
import { MODEL, shrink } from "../../screens/coachModel";
import { goesTo } from "../../screens/coachModels";
import { whyNot, type Trouble, type Who } from "../../wolu";
import { Offer, useWho } from "../WoluLogin";
import { MACROS, MEALS, addDays, amountOf, amountText, eat, foodFrom, lastMeal, macrosIn, totals, usuals, type Amount } from "../../engine/food";
import { keyToDate } from "../../engine/feed";
import { numOf } from "../../engine/workoutDraft";
import { localDayKey } from "../../utils/date";
import { uid } from "../../utils/id";
import type { Food, FoodEntry, Macros, MealId, NutrientId, Nutrients } from "../../types";

/** Every food: your own, then the built-in ones once they've loaded. */
export function useFoods(): { foods: Food[]; ready: boolean; failed: boolean; retry: () => void } {
  const own = usePeak().data.foods;
  const [built, setBuilt] = useState<Food[]>([]);
  const [tries, setTries] = useState(0), [failed, setFailed] = useState(false);
  useEffect(() => {
    let on = true;
    setFailed(false);
    loadFoods().then((f) => { if (on) setBuilt(f); }, () => { if (on) setFailed(true); });
    return () => { on = false; };
  }, [tries]);
  return { foods: useMemo(() => [...own, ...built], [own, built]), ready: built.length > 0, failed, retry: () => setTries(tries + 1) };
}
const over = (z: number, children: ReactNode) => <div style={{ position: "absolute", inset: 0, zIndex: z }}>{children}</div>;
const isOwn = (f: Food) => /^(own|off)[._]/.test(f.id); // the ones kept with your data, so yours to correct

// ── Finding it ───────────────────────────────────────────────────────────────
export function AddFood() {
  const s = usePeak();
  return s.foodAdd && <Finder meal={s.foodAdd} />;
}

function Finder({ meal }: { meal: MealId }) {
  const s = usePeak(), { foodLog, foodPlan } = s.data;
  const today = localDayKey(), day = s.foodDay ?? today, lead = foodPlan.track === "protein" ? "protein" : "kcal";
  const { foods, ready, failed, retry } = useFoods();
  const [q, setQ] = useState("");
  const [packaged, setPackaged] = useState<Food[] | "busy" | "failed" | null>(null);
  const [asking, setAsking] = useState<Food | null>(null);      // how much of it
  const [making, setMaking] = useState<Food | "new" | null>(null);
  const [added, setAdded] = useState<Record<string, string>>({}); // food → the entry a tap here made
  const [who, setWho] = useWho();
  const picker = useRef<HTMLInputElement>(null), choose = () => picker.current?.click();
  const photo = (to: string | null) => { if (s.foodPhoto?.startsWith("blob:")) URL.revokeObjectURL(s.foodPhoto); s.set({ foodPhoto: to }); };
  const close = () => s.set({ foodAdd: null });
  useEscape(close);

  // As it was when this opened: rows don't jump about as things are added.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const usual = useMemo(() => usuals(foodLog, meal), [meal]);
  const last = useMemo(() => new Map(usuals(foodLog, meal, Infinity).map((e, i, all) => [e.foodId, { e, often: 1 - i / all.length }])), [foodLog, meal]);
  const found = useMemo(() => searchFoods(foods, q, (f) => last.get(f.id)?.often ?? 0), [foods, q, last]);
  const again = foodLog.some((e) => e.day === day && e.meal === meal) ? [] : lastMeal(foodLog, meal, day);

  const usualAmount = (f: Food): Amount => last.get(f.id)?.e ?? (f.portions[0] ? amountOf(1, f.portions[0]) : amountOf(100, null));
  const put = (food: Food, amount: Amount) => {
    const { g, portion } = amount;
    const [id] = s.addFood([eat(food, portion ? { g, portion } : { g }, day, meal)], { keep: isOwn(food) ? [food] : undefined });
    setAdded((a) => ({ ...a, [food.id]: id }));
  };
  const toggle = (food: Food) => {
    const id = added[food.id];
    if (!id) return put(food, usualAmount(food));
    s.removeFood(id);
    setAdded(({ [food.id]: _, ...rest }) => rest);
  };
  const type = (text: string) => { setQ(text); setPackaged(null); };
  const lookUp = async () => {
    setPackaged("busy");
    const asked = q;
    const got = await findPackaged(asked).catch(() => "failed" as const);
    setQ((now) => { if (now === asked) setPackaged(got); return now; }); // not if something else has been typed since
  };

  const row = (food: Food, amount: Amount) => (
    <FoodRow key={food.id} name={food.name} sub={[amountText(amount), said(macrosIn(food.per100, amount.g)[lead], lead), food.brand].filter(Boolean).join(" · ")}
      on={!!added[food.id]} onAdd={() => toggle(food)} onOpen={() => setAsking(food)} />
  );
  const mealName = nameOf(meal), text = q.trim();
  const list = Array.isArray(packaged) ? packaged : [];

  return (
    <>
      <div onClick={close} style={{ position: "absolute", inset: 0, zIndex: Z_INDEX.page, background: "rgba(4,14,20,0.6)", animation: "fadeIn .2s ease", display: "flex", alignItems: "flex-end" }}>
        <div role="dialog" aria-label={`Add to ${mealName.toLowerCase()}`} onClick={(e) => e.stopPropagation()} style={{ width: "100%", height: "92%", display: "flex", flexDirection: "column", overflow: "hidden", background: C.raised, borderRadius: `${radius.xxl}px ${radius.xxl}px 0 0`, boxShadow: FLOATING, animation: "sheetUp .26s cubic-bezier(.23,1,.32,1)" }}>
          <div style={{ flexShrink: 0, padding: "20px 24px 12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Menu label={`Meal: ${mealName}`} align="left" width={180} style={{ width: "auto", height: 36, gap: 4, justifyContent: "flex-start", color: C.ink, fontSize: 20, lineHeight: "26px", fontWeight: 600 }} trigger={<>{mealName}<Icon name="down" size={20} /></>}>
                  {MEALS.map(([id, name]) => <MenuItem key={id} checked={id === meal} onClick={() => { setAdded({}); s.set({ foodAdd: id }); }}>{name}</MenuItem>)}
                </Menu>
              </div>
              <IconButton name="plus" label="New food" onClick={() => setMaking("new")} style={{ color: C.ink }} />
              <button type="button" className="pk-press" onClick={close} aria-label="Close" style={{ ...plain, display: "grid", placeItems: "center", width: 36, height: 36, marginRight: -8, color: C.inkDust }}><Icon name="close" /></button>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 14 }}>
              <input className="pk-cell" value={q} placeholder="Search" aria-label="Search foods" enterKeyHint="search" autoCorrect="off" onChange={(e) => type(e.target.value)} style={{ ...inputStyle, flex: 1, minWidth: 0 }} />
              {s.wolu && <IconButton name="camera" size={24} label="From a photo" onClick={() => (who && s.data.settings.coachAsks ? choose() : photo(""))} style={{ color: C.ink }} />}
              <input ref={picker} type="file" accept="image/*" hidden aria-label="Photo of food" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) photo(URL.createObjectURL(f)); }} />
            </div>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "0 24px 24px" }}>
            {!text ? (
              <>
                {again.length > 0 && (
                  <FoodRow name={`Same as ${again[0].day === addDays(day, -1) ? (day === today ? "yesterday" : "the day before") : keyToDate(again[0].day).toLocaleDateString(undefined, { weekday: "long" })}`} sub={`${again.map((e) => e.name.split(",")[0]).join(", ")}`}
                    on={false} onAdd={() => { s.addFood(again.map(({ id: _, ...e }) => ({ ...e, day })), { undo: `${mealName} added` }); close(); }} />
                )}
                {usual.length > 0 && <Label>Usual</Label>}
                {usual.map((e) => row(foods.find((f) => f.id === e.foodId) ?? foodFrom(e), e))}
              </>
            ) : (
              <>
                {found.map((f) => row(f, usualAmount(f)))}
                {!found.length && ready && !packaged && <p style={{ ...proseStyle, margin: "8px 0 0" }}>No matches</p>}
                {failed && <p style={{ ...proseStyle, margin: "8px 0 0" }}>The food list didn't load. <button type="button" onClick={retry} style={{ ...plain, fontSize: 15, fontWeight: 600 }}>Try again</button></p>}
                {list.length > 0 && <Label>From Open Food Facts</Label>}
                {list.map((f) => row(f, usualAmount(f)))}
                {!list.length && (
                  <div style={{ marginTop: 16 }}>
                    <div style={{ display: "flex", gap: 8 }}>
                      <GhostButton onClick={() => { if (packaged !== "busy") void lookUp(); }} style={{ height: 44, flex: 1 }}>{packaged === "busy" ? "Searching…" : packaged === "failed" ? "Try again" : isBarcode(q) ? "Look up barcode" : "Packaged foods"}</GhostButton>
                      <GhostButton onClick={() => setMaking("new")} style={{ height: 44, flex: 1 }}>New food</GhostButton>
                    </div>
                    <p aria-live="polite" style={{ ...labelStyle, margin: "8px 0 0" }}>{packaged === "failed" ? "Couldn't reach Open Food Facts" : Array.isArray(packaged) ? "Nothing on Open Food Facts" : "Packaged foods sends your search to Open Food Facts"}</p>
                  </div>
                )}
              </>
            )}
          </div>
          {Object.keys(added).length > 0 && <div style={{ flexShrink: 0, padding: "12px 24px max(24px, env(safe-area-inset-bottom))" }}><PrimaryButton onClick={close}>Done</PrimaryButton></div>}
        </div>
      </div>
      {asking && over(Z_INDEX.picker, (
        <AmountSheet key={asking.id} food={asking} from={usualAmount(asking)} action="Add" onClose={() => setAsking(null)} onEdit={isOwn(asking) ? () => setMaking(asking) : undefined}
          onSave={(amount) => { if (added[asking.id]) s.removeFood(added[asking.id]); put(asking, amount); setAsking(null); }} />
      ))}
      {s.foodPhoto != null && over(Z_INDEX.picker, <FromPhoto meal={meal} day={day} foods={foods} ready={ready || failed} who={who} setWho={setWho} choose={choose} close={() => photo(null)} />)}
      {making && <OwnFood of={making === "new" ? undefined : making} name={isBarcode(q) ? "" : text} onClose={(food) => { setMaking(null); if (food !== undefined) setAsking(food); }} />}
    </>
  );
}

export const nameOf = (meal: MealId) => MEALS.find(([id]) => id === meal)![1];
export const said = (v: number, lead: "kcal" | "protein") => `${Math.round(v).toLocaleString()} ${lead === "kcal" ? "kcal" : "g protein"}`;
const Label = ({ children }: { children: ReactNode }) => <div style={{ ...labelStyle, padding: "12px 0 2px" }}>{children}</div>;

/** A food you can add in one tap, or open to say how much. */
function FoodRow({ name, sub, on, onAdd, onOpen }: { name: string; sub: string; on: boolean; onAdd: () => void; onOpen?: () => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <button type="button" className="pk-press" onClick={onOpen ?? onAdd} style={{ ...plain, flex: 1, minWidth: 0, display: "flex", alignItems: "center", minHeight: 56 }}><RowText title={name} sub={sub} /></button>
      <button type="button" className="pk-press" aria-label={`${on ? "Take off" : "Add"} ${name}`} aria-pressed={on} onClick={onAdd} style={{ ...plain, flexShrink: 0, display: "grid", placeItems: "center", width: 44, height: 44, marginRight: -6 }}>
        <span style={{ display: "grid", placeItems: "center", width: 32, height: 32, borderRadius: 16, background: on ? C.accent : C.fill, color: on ? C.onAction : C.ink }}><Icon name={on ? "check" : "plus"} size={18} stroke={on ? 2.2 : 1.6} /></span>
      </button>
    </div>
  );
}

// ── From a photo ─────────────────────────────────────────────────────────────
/** What a model sees in a photo, to look over before any of it is logged. */
function FromPhoto({ meal, day, foods, ready, who, setWho, choose, close }: {
  meal: MealId; day: string; foods: Food[]; ready: boolean; who: Who | null | undefined; setWho: (who: Who | null) => void; choose: () => void; close: () => void;
}) {
  const s = usePeak(), { settings } = s.data;
  const onWolu = !!who && settings.coachAsks;
  const [seen, setSeen] = useState<Seen[] | null>(null), [why, setWhy] = useState("");
  const [tries, setTries] = useState(0);
  const url = s.foodPhoto!;

  useEffect(() => {
    if (!url || !onWolu || !ready) return;
    let on = true; // an answer to a photo that's gone is dropped
    setSeen(null); setWhy("");
    const picked = settings.coachModel, model = picked ?? MODEL;
    void (async () => {
      if (!model.images) return setWhy(`${model.name} can't see pictures. Pick another model in Settings.`);
      const small = await shrink(url).catch(() => null);
      if (!small) return on && setWhy("That picture can't be opened.");
      try {
        const got = readPhoto(await s.wolu!.ask(model, !picked, askAbout(small), () => {}), foods);
        if (!on) return;
        if (got?.length) setSeen(got); else setWhy(got ? "No food found in this photo." : "It couldn't read this photo. Try again, or pick another model in Settings.");
      } catch (e) {
        const trouble = (e ?? {}) as Partial<Trouble>;
        if (!on) return;
        if (trouble.status === 401) setWho(null);
        setWhy(whyNot(trouble));
      }
    })();
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- asked once for each photo, not again when the log changes
  }, [url, onWolu, ready, tries]);

  const another = <GhostButton onClick={choose} style={{ flex: 1, height: 48 }}>{url ? "Another photo" : "Choose a photo"}</GhostButton>;
  return (
    <Sheet title={seen ? "Estimate" : "From a photo"} onClose={close}>
      {url && <img src={url} alt="Your photo" style={{ display: "block", width: "100%", height: 200, objectFit: "cover", borderRadius: radius.lg, background: C.field }} />}
      {who !== undefined && !onWolu && <>
        {why && <p role="alert" style={{ ...proseStyle, margin: "16px 0 0" }}>{why}</p>}
        <Offer who={who} lead="To read photos." onYes={(w) => { setWho(w); s.setSettings({ coachAsks: true }); }} />
      </>}
      {onWolu && !seen && (
        <>
          {url && !why && <p role="status" aria-label="Looking at your photo" className="pk-dots" style={{ display: "flex", justifyContent: "center", gap: 5, margin: "24px 0 20px", color: C.inkDust }}><i /><i /><i /></p>}
          {why && <p role="alert" style={{ ...proseStyle, margin: "16px 0" }}>{why}</p>}
          {(!url || why) && <div style={{ display: "flex", gap: 8 }}>{url && <GhostButton onClick={() => setTries(tries + 1)} style={{ flex: 1, height: 48 }}>Try again</GhostButton>}{another}</div>}
          {!why && <p style={{ ...labelStyle, margin: "10px 0 0" }}>Goes through Wolu to {goesTo(settings.coachModel)}</p>}
        </>
      )}
      {seen && (
        <>
          <div style={{ height: 8 }} />
          <Estimate seen={seen} meal={meal} day={day} onChange={setSeen} onAdd={() => { close(); s.set({ foodAdd: null }); }} />
          <div style={{ display: "flex", marginTop: 8 }}>{another}</div>
        </>
      )}
    </Sheet>
  );
}

/** Foods a model saw, to correct and then add: here, and in the coach's chat. */
export function Estimate({ seen, meal, day, onChange, onAdd }: { seen: Seen[]; meal: MealId; day: string; onChange: (seen: Seen[]) => void; onAdd: (ids: string[]) => void }) {
  const s = usePeak(), lead = s.data.foodPlan.track === "protein" ? "protein" : "kcal";
  const [asking, setAsking] = useState<{ x: Seen; screen: Element } | null>(null); // how much of it
  const box = useRef<HTMLDivElement>(null), had = seen.filter((x) => !x.off);
  const change = (x: Seen, to: Partial<Seen>) => onChange(seen.map((y) => (y === x ? { ...x, ...to } : y)));
  return (
    <div ref={box}>
      {seen.map((x) => (
        <FoodRow key={x.food.id} name={x.food.name} sub={`${amountText(x.amount)} · ${said(macrosIn(x.food.per100, x.amount.g)[lead], lead)}`} on={!x.off}
          onAdd={() => change(x, { off: !x.off })} onOpen={() => setAsking({ x, screen: box.current!.closest(".screen")! })} />
      ))}
      <Figs of={totals(had.map((x) => macrosIn(x.food.per100, x.amount.g)))} style={{ margin: "18px 0 24px" }} />
      <PrimaryButton disabled={!had.length} onClick={() => onAdd(s.addFood(had.map(({ food, amount }) => eat(food, amount, day, meal)), { keep: had.map((x) => x.food).filter(isOwn), undo: `${nameOf(meal)} added` }))}>Add</PrimaryButton>
      {asking && createPortal(over(Z_INDEX.picker, (
        <AmountSheet food={asking.x.food} from={asking.x.amount} action="Save" onClose={() => setAsking(null)} onSave={(amount) => { change(asking.x, { amount, off: false }); setAsking(null); }} />
      )), asking.screen)}
    </div>
  );
}

// ── How much ─────────────────────────────────────────────────────────────────
/** An entry already logged, from its row. */
export function EditFood() {
  const s = usePeak();
  const e = s.foodEdit && s.data.foodLog.find((x) => x.id === s.foodEdit);
  return e ? <Edit key={e.id} e={e} /> : null;
}
function Edit({ e }: { e: FoodEntry }) {
  const s = usePeak(), { foods } = useFoods();
  const [meal, setMeal] = useState(e.meal), [editing, setEditing] = useState(false);
  const food = foods.find((f) => f.id === e.foodId);
  const close = () => s.set({ foodEdit: null });
  // What it says was in it is what's kept, until the food itself is corrected from here.
  const then = { ...foodFrom(e), portions: food?.portions ?? foodFrom(e).portions, unweighed: food?.unweighed, brand: food?.brand };
  const [fixed, setFixed] = useState<Food | null>(null), of = fixed ?? then;
  return (
    <>
      {over(Z_INDEX.page, (
        <AmountSheet food={of} from={e} action="Save" onClose={close} meal={meal} onMeal={setMeal} onEdit={food && isOwn(food) ? () => setEditing(true) : undefined}
          onSave={(a) => { s.updateFood(e.id, eat(of, a, e.day, meal)); close(); }} onRemove={() => { s.removeFood(e.id, true); close(); }} />
      ))}
      {editing && <OwnFood of={food} onClose={(f) => { setEditing(false); if (f) setFixed(f); else if (f === null) close(); }} />}
    </>
  );
}

const OZ: Food["portions"][number] = ["1 oz", 28.35];
function AmountSheet({ food, from, action, meal, onMeal, onSave, onRemove, onEdit, onClose }: {
  food: Food; from: Amount; action: string; meal?: MealId; onMeal?: (m: MealId) => void; onSave: (a: Amount) => void; onRemove?: () => void; onEdit?: () => void; onClose: () => void;
}) {
  const units = [...food.portions];
  if (from.portion && !units.some(([label]) => label === from.portion![1])) units.unshift([from.portion[1], from.g / from.portion[0]]);
  if (!food.unweighed && !units.some(([label]) => label === OZ[0])) units.push(OZ);
  const [unit, setUnit] = useState(() => units.find(([label]) => label === from.portion?.[1]) ?? null);
  const [typed, setTyped] = useState(() => String(Math.round((from.portion?.[0] ?? from.g) * 100) / 100));
  const n = numOf(typed), amount = amountOf(n, unit), has = macrosIn(food.per100, amount.g);
  const ready = n > 0 && amount.g < 10_000;
  const pick = (to: typeof unit) => { setTyped(to ? "1" : String(Math.round(amount.g) || 100)); setUnit(to); };
  const name = (label: string) => (/^1 /.test(label) ? label.slice(2) : `× ${label}`);
  return (
    <Sheet title={food.name} onClose={onClose}>
      {food.brand && <div style={{ ...labelStyle, margin: "-14px 0 14px" }}>{food.brand}</div>}
      <form onSubmit={(e) => { e.preventDefault(); if (ready) onSave(amount); }}>
        <div style={{ display: "flex", gap: 8 }}>
          <input className="pk-cell" inputMode="decimal" enterKeyHint="done" aria-label="How much" value={typed} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setTyped(e.target.value)} style={{ ...inputStyle, ...nums, width: 96, flexShrink: 0, height: 48, textAlign: "center", fontSize: 20, fontWeight: 600 }} />
          <Menu label="Unit" width={264} style={{ ...menuButton, flex: 1, minWidth: 0, height: 48, justifyContent: "space-between" }} trigger={<><span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{unit ? name(unit[0]) : "g"}</span><Icon name="down" size={18} /></>}>
            {units.map((u) => <MenuItem key={u[0]} checked={unit?.[0] === u[0]} onClick={() => pick(u)}>{name(u[0])}</MenuItem>)}
            {!food.unweighed && <MenuItem checked={!unit} onClick={() => pick(null)}>g</MenuItem>}
          </Menu>
        </div>
        <Figs of={has} style={{ margin: "22px 0 24px" }} />
        {meal && onMeal && (
          <Menu label="Meal" width={264} style={{ ...menuButton, width: "100%", height: 48, justifyContent: "space-between", marginBottom: 12 }} trigger={<>{nameOf(meal)}<Icon name="down" size={18} /></>}>
            {MEALS.map(([id, label]) => <MenuItem key={id} checked={id === meal} onClick={() => onMeal(id)}>{label}</MenuItem>)}
          </Menu>
        )}
        <PrimaryButton disabled={!ready}>{action}</PrimaryButton>
      </form>
      {(onRemove || onEdit) && (
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
          {onEdit && <GhostButton onClick={onEdit} style={{ flex: 1, height: 48 }}>Edit food</GhostButton>}
          {onRemove && <GhostButton onClick={onRemove} style={{ flex: 1, height: 48, color: C.error }}>Remove</GhostButton>}
        </div>
      )}
    </Sheet>
  );
}
export const Figs = ({ of, style }: { of: Macros; style: CSSProperties }) => (
  <div aria-live="polite" style={{ ...nums, display: "flex", alignItems: "flex-end", justifyContent: "space-between", ...style }}>
    <Fig value={of.kcal} unit="kcal" size={34} />
    {MACROS.map(([id, label]) => <Fig key={id} value={of[id]} unit={label} g />)}
  </div>
);
const Fig = ({ value, unit, g, size = 20 }: { value: number; unit: string; g?: boolean; size?: number }) => (
  <span style={{ display: "grid", gap: 6 }}>
    <span style={heroNum(size)}>{(value < 10 && g ? Math.round(value * 10) / 10 : Math.round(value)).toLocaleString()}{g && <span style={{ ...labelStyle, fontWeight: 430, letterSpacing: 0 }}> g</span>}</span>
    <span style={labelStyle}>{unit}</span>
  </span>
);

// ── A food of your own ───────────────────────────────────────────────────────
const LABEL: [NutrientId, string, string][] = [["kcal", "Calories", "kcal"], ["protein", "Protein", "g"], ["carbs", "Carbs", "g"], ["fat", "Fat", "g"], ["fiber", "Fiber", "g"]];
/** What the label on the packet says for one serving. Closes with the food, null when it was deleted, or nothing when it was left. */
function OwnFood({ of, name: first = "", onClose }: { of?: Food; name?: string; onClose: (food?: Food | null) => void }) {
  const s = usePeak();
  const serving = of?.portions[0]?.[1] ?? 100;
  const [name, setName] = useState(of?.name ?? first);
  const [grams, setGrams] = useState(of && !of.unweighed ? String(serving) : "");
  const [cells, setCells] = useState<Partial<Record<NutrientId, string>>>(() => (of ? Object.fromEntries(LABEL.flatMap(([id]) => (of.per100[id] == null ? [] : [[id, String(Math.round(of.per100[id]! * serving) / 100)]]))) : {}));
  const v = (id: NutrientId) => numOf(cells[id] ?? "");
  const worked = MACROS.reduce((n, [id, , per]) => n + v(id) * per, 0);
  const g = numOf(grams), tooMuch = g > 0 && v("protein") + v("carbs") + v("fat") > g * 1.05;
  const ready = !!name.trim() && !tooMuch && (worked > 0 || v("kcal") > 0);
  const save = () => {
    const size = g > 0 ? g : 100, per = 100 / size;
    const per100: Nutrients = { ...(of?.per100), kcal: (v("kcal") || worked) * per, protein: v("protein") * per, carbs: v("carbs") * per, fat: v("fat") * per };
    if (cells.fiber?.trim()) per100.fiber = v("fiber") * per; else delete per100.fiber;
    const food: Food = { id: of?.id ?? uid("own"), name: name.trim(), ...(of?.brand ? { brand: of.brand } : {}), per100, portions: [[of?.portions[0]?.[0] ?? "1 serving", size]], ...(g > 0 ? {} : { unweighed: true }) };
    s.saveOwnFood(food);
    onClose(food);
  };
  const field = (label: string, unit: string, value: string, set: (x: string) => void, placeholder = "–") => (
    <label key={label} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 48, fontSize: 16, fontWeight: 560, color: C.ink }}>
      <span style={{ flex: 1 }}>{label}</span>
      <input className="pk-cell" inputMode="decimal" value={value} placeholder={placeholder} onFocus={(e) => e.currentTarget.select()} onChange={(e) => set(e.target.value)} style={{ ...inputStyle, ...nums, width: 84, height: 40, padding: "0 10px", textAlign: "center" }} />
      <span style={{ width: 32, fontSize: 15, fontWeight: 430, color: C.inkDust }}>{unit}</span>
    </label>
  );
  return (
    <Page z={Z_INDEX.exerciseForm} cancel onBack={() => onClose()} title={of ? "Edit food" : "New food"} foot={<PrimaryButton disabled={!ready} onClick={save}>Save</PrimaryButton>}>
      <input className="pk-cell" value={name} placeholder="Name" aria-label="Name" maxLength={80} autoComplete="off" onChange={(e) => setName(e.target.value)} style={{ ...inputStyle, margin: "12px 0 14px" }} />
      {field("Serving size", "g", grams, setGrams)}
      <div style={{ ...labelStyle, margin: "18px 0 4px" }}>In one serving</div>
      {LABEL.map(([id, label, unit]) => field(label, unit, cells[id] ?? "", (x) => setCells({ ...cells, [id]: x }), id === "kcal" && worked ? String(Math.round(worked)) : undefined))}
      {tooMuch && <p role="alert" style={{ ...proseStyle, marginTop: 8 }}>That's more than the serving weighs</p>}
      {of && s.data.foods.some((f) => f.id === of.id) && <GhostButton onClick={() => { s.removeOwnFood(of.id); onClose(null); }} style={{ marginTop: 28, color: C.error }}>Delete food</GhostButton>}
    </Page>
  );
}
