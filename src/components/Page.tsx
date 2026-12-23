// Peak — a full page over the tabs: a way back, a heading, a body that scrolls, and at most one
// button pinned under it.

import type { ReactNode } from "react";
import { C } from "../theme";
import { FullScreenOverlay, h2Style, useEscape } from "./ui";
import { BackRow } from "./game";

export function Page({ z, back, onBack, aside, title, foot, children }: {
  z: number; back: string; onBack: () => void; aside?: ReactNode; title?: ReactNode; foot?: ReactNode; children: ReactNode;
}) {
  useEscape(() => {}); // not for the sheet this page covers, and what's typed here isn't lost to a key
  return (
    <FullScreenOverlay z={z} background={C.ground}>
      <BackRow label={back} onClick={onBack} aside={aside} />
      <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "4px 24px 40px" }}>
        {title != null && <h1 style={h2Style}>{title}</h1>}
        {children}
      </div>
      {foot && <div style={{ flexShrink: 0, padding: "12px 24px max(30px, env(safe-area-inset-bottom))" }}>{foot}</div>}
    </FullScreenOverlay>
  );
}
