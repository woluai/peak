// Peak — strength on the body: the flat front and back map in rank colours, which
// replays past snapshots; what improved; the main lifts' curves; then the selected
// muscle and every muscle as a dot plot. It sits on the
// Strength page. The strong and weak points map and the recovery
// row sit below, for You.
import { useEffect, useMemo, useState } from "react";
import { usePeak } from "../store";
import { C, heat } from "../theme";
import { Section, Row, Dot, GhostButton, unitStyle, labelStyle, proseStyle, nums, pct100 } from "./ui";
import { muscleSnapshots, mostImproved, liftCurves, strongestWeakest, type LiftCurve, type MuscleSnapshot } from "../engine/bodyHistory";
import { LineChart } from "../viz/Trend";
import { Mark, R, rankColor } from "./game";
import { LinkRow } from "./list";
import { liftText, strongerThan } from "./Standards";
import { GRADES, gradeOf } from "../engine/game";
import { bodyweightOf, muscleRanks } from "../engine/ranks";
import { regionTrainingForGroup, soreness, type RegionTrainingResult, type RecoverySnapshot } from "../engine";
import { nowISO } from "../utils/date";
import { FRONT, BACK } from "../data/bodyGeometry";
import { MUSCLE_TO_SVG } from "../data/muscleMap";
import { groupHasSubRegions, REGION_BY_ID } from "../data/muscleRegions";
import { ALL_MUSCLES } from "../data/capabilityTree";
import { MUSCLE_LIFT } from "../data/distributions/strength";
import { EXERCISE_BY_ID } from "../data/exercises";
import { muscleLabel, worked } from "../data/exerciseCatalog";
import { kgToDisplay, weightUnit } from "../units";
import type { MuscleGroup, PeakData, Session, UnitSystem } from "../types";

// Checked once per page load; the probe context is released straight away.
let webgl2: boolean | undefined;
export function hasWebGL2(): boolean {
  if (webgl2 === undefined) {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    webgl2 = !!gl;
  }
  return webgl2;
}

// One selectable area of the body: an SVG key (s.selMuscle). Front and side delts share
// one, so a region is named and scored by its strongest tested group.
type Region = { id: string; label: string; group: MuscleGroup; score: number | null; view: "front" | "back" | "both" };

/** Some muscles can't be ranked at all: no lift that leads with them has a standard. */
const canRank = (r: Region) => !!MUSCLE_LIFT[r.group];

// Strongest first, untested after, and the ones that can't be ranked last.
export function toRegions(estimates: PeakData["muscleEstimates"]): Region[] {
  const byKey = new Map<string, Region>();
  for (const mg of ALL_MUSCLES) {
    const est = estimates[mg];
    const score = est && est.percentileRaw != null ? pct100(est.peakScore) : null;
    const { svgKeys: [id], view } = MUSCLE_TO_SVG[mg];
    const label = muscleLabel(mg);
    const prev = byKey.get(id);
    if (!prev) byKey.set(id, { id, label: id === "delts" && score == null ? "Delts" : label, group: mg, score, view });
    else if (score != null && (prev.score == null || score > prev.score)) byKey.set(id, { ...prev, label, group: mg, score });
  }
  const place = (r: Region) => r.score ?? (canRank(r) ? -1 : -2);
  return [...byKey.values()].sort((a, b) => place(b) - place(a));
}

const PLAY_MS = 700;

