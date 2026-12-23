// Peak — shared UI primitives + formatting helpers, (DESIGN.md):
// dark teal, soft white, coral for buttons and your own data, no cards-in-cards.
// Tab screens build on the helpers at the bottom (Section, StatusRow, Row, heroNum).

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type TextareaHTMLAttributes } from "react";
import { C, mono, radius } from "../theme";
import { TIER_LABEL, TIER_COLOR, TIER_BANDS } from "../constants";
import { Z_INDEX, ANIMATIONS } from "../constants/ui";
import type { TierId, CurveProvenance, UnitSystem } from "../types";
import { usePeak } from "../store";
import { clockToSec, secToClock, pad2 } from "../units";

/** Band a percentile [0,1] into its tier (half-open, lower-inclusive; §2.3). */
export function tierFromPct(p: number): TierId {
  for (const b of TIER_BANDS) if (p >= b.lo && p < b.hi) return b.tier;
  return "peak";
}

// ── Formatting ────────────────────────────────────────────────────────────────
/** 0.88 → "88th". Handles the awkward 11/12/13 → "th" and 21st/22nd/23rd. */
export function pctLabel(p: number | null): string {
  if (p == null) return "—";
  const n = Math.round(p * 100);
  const v = Math.max(1, Math.min(99, n));
  const t = v % 100;
  if (t >= 11 && t <= 13) return `${v}th`;
  switch (v % 10) {
    case 1: return `${v}st`;
    case 2: return `${v}nd`;
    case 3: return `${v}rd`;
    default: return `${v}th`;
  }
}

export const pct100 = (p: number | null): number => (p == null ? 0 : Math.round(p * 100));
export const tierLabel = (t: TierId | null): string => (t ? TIER_LABEL[t] : "Untested");
export const tierColor = (t: TierId | null): string => (t ? TIER_COLOR[t] : C.muted);

export function score100(p: number | null): string {
  return p == null ? "—" : String(Math.round(p * 100));
}

/** Tier for a Peak Score / rating value [0,1] (null-safe; same bands as percentile, §2.3).
 *  The app leads with the RATING, so badges/colors should band the rating, not the percentile. */
export const tierForScore = (score: number | null | undefined): TierId | null =>
  score == null ? null : tierFromPct(score);

// ── Card ──────────────────────────────────────────────────────────────────────
// A quiet raised surface for overlays and sheets. Tab screens separate
// groups with space and a Section title instead. `glow` is accepted and ignored
// (the No Glow Rule) so older call sites keep compiling.
export function Card({ children, style, onClick }: { children: ReactNode; style?: CSSProperties; onClick?: () => void; glow?: string }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: C.raised,
        borderRadius: radius.lg,
        padding: 16,
        ...(onClick ? { cursor: "pointer" } : {}),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ── Tier badge ──────────────────────────────────────────────────────────────
// A plain label with a ramp dot: tier is a capability mark, never a filled pill.
export function TierBadge({ tier, small }: { tier: TierId | null; small?: boolean }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: small ? 13 : 14, fontWeight: 500, color: tier ? C.inkDust : C.inkWorn, whiteSpace: "nowrap" }}>
      {tier === "peak" ? <span style={{ color: C.accent }}>★</span> : <Dot color={tier ? tierColor(tier) : C.ghost} />}
      {tierLabel(tier)}
    </span>
  );
}

// ── Percentile bar with confidence band (§2.4 — soft leaves show a wider band) ─
export function PercentileBar({
  percentile,
  confidence,
  color,
  height = 8,
}: {
  percentile: number | null;
  confidence?: number | null;
  color?: string;
  height?: number;
}) {
  const p = pct100(percentile);
  // Color by tier when no explicit color is given (untested → neutral).
  const col = color ?? (percentile == null ? C.muted : tierColor(tierFromPct(percentile)));
  // Confidence band half-width in percentile points: lower confidence → wider band.
  const conf = confidence ?? 0.6;
  const band = percentile == null ? 0 : Math.round((1 - conf) * 18);
  const lo = Math.max(0, p - band);
  const hi = Math.min(100, p + band);
  return (
    <div style={{ height, borderRadius: height / 2, background: C.fill, overflow: "hidden", position: "relative" }}>
      {percentile != null && band > 0 && (
        <div style={{ position: "absolute", left: `${lo}%`, width: `${hi - lo}%`, top: 0, bottom: 0, background: `${col}33` }} />
      )}
      <div style={{ position: "absolute", left: 0, width: `${p}%`, top: 0, bottom: 0, background: col, borderRadius: height / 2 }} />
    </div>
  );
}

