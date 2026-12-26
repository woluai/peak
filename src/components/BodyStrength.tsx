// Peak — strength on the body: the flat front and back map in rank colours, which replays past
// weeks, the selected muscle, then every muscle by score. It sits on the Strength page; the
// strong and weak points version of the map sits on You.
import { useEffect, useMemo, useRef, useState } from "react";
import { usePeak } from "../store";
import { C, heat } from "../theme";
import { Info, Section, labelStyle, nums, pct100, proseStyle } from "./ui";
import { muscleSnapshots, strongestWeakest, type MuscleSnapshot } from "../engine/bodyHistory";
import { Delta, Mark, R } from "./game";
import { RowText, plain } from "./list";
import { Icon, IconButton } from "./Icon";
import { liftText } from "./Standards";
import { gradeOf } from "../engine/game";
import { bodyweightOf, muscleRanks } from "../engine/ranks";
import { nowISO } from "../utils/date";
import { FRONT, BACK } from "../data/bodyGeometry";
import { MUSCLE_TO_SVG } from "../data/muscleMap";
import { ALL_MUSCLES } from "../data/capabilityTree";
import { MUSCLE_LIFT } from "../data/distributions/strength";
import { EXERCISE_BY_ID } from "../data/exercises";
import { muscleLabel } from "../data/exerciseCatalog";
import type { MuscleGroup, PeakData } from "../types";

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
  const block = useRef<HTMLDivElement>(null);

  // ── history ────────────────────────────────────────────────────────────────
  const snaps = useMemo(() => muscleSnapshots(data, nowISO()), [data]);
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
  const was = useMemo(() => (hasHistory ? new Map(toRegions(snaps[0].estimates).map((r) => [r.id, r.score])) : null), [snaps]);
  const sel = shownRegions.find((r) => r.id === s.selMuscle);
  // From the list the block above may be off screen.
  const pick = (r: Region) => {
    s.selectMuscle(r.id);
    requestAnimationFrame(() => block.current?.scrollIntoView({ block: "nearest" }));
  };

  return (
    <Section name="Muscles" top={48} aside={hasHistory && <IconButton name="play" size={20} label={`Play the last ${snaps[0].weeksAgo} weeks`} onClick={() => { setAt(0); setPlaying(true); }} />}>
      <BodyPair regions={shownRegions} selected={s.selMuscle} onPick={(r) => s.selectMuscle(r.id)} />
      {hasHistory && <Snapshots snaps={snaps} on={past ? at! : snaps.length - 1} onPick={(i) => { setPlaying(false); show(i); }} />}
      <div ref={block}>{sel && <Selected sel={sel} estimates={shown} past={!!past} />}</div>
      {/* Those with no score come last, two to a line. */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 32, marginTop: 12 }}>
        {regions.map((r) => {
          const before = was?.get(r.id);
          return (
            <button key={r.id} type="button" className="pk-press" aria-pressed={r.id === s.selMuscle} onClick={() => pick(r)} style={{ ...plain, ...nums, gridColumn: r.score == null ? undefined : "1 / -1", display: "flex", alignItems: "center", height: 40, fontSize: 16 }}>
              <R g={r.score == null ? null : gradeOf(r.score)} style={{ width: 27 }} />
              <span style={{ fontWeight: r.id === s.selMuscle ? 600 : 430, color: r.score == null ? C.inkDust : C.ink }}>{r.label}</span>
              {was && r.score != null && before !== r.score && <span style={{ marginLeft: 8 }}><Delta now={r.score} was={before ?? null} /></span>}
              <span style={{ marginLeft: "auto", fontWeight: 600 }}>{r.score}</span>
            </button>
          );
        })}
      </div>
    </Section>
  );
}

