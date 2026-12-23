// Peak — floating menus: a "⋯" button's actions, or any small set of choices behind a button.
// The panel lives in a portal pinned to its button, so a scrolling or clipped parent can't cut it off.

import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { C, radius } from "../theme";
import { FLOATING } from "../constants/ui";
import { Icon } from "./Icon";
import { proseStyle } from "./ui";

const Close = createContext<() => void>(() => {});
const ROOM = 300; // opens upward when there's less than this below

export const Dots = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden><circle cx="3.3" cy="8" r="1.5" /><circle cx="8" cy="8" r="1.5" /><circle cx="12.7" cy="8" r="1.5" /></svg>
);

export function Menu({ label, trigger = <Dots />, align = "right", width = 232, style, children }: {
  label: string; trigger?: ReactNode; align?: "left" | "right"; width?: number; style?: CSSProperties; children: ReactNode;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<CSSProperties | null>(null);
  const close = () => setPlace(null);

  const open = () => {
    const el = button.current!, r = el.getBoundingClientRect();
    const box = el.closest(".screen")?.getBoundingClientRect() ?? new DOMRect(0, 0, innerWidth, innerHeight);
    const up = box.bottom - r.bottom < ROOM && r.top - box.top > box.bottom - r.bottom;
    const side = align === "right" ? { right: innerWidth - r.right } : { left: Math.min(r.left, box.right - width - 12) };
    setPlace({ ...side, ...(up ? { bottom: innerHeight - r.top + 6 } : { top: r.bottom + 6 }), transformOrigin: `${align} ${up ? "bottom" : "top"}` });
  };

  useLayoutEffect(() => {
    if (!place) return;
    // Something moved under it, so its place is stale.
    const moved = (e: Event) => { if (!panel.current?.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); close(); button.current?.focus(); }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const items = [...panel.current!.querySelectorAll<HTMLElement>("[role^=menuitem]:not(:disabled)")];
      const at = items.indexOf(document.activeElement as HTMLElement);
      items[(at + (e.key === "ArrowDown" ? 1 : at < 0 ? 0 : -1) + items.length) % items.length]?.focus();
    };
    addEventListener("scroll", moved, true);
    addEventListener("resize", close);
    addEventListener("keydown", key, true);
    return () => { removeEventListener("scroll", moved, true); removeEventListener("resize", close); removeEventListener("keydown", key, true); };
  }, [place]);

  return (
    <>
      <button ref={button} type="button" className="pk-press" aria-label={label} aria-haspopup="menu" aria-expanded={place != null}
        onClick={(e) => { e.stopPropagation(); if (place) close(); else open(); }}
        style={{ width: 32, height: 32, padding: 0, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", border: "none", borderRadius: radius.md, background: "none", color: C.inkDust, cursor: "pointer", ...style }}>
        {trigger}
      </button>
      {place && createPortal(
        <div onClick={(e) => e.stopPropagation()}>
          <div onClick={close} style={{ position: "fixed", inset: 0, zIndex: 9998 }} />
          <div ref={panel} role="menu" aria-label={label} className="pk-menu" style={{ position: "fixed", zIndex: 9999, width, maxHeight: 344, overflowY: "auto", boxSizing: "border-box", padding: 6, borderRadius: radius.lg, background: C.overlay, border: `1px solid ${C.hair}`, boxShadow: FLOATING, ...place }}>
            <Close.Provider value={close}>{children}</Close.Provider>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

/** A quiet button that shows the choice it holds. */
export const menuButton: CSSProperties = { width: "auto", height: 36, gap: 2, padding: "0 8px 0 14px", background: C.fill, color: C.ink, fontSize: 15, fontWeight: 500, whiteSpace: "nowrap" };
export const menuRow: CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, width: "100%", minHeight: 40, padding: "0 12px", border: "none", borderRadius: radius.md, background: "none", color: C.ink, fontSize: 15, fontWeight: 500, lineHeight: "20px", textAlign: "left" };

export function MenuItem({ children, onClick, danger, disabled, checked }: { children: ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean; checked?: boolean }) {
  const close = useContext(Close);
  return (
    <button type="button" className="pk-press pk-row" role={checked == null ? "menuitem" : "menuitemradio"} aria-checked={checked} disabled={disabled}
      onClick={() => { close(); onClick(); }}
      style={{ ...menuRow, cursor: disabled ? "default" : "pointer", color: disabled ? C.inkWorn : danger ? C.error : C.ink }}>
      <span>{children}</span>
      {checked && <span aria-hidden>✓</span>}
    </button>
  );
}

export type MenuAction = { label: string; onClick: () => void; danger?: boolean };
/** The "⋯" at the end of a row or a header. */
export const EllipsisMenu = ({ actions, label }: { actions: MenuAction[]; label: string }) => (
  <Menu label={label} style={{ margin: "-6px -8px -6px 0" }}>
    {actions.map((a) => <MenuItem key={a.label} danger={a.danger} onClick={a.onClick}>{a.label}</MenuItem>)}
  </Menu>
);

/** A labelled setting with a few options, chosen from a menu. */
export const Choice = ({ label, value, hint, children }: { label: string; value: ReactNode; hint?: string; children: ReactNode }) => (
  <div>
    <Menu label={label} width={260} style={{ width: "100%", height: 48, justifyContent: "space-between", color: C.ink, fontSize: 16 }}
      trigger={<><span style={{ fontWeight: 560 }}>{label}</span><span style={{ display: "flex", alignItems: "center", gap: 4, color: C.inkDust, fontWeight: 430 }}>{value}<Icon name="down" size={18} /></span></>}>
      {children}
    </Menu>
    {hint && <p style={{ ...proseStyle, margin: "0 0 8px" }}>{hint}</p>}
  </div>
);