// ── Stat tile ─────────────────────────────────────────────────────────────────
// One tile primitive with three layout variants, so the score/body tiles, the
// session-detail totals, and the live-session stat strip all share a def:
//   • "card"    (default) — score/body headline tiles: card bg, value over label.
//   • "totals"  — session-detail totals: line border, label over an ellipsised value.
//   • "compact" — live-session stat strip: inner bg, tighter radius/padding, `wide`.
// `accent` is an alias for `color` (the value color); whichever is set wins.
export function StatTile({
  value,
  label,
  color,
  accent,
  variant = "card",
  wide,
}: {
  value: ReactNode;
  label: string;
  color?: string;
  accent?: string;
  variant?: "card" | "totals" | "compact";
  wide?: boolean;
}) {
  const valColor = accent ?? color ?? C.ink;

  // Live-session strip: small Raised cells so the numbers hold their place.
  if (variant === "compact") {
    return (
      <div style={{ flex: wide ? 1.25 : 1, background: C.raised, borderRadius: radius.md, padding: "9px 11px" }}>
        <div style={{ fontSize: 19, fontWeight: 600, color: valColor, lineHeight: 1.1 }}>{value}</div>
        <div style={{ fontSize: 13, color: C.inkWorn, marginTop: 4 }}>{label}</div>
      </div>
    );
  }

  // "card" and "totals": no box, the value over a Label (no equal-size tile grids).
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      {variant === "totals" && <div style={{ fontSize: 13, color: C.inkWorn, marginBottom: 4 }}>{label}</div>}
      <div style={{ fontSize: 20, fontWeight: 600, color: valColor, lineHeight: 1.1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</div>
      {variant !== "totals" && <div style={{ fontSize: 13, color: C.inkWorn, marginTop: 4, lineHeight: 1.3 }}>{label}</div>}
    </div>
  );
}

// ── Section header ────────────────────────────────────────────────────────────
export function SectionTitle({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontSize: 16, fontWeight: 600, color: C.ink }}>{children}</div>
      {sub && <div style={{ fontSize: 14, lineHeight: "20px", color: C.inkDust, marginTop: 2, maxWidth: "46ch" }}>{sub}</div>}
    </div>
  );
}

/** Small sentence-case line above a title (no tracked uppercase eyebrows). */
export function Kicker({ children }: { children: ReactNode }) {
  return <div style={{ fontSize: 15, color: C.inkDust }}>{children}</div>;
}

// ── Screen title — the date/context line over a 28px title that heads each tab
//    screen (Today, Plan, Body, Coach). `aside` sits at the right of the top line. ─
export function ScreenTitle({ kicker, aside, children }: { kicker: ReactNode; aside?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 20 }}>
        <Kicker>{kicker}</Kicker>
        {aside}
      </div>
      <h1 style={{ fontSize: 28, lineHeight: "34px", fontWeight: 600, letterSpacing: "-0.01em", color: C.ink, margin: "6px 0 0" }}>{children}</h1>
    </>
  );
}

// ── Section header — the repeated Kicker + 8px spacer + SectionTitle(sub) triple
//    the screens inline (Body/Improve). When `kicker` is omitted this is just a
//    SectionTitle, so standalone titles can share the same component. Renders the
//    exact markup the screens used, so it's a pixel-for-pixel replacement. ───────
export function SectionHeader({ kicker, title, sub }: { kicker?: string; title: string; sub?: string }) {
  return (
    <>
      {kicker != null && (
        <>
          <Kicker>{kicker}</Kicker>
          <div style={{ height: 8 }} />
        </>
      )}
      <SectionTitle sub={sub}>{title}</SectionTitle>
    </>
  );
}

