// Peak — everything you've logged, added up: a bar for each week, a calendar, and the sets each muscle got.

import { useMemo, useState } from "react";
import { usePeak } from "../store";
import { C, radius } from "../theme";
import { Chip, Row, Section, heroNum, labelStyle, nums, panelStyle, unitStyle } from "./ui";
import { Icon } from "./Icon";
import { Menu, MenuItem, menuButton } from "./Menu";
import { Page } from "./Page";
import { LinkRow, plain } from "./list";
import { BodyLoad, loadColor } from "./feed/visuals";
import { count, figMin, fmtShort, joinFig, type Figure } from "./feed/format";
import { BarChart } from "../viz/Trend";
import { mondayIndex } from "../engine";
import { keyToDate, sessionMinutes } from "../engine/feed";
import { muscleSets, periods, type Period } from "../engine/history";
import { distanceUnit, kgToDisplay, kmToDisplay, weightUnit } from "../units";
import { localDayKey } from "../utils/date";
import { Z_INDEX } from "../constants/ui";
import type { Session, UnitSystem } from "../types";

const monthOf = (d: Date) => d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
const arrow = { ...plain, display: "grid", placeItems: "center", width: 36, height: 36, borderRadius: radius.md, background: C.fill } as const;

export function History() {
  const s = usePeak();
  if (!s.historyOpen) return null;
  return (
    <Page z={Z_INDEX.page} back="You" onBack={() => s.set({ historyOpen: false })} title="Your training">
      <Totals />
      <Calendar />
      <Muscles />
    </Page>
  );
}

/** At the top of your workouts: this week beside the ones before it, and the way to the rest. */
export function ThisWeek() {
  const s = usePeak();
  const { sessions } = s.data;
  const day = localDayKey();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `day` stands in for now
  const weeks = useMemo(() => periods(sessions, "week", new Date()).slice(-8), [sessions, day]);
  if (!sessions.length) return null;
  const last = weeks.length - 1;
  const lead = weeks[last].sessions ? weeks[last] : weeks[last - 1] ?? weeks[last]; // on a Monday, last week still says more
  const most = Math.max(...weeks.map((w) => w.minutes), 1);
  return (
    <button type="button" onClick={() => s.set({ historyOpen: true })} style={{ ...plain, ...panelStyle, display: "flex", alignItems: "flex-end", gap: 24, width: "calc(100% + 48px)", marginTop: 8 }}>
      <span style={{ flexShrink: 0 }}>
        <span style={{ ...heroNum(34), display: "block" }}>{joinFig(figMin(lead.minutes))}</span>
        <span style={{ ...nums, display: "block", marginTop: 6, fontSize: 15, lineHeight: "20px", color: C.inkDust }}>{lead === weeks[last] ? "this week" : "last week"}, {count(lead.sessions, "workout")}</span>
      </span>
      <span aria-hidden style={{ flex: 1, display: "flex", alignItems: "flex-end", justifyContent: "flex-end", gap: 5, height: 60 }}>
        {weeks.map((w, i) => <span key={w.start} style={{ flex: 1, maxWidth: 18, height: `${Math.max(5, (w.minutes / most) * 100)}%`, borderRadius: 3, background: i === last ? C.accent : C.easy }} />)}
      </span>
      <span style={{ alignSelf: "center", marginRight: -8, color: C.ghost }}><Icon name="right" size={20} /></span>
    </button>
  );
}

// ── Week by week ─────────────────────────────────────────────────────────────
type Metric = { name: string; of: (p: Period) => number; fig: (v: number) => Figure; tick?: (v: number) => string };
const metricsIn = (sys: UnitSystem): Metric[] => {
  const whole = (unit: string) => (v: number): Figure => ({ value: Math.round(v).toLocaleString(), unit });
  return [
    { name: "Time", of: (p) => p.minutes / 60, fig: (h) => figMin(h * 60), tick: (h) => `${h}\u00a0h` },
    { name: "Volume", of: (p) => kgToDisplay(p.volumeKg, sys, 0), fig: whole(weightUnit(sys)) },
    { name: "Sets", of: (p) => p.sets, fig: whole("sets") },
    { name: "Distance", of: (p) => kmToDisplay(p.km, sys, 1), fig: (v) => ({ value: v.toFixed(1), unit: distanceUnit(sys) }) },
  ];
};
const SPANS = [{ name: "3 months", by: "week", n: 13 }, { name: "1 year", by: "month", n: 12 }, { name: "All time", by: "month", n: Infinity }] as const;

