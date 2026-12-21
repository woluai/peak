// Peak — strength on the body: the 3D figure (2D heat map without WebGL2), which
// replays past snapshots; what improved; the main lifts' curves; then the selected
// muscle and every muscle as a dot plot. The Strength page leads with it, and
// the figure lives there. The flat strong and weak points map, composition and
// recovery rows sit below, for You.
import { useEffect, useMemo, useState } from "react";
import { usePeak } from "../store";
import { C, heat, CAPABILITY_RAMP } from "../theme";
import {
  TierBadge, Section, Row, Dot, GhostButton, ConfidenceMeter,
  heroNum, unitStyle, labelStyle, proseStyle, nums, pctLabel, pct100, score100, tierForScore,
} from "./ui";
import { muscleSnapshots, mostImproved, liftCurves, strongestWeakest, type LiftCurve, type MuscleSnapshot } from "../engine/bodyHistory";
import { R } from "./game";
import { gradeOf } from "../engine/game";
import { peakScoreFromPercentile, regionTrainingForGroup, soreness, type RegionTrainingResult, type RecoverySnapshot } from "../engine";
import { nowISO } from "../utils/date";
import { BodyMap, type BodyMuscle } from "../viz/BodyMap";
import { Figure3D, type Side } from "../viz/fit/Figure3D";
import { FIG_MUSCLES, FIG_LOOK, FIG_BODY, FIG_UNTESTED, figColor } from "../viz/fit/muscleFigure";
import { FRONT, BACK } from "../data/bodyGeometry";
import { MUSCLE_TO_SVG, SVG_TO_MUSCLE } from "../data/muscleMap";
import { groupHasSubRegions, REGION_BY_ID } from "../data/muscleRegions";
import { ALL_MUSCLES } from "../data/capabilityTree";
import { EXERCISE_BY_ID } from "../data/exercises";
import { fmtWeight, kgToDisplay, weightUnit } from "../units";
import type { BfBand, BandDefinition, CompositionSnapshot, MuscleGroup, PeakData, Session, UnitSystem } from "../types";

const BAND_LABEL: Record<BfBand, string> = {
  essential: "Essential", athletic: "Athletic", fitness: "Fitness", average: "Average", high: "High",
};
// Status dot beside the band word (never colour alone).
const BAND_TONE: Record<BfBand, string> = {
  essential: C.caution, athletic: C.positive, fitness: C.positive, average: C.inkDust, high: C.caution,
};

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

const muscleName = (g: MuscleGroup) => {
  const { label } = MUSCLE_TO_SVG[g];
  return label[0] + label.slice(1).toLowerCase(); // sentence case
};

// Strongest first, untested last.
export function toRegions(estimates: PeakData["muscleEstimates"]): Region[] {
  const byKey = new Map<string, Region>();
  for (const mg of ALL_MUSCLES) {
    const est = estimates[mg];
    const score = est && est.percentileRaw != null ? pct100(est.peakScore) : null;
    const { svgKeys: [id], view } = MUSCLE_TO_SVG[mg];
    const label = muscleName(mg);
    const prev = byKey.get(id);
    if (!prev) byKey.set(id, { id, label: id === "delts" && score == null ? "Delts" : label, group: mg, score, view });
    else if (score != null && (prev.score == null || score > prev.score)) byKey.set(id, { ...prev, label, group: mg, score });
  }
  return [...byKey.values()].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
}

// Figure input: every group with an estimate is heated, the rest are greyed.
export function figureInput(estimates: PeakData["muscleEstimates"]) {
  const heatMap: Record<string, number> = {};
  const untested: string[] = [];
  for (const mg of ALL_MUSCLES) {
    const est = estimates[mg];
    for (const name of FIG_MUSCLES[mg]) {
      if (est && est.percentileRaw != null) heatMap[name] = est.peakScore ?? 0;
      else untested.push(name);
    }
  }
  return { heat: heatMap, untested };
}

/** Selects a muscle and turns the body to the side it's on. */
const selecting = (r: Region) => ({ selMuscle: r.id, ...(r.view === "both" ? {} : { bodyView: r.view }) });

const PLAY_MS = 700;

