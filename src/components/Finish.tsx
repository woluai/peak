// Peak — after a session. One lead: the stat that moved, else a lift's new rank, else what you just did.
// Then up to three numbers, what it beat, what was met, Done. What didn't happen isn't mentioned.
import { useMemo, useState } from "react";
import { usePeak } from "../store";
import { C } from "../theme";
import { FullScreenOverlay, GhostButton, PrimaryButton, heroNum, nums } from "./ui";
import { Check, GradeBar, GradeUp, Mark, R, objectiveText } from "./game";
import { plain } from "./list";
import { Beats, Figures } from "./SessionDetail";
import { SessionMap } from "./feed/FeedList";
import { BodyLoad } from "./feed/visuals";
import { figStat } from "./feed/format";
import { STATS, gradeOf, newRanks, stepOf, whatMoved, type StatDef } from "../engine/game";
import { buildFeed, type SessionItem } from "../engine/feed";
import { EXERCISE_BY_ID } from "../data/exercises";
import { Z_INDEX } from "../constants/ui";
import { nowISO } from "../utils/date";
import type { Session } from "../types";

export function Finish() {
  const s = usePeak();
  const session = s.data.sessions.find((x) => x.id === s.finishedId);
  return session ? <Result key={session.id} session={session} /> : null;
}

const nameOf = (id: string) => EXERCISE_BY_ID[id]?.name ?? id;
type Change = { stat: StatDef; before: number | null; after: number; ranked: boolean };
const row = { ...nums, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 32, fontSize: 16, color: C.ink } as const;

