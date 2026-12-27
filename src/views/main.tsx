// The design doc: every view in the app at once, live, on sample data (views.html).
// ?view=<id> shows one screen by itself, already open, for a screenshot; &scroll=<px> starts it further down.
// ?view=<id>,<id> puts several side by side, and &whole draws each one to its end.
import "./setup";
import React, { useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import "../styles.css";
import { Screen } from "../App";
import { PeakProvider } from "../store";
import { C } from "../theme";
import { Chip, GhostButton, labelStyle, nums } from "../components/ui";
import { GROUPS, type Step, type View } from "./list";

const VIEWS = GROUPS.flatMap((g) => g.views);
const PHONE_H = 844;
const TALLEST = 3200; // a long feed stops here
const SMALL = 0.66;   // four phones across on a laptop

/** Presses or fills one step inside a phone. Text matches the start of a button's label, in the sheet on top first. */
function perform(root: HTMLElement, step: Step) {
  if (typeof step === "string") {
    const label = (b: Element) => b.textContent!.trim().startsWith(step) || b.getAttribute("aria-label")?.startsWith(step);
    [...[...root.querySelectorAll('[role="dialog"]')].reverse(), root].flatMap((el) => [...el.querySelectorAll("button")]).find(label)?.click();
    return;
  }
  const input = root.querySelector<HTMLInputElement | HTMLTextAreaElement>(step[0]);
  Object.getOwnPropertyDescriptor((input instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement).prototype, "value")!.set!.call(input, step[1]);
  input?.dispatchEvent(new Event("input", { bubbles: true }));
}

/** The page on top is the last scroller in the tree. */
const topScroller = (root: HTMLElement): HTMLElement | undefined =>
  [...root.querySelectorAll<HTMLElement>("*")].filter((e) => getComputedStyle(e).overflowY === "auto" && e.clientHeight > 300).pop();

/** How tall a phone has to be to show the page on top to its end. */
const wholeHeight = (root: HTMLElement) => {
  const top = topScroller(root);
  if (top) top.scrollTop = 0;
  return top ? Math.min(TALLEST, PHONE_H + top.scrollHeight - top.clientHeight) : PHONE_H;
};

const query = new URLSearchParams(location.search);

function Live({ view }: { view: View }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const steps = view.steps ?? [];
    const timers = steps.map((step, i) => setTimeout(() => root.current && perform(root.current, step), 80 * (i + 1)));
    const down = Number(query.get("scroll"));
    if (down) timers.push(setTimeout(() => topScroller(root.current!)?.scrollTo(0, down), 80 * (steps.length + 1)));
    return () => timers.forEach(clearTimeout);
  }, []);
  return <div ref={root} style={{ height: "100%" }}><PeakProvider demo={view.demo}><Screen /></PeakProvider></div>;
}

function Phone({ view, scale }: { view: View; scale: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);   // 3D figures and long feeds only start when scrolled to
  const [run, setRun] = useState(0);
  const [height, setHeight] = useState(PHONE_H);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "500px" });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  const whole = () => setHeight(height === PHONE_H ? wholeHeight(box.current!) : PHONE_H);
  return (
    <article id={view.id} style={{ width: 390 * scale, scrollMarginTop: 24 }}>
      <div style={{ minHeight: scale < 1 ? 148 : 100 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: 16, lineHeight: "22px", fontWeight: 600, color: C.ink }}>{view.title}</h3>
        </div>
        <p style={{ margin: "4px 0 0", fontSize: 15, lineHeight: "20px", color: C.inkDust }}>{view.note}</p>
        {view.from && <p style={{ margin: "2px 0 0", fontSize: 15, lineHeight: "20px", color: C.inkWorn }}>From: {view.from}</p>}
      </div>
      <div ref={box} className="vw-phone" style={{ width: 390, height, zoom: scale }}>{near && <Live key={run} view={view} />}</div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <GhostButton onClick={whole}>{height === PHONE_H ? "Show whole page" : "Show one screen"}</GhostButton>
        <GhostButton onClick={() => { setHeight(PHONE_H); setRun(run + 1); }}>Reset</GhostButton>
      </div>
    </article>
  );
}