// ── Round 38×38 icon button — the back / overflow circle in full-page detail headers.
export function CircleButton({ children, onClick, ariaLabel }: { children: ReactNode; onClick: () => void; ariaLabel: string }) {
  return (
    <button
      onClick={onClick}
      aria-label={ariaLabel}
      className="pk-press"
      style={{ width: 36, height: 36, borderRadius: radius.md, border: "none", background: C.fill, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
    >
      {children}
    </button>
  );
}

// ── Streak badge (typographic, no emoji, no flame) ──
export function StreakBadge({ streak }: { streak: number }) {
  const lit = streak > 0;
  return (
    <span style={{
      width: 34, height: 34, borderRadius: 17, flexShrink: 0, boxSizing: "border-box",
      display: "flex", alignItems: "center", justifyContent: "center",
      border: `1.5px solid ${lit ? C.ink : C.ghost}`,
    }}>
      <span style={{ fontSize: 15, fontWeight: 600, color: lit ? C.ink : C.inkWorn }}>{streak}</span>
    </span>
  );
}

// Load-type flags share one neutral label style (no category colour, no caps).
const badgeStyle: CSSProperties = { fontSize: 13, fontWeight: 500, color: C.inkDust, background: C.fill, padding: "1px 6px", borderRadius: radius.sm, whiteSpace: "nowrap" };

// ── "Per arm" badge — flags a per-implement (dumbbell/kettlebell) lift. Canonical
//    style; the half-dozen call sites used to spell this inline with drifted px. ─
export function PerArmBadge() {
  return (
    <span style={badgeStyle}>
      Per arm
    </span>
  );
}

// ── "Bodyweight" badge — flags a calisthenics lift (load is the body itself, weight
//    cell is optional added plates). Mirrors PerArmBadge's style in the mint accent. ─
export function BodyweightBadge() {
  return (
    <span style={badgeStyle}>
      Bodyweight
    </span>
  );
}

// ── Buttons / inputs ────────────────────────────────────────────────────────
// Primary: coral, one per screen. Full width by default; `inline` is the small form
// that sits beside something.
export function PrimaryButton({ children, onClick, disabled, style, inline }: { children: ReactNode; onClick?: () => void; disabled?: boolean; style?: CSSProperties; inline?: boolean }) {
  return (
    <button
      className="pk-press"
      onClick={onClick}
      disabled={disabled}
      style={{
        width: inline ? "auto" : "100%",
        height: inline ? 40 : 52,
        padding: inline ? "0 18px" : "0 16px",
        fontSize: inline ? 15 : 16,
        fontWeight: 600,
        borderRadius: radius.md,
        border: "none",
        cursor: "pointer",
        background: disabled ? C.fill : C.action,
        color: disabled ? C.inkWorn : C.onAction,
        ...style,
      }}
    >
      {children}
    </button>
  );
}

// Quiet: a faint fill and white text, 36px. `color` is accepted and ignored
// (buttons don't carry category colour) so older call sites keep compiling.
export function GhostButton({ children, onClick, style }: { children: ReactNode; onClick?: () => void; color?: string; style?: CSSProperties }) {
  return (
    <button
      className="pk-press"
      onClick={onClick}
      style={{ height: 36, fontSize: 15, fontWeight: 600, padding: "0 14px", borderRadius: radius.md, border: "none", cursor: "pointer", background: C.fill, color: C.ink, whiteSpace: "nowrap", ...style }}
    >
      {children}
    </button>
  );
}

export const inputStyle: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  fontSize: 16,
  color: C.ink,
  background: C.field,
  border: "1px solid transparent",
  borderRadius: radius.md,
  padding: "11px 12px",
  outline: "none",
};

/** A text box as tall as its text. */
export function TextBox({ value, onChange, style, ...rest }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value"> & { value: string; onChange: (v: string) => void }) {
  const box = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = box.current!;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [value]);
  return <textarea ref={box} className="pk-cell" rows={1} value={value} onChange={(e) => onChange(e.target.value)} style={{ ...inputStyle, display: "block", resize: "none", overflow: "hidden", lineHeight: "22px", ...style }} {...rest} />;
}

/** A page's heading that you can type in. */
export const TitleInput = ({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) => (
  <input className="pk-cell" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} autoComplete="off" enterKeyHint="done" maxLength={80}
    onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
    style={{ ...h2Style, display: "block", width: "100%", padding: 0, border: "none", outline: "none", background: "none" }} />
);

