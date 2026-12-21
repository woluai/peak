// New-direction mocks: the "chalk, graphite and one accent" proposal from
// reports/Workout app design direction.md, drawn twice (cobalt, brass) so the accent
// can be judged on the same screens. Tokens live here until a direction is picked;
// nothing in this file uses the lime theme. Text is Archivo (OFL, loaded in mocks.html),
// hero numerals use its condensed width.
// Invented values: per-muscle scores, the dip/pull-up set history, rest times, the 18:32 clock.
import { useState, type CSSProperties, type ReactNode } from "react";
import { FRONT, BACK } from "../../data/bodyGeometry";
import type { MockScreen } from "../kit";
import { Figure3D, type Side } from "../../viz/fit/Figure3D";

type Palette = { accent: string; caution: string; ramp: string[] };

// Shared neutrals (OKLCH-derived, warm graphite ground, chalk ink). Contrast on ground:
// ink 16.1, ink2 7.7, ink3 4.7 (do not dim further), ghost is for non-text only.
const T = {
  ground: "#110f0d",
  raised: "#191714",
  overlay: "#211f1c",
  ink: "#eeebe5",
  ink2: "#a8a49e",
  ink3: "#807d77",
  ghost: "#45423e",
  positive: "#6fb880",
  fill: "rgba(238,235,229,0.05)",
  hair: "rgba(238,235,229,0.08)",
};
const COBALT: Palette = { accent: "#5eaceb", caution: "#de8f57", ramp: ["#21303c", "#2a4b66", "#326893", "#4086bd", "#5eaceb", "#a5d7ff"] };
// Brass sits close to the cobalt set's caution orange, so caution moves to clay red here.
const BRASS: Palette = { accent: "#d6a95b", caution: "#df6a55", ramp: ["#362c1c", "#564527", "#785f32", "#a38043", "#d6a95b", "#f0d3a3"] };

const font = "'Archivo', -apple-system, system-ui, sans-serif";
const nums: CSSProperties = { fontVariantNumeric: "tabular-nums lining-nums" };
const hero = (size: number): CSSProperties => ({ ...nums, fontSize: size, lineHeight: 1, fontWeight: 650, fontStretch: "72%", letterSpacing: "-0.01em", color: T.ink });
const unit: CSSProperties = { fontSize: 15, fontWeight: 500, color: T.ink2 };
const title: CSSProperties = { fontSize: 28, lineHeight: "34px", fontWeight: 650, letterSpacing: "-0.01em", margin: "6px 0 0", color: T.ink };
const prose: CSSProperties = { fontSize: 13, lineHeight: "20px", color: T.ink2, margin: "10px 0 0", maxWidth: "38ch" };
const between: CSSProperties = { display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 };
const label11: CSSProperties = { fontSize: 11, color: T.ink3 };

// Press feedback per the report: instant down to 0.97, 120 ms ease-out release. No other motion.
const css = `.dx-btn{transition:transform 120ms cubic-bezier(.23,1,.32,1)}.dx-btn:active{transform:scale(.97);transition:none}.dx-btn:focus-visible{outline:2px solid var(--dx-acc);outline-offset:2px}`;

// ── shared bits ──────────────────────────────────────────────────────────────
function Page({ p, tab, tabs = ["Today", "Plan", "Body", "Coach"], footer, children }: { p: Palette; tab?: string; tabs?: string[]; footer?: ReactNode; children: ReactNode }) {
  return (
    <div style={{ minHeight: 844, display: "flex", flexDirection: "column", background: T.ground, color: T.ink, fontFamily: font, ["--dx-acc" as string]: p.accent } as CSSProperties}>
      <style>{css}</style>
      <div style={{ flex: 1, padding: "54px 24px 40px" }}>{children}</div>
      {footer}
      {tab && <div style={{ position: "sticky", bottom: 0 }}><TabBar tabs={tabs} on={tab} /></div>}
    </div>
  );
}

