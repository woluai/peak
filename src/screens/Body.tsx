// Peak — BODY tab (§2.6 + §3 + §4.3), "Chalk on Iron".
//   ScoreHero, then the 3D figure as the lead visual (2D heat map without WebGL2),
//   the selected muscle, every muscle as a dot plot, composition, recovery and the
//   capability tree.
import { useMemo } from "react";
import { usePeak } from "../store";
import { SCREEN_STYLE, contentPad } from "./layoutPresets";
import { ScoreHero, CapabilityTree, DotRow } from "./Score";
import { C, heat, CAPABILITY_RAMP } from "../theme";
import {
  TierBadge, ScreenTitle, Section, Row, Dot, GhostButton, ConfidenceMeter,
  heroNum, unitStyle, labelStyle, proseStyle, nums, pctLabel, pct100, score100, tierForScore,
} from "../components/ui";
import { peakScoreFromPercentile, regionTrainingForGroup, computeRecovery, soreness, type RegionTrainingResult, type RecoverySnapshot } from "../engine";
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
import type { BfBand, BandDefinition, CompositionSnapshot, MuscleGroup, Session } from "../types";

const BAND_LABEL: Record<BfBand, string> = {
  essential: "Essential", athletic: "Athletic", fitness: "Fitness", average: "Average", high: "High",
};
// Status dot beside the band word (never colour alone).
const BAND_TONE: Record<BfBand, string> = {
  essential: C.caution, athletic: C.positive, fitness: C.positive, average: C.inkDust, high: C.caution,
};

// Checked once per page load; the probe context is released straight away.
let webgl2: boolean | undefined;
function hasWebGL2(): boolean {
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

export function Body() {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem;
  const comp = data.biometric?.latestComposition ?? null;
  const gl = hasWebGL2();
  const color = gl ? figColor : heat;

  // ── muscles ────────────────────────────────────────────────────────────────
  const regions = useMemo(() => {
    const byKey = new Map<string, Region>();
    for (const mg of ALL_MUSCLES) {
      const est = data.muscleEstimates[mg];
      const score = est && est.percentileRaw != null ? pct100(est.peakScore) : null;
      const { svgKeys: [id], label, view } = MUSCLE_TO_SVG[mg];
      const prev = byKey.get(id);
      if (!prev) byKey.set(id, { id, label: id === "delts" && score == null ? "Delts" : label, group: mg, score, view });
      else if (score != null && (prev.score == null || score > prev.score)) byKey.set(id, { ...prev, label, group: mg, score });
    }
    // Strongest first, untested last.
    return [...byKey.values()].sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  }, [data.muscleEstimates]);

  const sel = regions.find((r) => r.id === s.selMuscle) ?? null;
  const pick = (r: Region) => s.set({ selMuscle: r.id, ...(r.view === "both" ? {} : { bodyView: r.view }) });

  // Figure input: every group with an estimate is heated, the rest are greyed.
  const figure = useMemo(() => {
    const heatMap: Record<string, number> = {};
    const untested: string[] = [];
    for (const mg of ALL_MUSCLES) {
      const est = data.muscleEstimates[mg];
      for (const name of FIG_MUSCLES[mg]) {
        if (est && est.percentileRaw != null) heatMap[name] = est.peakScore ?? 0;
        else untested.push(name);
      }
    }
    return { heat: heatMap, untested };
  }, [data.muscleEstimates]);
  const selected = useMemo(() => {
    const key = s.selMuscle && SVG_TO_MUSCLE[s.selMuscle] ? s.selMuscle : null;
    return key ? ALL_MUSCLES.filter((mg) => MUSCLE_TO_SVG[mg].svgKeys.includes(key)).flatMap((mg) => FIG_MUSCLES[mg]) : [];
  }, [s.selMuscle]);

  const recovery = useMemo(() => computeRecovery(data, nowISO()), [data]);

  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <ScreenTitle kicker="Strength by muscle, against your own ceiling">Body</ScreenTitle>
        <ScoreHero />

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
            <div style={{ position: "absolute", top: 34, right: 0, width: 104, pointerEvents: "none" }}>
              <SelectedScore sel={sel} anyTested={regions.some((r) => r.score != null)} />
            </div>
            <div style={{ position: "absolute", right: 0, bottom: 6, display: "flex", gap: 14 }}>
              <MiniMap view="front" regions={regions} on={s.bodyView === "front"} onClick={() => s.set({ bodyView: "front" })} />
              <MiniMap view="back" regions={regions} on={s.bodyView === "back"} onClick={() => s.set({ bodyView: "back" })} />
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
              muscles={regions.map((r): BodyMuscle => ({ id: r.id, score: r.score ?? 0, untested: r.score == null }))}
              selected={s.selMuscle}
              onSelect={s.selectMuscle}
              view={s.bodyView}
            />
            <div style={{ marginTop: 16 }}>
              <SelectedScore sel={sel} anyTested={regions.some((r) => r.score != null)} />
            </div>
          </div>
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

        {/* ── Composition ── */}
        <Section name="Composition">
          {comp && comp.ffmi && comp.bodyFatPct ? (
            <Composition comp={comp} sys={sys} />
          ) : (
            <>
              <p style={{ ...proseStyle, margin: "0 0 12px" }}>
                Add your weight and body fat to see FFMI, your body-fat band and an ideal-weight range. Bodyweight never scores your strength.
              </p>
              <GhostButton onClick={() => s.set({ benchOpen: true, benchLeaf: "body_composition.ffmi" })}>Add composition</GhostButton>
            </>
          )}
        </Section>

        {/* ── Recovery → full-page Recovery view ── */}
        <Section name="Recovery">
          <RecoveryRow snap={recovery} onOpen={() => s.set({ recoveryOpen: true })} />
        </Section>

        <CapabilityTree />
      </div>
    </div>
  );
}

