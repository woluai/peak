// Peak — COACH tab (was the Improve screen; §1.2 "how do I get better" + §2.6.1 + §5.6).
//   Top opportunities (weakest tested leaves = most efficient path up),
//   coverage opportunities (high-value untested leaves), projections (proj/1),
//   and methodology transparency (§5.6 — the trust differentiator). Goals moved to Plan.
import { useMemo } from "react";
import { usePeak } from "../store";
import { SCREEN_STYLE, contentPad } from "./layoutPresets";
import { C, heat } from "../theme";
import {
  ScreenTitle, Section, Row, Dot, GhostButton, SourceTag, TierBadge,
  pctLabel, score100, tierForScore, nums, proseStyle, labelStyle,
} from "../components/ui";
import { LEAF_BY_ID, DIM_META, isLeafEnabled } from "../data/capabilityTree";
import { BENCHMARK_BY_LEAF } from "../data/benchmarks";
import type { LeafScore, Projection, MethodologyNote } from "../types";

export function projLabel(p: Projection): { text: string; color: string } {
  switch (p.state) {
    case "ok":
      return { text: `≈ ${p.etaWeeks.low}–${p.etaWeeks.high} wks${p.saturating ? " · slowing" : ""}`, color: C.positive };
    case "no_trend":
      return { text: "No current trend — keep logging", color: C.inkDust };
    case "insufficient_data":
      return { text: "Need more data to project", color: C.inkWorn };
  }
}

// The seed data cites spec sections ("§5.4"); drop those from anything shown.
const noRefs = (t: string) =>
  t.replace(/\s*\(§[\d.]*\d\)|,\s*§[\d.]*\d|§[\d.]*\d\s*/g, "");

export function Coach() {
  const s = usePeak();
  const { data } = s;

  const tested = useMemo(
    () => Object.values(data.leafScores).filter(
      (l): l is LeafScore => l.percentileRaw != null && isLeafEnabled(l.leafId),
    ),
    [data.leafScores],
  );

  // Weakest tested leaves → most efficient path up (§2.3).
  const weakest = useMemo(
    () => [...tested].sort((a, b) => (a.percentileRaw! - b.percentileRaw!)).slice(0, 4),
    [tested],
  );

  // High-value untested DIRECT leaves: has a benchmark protocol, not yet tested, not deferred.
  const untested = useMemo(() => {
    return Object.keys(BENCHMARK_BY_LEAF)
      .filter((leafId) => {
        const leaf = LEAF_BY_ID[leafId];
        if (!leaf || leaf.deferred || !isLeafEnabled(leafId)) return false;
        const ls = data.leafScores[leafId];
        return !ls || ls.percentileRaw == null;
      });
  }, [data.leafScores]);
  const coverage = untested.slice(0, 6);

  const openBench = (leafId: string) => s.set({ benchOpen: true, benchLeaf: leafId });
  const labelOf = (leafId: string) => LEAF_BY_ID[leafId]?.label ?? leafId;
  const dimOf = (leafId: string) => {
    const leaf = LEAF_BY_ID[leafId];
    return leaf ? DIM_META[leaf.dimension].label : "";
  };

  const top = weakest[0];
  const topProj = top ? projLabel(s.projectLeaf(top.leafId)) : null;

  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <ScreenTitle kicker="How to get better">Coach</ScreenTitle>

        {/* ── Lead: one sentence from the same data as the sections below ── */}
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 20 }}>
          <span style={{ position: "relative", top: -3, display: "inline-flex" }}>
            <Dot color={topProj?.color ?? C.inkWorn} />
          </span>
          <span style={{ fontSize: 20, lineHeight: "26px", fontWeight: 600, color: C.ink }}>
            {top ? `${labelOf(top.leafId)} is your fastest way up` : "Nothing to coach yet"}
          </span>
        </div>
        <p style={{ ...proseStyle, maxWidth: "36ch" }}>
          {topProj ? topProj.text : "Test two or three capabilities and the coach can point at your fastest way up."}
        </p>

        <Section name="Top opportunities" aside="fastest path up">
          {weakest.length === 0 ? (
            <p style={{ ...proseStyle, margin: 0 }}>Your weakest tested capabilities will be listed here.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
              {weakest.map((ls) => (
                <Opportunity
                  key={ls.leafId}
                  ls={ls}
                  label={labelOf(ls.leafId)}
                  dim={dimOf(ls.leafId)}
                  proj={projLabel(s.projectLeaf(ls.leafId))}
                  onRetest={BENCHMARK_BY_LEAF[ls.leafId] ? () => openBench(ls.leafId) : undefined}
                />
              ))}
            </div>
          )}
        </Section>

        {coverage.length > 0 && (
          <Section
            name="Untested"
            aside={untested.length > coverage.length ? `${coverage.length} of ${untested.length}` : untested.length}
          >
            {coverage.map((leafId) => (
              // The whole row opens the test; the button's click bubbles up to it.
              <Row key={leafId} onClick={() => openBench(leafId)} style={{ minHeight: 40 }}>
                <span style={{ flex: 1, minWidth: 0 }}>{labelOf(leafId)}</span>
                <span style={labelStyle}>{dimOf(leafId)}</span>
                <GhostButton>Test</GhostButton>
              </Row>
            ))}
          </Section>
        )}

        {/* ── Methodology transparency (§5.6) ── */}
        <Section name="How your scores are made">
          {s.derived.methodology.length === 0 ? (
            <p style={{ ...proseStyle, margin: 0 }}>
              Test or log something and the data behind each percentile is listed here.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
              {s.derived.methodology.map((note) => <Methodology key={note.distributionId} note={note} />)}
            </div>
          )}
          <p style={{ ...labelStyle, lineHeight: "16px", margin: "28px 0 0" }}>
            Composition percentiles draw on NHANES DEXA reference data; that dataset reflects an older population vintage,
            so we treat its band edges conservatively and show the caveat wherever it applies.
          </p>
        </Section>
      </div>
    </div>
  );
}