export function BodyStrength() {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem;

  // ── history ────────────────────────────────────────────────────────────────
  const snaps = useMemo(() => muscleSnapshots(data, nowISO()), [data]);
  const curves = useMemo(() => liftCurves(data, nowISO()), [data]);
  const hasHistory = snaps.length >= 2;
  const [at, setAt] = useState<number | null>(null); // snapshot on the map; null = now
  const [playing, setPlaying] = useState(false);
  const past = hasHistory && at != null ? snaps[at] : undefined;
  const show = (i: number) => setAt(i < snaps.length - 1 ? i : null);
  // Hard cuts through the snapshots, ending back on now.
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (at == null) setPlaying(false);
      else show(at + 1);
    }, PLAY_MS);
    return () => clearTimeout(t);
  }, [playing, at]);

  // ── muscles ────────────────────────────────────────────────────────────────
  const shown = past?.estimates ?? data.muscleEstimates;
  const regions = useMemo(() => toRegions(data.muscleEstimates), [data.muscleEstimates]);
  const shownRegions = useMemo(() => toRegions(shown), [shown]);
  const sel = regions.find((r) => r.id === s.selMuscle) ?? null;
  const shownSel = shownRegions.find((r) => r.id === s.selMuscle) ?? null;

  return (
    <div>
      {/* ── The body, and the selected muscle's score ── */}
      <BodyPair regions={shownRegions} selected={s.selMuscle} onPick={(r) => s.selectMuscle(r.id)} />
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16, marginTop: 20 }}>
        <div>
          <SelectedScore
            sel={shownSel}
            lift={shownSel && EXERCISE_BY_ID[shown[shownSel.group]?.exerciseId ?? ""]?.name}
            anyTested={shownRegions.some((r) => r.score != null)}
            when={past?.label}
          />
        </div>
        {hasHistory && <GhostButton onClick={() => { setAt(0); setPlaying(true); }}>Play {snaps[0].weeksAgo} weeks</GhostButton>}
      </div>

      {/* ── Snapshots and what moved ── */}
      {hasHistory ? (
        <>
          <Snapshots snaps={snaps} on={past ? at! : snaps.length - 1} onPick={(i) => { setPlaying(false); show(i); }} />
          <MostImproved snaps={snaps} />
        </>
      ) : (
        <p style={proseStyle}>Log a few weeks and this shows how each muscle moved.</p>
      )}

      {/* ── Lifts ── */}
      {curves.length > 0 && (
        <Section name="Strength curves" aside="last 12 weeks">
          <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
            {curves.map((c) => (
              <LiftChart key={c.exerciseId} curve={c} sys={sys} onOpen={() => s.set({ exDetail: { kind: "strength", exerciseId: c.exerciseId } })} />
            ))}
          </div>
        </Section>
      )}

      {/* ── Selected muscle ── */}
      {sel && <MuscleDetail sel={sel} sys={sys} />}

      {/* ── Legend ── */}
      <div style={{ marginTop: 24 }}>
        <div aria-hidden style={{ display: "flex", gap: 2 }}>
          {GRADES.map((x) => (
            <span key={x.g} style={{ flex: 1, fontSize: 13, lineHeight: "18px" }}>
              <span style={{ display: "block", height: 6, marginBottom: 6, borderRadius: 3, background: rankColor(x.g) }} />
              <R g={x.g} />
            </span>
          ))}
        </div>
        <div style={{ ...labelStyle, display: "flex", alignItems: "center", gap: 6, marginTop: 8 }}><Unscored />no rank yet</div>
      </div>

      <Section name="All muscles" aside="out of 100">
        {regions.map((r) => (
          <DotRow
            key={r.id}
            label={r.label}
            score={r.score}
            color={r.score == null ? undefined : heat(r.score)}
            value={r.score != null ? String(r.score) : canRank(r) ? "not tested" : "no rank"}
            selected={r.id === s.selMuscle}
            onClick={() => s.selectMuscle(r.id)}
          />
        ))}
      </Section>
    </div>
  );
}

/** One 26px dot-plot row: name, ghost track, a dot at the score, then the number. */
function DotRow({
  label,
  score,
  color,
  value,
  selected,
  onClick,
  valueWidth = 68,
}: {
  label: string;
  score: number | null; // 0–100, or null for no dot
  color?: string;
  value: string;
  selected?: boolean;
  onClick?: () => void;
  valueWidth?: number;
}) {
  const size = selected ? 10 : 8;
  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      aria-pressed={onClick ? !!selected : undefined}
      style={{ display: "flex", alignItems: "center", height: 26, fontSize: 14, cursor: onClick ? "pointer" : undefined }}
    >
      <span style={{ width: 112, flexShrink: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: selected ? C.ink : C.inkDust, fontWeight: selected ? 600 : 400 }}>{label}</span>
      <div style={{ flex: 1, position: "relative", height: 10 }}>
        <div style={{ position: "absolute", top: 4.5, left: 0, right: 0, height: 1, background: C.ghost }} />
        {score != null && (
          <div style={{ position: "absolute", top: (10 - size) / 2, left: `calc(${score}% - ${size / 2}px)`, width: size, height: size, borderRadius: "50%", background: color ?? heat(score), boxShadow: selected ? `0 0 0 2px ${C.ground}, 0 0 0 3px ${C.ink}` : "none" }} />
        )}
      </div>
      <span style={{ ...nums, width: valueWidth, flexShrink: 0, textAlign: "right", color: score == null ? C.inkWorn : C.inkDust }}>{value}</span>
    </div>
  );
}