const css = `
.vw-phone{border-radius:40px;overflow:hidden;box-shadow:0 0 0 1px ${C.hair};background:${C.ground}}
.vw-phone .screen{width:100%;height:100%;border-radius:40px}
.vw-link{display:block;padding:3px 0;font-size:13px;color:${C.inkDust};text-decoration:none}
.vw-link:hover{color:${C.ink}}
@media (max-width:820px){.vw-nav{display:none}.vw-main{padding:28px 16px 80px !important}}`;

function Doc() {
  const [small, setSmall] = useState(true);
  // Braces: newer browsers return a promise from scrollIntoView, and React takes any return for a cleanup.
  useEffect(() => { document.getElementById(location.hash.slice(1))?.scrollIntoView(); }, []);
  return (
    <div style={{ display: "flex", minHeight: "100%", background: C.raised }}>
      <style>{css}</style>
      <nav className="vw-nav" aria-label="Views" style={{ width: 208, flexShrink: 0, position: "sticky", top: 0, height: "100vh", overflowY: "auto", boxSizing: "border-box", padding: "32px 0 40px 28px" }}>
        {GROUPS.map((g) => (
          <div key={g.name} style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: C.ink, marginBottom: 4 }}>{g.name}</div>
            {g.views.map((v) => <a key={v.id} className="vw-link" href={`#${v.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(v.id)?.scrollIntoView(); }}>{v.title}</a>)}
          </div>
        ))}
      </nav>
      <main className="vw-main" style={{ flex: 1, minWidth: 0, padding: "32px 48px 120px" }}>
        <h1 style={{ margin: 0, fontSize: 28, lineHeight: "34px", fontWeight: 600, letterSpacing: "-0.01em", color: C.ink }}>Every view in Peak</h1>
        <p style={{ margin: "8px 0 16px", fontSize: 16, lineHeight: "24px", color: C.inkDust, maxWidth: "62ch" }}>
          {VIEWS.length} views. Each phone runs the real app on made-up data, so you can tap through it. Reset puts it back, and nothing here touches your own log.
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Chip active={small} onClick={() => setSmall(true)}>Overview</Chip>
          <Chip active={!small} onClick={() => setSmall(false)}>Actual size</Chip>
          <span style={{ ...labelStyle, ...nums, marginLeft: 8 }}>Sample day: Friday, Dec 18</span>
        </div>
        {GROUPS.map((g) => (
          <section key={g.name} style={{ marginTop: 56 }}>
            <h2 style={{ margin: 0, fontSize: 22, lineHeight: "28px", fontWeight: 600, color: C.ink }}>{g.name}</h2>
            <p style={{ margin: "4px 0 24px", fontSize: 15, lineHeight: "22px", color: C.inkDust, maxWidth: "62ch" }}>{g.note}</p>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "56px 32px" }}>
              {g.views.map((v) => <Phone key={v.id} view={v} scale={small ? SMALL : 1} />)}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

function Shot({ view }: { view: View }) {
  const box = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(PHONE_H);
  useEffect(() => {
    if (!query.has("whole")) return;
    const t = setTimeout(() => setHeight(wholeHeight(box.current!)), 900);
    return () => clearTimeout(t);
  }, []);
  return <div ref={box} id={view.id} className="vw-shot" style={{ position: "relative", width: 390, height, flexShrink: 0 }}><Live view={view} /></div>;
}

const picked = (query.get("view") ?? "").split(",").flatMap((id) => VIEWS.find((v) => v.id === id) ?? []);
ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    {picked.length ? (
      <div style={{ display: "flex", alignItems: "flex-start", gap: 16, width: "max-content" }}>
        <style>{".screen *{animation:none!important}.vw-shot .screen{width:100%;height:100%}"}</style>
        {picked.map((v) => <Shot key={v.id} view={v} />)}
      </div>
    ) : <Doc />}
  </React.StrictMode>,
);
