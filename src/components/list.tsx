// Peak — the parts lists are built from: a row that can be picked, dragged into another place, or
// taken back with Undo after it's gone.

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { C, radius } from "../theme";
import { FLOATING } from "../constants/ui";
import { Icon } from "./Icon";
import { nums } from "./ui";

export const plain = { padding: 0, border: "none", background: "none", color: C.ink, textAlign: "left", cursor: "pointer" } as const;
export const itemRow = { display: "flex", alignItems: "center", gap: 12, width: "100%", height: 56, userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" } as const;
export const oneLine = { display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } as const;

/** A plain row that leads somewhere. */
export const LinkRow = ({ children, value, onClick }: { children: ReactNode; value?: ReactNode; onClick: () => void }) => (
  <button type="button" className="pk-press" onClick={onClick} style={{ ...plain, display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: 46, fontSize: 16, fontWeight: 560 }}>
    <span style={{ flex: 1, minWidth: 0 }}>{children}</span>
    {value != null && <span style={{ ...nums, fontSize: 15, fontWeight: 430, color: C.inkDust }}>{value}</span>}
    <span style={{ color: C.ghost, marginRight: -5 }}><Icon name="right" size={20} /></span>
  </button>
);

/** Two lines of a row: what it is, and one quiet fact about it. */
export const RowText = ({ title, sub }: { title: ReactNode; sub?: ReactNode }) => (
  <span style={{ flex: 1, minWidth: 0 }}>
    <span style={{ ...oneLine, fontSize: 16, lineHeight: "21px", fontWeight: 560, color: C.ink }}>{title}</span>
    {sub != null && sub !== "" && <span style={{ ...oneLine, ...nums, fontSize: 14, lineHeight: "19px", fontWeight: 430, color: C.inkDust }}>{sub}</span>}
  </span>
);

/** A choice that's on or off. */
export const CheckRow = ({ on, onClick, title, sub }: { on: boolean; onClick: () => void; title: ReactNode; sub?: ReactNode }) => (
  <button type="button" role="checkbox" aria-checked={on} className="pk-press" onClick={onClick} style={{ ...plain, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 48, padding: "5px 0" }}>
    <span style={{ flex: 1, minWidth: 0 }}>
      <span style={{ display: "block", fontSize: 16, lineHeight: "21px", fontWeight: 560 }}>{title}</span>
      {sub && <span style={{ display: "block", marginTop: 1, fontSize: 14, lineHeight: "19px", color: C.inkDust }}>{sub}</span>}
    </span>
    <span aria-hidden style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 24, height: 24, borderRadius: 12, boxSizing: "border-box", border: on ? "none" : `1.5px solid ${C.ghost}`, background: on ? C.ink : "none", color: C.ground, fontSize: 14, lineHeight: 1, fontWeight: 700 }}>{on && "✓"}</span>
  </button>
);