// Tab bar: icon and word (chosen). One single-weight line set, 1.5 stroke on a 24 grid.
// "words" and "mark" stay only for the tab bar comparison in shell.tsx.
const ICON: Record<string, string> = {
  Today: "M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z",
  Plan: "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2ZM4 10h16M9 3v4M15 3v4",
  Body: "M12 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6.5 10.5h11M12 9v6M8.5 20.5 12 15l3.5 5.5",
  Coach: "M5 7h14M5 12h10M5 17h7",
  Stats: "M12 3.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6.5 10.5h11M12 9v6M8.5 20.5 12 15l3.5 5.5", // Body, renamed, in the game mocks
  Feed: "M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6ZM3.5 19c.4-3.2 2.6-5 5.5-5s5.1 1.8 5.5 5M16 5.5a2.7 2.7 0 0 1 0 5.2M17 14.2c2 .5 3.2 2.2 3.5 4.8", // only in the five-tab social option
};
type TabKind = "words" | "icons" | "mark";

function TabBar({ tabs, on, kind = "icons" }: { tabs: string[]; on: string; kind?: TabKind }) {
  return (
    <nav style={{ flexShrink: 0, display: "flex", padding: "12px 12px 28px", background: T.ground }}>
      {tabs.map((t) => {
        const c = t === on ? T.ink : T.ink3;
        return (
          <div key={t} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            {kind === "icons" && <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden><path d={ICON[t]} fill="none" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            <span style={{ fontSize: kind === "icons" ? 11 : 12, fontWeight: t === on ? 600 : 500, color: c }}>{t}</span>
            {kind === "mark" && <span style={{ width: 16, height: 2, borderRadius: 1, background: t === on ? T.ink : "transparent" }} />}
          </div>
        );
      })}
    </nav>
  );
}

function Btn({ children, onClick, quiet }: { children: ReactNode; onClick?: () => void; quiet?: boolean }) {
  return (
    <button
      className="dx-btn"
      onClick={onClick}
      style={{ height: quiet ? 32 : 40, padding: quiet ? "0 12px" : "0 18px", borderRadius: 6, border: "none", cursor: "default", font: `${quiet ? 500 : 600} ${quiet ? 13 : 14}px ${font}`, background: quiet ? T.fill : T.ink, color: quiet ? T.ink : T.ground }}
    >
      {children}
    </button>
  );
}

function Section({ name, aside, children, top = 40 }: { name: string; aside?: string; children: ReactNode; top?: number }) {
  return (
    <div style={{ marginTop: top }}>
      <div style={{ ...between, marginBottom: 14 }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{name}</span>
        {aside && <span style={{ ...nums, fontSize: 12, color: T.ink3 }}>{aside}</span>}
      </div>
      {children}
    </div>
  );
}

const Dot = ({ color }: { color: string }) => <span style={{ width: 6, height: 6, borderRadius: 3, background: color, display: "inline-block", flexShrink: 0 }} />;

// ── Today ────────────────────────────────────────────────────────────────────
const WEEK = [
  { d: "M", plan: 0, done: false }, { d: "T", plan: 40, done: true }, { d: "W", plan: 0, done: false }, { d: "T", plan: 40, done: true },
  { d: "F", plan: 0, done: false }, { d: "S", plan: 80, done: false, today: true }, { d: "S", plan: 0, done: false },
];

function WeekStrip({ p }: { p: Palette }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
      {WEEK.map((w, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <div style={{ height: 40, display: "flex", alignItems: "flex-end" }}>
            {w.plan ? (
              <div style={{ width: 20, height: (w.plan / 80) * 40, borderRadius: 3, boxSizing: "border-box", background: w.done ? T.ink : "transparent", border: w.done ? "none" : `1.5px solid ${w.today ? p.accent : T.ghost}` }} />
            ) : (
              <div style={{ width: 12, height: 2, borderRadius: 1, background: T.ghost }} />
            )}
          </div>
          <span style={{ fontSize: 11, fontWeight: w.today ? 600 : 400, color: w.today ? T.ink : T.ink3 }}>{w.d}</span>
        </div>
      ))}
    </div>
  );
}

function Pillars({ p }: { p: Palette }) {
  const rows = [
    ["Training", "2 of 3 sessions", T.positive, "on track"],
    ["Protein", "112 g avg, aim 125", p.caution, "a bit low"],
    ["Sleep", "6.9 h avg, aim 7.5", p.caution, "short"],
  ];
  return (
    <div style={{ marginTop: 20 }}>
      {rows.map(([k, v, c, s]) => (
        <div key={k} style={{ display: "flex", alignItems: "center", height: 36, fontSize: 13 }}>
          <span style={{ width: 76, color: T.ink2 }}>{k}</span>
          <span style={{ ...nums, flex: 1, color: T.ink }}>{v}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: T.ink2 }}><Dot color={c} />{s}</span>
        </div>
      ))}
    </div>
  );
}