export function BodyStrength() {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem;
  const gl = hasWebGL2();
  const color = gl ? figColor : heat;

  // ── history ────────────────────────────────────────────────────────────────
  const snaps = useMemo(() => muscleSnapshots(data, nowISO()), [data]);
  const curves = useMemo(() => liftCurves(data, nowISO()), [data]);
  const hasHistory = snaps.length >= 2;
  const [at, setAt] = useState<number | null>(null); // snapshot on the figure; null = now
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
  const pick = (r: Region) => s.set(selecting(r));
  const figure = useMemo(() => figureInput(shown), [shown]);
  const lead = (
    <SelectedScore
      sel={shownRegions.find((r) => r.id === s.selMuscle) ?? null}
      anyTested={shownRegions.some((r) => r.score != null)}
      when={past?.label}
    />
  );
  const play = hasHistory && (
    <GhostButton onClick={() => { setAt(0); setPlaying(true); }} style={{ marginTop: 16, whiteSpace: "nowrap", pointerEvents: "auto" }}>
      Play {snaps[0].weeksAgo} weeks
    </GhostButton>
  );
  const selected = useMemo(() => {
    const key = s.selMuscle && SVG_TO_MUSCLE[s.selMuscle] ? s.selMuscle : null;
    return key ? ALL_MUSCLES.filter((mg) => MUSCLE_TO_SVG[mg].svgKeys.includes(key)).flatMap((mg) => FIG_MUSCLES[mg]) : [];
  }, [s.selMuscle]);

  return (
    <div>
      {/* ── Figure ── */}
      {gl ? (
        <div style={{ position: "relative", height: 400, marginTop: 32 }}>
          <Figure3D
            heat={figure.heat}
            untested={figure.untested}
            selected={selected}
            side={s.bodyView}
            onSide={(side) => s.set({ bodyView: side })}
            look={FIG_LOOK}
            width={342}
            height={400}
            shiftX={40}
          />
          <div style={{ position: "absolute", top: 34, right: 0, width: 112, pointerEvents: "none" }}>
            {lead}
            {play}
          </div>
          <div style={{ position: "absolute", right: 0, bottom: 6, display: "flex", gap: 14 }}>
            <MiniMap view="front" regions={shownRegions} on={s.bodyView === "front"} onClick={() => s.set({ bodyView: "front" })} />
            <MiniMap view="back" regions={shownRegions} on={s.bodyView === "back"} onClick={() => s.set({ bodyView: "back" })} />
          </div>
          <div style={{ ...labelStyle, position: "absolute", left: 0, bottom: 6 }}>Drag to turn</div>
        </div>
      ) : (
        <div style={{ marginTop: 32 }}>
          <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 12 }}>
            {(["front", "back"] as const).map((v) => (
              <GhostButton key={v} onClick={() => s.set({ bodyView: v })} style={s.bodyView === v ? { background: C.overlay } : { color: C.inkWorn }}>
                {v === "front" ? "Front" : "Back"}
              </GhostButton>
            ))}
          </div>
          <BodyMap
            muscles={shownRegions.map((r): BodyMuscle => ({ id: r.id, score: r.score ?? 0, untested: r.score == null }))}
            selected={s.selMuscle}
            onSelect={s.selectMuscle}
            view={s.bodyView}
          />
          <div style={{ marginTop: 16 }}>
            {lead}
            {play}
          </div>
        </div>
      )}

      {/* ── Snapshots and what moved ── */}
      {hasHistory ? (
        <>
          <Snapshots snaps={snaps} on={past ? at! : snaps.length - 1} gl={gl} onPick={(i) => { setPlaying(false); show(i); }} />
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
        <div style={{ display: "flex", height: 6, borderRadius: 3, overflow: "hidden" }}>
          {(gl ? [0, 20, 40, 60, 80, 100].map(figColor) : CAPABILITY_RAMP).map((c) => <div key={c} style={{ flex: 1, background: c }} />)}
        </div>
        <div style={{ ...labelStyle, display: "flex", justifyContent: "space-between", marginTop: 6 }}>
          <span>Starting</span>
          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: gl ? FIG_UNTESTED : C.ghost }} />not tested
          </span>
          <span>Your ceiling</span>
        </div>
      </div>

      <Section name="All muscles" aside="0 – 100 of your ceiling">
        {regions.map((r) => (
          <DotRow
            key={r.id}
            label={r.label}
            score={r.score}
            color={r.score == null ? undefined : color(r.score)}
            value={r.score == null ? "not tested" : String(r.score)}
            selected={r.id === s.selMuscle}
            onClick={() => pick(r)}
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
          <div style={{ position: "absolute", top: (10 - size) / 2, left: `calc(${score}% - ${size / 2}px)`, width: size, height: size, borderRadius: "50%", background: color ?? figColor(score), boxShadow: selected ? `0 0 0 2px ${C.ground}, 0 0 0 3px ${C.ink}` : "none" }} />
        )}
      </div>
      <span style={{ ...nums, width: valueWidth, flexShrink: 0, textAlign: "right", color: score == null ? C.inkWorn : C.inkDust }}>{value}</span>
    </div>
  );
}