// The lead number beside the figure.
function SelectedScore({ sel, anyTested }: { sel: Region | null; anyTested: boolean }) {
  if (!sel) {
    return <div style={{ ...labelStyle, fontSize: 13, lineHeight: "20px" }}>{anyTested ? "Pick a muscle below" : "No muscle tested yet"}</div>;
  }
  return (
    <>
      <div style={{ fontSize: 13, color: C.inkDust }}>{sel.label}</div>
      {sel.score != null ? (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 4, marginTop: 6 }}>
            <span style={heroNum(56)}>{sel.score}</span>
            <span style={{ ...unitStyle, color: C.inkWorn }}>/ 100</span>
          </div>
          <div style={{ ...labelStyle, marginTop: 6 }}>of your ceiling</div>
        </>
      ) : (
        <div style={{ fontSize: 13, lineHeight: "20px", color: C.inkWorn, marginTop: 6 }}>not tested yet</div>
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
    <div style={{ marginTop: 16 }}>
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>{sel.label}</div>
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

// Small flat map: the overview of one side, and the switch to it.
function MiniMap({ view, regions, on, onClick }: { view: Side; regions: Region[]; on: boolean; onClick: () => void }) {
  const g = view === "front" ? FRONT : BACK;
  return (
    <button className="pk-press" onClick={onClick} aria-pressed={on} style={{ border: "none", background: "transparent", padding: 0, cursor: "default", display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg viewBox={g.viewBox} style={{ width: 36, display: "block", opacity: on ? 1 : 0.55 }}>
        <path d={g.silhouette} fill={FIG_BODY} />
        {regions.map((r) => g.muscles[r.id] && (
          <path key={r.id} d={g.muscles[r.id]} fill={r.score == null ? FIG_UNTESTED : figColor(r.score)} stroke={FIG_BODY} strokeWidth={4} />
        ))}
      </svg>
      <span style={{ fontSize: 11, fontWeight: on ? 600 : 400, color: on ? C.ink : C.inkWorn }}>{view === "front" ? "Front" : "Back"}</span>
    </button>
  );
}

// ── Composition: one lead figure, grouped secondary figures, the ideal range ──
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

// Body-fat bands on one track: your band reads brighter, the chalk tick is the
// essential floor, the cobalt tick is you.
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
function RecoveryRow({ snap, onOpen }: { snap: RecoverySnapshot; onOpen: () => void }) {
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
            <Row key={m.group} style={{ minHeight: 26, fontSize: 12 }}>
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