/** The muscle picked on the map or the list: its letter, score and the lift it comes from, which it opens. */
function Selected({ sel, estimates, past }: { sel: Region; estimates: PeakData["muscleEstimates"]; past: boolean }) {
  const s = usePeak();
  const { biometric, unitSystem: sys } = s.data, build = biometric?.build;
  const r = past ? undefined : muscleRanks(s.derived.lifts)[sel.group];
  const lift = EXERCISE_BY_ID[r?.exerciseId ?? (sel.score != null ? estimates[sel.group]?.exerciseId : MUSCLE_LIFT[sel.group]) ?? ""];
  const sub = !lift ? (sel.score == null ? "No standard" : null)
    : sel.score == null ? `No rank yet: ${lift.name.toLowerCase()}`
    : r && build ? `${lift.name} · ${liftText(lift, r.kg, bodyweightOf(build), sys)}` : lift.name;

  return (
    <button type="button" className="pk-press" disabled={!lift} onClick={() => lift && s.set({ exDetail: { kind: "strength", exerciseId: lift.id } })} style={{ ...plain, display: "flex", alignItems: "center", gap: 14, width: "100%", minHeight: 48, marginTop: 16 }}>
      <Mark g={sel.score == null ? null : gradeOf(sel.score)} size={34} style={{ width: 28 }} />
      <RowText title={sel.label} sub={sub} />
      <span style={{ ...nums, fontSize: 22, fontWeight: 600 }}>{sel.score}</span>
      {lift && <span style={{ color: C.ghost, marginRight: -5 }}><Icon name="right" size={20} /></span>}
    </button>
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
    <div style={{ display: "flex", justifyContent: "center", gap: 20, margin: "0 -24px", padding: "20px 24px", background: C.panel }}>
      {(["front", "back"] as const).map((view) => (
        <div key={view} role="group" aria-label={view === "front" ? "Front" : "Back"} style={{ width: 150 }}>
          <FlatMap view={view} regions={regions} width="100%" selected={selected} onPick={onPick} />
        </div>
      ))}
    </div>
  );
}

/** Strong and weak points on You: both sides in rank colours, then the ends of the list.
 *  Any muscle opens the Strength page at that muscle. */
export function MuscleMap() {
  const s = usePeak();
  const regions = useMemo(() => toRegions(s.data.muscleEstimates), [s.data.muscleEstimates]);
  const open = (r: Region) => s.set({ selMuscle: r.id, statOpen: "strength", statMuscles: true });
  const { strongest, weakest } = strongestWeakest(regions.filter((r) => r.score != null));
  return (
    <Section name="Muscles" aside={<Info title="Muscles"><p style={{ ...proseStyle, margin: 0 }}>A muscle takes the rank of the best lift that leads with it. An outline has no rank yet, or no lift with a standard to rank it by.</p></Info>}>
      <BodyPair regions={regions} onPick={open} />
      {strongest.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 32, marginTop: 16 }}>
          {([["Strongest", strongest], ["Weakest", weakest]] as const).map(([name, list]) => (
            <div key={name}>
              <div style={labelStyle}>{name}</div>
              {list.map((r) => (
                <button key={r.id} type="button" className="pk-press" onClick={() => open(r)} style={{ ...plain, ...nums, display: "flex", alignItems: "center", width: "100%", height: 36, fontSize: 16 }}>
                  <R g={gradeOf(r.score!)} style={{ width: 22 }} />
                  <span style={{ flex: 1 }}>{r.label}</span>
                  <span style={{ fontWeight: 600 }}>{r.score}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

// ── History: small multiples ──────────────────────────────────────────────────
function Snapshots({ snaps, on, onPick }: { snaps: MuscleSnapshot[]; on: number; onPick: (i: number) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4, marginTop: 16 }}>
      {snaps.map((n, i) => {
        const regions = toRegions(n.estimates);
        return (
          <button key={n.date} type="button" className="pk-press" onClick={() => onPick(i)} aria-label={n.label} aria-pressed={i === on} style={{ ...plain, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "8px 0", borderRadius: 6, background: i === on ? C.raised : "transparent" }}>
            <span style={{ display: "flex", gap: 4 }}>
              <FlatMap view="front" regions={regions} width={34} />
              <FlatMap view="back" regions={regions} width={34} />
            </span>
            <span style={{ ...labelStyle, ...nums, color: n.weeksAgo === 0 ? C.accent : i === on ? C.ink : C.inkWorn, fontWeight: i === on ? 600 : 400 }}>{n.weeksAgo ? `${n.weeksAgo} wk` : "Now"}</span>
          </button>
        );
      })}
    </div>
  );
}