function Result({ session }: { session: Session }) {
  const s = usePeak();
  const { data } = s;
  const sys = data.unitSystem;
  const { before, after } = useMemo(() => whatMoved(data, session.id, nowISO()), [data, session.id]);
  const lifts = useMemo(() => newRanks(data, session.id, nowISO()), [data, session.id]);
  const item = useMemo(() => buildFeed(data, new Date()).find((i): i is SessionItem => i.kind === "session" && i.id === session.id)!, [data, session.id]);

  // Biggest news first: a new letter, then the largest rise.
  const changes = STATS.flatMap((stat): Change[] => {
    const [was, is] = [before.stats[stat.id], after.stats[stat.id]];
    return is == null || (was != null && is <= was) ? [] : [{ stat, before: was, after: is, ranked: was == null || stepOf(is) > stepOf(was) }];
  }).sort((a, b) => Number(b.ranked) - Number(a.ranked) || b.after - (b.before ?? 0) - (a.after - (a.before ?? 0)));
  const [lead, ...rest] = changes;
  const liftLead = lead ? undefined : lifts[0];

  // A letter takes the screen only when one was earned, not for a first measurement: the stat's, or else the best lift's.
  const statUp = lead?.ranked && lead.before != null ? lead : null;
  const liftUp = lifts.find((x) => x.was);
  const [reveal, setReveal] = useState(!!(statUp || liftUp));

  const figures = item.stats.map((x) => (x.unit === "count" ? { value: x.value.toLocaleString(), unit: x.value === 1 ? x.label.toLowerCase().slice(0, -1) : x.label.toLowerCase() } : figStat(x, sys)));
  // Each lift is named once: its new rank, or else what it beat, or else its target.
  const records = item.records.filter((r) => !("name" in r && lifts.some((x) => nameOf(x.is.exerciseId) === r.name)));
  const met = (session.award?.objectives ?? []).filter((o) => o.met && !lifts.some((x) => x.is.exerciseId === o.exerciseId) && !records.some((r) => "name" in r && r.name === nameOf(o.exerciseId)));
  const openLift = (exerciseId: string) => s.set({ exDetail: { kind: "strength", exerciseId } });
  const rank = ({ is, was }: (typeof lifts)[number]) => <>{was && <><R g={gradeOf(was.score)} /><span aria-label="to" style={{ color: C.inkWorn }}> → </span></>}<R g={gradeOf(is.score)} /></>;

  return (
    <FullScreenOverlay z={Z_INDEX.finish}>
      {reveal && statUp && <GradeUp g={gradeOf(statUp.after)} kicker={statUp.stat.name} line={`${gradeOf(statUp.before!)} → ${gradeOf(statUp.after)}`} onDone={() => setReveal(false)} />}
      {reveal && !statUp && liftUp && <GradeUp g={gradeOf(liftUp.is.score)} kicker={nameOf(liftUp.is.exerciseId)} line={`${gradeOf(liftUp.was!.score)} → ${gradeOf(liftUp.is.score)}`} onDone={() => setReveal(false)} />}
      <div style={{ flex: 1, overflowY: "auto", padding: "68px 24px 24px" }}>
        <h1 style={{ margin: 0, fontSize: 16, lineHeight: "24px", fontWeight: 600, color: C.ink }}>{session.title} <span aria-label="done" style={{ color: C.accent }}>✓</span></h1>

        {lead && (
          <div style={{ marginTop: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <Mark g={gradeOf(lead.after)} size={96} style={{ lineHeight: 0.8 }} />
              <div style={nums}>
                <div style={{ fontSize: 16, lineHeight: "24px", color: C.inkDust }}>{lead.stat.name}</div>
                <div style={{ ...heroNum(26), marginTop: 6 }}>{lead.before != null && <><span style={{ color: C.inkWorn }}>{lead.before}</span> <span aria-label="to" style={{ color: C.inkWorn }}>→</span> </>}{lead.after}</div>
              </div>
            </div>
            <div style={{ marginTop: 20 }}><GradeBar score={lead.after} was={lead.before} h={8} /></div>
          </div>
        )}

        {liftLead && (
          <button type="button" className="pk-press" onClick={() => openLift(liftLead.is.exerciseId)} style={{ ...plain, display: "flex", alignItems: "center", gap: 20, width: "100%", marginTop: 24 }}>
            <Mark g={gradeOf(liftLead.is.score)} size={96} style={{ lineHeight: 0.8 }} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 16, lineHeight: "24px", color: C.inkDust }}>{nameOf(liftLead.is.exerciseId)}</span>
              <span style={{ ...heroNum(26), display: "block", marginTop: 6 }}>{rank(liftLead)}</span>
            </span>
          </button>
        )}

        {/* Nothing moved: what it was, as a picture. */}
        {!lead && !liftLead && (
          session.run || item.map ? <div style={{ margin: "20px -24px 0" }}><SessionMap item={item} h={240} /></div>
          : item.summary.muscles.length > 0 && <div style={{ display: "flex", justifyContent: "center", marginTop: 24 }}><BodyLoad muscles={item.summary.muscles} w={140} edge={C.screen} /></div>
        )}

        <div style={{ marginTop: 24, display: "flex", justifyContent: lead || liftLead ? "flex-start" : "center" }}><Figures items={figures} /></div>

        {(liftLead ? lifts.slice(1) : lifts).length > 0 && (
          <div style={{ marginTop: 24 }}>
            {(liftLead ? lifts.slice(1) : lifts).map((x) => (
              <button key={x.is.exerciseId} type="button" className="pk-press" onClick={() => openLift(x.is.exerciseId)} style={{ ...plain, ...row, minHeight: 40 }}>
                <span style={{ flex: 1, minWidth: 0 }}>{nameOf(x.is.exerciseId)}</span>
                <span>{rank(x)}</span>
              </button>
            ))}
          </div>
        )}

        {records.length > 0 && <div style={{ marginTop: 24 }}><Beats records={records} /></div>}

        {met.length > 0 && (
          <div style={{ marginTop: 24 }}>
            {met.map((o) => (
              <div key={o.exerciseId} style={row}>
                <Check on size={16} /><span style={{ flex: 1, minWidth: 0 }}>{nameOf(o.exerciseId)}</span><span style={{ whiteSpace: "nowrap" }}>{objectiveText(o, sys)}</span>
              </div>
            ))}
          </div>
        )}

        {rest.length > 0 && (
          <div style={{ marginTop: 24 }}>
            {rest.map((c) => <div key={c.stat.id} style={row}><span style={{ flex: 1 }}>{c.stat.name}</span><span style={{ color: C.inkDust }}>{c.before == null ? "" : `${c.before} → `}{c.after}</span></div>)}
          </div>
        )}

      </div>
      <div style={{ flexShrink: 0, padding: "12px 24px max(30px, env(safe-area-inset-bottom))" }}>
        {session.run && <GhostButton onClick={() => s.set({ finishedId: null, sessionDetailId: session.id })} style={{ width: "100%", height: 48, marginBottom: 8 }}>See the whole {session.activity}</GhostButton>}
        <PrimaryButton onClick={() => s.set({ finishedId: null })}>Done</PrimaryButton>
      </div>
    </FullScreenOverlay>
  );
}
