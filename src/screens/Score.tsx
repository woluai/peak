// Peak — Score sections (§2.6, §4.5): the soul of the product, shown on the Body tab.
// ScoreHero renders the build-relative headline (or per-leaf tier placements when the
// MIN_HEADLINE floor isn't met); CapabilityTree renders the tested-dimension dot plot
// and the dimension → sub-category → leaf tree with per-leaf provenance + confidence
// and Test prompts for untested leaves. Both sit inside Body's page gutter.

import { useMemo } from "react";
import { usePeak } from "../store";
import type { DimensionRollup, SubcategoryRollup } from "../engine/rollup";
import type { CapabilityLeaf, ConsistencyTrack, Headline, LeafScore } from "../types";
import { DIM_META, SUBCAT_LABEL, leavesForSubcategory, LEAF_BY_ID } from "../data/capabilityTree";
import { BENCHMARK_BY_LEAF } from "../data/benchmarks";
import { fmtHeight } from "../units";
import { C } from "../theme";
import { figColor } from "../viz/fit/muscleFigure";
import {
  ConfidenceMeter,
  GhostButton,
  Row,
  Section,
  SourceTag,
  TierBadge,
  heroNum,
  labelStyle,
  nums,
  pct100,
  pctLabel,
  proseStyle,
  score100,
  tierForScore,
  unitStyle,
} from "../components/ui";

const metaStyle = { ...proseStyle, margin: "6px 0 0" };
const starterLeaves = ["strength.bench_1rm", "muscular_endurance.pushups_max", "aerobic.5k"];

