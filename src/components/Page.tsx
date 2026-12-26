// Peak — a full page over the tabs: one bar with a way back and what the page is, a body that
// scrolls, and at most one button pinned under it.

import type { ReactNode } from "react";
import { C } from "../theme";
import { FullScreenOverlay, labelStyle, nums, useEscape } from "./ui";
import { IconButton } from "./Icon";
import { oneLine } from "./list";

/** The bar over a page. `cancel` leaves a form without saving; anything else is a step back. */
export function NavBar({ onBack, cancel, title, sub, aside }: { onBack: () => void; cancel?: boolean; title?: ReactNode; sub?: ReactNode; aside?: ReactNode }) {
  return (
    <header style={{ flexShrink: 0, display: "grid", gridTemplateColumns: "minmax(max-content, 1fr) minmax(0, auto) minmax(max-content, 1fr)", alignItems: "center", columnGap: 14, height: 100, padding: "52px 24px 4px" }}>
      <span><IconButton name={cancel ? "close" : "back"} label={cancel ? "Cancel" : "Back"} size={24} onClick={onBack} style={{ marginLeft: -18, color: C.ink }} /></span>
      <div style={{ textAlign: "center" }}>
        {title != null && <h1 style={{ margin: 0, fontSize: 17, lineHeight: "21px", fontWeight: 600, letterSpacing: "-0.01em", color: C.ink, textWrap: "balance", overflow: "hidden", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: sub ? 1 : 2 }}>{title}</h1>}
        {sub && <div style={{ ...labelStyle, ...nums, ...oneLine }}>{sub}</div>}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 18 }}>{aside}</div>
    </header>
  );
}

export function Page({ z, onBack, cancel, title, sub, aside, foot, children }: {
  z: number; onBack: () => void; cancel?: boolean; title?: ReactNode; sub?: ReactNode; aside?: ReactNode; foot?: ReactNode; children: ReactNode;
}) {
  useEscape(() => {}); // not for the sheet this page covers, and what's typed here isn't lost to a key
  return (
    <FullScreenOverlay z={z} background={C.ground}>
      <NavBar onBack={onBack} cancel={cancel} title={title} sub={sub} aside={aside} />
      <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "8px 24px 40px" }}>{children}</div>
      {foot && <div style={{ flexShrink: 0, padding: "12px 24px max(30px, env(safe-area-inset-bottom))" }}>{foot}</div>}
    </FullScreenOverlay>
  );
}