// The lead number beside the figure. `when` names a past snapshot.
function SelectedScore({ sel, anyTested, when }: { sel: Region | null; anyTested: boolean; when?: string }) {
  if (!sel) {
    return <div style={{ ...labelStyle, fontSize: 15, lineHeight: "22px" }}>{when ?? (anyTested ? "Pick a muscle below" : "No muscle tested yet")}</div>;
  }
  return (
    <>
      <div style={{ fontSize: 15, color: C.inkDust }}>{sel.label}</div>
      {sel.score != null ? (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 6 }}>
            <span style={heroNum(56)}>{sel.score}</span>
            <span style={{ ...unitStyle, color: C.inkWorn }}>/ 100</span>
          </div>
          <div style={{ ...labelStyle, marginTop: 6 }}>of your ceiling</div>
          {when && <div style={{ ...labelStyle, color: C.ink, marginTop: 2 }}>{when}</div>}
        </>
      ) : (
        <div style={{ fontSize: 15, lineHeight: "22px", color: C.inkWorn, marginTop: 6 }}>{when ? `not tested ${when}` : "not tested yet"}</div>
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
      const v = (ex?.muscleWeights[group] ?? 0) * entry.sets.filter((set) => set.reps > 0).length;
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

function MuscleDetail({ sel, sys }: { sel: Region; sys: ReturnType<typeof usePeak>["data"]["unitSystem"] }) {
  const { muscleEstimates, sessions } = usePeak().data;
  const est = muscleEstimates[sel.group];
  const tested = sel.score != null && est != null;
  const builders = builtBy(sessions, sel.group);
  const training = groupHasSubRegions(sel.group) ? regionTrainingForGroup(sessions, sel.group) : null;

  return (
    <div style={{ marginTop: 40 }}>
      <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>{sel.label}</div>
      {tested ? (
        <>
          <Fact label="Tier"><TierBadge tier={tierForScore(est.peakScore)} small /></Fact>
          <Fact label="Working strength">{est.estStrength ? fmtWeight(est.estStrength.value, sys, 0) : "—"}</Fact>
          <Fact label="Vs your build">{pctLabel(est.percentileRaw)} percentile</Fact>
          <Fact label="Confidence"><ConfidenceMeter confidence={est.confidence} /></Fact>
        </>
      ) : null}
      {builders && <Fact label="Built by">{builders}</Fact>}
      <p style={{ ...proseStyle, margin: "6px 0 0" }}>
        {tested
          ? "Inferred from your logged sets. Log more sets that train this muscle to sharpen it."
          : "Not tested. Log sets that train this muscle and Peak will infer its strength here."}
      </p>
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

export function FlatMap({ view, regions, gl, width, onPick }: { view: Side; regions: Region[]; gl: boolean; width: number | string; onPick?: (r: Region) => void }) {
  const g = view === "front" ? FRONT : BACK;
  const base = gl ? FIG_BODY : C.overlay;
  return (
    <svg viewBox={g.viewBox} style={{ width, display: "block" }} aria-hidden={!onPick}>
      <path d={g.silhouette} fill={base} />
      {regions.map((r) => g.muscles[r.id] && (
        <path
          key={r.id} d={g.muscles[r.id]} fill={r.score == null ? (gl ? FIG_UNTESTED : C.ghost) : (gl ? figColor : heat)(r.score)} stroke={base} strokeWidth={4}
          {...(onPick && {
            // Outline only, so a muscle with no score can't pass for a weak one.
            ...(r.score == null && { fill: base, stroke: C.ghost }),
            role: "button", tabIndex: 0, style: { cursor: "pointer" },
            "aria-label": `${r.label}, ${r.score == null ? "no score yet" : `rank ${gradeOf(r.score)}, ${r.score}`}`,
            onClick: () => onPick(r),
            onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(r); } },
          })}
        />
      ))}
    </svg>
  );
}

// Small flat map: the overview of one side, and the switch to it.
function MiniMap({ view, regions, on, onClick }: { view: Side; regions: Region[]; on: boolean; onClick: () => void }) {
  return (
    <button className="pk-press" onClick={onClick} aria-pressed={on} style={{ border: "none", background: "transparent", padding: 0, cursor: "default", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <span style={{ opacity: on ? 1 : 0.55 }}><FlatMap view={view} regions={regions} gl width={36} /></span>
      <span style={{ fontSize: 13, fontWeight: on ? 600 : 400, color: on ? C.ink : C.inkWorn }}>{view === "front" ? "Front" : "Back"}</span>
    </button>
  );
}

/** Strong and weak points on You: both sides in rank colours, then the ends of the list.
 *  Any muscle opens the Strength page at that muscle. */
export function MuscleMap() {
  const s = usePeak();
  const regions = useMemo(() => toRegions(s.data.muscleEstimates), [s.data.muscleEstimates]);
  const open = (r: Region) => s.set({ ...selecting(r), statOpen: "strength", statMuscles: true });
  const tested = regions.filter((r) => r.score != null);
  const missing = regions.length - tested.length;
  const { strongest, weakest } = strongestWeakest(tested);
  return (
    <Section name="Strong and weak points">
      <div style={{ display: "flex", justifyContent: "center", gap: 20, margin: "0 -24px", padding: "20px 24px 16px", background: C.panel }}>
        {(["front", "back"] as const).map((view) => (
          <div key={view} style={{ width: 150 }}>
            <FlatMap view={view} regions={regions} gl={false} width="100%" onPick={open} />
            <div style={{ ...labelStyle, textAlign: "center", marginTop: 8 }}>{view === "front" ? "Front" : "Back"}</div>
          </div>
        ))}
      </div>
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
      {missing > 0 && (
        <p style={{ ...labelStyle, display: "flex", alignItems: "baseline", gap: 8, margin: "12px 0 0" }}>
          <span aria-hidden style={{ width: 9, height: 9, boxSizing: "border-box", flexShrink: 0, borderRadius: 2, border: `1.5px solid ${C.ghost}` }} />
          {tested.length === 0 ? "No muscle has a score yet. Log a few gym sets and they fill in here."
            : `${missing} ${missing === 1 ? "muscle has" : "muscles have"} no score yet. Log sets that train ${missing === 1 ? "it" : "them"}.`}
        </p>
      )}
    </Section>
  );
}

// ── History: small multiples, what moved, lift curves ─────────────────────────
const bare: React.CSSProperties = { border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: "inherit", color: C.ink };

function Snapshots({ snaps, on, gl, onPick }: { snaps: MuscleSnapshot[]; on: number; gl: boolean; onPick: (i: number) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4, marginTop: 16 }}>
      {snaps.map((n, i) => {
        const regions = toRegions(n.estimates);
        return (
          <button key={n.date} className="pk-press" onClick={() => onPick(i)} aria-pressed={i === on} style={{ ...bare, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "8px 0", borderRadius: 6, background: i === on ? (gl ? C.overlay : C.raised) : "transparent" }}>
            <span style={{ display: "flex", gap: 4 }}>
              <FlatMap view="front" regions={regions} gl={gl} width={34} />
              <FlatMap view="back" regions={regions} gl={gl} width={34} />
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
          <span style={{ width: 92, flexShrink: 0, color: C.inkDust }}>{muscleName(r.muscleGroup)}</span>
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
          Newly tested: {newlyTested.map((g) => muscleName(g).toLowerCase()).join(", ")}.
        </p>
      )}
    </Section>
  );
}

// Three or four round gridline values around the data.
function ticksFor(min: number, max: number): number[] {
  const mag = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, max - min))) - 1);
  for (const m of [1, 2, 5, 10, 20, 50]) {
    const step = m * mag;
    const a = Math.floor(min / step);
    const b = Math.max(Math.ceil(max / step), a + 2);
    if (b - a <= 3) return Array.from({ length: b - a + 1 }, (_, i) => (a + i) * step);
  }
  return [min, max];
}

