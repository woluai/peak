// Peak — which model the coach asks. Wolu's phone picker (UnifiedApp/apps/mobile/src/components/mobile/MModelSheet.vue) in
// Peak's colours: search, a chip for each maker, Automatic, the last few picked, then every model under its maker.
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { C, radius } from "../theme";
import { FLOATING, Z_INDEX } from "../constants/ui";
import { groupsOf, modelRows, type Listing, type ModelRow } from "../screens/coachModels";
import type { CoachModel } from "../types";
import { Icon, IconButton } from "./Icon";
import { oneLine, plain } from "./list";
import { GhostButton, labelStyle, useEscape } from "./ui";

// A copy of Wolu's marks for a dark screen, named as the catalog names the maker. One without a mark gets its letter.
const MARKS = Object.fromEntries(Object.entries(import.meta.glob<string>("../assets/makers/*.svg", { eager: true, query: "?url", import: "default" })).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1, -4), url]));
const SAME: Record<string, string> = { qwen: "alibaba", mistralai: "mistral", "meta-llama": "meta", "deepseek-ai": "deepseek", xai: "spacexai", "zai-org": "zai" };

export function MakerMark({ model, size = 20 }: { model: Pick<ModelRow, "maker" | "name" | "mark">; size?: number }) {
  const src = MARKS[SAME[model.maker] ?? model.maker] ?? model.mark;
  return src
    ? <img src={src} alt="" width={size} height={size} style={{ display: "block", flexShrink: 0, objectFit: "contain" }} />
    : <span aria-hidden style={{ display: "grid", placeItems: "center", flexShrink: 0, width: size, height: size, fontSize: Math.round(size * 0.6), lineHeight: 1, fontWeight: 600, color: C.inkDust }}>{model.name[0]?.toUpperCase()}</span>;
}

const RECENT = "peak.recentModels";
const recent = (): string[] => { try { const ids = JSON.parse(localStorage.getItem(RECENT) ?? "[]"); return Array.isArray(ids) ? ids : []; } catch { return []; } };

