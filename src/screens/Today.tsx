// Peak — TODAY tab: the week, then two tiles, Train and Food. The one that's on decides what the week's days
// show and what's under them.

import { useMemo, useState, type ReactNode } from "react";
import { usePeak } from "../store";
import { C, radius } from "../theme";
import { nums } from "../components/ui";
import { Figure, MealArt } from "../components/Art";
import { MACRO_COLOR } from "../viz/MacroRing";
import { leadOf, todayNumbers, trainWeek } from "../engine/today";
import { localDayKey } from "../utils/date";
import { Food, FoodWeek } from "./Food";
import { Train, TrainWeek } from "./Train";
import { screenStyle } from "./layoutPresets";

export function Today() {
  const s = usePeak();
  const week = trainWeek(s.data, new Date());
  const [picked, setPicked] = useState<number | null>(null); // null = today, so it moves on at midnight
  const day = week.days[picked ?? week.todayIndex];
  const food = s.todayOn === "food";
  return (
    <div style={screenStyle(s.liveBar)}>
      <h1 style={{ position: "absolute", width: 1, height: 1, margin: 0, overflow: "hidden", clipPath: "inset(50%)" }}>Today</h1>
      <div style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(7, 1fr)", padding: "0 14px" }}>
        {food ? <FoodWeek /> : <TrainWeek days={week.days} on={day} onPick={setPicked} />}
      </div>
      <Tiles />
      <div style={{ padding: "10px 12px 0" }}>{food ? <Food /> : <Train day={day} hasPlan={week.hasPlan} />}</div>
    </div>
  );
}

const DOTS = 7; // more sessions than this are a bar

/** The two halves of the day, both always in sight: how the week's training stands, and today's food. */
function Tiles() {
  const s = usePeak(), { data } = s, today = localDayKey();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `today` stands in for now
  const { done, of, eaten, share } = useMemo(() => todayNumbers(data, new Date()), [data, today]);
  const bar = (part: number, color: string) => <span style={{ display: "block", height: 6, borderRadius: 3, background: C.overlay2 }}><span style={{ display: "block", width: `${part * 100}%`, height: 6, borderRadius: 3, background: color }} /></span>;
  const tile = (id: "train" | "food", name: string, art: ReactNode, sub: string, mark: ReactNode) => {
    const on = s.todayOn === id;
    return (
      <button type="button" className="pk-press" aria-pressed={on} onClick={() => s.set({ todayOn: id, foodDay: null })}
        style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8, height: 84, padding: "0 12px 0 8px", border: "none", borderRadius: radius.card, textAlign: "left", color: C.ink, background: on ? C.overlay : C.panel, boxShadow: on ? `inset 0 0 0 2px ${C.ink}` : undefined, cursor: "pointer" }}>
        <span aria-hidden style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 64, height: 68, opacity: on ? 1 : 0.75 }}>{art}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 16, lineHeight: "20px", fontWeight: 600 }}>{name}</span>
          <span style={{ ...nums, display: "block", fontSize: 13, lineHeight: "18px", color: C.inkDust, whiteSpace: "nowrap" }}>{sub}</span>
          {mark && <span aria-hidden style={{ display: "block", marginTop: 6 }}>{mark}</span>}
        </span>
      </button>
    );
  };
  return (
    <div role="group" aria-label="Train or Food" style={{ display: "flex", gap: 8, padding: "12px 12px 0" }}>
      {tile("train", "Train", <Figure of={{ type: "Gym", exercises: ["barbell-back-squat"] }} small style={{ width: 64, height: 66 }} />, of ? `${done} of ${of}` : `${done} this week`,
        !of ? null : of > DOTS ? bar(done / of, C.accent) : <span style={{ display: "flex", gap: 4 }}>{Array.from({ length: of }, (_, i) => <span key={i} style={{ flex: "0 1 8px", aspectRatio: 1, borderRadius: 4, background: i < done ? C.accent : C.overlay2 }} />)}</span>)}
      {tile("food", "Food", <MealArt meal="breakfast" on size={58} />, leadOf(data) === "protein" ? `${Math.round(eaten)} g protein` : `${Math.round(eaten).toLocaleString()} kcal`,
        data.foodPlan.track === "none" ? null : bar(share, MACRO_COLOR.carbs))}
    </div>
  );
}
