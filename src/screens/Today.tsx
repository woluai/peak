// Peak — TODAY tab (§6.4 + §2.7).
//   Lead: what today is (live session, planned day, rest day or no plan), with
//         one primary button.
//   Then the week against the plan, then logged sessions (the fuel that
//   sharpens scores; per-set detail lives in the session detail page).
import { useEffect, useState } from "react";
import { usePeak } from "../store";
import { SCREEN_STYLE, contentPad } from "./layoutPresets";
import { C, radius } from "../theme";
import { ScreenTitle, PrimaryButton, GhostButton, Section, Row, nums, proseStyle } from "../components/ui";
import { WeeklyAgenda, resolvePlanItem } from "../components/WeeklyAgenda";
import { EllipsisMenu } from "../components/SessionMenu";
import { computeWeekStatus } from "../engine";
import { fmtClock, fmtDistanceKm, paceLabel } from "../units";
import type { Session, UnitSystem } from "../types";

export function Today() {
  const s = usePeak();
  const { data, activeSession } = s;
  const sessions = data.sessions;

  // Computed inline (cheap + pure) so "today" advances across midnight.
  const now = new Date();
  const week = computeWeekStatus(data.weeklyPlan, sessions, now);
  const today = week.days[week.todayIndex];
  const items = week.todayItems.map((i) => resolvePlanItem(i, data.routines));
  const names = items.map((i) => i.title).join(" + ");
  const detail = items.map((i) => i.detail).filter(Boolean).join(" · ");

  const weekdayLong = now.toLocaleDateString(undefined, { weekday: "long" });
  const monthDay = now.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const streak = data.consistency.currentStreakDays;
  const title = activeSession ? "Workout in progress" : !week.hasPlan ? "Today" : items.length ? names : "Rest day";

  return (
    <div style={SCREEN_STYLE}>
      <div style={contentPad()}>
        <ScreenTitle
          kicker={<span style={nums}>{weekdayLong}, {monthDay}{streak > 0 ? ` · ${streak}-day streak` : ""}</span>}
          aside={<QuickLogButton onClick={() => s.set({ logOpen: true })} />}
        >
          {title}
        </ScreenTitle>

        {activeSession ? (
          <>
            <ElapsedLine title={activeSession.title || "Untitled"} startedAt={activeSession.startedAt} />
            <Actions>
              <PrimaryButton inline onClick={() => s.set({ activeOpen: true })}>Resume</PrimaryButton>
            </Actions>
          </>
        ) : !week.hasPlan ? (
          <>
            <p style={proseStyle}>Set Mon–Sun once and Today tracks your week.</p>
            <Actions>
              <PrimaryButton inline onClick={() => s.openPlanEditor()}>Plan your week</PrimaryButton>
              <GhostButton onClick={() => s.set({ startOpen: true })}>Start a workout</GhostButton>
            </Actions>
          </>
        ) : items.length ? (
          <>
            {(detail || today.done) && (
              <p style={proseStyle}>{[today.done ? "✓ Done today" : "", detail].filter(Boolean).join(" · ")}</p>
            )}
            <Actions>
              <PrimaryButton inline onClick={() => s.startTodayPlan()}>
                Start {items.length === 1 ? names : "today’s plan"}
              </PrimaryButton>
              <GhostButton onClick={() => s.set({ startOpen: true })}>Other workout</GhostButton>
            </Actions>
          </>
        ) : (
          <>
            <p style={proseStyle}>Nothing is planned for today.</p>
            <Actions>
              <GhostButton onClick={() => s.set({ startOpen: true })}>Start a workout anyway</GhostButton>
            </Actions>
          </>
        )}

        <WeeklyAgenda week={week} />

        <Section name="Sessions" aside={sessions.length || undefined}>
          {sessions.length === 0 ? (
            <p style={{ ...proseStyle, marginTop: 0 }}>Sessions you log show up here.</p>
          ) : (
            sessions.map((sess) => <SessionRow key={sess.id} sess={sess} />)
          )}
        </Section>
      </div>
    </div>
  );
}

function Actions({ children }: { children: React.ReactNode }) {
  return <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, marginTop: 22 }}>{children}</div>;
}

function QuickLogButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="pk-press"
      onClick={onClick}
      aria-label="Log a past session or cardio"
      style={{ width: 32, height: 32, margin: "-6px 0", padding: 0, flexShrink: 0, borderRadius: radius.md, border: "none", background: C.fill, color: C.ink, display: "flex", alignItems: "center", justifyContent: "center", cursor: "default" }}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
        <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}

/** Session name and a ticking elapsed clock; the interval only lives while mounted. */
function ElapsedLine({ title, startedAt }: { title: string; startedAt: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const elapsed = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  return <p style={{ ...proseStyle, ...nums }}>{title} · {fmtClock(elapsed)}</p>;
}

/** "9 sets · 40 min", or distance and pace for cardio. */
function sessionMeta(sess: Session, sys: UnitSystem): string {
  const sets = sess.entries.reduce((n, e) => n + e.sets.length, 0);
  const cardio = (sess.cardio ?? []).map((c) => {
    const durSec = c.duration.value * 60; // cardio duration canonical = minutes
    const km = c.distance?.value ?? 0;
    return km > 0 ? `${fmtDistanceKm(km, sys)} · ${paceLabel(km, durSec, sys)}` : fmtClock(durSec);
  });
  const parts = [sets ? `${sets} set${sets === 1 ? "" : "s"}` : "", ...cardio];
  if (!cardio.length && sess.durationMin) parts.push(`${sess.durationMin} min`);
  return parts.filter(Boolean).join(" · ");
}

// ── One logged session: tap for the full-page detail, ⋯ to edit or remove ──────
function SessionRow({ sess }: { sess: Session }) {
  const s = usePeak();
  const [y, m, d] = sess.localDay.split("-").map(Number);
  const date = new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const open = () => s.set({ sessionDetailId: sess.id });

  return (
    <Row>
      <button
        className="pk-press"
        onClick={open}
        style={{ ...nums, flex: 1, minWidth: 0, minHeight: 36, display: "flex", alignItems: "center", gap: 12, padding: 0, background: "none", border: "none", textAlign: "left", font: "inherit", color: C.ink, cursor: "pointer" }}
      >
        <span style={{ width: 48, flexShrink: 0, color: C.inkWorn }}>{date}</span>
        <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sess.title}</span>
        <span style={{ flexShrink: 0, color: C.inkDust }}>{sessionMeta(sess, s.data.unitSystem)}</span>
      </button>
      <EllipsisMenu
        size={28}
        actions={[
          { label: "View details", onClick: open },
          { label: "Edit", onClick: () => s.set({ sessionEditId: sess.id }) },
          { label: "Remove", danger: true, confirmLabel: "Tap to confirm remove", onClick: () => s.removeSession(sess.id) },
        ]}
      />
    </Row>
  );
}