function Totals() {
  const s = usePeak();
  const { sessions, unitSystem: sys } = s.data;
  const [picked, setPicked] = useState(0);
  const [span, setSpan] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const weeks = useMemo(() => periods(sessions, "week", new Date()), [sessions]);
  const months = useMemo(() => periods(sessions, "month", new Date()), [sessions]);

  const { by, n } = SPANS[span];
  const shown = (by === "week" ? weeks : months).slice(-n);
  const metrics = metricsIn(sys).filter((m) => weeks.some((w) => m.of(w) > 0));
  const m = metrics[Math.min(picked, metrics.length - 1)];
  if (!m) return null;
  const last = shown.length - 1;
  const i = at ?? last;
  const nameOf = (k: number) => {
    if (k === last) return `This ${by} so far`;
    const d = keyToDate(shown[k].start);
    return by === "week" ? `Week of ${fmtShort(d)}` : monthOf(d);
  };
  const said = (k: number) => `${nameOf(k)}, ${count(shown[k].sessions, "workout")}`;
  const fig = m.fig(m.of(shown[i]));
  // The one that isn't over yet would drag the average down.
  const whole = shown.slice(shown.findIndex((p) => p.sessions), -1);
  const usual = whole.length > 1 ? m.fig(whole.reduce((sum, p) => sum + m.of(p), 0) / whole.length) : null;
  const end = (k: number) => { const d = keyToDate(shown[k].start); return by === "week" ? fmtShort(d) : d.toLocaleDateString(undefined, { month: "short", ...(n > 12 ? { year: "numeric" } : {}) }); };

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 16 }}>
        {metrics.map((x, k) => <Chip key={x.name} active={x === m} onClick={() => setPicked(k)}>{x.name}</Chip>)}
      </div>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginTop: 20 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={heroNum(44)}>{fig.value}</span>{fig.unit && <span style={{ ...unitStyle, fontSize: 20 }}>{fig.unit}</span>}
        </div>
        {weeks.length > SPANS[0].n && (
          <Menu label="How far back" width={176} style={menuButton} trigger={<>{SPANS[span].name}<Icon name="down" size={18} /></>}>
            {SPANS.map((x, k) => <MenuItem key={x.name} checked={k === span} disabled={x.n > 12 && x.by === "month" && months.length <= 12} onClick={() => { setAt(null); setSpan(k); }}>{x.name}</MenuItem>)}
          </Menu>
        )}
      </div>
      <div style={{ ...nums, marginTop: 6, fontSize: 15, lineHeight: "22px", color: C.inkDust }}>
        {said(i)}
        {usual && <div>Your average is {joinFig(usual)}</div>}
      </div>
      <div style={{ marginTop: 16 }}>
        <BarChart values={shown.map(m.of)} tick={m.tick ?? ((v) => v.toLocaleString())} from={end(0)} to={`This ${by}`} at={at} onAt={setAt} said={(k) => `${said(k)}, ${joinFig(m.fig(m.of(shown[k])))}`} label={`${m.name} by ${by}`} />
      </div>
    </>
  );
}

// ── Day by day ───────────────────────────────────────────────────────────────
const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