/** − value +, for a small exact count (DESIGN.md → Sliders and steppers). */
export function Stepper({ label, value, onStep, w = 44 }: { label: string; value: ReactNode; onStep: (by: 1 | -1) => void; w?: number }) {
  const button = (by: 1 | -1, sign: string, said: string) => (
    <button type="button" className="pk-press" aria-label={`${said} ${label}`} onClick={() => onStep(by)} style={{ width: 32, height: 32, padding: 0, border: "none", borderRadius: radius.md, background: C.fill, color: C.ink, fontSize: 19, lineHeight: 1, cursor: "pointer", flexShrink: 0 }}>{sign}</button>
  );
  return (
    <span role="group" aria-label={label} style={{ ...nums, display: "inline-flex", alignItems: "center" }}>
      {button(-1, "−", "Less")}
      <span aria-live="polite" style={{ minWidth: w, padding: "0 4px", textAlign: "center", fontSize: 15, lineHeight: "20px", color: C.ink, whiteSpace: "nowrap" }}>{value}</span>
      {button(1, "+", "More")}
    </span>
  );
}

/** Compact centered numeric cell input for set-table grids (mono, tighter padding). */
export const cellInput: CSSProperties = {
  ...inputStyle,
  padding: "8px 6px",
  textAlign: "center",
  borderRadius: radius.sm,
  fontSize: 16,
};

/** The uppercase mono-tracked label style above form inputs. Shared so feature
 *  files don't re-spell it inline (Field consumes it; SessionEditor etc. reuse). */
export const fieldLabelStyle: CSSProperties = {
  fontSize: 14,
  color: C.inkWorn,
  marginBottom: 6,
  display: "block",
};

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={fieldLabelStyle}>{label}</label>
      {children}
      {hint && <div style={{ fontSize: 13, color: C.muted, marginTop: 5, lineHeight: 1.4 }}>{hint}</div>}
    </div>
  );
}

// Segment-style choice: the picked one is lighter with white text, the rest
// soft text on a faint fill. `color` is accepted and ignored (no category colour).
export function Chip({ active, onClick, children }: { active?: boolean; color?: string; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      className="pk-press"
      onClick={onClick}
      aria-pressed={active}
      style={{
        height: 36,
        fontSize: 15,
        fontWeight: 500,
        padding: "0 12px",
        borderRadius: radius.md,
        cursor: "pointer",
        border: "none",
        background: active ? C.overlay2 : C.fill,
        color: active ? C.ink : C.inkDust,
      }}
    >
      {children}
    </button>
  );
}

// ── Duration input (clock-shaped: m:ss or h:mm:ss → canonical seconds) ────────
// Inputs are NEVER a raw-seconds box. Two or three small numeric segments with
// ":" separators; `onChange` always emits total seconds. Local strings are kept
// while editing so typing never round-trips through a lossy reparse.
export function DurationInput({
  valueSec,
  onChange,
  showHours = false,
}: {
  valueSec: number | null;
  onChange: (totalSec: number | null) => void;
  showHours?: boolean;
}) {
  const init = valueSec != null ? secToClock(valueSec) : null;
  const [h, setH] = useState(init && init.h ? String(init.h) : "");
  const [m, setM] = useState(init ? String(init.m) : "");
  const [s, setS] = useState(init ? pad2(init.s) : "");

  const emit = (hh: string, mm: string, ss: string) => {
    if (hh === "" && mm === "" && ss === "") return onChange(null);
    onChange(clockToSec(Number(hh) || 0, Number(mm) || 0, Number(ss) || 0));
  };

  const seg: CSSProperties = {
    ...inputStyle,
    fontFamily: mono,
    textAlign: "center",
    padding: "10px 6px",
    MozAppearance: "textfield" as CSSProperties["MozAppearance"],
  };
  const colon = (
    <span style={{ color: C.muted, fontFamily: mono, fontSize: 19, paddingBottom: 2 }}>:</span>
  );

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
      {showHours && (
        <>
          <div style={{ flex: 1 }}>
            <input style={seg} type="number" inputMode="numeric" min={0} placeholder="0"
              value={h} onChange={(e) => { setH(e.target.value); emit(e.target.value, m, s); }} aria-label="hours" />
            <div style={segLabel}>hr</div>
          </div>
          {colon}
        </>
      )}
      <div style={{ flex: 1 }}>
        <input style={seg} type="number" inputMode="numeric" min={0} placeholder="0"
          value={m} onChange={(e) => { setM(e.target.value); emit(h, e.target.value, s); }} aria-label="minutes" />
        <div style={segLabel}>min</div>
      </div>
      {colon}
      <div style={{ flex: 1 }}>
        <input style={seg} type="number" inputMode="numeric" min={0} max={59} placeholder="00"
          value={s}
          onChange={(e) => { setS(e.target.value); emit(h, m, e.target.value); }}
          onBlur={() => { if (s !== "") setS(pad2(Number(s) || 0)); }}
          aria-label="seconds" />
        <div style={segLabel}>sec</div>
      </div>
    </div>
  );
}
const segLabel: CSSProperties = {
  fontSize: 13,
  color: C.inkWorn,
  textAlign: "center",
  marginTop: 4,
};

