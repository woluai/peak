// Peak — the COACH tab: a chat. Messages, a few quick replies, a box to type in. Wolu answers once you've let it
// (coachModel.ts), rules do until then and when it can't (coachReplies.ts). The components a message can hold are in
// coachParts.tsx.
import { useEffect, useRef, useState } from "react";
import { usePeak } from "../store";
import { C, radius } from "../theme";
import { GhostButton, Sheet, SourceTag } from "../components/ui";
import { CoachHead } from "../components/Icon";
import { Attachment, Composer, type Attached } from "../components/Composer";
import { ANIMATIONS, overTabs } from "../constants/ui";
import { planItemText } from "../engine/game";
import { moveItem } from "../engine/weeklyPlan";
import { Part } from "./coachParts";
import { MODEL, readAnswer, toModel } from "./coachModel";
import { goesTo } from "./coachModels";
import { MOVE, NO_FILES, askedIn, choiceFor, moved, offers, opening, reply, type Choice, type Message } from "./coachReplies";
import { WoluLogin, WoluMark } from "../components/WoluLogin";
import { whyNot, type Trouble, type Who } from "../wolu";
import type { MethodologyNote } from "../types";

let asked = 0; // questions put to Wolu, so a late answer can't land in another one's place

export function Coach() {
  const s = usePeak();
  // What it noticed is settled when the chat opens, so answering doesn't rewrite the conversation above.
  const [first] = useState(() => opening(s.data, new Date()));
  const [sources, setSources] = useState(false);
  const chat = s.coachChat.length ? s.coachChat : [first];
  const last = chat[chat.length - 1];
  const [who, setWho] = useState<Who | null>(); // signed in to Wolu; undefined until the keychain has answered
  useEffect(() => {
    let here = true;
    s.wolu?.account().catch(() => null).then((w) => { if (here) setWho(w); });
    return () => { here = false; };
  }, [s.wolu, s.settingsOpen]);
  const { coachAsks } = s.data.settings, onWolu = !!who && coachAsks;

  const log = useRef<HTMLDivElement>(null), seat = useRef({ tall: 0, end: false }), put = useRef({ length: 0, free: false });
  const sit = () => { const box = log.current!; seat.current = { tall: box.clientHeight, end: box.scrollTop + box.clientHeight >= box.scrollHeight - 2 }; };
  // A new answer is read from its question down; a short one leaves the chat at its end. One that's still being written
  // holds its question at the top, until you scroll.
  useEffect(() => {
    const box = log.current!, mine = [...box.querySelectorAll("[data-me]")].pop();
    if (put.current.length !== chat.length) put.current = { length: chat.length, free: false };
    if (mine && !put.current.free) box.scrollTop += mine.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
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

  const say = (mine: string, back: Message, files?: Attached[]): Message[] => {
    // The phone's keyboard goes, to make room for the answer.
    if (document.documentElement.classList.contains("typing")) (document.activeElement as HTMLElement | null)?.blur();
    const sent: Message[] = [...chat, { me: true, say: mine ? [mine] : [], files }];
    s.set({ coachChat: [...sent, back] });
    return sent;
  };
  /** Puts it to Wolu. Whatever goes wrong is said in the chat, with what the rules can answer. */
  const ask = async (mine: string, files?: Attached[]) => {
    const { data } = s, picked = data.settings.coachModel, model = picked ?? MODEL, now = new Date(), busy = ++asked, sent = say(mine, { say: [], busy }, files);
    const tell = (back: Message) => s.set(({ coachChat: c }) => (c[c.length - 1]?.busy === busy ? { coachChat: [...c.slice(0, -1), back] } : {}));
    let text = "";
    try {
      const whole = await s.wolu!.ask(model, !picked, await toModel(sent, data, now, model), (words) => { text += words; tell({ say: readAnswer(text, data, now).say, busy }); });
      const { say: said, choices = [] } = readAnswer(whole, data, now);
      if (!said.length && !choices.length) throw {};
      tell({ say: said, choices: [...choices, ...offers(data, now, askedIn(sent))].slice(0, 5) });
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
    say(label, moved(planItemText(days[from].find((x) => x.id === act.move)!, s.data.routines).title, act.move, from, act.to));
  };
  const send = (mine: string, files: Attached[]) =>
    !files.length ? pick(choiceFor(mine, last) ?? { label: mine }) : void (onWolu ? ask(mine, files) : say(mine, reply(mine, s.data, new Date(), chat, NO_FILES), files));

  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", padding: `58px 0 ${overTabs(s.liveBar)}`, animation: `scrIn ${ANIMATIONS.screenIn}` }}>
      <header className="pk-coach" style={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, paddingBottom: 10, borderBottom: `1px solid ${C.hair}` }}>
        <CoachHead size={56} eyes={last.choices?.some((c) => c.label === MOVE) ? "noticed" : "ready"} />
        <h1 style={{ margin: 0, fontSize: 14, lineHeight: "18px", fontWeight: 600, color: C.ink }}>Coach</h1>
      </header>
      <div ref={log} onScroll={() => { if (log.current!.clientHeight === seat.current.tall) sit(); }} onWheel={() => { put.current.free = true; }} onTouchMove={() => { put.current.free = true; }} role="log" aria-label="Messages" aria-busy={!!last.busy} tabIndex={0} style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", padding: "16px 16px 12px", outlineOffset: -2 }}>
        {chat.map((m, i) => [m.files?.length ? (
          <div key={`${i}.files`} data-me style={{ flexShrink: 0, alignSelf: "flex-end", display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: 8, maxWidth: "82%", marginTop: 16 }}>
            {m.files.map((f, j) => <Attachment key={j} file={f} size={m.files!.length > 1 ? 96 : 168} />)}
          </div>
        ) : null, ...m.say.map((x, j) => {
          // One person's bubbles sit close, the last with its corner turned in; the other's start further down.
          const gap = !j ? (!i ? 0 : m.files?.length ? 8 : 16) : typeof x === "string" && typeof m.say[j - 1] === "string" ? 4 : 8;
          const end = j === m.say.length - 1 ? radius.sm : radius.card;
          return typeof x === "string"
            ? <p key={`${i}.${j}`} data-me={(m.me && !m.files?.length) || undefined} style={{ flexShrink: 0, alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: "82%", margin: `${gap}px 0 0`, padding: "10px 16px", borderRadius: radius.card, [m.me ? "borderBottomRightRadius" : "borderBottomLeftRadius"]: end, background: m.me ? C.overlay2 : C.panel, color: C.ink, fontSize: 16, lineHeight: "24px", whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{x}</p>
            : <div key={`${i}.${j}`} style={{ flexShrink: 0, marginTop: gap }}><Part {...x} /></div>;
        })])}
        {last.busy && !last.say.length && <p role="status" aria-label="Thinking" className="pk-dots" style={{ flexShrink: 0, alignSelf: "flex-start", display: "flex", alignItems: "center", gap: 5, height: 44, boxSizing: "border-box", margin: "16px 0 0", padding: "0 16px", borderRadius: radius.card, borderBottomLeftRadius: radius.sm, background: C.panel, color: C.inkDust }}><i /><i /><i /></p>}
        {s.wolu && who !== undefined && !onWolu && (!s.coachChat.length || last.stuck) && <Offer who={who} onYes={(w) => { setWho(w); s.setSettings({ coachAsks: true }); }} />}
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

/** Turns Wolu on. It says what's sent before anything is, and to whom: this is health data, and Apple asks for the same. */
function Offer({ who, onYes }: { who: Who | null; onYes: (who: Who) => void }) {
  const { wolu, data } = usePeak(), [open, setOpen] = useState(false);
  return (
    <div style={{ flexShrink: 0, marginTop: 24 }}>
      <GhostButton onClick={() => (who ? onYes(who) : setOpen(true))} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, width: "100%", height: 48, fontSize: 16 }}>
        <WoluMark size={20} />{who ? "Ask with Wolu" : "Log in with Wolu"}
      </GhostButton>
      <p style={{ fontSize: 14, lineHeight: "20px", margin: "10px 8px 0", color: C.inkDust }}>For answers to anything. Your questions, what you attach, and your log (body, workouts, food, goals) go through Wolu to {goesTo(data.settings.coachModel)}.</p>
      {open && <WoluLogin wolu={wolu!} onClose={() => setOpen(false)} onDone={(w) => { setOpen(false); onYes(w); }} />}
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