// The rank beside the figure, and the lift it's from. `when` names a past snapshot.
function SelectedScore({ sel, lift, anyTested, when }: { sel: Region | null; lift?: string | null; anyTested: boolean; when?: string }) {
  if (!sel) {
    return <div style={{ ...labelStyle, fontSize: 15, lineHeight: "22px" }}>{when ?? (anyTested ? "Tap a muscle" : "No muscle tested yet")}</div>;
  }
  return (
    <>
      <div style={{ fontSize: 15, color: C.inkDust }}>{sel.label}</div>
      {sel.score != null ? (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginTop: 6 }}>
            <Mark g={gradeOf(sel.score)} size={56} />
            <span><span style={{ ...nums, fontSize: 22, fontWeight: 600 }}>{sel.score}</span><span style={{ ...unitStyle, color: C.inkWorn }}> / 100</span></span>
          </div>
          {lift && <div style={{ ...labelStyle, marginTop: 6 }}>from your {lift.toLowerCase()}</div>}
          {when && <div style={{ ...labelStyle, color: C.ink, marginTop: 2 }}>{when}</div>}
        </>
      ) : (
        <div style={{ fontSize: 15, lineHeight: "22px", color: C.inkWorn, marginTop: 6 }}>{!canRank(sel) ? "no rank" : when ? `no rank ${when}` : "no rank yet"}</div>
      )}
    </>
  );
}

// The logged exercises that put the most sets on a muscle, by attribution weight.
function builtBy(sessions: Session[], group: MuscleGroup): string {
  const tally = new Map<string, number>();
  for (const session of sessions) {
    for (const entry of session.entries) {
      const ex = EXERCISE_BY_ID[entry.exerciseId];
      const v = (ex?.muscleWeights[group] ?? 0) * entry.sets.filter(worked).length;
      if (v > 0) tally.set(ex!.name, (tally.get(ex!.name) ?? 0) + v);
    }
  }
  return [...tally].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name]) => name).join(", ");
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Row>
      <span style={{ ...labelStyle, width: 112, flexShrink: 0 }}>{label}</span>
      <span style={{ ...nums, flex: 1, minWidth: 0 }}>{children}</span>
    </Row>
  );
}

function MuscleDetail({ sel, sys }: { sel: Region; sys: UnitSystem }) {
  const s = usePeak();
  const { biometric, sessions } = s.data, build = biometric?.build;
  const r = muscleRanks(s.derived.lifts)[sel.group];
  const lift = EXERCISE_BY_ID[r?.exerciseId ?? MUSCLE_LIFT[sel.group] ?? ""];
  const builders = builtBy(sessions, sel.group);
  const training = groupHasSubRegions(sel.group) ? regionTrainingForGroup(sessions, sel.group) : null;

  return (
    <div style={{ marginTop: 40 }}>
      <div style={{ fontSize: 16, fontWeight: 600 }}>{sel.label}</div>
      <p style={{ ...proseStyle, ...nums, margin: "4px 0 6px" }}>
        {r && build ? `${strongerThan(r.beats, build.sex)}. A muscle takes the rank of its best lift.`
          : lift ? `No rank yet. Log a set of the ${lift.name.toLowerCase()} and it gets one.`
          : "No lift that leads with it has a standard, so there's nothing to rank it against."}
      </p>
      {lift && <LinkRow value={r && build && liftText(lift, r.kg, bodyweightOf(build), sys)} onClick={() => s.set({ exDetail: { kind: "strength", exerciseId: lift.id } })}>{lift.name}</LinkRow>}
      {builders && <Fact label="Built by">{builders}</Fact>}
      {training && <RegionEmphasis rt={training} muscle={sel.label.toLowerCase()} />}
    </div>
  );
}