function Opportunity({ ls, label, dim, proj, onRetest }: {
  ls: LeafScore;
  label: string;
  dim: string;
  proj: { text: string; color: string };
  onRetest?: () => void;
}) {
  const score = Math.round((ls.peakScore ?? 0) * 100);
  // Lower confidence → wider stretch of track around the dot (same width as PercentileBar).
  const band = Math.round((1 - (ls.confidence ?? 0.6)) * 18);
  const lo = Math.max(0, score - band);
  const hi = Math.min(100, score + band);
  return (
    <div>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
        <span style={{ fontSize: 15, fontWeight: 600, color: C.ink }}>{label}</span>
        <TierBadge tier={tierForScore(ls.peakScore)} small />
      </div>
      <div style={{ ...nums, fontSize: 12, color: C.inkDust, marginTop: 2 }}>{dim} · {pctLabel(ls.percentileRaw)} percentile vs all</div>
      <div style={{ display: "flex", alignItems: "center", height: 26, marginTop: 4 }}>
        <div style={{ flex: 1, position: "relative", height: 10, margin: "0 4px" }}>
          <div style={{ position: "absolute", top: 4.5, left: 0, right: 0, height: 1, background: C.ghost }} />
          <div style={{ position: "absolute", top: 3, left: `${lo}%`, width: `${hi - lo}%`, height: 4, borderRadius: 2, background: C.hair }} />
          <div style={{ position: "absolute", top: 1, left: `calc(${score}% - 4px)`, width: 8, height: 8, borderRadius: "50%", background: heat(score) }} />
        </div>
        <span style={{ ...nums, width: 36, textAlign: "right", fontSize: 13, color: C.ink }}>{score100(ls.peakScore)}</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 32 }}>
        <span style={{ ...nums, display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: C.inkDust }}>
          <Dot color={proj.color} />{proj.text}
        </span>
        {onRetest && <GhostButton onClick={onRetest}>Re-test</GhostButton>}
      </div>
    </div>
  );
}

function Methodology({ note }: { note: MethodologyNote }) {
  const line = { fontSize: 13, lineHeight: "20px", margin: "6px 0 0" } as const;
  return (
    <div>
      {/* Source labels are whole sentences, so the tag flows after the text instead of squeezing it. */}
      <div style={{ fontSize: 15, lineHeight: "20px", fontWeight: 600, color: C.ink }}>
        {noRefs(note.dataSourceLabel)} <SourceTag provenance={note.provenance} />
      </div>
      {note.coldStartNote && <p style={{ ...line, color: C.caution }}>{noRefs(note.coldStartNote)}</p>}
      {note.assumptions.map((a, i) => (
        <p key={i} style={{ ...line, color: C.inkDust }}>{noRefs(a)}</p>
      ))}
    </div>
  );
}
