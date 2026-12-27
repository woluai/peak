// Peak — the COACH tab: a chat. Messages, a few quick replies, a box to type in. Wolu answers once you've let it
// (coachModel.ts), rules do until then and when it can't (coachReplies.ts). The components a message can hold are in
// coachParts.tsx.
import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent } from "react";
import { usePeak } from "../store";
import { C, radius } from "../theme";
import { GhostButton, Sheet, SourceTag } from "../components/ui";
import { CoachHead } from "../components/CoachHead";
import { Attachment, Composer, type Attached } from "../components/Composer";
import { loadFoods } from "../data/foods";
import { ANIMATIONS, overTabs } from "../constants/ui";
import { planItemText } from "../engine/game";
import { moveItem } from "../engine/weeklyPlan";
import { Part } from "./coachParts";
import { MODEL, readAnswer } from "./coachModel";
import { MOVE, NO_FILES, askedIn, choiceFor, giveWay, moved, offers, opening, reply, type Choice, type Message } from "./coachReplies";
import { Offer } from "../components/WoluLogin";
import { whyNot, type Trouble } from "../wolu";
import type { MethodologyNote } from "../types";
import { localDayKey } from "../utils/date";
import { fit } from "./coachMemory";
import { dayOf } from "./coachReplies";

const PAGE = 40; // messages drawn at first, and how many more each time you scroll up to the oldest of them
let asked = 0; // questions put to Wolu, so a late answer can't land in another one's place