// Attributed set volume is fractional; show "<1 set" rather than rounding a real share to zero.
function fmtSets(v: number): string {
  if (v <= 0) return "0 sets";
  if (v < 1) return "<1 set";
  const n = Math.round(v);
  return `${n} set${n === 1 ? "" : "s"}`;
}

// Which heads of a muscle you actually train (training emphasis, not strength).
function RegionEmphasis({ rt, muscle }: { rt: RegionTrainingResult; muscle: string }) {
  const trained = rt.totalSets > 0;
  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ ...labelStyle, display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span>Where you train it</span>
        {trained && <span style={nums}>{fmtSets(rt.totalSets)} total</span>}
      </div>
      {rt.regions.map((r) => (
        <div key={r.region} title={REGION_BY_ID[r.region]?.anatomicalName}>
          <DotRow
            label={r.label}
            score={trained ? Math.round(r.share * 100) : null}
            color={C.ink}
            valueWidth={92}
            value={trained ? `${fmtSets(r.sets)} · ${Math.round(r.share * 100)}%` : "not trained"}
          />
        </div>
      ))}
      <p style={{ ...labelStyle, margin: "4px 0 0", maxWidth: "46ch" }}>
        {trained
          ? `Share of your ${muscle} volume. This shows what you train most, not which part is strongest.`
          : `Log sets that train your ${muscle} to see which parts you emphasise.`}
      </p>
    </div>
  );
}

/** One side of the body in rank colours. A muscle with no rank is an outline, so it can't pass for a weak one. */
function FlatMap({ view, regions, width, selected, onPick }: { view: "front" | "back"; regions: Region[]; width: number | string; selected?: string | null; onPick?: (r: Region) => void }) {
  const g = view === "front" ? FRONT : BACK;
  return (
    <svg viewBox={g.viewBox} style={{ width, display: "block" }} aria-hidden={!onPick}>
      <path d={g.silhouette} fill={C.overlay} />
      {regions.map((r) => g.muscles[r.id] && (
        <path
          key={r.id} d={g.muscles[r.id]} fill={r.score == null ? C.overlay : heat(r.score)} stroke={r.score == null ? C.ghost : C.overlay} strokeWidth={4}
          {...(onPick && {
            role: "button", tabIndex: 0, style: { cursor: "pointer" }, "aria-pressed": selected === undefined ? undefined : r.id === selected,
            "aria-label": `${r.label}, ${r.score == null ? "no rank yet" : `rank ${gradeOf(r.score)}, ${r.score}`}`,
            onClick: () => onPick(r),
            onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(r); } },
          })}
        />
      ))}
      {selected && g.muscles[selected] && <path d={g.muscles[selected]} fill="none" stroke={C.ink} strokeWidth={7} strokeLinejoin="round" pointerEvents="none" />}
    </svg>
  );
}

/** Front and back side by side on a full-width panel. The selected muscle gets a white outline. */
function BodyPair({ regions, selected, onPick }: { regions: Region[]; selected?: string | null; onPick: (r: Region) => void }) {
  return (
    <div style={{ display: "flex", justifyContent: "center", gap: 20, margin: "0 -24px", padding: "20px 24px 16px", background: C.panel }}>
      {(["front", "back"] as const).map((view) => (
        <div key={view} style={{ width: 150 }}>
          <FlatMap view={view} regions={regions} width="100%" selected={selected} onPick={onPick} />
          <div style={{ ...labelStyle, textAlign: "center", marginTop: 8 }}>{view === "front" ? "Front" : "Back"}</div>
        </div>
      ))}
    </div>
  );
}

/** The legend swatch for a muscle with no rank. */
const Unscored = () => <span aria-hidden style={{ width: 9, height: 9, boxSizing: "border-box", flexShrink: 0, borderRadius: 2, border: `1.5px solid ${C.ghost}` }} />;

/** Strong and weak points on You: both sides in rank colours, then the ends of the list.
 *  Any muscle opens the Strength page at that muscle. */