// ── Subtle unit toggle (per-field, but flips ONE global setting) ──────────────
// Two tiny labels (e.g. kg · lb); tapping either sets PeakData.unitSystem, so a
// toggle on any field instantly re-units every input and display in the app.
const UNIT_PAIR: Record<"weight" | "distance" | "length" | "height", [string, string]> = {
  weight: ["kg", "lb"],
  distance: ["km", "mi"],
  length: ["cm", "in"],
  height: ["cm", "ft/in"],
};

export function UnitToggle({ kind, style }: { kind: keyof typeof UNIT_PAIR; style?: CSSProperties }) {
  const s = usePeak();
  const sys = s.data.unitSystem;
  const [metricLabel, imperialLabel] = UNIT_PAIR[kind];
  const opts: { label: string; value: UnitSystem }[] = [
    { label: metricLabel, value: "metric" },
    { label: imperialLabel, value: "imperial" },
  ];
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 1, ...style }}>
      {opts.map((o, i) => {
        const on = sys === o.value;
        return (
          <span key={o.value} style={{ display: "inline-flex", alignItems: "center" }}>
            {i === 1 && <span style={{ color: C.line2, fontSize: 13, margin: "0 1px" }}>·</span>}
            <button
              type="button"
              aria-pressed={on}
              onClick={() => { if (!on) s.setUnitSystem(o.value); }}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: "2px 3px",
                fontSize: 13,
                fontWeight: on ? 600 : 500,
                color: on ? C.ink : C.inkWorn,
                transition: "color .15s",
              }}
            >
              {o.label}
            </button>
          </span>
        );
      })}
    </span>
  );
}

// ── Full-screen overlay shell ────────────────────────────────────────────────
// The plain top-anchored, full-screen flex-column overlay the detail pages share
// (SessionDetail, ExerciseDetail): absolute inset:0, a z from Z_INDEX, the screen
// background, and the `scrIn` enter animation. Render the same markup the sites
// inlined, so it's a pixel-for-pixel replacement. (Sheet — the bottom slide-up —
// and the slide-up `sheetUp` panels keep their own scaffold; only the `scrIn`
// fade-in overlays use this.)
export function FullScreenOverlay({
  z,
  anim = ANIMATIONS.overlayIn,
  background = C.screen,
  children,
  style,
}: {
  z: number;
  anim?: string;
  background?: string;
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: z,
        background,
        display: "flex",
        flexDirection: "column",
        animation: `scrIn ${anim}`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ── Bottom sheet shell ──────────────────────────────────────────────────────
const openSheets: object[] = [];
/** Esc closes the sheet on top. */
export function useEscape(onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const me = {};
    openSheets.push(me);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && openSheets[openSheets.length - 1] === me) close.current(); };
    addEventListener("keydown", key);
    return () => { openSheets.splice(openSheets.indexOf(me), 1); removeEventListener("keydown", key); };
  }, []);
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEscape(onClose);
  return (
    <div
      onClick={onClose}
      style={{ position: "absolute", inset: 0, zIndex: Z_INDEX.sheet, background: "rgba(4,14,20,0.6)", animation: "fadeIn .2s ease", display: "flex", alignItems: "flex-end" }}
    >
      <div
        role="dialog" aria-label={title}
        onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", background: C.raised, borderRadius: `${radius.xxl}px ${radius.xxl}px 0 0`, boxShadow: "0 1px 2px rgb(0 0 0 / .24), 0 8px 24px rgb(0 0 0 / .32)", padding: "10px 24px 30px", animation: "sheetUp .26s cubic-bezier(.23,1,.32,1)", maxHeight: "90%", overflowY: "auto" }}
      >
        <div style={{ width: 36, height: 4, borderRadius: 2, background: C.ghost, margin: "0 auto 18px" }} />
        <div style={{ fontSize: 20, fontWeight: 600, color: C.ink, marginBottom: 16 }}>{title}</div>
        {children}
      </div>
    </div>
  );
}