const RUNGS = [
  { km: "12", sub: "done" }, { km: "16", sub: "≈ 1 h 35" }, { km: "21.1", sub: "≈ 2 h 05" }, { km: "25", sub: "≈ 2 h 30" }, { km: "42.2", sub: "Apr 11" },
];

function Ladder({ p }: { p: Palette }) {
  return (
    <div>
      <div style={{ position: "relative", height: 58, margin: "0 4px" }}>
        <div style={{ position: "absolute", top: 4, left: 0, right: 0, height: 2, background: T.ghost }} />
        {/* today's 13.2 km is 30% of the way from 12 to 16 */}
        <div style={{ position: "absolute", top: 4, left: 0, width: "7.5%", height: 2, background: T.ink }} />
        {RUNGS.map((r, i) => {
          const align = i === 0 ? "0%" : i === RUNGS.length - 1 ? "-100%" : "-50%";
          const dot = i === 0 ? { size: 10, bg: T.ink, border: "none" } : i === 1 ? { size: 12, bg: T.ground, border: `2px solid ${p.accent}` } : { size: 8, bg: T.ghost, border: "none" };
          return (
            <div key={r.km} style={{ position: "absolute", left: `${i * 25}%`, top: 0, transform: `translateX(${align})`, textAlign: i === 0 ? "left" : i === RUNGS.length - 1 ? "right" : "center" }}>
              <div style={{ height: 10, display: "flex", alignItems: "center", justifyContent: i === 0 ? "flex-start" : i === RUNGS.length - 1 ? "flex-end" : "center" }}>
                <div style={{ width: dot.size, height: dot.size, borderRadius: "50%", background: dot.bg, border: dot.border, boxSizing: "border-box" }} />
              </div>
              <div style={{ ...nums, fontSize: 13, fontWeight: i === 1 ? 600 : 500, color: i < 2 ? T.ink : T.ink2, marginTop: 10, whiteSpace: "nowrap" }}>{r.km} km</div>
              <div style={{ ...label11, ...nums, marginTop: 2, whiteSpace: "nowrap" }}>{r.sub}</div>
            </div>
          );
        })}
      </div>
      <p style={prose}>16 km is expected Jan 24 – Feb 7. The range narrows as your long runs come in.</p>
    </div>
  );
}

function Today({ p }: { p: Palette }) {
  const [started, setStarted] = useState(false);
  return (
    <Page p={p} tab="Today">
      <div style={{ ...between, fontSize: 13, color: T.ink2 }}>
        <span>Saturday, Dec 19</span>
        <span style={nums}>11 plan days</span>
      </div>
      <h1 style={title}>Long run</h1>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 18 }}>
        <span style={{ fontSize: 15, color: T.ink2, marginRight: 2 }}>up to</span>
        <span style={hero(64)}>13.2</span>
        <span style={unit}>km</span>
      </div>
      <div style={{ ...nums, fontSize: 13, color: T.ink2, marginTop: 8 }}>about 1 h 20 · 09:00 · park</div>
      <p style={prose}>Easy, about 6:00 /km. You should be able to talk in full sentences the whole way.</p>
      <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 22 }}>
        <Btn onClick={() => setStarted(!started)}>{started ? "Finish run" : "Start long run"}</Btn>
        <span style={{ fontSize: 13, color: T.ink3 }}>{started ? <span style={nums}>Running · 0:00:12</span> : "Backup Sun 18:00, 20 min"}</span>
      </div>

      <div style={{ marginTop: 36 }}>
        <div style={{ ...label11, fontSize: 12, marginBottom: 6 }}>Coach</div>
        <div style={{ fontSize: 15, lineHeight: "22px", color: T.ink, maxWidth: "34ch" }}>
          Capped at 13.2 km because your longest run in 30 days is 12 km. Next Saturday can go to about 14.5.
        </div>
      </div>

      <Section name="This week" aside="week 3 of the ramp">
        <WeekStrip p={p} />
        <Pillars p={p} />
      </Section>

      <Section name="Next milestone">
        <Ladder p={p} />
      </Section>
    </Page>
  );
}

// ── Set logger ───────────────────────────────────────────────────────────────
const PULL = [["BW × 7", "7", "8"], ["BW × 7", "7", "8.5"], ["BW × 6", "6", "9"]];
const DIPS = [["BW × 11", "12", "8"], ["BW × 10", "10", "8.5"], ["BW × 9", "9", "9"]];
const COLS = "24px 1fr 44px 52px 44px 28px";