export function ModelSheet({ listing, value, onPick, onRetry, onClose }: {
  /** undefined while it's being read, null when it couldn't be. */
  listing?: Listing | null; value?: CoachModel; onPick: (model?: CoachModel) => void; onRetry: () => void; onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<string | null>(null);
  const [screen, setScreen] = useState<Element | null>(null); // over the page it was opened from, not inside what scrolls there
  const [last] = useState(recent);
  const list = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), from = useRef(0);
  useEscape(onClose);
  useEffect(() => { list.current?.scrollTo(0, 0); }, [only, query]);

  const rows = listing ? modelRows(listing) : [], groups = groupsOf(rows, query), on = groups.find((g) => g.name === only);
  const lately = query || on ? [] : last.flatMap((id) => rows.filter((r) => r.id === id && !r.old));
  const pick = (r?: ModelRow) => {
    if (r) { try { localStorage.setItem(RECENT, JSON.stringify([r.id, ...last.filter((id) => id !== r.id)].slice(0, 5))); } catch { /* only a shortcut */ } }
    onPick(r && { id: r.id, name: r.name, maker: r.maker, most: r.most, ctx: r.ctx, own: r.own, low: r.low, images: r.images, pdfs: r.pdfs });
    onClose();
  };

  // The strip with the handle follows the finger. Far enough down, or let go short of that and it settles back.
  const pull = (e: PointerEvent) => Math.max(0, e.clientY - from.current);
  const move = (y: number, ease = "none") => { sheet.current!.style.transition = ease; sheet.current!.style.transform = y ? `translateY(${y}px)` : ""; };
  const drop = (e: PointerEvent) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) { if (pull(e) > 80) onClose(); else move(0, "transform .18s ease"); } };

  const row = (key: string, active: boolean, lead: ReactNode, name: string, onClick: () => void, sub?: string) => (
    <button key={key} type="button" className="pk-press" aria-pressed={active} onClick={onClick} style={{ ...plain, flexShrink: 0, display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 44, padding: "4px 12px", borderRadius: radius.md, background: active ? C.overlay : "none" }}>
      <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 28, height: 28 }}>{lead}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ ...oneLine, fontSize: 16, lineHeight: "21px", fontWeight: 500 }}>{name}</span>
        {sub && <span style={{ ...oneLine, fontSize: 14, lineHeight: "19px", color: C.inkDust }}>{sub}</span>}
      </span>
      {active && <Icon name="check" size={18} />}
    </button>
  );
  const of = (r: ModelRow, where = "") => row(where + r.id, value?.id === r.id, <MakerMark model={r} />, r.name, () => pick(r));
  const heading = (name: string) => <h3 key={`${name}.heading`} style={{ ...labelStyle, flexShrink: 0, margin: 0, padding: "14px 12px 4px", fontWeight: 500 }}>{name}</h3>;
  const chip = { display: "inline-flex", alignItems: "center", gap: 8, flexShrink: 0, height: 36, border: `1px solid ${C.hair}`, borderRadius: 18, fontSize: 14, fontWeight: 500 } as const;

  if (!screen) return <span ref={(el) => { if (el) setScreen(el.closest(".screen")); }} />;
  return createPortal(
    <div onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: Z_INDEX.picker, background: "rgba(4,14,20,0.6)", animation: "fadeIn .2s ease" }}>
      <div ref={sheet} role="dialog" aria-modal="true" aria-label="Model" onClick={(e) => e.stopPropagation()} style={{ position: "absolute", inset: "90px 0 0", display: "flex", flexDirection: "column", background: C.raised, borderRadius: `${radius.xxl}px ${radius.xxl}px 0 0`, boxShadow: FLOATING, animation: "sheetUp .26s cubic-bezier(.23,1,.32,1)" }}>
        <div onPointerDown={(e) => { from.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(pull(e)); }} onPointerUp={drop} onPointerCancel={() => move(0)} style={{ flexShrink: 0, height: 28, paddingTop: 10, boxSizing: "border-box", touchAction: "none" }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: C.ghost, margin: "0 auto" }} />
        </div>
        <label className="pk-composer" style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 8, height: 44, margin: "0 16px 6px", padding: "0 12px", borderRadius: radius.md, background: C.field, color: C.inkWorn }}>
          <Icon name="search" size={18} />
          <input value={query} onChange={(e) => { setQuery(e.target.value); setOnly(null); }} placeholder="Search models" aria-label="Search models" autoCapitalize="none" autoCorrect="off" spellCheck={false} style={{ flex: 1, minWidth: 0, height: "100%", padding: 0, border: "none", outline: "none", background: "none", color: C.ink, font: "inherit", fontSize: 16 }} />
        </label>
        {on
          ? <div style={{ flexShrink: 0, padding: "6px 16px" }}>
              <span style={{ ...chip, paddingLeft: 12, background: C.overlay, color: C.ink }}><MakerMark model={on.rows[0]} size={16} />{on.name}<IconButton name="close" size={16} label="Show every maker" onClick={() => setOnly(null)} style={{ margin: "-4px 0 -4px -10px" }} /></span>
            </div>
          : groups.length > 1 && (
            <div role="group" aria-label="Makers" className="pk-rail" style={{ flexShrink: 0, display: "flex", gap: 6, overflowX: "auto", padding: "6px 16px" }}>
              {groups.map((g) => <button key={g.name} type="button" className="pk-press" onClick={() => setOnly(g.name)} style={{ ...chip, padding: "0 12px", background: "none", color: C.inkDust, cursor: "pointer" }}><MakerMark model={g.rows[0]} size={16} />{g.name}</button>)}
            </div>
          )}
        <div ref={list} style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", padding: "4px 8px max(24px, env(safe-area-inset-bottom))" }}>
          {!query && !on && row("auto", !value, <Spark />, "Automatic", () => pick(), "Your own Qwen4, or Claude")}
          {lately.length > 0 && [heading("Recent"), ...lately.map((r) => of(r, "recent "))]}
          {(on ? [on] : groups).flatMap((g) => [!on && heading(g.name), ...g.rows.map((r) => of(r))])}
          {listing === null
            ? <div style={{ padding: "32px 24px", textAlign: "center", fontSize: 15, color: C.inkDust }}><p role="alert" style={{ margin: "0 0 14px" }}>Can't load the models</p><GhostButton onClick={onRetry}>Try again</GhostButton></div>
            : !groups.length && <p role="status" style={{ margin: 0, padding: "32px 24px", textAlign: "center", fontSize: 15, color: C.inkDust }}>{listing ? "No models found" : "Loading…"}</p>}
        </div>
      </div>
    </div>,
    screen,
  );
}

const Spark = () => <svg width={20} height={20} viewBox="0 0 24 24" fill={C.accent} aria-hidden="true"><path d="M12 3c.9 5.2 3.8 8.1 9 9-5.2.9-8.1 3.8-9 9-.9-5.2-3.8-8.1-9-9 5.2-.9 8.1-3.8 9-9Z" /></svg>;