// ── Undo ─────────────────────────────────────────────────────────────────────
const UNDO_MS = 6000;
/** What just happened, and a way back. The only bar that comes and goes in the app; a new one replaces the old. */
export function UndoBar({ text, action = "Undo", onUndo, onGone, bottom = 28, z = 2 }: { text: string | null; action?: string; onUndo: () => void; onGone?: () => void; bottom?: number | string; z?: number }) {
  const [held, setHeld] = useState(false);
  const gone = useRef(onGone);
  gone.current = onGone;
  useEffect(() => {
    if (!text || held || !gone.current) return; // without onGone it stays
    const t = setTimeout(() => gone.current!(), UNDO_MS);
    return () => clearTimeout(t);
  }, [text, held]);
  return (
    <div aria-live="polite" style={{ position: "absolute", left: 24, right: 24, bottom, zIndex: z, pointerEvents: "none" }}>
      {text && (
        <div onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} style={{ pointerEvents: "auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 48, padding: "0 6px 0 16px", borderRadius: radius.md, background: C.overlay, boxShadow: FLOATING, fontSize: 15, color: C.ink }}>
          <span style={{ minWidth: 0, padding: "10px 0", lineHeight: "20px" }}>{text}</span>
          <button type="button" className="pk-press" onClick={onUndo} style={{ ...plain, height: 44, padding: "0 10px", fontSize: 15, fontWeight: 600 }}>{action}</button>
        </div>
      )}
    </div>
  );
}

// ── Dragging ─────────────────────────────────────────────────────────────────
type Drop = { id: string; from: number; day: number; at: number };
/** Where a dragged row would land. */
export const DropMark = () => (
  <div style={{ position: "relative", zIndex: 1 }}>
    <span style={{ position: "absolute", left: -8, right: 10, top: -1, height: 2, borderRadius: 1, background: C.accent }} />
    <span style={{ position: "absolute", left: -14, top: -4, width: 8, height: 8, borderRadius: 4, background: C.accent }} />
  </div>
);
const HOLD_MS = 280, EDGE = 70;

/** Lifts a row (`data-item`) on a drag from its grip, any mouse drag, or a held finger, to a place in any
 *  group (`data-day`). The list stays still while it moves: places are measured once at the lift, in the
 *  scroller's own coordinates. `rows` is whatever the list is drawn from. */
export function useDrag(rows: unknown, onDrop: (id: string, day: number, at: number) => void, onTap?: (id: string) => void) {
  const scroller = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const run = useRef<{ up: boolean; stop: () => void } | null>(null);
  const eatClick = useRef(false);
  const top = useRef(0);
  const settle = useRef<string | null>(null);
  const latest = useRef(onDrop);
  latest.current = onDrop;
  const follow = () => { if (ghost.current) ghost.current.style.transform = `translateY(${top.current}px) scale(1.02)`; };

  useEffect(() => {
    // Has to be there before the touch starts, or iOS scrolls the list under a held row.
    const el = scroller.current!;
    const hold = (e: TouchEvent) => { if (run.current?.up && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchmove", hold, { passive: false });
    return () => { el.removeEventListener("touchmove", hold); run.current?.stop(); };
  }, []);

  useLayoutEffect(follow, [drop]); // the copy's first frame is already under the finger

  // The dropped row slides from the finger into its place.
  useLayoutEffect(() => {
    const id = settle.current;
    if (drop || !id) return;
    settle.current = null;
    const el = scroller.current?.querySelector<HTMLElement>(`[data-item="${id}"]`);
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate([{ transform: `translateY(${top.current - local(scroller.current!)(el.getBoundingClientRect().top)}px)` }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  }, [drop, rows]);

  const down = (e: ReactPointerEvent<HTMLElement>, id: string, from: number) => {
    if (!e.isPrimary || e.button !== 0) return;
    run.current?.stop();
    eatClick.current = false;
    const box = scroller.current!, row = e.currentTarget, pointer = e.pointerId;
    const direct = e.pointerType === "mouse" || !!(e.target as Element).closest("[data-grip]");
    const start = { x: e.clientX, y: e.clientY };
    let at = e.clientY, frame = 0, now: Drop | null = null;
    let grab = 0, spots: { bottom: number; mids: number[] }[] = [];

    const lift = () => {
      const y = local(box);
      const middle = (el: Element) => { const r = el.getBoundingClientRect(); return y((r.top + r.bottom) / 2); };
      grab = y(start.y) - y(row.getBoundingClientRect().top);
      spots = [...box.querySelectorAll("[data-day]")].map((d) => ({
        bottom: y(d.getBoundingClientRect().bottom),
        mids: [...d.querySelectorAll<HTMLElement>("[data-item]")].filter((x) => x.dataset.item !== id).map(middle),
      }));
      self.up = eatClick.current = true;
      frame = requestAnimationFrame(tick);
    };
    const place = () => {
      const py = local(box)(at);
      top.current = py - grab;
      follow();
      const hit = spots.findIndex((d) => py < d.bottom);
      const day = hit < 0 ? spots.length - 1 : hit;
      const index = spots[day].mids.filter((m) => m < py).length;
      if (now?.day !== day || now.at !== index) setDrop((now = { id, from, day, at: index }));
    };
    // Every frame, so the list can scroll under a finger that's resting at the edge.
    const tick = () => {
      const r = box.getBoundingClientRect();
      const over = at < r.top + EDGE ? at - r.top - EDGE : at > r.bottom - EDGE ? at - r.bottom + EDGE : 0;
      if (over) box.scrollTop += Math.max(-1, Math.min(1, over / EDGE)) * 9;
      place();
      frame = requestAnimationFrame(tick);
    };
    const moved = (m: PointerEvent) => {
      if (m.pointerId !== pointer) return;
      at = m.clientY;
      if (self.up) return;
      const far = Math.hypot(m.clientX - start.x, m.clientY - start.y);
      if (direct && far > 4) lift();
      else if (!direct && far > 8) self.stop(); // a scroll, not a hold
    };
    const ended = (m: PointerEvent) => {
      if (m.pointerId !== pointer) return;
      if (self.up) { at = m.clientY; place(); }
      const done = self.up && m.type === "pointerup" ? now : null;
      self.stop();
      if (!done) return;
      settle.current = id;
      latest.current(id, done.day, done.at);
    };
    const key = (k: KeyboardEvent) => { if (k.key === "Escape") self.stop(); };
    const timer = direct ? 0 : window.setTimeout(lift, HOLD_MS);
    const self = {
      up: false,
      stop: () => {
        clearTimeout(timer);
        cancelAnimationFrame(frame);
        window.removeEventListener("pointermove", moved);
        window.removeEventListener("pointerup", ended);
        window.removeEventListener("pointercancel", ended);
        window.removeEventListener("keydown", key);
        run.current = null;
        setDrop(null);
      },
    };
    window.addEventListener("pointermove", moved);
    window.addEventListener("pointerup", ended);
    window.addEventListener("pointercancel", ended);
    window.addEventListener("keydown", key);
    run.current = self;
  };

  const click = (id: string) => { if (eatClick.current) eatClick.current = false; else onTap?.(id); };
  return { scroller, ghost, drop, handlers: { down, click } };
}

/** Turns a point on the screen into the scroller's own coordinates (the gallery draws phones smaller). */
function local(box: HTMLElement) {
  const r = box.getBoundingClientRect();
  const scale = r.height / box.offsetHeight || 1;
  return (clientY: number) => (clientY - r.top) / scale + box.scrollTop;
}