function Calendar() {
  const s = usePeak();
  const { sessions } = s.data;
  const [back, setBack] = useState(0);                       // months before this one
  const [picked, setPicked] = useState<string | null>(null); // a day with more than one workout
  const byDay = useMemo(() => {
    const days = new Map<string, Session[]>();
    for (const x of sessions) days.set(x.localDay, [x, ...(days.get(x.localDay) ?? [])]);
    return days;
  }, [sessions]);

  const now = new Date(), today = localDayKey(now);
  const month = (k: number) => new Date(now.getFullYear(), now.getMonth() - k, 1);
  const start = keyToDate(sessions[sessions.length - 1]?.localDay ?? today);
  const oldest = (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth();
  const first = month(back);
  const days = Array.from({ length: new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate() }, (_, i) => localDayKey(new Date(first.getFullYear(), first.getMonth(), i + 1)));
  const total = days.reduce((n, d) => n + (byDay.get(d)?.length ?? 0), 0);
  const show = (k: number) => { setPicked(null); setBack(k); };
  const open = (id: string) => s.set({ sessionDetailId: id });

  return (
    <Section name="Calendar" aside={count(total, "workout")}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <Menu label="Month" align="left" width={220} style={menuButton} trigger={<>{monthOf(first)}<Icon name="down" size={18} /></>}>
          {Array.from({ length: oldest + 1 }, (_, k) => <MenuItem key={k} checked={k === back} onClick={() => show(k)}>{monthOf(month(k))}</MenuItem>)}
        </Menu>
        <span style={{ flex: 1 }} />
        {([["back", "Month before", back + 1, oldest], ["right", "Month after", back - 1, oldest]] as const).map(([icon, label, k, end]) => {
          const off = k < 0 || k > end;
          return <button key={icon} type="button" className="pk-press" aria-label={label} disabled={off} onClick={() => show(k)} style={{ ...arrow, color: off ? C.ghost : C.ink, cursor: off ? "default" : "pointer" }}><Icon name={icon} size={20} /></button>;
        })}
      </div>
      <div style={{ ...nums, display: "grid", gridTemplateColumns: "repeat(7, 1fr)", justifyItems: "center", margin: "0 -7px", fontSize: 15 }}>
        {LETTERS.map((l, i) => <span key={i} aria-hidden style={{ ...labelStyle, height: 26 }}>{l}</span>)}
        {days.map((d, i) => {
          const done = byDay.get(d);
          const style = {
            display: "grid", placeItems: "center", width: 36, height: 36, margin: "4px 0", borderRadius: 18, boxSizing: "border-box", fontWeight: done || d === today ? 600 : 430,
            border: d === picked ? `2px solid ${C.ink}` : d === today && !done ? `1.5px solid ${C.inkWorn}` : "none",
            background: done ? C.accent : "none", color: done ? C.onAction : d > today ? C.inkWorn : C.ink, ...(i ? {} : { gridColumnStart: mondayIndex(first) + 1 }),
          } as const;
          if (!done) return <span key={d} style={style}>{i + 1}</span>;
          const what = done.length === 1 ? done[0].title : count(done.length, "workout");
          return (
            <button key={d} type="button" className="pk-press" aria-label={`${fmtShort(keyToDate(d))}, ${what}`} aria-expanded={done.length > 1 ? d === picked : undefined}
              onClick={() => { if (done.length === 1) open(done[0].id); else setPicked(d === picked ? null : d); }} style={{ ...style, padding: 0, cursor: "pointer" }}>{i + 1}</button>
          );
        })}
      </div>
      {picked && (
        <div style={{ marginTop: 8 }}>
          {byDay.get(picked)?.map((x) => <LinkRow key={x.id} value={sessionMinutes(x) > 0 ? joinFig(figMin(sessionMinutes(x))) : undefined} onClick={() => open(x.id)}>{x.title}</LinkRow>)}
        </div>
      )}
    </Section>
  );
}

// ── Muscle by muscle ─────────────────────────────────────────────────────────
const LATELY: [string, number][] = [["Last 7 days", 1], ["Last 4 weeks", 4], ["Last 3 months", 13]];
const setsText = (n: number) => (n < 10 ? Math.round(n * 2) / 2 : Math.round(n)).toLocaleString();

function Muscles() {
  const { sessions } = usePeak().data;
  const [pick, setPick] = useState(1);
  const [name, weeks] = LATELY[pick];
  const now = new Date();
  const since = localDayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7 * weeks + 1));
  const got = useMemo(() => muscleSets(sessions, since), [sessions, since]);
  // A log younger than the span is averaged over the weeks it has.
  const age = Math.ceil((now.getTime() - keyToDate(sessions[sessions.length - 1]?.localDay ?? since).getTime()) / (7 * 86_400_000));
  const over = Math.max(1, Math.min(weeks, age));
  return (
    <Section name="Sets a week for each muscle">
      <Menu label="Which weeks" align="left" width={200} style={menuButton} trigger={<>{name}<Icon name="down" size={18} /></>}>
        {LATELY.map(([x], i) => <MenuItem key={x} checked={i === pick} onClick={() => setPick(i)}>{x}</MenuItem>)}
      </Menu>
      {got.length === 0 ? <p style={{ margin: "16px 0 0", fontSize: 15, lineHeight: "22px", color: C.inkDust }}>No sets logged in this time.</p> : (
        <>
          <div style={{ display: "flex", justifyContent: "center", margin: "20px 0 16px" }}><BodyLoad muscles={got} w={112} edge={C.ground} /></div>
          {got.map((m) => (
            <Row key={m.group} style={{ minHeight: 28 }}>
              <span style={{ width: 92, flexShrink: 0, color: C.inkDust }}>{m.label[0] + m.label.slice(1).toLowerCase()}</span>
              <span style={{ flex: 1, display: "flex" }}><span style={{ width: `${Math.max(2, (m.sets / got[0].sets) * 100)}%`, height: 6, borderRadius: 3, background: loadColor(m.sets / got[0].sets) }} /></span>
              <span style={{ ...nums, width: 34, textAlign: "right" }}>{setsText(m.sets / over)}</span>
            </Row>
          ))}
          <p style={{ ...labelStyle, margin: "10px 0 0" }}>A set counts once for the muscles it's for and half for the ones that help. Warm-ups don't count.</p>
        </>
      )}
    </Section>
  );
}