/** One 26px dot-plot row: name, ghost track, a dot at the score, then the number. */
export function DotRow({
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
      style={{ display: "flex", alignItems: "center", height: 26, fontSize: 12, cursor: onClick ? "pointer" : undefined }}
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

/** Body tab, top: the build-relative headline, or per-leaf placements until enough is tested. */
export function ScoreHero() {
  const s = usePeak();
  const { headline } = s.derived;
  const { leafScores, consistency, biometric } = s.data;

  const build = biometric?.build;
  const cohortLabel = build
    ? `vs ${build.sex === "unspecified" ? "your build" : build.sex + "s"}, ${fmtHeight(build.heightCm, s.data.unitSystem)}, ${build.ageYears}`
    : null;

  // The tested leaves, for the per-leaf placement fallback.
  const testedLeafScores = useMemo(
    () =>
      Object.values(leafScores)
        .filter((ls): ls is LeafScore => ls.percentileRaw != null)
        .sort((a, b) => (b.percentileRaw as number) - (a.percentileRaw as number)),
    [leafScores],
  );

  return headline.rendered ? (
    <HeadlineHero headline={headline} consistency={consistency} cohortLabel={cohortLabel} />
  ) : (
    <PlacementHero
      leafScores={testedLeafScores}
      needed={Math.max(0, 3 - headline.testedLeaves)}
      cohortLabel={cohortLabel}
      consistency={consistency}
      onTest={(leafId) => s.set({ benchOpen: true, benchLeaf: leafId })}
    />
  );
}

// Momentum/streak measures consistency, not how good you are (SPEC §2.7), so it stays a
// separate line under the score.
function Momentum({ consistency }: { consistency: ConsistencyTrack }) {
  return (
    <div style={metaStyle}>
      Momentum {Math.round(consistency.momentum * 100)}% · {consistency.currentStreakDays}-day streak · kept apart from your score
    </div>
  );
}

function HeadlineHero({
  headline,
  consistency,
  cohortLabel,
}: {
  headline: Headline;
  consistency: ConsistencyTrack;
  cohortLabel: string | null;
}) {
  const coverage = Math.round(headline.coverage * 100);
  return (
    <div style={{ marginTop: 24 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
        <span style={heroNum(72)}>{score100(headline.peakScore)}</span>
        <span style={unitStyle}>/ 100</span>
      </div>
      <div style={{ ...labelStyle, marginTop: 6 }}>Peak Score · how close you are to your trained ceiling</div>
      <div style={{ ...metaStyle, marginTop: 10 }}>
        {cohortLabel && `${cohortLabel} · `}
        {coverage}% of your picture mapped ·{" "}
        <span style={{ color: C.accent }}>★</span> {headline.peakBadges} peak {headline.peakBadges === 1 ? "capability" : "capabilities"}
      </div>
      <Momentum consistency={consistency} />
    </div>
  );
}

// Fewer than MIN_HEADLINE_LEAVES (§4.5).
function PlacementHero({
  leafScores,
  needed,
  cohortLabel,
  consistency,
  onTest,
}: {
  leafScores: LeafScore[];
  needed: number;
  cohortLabel: string | null;
  consistency: ConsistencyTrack;
  onTest: (leafId: string) => void;
}) {
  return (
    <div style={{ marginTop: 24 }}>
      <div style={{ fontSize: 15, lineHeight: "22px", color: C.ink, maxWidth: "34ch" }}>
        {needed > 0
          ? `Test ${needed} more ${needed === 1 ? "capability" : "capabilities"} to see your Peak Score.`
          : "Almost there. Keep testing to see your Peak Score."}
      </div>
      <div style={{ ...labelStyle, marginTop: 6 }}>It appears once you've tested 3 capabilities across 2 dimensions.</div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
        {starterLeaves.map((leafId) => (
          <GhostButton key={leafId} onClick={() => onTest(leafId)}>
            {LEAF_BY_ID[leafId]?.label ?? leafId}
          </GhostButton>
        ))}
      </div>

      {leafScores.length > 0 && (
        <div style={{ marginTop: 20 }}>
          {cohortLabel && <div style={{ ...labelStyle, marginBottom: 6 }}>Toward your peak, {cohortLabel}</div>}
          {leafScores.map((ls) => (
            <Row key={ls.leafId}>
              <span style={{ flex: 1, minWidth: 0 }}>{LEAF_BY_ID[ls.leafId]?.label ?? ls.leafId}</span>
              <TierBadge tier={tierForScore(ls.peakScore)} small />
              <span style={labelStyle}>{pctLabel(ls.percentileRaw)} vs all</span>
              <span style={{ ...nums, width: 24, textAlign: "right" }}>{score100(ls.peakScore)}</span>
            </Row>
          ))}
        </div>
      )}

      {consistency.momentum > 0 || consistency.currentStreakDays > 0 ? <Momentum consistency={consistency} /> : null}
    </div>
  );
}

/** Body tab, bottom: tested dimensions, the dimension → leaf tree and the methodology note. */
export function CapabilityTree() {
  const s = usePeak();
  const { dimensions } = s.derived;
  const { leafScores } = s.data;

  // Performed dimensions only (consistency is not in `dimensions`, but guard anyway).
  const performed = dimensions.filter((d) => d.dimension !== "consistency");
  const tested = performed
    .filter((d) => d.percentile != null)
    .sort((a, b) => (b.peakScore ?? 0) - (a.peakScore ?? 0));

  return (
    <Section name="Capabilities" aside="0 – 100 of your ceiling">
      {tested.length > 0 && (
        <div style={{ marginBottom: 20 }}>
          {tested.map((d) => (
            <DotRow
              key={d.dimension}
              label={d.label}
              score={pct100(d.peakScore)}
              value={score100(d.peakScore)}
              selected={s.selDimension === d.dimension}
              onClick={() => s.selectDimension(d.dimension)}
            />
          ))}
        </div>
      )}

      {performed.map((d) => (
        <DimensionRow
          key={d.dimension}
          dim={d}
          expanded={s.selDimension === d.dimension}
          onToggle={() => s.selectDimension(s.selDimension === d.dimension ? null : d.dimension)}
          leafScores={leafScores}
          onTest={(leafId) => s.set({ benchOpen: true, benchLeaf: leafId })}
        />
      ))}

      <p style={{ ...labelStyle, margin: "20px 0 0", maxWidth: "52ch" }}>
        Strength uses height-conditioned population data; your bodyweight is deliberately excluded. Every score is
        labelled with its data source. Coverage is shown beside your score, never folded into it.
      </p>
    </Section>
  );
}

function DimensionRow({
  dim,
  expanded,
  onToggle,
  leafScores,
  onTest,
}: {
  dim: DimensionRollup;
  expanded: boolean;
  onToggle: () => void;
  leafScores: Record<string, LeafScore>;
  onTest: (leafId: string) => void;
}) {
  const tested = dim.percentile != null;

  return (
    <div>
      <Row onClick={onToggle}>
        <span style={{ flex: 1, minWidth: 0, fontWeight: expanded ? 600 : 400 }}>{dim.label}</span>
        <span style={labelStyle}>{dim.testedLeaves} of {dim.eligibleLeaves} tested</span>
        <span style={{ ...nums, width: 24, textAlign: "right", color: tested ? C.ink : C.inkWorn }}>{score100(dim.peakScore)}</span>
        <span aria-hidden style={{ width: 8, color: C.inkWorn, transform: expanded ? "rotate(90deg)" : "none" }}>›</span>
      </Row>

      {expanded && (
        <div style={{ padding: "0 0 16px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            <TierBadge tier={tierForScore(dim.peakScore)} small />
            {tested && <span style={labelStyle}>{pctLabel(dim.percentile)} vs all</span>}
            {tested && <ConfidenceMeter confidence={dim.confidence} />}
            {DIM_META[dim.dimension]?.lowConfidence && <span style={labelStyle}>Low confidence, thin norms</span>}
          </div>
          {dim.subcats.map((sc) => (
            <SubcategoryBlock key={sc.subCategory} sub={sc} leafScores={leafScores} onTest={onTest} />
          ))}
        </div>
      )}
    </div>
  );
}

function SubcategoryBlock({
  sub,
  leafScores,
  onTest,
}: {
  sub: SubcategoryRollup;
  leafScores: Record<string, LeafScore>;
  onTest: (leafId: string) => void;
}) {
  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ ...labelStyle, display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
        <span>{SUBCAT_LABEL[sub.subCategory] ?? sub.subCategory}</span>
        {sub.peakScore != null && <span style={nums}>{score100(sub.peakScore)}</span>}
      </div>
      {leavesForSubcategory(sub.subCategory).map((leaf) => (
        <LeafRow key={leaf.id} leaf={leaf} score={leafScores[leaf.id]} onTest={onTest} />
      ))}
    </div>
  );
}

function LeafRow({
  leaf,
  score,
  onTest,
}: {
  leaf: CapabilityLeaf;
  score: LeafScore | undefined;
  onTest: (leafId: string) => void;
}) {
  if (score == null || score.percentileRaw == null) {
    // A Test button for direct leaves with a protocol; inferred muscle leaves need training.
    return (
      <Row>
        <span style={{ flex: 1, minWidth: 0, color: C.inkWorn }}>{leaf.label}</span>
        {BENCHMARK_BY_LEAF[leaf.id] && leaf.kind !== "inferred" ? (
          <GhostButton onClick={() => onTest(leaf.id)}>Test</GhostButton>
        ) : (
          <span style={labelStyle}>Inferred from logged sets</span>
        )}
      </Row>
    );
  }

  return (
    <div style={{ paddingBottom: 8 }}>
      <DotRow
        label={score.isPeak ? `★ ${leaf.label}` : leaf.label}
        score={pct100(score.peakScore)}
        value={score100(score.peakScore)}
      />
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
        <TierBadge tier={tierForScore(score.peakScore)} small />
        <ConfidenceMeter confidence={score.confidence} />
        <span style={labelStyle}>{pctLabel(score.percentileRaw)} vs all</span>
        {score.distributionSource && <SourceTag provenance={score.distributionSource} />}
      </div>
    </div>
  );
}