export function MuscleMap() {
  const s = usePeak();
  const regions = useMemo(() => toRegions(s.data.muscleEstimates), [s.data.muscleEstimates]);
  const open = (r: Region) => s.set({ selMuscle: r.id, statOpen: "strength", statMuscles: true });
  const tested = regions.filter((r) => r.score != null);
  const [untested, never] = [true, false].map((can) => regions.filter((r) => r.score == null && canRank(r) === can).map((r) => r.label.toLowerCase()));
  const { strongest, weakest } = strongestWeakest(tested);
  return (
    <Section name="Strong and weak points">
      <BodyPair regions={regions} onPick={open} />
      {strongest.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, marginTop: 16 }}>
          {([["Strongest", strongest], ["Weakest", weakest]] as const).map(([name, list]) => (
            <div key={name}>
              <div style={labelStyle}>{name}</div>
              {list.map((r) => (
                <button key={r.id} className="pk-press" onClick={() => open(r)} style={{ ...bare, ...nums, display: "flex", alignItems: "center", width: "100%", height: 36, fontSize: 15, textAlign: "left" }}>
                  <R g={gradeOf(r.score!)} style={{ width: 22 }} />
                  <span style={{ flex: 1 }}>{r.label}</span>
                  <span style={{ fontWeight: 600 }}>{r.score}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
      <p style={{ ...labelStyle, display: "flex", alignItems: "baseline", gap: 8, margin: "12px 0 0" }}>
        <Unscored />
        <span>
          {tested.length === 0 ? "No muscle has a rank yet. Log a few gym sets and they fill in here."
            : `${untested.length ? `No rank yet: ${untested.join(", ")}. ` : ""}No standard to rank: ${never.join(", ")}.`}
        </span>
      </p>
    </Section>
  );
}

// ── History: small multiples, what moved, lift curves ─────────────────────────
const bare: React.CSSProperties = { border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: "inherit", color: C.ink };

function Snapshots({ snaps, on, onPick }: { snaps: MuscleSnapshot[]; on: number; onPick: (i: number) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4, marginTop: 16 }}>
      {snaps.map((n, i) => {
        const regions = toRegions(n.estimates);
        return (
          <button key={n.date} className="pk-press" onClick={() => onPick(i)} aria-pressed={i === on} style={{ ...bare, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "8px 0", borderRadius: 6, background: i === on ? C.raised : "transparent" }}>
            <span style={{ display: "flex", gap: 4 }}>
              <FlatMap view="front" regions={regions} width={34} />
              <FlatMap view="back" regions={regions} width={34} />
            </span>
            <span style={{ ...labelStyle, ...nums, color: n.weeksAgo === 0 ? C.accent : i === on ? C.ink : C.inkWorn, fontWeight: i === on ? 600 : 400 }}>{n.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const dot = (left: number, size: number, style: React.CSSProperties): React.CSSProperties => ({
  position: "absolute", boxSizing: "border-box", top: 6 - size / 2, left: `calc(${left}% - ${size / 2}px)`, width: size, height: size, borderRadius: "50%", ...style,
});
const hollow: React.CSSProperties = { border: `1.5px solid ${C.inkWorn}`, background: C.ground };

function MostImproved({ snaps }: { snaps: MuscleSnapshot[] }) {
  const { rows, newlyTested } = mostImproved(snaps[0].estimates, snaps[snaps.length - 1].estimates);
  const up = rows.filter((r) => r.delta > 0).slice(0, 6);
  // One shared scale, zoomed to the rows shown; the numbers carry the values.
  const lo = Math.max(0, Math.floor((Math.min(...up.map((r) => r.from)) - 5) / 10) * 10);
  const hi = Math.min(100, Math.ceil((Math.max(...up.map((r) => r.to)) + 5) / 10) * 10);
  const x = (v: number) => ((v - lo) / (hi - lo)) * 100;

  return (
    <Section
      name="Most improved"
      aside={up.length > 0 && (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 7, height: 7, boxSizing: "border-box", borderRadius: "50%", ...hollow }} />{snaps[0].label}
          <Dot color={C.accent} size={8} />now
        </span>
      )}
    >
      {up.map((r) => (
        <div key={r.muscleGroup} style={{ display: "flex", alignItems: "center", height: 30, fontSize: 14 }}>
          <span style={{ width: 92, flexShrink: 0, color: C.inkDust }}>{muscleLabel(r.muscleGroup)}</span>
          <div style={{ flex: 1, position: "relative", height: 12 }} role="img" aria-label={`${r.from} to ${r.to}`}>
            <div style={{ position: "absolute", top: 5.5, left: 0, right: 0, height: 1, background: C.ghost }} />
            <div style={{ position: "absolute", top: 5, left: `${x(r.from)}%`, width: `${x(r.to) - x(r.from)}%`, height: 2, background: C.ink }} />
            <span style={dot(x(r.from), 8, hollow)} />
            <span style={dot(x(r.to), 10, { background: C.accent })} />
          </div>
          <span style={{ ...nums, width: 32, textAlign: "right", color: C.inkDust }}>{r.to}</span>
          <span style={{ ...nums, width: 34, textAlign: "right", fontWeight: 600 }}>+{r.delta}</span>
        </div>
      ))}
      {up.length === 0 && <p style={{ ...proseStyle, margin: 0 }}>No muscle tested back then has moved up since.</p>}
      {newlyTested.length > 0 && (
        <p style={{ ...labelStyle, margin: "10px 0 0", maxWidth: "52ch" }}>
          Newly tested: {newlyTested.map((g) => muscleLabel(g).toLowerCase()).join(", ")}.
        </p>
      )}
    </Section>
  );
}

// A lift on the Strength page: its best, and the line it came by.
function LiftChart({ curve, sys, onOpen }: { curve: LiftCurve; sys: UnitSystem; onOpen: () => void }) {
  const { points, projection, loaded } = curve;
  const shown = (p: { date: string; value: number }) => ({ at: p.date, value: loaded ? kgToDisplay(p.value, sys, 1) : p.value });
  const unit = loaded ? weightUnit(sys) : "reps";
  const line = points.map(shown), ahead = projection && shown(projection);
  return (
    <button className="pk-press" onClick={onOpen} style={{ ...bare, display: "block", width: "100%", textAlign: "left" }}>
      <span style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{curve.name} <span aria-hidden style={{ color: C.inkWorn, fontWeight: 400 }}>›</span></span>
        <span style={{ ...nums, whiteSpace: "nowrap", fontSize: 17, fontWeight: 600 }}>
          {Math.round(Math.max(...line.map((p) => p.value)))}<span style={{ fontSize: 14, fontWeight: 500, color: C.inkDust }}>&nbsp;{unit}</span>
        </span>
      </span>
      <span style={{ ...labelStyle, ...nums, display: "block", margin: "2px 0 6px" }}>
        {loaded ? "Best estimated 1RM" : "Best set"}
        {ahead && `, about ${Math.round(ahead.value)} ${unit} in a month at this pace`}
      </span>
      <LineChart points={line} ahead={ahead} label={`${curve.name} over time`} />
    </button>
  );
}

// ── Recovery: one row, the muscles still recovering, tap for the full view ────
export function RecoveryRow({ snap, onOpen }: { snap: RecoverySnapshot; onOpen: () => void }) {
  const overall = snap.overall;
  const status = overall >= 75 ? "Primed" : overall >= 55 ? "Train light" : "Recover";
  const recovering = snap.muscles.filter((m) => !m.ready).slice(0, 3);

  return (
    <div onClick={onOpen} role="button" style={{ cursor: "pointer" }}>
      <Row>
        {snap.anyRecentTraining ? (
          <>
            <Dot color={soreness(100 - overall).color} />
            <span style={{ flex: 1 }}>{status} · {overall}% recovered</span>
            <span style={labelStyle}>{snap.freshCount} fresh · {snap.recoveringCount} recovering</span>
          </>
        ) : (
          <span style={{ flex: 1, color: C.inkDust }}>Log a session to track each muscle's recovery.</span>
        )}
        <span aria-hidden style={{ color: C.inkWorn }}>›</span>
      </Row>
      {snap.anyRecentTraining && (
        recovering.length > 0 ? (
          recovering.map((m) => (
            <Row key={m.group} style={{ minHeight: 26, fontSize: 14 }}>
              <Dot color={m.color} />
              <span style={{ flex: 1, color: C.inkDust }}>{m.label}</span>
              <span style={labelStyle}>ready {m.readyIn}</span>
            </Row>
          ))
        ) : (
          <div style={labelStyle}>Every muscle is recovered. You're clear to train hard today.</div>
        )
      )}
    </div>
  );
}