export function Coach() {
  const s = usePeak();
  // What it noticed is settled when the chat opens, so answering doesn't rewrite the conversation above.
  const [first] = useState(() => opening(s.data, new Date()));
  const [sources, setSources] = useState(false);
  // It opens the chat once a day, under what was said before. It becomes part of the chat when you say something.
  const [today] = useState(() => localDayKey()), before = s.coachChat.filter((m) => m.me).pop();
  const chat = before && dayOf(before) >= today ? s.coachChat : [...s.coachChat, first];
  const last = chat[chat.length - 1];
  const { who, setWho } = s;
  const { coachAsks } = s.data.settings, onWolu = !!who && coachAsks;

  // Its face: thinking, writing, watching you type, or pleased that something got done.
  const [typing, setTyping] = useState(false), [cheer, setCheer] = useState(0), [had] = useState(chat.length);
  const mood = last.busy ? (last.say.length ? "answering" : "thinking") : typing ? "listening" : last.choices?.some((c) => c.label === MOVE) ? "noticed" : "ready";
  const eaten = s.data.foodLog.length, ate = useRef(eaten);
  useEffect(() => { if (eaten > ate.current) setCheer((n) => n + 1); ate.current = eaten; }, [eaten]);
  const typed = (e: FocusEvent) => { if (e.target instanceof HTMLTextAreaElement) setTyping(e.type === "focus"); };

  const log = useRef<HTMLDivElement>(null), seat = useRef({ tall: 0, end: false }), put = useRef({ length: 0, free: false });
  const sit = () => { const box = log.current!; seat.current = { tall: box.clientHeight, end: box.scrollTop + box.clientHeight >= box.scrollHeight - 2 }; };
  // A new answer is read from its question down; a short one leaves the chat at its end. One that's still being written
  // holds its question at the top, until you scroll.
  useEffect(() => {
    const box = log.current!, mine = [...box.querySelectorAll("[data-me]")].pop();
    if (put.current.length !== chat.length) put.current = { length: chat.length, free: false };
    if (last === first) box.scrollTop = box.scrollHeight;
    else if (mine && !put.current.free) box.scrollTop += mine.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
    sit();
  }, [last, chat.length, s.liveBar]);
  // A chat read to its end stays at its end as the keyboard comes and goes. The tabs leaving makes the chat taller for a
  // moment and moves it, so whether it was at the end is remembered from before.
  useEffect(() => {
    const box = log.current!;
    const seen = new ResizeObserver(() => { if (seat.current.end) box.scrollTop = box.scrollHeight; sit(); });
    seen.observe(box);
    return () => seen.disconnect();
  }, []);

  // Years of chat aren't drawn at once. What comes in above leaves what you're reading where it is.
  const [top, setTop] = useState(() => Math.max(0, chat.length - PAGE)), from = Math.min(top, Math.max(0, chat.length - PAGE)), below = useRef(0);
  const older = () => { const box = log.current!; if (from > 0 && box.scrollTop < box.clientHeight) { below.current = box.scrollHeight - box.scrollTop; setTop(Math.max(0, from - PAGE)); } };
  useLayoutEffect(() => { if (below.current) log.current!.scrollTop = log.current!.scrollHeight - below.current; below.current = 0; }, [top]);

  const say = (mine: string, back: Message, files?: Attached[]): Message[] => {
    // The phone's keyboard goes, to make room for the answer.
    if (document.documentElement.classList.contains("typing")) (document.activeElement as HTMLElement | null)?.blur();
    const sent: Message[] = [...chat, { me: true, say: mine ? [mine] : [], files, at: Date.now() }];
    s.set({ coachChat: [...sent, back] });
    return sent;
  };
  /** Puts it to Wolu. Whatever goes wrong is said in the chat, with what the rules can answer. */
  const ask = async (mine: string, files?: Attached[]) => {
    const { data } = s, picked = data.settings.coachModel, model = picked ?? MODEL, now = new Date(), busy = ++asked, sent = say(mine, { say: [], busy }, files);
    const tell = (back: Message) => s.set(({ coachChat: c }) => (c[c.length - 1]?.busy === busy ? { coachChat: [...c.slice(0, -1), back] } : {}));
    let text = "";
    try {
      const { messages, learn } = await fit({ chat: sent, data, now, model, fallback: !picked, ask: (notes) => s.wolu!.ask(model, !picked, notes, () => {}), keep: s.setCoachMemory });
      const whole = await s.wolu!.ask(model, !picked, messages, (words) => { text += words; tell({ say: readAnswer(text, data, now).say, busy }); }, learn);
      const { say: said, choices = [] } = readAnswer(whole, data, now, [...data.foods, ...await loadFoods().catch(() => [])]);
      if (!said.length && !choices.length) throw {};
      // Food to add has its own buttons, and needs the room.
      const adds = said.some((x) => typeof x !== "string" && x.show === "add");
      if (adds && !files?.length) s.set(({ coachChat: c }) => (c[c.length - 1]?.busy === busy ? { coachChat: giveWay(c) } : {}));
      tell({ say: said.map((x) => (typeof x !== "string" && x.show === "add" ? { ...x, day: localDayKey(now) } : x)), choices: [...choices, ...(adds ? [] : offers(data, now, askedIn(sent)))].slice(0, 5) });
    } catch (e) {
      const trouble = (e ?? {}) as Partial<Trouble>, why = whyNot(trouble), got = readAnswer(text, data, now).say;
      if (trouble.status === 401) setWho(null);
      tell(got.length ? { say: [...got, why] } : { ...reply(mine, data, now, chat, why), ...(trouble.status === 401 && { stuck: true }) });
    }
  };
  // ponytail: this only stops listening. Wolu finishes the answer and counts it; ending the request wouldn't make it cheaper.
  const stop = () => s.set(({ coachChat: c }) => { const { busy, ...m } = c[c.length - 1]; return { coachChat: [...c.slice(0, -1), ...(m.say.length ? [m] : [])] }; });
  const pick = ({ label, do: act }: Choice) => {
    if (!act) return void (onWolu && label !== MOVE ? ask(label) : say(label, reply(label, s.data, new Date(), chat)));
    if ("sources" in act) return setSources(true);
    if ("week" in act) return s.openPlanEditor();
    if ("start" in act) { s.set({ tab: "today", todayOn: "train" }); return s.startItem(act.start); }
    const days = s.data.weeklyPlan?.days ?? [], from = days.findIndex((d) => d.some((x) => x.id === act.move));
    if (from < 0) return say(label, { say: ["That session isn't in your plan any more."] });
    s.saveWeeklyPlan(moveItem(days, act.move, act.to));
    setCheer((n) => n + 1);
    say(label, moved(planItemText(days[from].find((x) => x.id === act.move)!, s.data.routines).title, act.move, from, act.to));
  };
  const send = (mine: string, files: Attached[]) =>
    !files.length ? pick(choiceFor(mine, last) ?? { label: mine }) : void (onWolu ? ask(mine, files) : say(mine, reply(mine, s.data, new Date(), chat, NO_FILES), files));

  return (
    <div onFocus={typed} onBlur={typed} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", padding: `58px 0 ${overTabs(s.liveBar)}`, animation: `scrIn ${ANIMATIONS.screenIn}` }}>
      <header className="pk-coach" style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, paddingBottom: 10, borderBottom: `1px solid ${C.hair}` }}>
        <CoachHead size={56} mood={mood} cheer={cheer} />
        <h1 style={{ margin: 0, fontSize: 14, lineHeight: "18px", fontWeight: 600, color: C.ink }}>Coach</h1>
      </header>
      <div ref={log} onScroll={() => { older(); if (log.current!.clientHeight === seat.current.tall) sit(); }} onWheel={() => { put.current.free = true; }} onTouchMove={() => { put.current.free = true; }} role="log" aria-label="Messages" aria-busy={!!last.busy} tabIndex={0} style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", padding: "16px 16px 12px", outlineOffset: -2 }}>
        {chat.map((m, i) => i < from ? null : [m.files?.length ? (
          <div key={`${i}.files`} data-me style={{ flexShrink: 0, alignSelf: "flex-end", display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: 8, maxWidth: "82%", marginTop: 16 }}>
            {m.files.map((f, j) => <Attachment key={j} file={f} size={m.files!.length > 1 ? 96 : 168} />)}
          </div>
        ) : null, ...m.say.map((x, j) => {
          // One person's bubbles sit close, the last with its corner turned in; the other's start further down.
          const gap = !j ? (m.files?.length ? 8 : !i ? 0 : 16) : typeof x === "string" && typeof m.say[j - 1] === "string" ? 4 : 8;
          const end = j === m.say.length - 1 ? radius.sm : radius.card;
          return typeof x === "string"
            ? <p key={`${i}.${j}`} className={i >= had ? "pk-said" : undefined} data-me={(m.me && !m.files?.length) || undefined} style={{ flexShrink: 0, alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: "82%", margin: `${gap}px 0 0`, padding: "10px 16px", borderRadius: radius.card, [m.me ? "borderBottomRightRadius" : "borderBottomLeftRadius"]: end, background: m.me ? C.overlay2 : C.panel, color: C.ink, fontSize: 16, lineHeight: "24px", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{x}</p>
            : <div key={`${i}.${j}`} className={i >= had ? "pk-said" : undefined} style={{ flexShrink: 0, marginTop: gap }}><Part {...x} /></div>;
        })])}
        {last.busy && !last.say.length && <p role="status" aria-label="Thinking" className="pk-dots pk-said" style={{ flexShrink: 0, alignSelf: "flex-start", display: "flex", alignItems: "center", gap: 5, height: 44, boxSizing: "border-box", margin: "16px 0 0", padding: "0 16px", borderRadius: radius.card, borderBottomLeftRadius: radius.sm, background: C.panel, color: C.inkDust }}><i /><i /><i /></p>}
        {s.wolu && who !== undefined && !onWolu && (last === first || last.stuck) && <Offer who={who} lead="For answers to anything." onYes={(w) => { setWho(w); s.setSettings({ coachAsks: true }); }} />}
      </div>
      {!!last.choices?.length && (
        <div key={chat.length} role="group" aria-label="Quick replies" style={{ flexShrink: 0, display: "flex", gap: 8, overflowX: "auto", padding: "4px 16px 12px" }}>
          {last.choices.map((c) => <GhostButton key={c.label} style={{ flexShrink: 0, height: 44 }} onClick={() => pick(c)}>{c.label}</GhostButton>)}
        </div>
      )}
      <Composer placeholder="Ask anything…" label="Message your coach" onSend={send} onStop={last.busy ? stop : undefined} />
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
