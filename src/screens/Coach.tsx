// Peak — the COACH tab: a chat. Messages, a few quick replies, a box to type in. What it says is in coachReplies.ts,
// and the components a message can hold are in coachParts.tsx.
import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePeak } from "../store";
import { C, radius } from "../theme";
import { GhostButton, Sheet, SourceTag, TextBox, h2Style } from "../components/ui";
import { Icon } from "../components/Icon";
import { ANIMATIONS, overTabs } from "../constants/ui";
import { planItemText } from "../engine/game";
import { moveItem } from "../engine/weeklyPlan";
import { Part } from "./coachParts";
import { choiceFor, moved, opening, reply, type Choice, type Message } from "./coachReplies";
import type { MethodologyNote } from "../types";

export function Coach() {
  const s = usePeak();
  // What it noticed is settled when the chat opens, so answering doesn't rewrite the conversation above.
  const [first] = useState(() => opening(s.data, new Date()));
  const [text, setText] = useState("");
  const [sources, setSources] = useState(false);
  const chat = s.coachChat.length ? s.coachChat : [first];
  const last = chat[chat.length - 1];
  const log = useRef<HTMLDivElement>(null);
  // A new answer is read from its question down; a short one leaves the chat at its end.
  useEffect(() => {
    const box = log.current!, asked = [...box.querySelectorAll("[data-me]")].pop();
    if (asked) box.scrollTop += asked.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
  }, [chat.length, s.liveBar]);

  const say = (mine: string, back: Message) => s.set({ coachChat: [...chat, { me: true, say: [mine] }, back] });
  const pick = ({ label, do: act }: Choice) => {
    if (!act) return say(label, reply(label, s.data, new Date(), chat));
    if ("sources" in act) return setSources(true);
    if ("week" in act) return s.openPlanEditor();
    if ("start" in act) { s.set({ tab: "today", todayOn: "train" }); return s.startItem(act.start); }
    const days = s.data.weeklyPlan?.days ?? [], from = days.findIndex((d) => d.some((x) => x.id === act.move));
    if (from < 0) return say(label, { say: ["That session isn't in your plan any more."] });
    s.saveWeeklyPlan(moveItem(days, act.move, act.to));
    say(label, moved(planItemText(days[from].find((x) => x.id === act.move)!, s.data.routines).title, act.move, from, act.to));
  };
  const send = (e?: FormEvent) => {
    e?.preventDefault();
    const mine = text.trim();
    if (!mine) return;
    setText("");
    pick(choiceFor(mine, last) ?? { label: mine });
  };

  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", padding: `58px 0 ${overTabs(s.liveBar)}`, animation: `scrIn ${ANIMATIONS.screenIn}` }}>
      <h1 style={{ ...h2Style, flexShrink: 0, padding: "2px 24px 8px" }}>Coach</h1>
      <div ref={log} role="log" aria-label="Messages" tabIndex={0} style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", padding: "8px 16px 12px", outlineOffset: -2 }}>
        {chat.map((m, i) => m.say.map((x, j) => {
          const gap = !i && !j ? 0 : m.me ? 16 : 8;
          return typeof x === "string"
            ? <p key={`${i}.${j}`} data-me={m.me} style={{ flexShrink: 0, alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: "82%", margin: `${gap}px 0 0`, padding: "10px 16px", borderRadius: radius.card, background: m.me ? C.overlay2 : C.panel, color: C.ink, fontSize: 16, lineHeight: "24px", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{x}</p>
            : <div key={`${i}.${j}`} style={{ flexShrink: 0, marginTop: gap }}><Part {...x} /></div>;
        }))}
      </div>
      {!!last.choices?.length && (
        <div key={chat.length} role="group" aria-label="Quick replies" style={{ flexShrink: 0, display: "flex", gap: 8, overflowX: "auto", padding: "4px 16px 12px" }}>
          {last.choices.map((c) => <GhostButton key={c.label} style={{ flexShrink: 0, height: 44 }} onClick={() => pick(c)}>{c.label}</GhostButton>)}
        </div>
      )}
      <form onSubmit={send} style={{ flexShrink: 0, display: "flex", alignItems: "flex-end", gap: 8, padding: "0 16px 8px" }}>
        <TextBox value={text} onChange={setText} placeholder="Message" aria-label="Message your coach" enterKeyHint="send" maxLength={500}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
          style={{ flex: 1, minWidth: 0, maxHeight: 120, overflowY: "auto", borderRadius: 22, padding: "10px 16px" }} />
        <button type="submit" className="pk-press" aria-label="Send" disabled={!text.trim()} style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 44, height: 44, padding: 0, border: "none", borderRadius: 22, background: text.trim() ? C.action : C.fill, color: text.trim() ? C.onAction : C.inkWorn, cursor: text.trim() ? "pointer" : "default" }}><Icon name="up" size={22} stroke={2} /></button>
      </form>
      {sources && (
        <Sheet title="Sources" onClose={() => setSources(false)}>
          <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>{s.derived.methodology.map((n) => <Methodology key={n.distributionId} note={n} />)}</div>
        </Sheet>
      )}
    </div>
  );
}

// The seed data cites spec sections ("§5.4"); drop those from anything shown.
const noRefs = (t: string) => t.replace(/\s*\(§[\d.]*\d\)|,\s*§[\d.]*\d|§[\d.]*\d\s*/g, "");

function Methodology({ note }: { note: MethodologyNote }) {
  const line = { fontSize: 15, lineHeight: "22px", margin: "6px 0 0" } as const;
  return (
    <div>
      {/* Source labels are whole sentences, so the tag flows after the text instead of squeezing it. */}
      <div style={{ fontSize: 16, lineHeight: "22px", fontWeight: 600, color: C.ink }}>
        {noRefs(note.dataSourceLabel)} <SourceTag provenance={note.provenance} />
      </div>
      {note.coldStartNote && <p style={{ ...line, color: C.caution }}>{noRefs(note.coldStartNote)}</p>}
      {note.assumptions.map((a, i) => <p key={i} style={{ ...line, color: C.inkDust }}>{noRefs(a)}</p>)}
    </div>
  );
}