// ── Provenance label (§5.6 methodology transparency) ──────────────────────────
export function SourceTag({ provenance }: { provenance: CurveProvenance }) {
  const label: Record<CurveProvenance, string> = {
    seed_population: "Population seed",
    blended: "Blended",
    first_party: "Peak users",
  };
  return <span style={badgeStyle}>{label[provenance]}</span>;
}

// ── Confidence dot row ────────────────────────────────────────────────────────
export function ConfidenceMeter({ confidence }: { confidence: number | null }) {
  if (confidence == null) return <span style={{ fontSize: 13, color: C.inkWorn }}>conf —</span>;
  const dots = 5;
  const lit = Math.round(confidence * dots);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }} title={`confidence ${confidence.toFixed(2)}`}>
      {Array.from({ length: dots }).map((_, i) => (
        <span key={i} style={{ width: 5, height: 5, borderRadius: 3, background: i < lit ? C.ink : C.ghost }} />
      ))}
    </span>
  );
}

// ── Helpers for the tab screens (DESIGN.md → Components) ─────────
/** Tabular lining figures (set globally too; use where an element resets font settings). */
export const nums: CSSProperties = { fontVariantNumeric: "tabular-nums lining-nums" };

/** A page's own heading. */
export const h2Style: CSSProperties = { margin: 0, fontSize: 26, lineHeight: "32px", fontWeight: 600, letterSpacing: "-0.018em", color: C.ink };

/** The full-width panel behind a picture: a graph, the lifts, a route. */
export const panelStyle: CSSProperties = { margin: "0 -24px", padding: "16px 24px", background: C.panel };

/** A big number. */
export const heroNum = (size: number): CSSProperties => ({ ...nums, fontSize: size, lineHeight: 1, fontWeight: 600, letterSpacing: "-0.022em", color: C.ink });

/** The unit beside a hero numeral ("km", "/ 100"). */
export const unitStyle: CSSProperties = { fontSize: 16, fontWeight: 500, color: C.inkDust };

/** Purpose line or explanation under a lead element. */
export const proseStyle: CSSProperties = { fontSize: 15, lineHeight: "22px", color: C.inkDust, margin: "10px 0 0", maxWidth: "38ch" };

/** Label: 13px, quiet, sentence case (column headers, axis labels, "Coach"). */
export const labelStyle: CSSProperties = { fontSize: 13, lineHeight: "18px", color: C.inkWorn };

/** 6px status dot. Always beside a word, never colour alone. */
export function Dot({ color, size = 6 }: { color: string; size?: number }) {
  return <span style={{ width: size, height: size, borderRadius: size / 2, background: color, display: "inline-block", flexShrink: 0 }} />;
}

/** A group: 15px title with an optional right-aligned aside, set apart by space, not a card. */
export function Section({ name, aside, top = 40, children }: { name: ReactNode; aside?: ReactNode; top?: number; children: ReactNode }) {
  return (
    <section style={{ marginTop: top }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
        <span style={{ fontSize: 16, fontWeight: 600, color: C.ink }}>{name}</span>
        {aside != null && <span style={{ ...nums, fontSize: 14, color: C.inkWorn }}>{aside}</span>}
      </div>
      {children}
    </section>
  );
}

/** Status row: label, value, then a dot and one word on the right. */
export function StatusRow({ label, value, tone, word }: { label: ReactNode; value: ReactNode; tone: string; word: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", height: 40, fontSize: 15 }}>
      <span style={{ width: 84, flexShrink: 0, color: C.inkDust }}>{label}</span>
      <span style={{ ...nums, flex: 1, minWidth: 0, color: C.ink }}>{value}</span>
      <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14, color: C.inkDust }}><Dot color={tone} />{word}</span>
    </div>
  );
}

/** Plain list row (44px). `current` draws the 2px coral margin bar that marks "now". */
export function Row({ children, onClick, current, style }: { children: ReactNode; onClick?: () => void; current?: boolean; style?: CSSProperties }) {
  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      style={{ position: "relative", display: "flex", alignItems: "center", gap: 12, minHeight: 44, fontSize: 16, color: C.ink, cursor: onClick ? "pointer" : undefined, ...style }}
    >
      {current && <span style={{ position: "absolute", left: -12, top: 9, bottom: 9, width: 2, borderRadius: 1, background: C.accent }} />}
      {children}
    </div>
  );
}