const shortDate = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const axisText: React.CSSProperties = { ...nums, fontSize: 13, fill: C.inkWorn };

// Per-session dots on a smoothed line; the projection is a ghost dashed line.
function LiftChart({ curve, sys, onOpen }: { curve: LiftCurve; sys: UnitSystem; onOpen: () => void }) {
  const { points, projection, loaded } = curve;
  const val = (v: number) => (loaded ? kgToDisplay(v, sys, 1) : v);
  const unit = loaded ? weightUnit(sys) : "reps";
  const best = Math.round(Math.max(...points.map((p) => val(p.value))));

  const W = 342, H = 96, L = 32, R = W - 6;
  const all = projection ? [...points, projection] : points;
  const ticks = ticksFor(Math.min(...all.map((p) => val(p.value))), Math.max(...all.map((p) => val(p.value))));
  const t0 = Date.parse(points[0].date);
  const t1 = Date.parse(all[all.length - 1].date);
  const x = (date: string) => L + 6 + ((Date.parse(date) - t0) / Math.max(1, t1 - t0)) * (R - L - 6);
  const y = (v: number) => H - 6 - ((v - ticks[0]) / (ticks[ticks.length - 1] - ticks[0])) * (H - 12);
  const xy = points.map((p) => [x(p.date), y(val(p.value))]);
  // Flat tangents at each session: smooth, and never above or below what was lifted.
  const path = xy.map(([px, py], i) => {
    if (!i) return `M${px} ${py}`;
    const [qx, qy] = xy[i - 1];
    const mid = (qx + px) / 2;
    return `C${mid} ${qy} ${mid} ${py} ${px} ${py}`;
  }).join("");
  const [lastX, lastY] = xy[xy.length - 1];

  return (
    <button className="pk-press" onClick={onOpen} style={{ ...bare, display: "block", width: "100%", textAlign: "left" }}>
      <span style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>{curve.name} <span aria-hidden style={{ color: C.inkWorn, fontWeight: 400 }}>›</span></span>
        <span style={{ ...nums, whiteSpace: "nowrap", fontSize: 17, fontWeight: 600 }}>
          {best}<span style={{ fontSize: 14, fontWeight: 500, color: C.inkDust }}>&nbsp;{unit}</span>
        </span>
      </span>
      <span style={{ ...labelStyle, ...nums, display: "block", marginTop: 2 }}>
        {loaded ? "Best estimated 1RM" : "Best set"}
        {projection && `, about ${Math.round(val(projection.value))} ${unit} in a month at this pace`}
      </span>
      <svg viewBox={`0 0 ${W} ${H + 18}`} width="100%" style={{ display: "block", marginTop: 6 }}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W} y1={y(t)} y2={y(t)} stroke={C.ghost} strokeWidth={1} opacity={0.6} />
            <text x={0} y={y(t) + 4} style={axisText}>{t}</text>
          </g>
        ))}
        {projection && (
          <line x1={lastX} y1={lastY} x2={x(projection.date)} y2={y(val(projection.value))} stroke={C.inkWorn} strokeWidth={1.5} strokeDasharray="3 4" />
        )}
        <path d={path} fill="none" stroke={C.ink} strokeWidth={1.5} />
        {xy.slice(0, -1).map(([px, py], i) => <circle key={i} cx={px} cy={py} r={2.5} fill={C.ink} />)}
        <circle cx={lastX} cy={lastY} r={4.5} fill={C.accent} stroke={C.ground} strokeWidth={1.5} />
        <text x={L} y={H + 14} style={axisText}>{shortDate(t0)}</text>
        {lastX - L > 90 && (
          <text x={lastX} y={H + 14} textAnchor={projection ? "middle" : "end"} style={axisText}>{shortDate(Date.parse(points[points.length - 1].date))}</text>
        )}
        {projection && <text x={W} y={H + 14} textAnchor="end" style={axisText}>{shortDate(t1)}</text>}
      </svg>
    </button>
  );
}