function SetRow({ p, n, prev, reps, rpe, state, pr, onTick }: { p: Palette; n: number; prev: string; reps: string; rpe: string; state: "done" | "current" | "later"; pr?: boolean; onTick?: () => void }) {
  const cur = state === "current";
  const box = (v: string, focus?: boolean) => (
    <div style={{ ...nums, height: 28, width: 40, borderRadius: 4, boxSizing: "border-box", background: T.raised, border: `1px solid ${focus ? p.accent : T.hair}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, color: T.ink3 }}>{v}</div>
  );
  return (
    <div style={{ ...nums, position: "relative", display: "grid", gridTemplateColumns: COLS, alignItems: "center", minHeight: 36, fontSize: 13, color: state === "later" ? T.ink3 : T.ink2 }}>
      {cur && <div style={{ position: "absolute", left: -12, top: 8, bottom: 8, width: 2, borderRadius: 1, background: p.accent }} />}
      <span style={{ color: cur ? T.ink : T.ink3 }}>{n}</span>
      <span style={{ color: T.ink3 }}>{prev}</span>
      <span style={{ color: cur ? T.ink : undefined }}>{state === "later" ? "" : "BW"}</span>
      {cur ? box(reps, true) : <span style={{ color: state === "done" ? T.ink : undefined }}>{state === "done" ? reps : ""}{state === "done" && pr && <span style={{ color: p.accent }}> ★</span>}</span>}
      {cur ? box("–") : <span>{state === "done" ? rpe : ""}</span>}
      {cur ? (
        <button className="dx-btn" onClick={onTick} aria-label="Log set" style={{ width: 28, height: 28, borderRadius: 4, border: `1px solid ${T.hair}`, background: T.raised, color: T.ink2, cursor: "default", fontSize: 13 }}>✓</button>
      ) : (
        <span style={{ textAlign: "center", color: T.ink2 }}>{state === "done" ? "✓" : ""}</span>
      )}
    </div>
  );
}

function Block({ name, aside, children }: { name: string; aside: string; children: ReactNode }) {
  return (
    <div style={{ marginTop: 32 }}>
      <div style={{ ...between, marginBottom: 8 }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{name}</span>
        <span style={{ ...nums, fontSize: 12, color: T.ink3 }}>{aside}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: COLS, ...label11, paddingBottom: 4 }}>
        <span>Set</span><span>Previous</span><span>kg</span><span>Reps</span><span>RPE</span><span />
      </div>
      {children}
    </div>
  );
}

function Logger({ p }: { p: Palette }) {
  const [dips, setDips] = useState(1); // dip sets logged
  const next = dips < 3 ? `Dip, set ${dips + 1}` : "Goblet squat";
  const rest = (
    <div style={{ position: "sticky", bottom: 0, background: T.raised, boxShadow: "0 -1px 0 rgba(238,235,229,0.06), 0 -12px 28px rgb(0 0 0 / .32)", padding: "14px 24px 30px", display: "flex", alignItems: "center", gap: 20 }}>
      <div>
        <div style={label11}>Rest</div>
        <div style={{ ...hero(36), marginTop: 4 }}>{dips === 1 ? "1:24" : "1:30"}</div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={label11}>Next</div>
        <div style={{ fontSize: 13, color: T.ink, marginTop: 4, whiteSpace: "nowrap" }}>{next}</div>
      </div>
      <Btn quiet>+30 s</Btn>
      <Btn quiet>Skip</Btn>
    </div>
  );
  return (
    <Page p={p} footer={rest}>
      <div style={{ ...between, fontSize: 13, color: T.ink2 }}>
        <span>Strength · home</span>
        <span style={nums}>18:32</span>
      </div>
      <h1 style={title}>Muscle-up prep</h1>
      <p style={prose}>Pull and dip strength. 10 strict pull-ups and 15 dips open the transition drills.</p>
      <div style={{ ...nums, fontSize: 13, color: T.ink3, marginTop: 8 }}>{3 + dips} of 9 sets</div>

      <Block name="Strict pull-up" aside="goal 10">
        {PULL.map(([prev, reps, rpe], i) => <SetRow key={i} p={p} n={i + 1} prev={prev} reps={reps} rpe={rpe} state="done" />)}
      </Block>

      <Block name="Dip" aside="goal 15">
        {DIPS.map(([prev, reps, rpe], i) => (
          <SetRow key={i} p={p} n={i + 1} prev={prev} reps={reps} rpe={rpe} pr={i === 0} state={i < dips ? "done" : i === dips ? "current" : "later"} onTick={() => setDips(dips + 1)} />
        ))}
        <div style={{ fontSize: 12, lineHeight: "18px", color: T.ink2, marginTop: 10 }}>
          <span style={{ color: p.accent }}>★</span> 12 dips, one past your best. Three more and the dip gate is open.
        </div>
      </Block>

      <div style={{ marginTop: 32 }}>
        <div style={{ fontSize: 15, fontWeight: 600 }}>Goblet squat</div>
        <div style={{ ...nums, fontSize: 13, color: T.ink3, marginTop: 4 }}>3 × 10 at 16 kg · last time 3 × 10 at 14 kg</div>
      </div>

      <div style={{ marginTop: 36 }}><Btn>Finish session</Btn></div>
    </Page>
  );
}

// ── Body ─────────────────────────────────────────────────────────────────────
type Muscle = { id: string; label: string; side: "front" | "back" | "both"; score?: number; feeds: string };
const MUSCLES: Muscle[] = [
  { id: "lats", label: "Lats", side: "back", score: 62, feeds: "pull-ups and rows" },
  { id: "biceps", label: "Biceps", side: "front", score: 58, feeds: "pull-ups and chin-ups" },
  { id: "chest", label: "Chest", side: "front", score: 55, feeds: "push-ups and dips" },
  { id: "quads", label: "Quads", side: "front", score: 51, feeds: "running and split squats" },
  { id: "triceps", label: "Triceps", side: "back", score: 48, feeds: "dips and push-ups" },
  { id: "forearms", label: "Forearms", side: "both", score: 47, feeds: "hangs and pull-ups" },
  { id: "traps", label: "Traps", side: "back", score: 46, feeds: "rows and carries" },
  { id: "delts", label: "Delts", side: "front", score: 44, feeds: "overhead press and push-ups" },
  { id: "lowerback", label: "Lower back", side: "back", score: 42, feeds: "hinges" },
  { id: "abs", label: "Abs", side: "front", score: 40, feeds: "hanging knee raises" },
  { id: "rdelts", label: "Rear delts", side: "back", score: 39, feeds: "face pulls" },
  { id: "obliques", label: "Obliques", side: "front", score: 38, feeds: "side planks" },
  { id: "calves", label: "Calves", side: "back", score: 36, feeds: "running" },
  { id: "hams", label: "Hamstrings", side: "back", score: 33, feeds: "running and hinges" },
  { id: "glutes", label: "Glutes", side: "back", feeds: "hip thrusts or split squats" },
  { id: "shins", label: "Shins", side: "front", feeds: "tibialis raises" },
];
const TESTED = MUSCLES.filter((m) => m.score != null);
const rampColor = (p: Palette, s: number) => p.ramp[s >= 85 ? 5 : s >= 70 ? 4 : s >= 55 ? 3 : s >= 40 ? 2 : s >= 20 ? 1 : 0];

function BodySvg({ p, view, sel, onSel }: { p: Palette; view: "front" | "back"; sel: string; onSel: (id: string) => void }) {
  const g = view === "front" ? FRONT : BACK;
  const list = MUSCLES.filter((m) => m.side === view || m.side === "both").sort((a, b) => Number(a.id === sel) - Number(b.id === sel));
  return (
    <svg viewBox={g.viewBox} style={{ width: 168, display: "block", flexShrink: 0 }}>
      <path d={g.silhouette} fill={T.overlay} />
      {list.map((m) => g.muscles[m.id] && (
        <path key={m.id} d={g.muscles[m.id]} onClick={() => onSel(m.id)} fill={m.score == null ? T.ghost : rampColor(p, m.score)} stroke={m.id === sel ? T.ink : T.ground} strokeWidth={m.id === sel ? 6 : 2} strokeLinejoin="round" style={{ cursor: "pointer" }} />
      ))}
    </svg>
  );
}

function Body({ p }: { p: Palette }) {
  const [view, setView] = useState<"front" | "back">("back");
  const [sel, setSel] = useState("lats");
  const m = MUSCLES.find((x) => x.id === sel)!;
  const pick = (x: Muscle) => { setSel(x.id); if (x.side !== "both") setView(x.side); };
  return (
    <Page p={p} tab="Body">
      <h1 style={{ ...title, marginTop: 0 }}>Body</h1>
      <p style={prose}>Strength by muscle, measured against your own trained ceiling.</p>

      <div style={{ display: "inline-flex", marginTop: 18, padding: 2, borderRadius: 7, background: T.fill }}>
        {(["front", "back"] as const).map((v) => (
          <button key={v} className="dx-btn" onClick={() => setView(v)} style={{ height: 28, padding: "0 14px", border: "none", borderRadius: 5, cursor: "default", font: `500 13px ${font}`, background: view === v ? T.overlay : "transparent", color: view === v ? T.ink : T.ink3 }}>
            {v === "front" ? "Front" : "Back"}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 20, marginTop: 20, alignItems: "flex-start" }}>
        <BodySvg p={p} view={view} sel={sel} onSel={(id) => pick(MUSCLES.find((x) => x.id === id)!)} />
        <div style={{ flex: 1, minWidth: 0, paddingTop: 40 }}>
          <div style={{ fontSize: 13, color: T.ink2 }}>{m.label}</div>
          {m.score != null ? (
            <>
              <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 6 }}>
                <span style={hero(56)}>{m.score}</span>
                <span style={{ ...unit, color: T.ink3 }}>/ 100</span>
              </div>
              <div style={{ ...label11, marginTop: 6 }}>of your ceiling</div>
              <div style={{ fontSize: 13, lineHeight: "20px", color: T.ink2, marginTop: 16 }}>
                Built by {m.feeds}. Ranks {TESTED.indexOf(m) + 1} of {TESTED.length} tested.
              </div>
            </>
          ) : (
            <div style={{ fontSize: 13, lineHeight: "20px", color: T.ink2, marginTop: 8 }}>Not tested yet. One set of {m.feeds} would place it.</div>
          )}
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <div style={{ display: "flex", height: 6, borderRadius: 3, overflow: "hidden" }}>
          {p.ramp.map((c) => <div key={c} style={{ flex: 1, background: c }} />)}
        </div>
        <div style={{ ...between, ...label11, marginTop: 6 }}>
          <span>Starting</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: T.ghost }} />not tested</span>
          <span>Your ceiling</span>
        </div>
      </div>

      <Section name="All muscles" aside="0 – 100 of your ceiling">
        {MUSCLES.map((x) => (
          <div key={x.id} onClick={() => pick(x)} style={{ display: "flex", alignItems: "center", height: 26, fontSize: 12, cursor: "pointer" }}>
            <span style={{ width: 84, color: x.id === sel ? T.ink : T.ink2, fontWeight: x.id === sel ? 600 : 400 }}>{x.label}</span>
            <div style={{ flex: 1, position: "relative", height: 10 }}>
              <div style={{ position: "absolute", top: 4.5, left: 0, right: 0, height: 1, background: T.ghost }} />
              {x.score != null && (
                <div style={{ position: "absolute", top: x.id === sel ? 0 : 1, left: `calc(${x.score}% - ${x.id === sel ? 5 : 4}px)`, width: x.id === sel ? 10 : 8, height: x.id === sel ? 10 : 8, borderRadius: "50%", background: rampColor(p, x.score), boxShadow: x.id === sel ? `0 0 0 2px ${T.ground}, 0 0 0 3px ${T.ink}` : "none" }} />
              )}
            </div>
            <span style={{ ...nums, width: 64, textAlign: "right", color: x.score == null ? T.ink3 : T.ink2 }}>{x.score ?? "not tested"}</span>
          </div>
        ))}
      </Section>
    </Page>
  );
}

// ── Body with the 3D fit figure ──────────────────────────────────────────────
// 3D for focus, 2D for the overview: the live chalk figure leads and highlights the selected muscle; two small flat maps
// show every muscle front and back at once and switch the figure's side. On the white body blue deepens with strength.
const FIG_RAMP: [string, string, string] = ["#a5d7ff", "#5eaceb", "#2f6fae"];
const FIG_BODY = "#f1eee8";
const FIG_UNTESTED = "#bdb8b0";
// Peak's map regions -> the figure's muscles. Serratus and adductors have no Peak data and stay plain body.
const FIG: Record<string, string[]> = {
  lats: ["lats"], biceps: ["biceps"], chest: ["upperChest", "midChest", "lowerChest"], quads: ["rectusFemoris", "outerQuad", "innerQuad"],
  triceps: ["tricepsLateral", "tricepsLong"], forearms: ["forearmFlexors", "forearmExtensors"], traps: ["upperTraps", "midTraps", "lowerTraps"],
  delts: ["frontDelts", "sideDelts"], lowerback: ["lowerBack"], abs: ["upperAbs", "lowerAbs"], rdelts: ["rearDelts"], obliques: ["obliques"],
  calves: ["calves"], hams: ["hamstrings"], glutes: ["gluteMax", "gluteMed"], shins: ["tibialis"],
};
const FIG_HEAT = Object.fromEntries(TESTED.flatMap((m) => FIG[m.id].map((n) => [n, m.score! / 100])));
const FIG_UNTESTED_NAMES = MUSCLES.filter((m) => m.score == null).flatMap((m) => FIG[m.id]);
const FIG_LOOK = { body: FIG_BODY, ramp: FIG_RAMP, glow: 0, rim: 0.04, ghostColor: FIG_UNTESTED };

// The same colour the shader paints at this score (it blends the three stops by score / 100).
const mixHex = (a: string, b: string, t: number) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
const figColor = (s: number) => (s < 50 ? mixHex(FIG_RAMP[0], FIG_RAMP[1], s / 50) : mixHex(FIG_RAMP[1], FIG_RAMP[2], (s - 50) / 50));

function MiniMap({ view, on, onClick }: { view: Side; on: boolean; onClick: () => void }) {
  const g = view === "front" ? FRONT : BACK;
  return (
    <button className="dx-btn" onClick={onClick} aria-pressed={on} style={{ border: "none", background: "transparent", padding: 0, cursor: "default", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg viewBox={g.viewBox} style={{ width: 36, display: "block", opacity: on ? 1 : 0.55 }}>
        <path d={g.silhouette} fill={FIG_BODY} />
        {MUSCLES.filter((m) => g.muscles[m.id] && (m.side === view || m.side === "both")).map((m) => (
          <path key={m.id} d={g.muscles[m.id]} fill={m.score == null ? FIG_UNTESTED : figColor(m.score)} stroke={FIG_BODY} strokeWidth={4} />
        ))}
      </svg>
      <span style={{ fontSize: 11, fontWeight: on ? 600 : 400, color: on ? T.ink : T.ink3, font: `${on ? 600 : 400} 11px ${font}` }}>{view === "front" ? "Front" : "Back"}</span>
    </button>
  );
}

function Body3D({ p }: { p: Palette }) {
  const [side, setSide] = useState<Side>("back");
  const [sel, setSel] = useState("lats");
  const m = MUSCLES.find((x) => x.id === sel)!;
  const pick = (x: Muscle) => { setSel(x.id); if (x.side !== "both") setSide(x.side); };
  return (
    <Page p={p} tab="Body">
      <h1 style={{ ...title, marginTop: 0 }}>Body</h1>
      <p style={prose}>Strength by muscle, measured against your own trained ceiling.</p>

      <div style={{ position: "relative", height: 400, marginTop: 12 }}>
        <Figure3D heat={FIG_HEAT} untested={FIG_UNTESTED_NAMES} selected={FIG[sel]} side={side} onSide={setSide} look={FIG_LOOK} width={342} height={400} shiftX={40} />
        <div style={{ position: "absolute", top: 34, right: 0, width: 104, pointerEvents: "none" }}>
          <div style={{ fontSize: 13, color: T.ink2 }}>{m.label}</div>
          {m.score != null ? (
            <>
              <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 6 }}>
                <span style={hero(56)}>{m.score}</span>
                <span style={{ ...unit, color: T.ink3 }}>/ 100</span>
              </div>
              <div style={{ ...label11, marginTop: 6 }}>of your ceiling</div>
            </>
          ) : (
            <div style={{ fontSize: 13, lineHeight: "20px", color: T.ink3, marginTop: 6 }}>not tested yet</div>
          )}
        </div>
        <div style={{ position: "absolute", right: 0, bottom: 6, display: "flex", gap: 14 }}>
          <MiniMap view="front" on={side === "front"} onClick={() => setSide("front")} />
          <MiniMap view="back" on={side === "back"} onClick={() => setSide("back")} />
        </div>
        <div style={{ ...label11, position: "absolute", left: 0, bottom: 6 }}>Drag to turn</div>
      </div>

      <p style={{ ...prose, marginTop: 14 }}>
        {m.score != null ? `Built by ${m.feeds}. Ranks ${TESTED.indexOf(m) + 1} of ${TESTED.length} tested.` : `One set of ${m.feeds} would place it.`}
      </p>

      <div style={{ marginTop: 20 }}>
        <div style={{ height: 6, borderRadius: 3, background: `linear-gradient(90deg, ${FIG_RAMP.join(", ")})` }} />
        <div style={{ ...between, ...label11, marginTop: 6 }}>
          <span>Starting</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: 2, background: FIG_UNTESTED }} />not tested</span>
          <span>Your ceiling</span>
        </div>
      </div>

      <Section name="All muscles" aside="0 – 100 of your ceiling">
        {MUSCLES.map((x) => (
          <div key={x.id} onClick={() => pick(x)} style={{ display: "flex", alignItems: "center", height: 26, fontSize: 12, cursor: "pointer" }}>
            <span style={{ width: 84, color: x.id === sel ? T.ink : T.ink2, fontWeight: x.id === sel ? 600 : 400 }}>{x.label}</span>
            <div style={{ flex: 1, position: "relative", height: 10 }}>
              <div style={{ position: "absolute", top: 4.5, left: 0, right: 0, height: 1, background: T.ghost }} />
              {x.score != null && (
                <div style={{ position: "absolute", top: x.id === sel ? 0 : 1, left: `calc(${x.score}% - ${x.id === sel ? 5 : 4}px)`, width: x.id === sel ? 10 : 8, height: x.id === sel ? 10 : 8, borderRadius: "50%", background: figColor(x.score), boxShadow: x.id === sel ? `0 0 0 2px ${T.ground}, 0 0 0 3px ${T.ink}` : "none" }} />
              )}
            </div>
            <span style={{ ...nums, width: 64, textAlign: "right", color: x.score == null ? T.ink3 : T.ink2 }}>{x.score ?? "not tested"}</span>
          </div>
        ))}
      </Section>
    </Page>
  );
}

// ── gallery entries ──────────────────────────────────────────────────────────
const cobalt = "Cobalt #5eaceb: continuous with Peak's old blue and the calmest of the two; it can read as generic tech blue.";
const brass = "Brass #d6a95b: warmer, from gym metal, more ownable; it sits near caution orange, so caution turns clay red.";

export const screens: MockScreen[] = [
  {
    id: "direction-today",
    title: "Today, new direction",
    why: "One lead element, today's session with its duration and purpose; the coach line, week, pillars and milestone recede beneath it in plain type, no cards.",
    variants: [
      { name: "Cobalt", note: cobalt, render: () => <Today p={COBALT} /> },
      { name: "Brass", note: brass, render: () => <Today p={BRASS} /> },
    ],
  },
  {
    id: "direction-logger",
    title: "Set logger, new direction",
    why: "The table is the screen: one tap on ✓ logs the set and starts rest with no animation, and the current row is the only accented thing. Tap ✓ to try it.",
    variants: [
      { name: "Cobalt", note: cobalt, render: () => <Logger p={COBALT} /> },
      { name: "Brass", note: brass, render: () => <Logger p={BRASS} /> },
    ],
  },
  {
    id: "direction-body",
    title: "Body, new direction",
    why: "The body map is what Peak owns, so it leads, filled with one hue that rises toward your ceiling instead of a rainbow; untested muscles stay grey and say so.",
    variants: [
      { name: "Cobalt", note: cobalt, render: () => <Body p={COBALT} /> },
      { name: "3D figure", note: "The chalk figure leads, turned by dragging; small flat maps show the whole body and switch sides.", render: () => <Body3D p={COBALT} /> },
      { name: "Brass", note: brass, render: () => <Body p={BRASS} /> },
    ],
  },
];

// Shared with shell.tsx so the app-structure mocks use the same type, colour and pieces.
export { T, COBALT, font, nums, hero, unit, title, prose, between, label11, css, Btn, Section, WeekStrip, Pillars, Ladder, Body3D, TabBar };
// Building blocks the feed and visualization mocks reuse.
export { Page, Dot, SetRow, FIG_HEAT, FIG_UNTESTED_NAMES, MUSCLES, TESTED, rampColor, BodySvg, MiniMap, mixHex, figColor, FIG, FIG_RAMP, FIG_BODY, FIG_UNTESTED, FIG_LOOK };
export type { TabKind, Palette, Muscle };