// ── Composition: one lead figure, grouped secondary figures, the ideal range ──
export function CompositionSection() {
  const s = usePeak();
  const comp = s.data.biometric?.latestComposition;
  const edit = () => s.set({ benchOpen: true, benchLeaf: "body_composition.ffmi" });
  const known = !!comp?.ffmi && !!comp.bodyFatPct;
  return (
    <Section name="Composition" aside={known ? <GhostButton onClick={edit} style={{ margin: "-6px 0" }}>Update</GhostButton> : "not ranked"}>
      {known ? (
        <Composition comp={comp} sys={s.data.unitSystem} />
      ) : (
        <>
          <p style={{ ...proseStyle, margin: "0 0 12px" }}>
            Add your weight and body fat to see your lean mass and a healthy weight range. It never changes a rank.
          </p>
          <GhostButton onClick={edit}>Add weight and body fat</GhostButton>
        </>
      )}
    </Section>
  );
}

function Composition({ comp, sys }: { comp: CompositionSnapshot; sys: ReturnType<typeof usePeak>["data"]["unitSystem"] }) {
  if (!comp.ffmi || !comp.bodyFatPct) return null;
  const ffmiPeak = peakScoreFromPercentile(comp.ffmiPercentile ?? null);
  const band = comp.bandDefinition;
  const ideal = comp.derivedIdealWeight;

  return (
    <>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={heroNum(40)}>{comp.ffmi.value.toFixed(1)}</span>
        <span style={unitStyle}>FFMI, kg/m²</span>
      </div>
      <div style={{ ...labelStyle, marginTop: 6 }}>Lean mass for your height, Peak's muscularity signal</div>
      <div style={{ marginTop: 12 }}>
        <Fact label="FFMI score">{score100(ffmiPeak)} / 100 · {pctLabel(comp.ffmiPercentile ?? null)} vs all</Fact>
        <Fact label="Tier"><TierBadge tier={tierForScore(ffmiPeak)} small /></Fact>
        <Fact label="Confidence"><ConfidenceMeter confidence={comp.provenance.confidence} /></Fact>
        <Fact label="Body fat">
          {comp.bodyFatPct.value.toFixed(0)}%
          {comp.bfBand && (
            <span style={{ marginLeft: 12, color: C.inkDust, display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Dot color={BAND_TONE[comp.bfBand]} />{BAND_LABEL[comp.bfBand]}
            </span>
          )}
        </Fact>
        <Fact label="Lean mass">{comp.leanMass ? `${kgToDisplay(comp.leanMass.value, sys, 0)} ${weightUnit(sys)}` : "—"}</Fact>
      </div>

      {band && comp.bfBand && (
        <div style={{ marginTop: 12 }}>
          <BfBandBar band={band} bf={comp.bodyFatPct.value / 100} current={comp.bfBand} />
          <p style={{ ...labelStyle, margin: "8px 0 0", maxWidth: "46ch" }}>
            Scored against a healthy target band, never "leaner is always better". Don't go below the essential floor.
          </p>
        </div>
      )}

      {ideal && (
        <p style={proseStyle}>
          Ideal weight{" "}
          <span style={{ ...nums, color: C.ink }}>
            {kgToDisplay(ideal.low.value, sys, 0)}–{kgToDisplay(ideal.high.value, sys, 0)} {weightUnit(sys)}
          </span>
          . It rises with muscle: a target, never a judgment.
        </p>
      )}
    </>
  );
}

// Body-fat bands on one track: your band reads brighter, the white tick is the
// essential floor, the coral tick is you.
function BfBandBar({ band, bf, current }: { band: BandDefinition; bf: number; current: BfBand }) {
  const order: BfBand[] = ["essential", "athletic", "fitness", "average", "high"];
  const lo = band.edges.essential[0];
  const hi = band.edges.high[1];
  const span = Math.max(0.0001, hi - lo);
  const pos = (v: number) => Math.max(0, Math.min(100, ((v - lo) / span) * 100));
  const tick = (left: number, background: string) => (
    <div style={{ position: "absolute", left: `calc(${left}% - 1px)`, top: -4, width: 2, height: 14, background }} />
  );

  return (
    <div>
      <div style={{ position: "relative", height: 6 }}>
        {order.map((b) => {
          const [e0, e1] = band.edges[b];
          const width = pos(e1) - pos(e0);
          return <div key={b} style={{ position: "absolute", left: `${pos(e0)}%`, width: `calc(${width}% - 2px)`, height: 6, borderRadius: 3, background: b === current ? C.inkWorn : C.ghost }} />;
        })}
        {tick(pos(band.essentialFloorBf), C.ink)}
        {tick(pos(bf), C.accent)}
      </div>
      <div style={{ ...labelStyle, display: "flex", justifyContent: "space-between", marginTop: 8 }}>
        {order.map((b) => <span key={b} style={{ color: b === current ? C.ink : undefined }}>{BAND_LABEL[b]}</span>)}
      </div>
      <div style={{ ...labelStyle, ...nums, display: "flex", justifyContent: "space-between", marginTop: 4 }}>
        <span>Floor {Math.round(band.essentialFloorBf * 100)}%</span>
        <span style={{ color: C.ink }}>You {Math.round(bf * 100)}%</span>
      </div>
    </div>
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
